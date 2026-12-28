import type { Jahreszeit } from '../data/album.ts'
import type { Farbe } from '../data/farben.ts'
import { baum } from './pflanzen.ts'
import { Pixelbild } from './pixelbild.ts'
import { ellipse, korn, linie, rechteck, umrande, vieleck } from './zeichnen.ts'

/** Ferne Bäume am Horizont */
function waldrand(b: Pixelbild, y: number, j: Jahreszeit, dicht: number, s: number) {
  for (let i = 0; i * dicht < b.breite + 40; i++) { const x = i * dicht + (korn(i, 1, s) - 0.5) * dicht; b.lege(baum(korn(i, 2, s) < 0.45 ? 'laub' : 'tanne', j, i % 6), Math.round(x - 32), Math.round(y - 92 + korn(i, 3, s) * 8)) }
}
const himmel = (b: Pixelbild, bis: number) => { for (let y = 0; y < bis; y++) for (let x = 0; x < b.breite; x++) { const a = y / bis + (korn(Math.floor(x / 3), Math.floor(y / 3), 7) - 0.5) * 0.12; b.setze(x, y, a < 0.55 ? 'blauHell' : 'schnee') } }

export interface Seebild { bild: Pixelbild; wasser: number; steg: readonly [number, number]; schwimmer: readonly [number, number] }
/** Blick über den See, vorn der Steg */
export function seebild(w: number, h: number, j: Jahreszeit): Seebild {
  const b = new Pixelbild(w, h)
  const wasser = Math.round(h * 0.36)
  himmel(b, wasser)
  rechteck(b, 0, wasser - 10, w, 12, 'grasDunkel')
  waldrand(b, wasser, j, 26, 3)
  for (let y = wasser; y < h; y++) for (let x = 0; x < w; x++) {
    const t = (y - wasser) / (h - wasser)
    const welle = korn(Math.floor((x + Math.floor(y / 3) * 7) / (6 + t * 16)), Math.floor(y / 3), 5)
    b.setze(x, y, y < wasser + 2 ? 'wasserHell' : t < 0.12 ? (welle < 0.4 ? 'wasserDunkel' : 'wasser') : welle < 0.13 ? 'wasserHell' : welle > 0.8 ? 'wasserDunkel' : 'wasser')
  }
  // Seerosen und Schilf
  for (const [x, y] of [[0.82, 0.5], [0.9, 0.56], [0.12, 0.47], [0.72, 0.9]] as const) { ellipse(b, x * w, y * h, 9, 4, 'laubDunkel'); ellipse(b, x * w, y * h - 1, 8, 3, 'laub'); if (y > 0.5) { ellipse(b, x * w + 1, y * h - 4, 3, 3, 'rosa'); ellipse(b, x * w + 1, y * h - 5, 1, 1, 'weiss') } }
  for (let i = 0; i < 9; i++) { const x = w * 0.93 + (korn(i, 1, 9) - 0.5) * 34; const y = h * 0.8 + korn(i, 2, 9) * 14; linie(b, x, y, x + (korn(i, 3, 9) - 0.5) * 6, y - 34, 'laubDunkel', 2); rechteck(b, x - 1, y - 40, 4, 11, 'holzDunkel') }
  // Steg
  const [sx, sy] = [w * 0.3, h * 0.72]
  const breit = Math.min(w * 0.62, 150)
  for (const px of [sx - breit * 0.36, sx + breit * 0.3]) { rechteck(b, px, sy + 6, 7, h - sy, 'holzTief'); rechteck(b, px, sy + 6, 2, h - sy, 'holzDunkel') }
  for (let y = 0; y < h - sy; y++) {
    const t = y / (h - sy)
    const [l, r] = [sx - breit * (0.42 + t * 0.35), sx + breit * (0.36 + t * 0.3)]
    for (let x = Math.round(l); x <= r; x++) { const brett = Math.floor(Math.sqrt(y + 3) * 1.9); const fuge = brett !== Math.floor(Math.sqrt(y + 2) * 1.9); b.setze(x, sy + y, fuge || x < l + 1.5 || x > r - 1.5 ? 'umriss' : korn(brett, Math.floor(x / 11), 2) < 0.3 ? 'holzHell' : 'holz') }
  }
  linie(b, sx - breit * 0.42, sy, sx + breit * 0.36, sy, 'umriss')
  return { bild: b, wasser, steg: [Math.round(sx), Math.round(sy + 16)], schwimmer: [Math.round(w * 0.72), Math.round(h * 0.6)] }
}

/** Lichtung mit Hackklotz. Der Klotz steht bei `klotz`. */
export function lichtung(w: number, h: number, j: Jahreszeit): { bild: Pixelbild; klotz: readonly [number, number] } {
  const b = new Pixelbild(w, h)
  const boden = Math.round(h * 0.36)
  himmel(b, boden)
  waldrand(b, boden - 4, j, 17, 5)
  for (let y = boden - 6; y < h; y++) for (let x = 0; x < w; x++) { const k = korn(Math.floor(x / 5), Math.floor(y / 3), 4); if (y > boden - 6 + korn(x, 1, 3) * 6) b.setze(x, y, y < boden + 8 ? 'grasDunkel' : k < 0.12 ? 'grasHell' : k > 0.85 ? 'grasMittel' : 'gras') }
  waldrand(b, boden + 12, j, 46, 8)
  const [cx, cy] = [Math.round(w / 2), Math.round(h * 0.62)]
  ellipse(b, cx, cy + 20, 70, 18, 'erdeHell')
  for (let i = 0; i < 26; i++) rechteck(b, cx + (korn(i, 1, 6) - 0.5) * 126, cy + 12 + korn(i, 2, 6) * 18, 4, 2, i % 3 ? 'holzHell' : 'strohHell')
  // Gestapelte Scheite links und rechts
  for (const [sx, n] of [[w * 0.12, 3], [w * 0.88, 4]] as const) for (let r = 0; r < n; r++) for (let i = 0; i < n - r; i++) { const [x, y] = [sx + (i - (n - r - 1) / 2) * 15, cy + 2 - r * 12]; ellipse(b, x, y, 8, 7, 'umriss'); ellipse(b, x, y, 7, 6, 'holzDunkel'); ellipse(b, x, y, 5, 4, 'holzHell'); ellipse(b, x, y, 2, 2, 'holz') }
  // Hackklotz
  for (let y = 0; y < 26; y++) for (let x = -30; x <= 30; x++) if ((x / 30) ** 2 + (Math.max(0, y - 16) / 10) ** 2 <= 1) b.setze(cx + x, cy + y, Math.abs(x) > 28 ? 'umriss' : x < -10 ? 'holzDunkel' : korn(Math.floor(x / 4), Math.floor(y / 9), 1) < 0.3 ? 'holzTief' : x > 14 ? 'holzTief' : 'holzDunkel')
  ellipse(b, cx, cy, 31, 11, 'umriss'); ellipse(b, cx, cy, 29, 9, 'holz'); ellipse(b, cx, cy, 25, 7, 'holzHell'); ellipse(b, cx, cy, 16, 4, 'holz'); ellipse(b, cx, cy, 13, 3, 'holzHell')
  return { bild: b, klotz: [cx, cy] }
}

/** Ein Scheit, ganz oder als linke oder rechte Hälfte. Steht unten in der Bildmitte. */
export function scheit(teil: 'ganz' | 'links' | 'rechts'): Pixelbild {
  const b = new Pixelbild(44, 56)
  const [von, bis] = teil === 'ganz' ? [-15, 15] : teil === 'links' ? [-15, -1] : [1, 15]
  for (let x = von; x <= bis; x++) {
    const rund = 6 * Math.sqrt(1 - (x / 16) ** 2)
    for (let y = 10; y < 48 + rund; y++) b.setze(22 + x, y, x < -8 ? 'holz' : korn(Math.floor(x / 3), Math.floor(y / 8), 2) < 0.28 ? 'holzTief' : x > 8 ? 'holzTief' : 'holzDunkel')
    for (let y = -rund; y <= rund; y++) b.setze(22 + x, 10 + y, Math.hypot(x / 15, y / 6) > 0.86 ? 'holz' : Math.abs(Math.hypot(x / 15, y / 6) - 0.5) < 0.09 ? 'holz' : 'holzHell')
    if (teil !== 'ganz' && Math.abs(x) <= 4) for (let y = 12; y < 50; y++) b.setze(22 + x, y, korn(x, Math.floor(y / 6), 3) < 0.3 ? 'strohHell' : 'holzHell')
  }
  umrande(b)
  return b
}

/** Axt in einem Winkel: 0 steht aufrecht, 1 ist im Holz. Der Kopf trifft bei (60, 74). */
export function axt(a: number): Pixelbild {
  const b = new Pixelbild(120, 96)
  const w = -0.55 - a * 1.0
  const [fx, fy] = [60 + 52 * Math.cos(a * 0.5), 74 + 10 - a * 6]
  const kopf = a >= 1 ? ([60, 70] as const) : ([fx + Math.cos(w - 0.9) * 58, fy + Math.sin(w - 0.9) * 58] as const)
  linie(b, fx, fy, kopf[0], kopf[1], 'holz', 5)
  linie(b, fx, fy - 1, kopf[0], kopf[1] - 1, 'holzHell', 2)
  const [dx, dy] = [(kopf[0] - fx) / 58, (kopf[1] - fy) / 58]
  const p = (l: number, q: number) => [kopf[0] + dx * l + dy * q, kopf[1] + dy * l - dx * q] as const
  vieleck(b, [p(-6, -5), p(6, -5), p(5, 8), p(12, 19), p(-12, 19), p(-5, 8)], 'stein')
  vieleck(b, [p(9, 15), p(12, 19), p(-12, 19), p(-9, 15)], 'schnee')
  vieleck(b, [p(-6, -5), p(6, -5), p(6, -1), p(-6, -1)], 'steinDunkel')
  umrande(b)
  return b
}

export interface Bachbild { bild: Pixelbild; mitte: readonly [number, number]; radius: number }
/** Flaches Bachbett mit der Waschpfanne */
export function bachbild(w: number, h: number): Bachbild {
  const b = new Pixelbild(w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = korn(Math.floor((x + Math.floor(y / 4) * 9) / 14), Math.floor(y / 3), 6); b.setze(x, y, k < 0.12 ? 'wasserHell' : k > 0.72 ? 'wasserDunkel' : 'wasser') }
  for (let i = 0; i < (w * h) / 900; i++) { const [x, y, r] = [korn(i, 1, 2) * w, korn(i, 2, 2) * h, 4 + korn(i, 3, 2) * 8]; ellipse(b, x, y + 2, r, r * 0.6, 'wasserDunkel'); ellipse(b, x, y, r, r * 0.62, 'steinDunkel'); ellipse(b, x - 1, y - 1, r * 0.78, r * 0.42, 'stein') }
  for (const seite of [0, 1]) for (let y = 0; y < h; y++) { const tief = Math.min(26, w * 0.07) + Math.sin(y * 0.05 + seite * 2) * 5 + korn(Math.floor(y / 5), seite, 4) * 4; for (let x = 0; x < tief; x++) b.setze(seite ? w - 1 - x : x, y, x > tief - 4 ? 'erdeDunkel' : korn(Math.floor(x / 4), Math.floor(y / 3), 8) < 0.15 ? 'grasHell' : 'gras') }
  const mitte = [Math.round(w / 2), Math.round(h * 0.5)] as const
  const radius = Math.round(Math.min(w * 0.42, h * 0.33))
  ellipse(b, mitte[0] + 3, mitte[1] + 7, radius + 11, radius + 11, 'wasserDunkel')
  for (const [r, f] of [[11, 'umriss'], [10, 'steinHell'], [7, 'stein'], [3, 'steinTief'], [1, 'steinDunkel']] as const) ellipse(b, mitte[0], mitte[1], radius + r, radius + r, f)
  for (let i = 0; i < 90; i++) { const a = korn(i, 1, 3) * 7; const r = Math.sqrt(korn(i, 2, 3)) * radius * 0.95; const x = mitte[0] + Math.cos(a) * r; const y = mitte[1] + Math.sin(a) * r; linie(b, x, y, x + 4, y, i % 2 ? 'stein' : 'steinTief') }
  return { bild: b, mitte, radius }
}

const STEINE: readonly (readonly [Farbe, Farbe, Farbe])[] = [['rosa', 'rot', 'ziegelDunkel'], ['blauHell', 'blau', 'nacht'], ['lilaHell', 'lila', 'nacht']]
export function fundbild(art: 'gold' | 'edelstein' | 'stein', ton: number): Pixelbild {
  const b = new Pixelbild(22, 22)
  if (art === 'gold') { ellipse(b, 11, 12, 7, 5, 'gold'); ellipse(b, 8 + ton, 9, 5, 4, 'akzent'); ellipse(b, 13, 13, 4, 3, 'strohDunkel'); ellipse(b, 11, 12, 3, 2, 'gold'); rechteck(b, 7 + ton, 7, 3, 2, 'weiss') }
  else if (art === 'stein') ellipse(b, 11, 11, 6 - ton, 4, ton === 1 ? 'steinHell' : 'steinTief')
  else { const [hell, mittel, dunkel] = STEINE[ton]!; vieleck(b, [[6, 6], [16, 6], [20, 10], [11, 19], [2, 10]], mittel); vieleck(b, [[6, 6], [11, 6], [8, 10], [2, 10]], hell); vieleck(b, [[14, 10], [20, 10], [11, 19]], dunkel); rechteck(b, 7, 7, 3, 1, 'weiss') }
  umrande(b)
  return b
}

export function schwimmerbild(): Pixelbild {
  const b = new Pixelbild(13, 24)
  linie(b, 6, 2, 6, 8, 'holzTief', 2)
  ellipse(b, 6, 13, 4, 6, 'weiss')
  for (let y = 7; y < 13; y++) for (let x = 2; x < 11; x++) if (((x - 6) / 4.2) ** 2 + ((y - 13) / 6.2) ** 2 <= 1) b.setze(x, y, x < 5 ? 'rosa' : 'rot')
  umrande(b)
  return b
}
