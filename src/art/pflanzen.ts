import type { HindernisId } from '../data/gebiete.ts'
import type { Jahreszeit } from '../data/album.ts'
import { dunkler, heller, type Farbe } from '../data/farben.ts'
import type { WareId } from '../data/waren.ts'
import { Pixelbild } from './pixelbild.ts'
import { fels, laubwerk } from './requisiten.ts'
import { bretter, HOLZ } from './stoffe.ts'
import { ellipse, Iso, korn, kugel, linie, rechteck, umrande, vieleck } from './zeichnen.ts'

type B = Pixelbild
/** Zeichnet eine Pflanze mit dem Fuß bei (x, y). `n` ist die Wachstumsstufe 0 bis 3, `w` das Wiegen im Wind (-1 bis 1). */
type Pflanze = (b: B, x: number, y: number, n: number, w: number, s: number) => void

const keimling = (b: B, x: number, y: number) => { for (const [i, j, f] of [[0, 0, 'laubDunkel'], [0, -1, 'laub'], [-1, -2, 'laubHell'], [1, -3, 'laubHell'], [0, -2, 'laub'], [-2, -3, 'laubHell'], [2, -3, 'laub']] as const) b.setze(x + i, y + j, f) }

const halm = (reif: readonly [Farbe, Farbe, Farbe], art: 'dicht' | 'locker' | 'granne'): Pflanze => (b, x, y, n, w, s) => {
  if (n === 0) return keimling(b, x, y)
  const hoch = [0, 9, 17, 21][n]!
  for (let k = -2; k <= 2; k++) {
    const h = hoch - Math.floor(korn(k, 1, s) * 4)
    const f: Farbe = n === 3 ? (k % 2 ? reif[1] : reif[2]) : k % 2 ? 'laubHell' : 'laub'
    for (let j = 0; j < h; j++) b.setze(x + k * 2 + (w * j * j) / 220 + (k * j) / 26, y - j, j < 3 ? dunkler(f) : f)
    if (n < 2) continue
    const ox = x + k * 2 + (w * h * h) / 220 + (k * h) / 26
    const a: Farbe = n === 3 ? reif[0] : 'grasHell'
    if (art === 'locker') for (const [i, j] of [[-2, 1], [2, 2], [-1, -1], [1, -2], [0, 0], [-2, 4], [2, 5]] as const) b.setze(ox + i, y - h + j, (i + j) % 2 ? a : reif[1])
    else for (let j = 0; j < 6; j++) { b.setze(ox, y - h - j + 3, a); b.setze(ox + (j % 2 ? 1 : -1), y - h - j + 3, n === 3 ? reif[1] : 'laubHell'); if (art === 'granne') b.setze(ox + (j % 2 ? 2 : -2), y - h - j + 1, n === 3 ? reif[0] : 'grasHell') }
  }
}

const mais: Pflanze = (b, x, y, n, w) => {
  if (n === 0) return keimling(b, x, y)
  const h = [0, 11, 23, 28][n]!
  for (let j = 0; j < h; j++) { const o = (w * j * j) / 260; b.setze(x + o, y - j, 'laub'); b.setze(x + 1 + o, y - j, 'laubDunkel') }
  for (let k = 0; k < n + 1; k++) { const j = 4 + k * 6; const o = (w * j * j) / 260; const r = k % 2 ? 1 : -1; linie(b, x + o, y - j, x + o + r * 5, y - j - 4, 'laubHell'); linie(b, x + o + r * 5, y - j - 4, x + o + r * 8, y - j - 1, 'laub') }
  if (n >= 2) { const o = (w * h * h) / 260; for (const i of [-2, 0, 2]) linie(b, x + o, y - h, x + o + i, y - h - 4, 'strohDunkel') }
  if (n === 3) { rechteck(b, x + 2, y - 18, 4, 9, 'umriss'); rechteck(b, x + 2, y - 17, 3, 7, (u) => (u < 1 ? 'strohHell' : 'akzent')); b.setze(x + 3, y - 18, 'holzDunkel'); linie(b, x + 1, y - 9, x + 5, y - 11, 'laub') }
}

const kraut = (blatt: readonly [Farbe, Farbe], frucht: Farbe, form: 'wurzel' | 'kopf' | 'strauch' | 'ranke'): Pflanze => (b, x, y, n, w, s) => {
  if (n === 0) return keimling(b, x, y)
  if (form === 'kopf') {
    const r = [0, 4, 6, 7.5][n]!
    ellipse(b, x, y - r * 0.6, r + 1, r * 0.8 + 1, dunkler(blatt[1]))
    ellipse(b, x, y - r * 0.6, r, r * 0.8, (u, v) => (Math.abs(Math.sin(Math.atan2(v, u) * 4 + 1)) < 0.25 ? blatt[1] : u * u + v * v < 0.3 ? heller(blatt[0]) : blatt[0]))
    return
  }
  if (form === 'ranke') {
    for (let k = 0; k < 3 + n * 2; k++) { const px = x - 9 + korn(k, 1, s) * 18; const py = y - korn(k, 2, s) * 5; ellipse(b, px, py - 2, 4, 3, (u, v) => (-u + v > 0 ? blatt[0] : blatt[1])) }
    if (n === 2) { b.setze(x - 3, y - 5, 'akzent'); b.setze(x - 2, y - 5, 'akzent'); b.setze(x + 5, y - 3, 'akzent') }
    if (n === 3) { ellipse(b, x, y - 5, 9.5, 7.5, 'umriss'); ellipse(b, x, y - 5, 8.5, 6.5, (u, v) => (Math.abs(Math.sin(u * 5.5)) < 0.22 ? 'ziegel' : -u * 0.5 + v > 0.35 ? 'strohHell' : u > 0.55 ? 'ziegel' : frucht)); rechteck(b, x - 1, y - 14, 3, 3, 'laubDunkel') }
    return
  }
  const h = form === 'strauch' ? [0, 8, 16, 20][n]! : [0, 6, 10, 12][n]!
  if (form === 'strauch' && n >= 2) { rechteck(b, x, y - h - 3, 2, h + 3, 'holzHell') }
  for (let k = 0; k < 4 + n * 3; k++) {
    const j = korn(k, 1, s) * h
    const breit = form === 'strauch' ? 5 : 6
    const px = x + (korn(k, 2, s) - 0.5) * 2 * breit * (0.5 + (j / h) * 0.5) + (w * j) / 14
    ellipse(b, px, y - j, 2.6, 2.2, (u, v) => (-u + v > 0.1 ? blatt[0] : blatt[1]))
  }
  if (n === 3 && form === 'strauch') for (const [i, j] of [[-4, 6], [3, 10], [-2, 14], [4, 4], [1, 17]] as const) { ellipse(b, x + i + (w * j) / 14, y - j, 2.6, 2.6, dunkler(frucht)); ellipse(b, x + i + (w * j) / 14, y - j, 2, 2, frucht); b.setze(x + i - 1 + (w * j) / 14, y - j - 1, heller(frucht)) }
  if (n === 3 && form === 'wurzel') { ellipse(b, x, y - 1, 4, 3, 'umriss'); ellipse(b, x, y - 1, 3, 2.2, frucht); b.setze(x - 1, y - 2, heller(frucht)); ellipse(b, x + 5, y + 1, 2.4, 2, dunkler(frucht)) }
}

const beerenstrauch = (frucht: Farbe, niedrig: boolean): Pflanze => (b, x, y, n, w, s) => {
  if (n === 0) return keimling(b, x, y)
  const r = niedrig ? [0, 4, 6, 7][n]! : [0, 5, 8.5, 10][n]!
  const h = niedrig ? 0.65 : 0.95
  ellipse(b, x + w * 0.6, y - r * h, r + 0.8, r * h + 0.8, 'laubTief')
  ellipse(b, x + w * 0.6, y - r * h, r, r * h, laubwerk(['laubHell', 'laub', 'laubDunkel'], r, s))
  if (n === 2) for (let k = 0; k < 4; k++) { const px = x + (korn(k, 4, s) - 0.5) * r * 1.4; const py = y - korn(k, 6, s) * r * h * 1.5 - 2; b.setze(px, py, 'weiss'); b.setze(px + 1, py, 'rosa') }
  if (n === 3) for (let k = 0; k < (niedrig ? 6 : 9); k++) { const px = x + (korn(k, 4, s) - 0.5) * r * 1.7; const py = y - korn(k, 6, s) * r * h * 1.7 - 1; rechteck(b, px, py, 3, 3, dunkler(frucht)); b.setze(px, py, heller(frucht)); b.setze(px + 1, py, frucht); b.setze(px, py + 1, frucht); b.setze(px + 1, py + 1, frucht) }
}

const PFLANZEN: Partial<Record<WareId, Pflanze>> = {
  weizen: halm(['strohHell', 'stroh', 'strohDunkel'], 'dicht'),
  hafer: halm(['putzHell', 'putz', 'putzDunkel'], 'locker'),
  roggen: halm(['stroh', 'strohDunkel', 'holzDunkel'], 'granne'),
  mais,
  karotte: kraut(['laubHell', 'laub'], 'orange', 'wurzel'),
  kartoffel: kraut(['laub', 'laubDunkel'], 'strohDunkel', 'wurzel'),
  salat: kraut(['grasHell', 'laub'], 'laub', 'kopf'),
  tomate: kraut(['laub', 'laubDunkel'], 'rot', 'strauch'),
  kuerbis: kraut(['laub', 'laubDunkel'], 'orange', 'ranke'),
  erdbeere: beerenstrauch('rot', true),
  himbeere: beerenstrauch('rosa', false),
  heidelbeere: beerenstrauch('blau', false),
}

/** Alle Pflanzen eines Beetes als ein Bild, passend auf ein Grundstück von 2×2 Feldern. */
export function beet(w: WareId, stufe: number, wind: number): { bild: Pixelbild; ax: number; ay: number } {
  const b = new Pixelbild(220, 150)
  const i = new Iso(b, 110, 44)
  const male = PFLANZEN[w] ?? PFLANZEN.weizen!
  const dicht = ['weizen', 'hafer', 'roggen'].includes(w) ? 11 : w === 'kuerbis' ? 4 : w === 'mais' ? 8 : 7
  for (let r = 0; r < 4; r++) for (let k = 0; k < dicht; k++) {
    const x = 0.2 + ((k + 0.5) / dicht) * 1.6
    const y = 0.25 + r * 0.5
    const [px, py] = i.p(x, y)
    male(b, Math.round(px), Math.round(py), stufe, Math.sin(wind * Math.PI * 2 - (x + y) * 1.7) * 0.9, r * 40 + k)
  }
  return { bild: b, ax: 110, ay: 44 }
}

type Drei = readonly [Farbe, Farbe, Farbe]
const LAUB: Record<Jahreszeit, Drei> = { fruehling: ['laubHell', 'laub', 'laubDunkel'], sommer: ['laubHell', 'laub', 'laubDunkel'], herbst: ['akzent', 'orange', 'ziegel'], winter: ['schnee', 'schneeSchatten', 'laubDunkel'] }

/** Laubbaum oder Nadelbaum. Fuß bei (32, 92). */
export function baum(art: 'laub' | 'tanne' | 'birke' | 'kirsche' | 'obst', jahreszeit: Jahreszeit, s = 0, frucht?: Farbe, n = 3): Pixelbild {
  const b = new Pixelbild(64, 100)
  const [x, y] = [32, 92]
  ellipse(b, x + 2, y, 18, 7, 'grasTief')
  if (art === 'tanne') {
    rechteck(b, x - 3, y - 14, 7, 15, (u) => (u < 1 || u >= 6 ? 'umriss' : u < 3 ? 'holz' : 'holzTief'))
    for (let k = 0; k < 4; k++) {
      const o = y - 10 - k * 17
      const r = 25 - k * 5
      vieleck(b, [[x - r - 2, o + 1], [x, o - 29], [x + r + 2, o + 1], [x, o + 7]], 'umriss')
      vieleck(b, [[x - r, o], [x, o - 26], [x + r, o], [x, o + 5]], (px, py) => {
        const l = (x - px) / r + korn(Math.floor(px / 3), Math.floor(py / 3), s) * 0.8 - 0.3
        const rand = py > o - 3 - korn(px, 1, s) * 4
        if (jahreszeit === 'winter' && py < o - 12 + korn(Math.floor(px / 2), k, s) * 8) return l > 0 ? 'weiss' : 'schnee'
        return rand ? 'laubTief' : l > 0.45 ? 'laub' : l > -0.4 ? 'laubDunkel' : 'laubTief'
      })
    }
    return b
  }
  const stamm: Drei = art === 'birke' ? ['weiss', 'schnee', 'schneeSchatten'] : ['holz', 'holzDunkel', 'holzTief']
  const klein = art === 'obst'
  const hoch = klein ? 26 : 38
  rechteck(b, x - 4, y - hoch, 9, hoch + 1, 'umriss')
  rechteck(b, x - 3, y - hoch, 7, hoch, (u, v) => (art === 'birke' && korn(Math.floor(u / 3), Math.floor(v / 3), s) < 0.18 ? 'umriss' : stamm[Math.min(2, Math.floor(u / 2.4)) as 0 | 1 | 2]))
  for (const d of [-5, 5]) linie(b, x + d, y + 1, x + d * 0.5, y - 5, 'umriss', 2)
  const farben: Drei = art === 'kirsche' && jahreszeit !== 'herbst' && jahreszeit !== 'winter' ? ['weiss', 'rosa', 'rot'] : klein && n < 2 && jahreszeit !== 'winter' ? ['grasHell', 'laubHell', 'laub'] : LAUB[jahreszeit]
  const m = klein ? 0.8 : 1
  const o = y - hoch
  const kugeln = [[0, -26, 21], [-13, -13, 16], [14, -12, 15], [0, -8, 19]] as const
  for (const [dx, dy, r] of kugeln) ellipse(b, x + dx * m, o + dy * m, r * m + 1.5, r * m * 0.85 + 1.5, 'umriss')
  for (const [dx, dy, r] of kugeln) ellipse(b, x + dx * m, o + dy * m, r * m, r * m * 0.85, laubwerk(farben, r * m, s + dx))
  if (klein && n === 2) for (let k = 0; k < 14; k++) { const px = x + (korn(k, 1, s) - 0.5) * 38; const py = o - korn(k, 2, s) * 36; rechteck(b, px, py, 2, 2, k % 2 ? 'weiss' : 'rosa') }
  if (klein && n === 3 && frucht) for (let k = 0; k < 11; k++) { const px = x + (korn(k, 1, s) - 0.5) * 36; const py = o - korn(k, 2, s) * 34 + 2; ellipse(b, px, py, 3.2, 3.2, 'umriss'); ellipse(b, px, py, 2.4, 2.4, frucht); b.setze(px - 1, py - 1, heller(frucht)) }
  return b
}

/** Obstgarten: vier Bäume auf 3×3 Feldern. */
export function obstbaeume(w: WareId, stufe: number, jahreszeit: Jahreszeit): { bild: Pixelbild; ax: number; ay: number } {
  const b = new Pixelbild(308, 260)
  const i = new Iso(b, 154, 100)
  const frucht: Farbe = w === 'birne' ? 'grasHell' : w === 'kirsche' ? 'ziegelDunkel' : 'rot'
  for (const [k, [x, y]] of ([[0.75, 0.7], [2.25, 0.95], [0.95, 2.25], [2.25, 2.2]] as const).entries()) {
    const [px, py] = i.p(x, y)
    b.lege(baum('obst', jahreszeit, k * 5 + 1, frucht, stufe), Math.round(px - 32), Math.round(py - 90))
  }
  return { bild: b, ax: 154, ay: 100 }
}

export interface Fussbild { bild: Pixelbild; fx: number; fy: number }

/** Gestrüpp und Gerümpel, das weggeräumt werden will. */
export function hindernis(art: HindernisId, variante: number, jahreszeit: Jahreszeit, gebiet: string): Fussbild {
  if (art === 'baum') { const t = gebiet === 'berge' || (gebiet === 'wald' && variante % 3 !== 0) ? 'tanne' : variante % 4 === 1 ? 'birke' : 'laub'; return { bild: baum(t, jahreszeit, variante), fx: 32, fy: 90 } }
  const gross = art === 'geroell' || art === 'geruempel'
  const b = new Pixelbild(gross ? 130 : 64, gross ? 90 : 48)
  const [x, y] = gross ? [65, 62] : [32, 36]
  ellipse(b, x + 2, y + 3, gross ? 44 : 20, gross ? 16 : 7, 'grasTief')
  if (art === 'busch') {
    const f: Drei = jahreszeit === 'winter' ? ['schnee', 'laub', 'laubDunkel'] : jahreszeit === 'herbst' ? ['akzent', 'orange', 'laubDunkel'] : ['laubHell', 'laub', 'laubDunkel']
    for (const [dx, dy, r] of [[-8, 0, 10], [8, 1, 10], [0, -5, 13]] as const) ellipse(b, x + dx, y - 6 + dy, r + 1.3, r * 0.85 + 1.3, 'umriss')
    for (const [dx, dy, r] of [[-8, 0, 10], [8, 1, 10], [0, -5, 13]] as const) ellipse(b, x + dx, y - 6 + dy, r, r * 0.85, laubwerk(f, r, variante + dx))
    if (variante % 3 === 0) for (let k = 0; k < 5; k++) { const px = x - 10 + korn(k, 1, variante) * 20; const py = y - 3 - korn(k, 2, variante) * 14; rechteck(b, px, py, 2, 2, 'rot') }
  } else if (art === 'stein') { fels(b, x - 5, y, 14, 15 + (variante % 3) * 2, variante); fels(b, x + 11, y + 3, 9, 9, variante + 5) } else if (art === 'geroell') { fels(b, x - 14, y - 2, 30, 38, variante); fels(b, x + 20, y + 4, 24, 26, variante + 3); fels(b, x - 2, y + 12, 16, 14, variante + 7) } else if (art === 'stumpf') {
    ellipse(b, x, y - 1, 15, 8, 'umriss')
    for (const d of [-14, 13]) vieleck(b, [[x + d, y + 4], [x + d * 0.5, y - 6], [x + d * 0.4, y + 3]], 'holzTief')
    rechteck(b, x - 12, y - 13, 24, 13, 'umriss')
    rechteck(b, x - 11, y - 13, 22, 14, (u, v) => (korn(Math.floor(u), Math.floor(v / 5), variante) < 0.2 ? 'holzTief' : u < 7 ? 'erdeHell' : u < 15 ? 'erde' : 'erdeDunkel'))
    ellipse(b, x, y - 13, 12, 6, 'umriss')
    ellipse(b, x, y - 13, 11, 5, (u, v) => { const r = Math.sqrt(u * u + v * v); return Math.floor(r * 6) % 2 ? 'holz' : 'holzHell' })
    if (variante % 2) { ellipse(b, x + 9, y - 4, 4, 2, 'orange'); ellipse(b, x + 11, y, 3, 2, 'orange') }
  } else {
    vieleck(b, [[x - 38, y + 4], [x + 6, y - 20], [x + 14, y - 14], [x - 30, y + 11]], 'umriss')
    vieleck(b, [[x - 36, y + 4], [x + 6, y - 18], [x + 12, y - 14], [x - 30, y + 9]], bretter(HOLZ, 9))
    vieleck(b, [[x - 10, y - 24], [x - 2, y - 27], [x + 34, y + 6], [x + 26, y + 10]], 'umriss')
    vieleck(b, [[x - 8, y - 23], [x - 2, y - 25], [x + 32, y + 6], [x + 27, y + 8]], bretter(['holz', 'holzDunkel', 'holzTief'], 7))
    ellipse(b, x + 22, y - 2, 17, 17, 'umriss')
    ellipse(b, x + 22, y - 2, 15.5, 15.5, (u, v) => { const r = Math.sqrt(u * u + v * v); const w = Math.abs(Math.sin(Math.atan2(v, u) * 3)); return r > 0.78 ? 'holzDunkel' : r < 0.22 ? 'holzHell' : w < 0.22 ? 'holz' : null })
    ellipse(b, x - 20, y + 4, 9, 9, 'umriss'); kugel(b, x - 20, y + 4, 8, 8, 'steinHell', 'stein', 'steinDunkel')
    for (let k = 0; k < 9; k++) { const px = x - 34 + korn(k, 1, variante) * 72; linie(b, px, y + 13, px + (korn(k, 2) - 0.5) * 4, y + 6, 'laub') }
  }
  return { bild: b, fx: x, fy: y }
}

/** Kleine Blumen und Halme, die auf der Wiese stehen. */
export function wiesenblume(nr: number, jahreszeit: Jahreszeit): Pixelbild {
  const b = new Pixelbild(12, 12)
  const farben: Farbe[] = jahreszeit === 'fruehling' ? ['akzent', 'weiss', 'lilaHell', 'rosa'] : jahreszeit === 'sommer' ? ['rot', 'blau', 'weiss', 'akzent'] : ['orange', 'lilaHell', 'akzent', 'weiss']
  const f = farben[nr % 4]!
  for (const [x, h] of [[3, 6], [8, 4]] as const) { linie(b, x, 11, x, 11 - h, 'laubDunkel'); rechteck(b, x - 1, 10 - h, 3, 3, f); b.setze(x, 11 - h, f === 'akzent' ? 'orange' : 'akzent') }
  return b
}

export function mitUmriss(b: Pixelbild) { umrande(b); return b }
