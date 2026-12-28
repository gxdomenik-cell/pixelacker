import { describe, expect, test } from 'vitest'
import { kehreZurueck, vergehe } from '../src/core/ablauf.ts'
import {
  baue, baueAus, bauhelfer, bildeHelferAus, ernte, farmhausFortschritt, fuettere, giesse, kannAusbauen, kannBauen, kaufeKleidung, raeume, raeumeDeko, reisseAb, repariere, setzePreis, setzeSteuer, stelleDeko, verkaufe, verschiebe, waehleWare,
} from '../src/core/aktionen.ts'
import { bauzeit, kosten } from '../src/core/formeln.ts'
import { finde, freierPlatz, passtHin, rasterGroesse } from '../src/core/land.ts'
import { arbeitsverteilung, ertrag, gewinn, kauflust, lage, lagerplatz, wohnplaetze, zufriedenheit } from '../src/core/produktion.ts'
import { neuerStand } from '../src/core/stand.ts'
import { ALBUM_IDS } from '../src/data/album.ts'
import { ERFOLGE } from '../src/data/erfolge.ts'
import { FUTTER, GEBAEUDE_IDS, bauplan } from '../src/data/gebaeude.ts'
import { KLEIDUNG, SETS, STOFFFARBEN } from '../src/data/kleidung.ts'
import { DEKO } from '../src/data/deko.ts'
import { REZEPTE, WAREN } from '../src/data/waren.ts'
import { reicherStand, stelle } from './helfer.ts'

const offen = { offen: true } as const
const zu = { offen: false } as const

describe('Tabellen aus dem Bauplan', () => {
  test('95 Bauplätze, 100 Albumeinträge, 60 Erfolge', () => {
    expect(GEBAEUDE_IDS.reduce((a, g) => a + bauplan(g).ab.length, 0)).toBe(95)
    expect(ALBUM_IDS).toHaveLength(100)
    expect(ERFOLGE).toHaveLength(60)
    expect(new Set(ERFOLGE.map((e) => e.id)).size).toBe(60)
    expect(STOFFFARBEN).toHaveLength(48)
  })
  test('Kein Rezept macht Verlust, jede Futterware gibt es', () => {
    for (const r of Object.values(REZEPTE).flat()) expect(gewinn(r), r.ergibt).toBeGreaterThan(0)
    for (const liste of Object.values(FUTTER)) for (const w of liste) expect(WAREN[w]).toBeDefined()
  })
  test('Alle Belohnungen verweisen auf etwas, das es gibt', () => {
    for (const e of ERFOLGE) {
      if (e.deko) expect(DEKO[e.deko], e.id).toBeDefined()
      if (e.kleidung) for (const t of SETS[e.kleidung] ?? [e.kleidung]) expect(KLEIDUNG[t], t).toBeDefined()
    }
  })
  test('Kein Ausbau dauert länger als 4 Stunden, die Kosten steigen immer', () => {
    for (const typ of GEBAEUDE_IDS) for (let n = 1; n <= 20; n++) {
      expect(bauzeit(typ, n)).toBeLessThanOrEqual(4 * 3600)
      if (n > 1) expect(kosten(typ, n).muenzen, `${typ} ${n}`).toBeGreaterThan(kosten(typ, n - 1).muenzen)
    }
    expect(kosten('getreide', 10).stein).toBe(0)
    expect(kosten('getreide', 11).stein).toBeGreaterThan(0)
    expect(kosten('getreide', 15).barren).toBe(0)
    expect(kosten('getreide', 16).barren).toBeGreaterThan(0)
  })
  test('Farm und Dorf wachsen bis zur vollen Größe', () => {
    expect([rasterGroesse('farm', 1), rasterGroesse('farm', 20)]).toEqual([24, 48])
    expect([rasterGroesse('dorf', 1), rasterGroesse('dorf', 20)]).toEqual([28, 56])
    expect(rasterGroesse('see', 20)).toBe(32)
  })
})

describe('Bauen', () => {
  test('Bauen kostet, dauert und belegt einen Helfer', () => {
    const s = neuerStand(1, 0)
    s.muenzen = 1000
    const ort = freierPlatz(s, 'holzplatz')!
    expect(bauhelfer(s)).toEqual({ gesamt: 2, frei: 2 })
    const e = baue(s, 'holzplatz', ort.x, ort.y)
    if (!e.ok) throw new Error(e.grund)
    expect(s.muenzen).toBe(1000 - kosten('holzplatz', 1).muenzen)
    expect(bauhelfer(s).frei).toBe(1)
    vergehe(s, bauzeit('holzplatz', 1) - 1, offen)
    expect(e.gebaeude.stufe).toBe(0)
    vergehe(s, 2, offen)
    expect(e.gebaeude.stufe).toBe(1)
    expect(bauhelfer(s).frei).toBe(2)
    expect(kannBauen(s, 'holzplatz')).toEqual({ ok: false, grund: 'anzahl' })
  })
  test('Nichts darf sich überlappen oder über den Rand ragen', () => {
    const s = reicherStand()
    const haus = s.gebaeude[0]!
    expect(passtHin(s, 'getreide', haus.x + 3, haus.y + 3)).toBe(false)
    expect(passtHin(s, 'getreide', -1, 5)).toBe(false)
    expect(passtHin(s, 'getreide', haus.x - 2, haus.y)).toBe(true)
    expect(verschiebe(s, haus, haus.x - 1, haus.y).ok).toBe(true)
  })
  test('Angelstege stehen am Ufer', () => {
    const s = reicherStand(20)
    const ort = freierPlatz(s, 'steg')!
    expect(passtHin(s, 'steg', ort.x, ort.y)).toBe(true)
    expect(passtHin(s, 'steg', 17, 12)).toBe(false)
    expect(passtHin(s, 'steg', 0, 28)).toBe(false)
  })
  test('Abreißen gibt alles zurück, Farmhaus und Rathaus bleiben stehen', () => {
    const s = reicherStand(20)
    const vorher = { m: s.muenzen, holz: s.waren.holz!, stein: s.waren.stein!, barren: s.waren.barren! }
    const g = stelle(s, 'getreide')
    while (g.stufe < 18) { expect(baueAus(s, g).ok).toBe(true); vergehe(s, 4 * 3600, zu); s.muenzen = Math.floor(s.muenzen) }
    const bezahlt = g.bezahlt
    expect(bezahlt.stein).toBeGreaterThan(0)
    const jetzt = { m: s.muenzen, holz: s.waren.holz!, stein: s.waren.stein!, barren: s.waren.barren! }
    expect(reisseAb(s, g).ok).toBe(true)
    expect(s.muenzen - jetzt.m).toBe(bezahlt.muenzen)
    expect(s.waren.holz! - jetzt.holz).toBe(bezahlt.holz)
    expect(s.waren.stein!).toBe(vorher.stein)
    expect(s.waren.barren!).toBe(vorher.barren)
    expect(reisseAb(s, s.gebaeude[0]!)).toEqual({ ok: false, grund: 'fest' })
    expect(reisseAb(s, stelle(s, 'rathaus'))).toEqual({ ok: false, grund: 'fest' })
  })
  test('Das Farmhaus braucht 80 % der möglichen Stufen, andere Gebäude nie mehr als das Farmhaus', () => {
    const s = neuerStand(1, 0)
    s.muenzen = 1e6
    s.waren.holz = 1e5
    expect(kannAusbauen(s, s.gebaeude[0]!)).toEqual({ ok: false, grund: 'fortschritt' })
    expect(kannAusbauen(s, s.gebaeude[1]!)).toEqual({ ok: false, grund: 'farmhaus' })
    for (const typ of ['getreide', 'holzplatz', 'scheune'] as const) stelle(s, typ)
    const f = farmhausFortschritt(s)
    expect(f).toEqual({ ist: 5, soll: 5, moeglich: 6, erfuellt: true })
    expect(kannAusbauen(s, s.gebaeude[0]!).ok).toBe(true)
  })
  test('Räumen bringt Holz oder Stein und macht den Platz frei', () => {
    const s = neuerStand(1, 0)
    const h = s.hindernisse.farm.find((e) => e.art === 'baum')!
    const holz = s.waren.holz!
    expect(raeume(s, h).ok).toBe(true)
    vergehe(s, 30, offen)
    expect(s.waren.holz).toBe(holz + 18)
    expect(s.hindernisse.farm).not.toContain(h)
  })
  test('Eine Reparatur öffnet das Dorf', () => {
    const s = neuerStand(1, 0)
    s.muenzen = 600
    s.waren.holz = 200
    expect(repariere(s, 'dorf')).toEqual({ ok: false, grund: 'farmhaus' })
    s.gebaeude[0]!.stufe = 3
    expect(repariere(s, 'dorf').ok).toBe(true)
    expect(s.muenzen).toBe(0)
    vergehe(s, 180, offen)
    expect(s.offen.dorf).toBe(true)
    expect(s.hindernisse.dorf.length).toBeGreaterThan(10)
  })
})

describe('Ernte, Tiere und Herstellung', () => {
  test('Alle Pflanzen einer Gruppe bringen denselben Wert je Minute', () => {
    const wert = (w: 'weizen' | 'roggen') => {
      const s = neuerStand(1, 0)
      const g = s.gebaeude[1]!
      g.vorrat = {}
      waehleWare(g, w)
      vergehe(s, 60, offen)
      return g.vorrat[w]! * WAREN[w].preis
    }
    expect(wert('weizen')).toBeCloseTo(10, 5)
    expect(wert('roggen')).toBeCloseTo(10, 5)
  })
  test('Ein Beet sammelt höchstens zwei Stunden, danach bleibt es stehen, nichts verdirbt', () => {
    const s = neuerStand(1, 0)
    const g = s.gebaeude[1]!
    g.vorrat = {}
    vergehe(s, 5 * 3600, offen)
    expect(g.vorrat.weizen! * 2).toBeCloseTo(1200, 3)
  })
  test('Gießen beschleunigt um ein Viertel, ein Ausbau halbiert', () => {
    const s = neuerStand(1, 0)
    const g = s.gebaeude[1]!
    const l = lage(s)
    const grund = ertrag(s, g, l)
    giesse(s, g)
    expect(ertrag(s, g, l) / grund).toBeCloseTo(1.25)
    g.gegossen = 0
    g.bau = { rest: 5, dauer: 5 }
    expect(ertrag(s, g, l) / grund).toBeCloseTo(0.5)
  })
  test('Hungrige Tiere ruhen bei offenem Spiel und arbeiten bei geschlossenem halb weiter', () => {
    const s = reicherStand(5)
    const g = stelle(s, 'gefluegel', 1, { futter: 0 })
    vergehe(s, 600, offen)
    expect(g.vorrat.ei ?? 0).toBe(0)
    vergehe(s, 3600, zu)
    const hungrig = g.vorrat.ei!
    g.vorrat = {}
    s.waren.weizen = 5000
    expect(fuettere(s, g).ok).toBe(true)
    vergehe(s, 3600, zu)
    expect(g.vorrat.ei! / hungrig).toBeCloseTo(2, 1)
  })
  test('Werkstätten achten auf Schalter und Reserve', () => {
    const s = reicherStand(5)
    const g = stelle(s, 'muehle', 3)
    s.waren.weizen = 100
    s.waren.roggen = 100
    s.reserve.weizen = 60
    g.aus = ['roggenmehl']
    vergehe(s, 3600, offen)
    expect(s.waren.weizen).toBeCloseTo(60, 5)
    expect(s.waren.roggen).toBe(100)
    expect(g.vorrat.mehl).toBeCloseTo(20, 5)
    expect(g.vorrat.roggenmehl).toBeUndefined()
  })
  test('Ein volles Lager stoppt nur das Einsammeln, der Vorrat bleibt im Gebäude', () => {
    const s = neuerStand(1, 0)
    const g = s.gebaeude[1]!
    s.waren.mais = lagerplatz(s).scheune
    const vorher = g.vorrat.weizen!
    expect(ernte(s, g)).toEqual({ ok: false, grund: 'lager' })
    expect(g.vorrat.weizen).toBe(vorher)
  })
  test('Holz verstopft das Holzlager nie so, dass kein Stein mehr hineinpasst', () => {
    const s = reicherStand(11)
    stelle(s, 'steinbruch', 5)
    stelle(s, 'holzfaeller', 11)
    stelle(s, 'pferd', 11, { futter: 1e9 })
    s.waren = { holz: 0 }
    vergehe(s, 40 * 3600, offen)
    const noetig = kosten('farmhaus', 12)
    expect(s.waren.holz).toBeGreaterThan(noetig.holz)
    expect(s.waren.stein).toBeGreaterThan(noetig.stein)
  })
})

describe('Dorf', () => {
  test('20 volle Wohnhäuser geben 1.000 Bewohnern Platz', () => {
    const s = reicherStand(20)
    for (let i = 0; i < 20; i++) stelle(s, 'wohnhaus', 20)
    expect(wohnplaetze(s)).toBe(1000)
    vergehe(s, 8 * 3600, offen)
    expect(s.bewohner).toBe(1000)
  })
  test('Arbeit wird automatisch verteilt, Handverteilung geht vor', () => {
    const s = reicherStand(10)
    const a = stelle(s, 'getreide', 10)
    const b = stelle(s, 'baeckerei', 10)
    s.bewohner = 9
    expect(arbeitsverteilung(s).get(b.id)).toBe(7)
    a.arbeiter = 5
    const v = arbeitsverteilung(s)
    expect([v.get(a.id), v.get(b.id)]).toEqual([5, 4])
  })
  test('Kauflust nach der Formel im Bauplan', () => {
    expect(kauflust(1, 50)).toBeCloseTo(0.8)
    expect(kauflust(2, 50)).toBeCloseTo(0)
    expect(kauflust(0.5, 50)).toBe(1)
    expect(kauflust(1.5, 90)).toBeCloseTo(0.6)
  })
  test('Hohe Steuern und Preise drücken die Zufriedenheit', () => {
    const s = reicherStand()
    const vorher = zufriedenheit(s)
    setzeSteuer(s, 0.1)
    expect(zufriedenheit(s)).toBe(vorher)
    setzeSteuer(s, 0.3)
    expect(zufriedenheit(s)).toBeLessThan(vorher - 20)
    setzeSteuer(s, 0.9)
    expect(s.steuer).toBe(0.3)
  })
  test('Selbst verkaufen: erst die Kundschaft, der Rest geht zum halben Preis an den Großhändler', () => {
    const s = neuerStand(1, 0)
    s.waren.weizen = 1000
    s.kaufkraft = 100
    s.muenzen = 0
    const e = verkaufe(s, 'weizen', 1000)
    if (!e.ok) throw new Error()
    const kunden = Math.floor((100 * kauflust(1, zufriedenheit(neuerStand(1, 0)))) / 2)
    expect(s.muenzen).toBe(kunden * 2 + (1000 - kunden))
    expect(s.waren.weizen).toBe(0)
  })
  test('Mit Marktstand läuft der Verkauf von allein, Reserve und Holz bleiben liegen', () => {
    const s = reicherStand(5)
    stelle(s, 'markt', 5)
    s.waren = { weizen: 500, holz: 300 }
    s.reserve.weizen = 100
    s.muenzen = 0
    setzePreis(s, 'weizen', 1)
    vergehe(s, 3600, offen)
    expect(s.waren.weizen).toBeCloseTo(100, 0)
    expect(s.waren.holz).toBe(300)
    expect(s.muenzen).toBeGreaterThan(700)
  })
  test('Helfer gibt es ab 20 Bewohnern, danach läuft die Farm ohne Tippen', () => {
    const s = reicherStand(8)
    expect(bildeHelferAus(s, 'ernte')).toEqual({ ok: false, grund: 'bewohner' })
    s.bewohner = 20
    expect(bildeHelferAus(s, 'ernte').ok).toBe(true)
    expect(bildeHelferAus(s, 'tier').ok).toBe(true)
    const g = stelle(s, 'gefluegel', 5, { futter: 0 })
    s.waren.weizen = 1e4
    vergehe(s, 1800, offen)
    expect(s.waren.ei).toBeGreaterThan(0)
    expect(g.futter).toBeGreaterThan(0)
  })
  test('Weggeräumte Deko lässt sich kostenlos wieder aufstellen', () => {
    const s = reicherStand(10)
    stelle(s, 'deko', 10)
    const m = s.muenzen
    const e = stelleDeko(s, 'bank_holz', 'dorf', 2, 2)
    if (!e.ok) throw new Error(e.grund)
    expect(s.muenzen).toBe(m - DEKO.bank_holz.muenzen)
    raeumeDeko(s, e.id)
    expect(stelleDeko(s, 'bank_holz', 'dorf', 3, 3).ok).toBe(true)
    expect(s.muenzen).toBe(m - DEKO.bank_holz.muenzen)
  })
  test('Kleidung gibt es erst mit Schneiderei, Erfolgskleidung nie zu kaufen', () => {
    const s = reicherStand(10)
    expect(kaufeKleidung(s, 'o_flanell')).toEqual({ ok: false, grund: 'laden' })
    stelle(s, 'schneider')
    expect(kaufeKleidung(s, 'o_flanell').ok).toBe(true)
    expect(kaufeKleidung(s, 'o_koenig')).toEqual({ ok: false, grund: 'laden' })
  })
})

describe('Geschlossenes Spiel', () => {
  test('Bauten werden mit vollem Tempo fertig, die Produktion läuft mit einem Viertel', () => {
    const s = neuerStand(1, 0)
    s.muenzen = 500
    const ort = freierPlatz(s, 'holzplatz')!
    baue(s, 'holzplatz', ort.x, ort.y)
    const g = s.gebaeude[1]!
    g.vorrat = {}
    const r = kehreZurueck(s, 60_000)
    expect(r.fertig).toEqual([{ gebaeude: 3, stufe: 1 }])
    expect(g.vorrat.weizen).toBeCloseTo(5 / 4, 5)
    expect(s.zeit).toBe(60_000)
  })
  test('Eine rückwärts gestellte Uhr zählt als 0 Sekunden', () => {
    const s = neuerStand(1, 1_000_000)
    const vorher = JSON.stringify(s.gebaeude)
    expect(kehreZurueck(s, 500_000).sekunden).toBe(0)
    expect(JSON.stringify(s.gebaeude)).toBe(vorher)
  })
  test('Zehn Jahre Pause sind schnell gerechnet und richten keinen Schaden an', () => {
    const s = reicherStand(12)
    for (const typ of ['gefluegel', 'kuh', 'muehle', 'baeckerei', 'markt', 'wohnhaus', 'pferd', 'holzfaeller', 'steinbruch'] as const) stelle(s, typ, 10)
    s.bewohner = 25
    bildeHelferAus(s, 'ernte')
    bildeHelferAus(s, 'tier')
    const t = performance.now()
    kehreZurueck(s, s.zeit + 10 * 365 * 86400_000)
    expect(performance.now() - t).toBeLessThan(1500)
    for (const n of [...Object.values(s.waren), s.muenzen, s.kaufkraft]) { expect(Number.isFinite(n)).toBe(true); expect(n).toBeGreaterThanOrEqual(0) }
  })
  test('Viele kurze Pausen bringen fast dasselbe wie eine lange', () => {
    const bau = () => { const s = reicherStand(6); stelle(s, 'markt', 5); s.waren = {}; s.bewohner = 25; bildeHelferAus(s, 'ernte'); s.muenzen = 0; return s }
    const eins = bau()
    kehreZurueck(eins, eins.zeit + 8 * 3600_000)
    const viele = bau()
    for (let i = 0; i < 96; i++) kehreZurueck(viele, viele.zeit + 300_000)
    expect(viele.muenzen / eins.muenzen).toBeCloseTo(1, 1)
  })
})

test('Wege führen um Hindernisse herum oder gar nicht', () => {
  const mauer = (x: number, y: number) => x >= 0 && y >= 0 && x < 10 && y < 10 && !(x === 5 && y < 9)
  const weg = finde(mauer, { x: 1, y: 1 }, { x: 8, y: 1 })
  expect(weg.length).toBeGreaterThan(12)
  expect(weg.some((p) => p.y > 8.9)).toBe(true)
  expect(finde((x, y) => mauer(x, y) && x !== 5, { x: 1, y: 1 }, { x: 8, y: 1 })).toEqual([])
})
