import type { GebaeudeId } from '../data/gebaeude.ts'
import { bauplan } from '../data/gebaeude.ts'
import { dunkler, heller, type Farbe } from '../data/farben.ts'
import { Pixelbild } from './pixelbild.ts'
import {
  blumen, busch, fahne, fass, fels, goldkugel, heuballen, kante, kiste, kristall, laterne, schild, seil, stapel, trog, umrandet, zaun, type Blatt,
} from './requisiten.ts'
import {
  ALTHOLZ, BLAU, blockwand, bohlen, bretter, erdboden, fachwerk, feldstein, goldkante, GRUEN, HOLZ, LILA, mauer, pflaster, PRACHT, PUTZ, putzwand, ROT, SCHIEFER, schindeln, STEIN, STROH, strohdach, TUERKIS, ZIEGEL, ziegeldach,
} from './stoffe.ts'
import { ellipse, Iso, korn, kugel, linie, rechteck, umrande, vieleck, type Muster } from './zeichnen.ts'

export interface Gebaeudebild {
  bild: Pixelbild
  /** Fenster und Laternen, leuchten abends */
  licht: Pixelbild
  /** Was vor den Tieren steht, etwa der vordere Zaun */
  vorn: Pixelbild | null
  /** Wo im Bild die obere Spitze des Grundstücks liegt */
  ax: number
  ay: number
  rauch: [number, number][]
  /** Nabe der Mühlenflügel */
  nabe?: [number, number]
}

type Drei = readonly [Farbe, Farbe, Farbe]
const RAND = 14

interface Haus {
  x: number; y: number; b: number; t: number
  /** Wandhöhe und Dachhöhe in Bildpunkten */
  h: number; dach: number
  first?: 'x' | 'y'
  ziegel?: Drei
  /** Türen und Fenster als Abstand von links in Feldern. L ist die helle, R die schattige Seite */
  tuerL?: number; tuerR?: number
  fensterL?: readonly number[]; fensterR?: readonly number[]
  stockwerke?: 1 | 2
  tor?: boolean
  wand?: Muster
  blumen?: boolean
  schatten?: Farbe
}

const wandmuster = (phase: number, s = 0): Muster => {
  if (phase === 0) return bretter(ALTHOLZ, 9, true, s)
  if (phase === 1) return bretter(HOLZ, 8, false, s)
  if (phase === 2) return (u, v) => (v < 15 ? mauer(STEIN, 14, 7, s)(u, v) : fachwerk(putzwand(PUTZ, s), ['holz', 'holzDunkel', 'holzTief'])(u, v - 15))
  return (u, v) => (v < 15 ? mauer(['putzHell', 'steinHell', 'stein'], 14, 7, s)(u, v) : v < 17 ? 'gold' : putzwand(PRACHT, s)(u, v))
}
const dachmuster = (phase: number, ziegel: Drei, s = 0): Muster => (phase === 0 ? strohdach(STROH, s, true) : phase === 1 ? ziegeldach(ziegel, s) : phase === 2 ? ziegeldach([ziegel[0], ziegel[1], dunkler(ziegel[2])], s) : ziegeldach(ziegel, s))

function fenster(z: Blatt, seite: 'L' | 'R', wo: number, linie: number, h: number, breite = 13, hoehe = 15, kasten = z.phase >= 2) {
  const rahmen: Farbe = z.phase === 0 ? 'holzTief' : z.phase === 3 ? 'gold' : z.phase === 2 ? 'weiss' : 'holzTief'
  const glas: Muster = (u, v) => {
    const i = Math.floor(u)
    const j = Math.floor(v)
    if (i < 0 || j < 0 || i >= breite + 4 || j >= hoehe + 4) return null
    if (i === 0 || j === 0 || i === breite + 3 || j === hoehe + 3) return 'umriss'
    if (i === 1 || j === 1 || i === breite + 2 || j === hoehe + 2 || i === Math.floor(breite / 2) + 2 || j === Math.floor(hoehe / 2) + 2) return rahmen
    return i + j < 9 ? 'blauHell' : (i - j + 40) % 9 < 2 ? 'wasserHell' : 'wasserDunkel'
  }
  const hell: Muster = (u, v) => { const f = glas(u, v); return f && f !== 'umriss' && f !== rahmen ? (v > hoehe * 0.6 ? 'strohHell' : 'akzent') : null }
  const b = (breite + 4) / 48
  if (seite === 'L') { z.i.wandL(wo, wo + b, linie, h, h + hoehe + 4, glas); z.licht.wandL(wo, wo + b, linie, h, h + hoehe + 4, hell) } else { z.i.wandR(linie, wo - b, wo, h, h + hoehe + 4, glas, false); z.licht.wandR(linie, wo - b, wo, h, h + hoehe + 4, hell, false) }
  if (!kasten) return
  const [px, py] = seite === 'L' ? z.i.p(wo + b / 2, linie, h) : z.i.p(linie, wo - b / 2, h)
  rechteck(z.b, px - 9, py - 1, 19, 5, (_u, v) => (v < 1 ? 'umriss' : z.phase === 3 ? 'gold' : 'holzDunkel'))
  blumen(z, px - 8, py - 2, z.phase === 3 ? ['rot', 'akzent', 'weiss'] : ['rot', 'rosa', 'akzent'], 17, Math.round(px))
}

function tuer(z: Blatt, seite: 'L' | 'R', wo: number, linieBei: number, breite = 17, hoehe = 29, gross = false) {
  const { phase } = z
  const holz: Drei = phase === 0 ? ALTHOLZ : phase === 3 ? ['ziegel', 'ziegelDunkel', 'umriss'] : phase === 2 ? ['laub', 'laubDunkel', 'laubTief'] : ['holzDunkel', 'holzTief', 'umriss']
  const m: Muster = (u, v) => {
    const i = Math.floor(u)
    const j = Math.floor(v)
    const bogen = phase >= 2 && !gross ? Math.max(0, Math.abs(i - (breite + 3) / 2) - breite / 4) * 0.9 : 0
    if (j > hoehe + 3 - bogen) return null
    if (i === 0 || i === breite + 3 || j >= hoehe + 3 - bogen) return 'umriss'
    if (i === 1 || i === breite + 2 || j >= hoehe + 1 - bogen) return phase === 3 ? 'gold' : phase === 2 ? 'steinHell' : 'holzHell'
    if (gross && i === Math.floor(breite / 2) + 2) return 'umriss'
    if (gross && Math.abs(((i - 2) % (breite / 2)) / (breite / 2) - (j / hoehe)) < 0.07) return 'holzHell'
    if (!gross && i === breite - 1 && j > 10 && j < 14) return 'akzent'
    return bretter(holz, 5)(u, v)
  }
  const b = (breite + 4) / 48
  if (seite === 'L') z.i.wandL(wo, wo + b, linieBei, 0, hoehe + 5, m)
  else z.i.wandR(linieBei, wo - b, wo, 0, hoehe + 5, m, false)
  if (gross) return
  // Trittstein vor der Tür
  const [px, py] = seite === 'L' ? z.i.p(wo + b / 2, linieBei + 0.12) : z.i.p(linieBei + 0.12, wo - b / 2)
  ellipse(z.b, px, py, 11, 5, 'umriss')
  ellipse(z.b, px, py - 1, 10, 4, phase === 0 ? 'holzDunkel' : 'steinHell')
}

function kamin(z: Blatt, x: number, y: number, von: number, bis: number, rauch = true) {
  const s = 0.12
  kante(z.i, x - s, y - s, x + s, y + s, von, bis + 1)
  z.i.quader(x - s, y - s, x + s, y + s, von, bis, z.phase === 0 ? feldstein(STEIN, 7) : mauer(z.phase === 3 ? ['putzHell', 'steinHell', 'stein'] : ZIEGEL, 6, 4), 'steinTief')
  if (rauch) z.rauch.push(z.i.p(x, y, bis))
}

/** Ein Haus aus Wänden, Dach, Tür und Fenstern in der Machart seiner Bauphase. */
function haus(z: Blatt, o: Haus) {
  const { i, phase } = z
  const { x, y, b, t, h, dach, first = 'x', ziegel = ZIEGEL } = o
  const x1 = x + b
  const y1 = y + t
  const wand = o.wand ?? wandmuster(phase, Math.round(x * 7 + y * 13))
  i.schatten(x + 0.1, y + 0.1, x1 + 0.35, y1 + 0.3, o.schatten)
  kante(i, x, y, x1, y1, 0, h)
  i.wandR(x1, y, y1, 0, h, wand)
  i.wandL(x, x1, y1, 0, h, wand)
  // Eckbalken
  const [ex, ey] = i.p(x1, y1)
  rechteck(z.b, ex - 2, ey - h, 4, h - 1, (u) => (phase === 3 ? (u < 1 ? 'akzent' : 'gold') : phase === 2 ? 'holzTief' : u < 1 ? 'holzHell' : 'holzTief'))
  const geschosse = o.stockwerke ?? 1
  const fh = (n: number) => 17 + n * 34
  if (o.tuerL !== undefined) tuer(z, 'L', x + o.tuerL, y1, o.tor ? 40 : 17, o.tor ? 36 : 29, o.tor)
  if (o.tuerR !== undefined) tuer(z, 'R', y1 - o.tuerR, x1, o.tor ? 40 : 17, o.tor ? 36 : 29, o.tor)
  for (let n = 0; n < geschosse; n++) {
    for (const f of o.fensterL ?? []) if (n > 0 || o.tuerL === undefined || Math.abs(f - o.tuerL) > (o.tor ? 0.9 : 0.4)) fenster(z, 'L', x + f, y1, fh(n), 13, 14, phase >= 2 && o.blumen !== false)
    for (const f of o.fensterR ?? []) if (n > 0 || o.tuerR === undefined || Math.abs(f - o.tuerR) > (o.tor ? 0.9 : 0.4)) fenster(z, 'R', y1 - f, x1, fh(n), 13, 14, phase >= 2 && o.blumen !== false)
  }
  const halb = (first === 'x' ? t : b) / 2
  const lang = (halb + 0.14) * 24 + dach * (1 + 0.14 / halb)
  // Im Giebel läuft das Muster der Wand weiter, statt unten neu zu beginnen
  const giebel: Muster = (u, v) => wand(u, v + h)
  const muster = dachmuster(phase, ziegel, Math.round(x * 5 + y * 3))
  const oben = phase === 3 ? goldkante(muster, lang) : muster
  if (first === 'x') i.dachX(x, y, x1, y1, h, dach, oben, giebel)
  else i.dachY(x, y, x1, y1, h, dach, oben, giebel)
  if (phase === 3) {
    const [ax, ay] = first === 'x' ? i.p(x - 0.14, y + t / 2, h + dach) : i.p(x + b / 2, y - 0.14, h + dach)
    const [bx, by] = first === 'x' ? i.p(x1 + 0.14, y + t / 2, h + dach) : i.p(x + b / 2, y1 + 0.14, h + dach)
    goldkugel(z.b, ax, ay - 3, 3)
    goldkugel(z.b, bx, by - 3, 3)
  }
}

/** Runder Turm, etwa für die Mühle. */
function rundturm(z: Blatt, x: number, y: number, r0: number, r1: number, h: number, wand: Muster) {
  const [px, py] = z.i.p(x, y)
  for (let v = 0; v <= h; v++) {
    const r = r0 + ((r1 - r0) * v) / h
    const cy = py - v
    for (let k = -Math.ceil(r) - 1; k <= Math.ceil(r) + 1; k++) {
      const u = k / r
      if (Math.abs(u) > 1) { if (Math.abs(k) <= r + 1.5) z.b.setze(px + k, cy + Math.round((r / 2) * 0), 'umriss'); continue }
      const tief = Math.round(Math.sqrt(1 - u * u) * r * 0.5)
      const f = wand(Math.asin(u) * r + 200, v)
      if (f) z.b.setze(px + k, cy + tief, u > 0.45 ? dunkler(f) : u < -0.75 ? dunkler(f) : f)
    }
  }
}

const FELD: Muster = (u, v) => {
  const rand = Math.min(u, v, 96 - u, 96 - v)
  if (rand < 2) return 'erdeDunkel'
  // Furchen laufen entlang u
  const j = Math.floor(v) % 24
  if (j < 3) return 'erdeDunkel'
  if (j > 19) return 'erdeDunkel'
  if (j < 6) return 'erdeHell'
  return erdboden(4)(u, v)
}

function beetrahmen(z: Blatt, b: number, t: number) {
  const { i, phase } = z
  const m = 0.06
  i.oben(m, m, b - m, t - m, 0, 'umriss')
  i.oben(m + 0.03, m + 0.03, b - m - 0.03, t - m - 0.03, 0, b === 2 ? FELD : (u, v) => FELD((u * 96) / (b * 48), v))
  if (phase === 0) return
  const stoff = phase === 1 ? bohlen(HOLZ, 4) : phase === 2 ? mauer(STEIN, 10, 5) : mauer(['weiss', 'putzHell', 'putzDunkel'], 12, 5)
  const h = phase === 1 ? 5 : 7
  const oben = phase === 1 ? 'holzHell' : phase === 2 ? 'steinHell' : 'akzent'
  const d = 0.08
  for (const [x0, y0, x1, y1] of [[m, m, b - m, m + d], [m, m, m + d, t - m], [b - m - d, m, b - m, t - m], [m, t - m - d, b - m, t - m]] as const) {
    kante(i, x0, y0, x1, y1, 0, h + 1)
    i.quader(x0, y0, x1, y1, 0, h, stoff, oben)
  }
  if (phase === 3) for (const [x, y] of [[m, m], [b - m, m], [m, t - m], [b - m, t - m]] as const) { const [px, py] = i.p(x, y, 9); goldkugel(z.b, px, py - 2, 4) }
}

/** Gehege mit Stall hinten und Weide davor. Der vordere Zaun kommt auf eine eigene Ebene. */
function gehege(z: Blatt, stall: Partial<Haus>, boden: Muster) {
  const { i, vorn, phase } = z
  i.oben(0.08, 0.08, 2.92, 2.92, 0, (u, v) => (Math.min(u, v, 136 - u, 136 - v) < 2 + korn(Math.floor(u / 4), Math.floor(v / 4)) * 5 ? null : boden(u, v)))
  zaun(i, 0.1, 0.1, 2.9, 0.1, phase)
  zaun(i, 0.1, 0.1, 0.1, 2.9, phase)
  haus(z, { x: 0.3, y: 0.25, b: 1.9, t: 0.95, h: 30 + phase * 3, dach: 26 + phase * 2, blumen: false, ...stall })
  zaun(vorn, 2.9, 0.1, 2.9, 2.9, phase)
  zaun(vorn, 0.1, 2.9, 2.9, 2.9, phase)
  if (phase >= 2) { laterne({ ...z, i: vorn, b: vorn.b }, 2.9, 2.9, phase === 3) }
}

const WEIDE: Muster = (u, v) => { const k = korn(Math.floor(u / 3), Math.floor(v / 3), 3); return k < 0.12 ? 'grasTief' : k > 0.9 ? 'grasHell' : 'grasMittel' }
const STROHBODEN: Muster = (u, v) => { const k = korn(Math.floor(u / 2), Math.floor(v / 4), 5); return k < 0.2 ? 'strohDunkel' : k > 0.75 ? 'strohHell' : k > 0.5 ? 'stroh' : 'erdeHell' }
const HOF: Muster = (u, v) => { const k = korn(Math.floor(u / 3), Math.floor(v / 3), 8); return k < 0.12 ? 'erde' : k > 0.88 ? 'holzHell' : 'erdeHell' }

/** Hofplatz vor einem Gebäude: erst Trampelpfad, später gepflastert. */
function platz(z: Blatt, x0: number, y0: number, x1: number, y1: number) {
  const b = (x1 - x0) * 48
  const t = (y1 - y0) * 48
  const m: Muster = z.phase < 2 ? HOF : z.phase === 2 ? pflaster(STEIN, 10) : pflaster(['weiss', 'putzHell', 'putzDunkel'], 12)
  z.i.oben(x0, y0, x1, y1, 0, (u, v) => { const r = Math.min(u, v, b - u, t - v); return r < (z.phase < 2 ? korn(Math.floor(u / 5), Math.floor(v / 5)) * 9 : 1) ? (z.phase < 2 ? null : 'steinDunkel') : m(u, v) })
}

function markise(z: Blatt, x0: number, x1: number, y: number, h: number, farben: readonly [Farbe, Farbe], tiefe = 0.4) {
  const b = (x1 - x0) * 48
  for (let k = 0; k < b; k++) {
    const x = x0 + k / 48
    const [ax, ay] = z.i.p(x, y, h)
    const [bx, by] = z.i.p(x, y + tiefe, h - 14)
    const f = Math.floor(k / 9) % 2 ? farben[0] : farben[1]
    const n = Math.max(Math.abs(by - ay), Math.abs(bx - ax))
    for (let j = 0; j <= n; j++) { z.b.setze(Math.round(ax + ((bx - ax) * j) / n), Math.round(ay + ((by - ay) * j) / n), f); z.b.setze(Math.round(ax + ((bx - ax) * j) / n), Math.round(ay + ((by - ay) * j) / n) + 1, f) }
    const zipfel = Math.floor(k % 9) === 0 || Math.floor(k % 9) === 8 ? 3 : 5
    for (let j = 1; j <= zipfel; j++) z.b.setze(Math.round(bx), Math.round(by) + j, j === zipfel ? 'umriss' : dunkler(f))
  }
}

function lore(z: Blatt, x: number, y: number, inhalt: Farbe) {
  const [px, py] = z.i.p(x, y)
  kante(z.i, x - 0.18, y - 0.14, x + 0.18, y + 0.14, 5, 19)
  z.i.quader(x - 0.18, y - 0.14, x + 0.18, y + 0.14, 5, 18, bretter(['steinHell', 'steinDunkel', 'steinTief'], 5), dunkler(inhalt))
  for (const [a, c] of [[-6, -20], [2, -22], [7, -18], [-1, -17]] as const) { ellipse(z.b, px + a, py + c, 5, 4, 'umriss'); ellipse(z.b, px + a, py + c, 4, 3, inhalt); z.b.setze(px + a - 1, py + c - 1, heller(inhalt)) }
  for (const a of [-9, 7]) { ellipse(z.b, px + a, py + 1, 4, 4, 'umriss'); ellipse(z.b, px + a, py + 1, 2, 2, 'stein') }
}

function schienen(z: Blatt, x0: number, x1: number, y: number) {
  for (let k = 0; k <= (x1 - x0) * 5; k++) { const x = x0 + k / 5; const [ax, ay] = z.i.p(x, y - 0.13); const [bx, by] = z.i.p(x, y + 0.13); linie(z.b, ax, ay, bx, by, 'holzTief', 2) }
  for (const d of [-0.09, 0.09]) { const [ax, ay] = z.i.p(x0, y + d); const [bx, by] = z.i.p(x1, y + d); linie(z.b, ax, ay - 1, bx, by - 1, 'steinHell'); linie(z.b, ax, ay, bx, by, 'steinTief') }
}

/** Felswand mit Stolleneingang, nach rechts unten offen. */
function stollen(z: Blatt, inhalt: Farbe, kristalle?: Drei) {
  const { i, b, phase } = z
  platz(z, 0.5, 1.3, 2.95, 2.95)
  const [px, py] = i.p(1.2, 1.2)
  fels(b, px - 42, py + 6, 46, 62, 1)
  fels(b, px + 40, py + 4, 48, 70, 2)
  fels(b, px, py + 18, 62, 92, 3)
  const [tx, ty] = i.p(1.5, 1.62)
  const balken: Drei = phase === 0 ? ALTHOLZ : phase === 3 ? ['strohHell', 'akzent', 'gold'] : phase === 2 ? STEIN : HOLZ
  umrandet(b, tx - 20, ty - 38, tx + 20, ty, 'nacht')
  rechteck(b, tx - 14, ty - 30, 28, 30, (u, v) => (korn(Math.floor(u / 4), Math.floor(v / 4)) < 0.2 ? 'umriss' : 'nacht'))
  umrandet(b, tx - 21, ty - 38, tx - 14, ty + 1, bretter(balken, 7))
  umrandet(b, tx + 14, ty - 38, tx + 21, ty + 1, bretter(balken, 7))
  umrandet(b, tx - 24, ty - 45, tx + 24, ty - 37, bohlen(balken, 8))
  ellipse(b, tx, ty - 26, 4, 5, 'umriss')
  ellipse(b, tx, ty - 26, 3, 4, 'akzent')
  ellipse(z.licht.b, tx, ty - 26, 6, 7, 'akzent')
  schienen(z, 1.6, 2.7, 1.75)
  lore(z, 2.35, 1.75, inhalt)
  if (kristalle) {
    kristall(z, px - 50, py + 14, 34, kristalle)
    kristall(z, px - 38, py + 20, 22, LILA)
    kristall(z, px + 50, py + 12, 30, TUERKIS)
    kristall(z, px + 12, py - 58, 26, kristalle)
  }
  if (phase >= 2) laterne(z, 0.75, 2.5, phase === 3)
  if (phase >= 1) kiste(z, 1.1, 2.4, 0.32, inhalt)
  if (phase === 3) fahne(z, 2.6, 0.7, 0, 'rot')
}

type Zeichner = (z: Blatt, variante: number) => void

const DAECHER: readonly Drei[] = [ZIEGEL, BLAU, GRUEN, ROT, LILA, SCHIEFER, TUERKIS]

const ZEICHNER: Record<GebaeudeId, Zeichner> = {
  farmhaus: (z) => {
    const { phase, i } = z
    platz(z, 0.6, 2.6, 3.9, 3.9)
    if (phase >= 1) haus(z, { x: 2.35, y: 0.35, b: 1.35, t: 1.4, h: 44, dach: 34, first: 'y', fensterR: [0.4, 0.9], ziegel: ZIEGEL })
    kamin(z, 1.15, 1.1, 40, 104 + phase * 8)
    haus(z, { x: 0.3, y: 0.7, b: 2.9, t: 1.8, h: 48 + phase * 4, dach: 48 + phase * 3, tuerL: 1.15, fensterL: [0.25, 0.7, 1.75, 2.3], fensterR: [0.35, 1.1], ziegel: ZIEGEL })
    if (phase >= 2) {
      // Gaube im Dach
      const [gx, gy] = i.p(1.7, 2.1, 72 + phase * 4)
      vieleck(z.b, [[gx - 15, gy + 18], [gx - 15, gy - 4], [gx, gy - 18], [gx + 15, gy - 4], [gx + 15, gy + 18]], 'umriss')
      vieleck(z.b, [[gx - 13, gy + 17], [gx - 13, gy - 3], [gx, gy - 15], [gx + 13, gy - 3], [gx + 13, gy + 17]], phase === 3 ? 'putzHell' : 'putz')
      umrandet(z.b, gx - 6, gy - 3, gx + 6, gy + 11, (u, v) => (Math.floor(u) === 6 || Math.floor(v) === 7 ? (phase === 3 ? 'gold' : 'weiss') : 'wasserDunkel'))
      rechteck(z.licht.b, gx - 6, gy - 3, 12, 14, 'akzent')
    }
    if (phase === 0) { heuballen(z, 3.1, 2.9); fass(z, 0.55, 3.0) }
    if (phase >= 1) { zaun(i, 0.15, 3.85, 1.2, 3.85, phase); zaun(i, 2.2, 3.85, 3.85, 3.85, phase) }
    if (phase >= 2) { laterne(z, 1.2, 3.75, phase === 3); laterne(z, 2.25, 3.75, phase === 3); for (const [x, y] of [[0.4, 3.2], [3.5, 3.4], [3.6, 2.3]] as const) { const [px, py] = i.p(x, y); busch(z.b, px, py, 11, Math.round(px)); blumen(z, px - 7, py - 4, ['rot', 'rosa', 'weiss'], 14, 3) } }
    if (phase === 3) fahne(z, 3.0, 1.05, 82, 'rot')
  },
  getreide: (z) => beetrahmen(z, 2, 2),
  gemuese: (z) => beetrahmen(z, 2, 2),
  beeren: (z) => beetrahmen(z, 2, 2),
  obst: (z) => {
    z.i.oben(0.06, 0.06, 2.94, 2.94, 0, (u, v) => (Math.min(u, v, 138 - u, 138 - v) < 3 ? 'grasTief' : WEIDE(u, v)))
    zaun(z.i, 0.08, 0.08, 2.92, 0.08, z.phase)
    zaun(z.i, 0.08, 0.08, 0.08, 2.92, z.phase)
    zaun(z.vorn, 2.92, 0.08, 2.92, 2.92, z.phase)
    zaun(z.vorn, 0.08, 2.92, 2.92, 2.92, z.phase)
    if (z.phase >= 2) laterne({ ...z, i: z.vorn, b: z.vorn.b }, 2.9, 2.9, z.phase === 3)
  },
  gefluegel: (z) => { gehege(z, { b: 1.3, t: 0.9, h: 22 + z.phase * 2, dach: 22, tuerL: 0.5, ziegel: ROT }, STROHBODEN); trog(z, 1.9, 0.5, 'stroh') },
  kuh: (z) => { gehege(z, { tuerL: 0.3, tor: true, fensterL: [1.45], ziegel: ZIEGEL }, WEIDE); fass(z, 2.5, 0.6) },
  schaf: (z) => { gehege(z, { b: 1.6, h: 26 + z.phase * 2, dach: 24, tuerL: 0.55, fensterL: [1.15], ziegel: GRUEN }, WEIDE); heuballen(z, 2.1, 0.5) },
  ziege: (z) => {
    gehege(z, { b: 1.5, h: 26 + z.phase * 2, dach: 24, tuerL: 0.2, fensterL: [0.95], ziegel: BLAU }, HOF)
    const [px, py] = z.i.p(2.35, 0.85)
    fels(z.b, px, py, 22, 24, 6)
  },
  schwein: (z) => {
    gehege(z, { b: 1.6, h: 24 + z.phase * 2, dach: 22, tuerL: 0.55, fensterL: [1.15], ziegel: ['rosa', 'ziegelHell', 'ziegelDunkel'] }, HOF)
    const [px, py] = z.i.p(1.9, 1.9)
    ellipse(z.b, px, py, 34, 15, 'erdeDunkel')
    ellipse(z.b, px, py, 31, 13, (u, v) => (korn(Math.floor(u * 9), Math.floor(v * 6)) < 0.2 ? 'erdeDunkel' : 'erde'))
    ellipse(z.b, px - 8, py - 3, 9, 3, 'erdeHell')
  },
  pferd: (z) => { gehege(z, { b: 2.3, t: 0.95, h: 34 + z.phase * 3, dach: 26, tuerL: 0.25, tor: true, fensterL: [1.35, 1.85], ziegel: SCHIEFER }, WEIDE); heuballen(z, 2.4, 1.45, 0.4, 0.28) },
  holzplatz: (z) => {
    platz(z, 0.1, 0.1, 1.95, 1.95)
    stapel(z, 0.2, 0.15, 0.95, 0.55, 2 + z.phase)
    if (z.phase >= 1) { const { i } = z; for (const [x, y] of [[0.15, 0.12], [1.25, 0.12], [0.15, 0.85], [1.25, 0.85]] as const) { const [px, py] = i.p(x, y); rechteck(z.b, px - 2, py - 56, 5, 56, (u) => (u < 1 || u >= 4 ? 'umriss' : 'holz')) } i.dachX(0.15, 0.12, 1.25, 0.85, 54, 18, dachmuster(z.phase, GRUEN), null) }
    const [hx, hy] = z.i.p(1.35, 1.35)
    ellipse(z.b, hx, hy, 13, 7, 'umriss')
    rechteck(z.b, hx - 13, hy - 12, 26, 12, 'umriss')
    rechteck(z.b, hx - 12, hy - 12, 24, 13, (u) => (Math.floor(u) % 5 === 0 ? 'holzTief' : 'erde'))
    ellipse(z.b, hx, hy - 12, 13, 7, 'umriss')
    ellipse(z.b, hx, hy - 12, 12, 6, (u, v) => (u * u + v * v < 0.12 ? 'holz' : u * u + v * v < 0.5 ? 'strohHell' : 'holzHell'))
    linie(z.b, hx + 2, hy - 13, hx + 17, hy - 32, 'umriss', 4)
    linie(z.b, hx + 2, hy - 13, hx + 17, hy - 32, 'holzHell', 2)
    vieleck(z.b, [[hx - 5, hy - 15], [hx + 3, hy - 21], [hx + 8, hy - 13], [hx + 1, hy - 8]], 'umriss')
    vieleck(z.b, [[hx - 3, hy - 14], [hx + 3, hy - 19], [hx + 6, hy - 13], [hx + 1, hy - 10]], z.phase === 3 ? 'akzent' : 'steinHell')
    for (const [a, c] of [[-20, 8], [-9, 13], [20, 6]] as const) rechteck(z.b, hx + a, hy + c, 7, 3, 'holzHell')
  },
  scheune: (z) => {
    platz(z, 0.4, 2.2, 2.8, 2.95)
    haus(z, { x: 0.3, y: 0.3, b: 2.1, t: 2.0, h: 46 + z.phase * 4, dach: 46 + z.phase * 2, first: 'y', tuerL: 0.58, tor: true, ziegel: ROT, fensterR: [0.4, 1.2], blumen: false })
    const [gx, gy] = z.i.p(1.35, 2.3, 66 + z.phase * 4)
    umrandet(z.b, gx - 7, gy - 8, gx + 7, gy + 6, bretter(ALTHOLZ, 4))
    heuballen(z, 2.45, 2.2)
    if (z.phase >= 1) heuballen(z, 2.45, 1.6)
    if (z.phase >= 2) laterne(z, 0.4, 2.75, z.phase === 3)
    if (z.phase === 3) fahne(z, 1.35, 0.5, 100, 'akzent')
  },
  keller: (z) => {
    const { i, b, phase } = z
    platz(z, 0.3, 1.2, 1.9, 1.95)
    const [px, py] = i.p(0.9, 0.9)
    ellipse(b, px, py - 8, 62, 42, (_u, v) => (v < -0.55 ? null : 'umriss'))
    ellipse(b, px, py - 8, 60, 40, (u, v) => (v < -0.62 ? null : korn(Math.floor(u * 24), Math.floor(v * 18)) < 0.16 ? 'grasTief' : -u * 0.6 + v * 0.8 > 0.45 ? 'grasHell' : -u * 0.6 + v > -0.2 ? 'gras' : 'grasDunkel'))
    haus(z, { x: 0.55, y: 1.0, b: 0.9, t: 0.45, h: 32, dach: 15 + phase * 2, first: 'y', wand: phase === 0 ? feldstein(STEIN, 9) : mauer(phase === 3 ? ['weiss', 'putzHell', 'putzDunkel'] : STEIN, 12, 7), tuerL: 0.22, ziegel: SCHIEFER })
    fass(z, 1.62, 1.05)
    if (phase >= 1) fass(z, 1.7, 1.42)
    if (phase >= 2) { laterne(z, 0.35, 1.6, phase === 3); blumen(z, px - 40, py - 26, ['weiss', 'rosa'], 20) }
  },
  holzlager: (z) => {
    const { i, phase } = z
    platz(z, 0.1, 0.1, 1.95, 1.95)
    for (const [x, y] of [[0.2, 0.25], [1.75, 0.25]] as const) { const [px, py] = i.p(x, y); rechteck(z.b, px - 2, py - 50, 5, 50, 'holzTief') }
    stapel(z, 0.3, 0.35, 1.4, 0.7, 3 + Math.min(1, phase))
    for (const [x, y] of [[0.2, 1.35], [1.75, 1.35]] as const) { const [px, py] = i.p(x, y); rechteck(z.b, px - 3, py - 50, 7, 51, (u) => (u < 1 || u >= 6 ? 'umriss' : phase === 3 ? 'gold' : phase === 2 ? 'stein' : 'holz')) }
    i.dachX(0.2, 0.25, 1.75, 1.35, 48, 24, phase === 3 ? goldkante(dachmuster(phase, GRUEN), 40) : dachmuster(phase, GRUEN), null)
    if (phase >= 1) kiste(z, 1.35, 1.55, 0.26, 'stein')
    if (phase >= 2) kiste(z, 0.35, 1.55, 0.26, 'blau')
  },
  muehle: (z) => {
    const { i, b, phase } = z
    platz(z, 0.2, 0.6, 1.95, 1.95)
    const [px, py] = i.p(0.95, 0.95)
    i.schatten(0.4, 0.5, 1.75, 1.7)
    const m: Muster = phase === 0 ? bretter(ALTHOLZ, 9, true) : phase === 1 ? bohlen(HOLZ, 8) : phase === 2 ? (u, v) => (v < 40 ? feldstein(STEIN, 10)(u, v) : bohlen(HOLZ, 8)(u, v)) : (u, v) => (v < 18 ? mauer(STEIN, 12, 6)(u, v) : v % 34 < 2 ? 'gold' : putzwand(PRACHT)(u, v))
    rundturm(z, 0.95, 0.95, 38, 26, 82 + phase * 5, m)
    const oben = py - 82 - phase * 5
    vieleck(b, [[px - 34, oben + 9], [px - 20, oben - 14], [px, oben - 30], [px + 20, oben - 14], [px + 34, oben + 9], [px, oben + 20]], 'umriss')
    vieleck(b, [[px - 31, oben + 8], [px - 19, oben - 12], [px, oben - 27], [px + 19, oben - 12], [px + 31, oben + 8], [px, oben + 17]], (x, y) => { const f = dachmuster(phase, ZIEGEL)(x, 500 - y); return f && (x > px + 8 ? dunkler(f) : f) })
    const [dx, dy] = [px - 14, py + 17]
    umrandet(b, dx - 8, dy - 28, dx + 8, dy, bretter(phase === 3 ? ['ziegel', 'ziegelDunkel', 'umriss'] : ['holzDunkel', 'holzTief', 'umriss'], 5))
    for (const h of [48, 74]) { umrandet(b, px - 18, py - h + 8, px - 9, py - h + 19, 'wasserDunkel'); rechteck(z.licht.b, px - 18, py - h + 8, 9, 11, 'akzent') }
    if (phase === 3) goldkugel(b, px, oben - 31, 4)
    for (const [x, y] of [[1.55, 1.35], [1.72, 1.1], [1.6, 1.62]] as const) { const [sx, sy] = i.p(x, y); ellipse(b, sx, sy - 6, 9, 9, 'umriss'); kugel(b, sx, sy - 6, 8, 8, 'putzHell', 'putz', 'putzDunkel'); rechteck(b, sx - 3, sy - 16, 6, 3, 'holzDunkel') }
    if (phase >= 2) laterne(z, 0.4, 1.75, phase === 3)
  },
  baeckerei: (z) => {
    platz(z, 0.3, 2.0, 2.9, 2.95)
    kamin(z, 0.75, 0.7, 40, 100 + z.phase * 5)
    haus(z, { x: 0.3, y: 0.35, b: 2.3, t: 1.6, h: 42 + z.phase * 4, dach: 38, tuerL: 1.45, fensterL: [0.25, 0.7], fensterR: [0.3, 0.9], ziegel: ['orange', 'ziegelHell', 'ziegelDunkel'] })
    markise(z, 0.45, 1.6, 1.97, 42, ['rot', 'weiss'])
    kiste(z, 0.55, 2.25, 0.32, 'holzHell')
    kiste(z, 1.0, 2.25, 0.32, 'strohDunkel')
    schild(z, 2.6, 2.4, (b, x, y) => { ellipse(b, x, y, 8, 5, 'umriss'); ellipse(b, x, y, 7, 4, 'holzHell'); for (const d of [-4, 0, 4]) linie(b, x + d, y - 2, x + d - 1, y + 2, 'erde') })
    if (z.phase >= 2) laterne(z, 0.3, 2.8, z.phase === 3)
  },
  molkerei: (z) => {
    platz(z, 0.3, 2.0, 2.9, 2.95)
    kamin(z, 2.1, 0.7, 40, 92 + z.phase * 5)
    haus(z, { x: 0.3, y: 0.35, b: 2.3, t: 1.6, h: 40 + z.phase * 4, dach: 38, tuerL: 0.9, fensterL: [0.3, 1.55], fensterR: [0.3, 0.9], ziegel: BLAU })
    for (const [x, y] of [[2.3, 2.2], [2.55, 2.35], [2.2, 2.55]] as const) { const [px, py] = z.i.p(x, y); ellipse(z.b, px, py, 8, 4, 'umriss'); rechteck(z.b, px - 8, py - 17, 16, 17, 'umriss'); rechteck(z.b, px - 7, py - 17, 14, 18, (u) => (u < 4 ? 'schnee' : u < 10 ? 'schneeSchatten' : 'stein')); rechteck(z.b, px - 5, py - 24, 10, 8, 'umriss'); rechteck(z.b, px - 4, py - 23, 8, 6, 'schneeSchatten') }
    kiste(z, 0.4, 2.3, 0.34, 'akzent')
    schild(z, 1.5, 2.75, (b, x, y) => { vieleck(b, [[x - 8, y + 5], [x + 8, y + 5], [x + 8, y - 1], [x - 2, y - 6]], 'umriss'); vieleck(b, [[x - 6, y + 4], [x + 7, y + 4], [x + 7, y], [x - 1, y - 4]], 'akzent'); b.setze(x + 2, y + 1, 'gold'); b.setze(x + 5, y + 2, 'gold') })
    if (z.phase >= 2) laterne(z, 0.3, 2.8, z.phase === 3)
  },
  saft: (z) => {
    platz(z, 0.3, 2.0, 2.9, 2.95)
    haus(z, { x: 0.3, y: 0.35, b: 1.9, t: 1.6, h: 40 + z.phase * 4, dach: 38, tuerL: 0.75, fensterL: [0.25, 1.35], fensterR: [0.3, 0.9], ziegel: GRUEN })
    for (const [x, y, h] of [[2.5, 0.8, 0], [2.5, 1.25, 0], [2.5, 1.02, 19]] as const) fass(z, x, y, h, 1.25)
    const [px, py] = z.i.p(2.35, 2.2)
    rechteck(z.b, px - 14, py - 40, 4, 40, 'holzTief')
    rechteck(z.b, px + 11, py - 40, 4, 40, 'holzTief')
    rechteck(z.b, px - 16, py - 44, 33, 6, 'holz')
    rechteck(z.b, px - 1, py - 40, 3, 16, 'steinTief')
    ellipse(z.b, px, py - 6, 12, 7, 'umriss')
    ellipse(z.b, px, py - 12, 11, 6, 'holz')
    ellipse(z.b, px, py - 14, 9, 4, 'rot')
    kiste(z, 0.5, 2.3, 0.34, 'rot')
    kiste(z, 1.0, 2.3, 0.34, 'laubHell')
    if (z.phase >= 2) laterne(z, 1.6, 2.8, z.phase === 3)
  },
  weberei: (z) => {
    platz(z, 0.3, 2.0, 2.9, 2.95)
    haus(z, { x: 0.3, y: 0.35, b: 2.2, t: 1.6, h: 42 + z.phase * 4, dach: 40, tuerL: 0.35, fensterL: [0.95, 1.5], fensterR: [0.3, 0.9], ziegel: LILA })
    const [ax, ay] = z.i.p(0.9, 2.65, 42)
    const [bx, by] = z.i.p(2.5, 2.65, 42)
    for (const [x, y] of [[ax, ay], [bx, by]] as const) rechteck(z.b, x - 1, y, 4, 42, 'holzTief')
    seil(z.b, ax, ay + 2, bx, by + 2, 5)
    for (const [k, f] of [[0.2, 'lila'], [0.48, 'wasser'], [0.76, 'orange']] as const) { const x = ax + (bx - ax) * k; const y = ay + (by - ay) * k + 5; umrandet(z.b, x - 7, y, x + 8, y + 24, (u, v) => (Math.floor(v) % 8 < 2 ? heller(f) : u > 10 ? dunkler(f) : f)) }
    if (z.phase >= 2) laterne(z, 0.3, 2.8, z.phase === 3)
  },
  rathaus: (z) => {
    const { i, phase } = z
    platz(z, 0.2, 2.6, 3.95, 3.95)
    haus(z, { x: 0.35, y: 0.6, b: 3.2, t: 1.9, h: 62 + phase * 5, dach: 40, stockwerke: 2, tuerL: 1.42, fensterL: [0.25, 0.75, 2.05, 2.55], fensterR: [0.35, 1.1], ziegel: phase >= 2 ? TUERKIS : ZIEGEL })
    // Uhrturm
    const h0 = 98 + phase * 5
    const h1 = 132 + phase * 7
    kante(i, 1.6, 1.2, 2.3, 1.9, h0 - 14, h1)
    i.quader(1.6, 1.2, 2.3, 1.9, h0 - 14, h1, phase === 0 ? bretter(ALTHOLZ, 7, true) : phase === 1 ? bretter(HOLZ, 7) : phase === 2 ? putzwand(PUTZ) : putzwand(PRACHT), 'stein')
    i.zelt(1.6, 1.2, 2.3, 1.9, h1, 34, phase === 0 ? strohdach(STROH) : schindeln(phase >= 2 ? TUERKIS : ZIEGEL))
    const [ux, uy] = i.p(1.95, 1.9, h1 - 16)
    ellipse(z.b, ux, uy, 10, 10, 'umriss')
    ellipse(z.b, ux, uy, 8.5, 8.5, phase === 3 ? 'gold' : 'holzDunkel')
    ellipse(z.b, ux, uy, 7, 7, 'weiss')
    ellipse(z.licht.b, ux, uy, 7, 7, 'strohHell')
    linie(z.b, ux, uy, ux, uy - 5, 'umriss')
    linie(z.b, ux, uy, ux + 4, uy + 1, 'umriss')
    const [fx, fy] = i.p(1.95, 1.55, h1 + 34)
    goldkugel(z.b, fx, fy, phase === 3 ? 5 : 3)
    fahne(z, 1.95, 1.55, h1 + 38, phase >= 2 ? 'blau' : 'rot')
    if (phase >= 1) for (const x of [1.0, 2.7]) { const [bx, by] = i.p(x, 3.0); busch(z.b, bx, by, 12, Math.round(bx)); blumen(z, bx - 8, by - 5, ['rot', 'akzent', 'weiss'], 16) }
    if (phase >= 2) { laterne(z, 1.4, 3.6, phase === 3); laterne(z, 2.6, 3.6, phase === 3) }
  },
  markt: (z, v) => {
    const { i, phase } = z
    const farbe = (['rot', 'blau', 'laub'] as const)[v % 3]!
    platz(z, 0.05, 0.05, 1.95, 1.95)
    for (const [x, y] of [[0.25, 0.35], [1.7, 0.35]] as const) { const [px, py] = i.p(x, y); rechteck(z.b, px - 2, py - 62, 5, 62, (u) => (u < 1 || u >= 4 ? 'umriss' : 'holzDunkel')) }
    kante(i, 0.25, 0.85, 1.7, 1.3, 0, 21)
    i.quader(0.25, 0.85, 1.7, 1.3, 0, 20, phase === 3 ? putzwand(PRACHT) : phase === 2 ? mauer(STEIN, 12, 6) : bretter(phase === 0 ? ALTHOLZ : HOLZ, 7, phase === 0), 'holzHell')
    const kisten: [number, Farbe][] = [[0.3, 'rot'], [0.65, 'orange'], [1.0, 'laubHell'], [1.35, 'akzent']]
    for (const [x, f] of kisten) kiste(z, x, 0.93, 0.27, f, 20)
    for (const [x, y] of [[0.25, 1.3], [1.7, 1.3]] as const) { const [px, py] = i.p(x, y); rechteck(z.b, px - 2, py - 56, 5, 57, (u) => (u < 1 || u >= 4 ? 'umriss' : phase === 3 ? 'gold' : 'holz')) }
    const streifen = (hell: Farbe, dunkel: Farbe): Muster => (u) => (Math.floor(u / 10) % 2 ? hell : dunkel)
    i.dachX(0.2, 0.3, 1.75, 1.35, 56, 24, phase === 0 ? strohdach(STROH, 1, true) : streifen(farbe, 'putzHell'), null)
    if (phase >= 1) kiste(z, 1.45, 1.5, 0.3, 'laub')
    fass(z, 0.4, 1.65)
    if (phase >= 2) laterne(z, 1.85, 1.0, phase === 3)
  },
  wohnhaus: (z, v) => {
    const { phase, i } = z
    const dreh = v % 2 === 1
    platz(z, 0.15, 1.35, 1.95, 1.95)
    kamin(z, 0.65, 0.55, 34, 84 + phase * 7)
    haus(z, { x: 0.2, y: 0.25, b: 1.5, t: 1.2, h: 38 + phase * 6, dach: 34, first: dreh ? 'y' : 'x', tuerL: dreh ? 0.55 : 0.2, fensterL: dreh ? [0.1, 1.05] : [0.8, 1.15], fensterR: [0.2, 0.7], stockwerke: 1, ziegel: DAECHER[v % DAECHER.length]! })
    if (phase >= 1) { const [px, py] = i.p(1.55, 1.75); busch(z.b, px, py, 9, v) }
    if (phase === 0) kiste(z, 1.4, 1.6, 0.25)
    if (phase >= 2) { const [px, py] = i.p(0.35, 1.75); blumen(z, px - 8, py, ['rosa', 'akzent', 'lilaHell'], 18, v) }
    if (phase === 3) laterne(z, 1.0, 1.8, true)
  },
  deko: (z) => {
    platz(z, 0.1, 1.3, 1.95, 1.95)
    haus(z, { x: 0.2, y: 0.2, b: 1.5, t: 1.15, h: 38 + z.phase * 5, dach: 30, tuerL: 0.95, fensterL: [0.25], fensterR: [0.4], ziegel: ['rosa', 'rosa', 'rot'] })
    markise(z, 0.25, 0.95, 1.37, 40, ['laub', 'weiss'], 0.3)
    for (const [x, y, f] of [[0.35, 1.7, 'rot'], [0.7, 1.75, 'akzent'], [1.75, 1.0, 'lilaHell'], [1.75, 1.45, 'weiss']] as const) { const [px, py] = z.i.p(x, y); umrandet(z.b, px - 6, py - 8, px + 6, py, 'ziegel'); blumen(z, px - 7, py - 8, [f], 14, Math.round(px)) }
    if (z.phase >= 2) laterne(z, 1.3, 1.85, z.phase === 3)
  },
  friseur: (z) => {
    platz(z, 0.1, 1.3, 1.95, 1.95)
    haus(z, { x: 0.2, y: 0.2, b: 1.5, t: 1.15, h: 38 + z.phase * 5, dach: 30, tuerL: 0.3, fensterL: [0.95], fensterR: [0.4], ziegel: TUERKIS })
    const [px, py] = z.i.p(1.45, 1.6)
    ellipse(z.b, px, py, 6, 3, 'umriss')
    umrandet(z.b, px - 4, py - 34, px + 5, py - 2, (u, v) => { const k = (Math.floor(u) + Math.floor(v)) % 12; return k < 4 ? 'rot' : k < 6 ? 'weiss' : k < 10 ? 'blau' : 'weiss' })
    goldkugel(z.b, px, py - 38, 4)
    if (z.phase >= 2) laterne(z, 0.3, 1.85, z.phase === 3)
  },
  schneider: (z) => {
    platz(z, 0.3, 2.0, 2.9, 2.95)
    haus(z, { x: 0.3, y: 0.35, b: 2.2, t: 1.6, h: 44 + z.phase * 4, dach: 38, tuerL: 0.9, fensterL: [0.3, 1.55], fensterR: [0.3, 0.9], ziegel: ['lilaHell', 'rosa', 'lila'] })
    markise(z, 1.5, 2.3, 1.97, 44, ['lila', 'weiss'])
    for (const [x, y, f] of [[2.35, 2.35, 'rot'], [0.6, 2.5, 'blau']] as const) { const [px, py] = z.i.p(x, y); rechteck(z.b, px - 1, py - 14, 3, 14, 'holzTief'); ellipse(z.b, px, py, 7, 3, 'holzTief'); vieleck(z.b, [[px - 9, py - 12], [px - 5, py - 24], [px - 8, py - 34], [px + 9, py - 34], [px + 6, py - 24], [px + 10, py - 12]], 'umriss'); vieleck(z.b, [[px - 7, py - 13], [px - 3, py - 24], [px - 6, py - 33], [px + 7, py - 33], [px + 4, py - 24], [px + 8, py - 13]], (x2) => (x2 < px ? heller(f) : f)); kugel(z.b, px, py - 37, 3, 3, 'holzHell') }
    if (z.phase >= 2) laterne(z, 1.5, 2.8, z.phase === 3)
  },
  gasthaus: (z) => {
    platz(z, 0.2, 2.0, 2.95, 2.95)
    kamin(z, 0.8, 0.8, 60, 122 + z.phase * 5)
    haus(z, { x: 0.3, y: 0.35, b: 2.3, t: 1.6, h: 66 + z.phase * 5, dach: 36, stockwerke: 2, tuerL: 0.95, fensterL: [0.3, 1.6], fensterR: [0.3, 0.9], ziegel: ['ziegelHell', 'ziegelDunkel', 'umriss'] })
    for (const [x, y] of [[0.6, 2.45], [2.2, 2.45]] as const) { const [px, py] = z.i.p(x, y); rechteck(z.b, px - 2, py - 12, 4, 12, 'holzTief'); ellipse(z.b, px, py - 13, 17, 8, 'umriss'); ellipse(z.b, px, py - 14, 16, 7, 'holzHell'); umrandet(z.b, px - 7, py - 24, px - 2, py - 16, 'akzent'); rechteck(z.b, px - 7, py - 25, 5, 2, 'weiss'); umrandet(z.b, px + 3, py - 22, px + 8, py - 14, 'akzent'); rechteck(z.b, px + 3, py - 23, 5, 2, 'weiss') }
    schild(z, 1.5, 2.85, (b, x, y) => { umrandet(b, x - 4, y - 5, x + 3, y + 5, 'akzent'); rechteck(b, x - 4, y - 6, 7, 3, 'weiss'); rechteck(b, x + 4, y - 3, 3, 6, 'umriss') })
    if (z.phase >= 2) { laterne(z, 0.3, 2.85, z.phase === 3); laterne(z, 2.8, 2.6, z.phase === 3) }
  },
  holzfaeller: (z) => {
    const { phase } = z
    platz(z, 0.1, 1.2, 1.95, 1.95)
    haus(z, { x: 0.2, y: 0.2, b: 1.4, t: 1.0, h: 34 + phase * 4, dach: 30, tuerL: 0.8, fensterL: [0.25], fensterR: [0.3], ziegel: GRUEN, wand: phase >= 3 ? undefined! : blockwand(phase === 0 ? ALTHOLZ : HOLZ) })
    stapel(z, 0.25, 1.35, 0.7, 0.35, 2)
    const [px, py] = z.i.p(1.6, 1.6)
    ellipse(z.b, px, py, 9, 5, 'umriss'); rechteck(z.b, px - 9, py - 8, 18, 8, 'umriss'); rechteck(z.b, px - 8, py - 8, 16, 9, 'erde'); ellipse(z.b, px, py - 8, 9, 5, 'umriss'); ellipse(z.b, px, py - 8, 8, 4, 'holzHell')
    linie(z.b, px + 1, py - 9, px + 12, py - 26, 'umriss', 4); linie(z.b, px + 1, py - 9, px + 12, py - 26, 'holz', 2); rechteck(z.b, px - 5, py - 14, 9, 7, 'steinHell')
    if (phase >= 2) laterne(z, 1.85, 1.1, phase === 3)
  },
  pilz: (z) => {
    const { i, b, phase } = z
    platz(z, 0.2, 0.9, 1.95, 1.95)
    const [px, py] = i.p(0.9, 0.9)
    i.schatten(0.45, 0.5, 1.6, 1.6)
    rundturm(z, 0.9, 0.9, 30, 27, 38 + phase * 3, phase === 0 ? bretter(ALTHOLZ, 8, true) : phase === 1 ? bretter(HOLZ, 8) : putzwand(phase === 3 ? PRACHT : PUTZ))
    const oben = py - 34 - phase * 3
    ellipse(b, px, oben, 48, 38, (_u, v) => (v < -0.32 ? null : 'umriss'))
    ellipse(b, px, oben, 46, 36, (u, v) => { if (v < -0.28) return null; const f: Farbe = -u * 0.6 + v * 0.8 > 0.4 ? 'ziegelHell' : -u * 0.6 + v > 0 ? 'rot' : 'ziegelDunkel'; return f })
    for (const [x, y, r] of [[-22, -12, 6], [2, -24, 7], [24, -8, 5], [-4, -4, 5], [-34, 2, 4], [14, 3, 4]] as const) ellipse(b, px + x, oben + y, r, r * 0.75, phase === 3 ? 'akzent' : 'weiss')
    umrandet(b, px - 18, py - 12, px - 4, py + 13, bretter(['holzDunkel', 'holzTief', 'umriss'], 5))
    umrandet(b, px + 5, py - 10, px + 15, py + 1, 'wasserDunkel')
    rechteck(z.licht.b, px + 5, py - 10, 10, 11, 'akzent')
    kiste(z, 1.45, 1.35, 0.32, 'erdeHell')
    kiste(z, 0.4, 1.55, 0.3, 'lila')
    if (phase >= 2) laterne(z, 1.0, 1.85, phase === 3)
  },
  imker: (z) => {
    const { i, b, phase } = z
    platz(z, 0.1, 1.2, 1.95, 1.95)
    haus(z, { x: 0.15, y: 0.15, b: 1.1, t: 0.95, h: 32 + phase * 4, dach: 26, tuerL: 0.35, fensterR: [0.3], ziegel: ['akzent', 'gold', 'strohDunkel'] })
    const korb = (x: number, y: number) => { const [px, py] = i.p(x, y); rechteck(b, px - 11, py - 7, 22, 7, 'umriss'); rechteck(b, px - 10, py - 6, 20, 4, 'holz'); ellipse(b, px, py - 13, 11, 13, (_u, v) => (v < -0.5 ? null : 'umriss')); ellipse(b, px, py - 13, 9.5, 11.5, (u, v) => (v < -0.45 ? null : Math.floor((v + 1) * 7) % 2 ? (u < 0 ? 'strohHell' : 'stroh') : 'strohDunkel')); rechteck(b, px - 2, py - 11, 4, 3, 'umriss') }
    const kasten = (x: number, y: number, f: Farbe) => { kante(i, x, y, x + 0.34, y + 0.34, 0, 26); i.quader(x, y, x + 0.34, y + 0.34, 0, 25, (_u, v) => (Math.floor(v) % 12 === 0 ? 'umriss' : v < 3 ? 'holzTief' : f), phase === 3 ? 'gold' : 'steinHell'); const [px, py] = i.p(x + 0.17, y + 0.34, 4); rechteck(b, px - 4, py - 1, 8, 2, 'umriss') }
    if (phase < 2) { korb(1.6, 0.6); korb(1.65, 1.15); korb(0.6, 1.55) } else { kasten(1.45, 0.4, 'blauHell'); kasten(1.45, 0.95, 'akzent'); kasten(0.35, 1.45, 'laubHell') }
    const [fx, fy] = i.p(1.4, 1.75)
    blumen(z, fx - 12, fy, ['lilaHell', 'rosa', 'akzent'], 26)
  },
  hochsitz: (z) => {
    const { i, b, phase } = z
    i.schatten(0.4, 0.4, 1.7, 1.7)
    const h = 58
    for (const [x, y] of [[0.5, 0.5], [1.4, 0.5], [0.5, 1.4], [1.4, 1.4]] as const) { const [px, py] = i.p(x, y); rechteck(b, px - 3, py - h, 7, h + 1, (u) => (u < 1 || u >= 6 ? 'umriss' : phase === 3 ? 'gold' : phase === 2 ? 'stein' : u < 3 ? 'holz' : 'holzDunkel')) }
    const [ax, ay] = i.p(0.5, 1.4, 6); const [bx, by] = i.p(1.4, 1.4, h - 8)
    linie(b, ax, ay, bx, by, 'holzTief', 3)
    const [lx, ly] = i.p(1.05, 1.75); const [mx, my] = i.p(1.05, 1.42, h)
    for (const d of [-6, 6]) { linie(b, lx + d, ly, mx + d, my, 'umriss', 4); linie(b, lx + d, ly, mx + d, my, 'holzHell', 2) }
    for (let k = 1; k < 9; k++) { const x = lx + ((mx - lx) * k) / 9; const y = ly + ((my - ly) * k) / 9; linie(b, x - 6, y, x + 6, y, 'holz', 2) }
    kante(i, 0.35, 0.35, 1.55, 1.55, h, h + 34)
    i.quader(0.35, 0.35, 1.55, 1.55, h, h + 34, phase === 0 ? bretter(ALTHOLZ, 8, true) : phase === 1 ? bretter(HOLZ, 8) : phase === 2 ? blockwand(HOLZ) : putzwand(PRACHT), 'holzTief')
    fenster({ ...z, phase: Math.min(1, phase) }, 'L', 0.72, 1.55, h + 13, 20, 10, false)
    fenster({ ...z, phase: Math.min(1, phase) }, 'R', 1.15, 1.55, h + 13, 20, 10, false)
    i.zelt(0.35, 0.35, 1.55, 1.55, h + 34, 30, dachmuster(phase, GRUEN))
    const [px, py] = i.p(0.3, 1.6); busch(b, px, py, 11, 2)
    if (phase >= 2) laterne(z, 1.8, 1.0, phase === 3)
  },
  steg: (z) => {
    const { i, b, phase } = z
    const holz: Drei = phase === 0 ? ALTHOLZ : phase === 2 ? STEIN : phase === 3 ? ['weiss', 'putzHell', 'putzDunkel'] : HOLZ
    for (const y of [0.2, 1.0, 1.8, 2.75]) for (const x of [0.35, 1.65]) { const [px, py] = i.p(x, y); rechteck(b, px - 3, py - 8, 7, 18, (u) => (u < 1 || u >= 6 ? 'umriss' : 'holzTief')) }
    kante(i, 0.25, 0.1, 1.75, 2.9, 6, 13)
    i.quader(0.25, 0.1, 1.75, 2.9, 7, 12, bohlen(holz, 5), (u, v) => (Math.floor(v) % 9 === 0 ? holz[2] : korn(Math.floor(u / 9), Math.floor(v / 9)) < 0.25 ? holz[0] : holz[1]))
    const z2: Blatt = { ...z, i: new Iso(b, i.ox, i.oy - 12), licht: new Iso(z.licht.b, i.ox, i.oy - 12) }
    haus(z2, { x: 0.45, y: 0.25, b: 0.95, t: 0.8, h: 28 + phase * 3, dach: 24, tuerL: 0.3, fensterR: [0.2], ziegel: BLAU, schatten: holz[2] })
    fass(z2, 1.5, 1.45, 0, 0.8)
    kiste(z2, 0.45, 1.5, 0.26, 'schneeSchatten')
    for (const [x, y] of [[0.5, 2.7], [1.5, 2.7]] as const) { const [px, py] = z2.i.p(x, y); rechteck(b, px - 1, py - 12, 3, 12, 'holzTief'); linie(b, px, py - 10, px - 30, py - 40, 'umriss', 2); linie(b, px - 30, py - 40, px - 32, py + 14, 'weiss'); ellipse(b, px - 32, py + 15, 3, 3, 'rot') }
    if (phase >= 2) laterne(z2, 1.6, 2.1, phase === 3)
  },
  raeucher: (z) => {
    const { i, b, phase } = z
    platz(z, 0.1, 1.2, 1.95, 1.95)
    kamin(z, 0.75, 0.6, 40, 96 + phase * 5)
    z.rauch.push(i.p(0.5, 0.7, 88 + phase * 4))
    haus(z, { x: 0.25, y: 0.2, b: 1.1, t: 1.0, h: 48 + phase * 4, dach: 30, first: 'y', tuerL: 0.35, fensterR: [0.35], ziegel: SCHIEFER, ...(phase === 1 ? { wand: mauer(ZIEGEL, 9, 5) } : {}) })
    const [ax, ay] = i.p(1.2, 1.75, 36); const [bx, by] = i.p(1.85, 0.9, 36)
    for (const [x, y] of [[ax, ay], [bx, by]] as const) rechteck(b, x - 1, y, 4, 36, 'holzTief')
    linie(b, ax, ay + 2, bx, by + 2, 'holz', 3)
    for (const k of [0.15, 0.4, 0.65, 0.9]) { const x = ax + (bx - ax) * k; const y = ay + (by - ay) * k + 5; ellipse(b, x, y + 8, 4, 9, 'umriss'); ellipse(b, x, y + 8, 3, 8, (u) => (u < 0 ? 'orange' : 'gold')); vieleck(b, [[x - 4, y + 21], [x, y + 15], [x + 4, y + 21]], 'ziegel') }
    stapel(z, 0.2, 1.4, 0.6, 0.35, 2)
    if (phase >= 2) laterne(z, 1.0, 1.85, phase === 3)
  },
  bootshaus: (z) => {
    const { i, b, phase } = z
    platz(z, 0.2, 1.9, 2.95, 2.95)
    haus(z, { x: 0.25, y: 0.25, b: 2.1, t: 1.6, h: 44 + phase * 4, dach: 40, first: 'y', tuerL: 0.6, tor: true, fensterR: [0.3, 0.9], ziegel: TUERKIS })
    const boot = (x: number, y: number, f: Farbe) => {
      const [px, py] = i.p(x, y)
      vieleck(b, [[px - 34, py - 12], [px + 34, py - 12], [px + 24, py + 7], [px - 24, py + 7]], 'umriss')
      vieleck(b, [[px - 31, py - 10], [px + 31, py - 10], [px + 22, py + 5], [px - 22, py + 5]], (_u, v) => ((v - Math.floor(py)) % 5 === 0 ? dunkler(f) : f))
      ellipse(b, px, py - 12, 33, 8, 'umriss'); ellipse(b, px, py - 12, 31, 6, 'holzDunkel')
      rechteck(b, px - 12, py - 15, 5, 6, 'holzHell'); rechteck(b, px + 7, py - 15, 5, 6, 'holzHell')
      linie(b, px - 20, py - 22, px + 26, py - 6, 'holzHell', 2)
    }
    boot(1.35, 2.5, phase === 3 ? 'weiss' : 'rot')
    if (phase >= 1) { const [px, py] = i.p(2.65, 1.3); ellipse(b, px, py - 12, 9, 11, 'umriss'); ellipse(b, px, py - 12, 8, 10, (u, v) => (u * u + v * v < 0.25 ? 'umriss' : Math.abs(u) > 0.6 || Math.abs(v) > 0.75 ? 'rot' : 'weiss')) }
    fass(z, 2.55, 1.9)
    if (phase >= 2) laterne(z, 0.3, 2.8, phase === 3)
  },
  steinbruch: (z) => {
    const { i, b, phase } = z
    platz(z, 0.3, 0.9, 2.95, 2.95)
    const [px, py] = i.p(0.9, 0.9)
    fels(b, px - 38, py + 10, 50, 66, 8)
    fels(b, px + 36, py + 2, 48, 78, 9)
    fels(b, px + 2, py + 26, 44, 48, 10)
    for (const [x, y, g, h] of [[1.7, 0.9, 0.5, 20], [2.25, 1.0, 0.42, 16], [1.85, 0.95, 0.4, 37], [0.7, 2.2, 0.5, 18]] as const) { const s = h > 30 ? 20 : 0; kante(i, x, y, x + g, y + g * 0.8, s, h + 1); i.quader(x, y, x + g, y + g * 0.8, s, h, (u, v) => (korn(Math.floor(u / 4), Math.floor(v / 4)) < 0.15 ? 'steinDunkel' : 'stein'), 'steinHell') }
    const [kx, ky] = i.p(1.75, 2.15)
    const balken = phase === 3 ? 'gold' : phase === 0 ? 'holzDunkel' : 'holz'
    linie(b, kx, ky, kx, ky - 78, 'umriss', 6); linie(b, kx, ky, kx, ky - 78, balken, 4)
    linie(b, kx - 14, ky - 60, kx + 46, ky - 88, 'umriss', 6); linie(b, kx - 14, ky - 60, kx + 46, ky - 88, balken, 4)
    linie(b, kx + 44, ky - 86, kx + 44, ky - 48, 'holzTief')
    umrandet(b, kx + 34, ky - 48, kx + 54, ky - 33, (u, v) => (u < 4 || v > 12 ? 'steinHell' : 'stein'))
    lore(z, 2.45, 2.3, 'stein')
    if (phase >= 2) laterne(z, 1.1, 2.8, phase === 3)
  },
  mine: (z) => stollen(z, 'ziegel'),
  schmelze: (z) => {
    const { i, b, phase } = z
    platz(z, 0.2, 1.9, 2.95, 2.95)
    rundturm(z, 2.15, 0.85, 24, 17, 112 + phase * 6, phase === 3 ? mauer(['weiss', 'putzHell', 'putzDunkel'], 10, 6) : mauer(phase === 0 ? STEIN : ZIEGEL, 10, 6))
    const [sx, sy] = i.p(2.15, 0.85, 112 + phase * 6)
    ellipse(b, sx, sy, 19, 9, 'umriss'); ellipse(b, sx, sy, 15, 6, 'steinTief'); ellipse(z.licht.b, sx, sy, 13, 5, 'orange')
    z.rauch.push([sx - 4, sy], [sx + 5, sy - 3])
    haus(z, { x: 0.25, y: 0.4, b: 1.5, t: 1.45, h: 42 + phase * 4, dach: 34, tuerL: 0.9, fensterR: [0.4], ziegel: SCHIEFER, wand: phase === 0 ? feldstein(STEIN, 11) : phase === 3 ? wandmuster(3) : mauer(ZIEGEL, 10, 6), blumen: false })
    const [ox, oy] = i.p(0.55, 1.85)
    umrandet(b, ox - 11, oy - 22, ox + 11, oy - 2, 'steinTief'); ellipse(b, ox, oy - 11, 8, 9, 'ziegel'); ellipse(b, ox, oy - 9, 6, 6, 'orange'); ellipse(b, ox, oy - 7, 3, 4, 'strohHell'); ellipse(z.licht.b, ox, oy - 11, 8, 9, 'orange')
    const [ax, ay] = i.p(1.6, 2.4)
    ellipse(b, ax, ay, 10, 5, 'umriss'); rechteck(b, ax - 7, ay - 10, 14, 10, 'holzTief'); vieleck(b, [[ax - 18, ay - 18], [ax + 13, ay - 18], [ax + 13, ay - 13], [ax + 6, ay - 9], [ax - 7, ay - 9]], 'umriss'); vieleck(b, [[ax - 15, ay - 17], [ax + 12, ay - 17], [ax + 12, ay - 14], [ax + 5, ay - 10], [ax - 6, ay - 10]], (_x, y) => (y < ay - 14 ? 'steinHell' : 'steinDunkel'))
    lore(z, 2.45, 2.0, 'ziegel')
    kiste(z, 0.4, 2.35, 0.34, 'steinHell')
    if (phase >= 2) laterne(z, 1.1, 2.85, phase === 3)
  },
  edelstein: (z) => stollen(z, 'lilaHell', ['rosa', 'rot', 'ziegelDunkel']),
}

/** Zeichnet ein Gebäude in einer der vier Bauphasen (0 bis 3). `variante` mischt Farben und Formen gleicher Gebäude. */
export function gebaeudebild(typ: GebaeudeId, phase: number, variante = 0): Gebaeudebild {
  const { breite, tiefe } = bauplan(typ)
  const hoch = 210
  const w = (breite + tiefe) * 48 + 2 * RAND
  const h = (breite + tiefe) * 24 + hoch + RAND + 12
  const ax = tiefe * 48 + RAND
  const ay = hoch
  const bild = new Pixelbild(w, h)
  const licht = new Pixelbild(w, h)
  const vorn = new Pixelbild(w, h)
  const z: Blatt = { i: new Iso(bild, ax, ay), b: bild, licht: new Iso(licht, ax, ay), vorn: new Iso(vorn, ax, ay), rauch: [], phase }
  ZEICHNER[typ](z, variante)
  const hatVorn = ['gefluegel', 'kuh', 'schaf', 'ziege', 'schwein', 'pferd', 'obst'].includes(typ)
  const [nx, ny] = z.i.p(0.95, 0.95, 88 + phase * 5)
  return { bild, licht, vorn: hatVorn ? vorn : null, ax, ay, rauch: z.rauch, ...(typ === 'muehle' ? { nabe: [nx - 22, ny + 14] as [number, number] } : {}) }
}

/** Mühlenflügel, gedreht um `winkel` (Bogenmaß). */
export function muehlenfluegel(winkel: number, phase: number): Pixelbild {
  const b = new Pixelbild(132, 132)
  const c = 66
  for (let k = 0; k < 4; k++) {
    const w = winkel + (k * Math.PI) / 2
    // Die Flügel stehen schräg zum Betrachter, darum schmaler
    const p = (r: number, q: number): [number, number] => [c + (Math.cos(w) * r - Math.sin(w) * q) * 0.82, c + (Math.sin(w) * r + Math.cos(w) * q) + (Math.cos(w) * r - Math.sin(w) * q) * -0.3]
    vieleck(b, [p(14, 2), p(56, 2), p(56, 15), p(14, 13)], (x, y) => ((Math.floor(x / 2) + Math.floor(y / 2)) % 5 === 0 ? 'holzDunkel' : phase === 0 ? 'putzDunkel' : phase === 3 ? 'weiss' : 'putzHell'))
    linie(b, ...p(0, 0), ...p(58, 0), phase === 3 ? 'gold' : 'holzTief', 3)
  }
  umrande(b)
  ellipse(b, c, c, 6, 6, 'umriss')
  ellipse(b, c, c, 4, 4, phase === 3 ? 'akzent' : 'holzHell')
  return b
}

/** Gerüst und Balken über einem Grundstück, solange gebaut wird. */
export function baustelle(breite: number, tiefe: number, neu: boolean): { bild: Pixelbild; ax: number; ay: number } {
  const hoch = neu ? 60 : 96
  const b = new Pixelbild((breite + tiefe) * 48 + 2 * RAND, (breite + tiefe) * 24 + hoch + RAND)
  const i = new Iso(b, tiefe * 48 + RAND, hoch)
  if (neu) {
    i.oben(0.1, 0.1, breite - 0.1, tiefe - 0.1, 0, (u, v) => { const k = korn(Math.floor(u / 3), Math.floor(v / 3)); return k < 0.14 ? 'erdeDunkel' : k > 0.88 ? 'erdeHell' : 'erde' })
    const z: Blatt = { i, b, licht: i, vorn: i, rauch: [], phase: 1 }
    const m = 0.45
    for (const [x0, y0, x1, y1] of [[m, m, breite - m, m + 0.12], [m, m, m + 0.12, tiefe - m]] as const) { kante(i, x0, y0, x1, y1, 0, 19); i.quader(x0, y0, x1, y1, 0, 18, mauer(STEIN, 12, 6), 'steinHell') }
    stapel(z, breite - 1.15, tiefe - 0.75, 0.6, 0.45, 2)
    kiste(z, 0.35, tiefe - 0.6, 0.3)
  }
  const pfosten = (x: number, y: number) => { const [px, py] = i.p(x, y); rechteck(b, px - 2, py - hoch + 14, 5, hoch - 14, (u) => (u < 1 || u >= 4 ? 'umriss' : u < 2 ? 'holzHell' : 'holz')) }
  const latte = (x0: number, y0: number, x1: number, y1: number, h: number) => { const [ax, ay] = i.p(x0, y0, h); const [bx, by] = i.p(x1, y1, h); linie(b, ax, ay, bx, by, 'umriss', 5); linie(b, ax, ay, bx, by, 'holzHell', 3) }
  const n = Math.max(2, breite)
  for (let k = 0; k <= n; k++) pfosten((breite * k) / n, tiefe)
  for (let k = 0; k < Math.max(2, tiefe); k++) pfosten(breite, (tiefe * k) / Math.max(2, tiefe))
  for (const h of neu ? [26] : [30, 62]) { latte(0, tiefe, breite, tiefe, h); latte(breite, tiefe, breite, 0, h) }
  const [ax, ay] = i.p(0, tiefe, 4); const [bx, by] = i.p(breite / 2, tiefe, neu ? 26 : 62)
  linie(b, ax, ay, bx, by, 'umriss', 4); linie(b, ax, ay, bx, by, 'holz', 2)
  return { bild: b, ax: i.ox, ay: i.oy }
}
