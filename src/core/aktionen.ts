import { DEKO, type DekoId } from '../data/deko.ts'
import { bauplan, GEBAEUDE_IDS, type GebaeudeId } from '../data/gebaeude.ts'
import { GEBIETE, HINDERNISSE, type GebietId } from '../data/gebiete.ts'
import { KLEIDUNG } from '../data/kleidung.ts'
import { WAREN, type WareId } from '../data/waren.ts'
import { HELFER_STUFEN, WIRTSCHAFT as W } from '../data/wirtschaft.ts'
import { abholen, trogFuellen } from './ablauf.ts'
import type { Aussehen } from './figur.ts'
import { bauzeit, klemme, kosten } from './formeln.ts'
import { belegung, farmhausStufe, flaecheFrei, passtHin, zuwuchern } from './land.ts'
import { arbeitsplaetze, frisst, kauflust, lage, summeStufen, zufriedenheit } from './produktion.ts'
import { kopie, neuesGebaeude, zaehle, type Gebaeude, type Hindernis, type Kosten, type Spielstand, type Warenmenge } from './stand.ts'

/** Warum etwas gerade nicht geht. Die Sätze dazu stehen in src/data/texte.ts. */
export type Grund = 'muenzen' | 'holz' | 'stein' | 'barren' | 'helfer' | 'platz' | 'farmhaus' | 'hoechststufe' | 'anzahl' | 'imBau' | 'gebiet' | 'fortschritt' | 'bewohner' | 'laden' | 'fest' | 'nichts' | 'lager' | 'hunger'
export type Ergebnis<T = object> = ({ ok: true } & T) | { ok: false; grund: Grund }
const nein = (grund: Grund) => ({ ok: false, grund }) as const

export const finde = (s: Spielstand, id: number) => s.gebaeude.find((g) => g.id === id)

export const bauhelfer = (s: Spielstand) => {
  const gesamt = W.bauhelferStart + W.bauhelferBei.filter((n) => farmhausStufe(s) >= n).length
  const beschaeftigt = s.gebaeude.filter((g) => g.bau).length + Object.keys(s.reparatur).length
  return { gesamt, frei: Math.max(0, gesamt - beschaeftigt) }
}

export function fehlt(s: Spielstand, k: Kosten): Grund | null {
  if (s.muenzen < k.muenzen) return 'muenzen'
  if ((s.waren.holz ?? 0) < k.holz) return 'holz'
  if ((s.waren.stein ?? 0) < k.stein) return 'stein'
  if ((s.waren.barren ?? 0) < k.barren) return 'barren'
  return null
}

function zahle(s: Spielstand, k: Kosten) {
  s.muenzen -= k.muenzen
  for (const w of ['holz', 'stein', 'barren'] as const) if (k[w]) s.waren[w] = (s.waren[w] ?? 0) - k[w]
}

export const erlaubt = (typ: GebaeudeId, farmhaus: number) => bauplan(typ).ab.filter((a) => a <= farmhaus).length
export const vorhanden = (s: Spielstand, typ: GebaeudeId) => s.gebaeude.filter((g) => g.typ === typ).length

export function kannBauen(s: Spielstand, typ: GebaeudeId): Ergebnis<{ kosten: Kosten; zeit: number }> {
  const p = bauplan(typ)
  if (!s.offen[p.gebiet]) return nein('gebiet')
  if (vorhanden(s, typ) >= p.ab.length) return nein('anzahl')
  if (vorhanden(s, typ) >= erlaubt(typ, farmhausStufe(s))) return nein('farmhaus')
  const k = kosten(typ, 1)
  const g = fehlt(s, k)
  if (g) return nein(g)
  if (bauhelfer(s).frei === 0) return nein('helfer')
  return { ok: true, kosten: k, zeit: bauzeit(typ, 1) }
}

export function baue(s: Spielstand, typ: GebaeudeId, x: number, y: number): Ergebnis<{ gebaeude: Gebaeude }> {
  const kann = kannBauen(s, typ)
  if (!kann.ok) return kann
  if (!passtHin(s, typ, x, y)) return nein('platz')
  zahle(s, kann.kosten)
  const g: Gebaeude = { ...neuesGebaeude(s.naechsteId++, typ, bauplan(typ).gebiet, x, y), bau: { rest: kann.zeit, dauer: kann.zeit }, bezahlt: kann.kosten }
  s.gebaeude.push(g)
  return { ok: true, gebaeude: g }
}

/** Wie weit es bis zur nächsten Farmhaus-Stufe ist: 80 % aller derzeit möglichen Gebäudestufen. */
export function farmhausFortschritt(s: Spielstand) {
  const f = farmhausStufe(s)
  const moeglich = GEBAEUDE_IDS.reduce((a, typ) => a + erlaubt(typ, f), 0) * f
  const soll = Math.ceil(moeglich * W.farmhausAnteil)
  const ist = s.gebaeude.reduce((a, g) => a + g.stufe, 0)
  return { ist, soll, moeglich, erfuellt: ist >= soll }
}

export function kannAusbauen(s: Spielstand, g: Gebaeude): Ergebnis<{ kosten: Kosten; zeit: number }> {
  if (g.bau) return nein('imBau')
  if (g.stufe >= W.hoechststufe) return nein('hoechststufe')
  if (g.typ === 'farmhaus') { if (!farmhausFortschritt(s).erfuellt) return nein('fortschritt') } else if (g.stufe >= farmhausStufe(s)) return nein('farmhaus')
  const k = kosten(g.typ, g.stufe + 1)
  const f = fehlt(s, k)
  if (f) return nein(f)
  if (bauhelfer(s).frei === 0) return nein('helfer')
  return { ok: true, kosten: k, zeit: bauzeit(g.typ, g.stufe + 1) }
}

export function baueAus(s: Spielstand, g: Gebaeude): Ergebnis {
  const kann = kannAusbauen(s, g)
  if (!kann.ok) return kann
  zahle(s, kann.kosten)
  g.bau = { rest: kann.zeit, dauer: kann.zeit }
  for (const k of ['muenzen', 'holz', 'stein', 'barren'] as const) g.bezahlt[k] += kann.kosten[k]
  return { ok: true }
}

export function verschiebe(s: Spielstand, g: Gebaeude, x: number, y: number): Ergebnis {
  if (!passtHin(s, g.typ, x, y, g.id)) return nein('platz')
  g.x = x
  g.y = y
  return { ok: true }
}

/** Gibt alles Bezahlte zurück, auch über das Lager hinaus, und bringt den Vorrat in Sicherheit. */
export function reisseAb(s: Spielstand, g: Gebaeude): Ergebnis<{ zurueck: Kosten }> {
  if (g.typ === 'farmhaus' || g.typ === 'rathaus') return nein('fest')
  for (const w in g.vorrat) s.waren[w as WareId] = (s.waren[w as WareId] ?? 0) + g.vorrat[w as WareId]!
  s.muenzen += g.bezahlt.muenzen
  for (const w of ['holz', 'stein', 'barren'] as const) if (g.bezahlt[w]) s.waren[w] = (s.waren[w] ?? 0) + g.bezahlt[w]
  s.gebaeude.splice(s.gebaeude.indexOf(g), 1)
  if (s.stoerung?.gebaeude === g.id) s.stoerung = null
  s.nachwuchs = s.nachwuchs.filter((j) => j.gebaeude !== g.id)
  return { ok: true, zurueck: g.bezahlt }
}

export function raeume(s: Spielstand, h: Hindernis): Ergebnis {
  if (h.rest !== null) return nein('imBau')
  const p = HINDERNISSE[h.art]
  if (s.muenzen < p.muenzen) return nein('muenzen')
  s.muenzen -= p.muenzen
  h.rest = p.dauer
  return { ok: true }
}

export function repariere(s: Spielstand, gebiet: GebietId): Ergebnis {
  const { reparatur: r, abFarmhaus } = GEBIETE[gebiet]
  if (!r || s.offen[gebiet]) return nein('nichts')
  if (s.reparatur[gebiet]) return nein('imBau')
  if (farmhausStufe(s) < abFarmhaus) return nein('farmhaus')
  const k = { muenzen: r.muenzen, holz: r.holz, stein: 0, barren: 0 }
  const f = fehlt(s, k)
  if (f) return nein(f)
  if (bauhelfer(s).frei === 0) return nein('helfer')
  zahle(s, k)
  s.reparatur[gebiet] = { rest: r.dauer, dauer: r.dauer }
  return { ok: true }
}

export function ernte(s: Spielstand, g: Gebaeude): Ergebnis<{ waren: Warenmenge }> {
  if (Object.keys(g.vorrat).length === 0) return nein('nichts')
  const waren = abholen(s, lage(s), g)
  return Object.keys(waren).length ? { ok: true, waren } : nein('lager')
}

export function fuettere(s: Spielstand, g: Gebaeude): Ergebnis {
  if (g.stufe < 1 || !frisst(g.typ) || g.futter > W.futterVorrat * 0.95) return nein('nichts')
  if (trogFuellen(s, lage(s), g, false) <= 0) return nein('hunger')
  zaehle(s, 'gefuettert')
  return { ok: true }
}

export function giesse(s: Spielstand, g: Gebaeude): Ergebnis {
  if (g.stufe < 1 || bauplan(g.typ).art !== 'feld' || g.gegossen > W.giessDauer * 0.8) return nein('nichts')
  g.gegossen = W.giessDauer
  zaehle(s, 'gegossen')
  return { ok: true }
}

/** Andere Pflanze, anderes Tier, anderer Fisch: kostenlos, und was schon reif ist, bleibt erhalten. */
export function waehleWare(g: Gebaeude, w: WareId) {
  if (bauplan(g.typ).waren?.includes(w)) g.wahl = w
}

export function schalteRezept(g: Gebaeude, w: WareId) {
  if (g.aus.includes(w)) g.aus = g.aus.filter((r) => r !== w)
  else g.aus.push(w)
}

export function verkaufswert(s: Spielstand, w: WareId, menge: number) {
  const n = klemme(Math.floor(menge), 0, Math.floor(s.waren[w] ?? 0))
  const preis = s.preise[w] ?? 1
  const stueck = WAREN[w].preis * preis
  const kunden = Math.min(n, Math.floor((s.kaufkraft * kauflust(preis, zufriedenheit(s))) / stueck))
  const grosshandel = n - kunden
  return { menge: n, kunden, grosshandel, muenzen: kunden * stueck + grosshandel * WAREN[w].preis * W.grosshandel, anKunden: kunden * stueck }
}

/** Selbst verkaufen: erst an die Kundschaft zum eigenen Preis, den Rest nimmt der Großhändler zum halben Grundpreis. */
export function verkaufe(s: Spielstand, w: WareId, menge: number, auchGrosshandel = true): Ergebnis<{ muenzen: number; menge: number }> {
  const v = verkaufswert(s, w, menge)
  const n = auchGrosshandel ? v.menge : v.kunden
  if (n <= 0) return nein('nichts')
  const muenzen = auchGrosshandel ? v.muenzen : v.anKunden
  s.waren[w] = (s.waren[w] ?? 0) - n
  s.kaufkraft -= v.anKunden
  s.muenzen += muenzen
  if (v.kunden > 0) s.zuletztVerkauft[w] = 1200
  zaehle(s, 'verkauft', n)
  zaehle(s, 'eingenommen', muenzen)
  return { ok: true, muenzen, menge: n }
}

export const setzePreis = (s: Spielstand, w: WareId, preis: number) => { s.preise[w] = Math.round(klemme(preis, W.preisMin, W.preisMax) * 20) / 20 }
export const setzeSteuer = (s: Spielstand, satz: number) => { s.steuer = Math.round(klemme(satz, 0, W.steuerHoechst) * 100) / 100 }
export const setzeArbeiter = (g: Gebaeude, n: number | null) => { g.arbeiter = n === null ? null : klemme(Math.round(n), 0, arbeitsplaetze(g)) }

export function helferAusbau(s: Spielstand, wer: 'ernte' | 'tier'): Ergebnis<{ muenzen: number }> {
  const h = s.helfer[wer]
  if (s.bewohner < W.helferAb) return nein('bewohner')
  const naechste = HELFER_STUFEN[h.stufe]
  if (!naechste) return nein('hoechststufe')
  return s.muenzen < naechste.muenzen ? nein('muenzen') : { ok: true, muenzen: naechste.muenzen }
}

export function bildeHelferAus(s: Spielstand, wer: 'ernte' | 'tier'): Ergebnis {
  const kann = helferAusbau(s, wer)
  if (!kann.ok) return kann
  s.muenzen -= kann.muenzen
  s.helfer[wer].stufe++
  return { ok: true }
}

export const ladenStufe = (s: Spielstand) => summeStufen(s, 'deko')

export function kannDeko(s: Spielstand, art: DekoId): Ergebnis<{ geschenkt: boolean }> {
  if ((s.dekoLager[art] ?? 0) > 0) return { ok: true, geschenkt: true }
  const d = DEKO[art]
  if (d.muenzen === 0 || ladenStufe(s) < d.ab) return nein('laden')
  return s.muenzen < d.muenzen ? nein('muenzen') : { ok: true, geschenkt: false }
}

export function stelleDeko(s: Spielstand, art: DekoId, gebiet: GebietId, x: number, y: number): Ergebnis<{ id: number }> {
  const kann = kannDeko(s, art)
  if (!kann.ok) return kann
  const [b, t] = DEKO[art].groesse
  if (!flaecheFrei(s, gebiet, x, y, b, t)) return nein('platz')
  if (kann.geschenkt) { s.dekoLager[art]!--; if (s.dekoLager[art] === 0) delete s.dekoLager[art] } else s.muenzen -= DEKO[art].muenzen
  const id = s.naechsteId++
  s.deko.push({ id, art, gebiet, x, y })
  return { ok: true, id }
}

export function verschiebeDeko(s: Spielstand, id: number, x: number, y: number): Ergebnis {
  const d = s.deko.find((e) => e.id === id)
  if (!d) return nein('nichts')
  const [b, t] = DEKO[d.art].groesse
  if (!flaecheFrei(s, d.gebiet, x, y, b, t, id)) return nein('platz')
  d.x = x
  d.y = y
  return { ok: true }
}

/** Weggeräumte Deko kommt ins Dekolager und lässt sich kostenlos wieder aufstellen. */
export function raeumeDeko(s: Spielstand, id: number) {
  const i = s.deko.findIndex((d) => d.id === id)
  if (i < 0) return
  const [d] = s.deko.splice(i, 1)
  s.dekoLager[d!.art] = (s.dekoLager[d!.art] ?? 0) + 1
}

export const besitzt = (s: Spielstand, teil: string) => KLEIDUNG[teil]?.quelle === 'start' || s.kleidung.includes(teil)

export function kaufeKleidung(s: Spielstand, teil: string): Ergebnis {
  const k = KLEIDUNG[teil]
  if (!k || besitzt(s, teil)) return nein('nichts')
  if (k.quelle === 'erfolg' || summeStufen(s, 'schneider') < 1) return nein('laden')
  if (s.muenzen < k.muenzen) return nein('muenzen')
  s.muenzen -= k.muenzen
  s.kleidung.push(teil)
  return { ok: true }
}

/** Neues Aussehen beim Friseur. Umziehen allein ist immer kostenlos. */
export function friseur(s: Spielstand, neu: Aussehen): Ergebnis {
  const ohneKleidung = (a: Aussehen) => JSON.stringify({ ...a, outfit: null })
  if (ohneKleidung(neu) !== ohneKleidung(s.figur)) {
    if (summeStufen(s, 'friseur') < 1) return nein('laden')
    if (s.muenzen < W.friseurPreis) return nein('muenzen')
    s.muenzen -= W.friseurPreis
  }
  s.figur = kopie(neu)
  return { ok: true }
}

export function handle(s: Spielstand, nr: number): Ergebnis {
  const a = s.haendler?.angebote[nr]
  if (!a || a.weg) return nein('nichts')
  if (a.art === 'ankauf') {
    if ((s.waren[a.ware!] ?? 0) < a.menge) return nein('nichts')
    s.waren[a.ware!]! -= a.menge
    s.muenzen += a.muenzen
    zaehle(s, 'verkauft', a.menge)
    zaehle(s, 'eingenommen', a.muenzen)
  } else {
    if (s.muenzen < a.muenzen) return nein('muenzen')
    s.muenzen -= a.muenzen
    if (a.art === 'deko') s.dekoLager[a.deko!] = (s.dekoLager[a.deko!] ?? 0) + 1
    else s.waren[a.ware!] = (s.waren[a.ware!] ?? 0) + a.menge
  }
  a.weg = true
  zaehle(s, 'haendler')
  return { ok: true }
}

/** Wege für Figuren: frei ist, wo weder Gebäude noch Gestrüpp noch Wasser ist. Wege und Blumen darf man betreten. */
export function begehbar(s: Spielstand, gebiet: GebietId): (x: number, y: number) => boolean {
  const belegt = belegung(s, gebiet)
  return (x, y) => {
    const b = belegt.get(y * 1000 + x)
    if (b) {
      if (b.was !== 'deko') return false
      if (DEKO[b.d.art].gruppe !== 'weg') return false
    }
    return flaecheFrei(s, gebiet, x, y, 1, 1, undefined, new Map())
  }
}

/** Nach dem Laden oder nach Änderungen an den Tabellen: neues Land zuwuchern lassen. */
export const landPruefen = (s: Spielstand) => { for (const g of Object.keys(s.offen) as GebietId[]) if (s.offen[g]) zuwuchern(s, g) }
