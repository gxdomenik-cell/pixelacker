import { DEKO } from '../data/deko.ts'
import { bauplan, FUTTER, GEBAEUDE_IDS, type Bauart, type GebaeudeId } from '../data/gebaeude.ts'
import { GEBIET_IDS, GEBIETE } from '../data/gebiete.ts'
import { NICHT_VON_ALLEIN, REZEPTE, WAREN, WAREN_IDS, type Lagerart, type Rezept, type WareId } from '../data/waren.ts'
import { REIFE, WIRTSCHAFT as W, ZUFRIEDENHEIT as Z } from '../data/wirtschaft.ts'
import { ertragsfaktor, klemme, kosten } from './formeln.ts'
import { farmhausStufe } from './land.ts'
import type { Gebaeude, Spielstand, Warenmenge } from './stand.ts'

export const LAGERARTEN: readonly Lagerart[] = ['scheune', 'keller', 'holzlager']
const PRODUKTIV: readonly Bauart[] = ['feld', 'tier', 'sammler', 'hersteller', 'geld']

export const istProduktiv = (typ: GebaeudeId) => PRODUKTIV.includes(bauplan(typ).art) && bauplan(typ).wert > 0
export const istFertig = (g: Gebaeude) => g.stufe > 0
export const rezepte = (typ: GebaeudeId): readonly Rezept[] => (REZEPTE as Partial<Record<GebaeudeId, Rezept[]>>)[typ] ?? []

/** Verkaufswert einer Ware nach Abzug ihrer Zutaten */
export const gewinn = (r: Rezept) => WAREN[r.ergibt].preis - (Object.entries(r.aus) as [WareId, number][]).reduce((a, [w, n]) => a + WAREN[w].preis * n, 0)

/** Welche Ware das Gebäude gerade liefert, bei Herstellern null. */
export const gewaehlt = (g: Gebaeude): WareId | null => g.wahl ?? bauplan(g.typ).waren?.[0] ?? null

export const wohnplaetze = (s: Spielstand) => s.gebaeude.reduce((a, g) => a + (g.typ === 'wohnhaus' ? Math.round(W.wohnplaetzeJeStufe * g.stufe) : 0), 0)
export const arbeitsplaetze = (g: Gebaeude) => (g.stufe > 0 && istProduktiv(g.typ) && g.typ !== 'wohnhaus' ? Math.ceil(W.arbeitsplaetzeJeStufe * g.stufe) : 0)

/** Grundertrag in Münzwert je Minute ohne alle Boni. */
export const grundwert = (g: Gebaeude) => bauplan(g.typ).wert * ertragsfaktor(g.stufe)

/** Verteilt die Bewohner auf die Arbeit: erst was von Hand festgelegt ist, dann die wertvollsten Plätze. */
export function arbeitsverteilung(s: Spielstand): Map<number, number> {
  const m = new Map<number, number>()
  let frei = s.bewohner
  const offen: Gebaeude[] = []
  for (const g of s.gebaeude) {
    const plaetze = arbeitsplaetze(g)
    if (plaetze === 0) continue
    if (g.arbeiter === null) { offen.push(g); continue }
    const n = Math.min(frei, plaetze, g.arbeiter)
    m.set(g.id, n)
    frei -= n
  }
  offen.sort((a, b) => grundwert(b) / arbeitsplaetze(b) - grundwert(a) / arbeitsplaetze(a) || a.id - b.id)
  for (const g of offen) {
    const n = Math.min(frei, arbeitsplaetze(g))
    m.set(g.id, n)
    frei -= n
  }
  return m
}

export const summeStufen = (s: Spielstand, typ: GebaeudeId) => s.gebaeude.reduce((a, g) => a + (g.typ === typ ? g.stufe : 0), 0)

export const dekoCharme = (s: Spielstand) => s.deko.reduce((a, d) => a + (d.gebiet === 'dorf' ? DEKO[d.art].charme : 0), 0)

export function zufriedenheitsteile(s: Spielstand) {
  const sorten = WAREN_IDS.filter((w) => WAREN[w].essbar && (s.zuletztVerkauft[w] ?? 0) > 0).length
  let summe = 0
  let anzahl = 0
  for (const w of WAREN_IDS) if (WAREN[w].essbar && (s.zuletztVerkauft[w] ?? 0) > 0) { summe += (s.preise[w] ?? 1) - 1; anzahl++ }
  return {
    grund: Z.grund,
    essen: Math.min(Z.vielfaltHoechst, sorten * Z.vielfaltJeWare),
    deko: Z.dekoHoechst * (1 - Math.exp(-dekoCharme(s) / 25)),
    gasthaus: summeStufen(s, 'gasthaus') * Z.gasthausJeStufe,
    friseur: summeStufen(s, 'friseur') * Z.friseurJeStufe,
    steuern: -Math.max(0, s.steuer - W.steuerFrei) * 100 * Z.steuerJeProzent,
    preise: anzahl ? -(summe / anzahl) * Z.preisWirkung : 0,
  }
}

export const zufriedenheit = (s: Spielstand) => klemme(Object.values(zufriedenheitsteile(s)).reduce((a, b) => a + b, 0), 0, 100)

/** Löhne aller Beschäftigten in Münzen je Minute. */
export function loehne(s: Spielstand, beschaeftigt: number): number {
  const plaetze = wohnplaetze(s)
  if (plaetze === 0) return 0
  const voll = s.gebaeude.reduce((a, g) => a + (g.typ === 'wohnhaus' ? grundwert(g) * W.lohnFaktor : 0), 0)
  // Wer gerade keine feste Arbeit hat, verdient mit Gelegenheitsarbeit die Hälfte
  const arbeit = (Math.min(beschaeftigt, s.bewohner) + Math.max(0, s.bewohner - beschaeftigt) * 0.5) / plaetze
  return voll * Math.min(1, arbeit) * (1 + W.rathausLohn * summeStufen(s, 'rathaus'))
}

/** Alles, was sich aus dem Stand ergibt und in einem Rechenschritt mehrfach gebraucht wird. */
export interface Lage {
  arbeit: Map<number, number>
  zufrieden: number
  lohn: number
  /** Kaufkraft, die je Minute dazukommt */
  kaufkraft: number
  platz: Record<Lagerart, number>
  voll: Record<Lagerart, number>
  /** Freigehaltener Platz je Ware, die gerade entsteht */
  freigehalten: Warenmenge
  /** Belegter Platz, wobei freigehaltener mitzählt */
  belegt: Record<Lagerart, number>
  eigenbedarf: Warenmenge
}

interface Festes { schluessel: number; arbeit: Map<number, number>; beschaeftigt: number; platz: Record<Lagerart, number>; freigehalten: Warenmenge; eigenbedarf: Warenmenge }
const gemerkt = new WeakMap<Spielstand, Festes>()

/** Ändert sich, sobald sich an Gebäuden, Auswahl oder Arbeit etwas ändert. */
function pruefzahl(s: Spielstand): number {
  let h = s.bewohner
  const mische = (n: number) => { h = Math.imul(h ^ n, 0x01000193) }
  for (const g of s.gebaeude) {
    mische(g.id * 64 + g.stufe)
    mische((g.arbeiter ?? -1) * 2 + (g.bau ? 1 : 0))
    if (g.wahl) mische(g.wahl.length * 256 + g.wahl.charCodeAt(0) + g.wahl.charCodeAt(1) * 7)
    for (const w of g.aus) mische(w.length * 512 + w.charCodeAt(0) * 3 + w.charCodeAt(1))
  }
  return h
}

function festes(s: Spielstand): Festes {
  const schluessel = pruefzahl(s)
  const alt = gemerkt.get(s)
  if (alt?.schluessel === schluessel) return alt
  const arbeit = arbeitsverteilung(s)
  let beschaeftigt = 0
  for (const n of arbeit.values()) beschaeftigt += n
  const platz = lagerplatz(s)
  const freigehalten: Warenmenge = {}
  for (const g of s.gebaeude) if (g.stufe > 0) {
    const w = gewaehlt(g)
    if (w) freigehalten[w] = platz[WAREN[w].lager] * lageranteil(w)
    for (const r of rezepte(g.typ)) if (!g.aus.includes(r.ergibt)) freigehalten[r.ergibt] = platz[WAREN[r.ergibt].lager] * lageranteil(r.ergibt)
  }
  const neu = { schluessel, arbeit, beschaeftigt, platz, freigehalten, eigenbedarf: eigenbedarf(s) }
  gemerkt.set(s, neu)
  return neu
}

export function lage(s: Spielstand): Lage {
  const { arbeit, beschaeftigt, platz, freigehalten, eigenbedarf: bedarf } = festes(s)
  const lohn = loehne(s, beschaeftigt)
  const markt = 1 + W.marktBonus * summeStufen(s, 'markt')
  const belegt = { scheune: 0, keller: 0, holzlager: 0 }
  const voll = { scheune: 0, keller: 0, holzlager: 0 }
  for (const w in s.waren) {
    const n = s.waren[w as WareId]!
    voll[WAREN[w as WareId].lager] += n
    belegt[WAREN[w as WareId].lager] += Math.max(n, freigehalten[w as WareId] ?? 0)
  }
  for (const w in freigehalten) if (s.waren[w as WareId] === undefined) belegt[WAREN[w as WareId].lager] += freigehalten[w as WareId]!
  return {
    arbeit, lohn, platz, voll, freigehalten, belegt, eigenbedarf: bedarf, zufrieden: zufriedenheit(s),
    kaufkraft: W.laufkundschaft * ertragsfaktor(farmhausStufe(s)) * markt + lohn * (1 - s.steuer),
  }
}

const lageranteil = (w: WareId) => (W.lagerFrei as Partial<Record<WareId, number>>)[w] ?? (WAREN[w].lager === 'holzlager' ? 0 : W.lagerFrei.sonst)

/** Wie viel von dieser Ware noch hineinpasst. */
export function passtNoch(s: Spielstand, l: Lage, w: WareId): number {
  const art = WAREN[w].lager
  const da = s.waren[w] ?? 0
  return Math.max(0, l.platz[art] - (l.belegt[art] - Math.max(da, l.freigehalten[w] ?? 0)) - da)
}

/** Ändert den Bestand und hält die Zahlen der Lage aktuell. */
export function buche(s: Spielstand, l: Lage, w: WareId, n: number) {
  const art = WAREN[w].lager
  const frei = l.freigehalten[w] ?? 0
  const vorher = s.waren[w] ?? 0
  const nachher = Math.max(0, vorher + n)
  s.waren[w] = nachher
  l.voll[art] += nachher - vorher
  l.belegt[art] += Math.max(nachher, frei) - Math.max(vorher, frei)
}

const teuerster = new Map<number, number>()
/** Platz im Holzlager für den größten Ausbau, der auf dieser Farmhaus-Stufe ansteht. */
function groessterBedarf(farmhaus: number): number {
  const bekannt = teuerster.get(farmhaus)
  if (bekannt !== undefined) return bekannt
  const { stein, barren, eisenerz, edelstein, werkzeug } = W.lagerFrei
  const holzanteil = 1 - stein - barren - eisenerz - edelstein - werkzeug
  // Holz, Stein und Barren müssen jeweils in den Platz passen, der ihnen mindestens bleibt
  const summe = (typ: GebaeudeId, stufe: number) => { const k = kosten(typ, stufe); return Math.max(k.holz / holzanteil, k.stein / stein, k.barren / barren) }
  let m = summe('farmhaus', Math.min(W.hoechststufe, farmhaus + 1))
  for (const typ of GEBAEUDE_IDS) if (typ !== 'farmhaus' && bauplan(typ).ab[0]! <= farmhaus) m = Math.max(m, summe(typ, farmhaus))
  for (const g of GEBIET_IDS) if (GEBIETE[g].abFarmhaus <= farmhaus + 1) m = Math.max(m, (GEBIETE[g].reparatur?.holz ?? 0) / holzanteil)
  teuerster.set(farmhaus, m)
  return m
}

/** Platz je Lager. Vier Stunden Vollproduktion und der nächste Ausbau passen immer hinein, Lagergebäude kommen obendrauf. */
export function lagerplatz(s: Spielstand): Record<Lagerart, number> {
  const p = { ...W.lagerBasis } as Record<Lagerart, number>
  for (const g of s.gebaeude) {
    if (g.stufe < 1) continue
    if (bauplan(g.typ).art === 'lager') p[g.typ as Lagerart] += W.lagerGrund[g.typ as Lagerart] * ertragsfaktor(g.stufe)
    const wert = grundwert(g) * (1 + W.arbeiterBonus) * 60 * W.lagerStunden
    if (wert === 0) continue
    const w = gewaehlt(g)
    if (w) p[WAREN[w].lager] += wert / WAREN[w].preis
    const liste = rezepte(g.typ)
    for (const r of liste) p[WAREN[r.ergibt].lager] += wert / liste.length / gewinn(r)
  }
  p.holzlager = Math.max(p.holzlager, groessterBedarf(farmhausStufe(s)) * W.lagerPuffer)
  for (const l of LAGERARTEN) p[l] = Math.floor(p[l])
  return p
}

/** Verbrauch je Sekunde bei vollem Tempo, den ein Gebäude an Futter hat, in Münzwert. */
export function futterwert(g: Gebaeude): number {
  if (g.typ === 'pferd') return (W.pferdeFutter * ertragsfaktor(g.stufe)) / 60
  if (bauplan(g.typ).art !== 'tier') return 0
  return (grundwert(g) * W.futterAnteil) / (1 - W.futterAnteil) / 60
}

export const frisst = (typ: GebaeudeId) => FUTTER[typ] !== undefined

/** Was Tiere und Werkstätten in der nächsten halben Stunde selbst brauchen. Wird nicht von allein verkauft. */
export function eigenbedarf(s: Spielstand): Warenmenge {
  const m: Warenmenge = {}
  const dazu = (w: WareId, n: number) => { m[w] = (m[w] ?? 0) + n }
  for (const g of s.gebaeude) {
    if (g.stufe < 1) continue
    const futter = FUTTER[g.typ]
    if (futter) for (const w of futter) dazu(w, (futterwert(g) * W.eigenbedarf) / WAREN[w].preis)
    const an = rezepte(g.typ).filter((r) => !g.aus.includes(r.ergibt))
    for (const r of an) {
      const stueck = (grundwert(g) / 60 / an.length / gewinn(r)) * W.eigenbedarf
      for (const [w, n] of Object.entries(r.aus) as [WareId, number][]) dazu(w, stueck * n)
    }
  }
  return m
}

/** Darf diese Ware von allein verkauft werden? Bis zum ersten Marktstand verkauft man selbst. */
export const vonAllein = (s: Spielstand, w: WareId) => s.verkauf[w] ?? !NICHT_VON_ALLEIN.includes(w)
export const hatMarkt = (s: Spielstand) => s.gebaeude.some((g) => g.typ === 'markt' && g.stufe > 0)

export const kauflust = (preis: number, zufrieden: number) => klemme(1.6 - 0.8 * preis + (zufrieden - 50) / 200, 0, 1)

/** Ertrag in Münzwert je Sekunde bei offenem Spiel, mit allen Boni, aber ohne Rücksicht auf Futter und Zutaten. */
export function ertrag(s: Spielstand, g: Gebaeude, l: Pick<Lage, 'arbeit' | 'zufrieden'>): number {
  const grund = grundwert(g) / 60
  if (grund === 0 || g.typ === 'wohnhaus') return 0
  const plaetze = arbeitsplaetze(g)
  const besetzt = plaetze ? (l.arbeit.get(g.id) ?? 0) / plaetze : 0
  let f = 1 + W.arbeiterBonus * besetzt * (l.zufrieden / 100)
  if (g.bau) f *= W.tempoImAusbau
  if (bauplan(g.typ).art === 'feld') {
    if (g.gegossen > 0) f *= 1 + W.giessBonus
    if (s.ernteBonus > 0) f *= 1.15
  }
  return grund * f
}

/** Wert der ganzen Produktion je Minute, Maßstab für Belohnungen. */
export function gesamtproduktion(s: Spielstand, l: Lage = lage(s)): number {
  let summe = l.lohn * s.steuer
  for (const g of s.gebaeude) if (istFertig(g)) summe += ertrag(s, g, l) * 60
  return Math.max(10, summe)
}

/** Höchstens zwei Stunden eigene Produktion liegen im Gebäude, gemessen in Münzwert. */
export const gebaeudespeicher = (g: Gebaeude) => {
  const brutto = bauplan(g.typ).art === 'tier' ? 1 / (1 - W.futterAnteil) : 1
  return (grundwert(g) / 60) * brutto * W.gebaeudeSpeicher
}

/** Wie viel Münzwert schon im Gebäude liegt. Bei Herstellern zählt nur der eigene Gewinn. */
export function vorratswert(g: Gebaeude): number {
  const liste = rezepte(g.typ)
  let n = 0
  for (const w in g.vorrat) {
    const r = liste.find((e) => e.ergibt === w)
    n += g.vorrat[w as WareId]! * (r ? gewinn(r) : WAREN[w as WareId].preis)
  }
  return n
}

export const vorratsmenge = (g: Gebaeude) => Object.values(g.vorrat).reduce((a, n) => a + Math.floor(n), 0)

/** Ab wann etwas sichtbar reif ist: günstige Waren schnell, teure langsamer. */
export function reifezeit(g: Gebaeude): number {
  const w = gewaehlt(g)
  const preis = w ? WAREN[w].preis : 8
  return Math.min(REIFE.hoechst, REIFE.grund + REIFE.jeMuenze * preis)
}

/** 0 bis 3 für die vier Wachstumsbilder. */
export function reife(g: Gebaeude): 0 | 1 | 2 | 3 {
  const grund = gebaeudespeicher(g) / W.gebaeudeSpeicher
  if (grund === 0) return 0
  const zeit = vorratswert(g) / grund
  return Math.min(3, Math.floor((zeit / reifezeit(g)) * 3)) as 0 | 1 | 2 | 3
}
export const istReif = (g: Gebaeude) => g.stufe > 0 && vorratsmenge(g) > 0 && reife(g) === 3
