import { ALBUM_IDS, eintrag, type AlbumId } from '../data/album.ts'
import { DEKO_BELOHNUNG, type DekoId } from '../data/deko.ts'
import { ERFOLGE, type Erfolg } from '../data/erfolge.ts'
import { GEBAEUDE_IDS, bauplan } from '../data/gebaeude.ts'
import { SETS } from '../data/kleidung.ts'
import { WAREN } from '../data/waren.ts'
import { EREIGNISSE, GESCHENK, MINISPIELE, TAGESZIELE, WIRTSCHAFT as W } from '../data/wirtschaft.ts'
import { losfund, offeneGebiete, waehle, wurf, type Umgebung } from './ereignisse.ts'
import { rund } from './formeln.ts'
import { farmhausStufe } from './land.ts'
import { gesamtproduktion, grundwert, zufriedenheit } from './produktion.ts'
import { zaehle, type MinispielId, type Spielstand, type Tagesziel } from './stand.ts'

export interface Lohn { muenzen: number; deko?: DekoId; kleidung?: string; holz?: number }

/** Belohnungen wachsen mit der Farm: gemessen in Minuten Gesamtproduktion. */
export const minutenWert = (s: Spielstand, minuten: number) => rund(gesamtproduktion(s) * minuten)

function gib(s: Spielstand, l: Lohn): Lohn {
  s.muenzen += l.muenzen
  if (l.deko) s.dekoLager[l.deko] = (s.dekoLager[l.deko] ?? 0) + 1
  if (l.holz) s.waren.holz = (s.waren.holz ?? 0) + l.holz
  if (l.kleidung) for (const t of SETS[l.kleidung] ?? [l.kleidung]) if (!s.kleidung.includes(t)) s.kleidung.push(t)
  return l
}

export const alleStufen = GEBAEUDE_IDS.reduce((a, g) => a + bauplan(g).ab.length, 0) * W.hoechststufe
export const istVollendet = (s: Spielstand) => s.gebaeude.reduce((a, g) => a + g.stufe, 0) >= alleStufen

/** Aktueller Stand eines Erfolgs. */
export function messwert(s: Spielstand, mass: string): number {
  const album = (gruppe?: string) => (Object.keys(s.album) as AlbumId[]).filter((i) => !gruppe || eintrag(i)?.gruppe === gruppe).length
  switch (mass) {
    case 'farmhaus': return farmhausStufe(s)
    case 'vollausbau': return istVollendet(s) ? 1 : 0
    case 'pflanzenarten': return Object.keys(s.zaehler).filter((z) => z.startsWith('ernte_')).length
    case 'warenarten': return Object.keys(s.zaehler).filter((z) => z.startsWith('werk_')).length
    case 'album': return album()
    case 'album_fell': return album('fell')
    case 'album_fisch': return album('fisch')
    case 'bewohner': return s.bewohner
    case 'zufriedenheit': return Math.floor(zufriedenheit(s))
    case 'deko': return s.deko.length
    case 'helferarten': return (s.helfer.ernte.stufe > 0 ? 1 : 0) + (s.helfer.tier.stufe > 0 ? 1 : 0)
    case 'helferstufen': return s.helfer.ernte.stufe + s.helfer.tier.stufe
    case 'gebiete': return offeneGebiete(s).length
    case 'geschenke': return s.geschenke
    default: return Math.floor(s.zaehler[mass] ?? 0)
  }
}

export const erfolgBereit = (s: Spielstand, e: Erfolg) => !s.erfolge.includes(e.id) && messwert(s, e.mass) >= e.ziel
export const bereiteErfolge = (s: Spielstand) => ERFOLGE.filter((e) => erfolgBereit(s, e))

export function holeErfolg(s: Spielstand, id: string): Lohn | null {
  const e = ERFOLGE.find((x) => x.id === id)
  if (!e || !erfolgBereit(s, e)) return null
  s.erfolge.push(id)
  return gib(s, { muenzen: minutenWert(s, e.minuten), ...(e.deko ? { deko: e.deko } : {}), ...(e.kleidung ? { kleidung: e.kleidung } : {}) })
}

/** Trägt einen Fund ins Album ein. Nur der erste zahlt sich aus, jeder zehnte neue bringt besondere Deko. */
export function entdecke(s: Spielstand, id: AlbumId): { neu: boolean; lohn: Lohn } {
  const neu = !s.album[id]
  s.album[id] = (s.album[id] ?? 0) + 1
  if (!neu) return { neu, lohn: gib(s, { muenzen: minutenWert(s, 0.5) }) }
  const n = Object.keys(s.album).length
  return { neu, lohn: gib(s, { muenzen: minutenWert(s, GESCHENK.albumMinuten[eintrag(id).selten - 1]!), ...(n % 10 === 0 ? { deko: waehle(s, DEKO_BELOHNUNG) } : {}) }) }
}

export function tippeFund(s: Spielstand) {
  if (!s.fund) return null
  const id = s.fund.eintrag
  s.fund = null
  return { id, ...entdecke(s, id) }
}

export type Stoerungslohn = { art: 'muenzen'; muenzen: number } | { art: 'bonus' } | { art: 'fund'; id: AlbumId; neu: boolean; lohn: Lohn }

export function behebeStoerung(s: Spielstand, u: Umgebung): Stoerungslohn | null {
  if (!s.stoerung) return null
  zaehle(s, s.stoerung.art)
  s.stoerung = null
  const w = wurf(s)
  if (w < 0.3) {
    const id = losfund(s, u, ['wild', 'insekt'], 'farm')
    if (id) return { art: 'fund', id, ...entdecke(s, id) }
  }
  if (w < 0.55) { s.ernteBonus = EREIGNISSE.ernteBonusDauer; return { art: 'bonus' } }
  return { art: 'muenzen', ...gib(s, { muenzen: minutenWert(s, EREIGNISSE.stoerungMinuten) }) }
}

export const minispielAnteil = (s: Spielstand, art: MinispielId) => MINISPIELE.belohnung[Math.min(MINISPIELE.belohnung.length - 1, s.minispiele[art].ermuedung)]!

/** Belohnung nach einem Minispiel. `leistung` geht von 0 bis 1. */
export function minispielLohn(s: Spielstand, art: MinispielId, leistung: number): Lohn {
  const m = s.minispiele[art]
  const anteil = minispielAnteil(s, art) * leistung
  m.ermuedung = Math.min(MINISPIELE.belohnung.length - 1, m.ermuedung + 1)
  zaehle(s, 'minispiel')
  zaehle(s, art === 'holz' ? 'gehackt' : art === 'gold' ? 'gewaschen' : 'angelspiele')
  const wert = gesamtproduktion(s) * MINISPIELE.minuten * anteil
  if (art !== 'holz') return gib(s, { muenzen: rund(wert) })
  const holzJeMinute = s.gebaeude.reduce((a, g) => a + (g.typ === 'holzfaeller' || g.typ === 'holzplatz' ? grundwert(g) / WAREN.holz.preis : 0), 4)
  const holz = Math.min(rund(holzJeMinute * MINISPIELE.minuten * 2 * anteil), Math.floor(wert / 2))
  return gib(s, { muenzen: rund(wert - holz * 2), holz })
}

export function geschenkBereit(s: Spielstand, tag: string) { return s.geschenkTag !== tag }

export function holeGeschenk(s: Spielstand, tag: string): Lohn | null {
  if (!geschenkBereit(s, tag)) return null
  s.geschenkTag = tag
  s.geschenke++
  return gib(s, { muenzen: minutenWert(s, GESCHENK.minuten), ...(s.geschenke % 3 === 0 ? { deko: waehle(s, DEKO_BELOHNUNG) } : {}) })
}

type Zielart = keyof typeof TAGESZIELE

/** Drei Ziele, neu um Mitternacht. Nicht Abgeholtes vom Vortag wird gutgeschrieben, damit nichts verloren geht. */
export function pruefeTagesziele(s: Spielstand, tag: string) {
  if (s.tagesziele.tag === tag) return
  s.tagesziele.ziele.forEach((_, i) => holeTagesziel(s, i))
  const stufe = farmhausStufe(s)
  const arten = (Object.keys(TAGESZIELE) as Zielart[]).filter((a) => {
    if (TAGESZIELE[a].ab > stufe) return false
    if (a === 'geraeumt') return s.hindernisse.farm.length >= 8
    if (a === 'minispiel') return s.offen.wald
    if (a === 'gebaut') return !istVollendet(s)
    if (a === 'gegossen') return true
    if (a === 'gefuettert') return s.gebaeude.some((g) => g.stufe > 0 && bauplan(g.typ).art === 'tier') && s.helfer.tier.stufe < 5
    if (a === 'hergestellt') return s.gebaeude.some((g) => g.stufe > 0 && bauplan(g.typ).art === 'hersteller')
    return true
  })
  const ziele: Tagesziel[] = []
  while (ziele.length < GESCHENK.ziele && arten.length > 0) {
    const art = arten.splice(Math.floor(wurf(s) * arten.length), 1)[0]!
    const z = TAGESZIELE[art]
    ziele.push({ art, ziel: rund(z.menge * z.wachstum ** (stufe - 1)), stand: s.zaehler[art] ?? 0, belohnt: false })
  }
  s.tagesziele = { tag, ziele }
}

export const zielstand = (s: Spielstand, z: Tagesziel) => Math.min(z.ziel, Math.floor((s.zaehler[z.art] ?? 0) - z.stand))

export function holeTagesziel(s: Spielstand, nr: number): Lohn | null {
  const z = s.tagesziele.ziele[nr]
  if (!z || z.belohnt || zielstand(s, z) < z.ziel) return null
  z.belohnt = true
  zaehle(s, 'tagesziele')
  return gib(s, { muenzen: minutenWert(s, GESCHENK.zielMinuten) })
}

export const albumStand = (s: Spielstand) => ({ gefunden: Object.keys(s.album).length, gesamt: ALBUM_IDS.length })
