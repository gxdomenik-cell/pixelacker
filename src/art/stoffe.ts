import type { Farbe } from '../data/farben.ts'
import { korn, type Muster } from './zeichnen.ts'

/** Oberflächen für Wände, Dächer und Boden. Jede Fläche nutzt eine kurze Farbreihe von hell nach dunkel. */
type Drei = readonly [Farbe, Farbe, Farbe]

/** Senkrechte Bretter. `alt` macht sie krumm, lückig und verschieden hell. */
export const bretter = ([hell, mittel, dunkel]: Drei, breite = 8, alt = false, s = 0): Muster => (u, v) => {
  const wackel = alt ? Math.round(Math.sin(Math.floor(u / breite) * 2.7 + v * 0.05) * 1.2) : 0
  const k = Math.floor((u + wackel) / breite)
  const i = Math.floor(u + wackel) - k * breite
  if (i === 0) return dunkel
  if (alt && korn(k, 1, s) < 0.12 && v > 6 && korn(k, Math.floor(v / 22), s) < 0.5) return dunkel
  if (korn(k * 31 + i, Math.floor(v / 9), s) < 0.09) return dunkel
  if ((i === 2 || i === breite - 2) && Math.floor(v) % 26 === 5) return dunkel
  return i === 1 || korn(k, 7, s) < (alt ? 0.35 : 0.2) ? hell : mittel
}

/** Waagerechte Bohlen. */
export const bohlen = ([hell, mittel, dunkel]: Drei, hoehe = 7, s = 0): Muster => (u, v) => {
  const k = Math.floor(v / hoehe)
  const i = Math.floor(v) - k * hoehe
  if (i === 0) return dunkel
  if (Math.floor(u + k * 37) % 61 === 0) return dunkel
  if (korn(Math.floor(u / 8), k * 13 + i, s) < 0.1) return dunkel
  return i === hoehe - 1 ? hell : korn(k, 3, s) < 0.25 ? hell : mittel
}

/** Runde Stämme für Blockhäuser. */
export const blockwand = ([hell, mittel, dunkel]: Drei, hoehe = 9): Muster => (u, v) => {
  const i = Math.floor(v) % hoehe
  if (i === 0) return dunkel
  if (korn(Math.floor(u / 6), Math.floor(v / hoehe) * 5 + i) < 0.07) return dunkel
  return i >= hoehe - 3 ? hell : i <= 2 ? dunkel : mittel
}

export const mauer = ([hell, mittel, dunkel]: Drei, breite = 16, hoehe = 9, s = 0): Muster => (u, v) => {
  const r = Math.floor(v / hoehe)
  const versatz = r % 2 ? breite / 2 : 0
  const k = Math.floor((u + versatz) / breite)
  const i = Math.floor(u + versatz) - k * breite
  const j = Math.floor(v) - r * hoehe
  if (i === 0 || j === 0) return dunkel
  if (j === hoehe - 1 || i === 1) return hell
  return korn(k, r, s) < 0.22 ? hell : korn(k * 5 + i, r * 7 + j, s) < 0.05 ? dunkel : mittel
}

/** Unregelmäßige Feldsteine. */
export const feldstein = ([hell, mittel, dunkel]: Drei, groesse = 11, s = 0): Muster => (u, v) => {
  let nah = 99
  let zweit = 99
  let wer = 0
  const gx = Math.floor(u / groesse)
  const gy = Math.floor(v / (groesse * 0.75))
  let ny = 0
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const px = (gx + i + 0.2 + korn(gx + i, gy + j, s) * 0.6) * groesse
    const py = (gy + j + 0.2 + korn(gx + i, gy + j, s + 9) * 0.6) * groesse * 0.75
    const d = Math.hypot(u - px, (v - py) * 1.25)
    if (d < nah) { zweit = nah; nah = d; wer = (gx + i) * 31 + gy + j; ny = v - py } else if (d < zweit) zweit = d
  }
  if (zweit - nah < 1.6) return dunkel
  return ny > groesse * 0.18 || korn(wer, 2, s) < 0.2 ? hell : mittel
}

export const putzwand = ([hell, mittel, dunkel]: Drei, s = 0): Muster => (u, v) => {
  const k = korn(Math.floor(u / 3), Math.floor(v / 2), s)
  return k < 0.04 ? dunkel : k > 0.88 ? hell : mittel
}

/** Putz mit Balken. */
export const fachwerk = (putz: Muster, balken: Drei, feld = 28, hoehe = 34): Muster => (u, v) => {
  const i = Math.floor(u) % feld
  const j = Math.floor(v) % hoehe
  const schraeg = Math.floor(u / feld) % 3 === 0 && Math.abs((i / feld) * hoehe - j) < 2.2
  if (i < 4) return i === 0 ? balken[0] : i === 3 ? balken[2] : balken[1]
  if (j < 4) return j === 3 ? balken[0] : j === 0 ? balken[2] : balken[1]
  return schraeg ? balken[1] : putz(u, v)
}

/** Strohdach mit ausgefransten Lagen. */
export const strohdach = ([hell, mittel, dunkel]: Drei, s = 0, alt = false): Muster => (u, v) => {
  const lage = 15
  const franse = Math.floor(korn(Math.floor(u / 2), 1, s) * 4)
  const j = (Math.floor(v) + franse) % lage
  const r = Math.floor((v + franse) / lage)
  if (j === 0) return dunkel
  if (alt && korn(Math.floor(u / 14), r, s + 5) < 0.12) return korn(u, v, s) < 0.5 ? dunkel : 'holzDunkel'
  const k = korn(Math.floor(u / 1.5), r, s)
  if (j < 3) return k < 0.5 ? dunkel : mittel
  return k < 0.22 ? dunkel : k > 0.62 ? hell : mittel
}

/** Biberschwanz-Ziegel mit runden Enden. */
export const ziegeldach = ([hell, mittel, dunkel]: Drei, s = 0): Muster => (u, v) => {
  const hoehe = 8
  const breite = 10
  const r = Math.floor(v / hoehe)
  const uu = u + (r % 2) * (breite / 2)
  const k = Math.floor(uu / breite)
  const i = Math.floor(uu) - k * breite
  const j = Math.floor(v) - r * hoehe
  if (i === 0) return dunkel
  if (j === 0 || (j === 1 && (i === 1 || i === breite - 1))) return dunkel
  if (j <= 2) return hell
  return korn(k, r, s) < 0.16 ? hell : korn(k, r, s + 3) < 0.1 ? dunkel : mittel
}

export const schindeln = ([hell, mittel, dunkel]: Drei, s = 0): Muster => (u, v) => {
  const hoehe = 10
  const r = Math.floor(v / hoehe)
  const uu = u + korn(r, 1, s) * 9
  const k = Math.floor(uu / 7)
  const i = Math.floor(uu) - k * 7
  const j = Math.floor(v) - r * hoehe
  if (j === 0 || i === 0) return dunkel
  return j === 1 || korn(k, r, s) < 0.25 ? hell : korn(k, r, s + 1) < 0.15 ? dunkel : mittel
}

/** Dach mit breiter Goldkante unten und am First. */
export const goldkante = (dach: Muster, laenge: number): Muster => (u, v) => (v < 3 ? (v < 1 ? 'strohDunkel' : v < 2 ? 'gold' : 'akzent') : v > laenge - 4 ? (v > laenge - 2 ? 'akzent' : 'gold') : dach(u, v))

export const erdboden = (s = 0): Muster => (u, v) => { const k = korn(Math.floor(u / 2), Math.floor(v / 2), s); return k < 0.12 ? 'erdeDunkel' : k > 0.86 ? 'erdeHell' : 'erde' }
export const pflaster = ([hell, mittel, dunkel]: Drei, groesse = 12, s = 0): Muster => mauer([hell, mittel, dunkel], groesse, groesse, s)

export const HOLZ: Drei = ['holzHell', 'holz', 'holzDunkel']
export const ALTHOLZ: Drei = ['holz', 'holzDunkel', 'holzTief']
export const STEIN: Drei = ['steinHell', 'stein', 'steinDunkel']
export const PUTZ: Drei = ['putzHell', 'putz', 'putzDunkel']
export const PRACHT: Drei = ['weiss', 'putzHell', 'putz']
export const STROH: Drei = ['strohHell', 'stroh', 'strohDunkel']
export const ZIEGEL: Drei = ['ziegelHell', 'ziegel', 'ziegelDunkel']
export const SCHIEFER: Drei = ['steinHell', 'steinDunkel', 'steinTief']
export const BLAU: Drei = ['blauHell', 'blau', 'nacht']
export const GRUEN: Drei = ['laubHell', 'laub', 'laubDunkel']
export const LILA: Drei = ['lilaHell', 'lila', 'nacht']
export const TUERKIS: Drei = ['wasserHell', 'wasser', 'wasserDunkel']
export const ROT: Drei = ['rosa', 'rot', 'ziegelDunkel']
export const GOLD: Drei = ['strohHell', 'akzent', 'gold']
export const BRAUN: Drei = ['erdeHell', 'erde', 'erdeDunkel']
