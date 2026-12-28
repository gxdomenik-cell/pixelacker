import { gelaende } from '../core/land.ts'
import { KACHEL_BREITE as B, KACHEL_HOEHE as H, weltZuFeld } from '../core/raster.ts'
import { feldzufall, zufall } from '../core/zufall.ts'
import type { Jahreszeit } from '../data/album.ts'
import type { Farbe } from '../data/farben.ts'
import type { GebietId } from '../data/gebiete.ts'
import { inRaute } from './boden.ts'
import { KACHELSATZ } from './bodensatz.ts'
import { Pixelbild } from './pixelbild.ts'
import { ellipse, Iso, korn, linie, umrande } from './zeichnen.ts'

type Tausch = Partial<Record<Farbe, Farbe>>

const WINTER: Tausch = { gras: 'schnee', grasMittel: 'schnee', grasHell: 'weiss', grasDunkel: 'schneeSchatten', grasTief: 'grasMittel' }
const WINTERWIESE: Tausch = { grasDunkel: 'schneeSchatten', grasMittel: 'schnee', grasTief: 'grasDunkel', grasSchatten: 'grasTief' }

/** Bodenfarben je Gebiet und Jahreszeit. Gezeichnet wird immer die gleiche Kachel, nur in anderen Farben. */
export function bodenfarben(gebiet: GebietId, j: Jahreszeit): Tausch {
  if (j === 'winter') return WINTER
  if (gebiet === 'wald') return j === 'herbst' ? { gras: 'grasMittel', grasMittel: 'grasDunkel', grasHell: 'orange', grasDunkel: 'grasTief' } : { gras: 'grasMittel', grasMittel: 'grasDunkel', grasDunkel: 'grasTief', grasHell: 'gras' }
  if (gebiet === 'berge') return { grasHell: 'steinHell', ...(j === 'herbst' ? { grasDunkel: 'strohDunkel' } : {}) }
  return j === 'herbst' ? { grasHell: 'stroh' } : j === 'fruehling' ? { grasHell: 'laubHell' } : {}
}

export function wiesenfarben(gebiet: GebietId, j: Jahreszeit): Tausch {
  if (j === 'winter') return WINTERWIESE
  if (gebiet === 'wald') return { grasDunkel: 'grasTief', grasTief: 'grasSchatten', grasSchatten: 'laubTief', grasMittel: j === 'herbst' ? 'strohDunkel' : 'grasDunkel' }
  return j === 'herbst' ? { grasMittel: 'stroh' } : {}
}

/** Land rund um ein Wasserfeld: Bit 0 bis 7 für N, NO, O, SO, S, SW, W, NW im Raster (N = y - 1). */
const UM = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]] as const
export const uferMaske = (gebiet: GebietId, x: number, y: number) => UM.reduce((m, [i, j], b) => m | (gelaende(gebiet, x + i, y + j) === 'wasser' ? 0 : 1 << b), 0)

/** Abstand eines Punkts im Feld zum nächsten Land, in Feldern. */
function zumLand(maske: number, u: number, v: number): number {
  let d = 9
  UM.forEach(([i, j], b) => {
    if (!(maske & (1 << b))) return
    const dx = i < 0 ? u : i > 0 ? 1 - u : 0
    const dy = j < 0 ? v : j > 0 ? 1 - v : 0
    d = Math.min(d, Math.hypot(dx, dy))
  })
  // Ecken zwischen zwei Landseiten rund ausspülen
  const seiten = [maske & 1 ? v : 9, maske & 4 ? 1 - u : 9, maske & 16 ? 1 - v : 9, maske & 64 ? u : 9]
  for (let k = 0; k < 4; k++) {
    const [a, c] = [seiten[k]!, seiten[(k + 1) % 4]!]
    if (a < 0.7 && c < 0.7) d = Math.min(d, 0.7 - Math.hypot(0.7 - a, 0.7 - c))
  }
  return d
}

export const WASSERBILDER = 4

/** Eine Wasserkachel samt Ufer. `s` legt Wellen und Kante fest, `t` ist das Bild der Bewegung. */
export function wasserkachel(maske: number, s: number, t: number, j: Jahreszeit): Pixelbild {
  const b = new Pixelbild(B, H)
  const winter = j === 'winter'
  const z = zufall(s * 7919 + 5)
  const wellen = Array.from({ length: 5 }, () => ({ x: z() * B, y: z() * H, l: 5 + z() * 9, p: Math.floor(z() * WASSERBILDER) }))
  for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) {
    if (!inRaute(x, y)) continue
    const f = weltZuFeld(x + 0.5 - B / 2, y + 0.5)
    const d = zumLand(maske, f.x, f.y) + (korn(Math.floor(x / 4), Math.floor(y / 3), s) - 0.5) * 0.07
    const schaum = 0.27 + 0.025 * Math.sin((t / WASSERBILDER) * Math.PI * 2 + s)
    const farbe: Farbe = d < 0.12 ? (winter ? 'schnee' : 'grasMittel') : d < 0.15 ? (winter ? 'schneeSchatten' : 'grasTief') : d < 0.21 ? 'erdeHell' : d < 0.24 ? 'erde' : d < schaum ? 'wasserHell' : d < 0.62 ? 'wasser' : 'wasserDunkel'
    b.setze(x, y, farbe === 'wasserDunkel' && korn(Math.floor(x / 11), Math.floor(y / 2), s) < 0.1 ? 'wasser' : farbe)
  }
  for (const w of wellen) {
    const phase = (w.p + t) % WASSERBILDER
    const l = w.l * [1, 0.7, 0.35, 0.7][phase]!
    for (let i = -l / 2; i < l / 2; i++) {
      const [x, y] = [Math.round(w.x + i), Math.round(w.y - (Math.abs(i) < l / 4 ? 1 : 0))]
      if (x < 0 || y < 0 || x >= B || y >= H || !inRaute(x, y)) continue
      const f = weltZuFeld(x + 0.5 - B / 2, y + 0.5)
      if (zumLand(maske, f.x, f.y) > 0.36) b.setze(x, y, 'wasserHell')
    }
  }
  return b
}

/** Alle Kacheln, die der See braucht, auf einer Textur je Bewegungsbild. */
export function wassersatz(gebiet: GebietId, felder: number, j: Jahreszeit): { bilder: Pixelbild[]; nummer: Map<number, number> } {
  const OFFEN = 8
  const nummer = new Map<number, number>()
  const kacheln: { maske: number; s: number }[] = Array.from({ length: OFFEN }, (_, s) => ({ maske: 0, s: s + 1 }))
  for (let y = 0; y < felder; y++) for (let x = 0; x < felder; x++) {
    if (gelaende(gebiet, x, y) !== 'wasser') continue
    const maske = uferMaske(gebiet, x, y)
    if (maske === 0) { nummer.set(y * 1000 + x, Math.floor(feldzufall(7, x, y) * OFFEN)); continue }
    nummer.set(y * 1000 + x, kacheln.length)
    kacheln.push({ maske, s: 20 + x * 53 + y * 7 })
  }
  const { rand, abstand, spalten } = KACHELSATZ
  const zeilen = Math.ceil(kacheln.length / spalten)
  const bilder = Array.from({ length: WASSERBILDER }, (_, t) => {
    const satz = new Pixelbild(rand * 2 + spalten * (B + abstand) - abstand, rand * 2 + zeilen * (H + abstand) - abstand)
    kacheln.forEach((k, i) => satz.lege(wasserkachel(k.maske, k.s, t, j), rand + (i % spalten) * (B + abstand), rand + Math.floor(i / spalten) * (H + abstand)))
    return satz
  })
  return { bilder, nummer }
}

export const FELSHOEHEN = [44, 74, 108, 140] as const

/** Ein Felsblock der Bergwand, ein Feld groß. Obere Spitze des Feldes bei (ax, ay). */
export function felswand(stufe: number, s: number, j: Jahreszeit): { bild: Pixelbild; ax: number; ay: number } {
  const h = FELSHOEHEN[stufe]!
  const b = new Pixelbild(B + 8, H + h + 26)
  const i = new Iso(b, B / 2 + 4, h + 20)
  const stein = (hell: boolean) => (u: number, v: number): Farbe => {
    const spalte = Math.floor((u + korn(Math.floor(v / 13), 1, s) * 9) / 13)
    const k = korn(spalte, Math.floor(v / (11 + (spalte & 3) * 4)), s)
    const riss = (u + korn(Math.floor(v / 13), 1, s) * 9) % 13 < 1.2
    if (riss) return hell ? 'steinDunkel' : 'steinTief'
    return hell ? (k < 0.12 ? 'steinHell' : k < 0.9 ? 'stein' : 'steinDunkel') : (k < 0.1 ? 'stein' : k < 0.88 ? 'steinDunkel' : 'steinTief')
  }
  const zacke = (u: number, seite: number) => Math.round(korn(Math.floor(u / 6), seite, s) * 3)
  const ecken = [i.p(0, 1), i.p(1, 1), i.p(1, 0), i.p(0, 0)] as const
  // Linke helle und rechte schattige Seite, oben unregelmäßig
  for (let u = 0; u < 48; u++) {
    const lx = ecken[0][0] + u
    const ly = ecken[0][1] + u / 2
    const rx = ecken[1][0] + u
    const ry = ecken[1][1] - u / 2
    const zl = zacke(u, 1)
    const zr = zacke(u, 2)
    for (let v = 0; v < h + zl; v++) b.setze(lx, ly - v, stein(true)(u, v))
    for (let v = 0; v < h + zr; v++) b.setze(rx, ry - v, stein(false)(u, v))
  }
  const oben: Farbe[] = j === 'winter' ? ['weiss', 'schnee', 'schneeSchatten'] : ['steinHell', 'steinHell', 'stein']
  for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) {
    if (!inRaute(x, y)) continue

    b.setze(x + 4, y + 20, oben[Math.floor(korn(Math.floor(x / 14), Math.floor(y / 7), s + 1) * 2.7)]!)
  }
  if (j !== 'winter' && s % 3 === 0) for (let k = 0; k < 3; k++) { const [px, py] = i.p(0.3 + korn(k, 5, s) * 0.5, 0.3 + korn(k, 6, s) * 0.5, h); ellipse(b, px, py, 6, 3, 'grasMittel'); linie(b, px, py - 2, px + 1, py - 6, 'laub') }
  umrande(b)
  return { bild: b, ax: i.ox, ay: i.oy }
}

/** Wie hoch der Fels an dieser Stelle steht: je weiter hinten, desto höher. */
export function felsstufe(x: number, y: number): number {
  let d = 0
  while (d < 4 && gelaende('berge', x + d + 1, y) === 'fels' && gelaende('berge', x, y + d + 1) === 'fels') d++
  return Math.min(3, d)
}

/** Tauscht Farben einer fertigen Zeichnung. */
export function getauscht(b: Pixelbild, tausch: Tausch): Pixelbild {
  const paare = Object.entries(tausch) as [Farbe, Farbe][]
  if (paare.length === 0) return b
  const probe = new Pixelbild(1, 1)
  const wert = (f: Farbe) => { probe.setze(0, 0, f); return new Uint32Array(probe.daten.buffer)[0]! }
  const m = new Map(paare.map(([a, z]) => [wert(a), wert(z)]))
  const d = new Uint32Array(b.daten.buffer)
  for (let i = 0; i < d.length; i++) { const n = m.get(d[i]!); if (n !== undefined) d[i] = n }
  return b
}
