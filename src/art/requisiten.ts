import { dunkler, heller, type Farbe } from '../data/farben.ts'
import type { Pixelbild } from './pixelbild.ts'
import { ALTHOLZ, bohlen, bretter, GOLD, HOLZ, mauer, PUTZ, putzwand, STEIN, strohdach, STROH } from './stoffe.ts'
import { ellipse, Iso, korn, kugel, linie, rechteck, rund3, vieleck, type Fuellung } from './zeichnen.ts'

/** Zeichenfläche mit zweiter Ebene für alles, was nachts leuchtet. */
export interface Blatt { i: Iso; b: Pixelbild; licht: Iso; vorn: Iso; rauch: [number, number][]; phase: number }

export function umrandet(b: Pixelbild, x0: number, y0: number, x1: number, y1: number, f: Fuellung) {
  rechteck(b, x0 - 1, y0, x1 - x0 + 2, y1 - y0, 'umriss')
  rechteck(b, x0, y0 - 1, x1 - x0, y1 - y0 + 2, 'umriss')
  rechteck(b, x0, y0, x1 - x0, y1 - y0, f)
}

export function fass({ i, b }: Blatt, x: number, y: number, h = 0, groesse = 1) {
  const [px, py] = i.p(x, y, h)
  const r = 8 * groesse
  const hoch = 18 * groesse
  ellipse(b, px, py, r + 1, r / 2 + 1, 'umriss')
  rechteck(b, px - r - 1, py - hoch, 2 * r + 2, hoch, 'umriss')
  ellipse(b, px, py, r, r / 2, 'holzDunkel')
  rechteck(b, px - r, py - hoch, 2 * r, hoch, (u, v) => (Math.floor(v) === 4 || Math.floor(v) === Math.floor(hoch - 4) ? 'steinTief' : Math.floor(u) % 4 === 3 ? 'holzTief' : u < r * 0.8 ? 'holz' : 'holzDunkel'))
  ellipse(b, px, py - hoch, r + 1, r / 2 + 1, 'umriss')
  ellipse(b, px, py - hoch, r, r / 2, 'holzHell')
}

export function kiste({ i, b }: Blatt, x: number, y: number, g = 0.28, inhalt?: Farbe, h = 0) {
  const s = new Iso(b, i.ox, i.oy - h)
  kante(s, x, y, x + g, y + g, 0, 13)
  s.quader(x, y, x + g, y + g, 0, 12, bohlen(HOLZ, 4), inhalt ? (u, v) => (korn(Math.floor(u / 3), Math.floor(v / 3)) < 0.35 ? heller(inhalt) : korn(Math.floor(u / 3), Math.floor(v / 3)) > 0.8 ? dunkler(inhalt) : inhalt) : bretter(HOLZ, 4))
}

/** Dunkler Grund, der als Umriss um einen Quader stehen bleibt. */
export function kante(i: Iso, x0: number, y0: number, x1: number, y1: number, h0: number, h1: number, f: Farbe = 'umriss') {
  const [lx, ly] = i.p(x0, y1, h0)
  const [vx, vy] = i.p(x1, y1, h0)
  const [rx, ry] = i.p(x1, y0, h0)
  const [ox, oy] = i.p(x0, y0, h1)
  vieleck(i.b, [[lx - 1, ly - (h1 - h0)], [ox, oy - 1], [rx + 1, ry - (h1 - h0)], [rx + 1, ry + 1], [vx, vy + 1.5], [lx - 1, ly + 1]], f)
}

export function heuballen({ i }: Blatt, x: number, y: number, b = 0.45, t = 0.3, h0 = 0) {
  kante(i, x, y, x + b, y + t, h0, h0 + 15)
  i.quader(x, y, x + b, y + t, h0, h0 + 14, (u, v) => (Math.floor(u) % 9 === 4 ? 'holzDunkel' : korn(u / 2, v) < 0.3 ? 'strohDunkel' : 'stroh'), strohdach(STROH, 3))
}

/** Gestapelte Stämme, die Schnittflächen zeigen nach links unten. */
export function stapel({ i, b }: Blatt, x0: number, y0: number, breite: number, tiefe: number, lagen: number) {
  const r = 5
  for (let l = 0; l < lagen; l++) {
    const n = Math.floor((breite * 48) / (2 * r)) - (l % 2)
    for (let k = 0; k < n; k++) {
      const x = x0 + ((k + 0.5 + (l % 2) / 2) * 2 * r) / 48
      const [ax, ay] = i.p(x, y0, l * 8 + r)
      const [px, py] = i.p(x, y0 + tiefe, l * 8 + r)
      const f = korn(k, l) < 0.4 ? 'holzDunkel' : 'erde'
      vieleck(b, [[ax - 3, ay - r], [ax + 4, ay - r + 2], [px + 5, py + 2], [px - 3, py - r]], (_u, v) => (v % 5 === 0 ? 'holzTief' : f))
      ellipse(b, px, py, r + 0.6, r + 0.6, 'umriss')
      ellipse(b, px, py, r - 0.4, r - 0.4, (u, v) => (u * u + v * v < 0.15 ? 'holz' : u * u + v * v < 0.5 ? 'holzHell' : 'strohHell'))
    }
  }
}

export function blumen({ b }: Pick<Blatt, 'b'>, x: number, y: number, farben: readonly Farbe[], breite = 14, s = 0) {
  for (let k = 0; k < breite; k += 1) { const h = 2 + Math.floor(korn(k, 1, s) * 4); for (let j = 0; j < h; j++) b.setze(x + k, y - j, korn(k, j, s) < 0.4 ? 'laubDunkel' : 'laub') }
  for (let k = 1; k < breite - 1; k += 3) { const h = 4 + Math.floor(korn(k, 5, s) * 3); const f = farben[Math.floor(korn(k, 9, s) * farben.length)]!; b.setze(x + k, y - h, f); b.setze(x + k + 1, y - h, f); b.setze(x + k, y - h - 1, heller(f)); b.setze(x + k + 1, y - h + 1, dunkler(f)) }
}

export function busch(b: Pixelbild, x: number, y: number, r: number, s = 0, farben: readonly [Farbe, Farbe, Farbe] = ['laubHell', 'laub', 'laubDunkel']) {
  ellipse(b, x, y - r * 0.7, r + 1.4, r * 0.85 + 1.4, 'umriss')
  ellipse(b, x, y - r * 0.7, r, r * 0.85, laubwerk(farben, r, s))
}

/** Blattwerk: kugelig beleuchtet, mit einzelnen Blattbüscheln. */
export const laubwerk = ([hell, mittel, dunkel]: readonly [Farbe, Farbe, Farbe], r: number, s = 0) => (u: number, v: number): Farbe => {
  const k = korn(Math.floor((u + 1) * r * 0.45), Math.floor((v + 1) * r * 0.5), s)
  const l = -u * 0.55 + v * 0.8 + (k - 0.5) * 0.75
  return l > 0.5 ? hell : l > -0.2 ? mittel : l > -0.85 ? dunkel : dunkler(dunkel)
}

export function laterne(z: Blatt, x: number, y: number, gold = false) {
  const { i, b, licht } = z
  const [px, py] = i.p(x, y)
  const f: Farbe = gold ? 'gold' : 'steinTief'
  ellipse(b, px, py, 5, 3, 'umriss')
  rechteck(b, px - 1, py - 38, 3, 38, (u) => (u < 1 ? heller(f) : f))
  umrandet(b, px - 4, py - 51, px + 5, py - 39, (u, v) => (Math.floor(u) === 4 || v < 1 ? f : 'strohHell'))
  vieleck(b, [[px - 6, py - 51], [px + 0.5, py - 58], [px + 7, py - 51]], f)
  rechteck(licht.b, px - 4, py - 51, 9, 11, 'akzent')
}

export function schild(z: Blatt, x: number, y: number, male: (b: Pixelbild, x: number, y: number) => void) {
  const [px, py] = z.i.p(x, y)
  rechteck(z.b, px - 1, py - 30, 3, 30, 'holzTief')
  umrandet(z.b, px - 10, py - 40, px + 11, py - 20, bohlen(z.phase >= 3 ? ['putzHell', 'putz', 'gold'] : ['strohHell', 'holzHell', 'holz'], 9))
  male(z.b, px, py - 30)
}

/** Zaun entlang einer Feldkante. Die Machart folgt der Bauphase. */
export function zaun(i: Iso, x0: number, y0: number, x1: number, y1: number, phase: number) {
  const laenge = Math.hypot(x1 - x0, y1 - y0)
  const n = Math.max(1, Math.round(laenge * (phase === 0 ? 2.5 : 3)))
  const hoch = [15, 17, 17, 19][phase]!
  const ramp = phase === 0 ? ALTHOLZ : phase === 3 ? PUTZ : HOLZ
  const entlangX = x1 !== x0
  const schatten = !entlangX
  if (phase === 2) {
    const m = mauer(STEIN, 10, 6)
    const d = 0.05
    if (entlangX) i.quader(x0, y0 - d, x1, y0 + d, 0, 12, m, 'steinHell')
    else i.quader(x0 - d, y0, x0 + d, y1, 0, 12, m, 'steinHell')
  } else {
    for (const h of [5, 11]) {
      const [ax, ay] = i.p(x0, y0, h)
      const [bx, by] = i.p(x1, y1, h)
      for (let k = 0; k <= Math.abs(bx - ax); k++) {
        const x = ax + Math.sign(bx - ax) * k
        const y = Math.round(ay + ((by - ay) * k) / Math.abs(bx - ax)) + (phase === 0 ? Math.round(Math.sin(k * 0.13)) : 0)
        i.b.setze(x, y, schatten ? ramp[1] : ramp[0])
        i.b.setze(x, y + 1, ramp[2])
        i.b.setze(x, y + 2, 'umriss')
      }
    }
  }
  for (let k = 0; k <= n; k++) {
    const [px, py] = i.p(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n)
    const h = hoch + (phase === 0 ? Math.round(korn(k, 3) * 4) - 2 : 0)
    rechteck(i.b, px - 2, py - h - 1, 5, h + 2, 'umriss')
    rechteck(i.b, px - 1, py - h, 3, h, (u) => ramp[Math.floor(u) as 0 | 1 | 2] ?? 'holz')
    if (phase === 3) { rechteck(i.b, px - 2, py - h - 2, 5, 2, 'gold'); i.b.setze(px, py - h - 3, 'akzent') }
  }
}

export function trog(z: Blatt, x: number, y: number, inhalt: Farbe | null) {
  kante(z.i, x, y, x + 0.7, y + 0.22, 0, 9)
  z.i.quader(x, y, x + 0.7, y + 0.22, 0, 8, bohlen(z.phase >= 2 ? STEIN : HOLZ, 4), inhalt ? (u, v) => (korn(u, v) < 0.4 ? heller(inhalt) : inhalt) : 'holzTief')
}

export function fels(b: Pixelbild, x: number, y: number, rx: number, ry: number, s = 0) {
  const zacken = Array.from({ length: 11 }, (_, k) => {
    const w = Math.PI + (k / 10) * Math.PI
    const r = 0.82 + korn(k, 1, s) * 0.24
    return [x + Math.cos(w) * rx * r, y + Math.sin(w) * ry * r] as const
  })
  const m = (d: number) => zacken.map(([a, c]) => [a + (a < x ? -d : d), c - d] as const)
  vieleck(b, [...m(1.5), [x + rx * 0.9, y + 4], [x, y + rx * 0.28 + 2], [x - rx * 0.9, y + 4]], 'umriss')
  vieleck(b, [...zacken, [x + rx * 0.86, y + 2], [x, y + rx * 0.26], [x - rx * 0.86, y + 2]], (px, py) => {
    const u = (px - x) / rx
    const v = (y - py) / ry
    const k = korn(Math.floor(px / 7 + py / 11), Math.floor(py / 6 - px / 17), s)
    const l = -u * 0.8 + v * 0.7 + (k - 0.5) * 0.55
    if (korn(Math.floor((px + py) / 13), Math.floor(py / 9), s + 4) < 0.1 && (px * 3 + py) % 7 < 1) return 'steinTief'
    return l > 0.62 ? 'steinHell' : l > 0.05 ? 'stein' : l > -0.5 ? 'steinDunkel' : 'steinTief'
  })
}

export function kristall(z: Pick<Blatt, 'b' | 'licht'>, x: number, y: number, h: number, f: readonly [Farbe, Farbe, Farbe]) {
  const w = Math.max(3, h * 0.28)
  vieleck(z.b, [[x - w - 1, y + 1], [x - w - 1, y - h * 0.65], [x, y - h - 2], [x + w + 1, y - h * 0.65], [x + w + 1, y + 1]], 'umriss')
  vieleck(z.b, [[x - w, y], [x - w, y - h * 0.65], [x, y - h], [x + w, y - h * 0.65], [x + w, y]], (px) => (px < x - w * 0.2 ? f[0] : px < x + w * 0.5 ? f[1] : f[2]))
}

export function fahne(z: Blatt, x: number, y: number, h: number, f: Farbe) {
  const [px, py] = z.i.p(x, y, h)
  rechteck(z.b, px, py - 26, 2, 26, 'holzTief')
  vieleck(z.b, [[px + 2, py - 26], [px + 20, py - 23], [px + 14, py - 18], [px + 20, py - 13], [px + 2, py - 14]], 'umriss')
  vieleck(z.b, [[px + 2, py - 25], [px + 18, py - 22], [px + 12, py - 18], [px + 18, py - 14], [px + 2, py - 15]], (_x, v) => (v < py - 21 ? heller(f) : f))
  kugel(z.b, px + 1, py - 28, 2.5, 2.5, 'akzent', 'gold', 'strohDunkel')
}

export const goldkugel = (b: Pixelbild, x: number, y: number, r = 4) => { ellipse(b, x, y, r + 1, r + 1, 'umriss'); ellipse(b, x, y, r, r, rund3(...GOLD)) }
export const wandputz = putzwand(PUTZ)
export function seil(b: Pixelbild, x0: number, y0: number, x1: number, y1: number, durchhang: number, f: Farbe = 'holzTief') {
  for (let k = 0; k <= 24; k++) { const t = k / 24; const t2 = Math.min(1, (k + 1) / 24); const y = (a: number) => y0 + (y1 - y0) * a + durchhang * 4 * a * (1 - a); linie(b, x0 + (x1 - x0) * t, y(t), x0 + (x1 - x0) * t2, y(t2), f) }
}
