import type { Aussehen, Koerpertyp } from '../../core/figur.ts'
import type { P3, Ring } from './flaeche.ts'

/** Alle Maße einer Figur. Ein Punkt entspricht einem Bildpunkt der großen Figur (192×320). */
export interface Masse {
  frau: boolean
  bein: number; rumpf: number
  huefte: number; taille: number; brust: number; schulter: number
  huefteT: number; tailleT: number; brustT: number
  busen: number
  armR: number; bizeps: number; beinR: number; wade: number; hals: number
  muskeln: number
}
type Werte = { statur: number; muskeln: number; schultern: number; taille: number; huefte: number; arme: number; oberweite: number }
const TYP: Record<Koerpertyp, Werte> = {
  zierlich: { statur: -1.7, muskeln: 0, schultern: -1.2, taille: -0.5, huefte: -1, arme: -0.9, oberweite: -0.8 },
  schlank: { statur: -0.5, muskeln: 0.2, schultern: 0, taille: -0.2, huefte: 0, arme: 0, oberweite: 0 },
  sportlich: { statur: 0, muskeln: 1.5, schultern: 1, taille: -0.4, huefte: 0.2, arme: 0.7, oberweite: 0 },
  muskuloes: { statur: 0.6, muskeln: 3.4, schultern: 2.1, taille: 0.2, huefte: 0.2, arme: 1.7, oberweite: 0 },
  kurvig: { statur: 0.9, muskeln: 0, schultern: 0, taille: -0.6, huefte: 2.3, arme: 0.4, oberweite: 1.8 },
  kraeftig: { statur: 2.9, muskeln: 0.8, schultern: 0.7, taille: 2.4, huefte: 1.5, arme: 1.5, oberweite: 1 },
}

export function masse(a: Aussehen): Masse {
  const t = TYP[a.typ]
  const k = a.koerper
  const frau = a.grundlage === 'frau'
  const st = t.statur + k.statur * 0.8
  const mu = t.muskeln + k.muskeln * 0.9
  const g = k.groesse * 6
  return {
    frau, muskeln: mu,
    bein: 108 + (frau ? 0 : 3) + g * 0.52 + k.beine * 4.2,
    rumpf: 82 + (frau ? 0 : 3) + g * 0.4 - k.beine * 1.6,
    huefte: (frau ? 25 : 21.5) + st * 2 + (t.huefte + k.huefte) * 2.1,
    taille: Math.max(11, (frau ? 17.5 : 19.8) + st * 2.3 + (t.taille + k.taille) * 1.8),
    brust: (frau ? 21 : 24) + st * 1.8 + mu * 0.8 + (frau ? (t.oberweite + k.oberweite) * 0.8 : 0),
    schulter: (frau ? 23 : 27.5) + st * 1.1 + (t.schultern + k.schultern) * 2.2 + mu * 0.8,
    huefteT: 15.5 + st * 1.6 + (t.huefte + k.huefte) * 0.9,
    tailleT: Math.max(9, 12.3 + st * 2.4 + (t.taille + k.taille) * 0.9),
    brustT: 13.5 + st * 1.4 + mu * 0.7,
    busen: frau ? Math.max(0.5, 5 + (t.oberweite + k.oberweite) * 1.35) : Math.max(0, mu * 0.5),
    armR: Math.max(3.8, (frau ? 6.2 : 7.2) + st * 0.6 + (t.arme + k.arme) * 0.95 + mu * 0.5),
    bizeps: Math.max(0, mu * 0.65),
    beinR: Math.max(8, (frau ? 11.8 : 11.6) + st * 1.15 + (t.huefte + k.huefte) * 0.5 + mu * 0.6 + k.beine * 0.15),
    wade: Math.max(5.5, 7.6 + st * 0.55 + mu * 0.55),
    hals: (frau ? 7.2 : 9) + st * 0.5 + mu * 0.35,
  }
}

export type Haltung = 'steht' | 'geht' | 'winkt' | 'arbeitet'
export const BILDER: Record<Haltung, number> = { steht: 4, geht: 8, winkt: 6, arbeitet: 8 }

export interface Arm { schulter: P3; ellbogen: P3; hand: P3 }
export interface Bein { huefte: P3; knie: P3; knoechel: P3; spitze: number }
export interface Pose {
  /** Höhe des Schritts über dem Boden */
  unten: number
  arme: readonly [Arm, Arm]
  beine: readonly [Bein, Bein]
  /** Verschiebung nach vorn je Höhenpunkt, wenn sich die Figur beugt */
  neigung: number
  atem: number
  lidschlag: boolean
  werkzeug: readonly [P3, P3] | null
}

const OBERARM = 36
const UNTERARM = 35

export function pose(m: Masse, haltung: Haltung, bild: number): Pose {
  const n = BILDER[haltung]
  const w = (bild / n) * Math.PI * 2
  const geht = haltung === 'geht'
  const ober = m.bein * 0.46
  const unter = m.bein * 0.46
  const fuss = m.bein * 0.08
  const beinWinkel = (seite: number): [number, number] => {
    if (geht) { const p = w + (seite > 0 ? 0 : Math.PI); const v = Math.sin(p) * 0.5; return [v, Math.max(0.06, Math.cos(p) * 0.75 + 0.18)] }
    if (haltung === 'arbeitet') return seite > 0 ? [0.32, 0.18] : [-0.3, 0.1]
    return [0.02, 0.04]
  }
  const roh = [-1, 1].map((seite) => {
    const [v, k] = beinWinkel(seite)
    const x = seite * (m.huefte * 0.46)
    const kx = seite * (m.huefte * 0.42)
    const fx = seite * Math.max(6.5, m.huefte * 0.36)
    const knie: P3 = [kx, -Math.cos(v) * ober, Math.sin(v) * ober]
    const knoechel: P3 = [fx, knie[1] - Math.cos(v - k) * unter, knie[2] + Math.sin(v - k) * unter]
    return { x, knie, knoechel, spitze: geht ? Math.max(-0.5, Math.min(0.5, v - k + 0.12)) : 0 }
  })
  const unten = -Math.min(...roh.map((r) => r.knoechel[1])) + fuss
  const beine = roh.map((r) => ({
    huefte: [r.x, unten, 0] as P3, knie: [r.knie[0], r.knie[1] + unten, r.knie[2]] as P3, knoechel: [r.knoechel[0], r.knoechel[1] + unten, r.knoechel[2]] as P3, spitze: r.spitze,
  })) as unknown as readonly [Bein, Bein]

  const neigung = haltung === 'arbeitet' ? 0.17 + Math.sin(w) * 0.13 : geht ? 0.03 : 0
  const atem = haltung === 'steht' ? [0, 0.5, 1, 0.5][bild % 4]! : 0
  const sy = unten + m.rumpf - 6.5 - m.armR * 0.5 + atem
  const armlaenge = 0.92 + (m.rumpf - 82) * 0.004
  const arm = (seite: number): Arm => {
    const sx = seite * (m.schulter - m.armR * 0.12)
    const schulter: P3 = [sx, sy, (sy - unten) * neigung]
    let auswaerts = Math.min(0.62, Math.max(0.07, Math.atan((Math.max(m.huefte, m.taille) + m.armR * 0.9 - m.schulter) / 62)))
    let vor = 0
    let beuge = 0.12
    let auswaerts2 = auswaerts * 0.55
    if (geht) { vor = -Math.sin(w + (seite > 0 ? 0 : Math.PI)) * 0.55; beuge = 0.35 + Math.max(0, vor) * 0.5 }
    if (haltung === 'winkt' && seite > 0) { auswaerts = 2.05; auswaerts2 = 2.85 + Math.sin(w) * 0.4; vor = 0; beuge = 0.15 }
    if (haltung === 'arbeitet') { vor = 1.35 + Math.sin(w) * 0.75; beuge = 0.5 - Math.sin(w) * 0.1; auswaerts = -0.22; auswaerts2 = -0.38 }
    const punkt = (p: P3, l: number, a: number, v: number): P3 => [p[0] + seite * Math.sin(a) * l, p[1] - Math.cos(a) * Math.cos(v) * l, p[2] + Math.sin(v) * Math.abs(Math.cos(a)) * l + (a > 1.5 ? l * 0.12 : 0)]
    const ellbogen = punkt(schulter, OBERARM * armlaenge, auswaerts, vor)
    return { schulter, ellbogen, hand: punkt(ellbogen, UNTERARM * armlaenge, auswaerts2, vor + beuge) }
  }
  const arme = [arm(-1), arm(1)] as const
  let werkzeug: Pose['werkzeug'] = null
  if (haltung === 'arbeitet') {
    const h: P3 = [(arme[0].hand[0] + arme[1].hand[0]) / 2, (arme[0].hand[1] + arme[1].hand[1]) / 2, (arme[0].hand[2] + arme[1].hand[2]) / 2 + 3]
    const v = 1.2 + Math.sin(w) * 0.85
    werkzeug = [[h[0], h[1] + Math.cos(v) * 26, h[2] - Math.sin(v) * 26], [h[0], h[1] - Math.cos(v) * 62, h[2] + Math.sin(v) * 62]]
  }
  return { unten, arme, beine, neigung, atem, lidschlag: haltung === 'steht' ? bild === 3 : false, werkzeug }
}

/** Rumpf als Ringe vom Schritt bis zum Halsansatz. `mehr` bläst ihn für Kleidung auf, `weich` glättet die Taille. */
export function rumpf(m: Masse, p: Pose, mehr = 0, weich = 0): Ring[] {
  const u = p.unten
  const r = m.rumpf
  const taille = m.taille + Math.max(0, (m.huefte + m.brust) / 2 - m.taille) * weich
  const roh: [number, number, number, number][] = [
    [-7, m.huefte * 0.62, m.huefteT * 0.72, -1],
    [3, m.huefte * 0.95, m.huefteT * 0.97, -1.5],
    [13, m.huefte, m.huefteT, -1.5],
    [r * 0.3, (m.huefte + taille * 1.6) / 2.6, (m.huefteT + m.tailleT * 1.4) / 2.4, -0.5],
    [r * 0.48, taille, m.tailleT, 0],
    [r * 0.66, m.brust, m.brustT + m.busen * 0.35, m.busen * 0.45],
    [r * 0.76, m.brust + m.muskeln * 0.3, m.brustT + m.busen * 0.55, m.busen * 0.62],
    [r * 0.88, (m.schulter + m.brust) / 2 + 0.6, m.brustT * 0.96, m.busen * 0.18],
    [r * 0.95, m.schulter * 0.94, m.brustT * 0.76, 0],
    [r * 0.995, m.schulter * 0.62, m.brustT * 0.6, -0.5],
    [r + 4, m.hals * 1.12, m.hals * 1.05, -1],
  ]
  return roh.map(([y, rx, rz, cz]) => ({ y: u + y + (y > r * 0.5 ? p.atem : 0), rx: rx + mehr, rz: rz + mehr, cz: cz + Math.max(0, y) * p.neigung }))
}
