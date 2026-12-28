import type { Jahreszeit } from '../data/album.ts'
import type { Farbe } from '../data/farben.ts'
import type { GebietId } from '../data/gebiete.ts'
import { bodenfarben, getauscht } from './gelaende.ts'
import { gebaeudebild } from './gebaeude.ts'
import { baum } from './pflanzen.ts'
import { Pixelbild } from './pixelbild.ts'
import { ellipse, korn, linie, umrande } from './zeichnen.ts'
import type { GebaeudeId } from '../data/gebaeude.ts'

export type Orte = Record<GebietId, readonly [x: number, y: number]>
/** Wo die Gebiete liegen, als Anteil von Breite und Höhe */
export const ORTE_HOCH: Orte = { berge: [0.52, 0.17], wald: [0.25, 0.39], see: [0.75, 0.46], dorf: [0.6, 0.68], farm: [0.3, 0.85] }
export const ORTE_QUER: Orte = { farm: [0.15, 0.72], dorf: [0.46, 0.65], wald: [0.27, 0.27], see: [0.79, 0.68], berge: [0.76, 0.27] }
const WEGE: readonly (readonly [GebietId, GebietId])[] = [['farm', 'dorf'], ['farm', 'wald'], ['dorf', 'see'], ['wald', 'berge']]

type Punkt = readonly [number, number]
const bogen = (a: Punkt, b: Punkt, biegung: number, n = 60): Punkt[] => {
  const m: Punkt = [(a[0] + b[0]) / 2 - (b[1] - a[1]) * biegung, (a[1] + b[1]) / 2 + (b[0] - a[0]) * biegung]
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n; const u = 1 - t; return [u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], u * u * a[1] + 2 * u * t * m[1] + t * t * b[1]] as const })
}

/** Halbe Größe: Aus je vier Punkten bleibt die häufigste Farbe, bei Gleichstand die dunklere, damit Umrisse erhalten bleiben. */
export function halbiert(b: Pixelbild): Pixelbild {
  const z = new Pixelbild(Math.ceil(b.breite / 2), Math.ceil(b.hoehe / 2))
  const d = new Uint32Array(b.daten.buffer)
  const n = new Uint32Array(z.daten.buffer)
  for (let y = 0; y < z.hoehe; y++) for (let x = 0; x < z.breite; x++) {
    const vier = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, k]) => (x * 2 + i! < b.breite && y * 2 + k! < b.hoehe ? d[(y * 2 + k!) * b.breite + x * 2 + i!]! : 0)).filter((f) => f !== 0)
    if (vier.length < 2) continue
    const hell = (f: number) => (f & 255) + ((f >> 8) & 255) + ((f >> 16) & 255)
    let beste = vier[0]!
    let zahl = 0
    for (const f of vier) { const m = vier.filter((g) => g === f).length; if (m > zahl || (m === zahl && hell(f) < hell(beste))) { beste = f; zahl = m } }
    n[y * z.breite + x] = beste
  }
  return z
}

/** Die große gemalte Übersicht, passend zu jeder Bildschirmgröße. */
export function uebersichtsbild(w: number, h: number, orte: Orte, j: Jahreszeit, phase: number): Pixelbild {
  const b = new Pixelbild(w, h)
  const p = (g: GebietId): Punkt => [orte[g][0] * w, orte[g][1] * h]
  // Wiese mit großen Flecken
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fleck = Math.sin(x * 0.021 + y * 0.013) + Math.sin(x * 0.011 - y * 0.027 + 2) + korn(Math.floor(x / 7), Math.floor(y / 4), 3) * 0.9
    const rand = Math.min(x, y, w - 1 - x, h - 1 - y)
    const k = korn(x, y, 8)
    b.setze(x, y, rand < 16 + korn(Math.floor(x / 9), Math.floor(y / 9), 2) * 12 ? 'grasDunkel' : k < 0.012 ? 'grasHell' : k > 0.985 ? 'grasDunkel' : fleck > 1.35 ? 'grasMittel' : 'gras')
  }
  const strich = (punkte: Punkt[], breite: number, f: Farbe, rauh = 0) => { for (const [i, [x, y]] of punkte.entries()) { const r = breite / 2 + (rauh ? (korn(i, 1, 4) - 0.5) * rauh : 0); ellipse(b, x, y, r, r * 0.72, f) } }
  // Fluss von den Bergen in den See und weiter am Dorf vorbei
  const fluss = [...bogen(p('berge'), p('see'), -0.22, 160), ...bogen(p('see'), [w * 0.5, h + 20], 0.2, 160)]
  strich(fluss, 19, 'erdeHell', 3)
  strich(fluss, 15, 'wasser', 3)
  for (const [i, [x, y]] of fluss.entries()) if (i % 9 < 4) b.setze(x + 2, y, 'wasserHell')
  // Wege
  for (const [von, nach] of WEGE) { const weg = bogen(p(von), p(nach), von === 'farm' && nach === 'wald' ? 0.18 : -0.15, 170); strich(weg, 13, 'erdeDunkel', 2); strich(weg, 10, 'erdeHell', 2); for (const [i, [x, y]] of weg.entries()) if (i % 4 === 0) b.setze(x + (korn(i, 2, 1) - 0.5) * 7, y + (korn(i, 3, 1) - 0.5) * 5, 'erde') }
  // See
  const [sx, sy] = p('see')
  for (const [r, f] of [[74, 'erdeHell'], [71, 'wasserHell'], [66, 'wasser'], [54, 'wasserDunkel']] as const) for (let y = -r; y <= r; y++) for (let x = -r * 1.3; x <= r * 1.3; x++) { const winkel = Math.atan2(y, x); if (Math.hypot(x / 1.3, y / 0.62) < r + Math.sin(winkel * 3 + 1) * 6 + Math.sin(winkel * 5) * 3) b.setze(sx + x, sy + y, f) }
  for (let i = 0; i < 26; i++) { const [x, y] = [sx + (korn(i, 1, 6) - 0.5) * 120, sy + (korn(i, 2, 6) - 0.5) * 56]; linie(b, x, y, x + 5, y, 'wasserHell') }

  // Alles Stehende von hinten nach vorn
  const baeume = new Map<string, Pixelbild>()
  const klein = (art: 'laub' | 'tanne' | 'birke', v: number) => { const k = art + v; if (!baeume.has(k)) baeume.set(k, halbiert(baum(art, j, v))); return baeume.get(k)! }
  const stehend: { y: number; male: () => void }[] = []
  const haus = (typ: GebaeudeId, x: number, y: number, ph = phase, v = 0) => stehend.push({ y, male: () => { const g = gebaeudebild(typ, ph, v); for (const teil of [g.bild, g.vorn]) if (teil) b.lege(halbiert(teil), Math.round(x - g.ax / 2), Math.round(y - g.ay / 2)) } })
  const pflanze = (art: 'laub' | 'tanne' | 'birke', x: number, y: number, v: number) => stehend.push({ y, male: () => b.lege(klein(art, v), Math.round(x - 16), Math.round(y - 46)) })
  const [bx, by] = p('berge')
  for (const [dx, dy, hoch, breit] of [[-70, 4, 66, 58], [64, 2, 76, 64], [-4, 14, 104, 84]] as const) stehend.push({ y: by + dy - 20, male: () => berg(b, bx + dx, by + dy + 18, breit, hoch, j) })
  haus('mine', bx - 14, by + 8); haus('steinbruch', bx + 46, by + 10)
  const [wx, wy] = p('wald')
  for (let i = 0; i < 46; i++) { const a = i * 2.4; const r = 8 + Math.sqrt(i) * 9.5; pflanze(i % 3 === 0 ? 'laub' : 'tanne', wx + Math.cos(a) * r * 1.2, wy + 20 + Math.sin(a) * r * 0.62, i % 6) }
  haus('holzfaeller', wx + 4, wy + 36)
  haus('steg', sx - 66, sy - 4); haus('bootshaus', sx - 44, sy + 34)
  const [dx, dy] = p('dorf')
  haus('wohnhaus', dx - 56, dy - 28, phase, 1); haus('wohnhaus', dx + 58, dy - 26, phase, 3); haus('rathaus', dx, dy - 34); haus('wohnhaus', dx - 74, dy + 4, phase, 0); haus('markt', dx + 60, dy + 8); haus('wohnhaus', dx - 34, dy + 22, phase, 4); haus('wohnhaus', dx + 22, dy + 26, phase, 2)
  const [fx, fy] = p('farm')
  haus('farmhaus', fx, fy - 40); haus('getreide', fx - 62, fy - 8, 0); haus('scheune', fx + 66, fy - 22); haus('getreide', fx - 34, fy + 6, 0); haus('muehle', fx - 80, fy - 34); haus('gefluegel', fx + 30, fy + 10)
  // Einzelne Bäume, wo sonst nichts ist
  const frei = (x: number, y: number) => (Object.keys(orte) as GebietId[]).every((g) => Math.hypot((x - p(g)[0]) / 1.35, y - p(g)[1]) > 74) && fluss.every(([a, c]) => Math.hypot(x - a, y - c) > 18) && WEGE.every(([v, n]) => bogen(p(v), p(n), v === 'farm' && n === 'wald' ? 0.18 : -0.15, 40).every(([a, c]) => Math.hypot(x - a, y - c) > 15))
  for (let i = 0; i < (w * h) / 2600; i++) { const [x, y] = [korn(i, 11, 5) * w, korn(i, 12, 5) * h]; if (frei(x, y)) pflanze(i % 4 === 0 ? 'tanne' : i % 7 === 0 ? 'birke' : 'laub', x, y, i % 6) }
  for (const s of stehend.sort((a, c) => a.y - c.y)) s.male()
  return getauscht(b, j === 'winter' ? bodenfarben('farm', j) : {})
}

function berg(b: Pixelbild, cx: number, unten: number, breit: number, hoch: number, j: Jahreszeit) {
  const t = new Pixelbild(breit * 2 + 8, hoch + 8)
  const schnee = j === 'winter' ? 0.62 : 0.32
  for (let y = 0; y < hoch; y++) {
    const a = y / hoch
    const l = breit * a ** 0.86
    for (let x = -Math.round(l + (korn(Math.floor(y / 5), 1, breit) - 0.5) * 9); x <= l + (korn(Math.floor(y / 5), 2, breit) - 0.5) * 9; x++) {
      const grat = Math.sin(y * 0.11 + breit) * 5 + a * 9
      const licht = x < grat
      const zacke = schnee + Math.sin(x * 0.45) * 0.05 + korn(Math.floor(x / 5), 3, breit) * 0.09
      const k = korn(Math.floor((x + y * 0.4) / 9), Math.floor(y / 8), breit)
      t.setze(breit + 4 + x, y + 4, a < zacke ? (licht ? 'weiss' : 'schneeSchatten') : licht ? (k < 0.25 ? 'steinHell' : 'stein') : k < 0.3 ? 'steinTief' : 'steinDunkel')
    }
  }
  umrande(t)
  b.lege(t, Math.round(cx - breit - 4), Math.round(unten - hoch - 4))
}
