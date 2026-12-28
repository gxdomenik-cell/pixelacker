import type { Aussehen } from '../../core/figur.ts'
import { KLEIDUNG, KOPFTEIL, STOFFFARBEN, type Kleidungsstueck, type Muster } from '../../data/kleidung.ts'
import { korn } from '../zeichnen.ts'
import { mische, rampe, type Flaeche, type P3, type Rampe, type Ring, type Stelle, type Stoff } from './flaeche.ts'
import { rumpf, type Masse, type Pose } from './gestalt.ts'
import { hautRampe, type Kopf } from './kopf.ts'

const CREME = rampe('#F1E9D8')
const LEDER = rampe('#5A3A26')
const GOLD = rampe('#E9B044')
const WAESCHE = rampe('#E3DACB')
const SILBER = rampe('#D8DCD0')

/** Muster im Stoff. u läuft um den Körper, v nach oben, beides in Punkten. */
function gemustert(art: Muster, f: Rampe, klein: boolean): (u: number, v: number) => Rampe {
  const k = klein ? 2.4 : 1
  const dunkel = rampe(mische(f[1], 0x2e2530, 0.32))
  const hell = rampe(mische(f[1], 0xfff8ea, 0.62))
  const mitte = rampe(mische(f[1], 0x2e2530, 0.16))
  switch (art) {
    case 'uni': return () => f
    case 'karo': return (u, v) => { const a = (((u / k) % 9) + 9) % 9 < 3; const b = (((v / k) % 9) + 9) % 9 < 3; return a && b ? dunkel : a || b ? mitte : (((u / k) % 9) + 9) % 9 > 5.6 && (((u / k) % 9) + 9) % 9 < 6.7 ? hell : f }
    case 'streifen': return (u) => ((((u / k) % 6) + 6) % 6 < 2 ? mitte : f)
    case 'ringel': return (_u, v) => ((((v / k) % 9) + 9) % 9 < 4 ? hell : f)
    case 'punkte': return (u, v) => { const r = Math.floor(v / (6 * k)); const x = (((u / k + (r % 2) * 4) % 8) + 8) % 8 - 4; const y = (((v / k) % 6) + 6) % 6 - 3; return x * x + y * y < 2.6 ? hell : f }
    case 'blumen': { const farben = [rampe('#F6D37A'), rampe('#FFFFFF'), rampe('#E58A78')]; return (u, v) => { const r = Math.floor(v / (9 * k)); const g = u / k + (r % 2) * 5.5; const s = Math.floor(g / 11); const x = g - s * 11 - 5.5; const y = v / k - r * 9 - 4.5; const d = Math.hypot(x, y); return d < 1.1 ? farben[0]! : d < 3 && Math.abs(Math.sin(Math.atan2(y, x) * 2.5)) > 0.35 ? farben[1 + ((s + r) & 1)]! : x > 2.5 && y < -2 && y > -3.6 ? rampe('#6F8B3A') : f } }
    case 'sterne': return (u, v) => { const h = (((v / k) % 22) + 22) % 22; const x = Math.abs((((u / k) % 10) + 10) % 10 - 5); return h < 1.4 || (h > 4 && Math.abs(h - 8 - x * 0.7) < 1.1) || (h > 4 && Math.abs(h - 8 + x * 0.7) < 1.1 && h > 5) || (h > 12.5 && h < 14) ? hell : f }
    case 'pfoten': return (u, v) => { const r = Math.floor(v / (13 * k)); const x = (((u / k + (r % 2) * 7) % 14) + 14) % 14 - 7; const y = v / k - r * 13 - 6; return (x / 2.6) ** 2 + ((y + 1) / 2) ** 2 < 1 || [[-2.7, 2.2], [0, 3.2], [2.7, 2.2]].some(([a, b]) => (x - a!) ** 2 + (y - b!) ** 2 < 1.2) ? hell : f }
  }
}

const zwischen = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

export function maleKoerper(f: Flaeche, a: Aussehen, m: Masse, p: Pose, klein: boolean) {
  const haut = hautRampe(a)
  const r = m.rumpf
  const mus = klein ? 0 : Math.max(0, m.muskeln - 0.8)
  // Neutrale Unterwäsche gehört fest zum Körper
  f.rohr(rumpf(m, p), (q) => (q.Y > r * 0.84 && !(Math.abs(Math.abs(q.X) - m.schulter * 0.5) < 3) ? haut : WAESCHE), 1, p.unten)
  for (const b of p.beine) {
    f.glied(b.huefte, b.knie, m.beinR, m.beinR * 0.7, (q) => (q.t < 0.32 ? WAESCHE : haut), 4, mus * 0.6)
    f.glied(b.knie, b.knoechel, m.beinR * 0.68, m.wade * 0.62, () => haut, 4, m.wade * 0.24)
    f.kugel([b.knoechel[0], b.knoechel[1] - 4, b.knoechel[2] + 5], 5, 4, 10, () => haut, 4)
  }
  for (const [i, s] of p.arme.entries()) {
    const teil = 5 + i
    f.glied(s.schulter, s.ellbogen, m.armR, m.armR * 0.8, (q) => { if (mus > 1 && q.t > 0.7 && q.t < 0.78) q.s -= 0.4; return haut }, teil, m.bizeps)
    f.glied(s.ellbogen, s.hand, m.armR * 0.82, m.armR * 0.6, () => haut, teil, m.bizeps * 0.5)
    const [d0, d1, d2] = [s.hand[0] - s.ellbogen[0], s.hand[1] - s.ellbogen[1], s.hand[2] - s.ellbogen[2]]
    const l = Math.hypot(d0, d1, d2) || 1
    const g = Math.max(4.4, m.armR * 0.72)
    f.glied(s.hand, [s.hand[0] + (d0 / l) * g * 1.3, s.hand[1] + (d1 / l) * g * 1.3, s.hand[2] + (d2 / l) * g * 1.3], g, g * 0.8, (q) => { if (!klein && q.t > 0.75 && Math.abs(Math.sin(q.phi * 5)) > 0.85) q.s -= 0.35; return haut }, teil)
  }
  if (p.werkzeug) {
    const [o, u] = p.werkzeug
    f.glied(o, u, 1.7, 1.7, () => rampe('#A87848'), 9)
    f.glied([u[0], u[1] + 1, u[2]], [u[0], u[1] - 5, u[2] + 13], 3, 2, () => rampe('#9A9A98'), 9)
    f.glied([u[0] - 5, u[1] - 4, u[2] + 11], [u[0] + 5, u[1] - 4, u[2] + 11], 2.6, 2.6, () => rampe('#B4B4B0'), 9)
  }
}

/** Ringe eines Rocks, weit genug für die Schritte der Beine. */
function rockringe(m: Masse, p: Pose, oben: number, unten: number, weite: number): Ring[] {
  const ringe: Ring[] = []
  const n = 6
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const y = unten + (oben - unten) * t
    let xr = 0
    let z0 = 99
    let z1 = -99
    for (const b of p.beine) {
      const [von, bis] = y > b.knie[1] ? [b.huefte, b.knie] : [b.knie, b.knoechel]
      const k = Math.max(0, Math.min(1, (von[1] - y) / (von[1] - bis[1] || 1)))
      const [x, , z] = zwischen(von, bis, k)
      const r = m.beinR * (y > b.knie[1] ? 1 - k * 0.28 : 0.72)
      xr = Math.max(xr, Math.abs(x) + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r)
    }
    const glocke = [1.5, 5, 13][weite]! * (1 - t) ** 0.8 + 2
    const [hx, hz] = [m.huefte + 2 + glocke * 0.4, m.huefteT + 2 + glocke * 0.3]
    const naehe = Math.max(0, (t - 0.75) * 4)
    const rx = Math.max(xr + glocke, hx * (weite === 0 ? 0.94 : 1)) * (1 - naehe) + (m.huefte * 0.96 + 2) * naehe
    const rz = Math.max((z1 - z0) / 2 + glocke * 0.7, hz * 0.95) * (1 - naehe) + (m.huefteT + 2) * naehe
    ringe.push({ y, rx, rz, cz: ((z0 + z1) / 2) * (1 - naehe) - 1.5 })
  }
  return ringe
}
const falten = (weite: number, klein: boolean) => (q: Stelle) => { if (weite > 0 && !klein) q.s += Math.sin(q.phi * (weite === 2 ? 15 : 10)) * 0.2 * Math.min(1, Math.max(0, -q.Y / 40)) }

export function maleHose(f: Flaeche, a: Aussehen, m: Masse, p: Pose, klein: boolean) {
  const st = KLEIDUNG[a.outfit.hose] ?? KLEIDUNG.h_jeans!
  const farbe = rampe(STOFFFARBEN[a.outfit.hoseFarbe] ?? STOFFFARBEN[36])
  const m0 = gemustert(st.muster, farbe, klein)
  const ex = new Set(st.extra)
  const w = [0.7, 2, 4.4][st.weite ?? 1]!
  const bund = p.unten + m.rumpf * 0.46
  const oben = rumpf(m, p, 1.3).filter((r) => r.y <= bund + 4)
  const naht = (q: Stelle): Rampe | null => {
    if (q.Y > m.rumpf * 0.46) return null
    if (ex.has('guertel') && q.Y > m.rumpf * 0.36) return Math.abs(q.X) < 3.5 && q.Z > 0 ? GOLD : LEDER
    if (ex.has('gold') && q.Y > m.rumpf * 0.42) return GOLD
    if (!klein && q.Z > 0 && !st.rock && Math.abs(q.X) < 0.7) q.s -= 0.35
    if (ex.has('knoepfe') && q.Z > 0 && Math.abs(Math.abs(q.X) - 7) < 1.3 && Math.abs(((q.Y % 8) + 8) % 8 - 4) < 1.3) return GOLD
    return m0(q.phi * m.huefte * 0.8, q.Y)
  }
  f.rohr(oben, naht, 4, p.unten)
  if (st.rock) {
    const saum = p.unten - m.bein * [0.1, 0.32, 0.5, 0.68, 0.86][st.laenge]!
    const fa = falten(st.weite ?? 1, klein)
    f.rohr(rockringe(m, p, p.unten + m.rumpf * 0.3, saum, st.weite ?? 1), (q) => { fa(q); if (ex.has('gold') && q.Y < saum - p.unten + 4) return GOLD; return m0(q.phi * m.huefte * 1.1, q.Y) }, 4, p.unten)
    return
  }
  const ende = [0.25, 0.55, 1.18, 1.6, 1.97][st.laenge]!
  for (const [i, b] of p.beine.entries()) {
    const teil = i ? 4 : 10
    const stoff = (basis: number, l0: number): Stoff => (q) => {
      const t = basis + q.t
      if (t > ende) return null
      if (ex.has('reflex') && ((t > 1.3 && t < 1.42) || (t > 1.52 && t < 1.64))) return SILBER
      if (ex.has('gold') && Math.abs(q.phi) < 0.22) return GOLD
      if (ex.has('umschlag') && t > ende - 0.2) q.s += t > ende - 0.17 ? 0.55 : -0.7
      if (ex.has('besatz') && t > 0.62 && t < 1.36) return LEDER
      if (ex.has('taschen') && t > 0.55 && t < 0.86 && Math.abs(q.phi) < 0.75) { if (t < 0.6 || Math.abs(q.phi) > 0.6) q.s -= 0.5 }
      if (t > ende - 0.06 && !klein) q.s -= 0.3
      if (st.weite === 2 && !klein) q.s += Math.sin(q.phi * 7) * 0.14
      return m0(q.phi * (m.beinR + w) + 40, -(l0 + q.l))
    }
    const r = m.beinR
    f.glied(b.huefte, b.knie, r + w, r * 0.72 + w, stoff(0, 0), teil, klein ? 0 : Math.max(0, m.muskeln - 0.8) * 0.5)
    const glocke = st.weite === 2 && st.laenge === 4 ? 2.6 : 0
    f.glied(b.knie, b.knoechel, r * 0.72 + w, m.wade * 0.62 + w + glocke, stoff(1, 60), teil, st.weite === 0 ? m.wade * 0.22 : 0.6)
  }
}

export function maleSchuhe(f: Flaeche, a: Aussehen, m: Masse, p: Pose, klein: boolean) {
  const st = KLEIDUNG[a.outfit.schuhe] ?? KLEIDUNG.s_schuhe!
  const farbe = rampe(STOFFFARBEN[a.outfit.schuhFarbe] ?? STOFFFARBEN[4])
  const sohle = rampe('#4A3428')
  const ex = new Set(st.extra)
  for (const [i, b] of p.beine.entries()) {
    const teil = 11 + i
    const [x, y, z] = b.knoechel
    const heb = b.spitze * 9
    f.kugel([x, y - 4.2 + Math.max(0, -heb) * 0.4, z + 5.5], 6.4, 5.4, 12, (q) => {
      if (ex.has('kappe') && q.Z > z + (st.offen ? 6 : 10)) return st.offen ? farbe : SILBER
      if (ex.has('kappe') && st.offen && q.t > -0.4) return null
      if (ex.has('umschlag') && st.laenge === 0 && q.t > -0.1 && q.Z < z + 11) return null
      if (q.t < -0.55) return ex.has('guertel') && a.outfit.schuhe === 's_holz' ? farbe : sohle
      if (st.offen && q.Z > z - 2 && q.t > -0.2 && !(Math.abs(q.Z - z - 4) < 2 || Math.abs(q.Z - z - 11) < 1.8)) return null
      if (ex.has('gold') && Math.abs(q.Z - z - 9) < 2.4 && Math.abs(q.X - x) < 3) return GOLD
      if (!klein && ex.has('schnuerung') && Math.abs(q.X - x) < 2.4 && q.Z > z + 4 && Math.floor(q.Z) % 3 === 0) return CREME
      if (st.laenge === 0 && !st.offen && q.t > 0.35 && q.Z < z + 6) return null
      return farbe
    }, teil)
    if (st.laenge > 0) {
      const h = [0, 0.16, 0.36, 0.62, 0.9][st.laenge]!
      const oben = zwischen(b.knoechel, b.knie, h)
      const r0 = m.wade * 0.66 + 2.4
      f.glied(b.knoechel, oben, r0, m.wade * (0.62 + h * 0.5) + 2.6, (q) => {
        if (q.t > 0.94) q.s -= 0.4
        if (ex.has('guertel') && a.outfit.schuhe === 's_fell' && q.t > 0.72) return CREME
        if (ex.has('gold') && q.t > 0.8) return GOLD
        if (ex.has('umschlag') && q.t > 0.78) return CREME
        if (!klein && ex.has('schnuerung') && Math.abs(q.phi) < 0.3 && Math.floor(q.l) % 4 < 1.6) return CREME
        return farbe
      }, teil, st.laenge > 1 ? 1.2 : 0)
    }
  }
}

export function maleOberteil(f: Flaeche, a: Aussehen, m: Masse, p: Pose, klein: boolean) {
  const st: Kleidungsstueck = KLEIDUNG[a.outfit.oberteil] ?? KLEIDUNG.o_shirt!
  const ton = rampe(STOFFFARBEN[a.outfit.oberteilFarbe] ?? STOFFFARBEN[14])
  const hose = rampe(STOFFFARBEN[a.outfit.hoseFarbe] ?? STOFFFARBEN[36])
  const ex = new Set(st.extra)
  const r = m.rumpf
  const u = p.unten
  const weste = ex.has('weste')
  const jacke = ex.has('jacke') || ex.has('mantel')
  const hemdTon = (weste || jacke) && (st.muster === 'uni' || jacke) ? CREME : ton
  const hemd = gemustert(jacke ? 'uni' : st.muster, hemdTon, klein)
  const saum = st.saum ?? 2
  const weite = st.weite ?? 1
  const w = [1, 2.2, 4.4][weite]!
  const lang = saum > 2 && !jacke && !ex.has('mantel')
  const bis = saum === 1 ? r * 0.42 : lang ? r * 0.3 : 1
  const kragen = st.kragen ?? 'rund'
  const hr = m.hals * (kragen === 'weit' ? 2.3 : 1.55)

  const ausschnitt = (q: Stelle): boolean => {
    const y = q.Y - r - 2
    if (kragen === 'traeger') return q.Y > r * 0.83 && !(Math.abs(Math.abs(q.X) - m.schulter * 0.5) < 3.4)
    if (y > 1.5 && kragen !== 'rolli') return true
    if (q.Z < 0) return y > -3 && Math.abs(q.X) < hr
    if (kragen === 'v' || kragen === 'hemd') return y > -(kragen === 'v' ? 17 : 11) * (1 - Math.abs(q.X) / hr) && Math.abs(q.X) < hr
    if (kragen === 'rolli') return false
    return (q.X / hr) ** 2 + (y / (kragen === 'weit' ? 13 : 8)) ** 2 < 1
  }
  const verzierung = (q: Stelle): Rampe | null => {
    const v = q.Z > 0
    const ax = Math.abs(q.X)
    if (ex.has('guertel') && Math.abs(q.Y - r * 0.44) < 2.6) return v && ax < 3.4 ? GOLD : LEDER
    if (ex.has('schnuerung') && v && ax < 4.5 && q.Y > r * 0.42 && q.Y < r * 0.74) { const t = (((q.Y + q.X) % 7) + 7) % 7; const t2 = (((q.Y - q.X) % 7) + 7) % 7; return t < 1.2 || t2 < 1.2 ? CREME : LEDER }
    if (ex.has('latz') && v && q.Y < r * 0.72 && ax < m.brust * 0.62) { if (q.Y > r * 0.68 || ax > m.brust * 0.62 - 1.4) q.s -= 0.35; if (Math.abs(ax - m.brust * 0.48) < 1.6 && Math.abs(q.Y - r * 0.67) < 1.6) return GOLD; return hose }
    if (ex.has('latz') && Math.abs(ax - m.brust * 0.5) < 2.6 && q.Y > r * 0.5) return hose
    if (ex.has('knoepfe') && v && !weste && !jacke) { if (ax < 1.5 && (((q.Y % 11) + 11) % 11) < 3) return ex.has('gold') ? GOLD : CREME; if (!klein && Math.abs(q.X - 3) < 0.6) q.s -= 0.3 }
    if (ex.has('taschen') && v && !jacke && !weste && !klein) { const [tx, ty] = [ax - m.brust * 0.45, q.Y - r * (ex.has('kapuze') ? 0.3 : 0.68)]; const [bx, by] = ex.has('kapuze') ? [9, 8] : [5, 5.5]; if (Math.abs(tx) < bx && Math.abs(ty) < by && (Math.abs(tx) > bx - 1.2 || Math.abs(ty) > by - 1.2)) q.s -= 0.45 }
    return null
  }
  const busenlicht = (q: Stelle) => {
    if (klein || !m.frau || q.Z < 0) return
    const y = q.Y - r * 0.655
    if (y < 0 && y > -5) q.s -= (0.1 + m.busen * 0.022) * (1 - Math.abs(q.X) / m.brust)
  }
  const mitte = (q: Stelle) => q.phi * m.brust
  f.rohr(rumpf(m, p, w, weite * 0.35).filter((e) => e.y >= u + bis - 14), (q) => {
    if (q.Y < bis || ausschnitt(q)) return null
    busenlicht(q)
    if (!klein && q.Y < bis + 2 && !lang) q.s -= 0.3
    return verzierung(q) ?? hemd(mitte(q), q.Y)
  }, 1, u)
  const saumhoehe = u - m.bein * [0, 0, 0, 0.3, 0.52, 0.93][saum]!
  if (lang) {
    const fa = falten(weite, klein)
    f.rohr(rockringe(m, p, u + r * 0.42, saumhoehe, weite), (q) => { fa(q); if (ex.has('gold') && q.Y < saumhoehe - u + 4) return GOLD; return hemd(q.phi * m.huefte * 1.1, q.Y) }, 1, u)
  }
  if (ex.has('schuerze')) {
    const unten = u - m.bein * (lang ? 0.4 : 0.3)
    f.rohr(rockringe(m, p, u + r * 0.45, unten, weite === 0 ? 1 : weite).map((e) => ({ ...e, rx: e.rx + 1.6, rz: e.rz + 1.6 })), (q) => (Math.abs(q.phi) > 0.95 ? null : (Math.abs(q.phi) > 0.88 && (q.s -= 0.35), CREME)), 7, u)
    f.rohr(rumpf(m, p, w + 1).filter((e) => e.y > u + r * 0.25 && e.y < u + r * 0.7), (q) => (Math.abs(q.Y - r * 0.44) < 2.4 ? CREME : !lang && q.Z > 0 && Math.abs(q.X) < m.brust * 0.55 && q.Y > r * 0.44 && q.Y < r * 0.66 ? CREME : null), 7, u)
  }

  // Ärmel
  const aermel = [0, 0.62, 1.35, 1.93][st.laenge]!
  const aermelTon = jacke ? gemustert(st.muster, ton, klein) : hemd
  for (const [i, s] of p.arme.entries()) {
    if (st.laenge === 0) break
    const stoff = (basis: number): Stoff => (q) => {
      const t = basis + q.t
      if (t > aermel) return null
      if (t > aermel - 0.07) { if (ex.has('gold')) return GOLD; if (kragen === 'hemd' || ex.has('jacke')) q.s -= 0.3 }
      if (ex.has('reflex') && t > 1.35 && t < 1.55) return SILBER
      if (ex.has('mantel') && ex.has('gold') && t > aermel - 0.2) return CREME
      return aermelTon(q.phi * m.armR + 30, -(basis * 36 + q.l))
    }
    const wa = w * 0.8 + (jacke ? 1.4 : 0)
    f.glied(s.schulter, s.ellbogen, m.armR + wa, m.armR * 0.82 + wa, stoff(0), 5 + i, m.bizeps)
    f.glied(s.ellbogen, s.hand, m.armR * 0.84 + wa, m.armR * 0.64 + wa * (weite === 2 ? 1.2 : 0.8), stoff(1), 5 + i, m.bizeps * 0.4)
  }

  // Zweite Lage: Weste, Jacke oder Mantel, vorn offen
  if (weste || jacke) {
    const zweit = jacke ? gemustert(st.muster, ton, klein) : st.muster === 'uni' ? () => ton : () => rampe(mische(ton[1], 0x3a2a1e, 0.6))
    const offen = (q: Stelle) => q.Z > 0 && Math.abs(q.X) < (weste ? 3 + Math.max(0, q.Y - r * 0.5) * 0.22 : 2.5 + Math.max(0, q.Y - r * 0.62) * 0.42)
    const rand = (q: Stelle): Rampe => {
      const ax = Math.abs(q.X)
      if (ex.has('schaerpe') && Math.abs(q.X * 0.9 + (q.Y - r * 0.55)) < 4.6) return rampe('#A93C36')
      if (ex.has('reflex') && (Math.abs(q.Y - r * 0.4) < 2.6 || Math.abs(q.Y - r * 0.62) < 2.6)) return SILBER
      if (ex.has('mantel') && ex.has('gold') && q.Z > 0 && ax < 10) return korn(Math.floor(q.X / 3), Math.floor(q.Y / 4)) < 0.14 ? LEDER : CREME
      if (ex.has('gold') && q.Z > 0 && (ax < 4.4 + Math.max(0, q.Y - r * 0.62) * 0.42 || (ax < 9 && (((q.Y % 13) + 13) % 13) < 3 && ax > 6))) return GOLD
      if (ex.has('knoepfe') && q.Z > 0 && ax < 6.5 && ax > 4 && (((q.Y % 11) + 11) % 11) < 2.6) return GOLD
      if (ex.has('taschen') && q.Z > 0 && !klein) { const tx = ax - m.brust * 0.6; for (const ty of [q.Y - r * 0.66, q.Y - r * 0.26]) if (Math.abs(tx) < 5 && Math.abs(ty) < 5 && (Math.abs(tx) > 3.8 || Math.abs(ty) > 3.8)) q.s -= 0.45 }
      if (q.Z > 0 && !klein && ax < 5 + Math.max(0, q.Y - r * 0.6) * 0.5) q.s += 0.12
      return zweit(mitte(q), q.Y)
    }
    const arm = m.schulter * 0.86
    f.rohr(rumpf(m, p, w + 1.7, 0.4).filter((e) => e.y >= u - 14), (q) => {
      if (q.Y < (weste ? r * 0.2 : -4) || q.Y > r + 1 || offen(q) || (weste && q.Y > r * 0.72 && Math.abs(q.X) > arm)) return null
      if (q.Z < 0 && q.Y > r - 1 && Math.abs(q.X) < m.hals * 1.4) return null
      busenlicht(q)
      return rand(q)
    }, 8, u)
    if (ex.has('mantel')) {
      const fa = falten(1, klein)
      f.rohr(rockringe(m, p, u + r * 0.3, saumhoehe, weite).map((e) => ({ ...e, rx: e.rx + 2.6, rz: e.rz + 2.6 })), (q) => { if (q.Z > 0 && Math.abs(q.X) < 5 - q.Y * 0.05) return null; fa(q); if (ex.has('gold') && q.Y < saumhoehe - u + 9) return korn(Math.floor(q.phi * 9), Math.floor(q.Y / 4)) < 0.16 ? LEDER : CREME; return ex.has('gold') && q.Z > 0 && Math.abs(q.X) < 12 ? CREME : zweit(mitte(q), q.Y) }, 8, u)
    }
  }

  // Kragen
  const halsOben = (h0: number, h1: number, mehr: number, t: Rampe, offen: boolean) => f.rohr([
    { y: u + r + h0, rx: m.hals * 1.25 + mehr, rz: m.hals * 1.15 + mehr, cz: r * p.neigung - 0.8 }, { y: u + r + h1, rx: m.hals + mehr, rz: m.hals + mehr, cz: (r + h1) * p.neigung - 0.8 },
  ], (q) => (offen && q.Z > 0 && Math.abs(q.X) < 2.6 - (q.Y - r) * -0.4 ? null : t), 8, u)
  if (kragen === 'rolli') halsOben(-2, 8, 2, hemd(0, 0), false)
  if (kragen === 'hemd') {
    const t = ex.has('gold') && ex.has('mantel') ? CREME : (weste || jacke) && st.muster === 'uni' ? CREME : rampe(mische(hemdTon[1], 0xfff8ea, 0.25))
    halsOben(-1, 5, 2, t, true)
    for (const s of [-1, 1]) f.glied([s * m.hals * 0.55, u + r + 0.5, r * p.neigung + m.hals * 1.05 + 1], [s * m.hals * 1.25, u + r - 8, (r - 8) * p.neigung + m.brustT * 0.72 + w + (jacke || weste ? 2 : 0)], 3, 1.6, () => t, 8)
  }
  if (ex.has('kapuze')) { f.kugel([0, u + r + 1, r * p.neigung - m.hals - 4], m.hals * 1.9, 8, 7, () => ton, 8); for (const s of [-1, 1]) f.glied([s * 4, u + r - 5, m.brustT + w - 2], [s * 4.5, u + r - 19, m.brustT + w + m.busen * 0.6 + 0.5], 0.9, 0.9, () => CREME, 8) }
}

/** Helm und Krone, der feste Teil zweier Sets */
export function maleKopfteil(f: Flaeche, a: Aussehen, k: Kopf) {
  const kopfteil = KOPFTEIL[a.outfit.oberteil]
  const [, my, mz] = k.mitte
  if (kopfteil === 'helm') {
    f.rohr([{ y: my + 9, rx: 29, rz: 31, cz: mz + 2 }, { y: my + 11, rx: 28, rz: 30, cz: mz + 1 }], () => GOLD, 14, 0)
    f.rohr([{ y: my + 10, rx: 26, rz: 27, cz: mz }, { y: my + 20, rx: 24.5, rz: 25.5, cz: mz }, { y: my + 29, rx: 17, rz: 18, cz: mz }, { y: my + 33.5, rx: 3, rz: 3, cz: mz }], (q) => (Math.abs(q.X) < 2.4 ? rampe('#F6D37A') : GOLD), 14, 0)
    f.kugel([0, my + 18, mz + 25], 5, 5, 4, (q) => (q.t * q.t + (q.X / 5) ** 2 < 0.45 ? rampe('#FFF6D0') : LEDER), 14)
  }
  if (kopfteil === 'krone') {
    f.rohr([{ y: my + 17, rx: 25, rz: 26, cz: mz }, { y: my + 39, rx: 27, rz: 28, cz: mz }], (q) => { const y = q.Y - my - 17; const z = Math.abs((((q.phi / Math.PI) * 5 + 10) % 1) - 0.5) * 2; if (y > 8 + z * 13) return null; if (y > 2 && y < 6 && Math.abs(z - 1) < 0.25) return rampe('#A93C36'); if (y > 2 && y < 6 && z < 0.22) return rampe('#4478A1'); return GOLD }, 14, 0)
    for (let i = 0; i < 5; i++) { const w5 = ((i + 0.5) / 5) * Math.PI * 2 - Math.PI; f.kugel([Math.sin(w5) * 27, my + 39.5, mz + Math.cos(w5) * 28], 2.6, 2.6, 2.6, () => rampe('#F6D37A'), 14) }
  }
}
export const hatKopfteil = (a: Aussehen) => KOPFTEIL[a.outfit.oberteil]
