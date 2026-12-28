import type { Aussehen } from '../../core/figur.ts'
import { BAERTE, FRISUREN, type Bart, type Frisur, type Zopf } from '../../data/frisuren.ts'
import { korn } from '../zeichnen.ts'
import { mische, mischrampe, rampe, type Flaeche, type P3, type Rampe, type Ring, type Stelle, type Stoff } from './flaeche.ts'
import { hautRampe, type Kopf } from './kopf.ts'

const BANDFARBE = rampe('#C6483C')
const HAAR = 13
const W = 22

/** Höhe über dem Kinn, ab der vorn Haar beginnt. x läuft von -1 (links) bis 1 über die Stirn. */
function ponylinie(s: Frisur, x: number, klein: boolean): number {
  const a = Math.abs(x)
  const zack = klein ? 0 : (korn(Math.floor(x * 11 + 30), 3) - 0.5) * 2.4
  switch (s.pony) {
    case 'gerade': return 36 + zack * 0.35
    case 'lang': return 32.5 + zack
    case 'mikro': return 41.5 + zack * 0.4
    case 'rund': return 38.5 - 6 * a * a
    case 'flasche': return a < 0.28 ? 38 + zack * 0.5 : 37 - (a - 0.28) * 20
    case 'vorhang': return 47.5 - 27 * a ** 0.85
    case 'vorhangkurz': return 48 - 17 * a ** 0.8
    case 'seite': return 45.5 - 10 * Math.max(0, Math.min(1, (x + 0.7) / 1.5)) ** 1.2 + zack * 0.4
    case 'seitelang': return 46.5 - 22 * Math.max(0, Math.min(1, (x + 0.55) / 1.45)) ** 1.25
    case 'komma': return x < -0.35 ? 45 : 46 - 15 * Math.sin(Math.max(0, Math.min(1, (x + 0.35) / 1.15)) * Math.PI * 0.8)
    case 'zottel': return 36.5 + zack * 2.4 - a * 3
    case 'locken': return 37 + Math.sin(x * 14) * 1.6
    default:
  }
  switch (s.ansatz) {
    case 'gerade': return 44.5
    case 'spitz': return 46 - Math.max(0, 1 - a * 4) * 4
    case 'geheim': return 45 + 8 * Math.exp(-(((a - 0.62) / 0.24) ** 2))
    case 'halb': return 99
    default: return 46 - a * a * 2.5
  }
}

const FADE = { low: 17, mid: 25, high: 35, haut: 34, taper: 13, burst: 26, drop: 24, unter: 27, eine: 40 } as const

export function maleHaar(f: Flaeche, a: Aussehen, k: Kopf, klein: boolean, haar: Rampe, bedeckt: boolean) {
  const s = FRISUREN[a.frisur] ?? FRISUREN.fk1!
  maleBart(f, a, k, klein, haar)
  if (s.ansatz === 'glatze') return
  const haut = hautRampe(a)
  const y0 = k.y
  const cz = k.cz
  const o = bedeckt ? Math.min(s.o, 1.5) : s.o
  const hell = rampe(mische(haar[1], 0xf6dfa0, 0.62))
  const wellig = s.struktur === 'wellig'
  const finger = s.struktur === 'finger'
  const locke = s.struktur === 'lockig' || s.struktur === 'kringel'

  const straehne = (q: Stelle): Rampe => {
    if (s.spitzen && (s.lang !== undefined ? q.Y < 9 - korn(Math.floor(q.phi * 9 + 40), 2) * 12 : s.zacken ? q.Y > 47 + o * 0.6 : Math.abs(q.phi) < 1.2 && q.Y < 44)) return hell
    if (klein) return haar
    const n = q.phi * (s.struktur === 'glanz' ? 9 : 13) + (wellig ? Math.sin(q.Y * 0.24) * 1.3 : s.struktur === 'krepp' ? Math.sin(q.Y * 0.9) * 0.9 : 0)
    switch (s.struktur) {
      case 'kraus': q.s += (korn(Math.floor(q.phi * 14), Math.floor(q.Y / 1.7)) - 0.5) * 0.95; break
      case 'finger': q.s += Math.sin(q.Y * 0.62 + Math.sin(q.phi * 4) * 1.6) * 0.5; break
      case 'reihen': { const r = (((q.X / 3.6) % 1) + 1) % 1; if (r < 0.24) return haut; q.s += Math.sin(q.Y * 1.5 + q.Z * 1.2) * 0.34; break }
      case 'wirbel': q.s += Math.sin(Math.hypot(q.X, (q.Y - 52) * 1.1, q.Z + 8) * 1.7) * 0.55; break
      case 'strubbel': q.s += (korn(Math.floor(n * 1.3 + q.Y * 0.16), Math.floor(q.Y / 9)) - 0.5) * 0.75; break
      default: q.s += (korn(Math.floor(n), wellig ? Math.floor(q.Y / 14) : 0) - 0.5) * (s.struktur === 'glanz' ? 0.2 : 0.42)
    }
    if (s.zurueck && s.struktur !== 'reihen' && Math.sin(q.X * 1.5) > 0.86 && q.Y > 30) q.s -= 0.3
    if (s.struktur === 'glanz' && Math.abs(q.Y - 47 - o * 0.5 - Math.cos(q.phi * 3)) < 2.2) q.s += 0.45
    return haar
  }

  // Wo ist Gesicht, wo Haar?
  const seitenwinkel = s.seiten === 'kinn' ? 0.98 : s.seiten === 'ohr' ? 1.08 : 1.12
  const offen = (q: Stelle): boolean => {
    const w = Math.abs(q.phi)
    if (s.ansatz === 'halb' && q.Y > 37 - (w > 2 ? 0 : (2 - w) * 5)) return true
    if (s.ansatz === 'kranz' && q.Y > 48) return true
    if (w < seitenwinkel) return q.Y < ponylinie(s, q.X / W, klein)
    if (s.seiten === 'kinn') return false
    if (s.seiten === 'ohr') return q.Y < (w < 1.3 ? 20 : w < 2 ? 15 : s.nacken)
    return q.Y < (w < 1.3 ? 21 : w < 1.95 ? 28.5 : s.nacken + (2.3 - Math.min(2.3, w)) * 12)
  }
  const fadeBei = (q: Stelle): number => {
    if (!s.rasur) return 1
    if (s.kamm && s.rasur === 'haut') return 0.14
    const w = Math.abs(q.phi)
    if (w < 0.72 && q.Y > 33) return 1
    let h: number = FADE[s.rasur]
    if (s.rasur === 'burst') h = 38 - Math.hypot((w - 1.6) * 13, 0) - (w > 2.3 ? 20 : 0)
    if (s.rasur === 'drop') h = 33 - Math.max(0, w - 1.4) * 12
    if (s.rasur === 'eine') { if (q.phi < 0) return 1; h = w > 2.3 ? 0 : 42 }
    if (s.rasur === 'taper' && w > 1.3 && w < 2.1) h = 8
    const breite = s.rasur === 'unter' || s.rasur === 'eine' ? 1.2 : 13
    const t = (q.Y - (h - breite)) / breite
    return Math.max(s.rasur === 'haut' ? 0.02 : s.rasur === 'unter' || s.rasur === 'eine' ? 0.42 : 0.16, Math.min(1, t))
  }
  const linie = (q: Stelle) => s.linien && q.phi > 0.8 && q.phi < 2.4 && (Math.abs(q.Y - 31 - (q.phi - 1.5) * 3) < 0.9 || (!s.scheitel && Math.abs(q.Y - 27 - (q.phi - 1.5) * 3) < 0.9))
  const sx = s.scheitel === 'mitte' ? 0 : s.scheitel === 'links' ? -9 : 9
  const kopfstoff: Stoff = (q) => {
    if (offen(q)) return null
    if (linie(q)) return haut
    const t = fadeBei(q)
    if (s.scheitel && !klein && q.Y > 43 && q.Z > -14 && Math.abs(q.X - sx) < (s.linien ? 1.3 : 0.75)) return s.linien ? haut : [haar[3], haar[3], haar[3], haar[3]]
    if (t < 1) { const r = mischrampe(haut, haar, t * 0.85); return r }
    return straehne(q)
  }

  // Kopfhaube: folgt dem Kopf, mit eigener Fülle je Seite
  const eng = s.rasur && s.rasur !== 'eine' ? 0.6 : 1
  const haube: Ring[] = k.ringe.filter((r) => r.y - y0 > 3).map((r) => {
    const h = r.y - y0
    const hoch = Math.max(0, (h - 30) / 26)
    const seite = h < 30 && s.rasur ? 0.5 : s.s * (eng + (1 - eng) * Math.min(1, hoch * 1.6))
    const form = s.flach ? hoch ** 0.9 : hoch ** 1.25
    return { y: r.y + o * form, rx: r.rx + seite + (s.flach ? Math.max(0, h - 42) * 0.6 : 0), rz: r.rz + (s.h * (h < 30 && s.rasur ? 0.4 : 1) + 1.2) / 2 + 0.6 + (s.flach ? Math.max(0, h - 42) * 0.6 : 0), cz: (r.cz ?? 0) - s.h / 2 + 0.6 }
  })
  if (o > 5 && !s.flach) for (const r of haube) { const t = Math.max(0, Math.min(1, (r.y - y0 - 34) / (22 + o))); const v = Math.sin(t * Math.PI) ** 0.8; r.rx += o * 0.42 * v; r.rz += o * 0.34 * v; r.cz = (r.cz ?? 0) - o * 0.2 * v }
  if (s.struktur === 'kraus' && s.s > 8) {
    // Ein Afro ist eine Kugel, kein Helm
    const r = W + s.s
    haube.length = 0
    for (let i = 0; i <= 14; i++) { const t = -0.92 + (i / 14) * 1.92; const g = Math.sqrt(Math.max(0.002, 1 - t * t)); haube.push({ y: y0 + 34 + t * (t < 0 ? 30 : 22 + o), rx: r * g, rz: r * 0.98 * g, cz: cz - 7 }) }
  }
  f.rohr(haube, kopfstoff, HAAR, y0, true)

  // Offenes Haar hinter und neben dem Gesicht
  let mantel: Ring[] = []
  if (s.lang !== undefined) {
    const l = s.lang
    const br = s.breit ?? 1
    const lauf: [number, number, number, number][] = [[36, W + s.s * 0.9, 22 + s.h * 0.5, -1.5 - s.h * 0.4], [22, W + s.s, 22 + s.h * 0.5, -1.5 - s.h * 0.4], [8, W + s.s * 1.05, 20 + s.h * 0.4, -3 - s.h * 0.3]]
    const bw = (W + s.s) * br
    const hoehen = [-2, -12, -24, -40, -58, -80].filter((y) => y > -l - 6)
    for (const y of [...hoehen, -l - 7]) { if (y >= 6) continue; const t = Math.min(1, (6 - y) / (l + 13)); const zurueck = Math.min(1, Math.max(0, (4 - y) / 15)); lauf.push([y, W + s.s + (bw - W - s.s) * t, 19 + s.h * 0.4 - zurueck * 9.5, -3.5 - s.h * 0.3 - zurueck * 12]) }
    const ringe = lauf.map(([y, rx, rz, z]) => ({ y: y0 + y, rx: rx + (wellig || finger ? Math.sin(y * 0.27) * 1.8 : s.struktur === 'krepp' ? Math.sin(y * 1.3) * 0.8 : 0), rz, cz: cz + z })).sort((p, q) => p.y - q.y)
    mantel = ringe
    f.rohr(ringe, (q) => {
      const w = Math.abs(q.phi)
      const zack = s.fransen && !klein ? (korn(Math.floor(q.phi * 9 + 40), 7) - 0.35) * s.fransen : 0
      if (q.Y < -l - (s.keil ? s.keil * Math.max(0, Math.cos(q.phi)) - s.keil * 0.35 : 0) + zack) return null
      if (s.seiten !== 'kinn' && w < (q.Y > 12 ? 1.95 : 1.5)) return null
      if (w < seitenwinkel - 0.06) return null
      if (s.rasur === 'eine' && q.phi > 0 && q.phi < 2.2 && q.Y > 4) return null
      if (s.seiten === 'kinn' && w < 1.25 && q.Y > 30) return null
      if (s.rasur === 'unter' && q.Y > 14 && w < 2.2) return null
      if (q.Y < -l + 3 + zack && !klein) q.s -= 0.25
      return straehne(q)
    }, HAAR, y0, true)
  }
  if (s.vorn !== undefined) for (const e of [-1, 1]) {
    if (s.rasur === 'eine' && e > 0) continue
    const stoff: Stoff = (q) => { if (!klein) { q.s += (korn(Math.floor(q.phi * 3 + 5), wellig ? Math.floor(q.l / 9) : 1) - 0.5) * 0.45; if (finger) q.s += Math.sin(q.l * 0.6) * 0.45 } return haar }
    const oben: P3 = [e * (W + s.s * 0.4), y0 + 26, cz + 9]
    const mitte: P3 = [e * (W + s.s * 0.5 - 1), y0 - 4, cz + 9]
    const vorne = s.vorn
    f.glied(oben, vorne > 0 ? mitte : [mitte[0], y0 - vorne, cz + 9], 3.4 + s.s * 0.3, 4 + s.s * 0.25, stoff, HAAR)
    if (vorne > 0) f.glied(mitte, [e * (W * 0.8 * (s.breit ?? 1)), y0 - vorne, cz + 13], 4 + s.s * 0.25, wellig ? 4.5 : 3, stoff, HAAR, wellig || locke ? 1 : 0)
  }

  // Locken, Zacken, Strähnen auf der Haube
  if (locke) {
    const gross = (s.struktur === 'lockig' ? 5.2 : 3.6) * (klein ? 1.5 : 1)
    const reihen = Math.ceil((60 + o + (s.lang ?? -8)) / (gross * (klein ? 1.7 : 1.35)))
    for (let r = 0; r < reihen; r++) {
      const h = 56 + o - r * gross * (klein ? 1.7 : 1.35)
      if (h < -(s.lang ?? -s.nacken)) break
      const ring = [...(h < 24 && mantel.length > 0 ? mantel : haube)].reverse().find((e) => e.y - y0 <= h) ?? haube[0]!
      const auf = { rx: Math.max(3, ring.rx - 1.5), rz: Math.max(3, ring.rz - 1.5), z: ring.cz ?? cz }
      const n = Math.max(4, Math.round((auf.rx * 6.2) / (gross * 1.7)))
      for (let i = 0; i < n; i++) {
        const w = ((i + (r % 2) * 0.5) / n) * Math.PI * 2 - Math.PI
        const q: Stelle = { X: Math.sin(w) * auf.rx, Y: h, Z: Math.cos(w) * auf.rz, phi: w, s: 0, t: 0, l: 0 }
        if (h < 8 && mantel.length > 0 ? Math.abs(w) < 1.05 : offen(q) || fadeBei(q) < 0.9) continue
        const g = gross * (0.85 + korn(i, r) * 0.4)
        f.kugel([q.X, y0 + h, auf.z + q.Z], g, g * 0.9, g, (p) => { if (s.spitzen && p.t > 0.2) return hell; if (!klein) p.s += s.struktur === 'kringel' ? Math.sin(p.t * 5 + p.phi * 2) * 0.45 : 0.05 - Math.max(0, -p.t) * 0.35; return haar }, HAAR)
      }
    }
  }
  if (s.zacken) {
    const [l, n] = s.zacken
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      const w = i * 2.39996
      const h = Math.sqrt(t)
      const x = Math.sin(w) * h * 17
      const z = Math.cos(w) * h * 18 - 2
      const y = 55 + o * 0.7 - h * h * 11
      const g = l * (0.8 + korn(i, 5) * 0.4)
      f.glied([x, y0 + y - 3, cz + z], [x * (1 + (s.flach ? 0 : g / 34)), y0 + y + g * (s.flach ? 1 : 1 - h * 0.45), cz + z * (1 + (s.flach ? 0 : g / 40))], l > 15 ? 5 : 3.2, 0.5, (q) => (s.spitzen && q.t > 0.35 ? hell : haar), HAAR)
    }
  }
  if (s.struktur === 'strubbel' && !klein) for (let i = 0; i < 26; i++) {
    const w = i * 2.39996
    const h = Math.sqrt((i + 0.5) / 26)
    const p: P3 = [Math.sin(w) * h * (W + s.s) * 0.92, y0 + 54 + o * 0.8 - h * h * 17, cz + Math.cos(w) * h * 20 - 2]
    f.glied(p, [p[0] * 1.13 + (korn(i, 2) - 0.5) * 7, p[1] + 3 - h * 5, p[2] * 1.05 + (korn(i, 3) - 0.5) * 5], 3, 0.6, () => haar, HAAR)
  }
  if (s.kamm) { const [h, b] = s.kamm; for (let i = 0; i <= 16; i++) { const t = i / 16; const w = -0.95 + t * 2.75; const z = Math.sin(-w) * 21; const y = 34 + Math.cos(w) * 21; f.glied([0, y0 + y - 4, cz + z - 1], [0, y0 + y + Math.cos(w * 0.8) * h, cz + z * 1.25 - 1], b, b * 0.4, (q) => { if (!klein) q.s += (i % 2 ? 0.16 : -0.12); return s.spitzen && q.t > 0.5 ? hell : haar }, HAAR) } }
  if (s.tolle && !bedeckt) { const [h, b] = s.tolle; const st: Stoff = (q) => { if (!klein) q.s += (korn(Math.floor(q.X / 2.6 + 20), 2) - 0.5) * 0.4 + (q.t > 0.3 && q.t < 0.55 ? 0.2 : 0); return haar }; f.kugel([0, y0 + 47 + h * 0.5, cz + 14], b, 5 + h * 0.5, 8 + h * 0.2, st, HAAR); f.kugel([s.scheitel ? 3 : 0, y0 + 50 + h * 0.55, cz + 4], b * 1.02, 5 + h * 0.42, 13, st, HAAR) }

  if (s.straehnen) {
    const { art, n, laenge, dicke, kurz } = s.straehnen
    const st: Stoff = (q) => { if (!klein) q.s += art === 'zoepfchen' ? (Math.floor(q.l / 2.6 + Math.abs(q.phi) * 0.9) % 2 ? 0.2 : -0.35) : art === 'twists' ? Math.sin(q.l * 1.1 + q.phi * 2) * 0.45 : (korn(Math.floor(q.l / 3), Math.floor(q.phi * 2)) - 0.5) * 0.5; return haar }
    for (let i = 0; i < n; i++) {
      const w = -Math.PI + ((i + 0.5) / n) * Math.PI * 2
      const aw = Math.abs(w)
      if (kurz && s.rasur) {
        const h = Math.sqrt((i + 0.5) / n)
        const g = i * 2.39996
        const p: P3 = [Math.sin(g) * h * 18, y0 + 55 + o * 0.5 - h * h * 10, cz + Math.cos(g) * h * 18]
        f.glied(p, [p[0] * 1.3, p[1] + 4 - h * (14 + laenge * -0.05), p[2] * 1.2 + 2], dicke, dicke * 0.8, st, HAAR)
        continue
      }
      if (aw < 0.95) { if (!kurz) continue; f.glied([Math.sin(w) * 15, y0 + 53, cz + 14], [Math.sin(w) * 21, y0 + 43 + korn(i, 1) * 4, cz + 23], dicke, dicke * 0.8, st, HAAR); continue }
      const rx = W + s.s
      const p: P3 = [Math.sin(w) * rx * 0.94, y0 + 40, cz + Math.cos(w) * 22 - 2]
      const vor = aw < 1.5
      const mitte: P3 = [Math.sin(w) * (rx + 1.5), y0 + Math.max(10, -laenge), cz + Math.cos(w) * 23 - 2]
      f.glied(p, mitte, dicke, dicke, st, HAAR)
      if (-laenge < 10) f.glied(mitte, [Math.sin(w) * (rx + (kurz ? 2 : 0)), y0 - laenge + korn(i, 4) * 5, cz + (vor ? 14 : Math.cos(w) * 12 - 12)], dicke, dicke * 0.75, st, HAAR)
    }
  }
  if (!bedeckt || s.zopf?.every((z) => z[2] < 40)) for (const z of s.zopf ?? []) maleZopf(f, z, k, haar, klein, HAAR)
  if (s.band && !(bedeckt && s.band === 'tuch')) maleBand(f, s, k, haube, haar, klein)
}

function maleZopf(f: Flaeche, [art, x, y, z, laenge, dicke]: Zopf, k: Kopf, haar: Rampe, klein: boolean, teil: number) {
  const ort: P3 = [x, k.y + y, k.cz + z]
  const e = Math.sign(x)
  const wirbel: Stoff = (q) => { if (!klein) q.s += Math.sin(q.phi * 3 + q.t * 5) * 0.32; return haar }
  if (art === 'd') { f.kugel(ort, dicke, dicke * 0.86, dicke * 0.9, wirbel, teil); if (!klein) f.kugel([ort[0] * 0.86, ort[1] - (y > 50 ? dicke * 0.75 : 0), ort[2] + (y > 50 ? 0 : dicke * 0.6)], dicke * 0.7, 2.2, dicke * 0.6, () => [haar[2], haar[3], haar[3], haar[3]], teil); return }
  if (art === 'm') { for (let i = 0; i < 9; i++) { const w = i * 2.4; const r = i === 0 ? 0 : dicke * 0.55; f.kugel([ort[0] + Math.sin(w) * r, ort[1] + Math.cos(w * 1.7) * r * 0.8, ort[2] + Math.cos(w) * r], dicke * 0.58, dicke * 0.5, dicke * 0.55, wirbel, teil) } if (!klein) for (let i = 0; i < 6; i++) f.glied(ort, [ort[0] + Math.sin(i * 1.7) * dicke * 1.4, ort[1] + Math.cos(i * 1.1) * dicke * 1.25, ort[2]], 1.4, 0.5, () => haar, teil); return }
  if (art === 'w') { for (let i = 0; i < 40; i++) { const w = i * 2.39996; const h = 1 - (2 * (i + 0.5)) / 40; const r = Math.sqrt(1 - h * h) * dicke; f.kugel([ort[0] + Math.sin(w) * r, ort[1] + 4 + h * dicke * 0.8, ort[2] + Math.cos(w) * r * 0.85], dicke * 0.3, dicke * 0.3, dicke * 0.3, (q) => { if (!klein) q.s += (korn(Math.floor(q.X / 1.8), Math.floor(q.Y / 1.8)) - 0.5) * 0.6; return haar }, teil) } f.kugel([ort[0], ort[1] + 4, ort[2]], dicke, dicke * 0.85, dicke * 0.85, () => haar, teil); return }
  if (art === 's') { f.kugel(ort, 5.5, dicke, dicke, (q) => { if (!klein) q.s += Math.sin(Math.hypot(q.Y - ort[1], q.Z - ort[2]) * 1.35 + Math.atan2(q.Y - ort[1], q.Z - ort[2])) * 0.5; return haar }, teil); return }
  if (art === 'r') { f.kugel(ort, dicke * 0.95, dicke * 0.72, dicke * 1.15, (q) => { const d = Math.hypot(q.X - ort[0], (q.Y - ort[1]) * 1.2); if (!klein) q.s += Math.sin(d * 1.4) * 0.5; return d < 1.8 && q.Z > ort[2] + 4 ? [haar[3], haar[3], haar[3], haar[3]] : haar }, teil); return }
  if (art === 'n') { f.rohr([{ y: ort[1] - laenge / 2, rx: dicke * 0.5, rz: dicke * 0.5, cx: 0, cz: ort[2] + 3 }, { y: ort[1] - laenge / 5, rx: dicke, rz: dicke * 0.8, cx: 0, cz: ort[2] }, { y: ort[1] + laenge / 3, rx: dicke, rz: dicke * 0.85, cx: 0, cz: ort[2] + 1 }, { y: ort[1] + laenge / 1.6, rx: dicke * 0.6, rz: dicke * 0.6, cx: 0, cz: ort[2] + 7 }], (q) => { if (!klein && Math.abs(q.X - 1.5) < 0.8) q.s -= 0.7; return haar }, teil); return }
  if (art === 'k') {
    const n = klein ? 16 : 30
    for (let i = 0; i < n; i++) { const w = (i / n) * Math.PI * 2; const v = Math.cos(w); if (y < 42 && v > 0.6) continue; f.kugel([Math.sin(w) * 23.5, k.y + y + v * 3 + (i % 2 ? 1.4 : -1.4), k.cz + v * 24 - 2], dicke * 0.75, dicke * 0.62, dicke * 0.75, (q) => { if (!klein) q.s += q.t * 0.45; return haar }, teil) }
    return
  }
  // Hängende Zöpfe laufen erst weg vom Kopf, dann nach unten
  const hinten = Math.abs(x) < 16
  const weg = art === 'p' || art === 'b' ? (y > 30 ? 13 : 5) : 2.5
  const p0 = ort
  const p1: P3 = [x + e * weg * (hinten ? 0.2 : 1.1), ort[1] + (y > 40 && (art === 'p' || art === 'b') ? 9 : y > 40 ? -3 : -4), ort[2] - (hinten ? weg : 0)]
  const p2: P3 = hinten ? [x * 0.9, ort[1] - laenge, k.cz - 24 - weg * 0.2] : [x + e * weg * 0.4, ort[1] - laenge, k.cz + (z > 0 ? 14 : 4)]
  const bei = (t: number): P3 => { const u = 1 - t; const b = (i: 0 | 1 | 2) => u * u * p0[i] + 2 * u * t * p1[i] + t * t * p2[i]; return [b(0), b(1), b(2)] }
  const band = (t: number, r: number) => f.kugel(bei(t), r, r * 0.55, r, () => BANDFARBE, teil + 2)
  if (art === 'p') {
    const n = 8
    for (let i = 0; i < n; i++) { const t0 = i / n; const t1 = (i + 1) / n; const r = (t: number) => dicke * (0.55 + 0.6 * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI * 0.8)) * (t > 0.85 ? 0.7 : 1); f.glied(bei(t0), bei(t1), r(t0), i === n - 1 ? 1 : r(t1), (q) => { if (!klein) q.s += (korn(Math.floor(q.phi * 3 + 6), 2) - 0.5) * 0.5; return haar }, teil) }
    band(0.03, dicke * 0.62)
    return
  }
  if (art === 'b') { const n = Math.round(laenge / (dicke * 1.75)); for (let i = 0; i < n; i++) f.kugel(bei((i + 0.5) / n), dicke, dicke * 1.02, dicke, (q) => { if (!klein) q.s += (korn(Math.floor(q.phi * 4 + 9), 2) - 0.5) * 0.4; return haar }, teil); for (let i = 0; i < n; i++) band(i / n, dicke * 0.5); return }
  const schritt = art === 'f' ? 2.4 : dicke * 0.62
  const n = Math.max(3, Math.round(laenge / (klein ? schritt * 1.6 : schritt)))
  for (let i = 0; i < n; i++) {
    const t = i / n
    const r = dicke * (1 - t * 0.35)
    const [bx, by, bz] = bei(t)
    const s = i % 2 ? 1 : -1
    f.kugel([bx + s * r * (art === 'f' ? 0.42 : 0.36), by, bz + (hinten ? -0.5 : 0.5)], r * 0.68, art === 'f' ? 2.1 : r * 0.62, r * 0.72, (q) => { if (!klein) q.s += q.t * 0.5 - 0.1; return haar }, teil)
  }
  band(0.97, dicke * 0.5)
  const ende = bei(1)
  f.glied(ende, [ende[0], ende[1] - 7, ende[2]], dicke * 0.55, 0.8, () => haar, teil)
}

function maleBand(f: Flaeche, s: Frisur, k: Kopf, haube: Ring[], haar: Rampe, klein: boolean) {
  const guertel = (h0: number, h1: number, farbe: (q: Stelle) => Rampe, vor = 1.4, kipp = 0) => {
    const bei = (h: number) => { const i = haube.findIndex((r) => r.y - k.y >= h); const [a, b] = [haube[Math.max(0, i - 1)]!, haube[Math.max(0, i)]!]; const t = (h + k.y - a.y) / (b.y - a.y || 1); return { rx: a.rx + (b.rx - a.rx) * t + vor, rz: a.rz + (b.rz - a.rz) * t + vor, cz: (a.cz ?? 0) + ((b.cz ?? 0) - (a.cz ?? 0)) * t } }
    f.rohr([{ y: k.y + h0, ...bei(h0) }, { y: k.y + h1, ...bei(h1) }], (q) => { if (kipp && Math.abs(q.Y - (h0 + h1) / 2 - Math.cos(q.phi) * kipp) > (h1 - h0) / 4) return null; return farbe(q) }, 15, k.y)
  }
  switch (s.band) {
    case 'haarband': guertel(41, 47, () => BANDFARBE); return
    case 'hippie': guertel(38, 42.5, (q) => (!klein && Math.sin(q.phi * 16) * 1.4 + 40.2 > q.Y ? rampe('#F6D37A') : rampe('#4B9080'))); return
    case 'stirnband': guertel(37, 41, () => BANDFARBE); return
    case 'tuch': {
      const tuch = rampe('#C6483C')
      f.rohr(haube.filter((r) => r.y - k.y > 6).map((r) => ({ ...r, rx: r.rx + 1.4, rz: r.rz + 1.4 })), (q) => { const w = Math.abs(q.phi); if (q.Y < (w < 1.1 ? 43 : 43 - (w - 1.1) * 26)) return null; return !klein && (Math.floor(q.phi * 7 + 30) + Math.floor(q.Y / 5)) % 3 === 0 && Math.floor(q.Y) % 5 < 2 ? rampe('#F4EFE2') : tuch }, 15, k.y)
      f.kugel([0, k.y + 6, k.cz - 25], 4, 4, 4, () => tuch, 15)
      for (const e of [-1, 1]) f.glied([0, k.y + 5, k.cz - 26], [e * 7, k.y - 9, k.cz - 28], 3, 1.5, () => tuch, 15)
      return
    }
    case 'schleife': for (const e of [-1, 1]) f.kugel([e * 8, k.y + 47, k.cz - 23], 8, 6, 3.4, (q) => { if (!klein && Math.abs(q.X) < 5) q.s -= 0.4; return BANDFARBE }, 15); f.kugel([0, k.y + 47, k.cz - 25], 3, 3, 3, () => BANDFARBE, 15); for (const e of [-1, 1]) f.glied([0, k.y + 45, k.cz - 25], [e * 6, k.y + 29, k.cz - 27], 2.6, 2.2, () => BANDFARBE, 15); return
    case 'klammer': { const horn = rampe('#8A4A2A'); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) f.glied([e * 2, k.y + 28 + i * 5, k.cz - 33], [e * 9, k.y + 26 + i * 5, k.cz - 27], 1.5, 1, () => horn, 15); f.glied([0, k.y + 27, k.cz - 33], [0, k.y + 49, k.cz - 31], 2, 2, () => horn, 15); return }
    default: void haar
  }
}

function maleBart(f: Flaeche, a: Aussehen, k: Kopf, klein: boolean, haar: Rampe) {
  const b: Bart | undefined = BAERTE[a.bart]
  if (!b) return
  const haut = hautRampe(a)
  const farbe = b.dicht < 1 ? mischrampe(haut, haar, b.dicht) : haar
  const da = (q: Stelle): boolean => {
    const x = Math.abs(q.X)
    const w = Math.abs(q.phi)
    const y = q.Y
    if (b.kotelette) return w > 0.92 && w < 1.42 && y > 9 && y < 30 && (y > 13 || w > 1)
    if (b.backen && w > 0.5 && w < 1.42 && y < b.backen + (w > 0.98 ? 12 : (w - 0.5) * 6) && y > -2) return true
    const mundfrei = x < 6.6 && y > 6.5 && y < 13
    const lippe = y >= 12 && y < 16.5
    switch (b.schnurr) {
      case 'normal': if (lippe && x < 8.5 - (y - 12) * 0.7 && y > 12 + (x < 1 ? 0.8 : 0)) return true; break
      case 'chevron': if (y > 11 && y < 17 && x < 10 - (y - 11) * 0.8) return true; break
      case 'stift': if (y > 12.4 && y < 14 && x < 7.4 && x > 0.8) return true; break
      case 'walross': if (y > 8.4 && y < 17 && x < 11 - (y - 8) * 0.35) return true; break
      case 'zwirbel': if (lippe && x < 9 && y < 16.4 - x * 0.25) return true; break
      case 'lang': if (y > 11.5 && y < 16.8 && x < 11 - (y - 12)) return true; break
      case 'hufeisen': if ((lippe && x < 9.4) || (x > 6.4 && x < 9.8 && y < 14 && y > -2)) return true; break
      default:
    }
    switch (b.kinn) {
      case 'voll': return w < 0.6 && y < 13 && !mundfrei
      case 'spitz': return x < 5.2 && y < 6
      case 'rund': return x < 8.5 && y < 5.4
      case 'fleck': return x < 2 && y > 2.6 && y < 6.4
      case 'anker': return (x < 2 && y < 6.4) || (y < 3.4 && x < 11)
      case 'balbo': return (y < 4.6 && x < 12) || (x < 2.2 && y < 6.6)
      case 'ring': return (y < 5.4 && x < 9) || (x > 6.4 && x < 9 && y < 13)
      default: return false
    }
  }
  const stoff: Stoff = (q) => { if (!da(q)) return null; if (!klein) q.s += (korn(Math.floor(q.phi * 16 + 40), Math.floor(q.Y / (b.dicht < 1 ? 1.6 : 6))) - 0.5) * (b.dicht < 1 ? 0.7 : 0.5); return farbe }
  f.rohr(k.ringe.filter((r) => r.y - k.y < 36).map((r) => ({ ...r, rx: r.rx + b.dick * 0.7, rz: r.rz + b.dick })), stoff, 12, k.y)
  const vorn = k.cz + 19
  const l = b.lang ?? 0
  if (l > 0) {
    const breite = b.kinn === 'voll' ? 13 : b.kinn === 'balbo' ? 9 : b.kinn === 'rund' ? 7 : 4.5
    f.rohr([{ y: k.y - l, rx: breite * (b.zopf ? 0.45 : 0.22), rz: 2, cz: vorn - 2 }, { y: k.y - l * 0.55, rx: breite * 0.8, rz: 5, cz: vorn - 3 }, { y: k.y + 1, rx: breite, rz: 8, cz: vorn - 5 }, { y: k.y + 6, rx: breite * 0.96, rz: 6, cz: vorn - 6 }], (q) => { if (q.Y > 5) return null; if (!klein) q.s += (korn(Math.floor(q.phi * 7 + 20), 1) - 0.5) * 0.5; return haar }, 12, k.y)
  }
  if (b.zopf) for (const x of [-4, 4]) { for (let i = 0; i < 6; i++) f.kugel([x + (i % 2 ? 1 : -1), k.y - l - i * 3.4, vorn - 1], 2.8, 2.4, 2.6, (q) => { q.s += q.t * 0.4; return haar }, 12); f.kugel([x, k.y - l - 20, vorn - 1], 2.4, 2, 2.4, () => rampe('#E9B044'), 12) }
  if (b.schnurr === 'zwirbel') for (const e of [-1, 1]) { f.glied([e * 7, k.y + 13.4, vorn + 1], [e * 12.5, k.y + 13, vorn - 3], 1.6, 1.1, () => haar, 12); f.glied([e * 12.5, k.y + 13, vorn - 3], [e * 14, k.y + 17, vorn - 4], 1.1, 0.6, () => haar, 12) }
  if (b.schnurr === 'lang') for (const e of [-1, 1]) f.glied([e * 6, k.y + 13, vorn + 1.5], [e * 11, k.y + 1, vorn - 1], 2.2, 1, () => haar, 12)
}
