import { ALBUM, ALBUM_IDS, eintrag, type AlbumId, type Jahreszeit, type Tageszeit } from '../data/album.ts'
import { DEKO, DEKO_BELOHNUNG, DEKO_IDS } from '../data/deko.ts'
import { bauplan, type TierId } from '../data/gebaeude.ts'
import { GEBIET_IDS, type GebietId } from '../data/gebiete.ts'
import { WAREN, WAREN_IDS, type WareId } from '../data/waren.ts'
import { EREIGNISSE as E } from '../data/wirtschaft.ts'
import type { Meldung } from './ablauf.ts'
import { rund } from './formeln.ts'
import { farmhausStufe } from './land.ts'
import { gesamtproduktion, gewaehlt, summeStufen } from './produktion.ts'
import { zaehle, type Angebot, type Gebaeude, type Spielstand } from './stand.ts'
import { feldzufall } from './zufall.ts'

/** Was die Regeln von außen wissen müssen: wohin gerade geschaut wird und welche Zeit es ist. */
export interface Umgebung { ort: GebietId; tageszeit: Tageszeit; jahreszeit: Jahreszeit }

export const tageszeitVon = (stunde: number): Tageszeit => (stunde >= 6 && stunde < 9 ? 'morgen' : stunde >= 9 && stunde < 18 ? 'tag' : stunde >= 18 && stunde < 21 ? 'abend' : 'nacht')
/** Nordhalbkugel, nach Kalendermonat (0 bis 11) und Tag. */
export function jahreszeitVon(monat: number, tag: number): Jahreszeit {
  const n = monat * 100 + tag
  return n >= 220 && n < 521 ? 'fruehling' : n >= 521 && n < 823 ? 'sommer' : n >= 823 && n < 1121 ? 'herbst' : 'winter'
}

/** Nächster Zufallswert des Spielstands, wiederholbar. */
export const wurf = (s: Spielstand) => feldzufall(s.startwert, s.wurf++, 4711)
const zwischen = (s: Spielstand, [a, b]: readonly [number, number]) => a + wurf(s) * (b - a)
export const waehle = <T>(s: Spielstand, liste: readonly T[]): T => liste[Math.floor(wurf(s) * liste.length)]!

function gewichtet<T>(s: Spielstand, liste: readonly T[], gewicht: (t: T) => number): T | null {
  const summe = liste.reduce((a, t) => a + gewicht(t), 0)
  if (summe <= 0) return null
  let w = wurf(s) * summe
  for (const t of liste) if ((w -= gewicht(t)) < 0) return t
  return liste.at(-1) ?? null
}

const HAEUFIGKEIT = [0, 10, 5, 2.2, 1] as const
const neuBevorzugt = (s: Spielstand, id: AlbumId) => (s.album[id] ? 1 : E.neuesBevorzugt)

/** Wählt einen Albumeintrag, der jetzt vorkommen kann. Die Jahreszeit macht ihn nur häufiger, sperrt aber nie. */
export function losfund(s: Spielstand, u: Umgebung, gruppen: readonly string[], gebiet: GebietId = u.ort): AlbumId | null {
  const moeglich = ALBUM_IDS.filter((i) => { const e = eintrag(i); return gruppen.includes(e.gruppe) && e.gebiete.includes(gebiet) && e.zeiten.includes(u.tageszeit) })
  return gewichtet(s, moeglich, (i) => HAEUFIGKEIT[eintrag(i).selten]! * neuBevorzugt(s, i) * (eintrag(i).jahreszeit === u.jahreszeit ? E.jahreszeitBevorzugt : 1))
}

/** Welches Tier in einem Stall lebt. */
export function tierart(g: Gebaeude): TierId | null {
  switch (g.typ) {
    case 'gefluegel': return gewaehlt(g) === 'entenei' ? 'ente' : 'huhn'
    case 'kuh': case 'schaf': case 'ziege': case 'schwein': return g.typ
    // Der zweite Pferdestall beherbergt Esel
    case 'pferd': return g.id % 2 === 0 ? 'esel' : 'pferd'
    default: return null
  }
}

function nachwuchs(s: Spielstand, melde: (m: Meldung) => void) {
  const staelle = s.gebaeude.filter((g) => g.stufe > 0 && tierart(g))
  if (staelle.length === 0) return
  const g = waehle(s, staelle)
  const art = tierart(g)!
  const farbe = gewichtet(s, [0, 1, 2, 3], (f) => { const id = `${art}_${f}` as AlbumId; return HAEUFIGKEIT[ALBUM[id].selten]! * neuBevorzugt(s, id) }) ?? 0
  s.nachwuchs = s.nachwuchs.filter((j) => j.alter < E.nachwuchsDauer).slice(-11)
  s.nachwuchs.push({ gebaeude: g.id, farbe, alter: 0 })
  zaehle(s, 'nachwuchs')
  const id = `${art}_${farbe}` as AlbumId
  const neu = !s.album[id]
  s.album[id] = (s.album[id] ?? 0) + 1
  melde({ art: 'nachwuchs', gebaeude: g.id, farbe, neu })
}

export function haendlerAngebote(s: Spielstand): Angebot[] {
  const wert = gesamtproduktion(s)
  const stufe = farmhausStufe(s)
  const deko = wurf(s) < 0.6 ? waehle(s, DEKO_BELOHNUNG) : waehle(s, DEKO_IDS.filter((d) => DEKO[d].ab >= Math.min(8, stufe)))
  const knapp = (stufe >= 16 ? ['stein', 'barren', 'holz'] : stufe >= 9 ? ['stein', 'holz'] : ['holz', 'stein']) as WareId[]
  const roh = waehle(s, knapp)
  const menge = Math.max(5, rund((wert * 6) / WAREN[roh].preis))
  // Angekauft wird, was da ist: am liebsten etwas Wertvolles
  const vorrat = WAREN_IDS.filter((w) => (s.waren[w] ?? 0) >= 5 && w !== 'holz' && w !== 'stein' && w !== 'barren')
  const kauf = vorrat.length ? waehle(s, vorrat) : 'weizen'
  const kaufmenge = Math.max(5, rund(Math.min((s.waren[kauf] ?? 0) * 0.8, (wert * 8) / WAREN[kauf].preis)))
  return [
    { art: 'deko', deko, menge: 1, muenzen: rund(Math.max(150, wert * 5)), weg: false },
    { art: 'rohstoff', ware: roh, menge, muenzen: rund(menge * WAREN[roh].preis * 1.2), weg: false },
    { art: 'ankauf', ware: kauf, menge: kaufmenge, muenzen: rund(kaufmenge * WAREN[kauf].preis * 1.8), weg: false },
  ]
}

/** Alles, was nur bei offenem Spiel vorbeikommt. Verpassen kostet nichts. */
export function ereignisse(s: Spielstand, dt: number, melde: (m: Meldung) => void, u: Umgebung = { ort: 'farm', tageszeit: 'tag', jahreszeit: 'sommer' }) {
  if (s.stoerung) {
    s.stoerung.rest -= dt
    if (s.stoerung.rest <= 0) { s.stoerung = null; s.naechsteStoerung = zwischen(s, E.stoerungAlle) }
  } else if ((s.naechsteStoerung -= dt) <= 0) {
    const felder = s.gebaeude.filter((g) => g.stufe > 0 && bauplan(g.typ).art === 'feld')
    const staelle = s.gebaeude.filter((g) => g.stufe > 0 && bauplan(g.typ).art === 'tier')
    const kraehen = staelle.length === 0 || (felder.length > 0 && wurf(s) < 0.5)
    const ziel = kraehen ? felder : staelle
    if (ziel.length > 0) {
      s.stoerung = { art: kraehen ? 'kraehen' : 'ausreisser', gebaeude: waehle(s, ziel).id, rest: E.stoerungDauer }
      melde({ art: 'stoerung' })
    }
    s.naechsteStoerung = zwischen(s, E.stoerungAlle)
  }

  if (s.fund) {
    s.fund.rest -= dt
    if (s.fund.rest <= 0 || s.fund.gebiet !== u.ort) s.fund = null
  } else if ((s.naechsterFund -= dt) <= 0) {
    const id = losfund(s, u, ['wild', 'insekt'])
    if (id) { s.fund = { eintrag: id, gebiet: u.ort, rest: E.fundDauer }; melde({ art: 'fund' }) }
    s.naechsterFund = zwischen(s, E.fundAlle) * (1 - E.hochsitzWirkung * summeStufen(s, 'hochsitz'))
  }

  if (s.offen.dorf) {
    if (s.haendler) {
      s.haendler.rest -= dt
      if (s.haendler.rest <= 0 || s.haendler.angebote.every((a) => a.weg)) s.haendler = null
    } else if ((s.naechsterHaendler -= dt) <= 0) {
      s.haendler = { rest: E.haendlerDauer, angebote: haendlerAngebote(s) }
      s.naechsterHaendler = E.haendlerAlle
      melde({ art: 'haendler' })
    }
  }

  if ((s.naechsterNachwuchs -= dt) <= 0) {
    nachwuchs(s, melde)
    s.naechsterNachwuchs = zwischen(s, E.nachwuchsAlle)
  }
}

export const offeneGebiete = (s: Spielstand) => GEBIET_IDS.filter((g) => s.offen[g])
