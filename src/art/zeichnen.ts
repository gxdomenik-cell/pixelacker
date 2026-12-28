import { dunkler, type Farbe } from '../data/farben.ts'
import type { Pixelbild } from './pixelbild.ts'

/** Farbe an einer Stelle der Fläche, null lässt den Punkt frei. u läuft nach rechts, v nach oben, beides in Bildpunkten. */
export type Muster = (u: number, v: number) => Farbe | null
export type Fuellung = Farbe | Muster
const als = (f: Fuellung): Muster => (typeof f === 'string' ? () => f : f)

/** Schneller fester Zufall je Punkt, 0 bis 1. */
export function korn(a: number, b: number, s = 0): number {
  let h = Math.imul(Math.floor(a) + 1013, 374761393) ^ Math.imul(Math.floor(b) + 2027, 668265263) ^ Math.imul(s + 1, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1103515245)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export function rechteck(b: Pixelbild, x: number, y: number, breite: number, hoehe: number, f: Fuellung) {
  const m = als(f)
  for (let j = 0; j < hoehe; j++) for (let i = 0; i < breite; i++) { const c = m(i, hoehe - 1 - j); if (c) b.setze(Math.round(x) + i, Math.round(y) + j, c) }
}

/** u und v laufen hier von -1 bis 1, v nach oben. */
export function ellipse(b: Pixelbild, cx: number, cy: number, rx: number, ry: number, f: Fuellung) {
  const m = als(f)
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const u = (x + 0.5 - cx) / rx
    const v = -(y + 0.5 - cy) / ry
    if (u * u + v * v > 1) continue
    const c = m(u, v)
    if (c) b.setze(x, y, c)
  }
}

/** Kugelig schattiert, Licht von oben links. */
export const rund3 = (hell: Farbe, mittel: Farbe, dunkel: Farbe, grenze = 0): Muster => (u, v) => {
  const l = -u * 0.62 + v * 0.78 + grenze
  return l > 0.45 ? hell : l > -0.28 ? mittel : dunkel
}
export const kugel = (b: Pixelbild, cx: number, cy: number, rx: number, ry: number, hell: Farbe, mittel: Farbe = dunkler(hell), dunkel: Farbe = dunkler(mittel)) => ellipse(b, cx, cy, rx, ry, rund3(hell, mittel, dunkel))

export function linie(b: Pixelbild, x0: number, y0: number, x1: number, y1: number, f: Farbe, dicke = 1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / n)
    const y = Math.round(y0 + ((y1 - y0) * i) / n)
    for (let j = 0; j < dicke; j++) for (let k = 0; k < dicke; k++) b.setze(x + k - Math.floor((dicke - 1) / 2), y + j - Math.floor((dicke - 1) / 2), f)
  }
}

export type P = readonly [number, number]

/** Beliebiges Vieleck. u und v sind Bildpunkte im Bild. */
export function vieleck(b: Pixelbild, punkte: readonly P[], f: Fuellung) {
  const m = als(f)
  const oben = Math.floor(Math.min(...punkte.map((p) => p[1])))
  const unten = Math.ceil(Math.max(...punkte.map((p) => p[1])))
  for (let y = oben; y <= unten; y++) {
    const schnitte: number[] = []
    for (let i = 0; i < punkte.length; i++) {
      const [ax, ay] = punkte[i]!
      const [bx, by] = punkte[(i + 1) % punkte.length]!
      const my = y + 0.5
      if (ay <= my !== by <= my) schnitte.push(ax + ((my - ay) / (by - ay)) * (bx - ax))
    }
    schnitte.sort((p, q) => p - q)
    for (let i = 0; i + 1 < schnitte.length; i += 2) for (let x = Math.ceil(schnitte[i]! - 0.5); x < schnitte[i + 1]! - 0.5; x++) { const c = m(x, y); if (c) b.setze(x, y, c) }
  }
}

/** Zieht einen Umriss um alles Gezeichnete. */
export function umrande(b: Pixelbild, f: Farbe = 'umriss') {
  const { breite: w, hoehe: h, daten } = b
  const voll = new Uint8Array(w * h)
  for (let i = 0; i < voll.length; i++) voll[i] = daten[i * 4 + 3]! > 0 ? 1 : 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x
    if (voll[i]) continue
    if ((x > 0 && voll[i - 1]) || (x < w - 1 && voll[i + 1]) || (y > 0 && voll[i - w]) || (y < h - 1 && voll[i + w])) b.setze(x, y, f)
  }
}

/** Zeichnet aus Zeilen mit Kürzeln, ein Zeichen je Punkt. Leerzeichen und Punkt bleiben frei. */
export function male(b: Pixelbild, x: number, y: number, zeilen: readonly string[], farben: Record<string, Farbe>, faktor = 1) {
  zeilen.forEach((z, j) => [...z].forEach((c, i) => {
    const f = farben[c]
    if (f) for (let a = 0; a < faktor; a++) for (let d = 0; d < faktor; d++) b.setze(x + i * faktor + d, y + j * faktor + a, f)
  }))
}

/** Eine schräge Welt aus Feldern auf der Zeichenfläche. (ox, oy) ist die obere Spitze von Feld (0,0) am Boden. */
export class Iso {
  readonly b: Pixelbild
  readonly ox: number
  readonly oy: number
  constructor(b: Pixelbild, ox: number, oy: number) { this.b = b; this.ox = ox; this.oy = oy }

  p(x: number, y: number, h = 0): [number, number] { return [this.ox + (x - y) * 48, this.oy + (x + y) * 24 - h] }

  /** Parallelogramm ab `von`, entlang `u` (Bildpunkte nach rechts) und `v`. Damit laufen Fugen immer sauber im Verhältnis 2:1. */
  private flaeche(von: P, u: P, v: P, lu: number, lv: number, m: Muster) {
    const det = u[0] * v[1] - u[1] * v[0]
    if (Math.abs(det) < 1e-9) return
    const ecken = [von, [von[0] + u[0] * lu, von[1] + u[1] * lu], [von[0] + v[0] * lv, von[1] + v[1] * lv], [von[0] + u[0] * lu + v[0] * lv, von[1] + u[1] * lu + v[1] * lv]] as const
    const x0 = Math.floor(Math.min(...ecken.map((e) => e[0])))
    const x1 = Math.ceil(Math.max(...ecken.map((e) => e[0])))
    const y0 = Math.floor(Math.min(...ecken.map((e) => e[1])))
    const y1 = Math.ceil(Math.max(...ecken.map((e) => e[1])))
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - von[0]
      const dy = y + 0.5 - von[1]
      const a = (dx * v[1] - dy * v[0]) / det
      const c = (u[0] * dy - u[1] * dx) / det
      if (a < 0 || a >= lu || c < 0 || c >= lv) continue
      const f = m(a, c)
      if (f) this.b.setze(x, y, f)
    }
  }

  /** Wand, die nach links unten zeigt (vom Licht getroffen): von x0 bis x1 auf der Linie y. */
  wandL(x0: number, x1: number, y: number, h0: number, h1: number, f: Fuellung) { this.flaeche(this.p(x0, y, h0), [1, 0.5], [0, -1], (x1 - x0) * 48, h1 - h0, als(f)) }

  /** Wand, die nach rechts unten zeigt (im Schatten): von y1 (links) bis y0 (rechts) auf der Linie x. */
  wandR(x: number, y0: number, y1: number, h0: number, h1: number, f: Fuellung, schatten = true) {
    const m = als(f)
    this.flaeche(this.p(x, y1, h0), [1, -0.5], [0, -1], (y1 - y0) * 48, h1 - h0, schatten ? (u, v) => { const c = m(u, v); return c && dunkler(c) } : m)
  }

  /** Waagerechte Fläche. u läuft entlang x, v entlang y, je 48 Punkte je Feld. */
  oben(x0: number, y0: number, x1: number, y1: number, h: number, f: Fuellung) { this.flaeche(this.p(x0, y0, h), [1, 0.5], [-1, 0.5], (x1 - x0) * 48, (y1 - y0) * 48, als(f)) }

  quader(x0: number, y0: number, x1: number, y1: number, h0: number, h1: number, seite: Fuellung, oben: Fuellung) {
    this.wandR(x1, y0, y1, h0, h1, seite)
    this.wandL(x0, x1, y1, h0, h1, seite)
    this.oben(x0, y0, x1, y1, h1, oben)
  }

  /** Schräge Dachfläche von der Traufe zum First. `u` läuft an der Traufe entlang, `v` die Schräge hinauf. */
  private schraege(a: P, richtung: P, laenge: number, hinauf: P, m: Muster) {
    const lv = Math.max(1, Math.abs(hinauf[1]), Math.abs(hinauf[0]) / 2)
    this.flaeche(a, richtung, [hinauf[0] / lv, hinauf[1] / lv], laenge, lv, m)
  }

  /** Satteldach, First entlang x: sichtbar sind die Fläche nach links unten und der Giebel nach rechts unten. */
  dachX(x0: number, y0: number, x1: number, y1: number, h: number, hoehe: number, dach: Muster, giebel: Fuellung | null, ueber = 0.14) {
    const mitte = (y0 + y1) / 2
    const halb = (y1 - y0) / 2 + ueber
    const ab = (hoehe * ueber) / ((y1 - y0) / 2)
    // Rückseite blitzt oben am First hervor
    this.schraege(this.p(x0 - ueber, y0 - ueber, h - ab), [1, 0.5], (x1 - x0 + 2 * ueber) * 48, [-halb * 48, halb * 24 - hoehe - ab], (u, v) => { const c = dach(u, v); return c && dunkler(dunkler(c)) })
    if (giebel) this.giebelR(x1, y0, y1, h, hoehe, giebel)
    this.schraege(this.p(x0 - ueber, y1 + ueber, h - ab), [1, 0.5], (x1 - x0 + 2 * ueber) * 48, [halb * 48, -halb * 24 - hoehe - ab], dach)
    // Ortgang: Brett an der Giebelkante
    const [ax, ay] = this.p(x1 + ueber, y1 + ueber, h - ab)
    const [fx, fy] = this.p(x1 + ueber, mitte, h + hoehe)
    const [bx, by] = this.p(x1 + ueber, y0 - ueber, h - ab)
    for (let d = 0; d < 3; d++) { linie(this.b, ax, ay + d, fx, fy + d, d === 0 ? 'holzHell' : d === 1 ? 'holz' : 'holzTief'); linie(this.b, fx, fy + d, bx, by + d, d === 0 ? 'holz' : d === 1 ? 'holzDunkel' : 'holzTief') }
  }

  /** Satteldach, First entlang y: sichtbar sind die Fläche nach rechts unten und der Giebel nach links unten. */
  dachY(x0: number, y0: number, x1: number, y1: number, h: number, hoehe: number, dach: Muster, giebel: Fuellung | null, ueber = 0.14) {
    const mitte = (x0 + x1) / 2
    const halb = (x1 - x0) / 2 + ueber
    const ab = (hoehe * ueber) / ((x1 - x0) / 2)
    this.schraege(this.p(x0 - ueber, y1 + ueber, h - ab), [1, -0.5], (y1 - y0 + 2 * ueber) * 48, [halb * 48, halb * 24 - hoehe - ab], dach)
    if (giebel) this.giebelL(x0, x1, y1, h, hoehe, giebel)
    this.schraege(this.p(x1 + ueber, y1 + ueber, h - ab), [1, -0.5], (y1 - y0 + 2 * ueber) * 48, [-halb * 48, -halb * 24 - hoehe - ab], (u, v) => { const c = dach(u, v); return c && dunkler(c) })
    const [ax, ay] = this.p(x0 - ueber, y1 + ueber, h - ab)
    const [fx, fy] = this.p(mitte, y1 + ueber, h + hoehe)
    const [bx, by] = this.p(x1 + ueber, y1 + ueber, h - ab)
    for (let d = 0; d < 3; d++) { linie(this.b, ax, ay + d, fx, fy + d, d === 0 ? 'holzHell' : d === 1 ? 'holz' : 'holzTief'); linie(this.b, fx, fy + d, bx, by + d, d === 0 ? 'holzHell' : d === 1 ? 'holz' : 'holzTief') }
  }

  giebelR(x: number, y0: number, y1: number, h: number, hoehe: number, f: Fuellung) {
    const m = als(f)
    const l = (y1 - y0) * 48
    this.wandR(x, y0, y1, h, h + hoehe, (u, v) => (v < hoehe * (1 - Math.abs(u / l - 0.5) * 2) ? m(u, v) : null))
  }
  giebelL(x0: number, x1: number, y: number, h: number, hoehe: number, f: Fuellung) {
    const m = als(f)
    const l = (x1 - x0) * 48
    this.wandL(x0, x1, y, h, h + hoehe, (u, v) => (v < hoehe * (1 - Math.abs(u / l - 0.5) * 2) ? m(u, v) : null))
  }

  /** Zeltdach mit Spitze in der Mitte. */
  zelt(x0: number, y0: number, x1: number, y1: number, h: number, hoehe: number, dach: Muster, ueber = 0.14) {
    const s = this.p((x0 + x1) / 2, (y0 + y1) / 2, h + hoehe)
    const l = this.p(x0 - ueber, y1 + ueber, h - 4)
    const v = this.p(x1 + ueber, y1 + ueber, h - 4)
    const r = this.p(x1 + ueber, y0 - ueber, h - 4)
    const hinten = this.p(x0 - ueber, y0 - ueber, h - 4)
    vieleck(this.b, [hinten, r, s, l], (x, y) => { const c = dach(x, 400 - y); return c && dunkler(c) })
    vieleck(this.b, [l, v, s], (x, y) => dach(x - l[0], v[1] - y - (v[0] - x) * -0.5 + (x - l[0]) * 0))
    vieleck(this.b, [v, r, s], (x, y) => { const c = dach(x - v[0], v[1] - y + (v[0] - x) * 0.5); return c && dunkler(c) })
    linie(this.b, v[0], v[1], s[0], s[1], 'umriss')
  }

  /** Weicher Schlagschatten am Boden, als dunkleres Gras. */
  schatten(x0: number, y0: number, x1: number, y1: number, f: Farbe = 'grasTief') { this.oben(x0, y0, x1, y1, 0, (u, v) => ((Math.floor(u) + Math.floor(v)) % 2 === 0 || (u > 3 && v > 3) ? f : null)) }
}
