import type { Aussehen, Gesicht } from '../../core/figur.ts'
import { AUGENTOENE, HAARTOENE, HAUTTOENE } from '../../data/figur.ts'
import { korn } from '../zeichnen.ts'
import { mische, mischrampe, rampe, wert, type Flaeche, type P3, type Rampe, type Ring, type Stelle, type Stoff } from './flaeche.ts'
import type { Masse, Pose } from './gestalt.ts'

export const KOPFHOEHE = 56
/** Köpfe sind etwas größer als in echt, damit Gesicht und Frisur gut zu erkennen sind */
export const KOPFGROESSE = 1.14
export interface Kopf { ringe: Ring[]; /** Höhe des Kinns */ y: number; cz: number; breite: number; mitte: P3 }

/** Breite an Kinn, Kiefer, Wange, Schläfe und Stirn je Gesichtsform, dazu Länge */
const FORMEN: readonly (readonly [number, number, number, number, number, number])[] = [
  [0.4, 0.8, 1, 1, 0.87, 0], [0.5, 0.92, 1.06, 1.03, 0.88, -2], [0.24, 0.7, 0.98, 1.05, 0.95, 0], [0.62, 0.98, 1.01, 1, 0.9, 0],
  [0.42, 0.79, 0.93, 0.95, 0.85, 4], [0.24, 0.72, 1.07, 0.95, 0.76, 1], [0.34, 0.7, 0.88, 0.9, 0.8, 2], [0.6, 1, 1.12, 1.07, 0.93, -2],
]

export function kopf(a: Aussehen, m: Masse, p: Pose): Kopf {
  const [kinn, kiefer, wange, schlaefe, stirn, lang] = FORMEN[a.gesicht.form]!
  const w = (m.frau ? 21.8 : 22.8)
  const y = p.unten + m.rumpf + 9 + p.atem - lang * 0.4
  const cz = m.rumpf * p.neigung + 1.5
  const h = (KOPFHOEHE + lang) / KOPFHOEHE
  const eckig = m.frau ? 0 : 0.05
  const r = (hoehe: number, rx: number, rz: number, z: number): Ring => ({ y: y + hoehe * h, rx: rx * w, rz, cx: 0, cz: cz + z })
  const ringe = [
    r(-1, kinn * 0.55, 6, 8), r(2, kinn + eckig, 10, 7), r(7, (kinn + kiefer) / 2 + 0.05 + eckig, 14.5, 4.5), r(13, kiefer + eckig * 0.6, 19, 1.5),
    r(22, wange, 22, 0), r(33, schlaefe, 23.5, -1), r(43, stirn, 22, -1.5), r(50, stirn * 0.78, 17.5, -1.5), r(55, 0.36, 8, -1.5), r(56.5, 0.05, 1, -1.5),
  ]
  return { ringe, y, cz, breite: w * wange, mitte: [0, y + 30 * h, cz - 1] }
}

interface Auge { b: number; o: number; u: number; n: number; lid?: number; iris?: number; schatten?: number; zu?: boolean }
const AUGEN: readonly Auge[] = [
  { b: 5, o: 4, u: 3.2, n: 0 }, { b: 6, o: 3.4, u: 2.4, n: 0.12 }, { b: 5.8, o: 5, u: 4, n: 0, iris: 3.4 }, { b: 5.8, o: 2.3, u: 1.6, n: 0.05, iris: 2.5 },
  { b: 5.5, o: 3.6, u: 2.8, n: -0.2 }, { b: 6.2, o: 3.4, u: 2.2, n: 0.32 }, { b: 5.6, o: 2.6, u: 3.4, n: -0.05, lid: 1.4 }, { b: 5.4, o: 4.6, u: 3.2, n: 0.08, iris: 2.6 },
  { b: 5.6, o: 3, u: 2.6, n: 0.02, lid: 2.4 }, { b: 5.4, o: 3.2, u: 2.6, n: 0, schatten: 1 }, { b: 5.6, o: 3.8, u: 0.6, n: 0, iris: 3 }, { b: 5.6, o: 2.3, u: 3, n: -0.14, lid: 1, schatten: 0.7 },
]
/** Brauen: Dicke, Bogen, Neigung, Länge, Höhe */
const BRAUEN: readonly (readonly [number, number, number, number, number])[] = [
  [1.5, 1, 0.05, 6, 0], [1.6, 0, 0, 6.4, 0], [1.3, 2.6, 0.1, 6.4, 1], [1.4, 1.6, 0.05, 6.4, 0.4], [2.6, 1, 0.05, 6.8, 0.4], [0.8, 1.4, 0.05, 6.4, 0.4], [1.8, 0.6, 0, 3.6, 0], [2, 0.4, 0.34, 6.4, 0], [1.7, 1.8, -0.18, 6, 0.4], [1.9, 0.6, 0.02, 9.6, 0],
]
/** Nasen: Breite, Höhe, Vorsprung, Höhe der Spitze, Rücken (-1 nach oben, 1 Haken) */
const NASEN: readonly (readonly [number, number, number, number, number])[] = [
  [2.6, 3, 2.6, 18, 0], [2.8, 3, 3.4, 19.5, -1], [3, 5, 3.4, 17.5, 0], [4.8, 3.6, 3, 17.5, 0], [2.1, 5.5, 3.4, 17.5, 0], [4, 3.8, 4, 17.5, 0], [3, 6, 4.6, 16.5, 1], [2.9, 7, 4, 15.8, 0], [3, 2.6, 3, 18.6, -0.6], [3.9, 6.4, 5, 16.6, 0.5],
]
interface Mund { b: number; k: number; d: number; auf?: number; zahn?: boolean; schief?: number; herz?: boolean }
const MUENDER: readonly Mund[] = [
  { b: 5.2, k: 1.4, d: 1.4 }, { b: 7.4, k: 2.4, d: 1.4 }, { b: 5, k: 0, d: 1.4 }, { b: 5.2, k: 0.5, d: 3 }, { b: 5.6, k: 0.2, d: 0.7 }, { b: 3.8, k: 0.6, d: 2.6, herz: true },
  { b: 5.4, k: 1, d: 1.4, schief: 0.22 }, { b: 5, k: -1.1, d: 1.4 }, { b: 5, k: 1.6, d: 1.2, auf: 2.6 }, { b: 6.6, k: 2.2, d: 1, auf: 2.6, zahn: true }, { b: 3.8, k: -0.5, d: 3.2 }, { b: 2.8, k: 0.6, d: 1.6 },
]

const WEISS: Rampe = [0xffffff, 0xf7f3ec, 0xd9d2cf, 0xb7aeb0]
const DUNKEL = 0x2e1d22
const flach = (f: number): Rampe => [f, f, f, f]

export function maleHals(f: Flaeche, a: Aussehen, m: Masse, p: Pose, k: Kopf, klein: boolean) {
  const haut = hautRampe(a)
  f.rohr([{ y: p.unten + m.rumpf - 6, rx: m.hals * 1.25, rz: m.hals * 1.1, cz: (m.rumpf - 6) * p.neigung - 1 }, { y: p.unten + m.rumpf + 3, rx: m.hals, rz: m.hals * 0.95, cz: m.rumpf * p.neigung - 0.5 }, { y: k.y + 12, rx: m.hals * 0.96, rz: m.hals * 0.95, cz: k.cz - 2 }], (q) => { if (q.Y > k.y - 8 - (1 - Math.abs(q.phi) / 3) * 2 && !klein) q.s -= 0.5; return haut }, 2)
}

/** Zeichnet Kopf, Ohren, Nase und alles, was im Gesicht liegt. `klein` lässt Feinheiten weg. */
export function maleKopf(f: Flaeche, a: Aussehen, m: Masse, p: Pose, k: Kopf, klein: boolean, haarRampe: Rampe) {
  const haut = hautRampe(a)
  const g = a.gesicht
  const auge = AUGEN[g.augen]!
  const iris = wert(AUGENTOENE[a.augenfarbe]!)
  const braue = mische(haarRampe[2], DUNKEL, 0.15)
  const stoff: Stoff = klein ? () => haut : gesichtStoff(a, m, haut, auge, iris, braue, p.lidschlag)
  f.rohr(k.ringe, stoff, 3, k.y)
  for (const s of [-1, 1]) f.kugel([s * k.breite * 0.98, k.y + 21, k.cz - 2], 3, 6, 4.6, (q) => { if (!klein && q.Z > k.cz - 1 && Math.abs(q.t) < 0.55 && s * q.X > k.breite * 0.98) q.s -= 0.45; return haut }, 3)
  if (klein) return
  const [nb, nh, nv, ny, ruecken] = NASEN[g.nase]!
  const vorn = k.cz + 21.2
  f.kugel([0, k.y + ny, vorn], nb, Math.min(3.4, nh * 0.62), nv, (q) => { if (q.t < -0.45) q.s -= 0.4; return haut }, 3)
  f.glied([0, k.y + ny + 1 + (ruecken < 0 ? 0 : 1), vorn + nv * (ruecken > 0 ? 0.55 : 0.1)], [0, k.y + ny + nh + 4, vorn + (ruecken > 0 ? 1 : -0.6)], nb * 0.5, 1, () => haut, 3)
}

export const hautRampe = (a: Aussehen) => rampe(HAUTTOENE[a.haut]!, 0.9)
export const haarRampe = (a: Aussehen) => rampe(HAARTOENE[a.haarfarbe]!, 1.15)

function gesichtStoff(a: Aussehen, m: Masse, haut: Rampe, auge: Auge, iris: number, braue: number, zu: boolean): Stoff {
  const g: Gesicht = a.gesicht
  const [bd, bb, bn, bl, bh] = BRAUEN[g.brauen]!
  const mund = MUENDER[g.mund]!
  const grund = haut[1]
  const lippe0 = mische(grund, 0xa63d3d, 0.42)
  const lippe = g.makeup === 4 || g.makeup === 8 ? 0xb8323c : g.makeup === 5 ? 0x8a2f55 : lippe0
  const lippenDunkel = mische(lippe, DUNKEL, 0.45)
  const wange = mische(grund, 0xd8584a, g.makeup === 3 || g.makeup === 8 ? 0.42 : 0.17)
  const fleck = mische(grund, 0x7a3f22, 0.42)
  const lid = g.makeup === 6 ? 0xb8683a : g.makeup === 7 ? 0x5d6ea8 : g.makeup === 8 ? 0x8a4f7a : mische(grund, 0x6a3a34, 0.28)
  const stricht = g.makeup === 1 || g.makeup === 2 || g.makeup >= 6
  const irisDunkel = mische(iris, 0x000000, 0.45)
  const innen = [mische(grund, DUNKEL, 0.55), mische(grund, DUNKEL, 0.35)]
  const ay = 26.5
  const ax = m.frau ? 9.4 : 9.6
  return (q: Stelle) => {
    if (q.Z < 2) return haut
    const { X, Y } = q
    const s = X < 0 ? -1 : 1
    // Augen: dx zeigt nach außen
    const dx = Math.abs(X) - ax
    const dy = Y - ay - dx * auge.n
    const e = dx / auge.b
    if (Math.abs(e) <= 1) {
      const rund = 1 - e * e
      const oben = auge.o * Math.sqrt(rund)
      const unten = -auge.u * Math.sqrt(rund)
      if (zu) { if (dy < unten + 1.4 && dy > unten) return flach(DUNKEL); if (dy >= unten + 1.4 && dy < oben + 1) return flach(mische(grund, 0x6a3a34, 0.14)) } else {
        if (dy > oben - 0.2 && dy < oben + (stricht ? 2 : 1.3)) return flach(DUNKEL)
        if (dy > oben && dy < oben + (auge.lid ?? 0) + 1.8 + (g.makeup >= 6 ? 1.8 : 0) && (auge.lid || g.makeup >= 6)) return flach(lid)
        if (dy <= oben && dy >= unten) {
          const r = auge.iris ?? 2.9
          const ix = dx + s * 0.2
          const iy = dy - 0.3
          const d = ix * ix + iy * iy
          if (s * ix > -1.9 && s * ix < -0.4 && iy > 0.4 && iy < 1.9) return flach(0xffffff)
          if (d < r * r * 0.22) return flach(0x1d1418)
          if (d < r * r) return flach(iy > 0.8 ? irisDunkel : iris)
          return dy > oben - 1.1 ? flach(0xcfc6c8) : WEISS
        }
        if (dy < unten && dy > unten - 0.9) return flach(innen[1]!)
      }
    } else if (e > 1 && !zu) {
      const lang = g.makeup === 2 || g.makeup === 8 ? 1.65 : m.frau ? 1.28 : 0
      if (e < lang && Math.abs(dy - (e - 1) * auge.b * 0.75 - 0.6) < 0.8) return flach(DUNKEL)
    }
    if (auge.schatten && Math.abs(dx) < 5 && dy < -auge.u - 0.6 && dy > -auge.u - 2.4) return flach(mische(grund, 0x5a3050, 0.2 * auge.schatten))
    // Brauen
    const bx = Math.abs(X) - ax
    const v = bx / bl
    const von = g.brauen === 9 ? -ax : -bl
    if (bx > von && bx < bl) { const mitte = ay + 8.4 + bh + bx * -bn * -1 + bb * (1 - v * v) - (v > 0.5 ? (v - 0.5) * 2 : 0); if (Math.abs(Y - mitte) < bd * (v > 0.4 ? 0.8 : 1) * 0.72) return flach(braue) }
    // Mund
    const my = 9.6
    const mx = X / mund.b
    if (Math.abs(mx) < 1) {
      const bogen = my + mund.k * (mx * mx) * 1.5 - mund.k * 0.6 + X * (mund.schief ?? 0)
      const auf = (mund.auf ?? 0) * (1 - mx * mx)
      const d = Y - bogen
      const dick = mund.d * Math.sqrt(1 - mx * mx) * (mund.herz ? 1.1 - Math.exp(-X * X) * 0.35 : 1)
      if (auf > 0) { if (d < 0.4 && d > -auf - 0.4) return flach(mund.zahn && d > -auf * 0.75 ? 0xfaf6ee : 0x6e2a30); if (d >= 0.4 && d < 0.4 + mund.d) return flach(lippe); if (d <= -auf - 0.4 && d > -auf - 0.6 - mund.d) return flach(lippe) } else {
        if (Math.abs(d) < 0.55) return flach(lippenDunkel)
        if (d > 0 && d < 0.4 + dick * 0.75) return flach(lippe)
        if (d < 0 && d > -0.5 - dick) return flach(mische(lippe, 0xffe0d0, 0.18))
      }
    }
    if (Math.abs(X) < 2.4 && Y > 6 - mund.d && Y < 7 - mund.d) return [haut[1], haut[2], haut[2], haut[3]]
    // Wangen, Sommersprossen, Narbe, Muttermal
    const w2 = ((Math.abs(X) - 12) / 4.6) ** 2 + ((Y - 17.5) / 3) ** 2
    if (g.sommersprossen > 0) {
      const dichte = [0, 0.12, 0.2, 0.26][g.sommersprossen]!
      const bereich = g.sommersprossen === 2 ? Math.abs(X) < 8 && Y > 17 && Y < 24 : g.sommersprossen === 1 ? Math.abs(X) > 5 && Math.abs(X) < 16 && Y > 16 && Y < 21 : Y > 13 && Y < 24 && Math.abs(X) < 19
      if (bereich && korn(Math.floor(X / 1.35 + 40), Math.floor(Y / 1.35), 7) < dichte) return flach(fleck)
    }
    const narbe = [mische(grund, 0xffffff, 0.35), mische(grund, 0x8a3a3a, 0.4)]
    if (g.narbe === 1 && Math.abs(X - 11 - (Y - 34) * 0.3) < 0.8 && Y > 30 && Y < 40) return flach(narbe[0]!)
    if (g.narbe === 2 && Math.abs(X + 13 + (Y - 16) * 0.5) < 0.9 && Y > 11 && Y < 21) return flach(narbe[Math.floor(Y) % 4 === 0 ? 1 : 0]!)
    if (g.narbe === 3 && Math.abs(Y - 4 - X * 0.3) < 0.8 && Math.abs(X - 2) < 4) return flach(narbe[0]!)
    const mal = [null, [6.6, 13], [-13, 15], [12.4, 20.4]][g.muttermal]
    if (mal && (X - mal[0]!) ** 2 + (Y - mal[1]!) ** 2 < 1.1) return flach(0x4a2a22)
    if (w2 < 1) return mischrampe(haut, flach(wange), 0.8)
    return haut
  }
}

/** Kleine Figur: Augen als feste Punkte, damit sie immer sauber sitzen. */
export function kleineAugen(f: Flaeche, k: Kopf, zu: boolean, male: (x: number, y: number, farbe: number) => void) {
  for (const s of [-1, 1]) {
    const [x, y, z] = f.ort([s * 9.8, k.y + 29, k.cz + 21])
    const [, , mitte] = f.ort([0, k.y + 29, k.cz])
    if (z - mitte < 6) continue
    male(Math.floor(x), Math.floor(y), DUNKEL)
    if (!zu) male(Math.floor(x), Math.floor(y) - 1, DUNKEL)
  }
}
