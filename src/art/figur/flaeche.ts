import type { Pixelbild } from '../pixelbild.ts'

/** Vier Helligkeiten eines Tons als 0xRRGGBB: Licht, Grund, Schatten, tiefer Schatten. */
export type Rampe = readonly [number, number, number, number]

/** Punkt auf einer Oberfläche. X nach rechts, Y nach oben, Z nach vorn, jeweils von der Figur aus. */
export interface Stelle {
  X: number; Y: number; Z: number
  /** Winkel um die Hochachse, 0 ist vorn. Bei Armen und Beinen der Winkel quer zum Blick */
  phi: number
  /** Helligkeit, darf vom Stoff verändert werden */
  s: number
  /** Bei Armen und Beinen: Weg vom Anfang (0) zum Ende (1) und dieselbe Strecke in Punkten */
  t: number; l: number
}
/** Liefert den Farbton einer Stelle. `null` heißt: hier ist nichts. */
export type Stoff = (q: Stelle) => Rampe | null
export interface Ring { y: number; rx: number; rz: number; cx?: number; cz?: number }
export type P3 = readonly [number, number, number]

const LICHT = [-0.45, 0.6, 0.66] as const
/** Wie stark Vorderes tiefer im Bild steht, passend zum Blick schräg von oben */
const NEIGUNG = 0.16

const kurve = (a: number, b: number, c: number, d: number, t: number) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))

/** Zeichenfläche mit Tiefe. Alles Vordere verdeckt von selbst, was dahinter liegt. */
export class Flaeche {
  readonly farbe: Int32Array
  readonly tief: Float32Array
  readonly teil: Uint8Array
  readonly b: number
  readonly h: number
  readonly m: number
  readonly ox: number
  readonly oy: number
  private readonly c: number
  private readonly s: number
  private k = 1
  private ky = 0
  private kz = 0
  private readonly q: Stelle = { X: 0, Y: 0, Z: 0, phi: 0, s: 0, t: 0, l: 0 }

  /** `m` Bildpunkte je Maßeinheit, (ox, oy) ist der Punkt zwischen den Füßen, `winkel` die Drehung im Bogenmaß. */
  constructor(b: number, h: number, m: number, ox: number, oy: number, winkel: number) {
    this.b = b; this.h = h; this.m = m; this.ox = ox; this.oy = oy
    this.c = Math.cos(winkel)
    this.s = Math.sin(winkel)
    this.farbe = new Int32Array(b * h).fill(-1)
    this.tief = new Float32Array(b * h).fill(-1e9)
    this.teil = new Uint8Array(b * h)
  }

  /** Zeichnet alles Folgende um einen Punkt vergrößert. So bleibt der Kopf ein eigenes Maß. */
  vergroessert(k: number, y: number, z: number, male: () => void) {
    this.k = k; this.ky = y; this.kz = z
    male()
    this.k = 1
  }
  private gross = ([x, y, z]: P3): P3 => (this.k === 1 ? [x, y, z] : [x * this.k, this.ky + (y - this.ky) * this.k, this.kz + (z - this.kz) * this.k])

  /** Bildpunkt und Tiefe eines Körperpunkts. */
  ort([x, y, z]: P3): [number, number, number] {
    const vx = x * this.c + z * this.s
    const vz = -x * this.s + z * this.c
    return [this.ox + vx * this.m, this.oy - (y - vz * NEIGUNG) * this.m, vz]
  }

  private punkt(i: number, z: number, nx: number, ny: number, nz: number, stoff: Stoff, teil: number): boolean {
    if (z <= this.tief[i]!) return true
    const q = this.q
    const n = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
    q.s = (nx * LICHT[0] + ny * LICHT[1] + nz * LICHT[2]) / n
    const r = stoff(q)
    if (!r) return false
    this.tief[i] = z
    this.teil[i] = teil
    this.farbe[i] = q.s > 0.72 ? r[0] : q.s > 0.27 ? r[1] : q.s > -0.08 ? r[2] : r[3]
    return true
  }

  /** Körper aus übereinanderliegenden Ellipsen. `y0` ist die Höhe, von der aus der Stoff misst. Mit `innen` sieht man durch Löcher auf die hintere Wand. */
  rohr(roh: readonly Ring[], stoff: Stoff, teil: number, y0 = 0, innen = false) {
    const { m, c, s, q, k: kf, ky, kz } = this
    const ringe = kf === 1 ? roh : roh.map((r) => ({ y: ky + (r.y - ky) * kf, rx: r.rx * kf, rz: r.rz * kf, cx: (r.cx ?? 0) * kf, cz: kz + ((r.cz ?? 0) - kz) * kf }))
    const n = ringe.length
    const unten = ringe[0]!.y
    const oben = ringe[n - 1]!.y
    let k = 0
    for (let sy = Math.min(this.h - 1, Math.ceil(this.oy - unten * m)); sy >= 0; sy--) {
      const y = (this.oy - sy - 0.5) / m
      if (y < unten) continue
      if (y > oben) break
      while (k < n - 2 && y > ringe[k + 1]!.y) k++
      const r1 = ringe[k]!
      const r2 = ringe[k + 1]!
      const r0 = ringe[k - 1] ?? r1
      const r3 = ringe[k + 2] ?? r2
      const t = (y - r1.y) / (r2.y - r1.y || 1)
      const a = Math.max(0.2, kurve(r0.rx, r1.rx, r2.rx, r3.rx, t))
      const b = Math.max(0.2, kurve(r0.rz, r1.rz, r2.rz, r3.rz, t))
      const steil = -((r2.rx - r1.rx + r2.rz - r1.rz) / 2) / (r2.y - r1.y || 1)
      const cx = (r1.cx ?? 0) + ((r2.cx ?? 0) - (r1.cx ?? 0)) * t
      const cz = (r1.cz ?? 0) + ((r2.cz ?? 0) - (r1.cz ?? 0)) * t
      const mx = cx * c + cz * s
      const mz = -cx * s + cz * c
      const w = Math.sqrt(a * a * c * c + b * b * s * s)
      const A = (s * s) / (a * a) + (c * c) / (b * b)
      const B = 2 * s * c * (1 / (b * b) - 1 / (a * a))
      const C = (c * c) / (a * a) + (s * s) / (b * b)
      const von = Math.max(0, Math.floor(this.ox + (mx - w) * m))
      const bis = Math.min(this.b - 1, Math.ceil(this.ox + (mx + w) * m))
      for (let sx = von; sx <= bis; sx++) {
        const x = (sx + 0.5 - this.ox) / m - mx
        const d = B * B * x * x - 4 * A * (C * x * x - 1)
        if (d < 0) continue
        const z = (-B * x + Math.sqrt(d)) / (2 * A)
        const X = x * c - z * s
        const Z = x * s + z * c
        const lx = X / (a * a)
        const lz = Z / (b * b)
        const l = Math.sqrt(lx * lx + lz * lz) || 1
        q.X = X / kf; q.Y = (y - ky) / kf + ky - y0; q.Z = Z / kf
        q.phi = Math.atan2(X / a, Z / b)
        q.t = t; q.l = y
        if (this.punkt(sy * this.b + sx, mz + z, (lx * c + lz * s) / l, steil, (-lx * s + lz * c) / l, stoff, teil) || !innen) continue
        const h = (-B * x - Math.sqrt(d)) / (2 * A)
        const HX = x * c - h * s
        const HZ = x * s + h * c
        q.X = HX / kf; q.Z = HZ / kf
        q.phi = Math.atan2(HX / a, HZ / b)
        this.punkt(sy * this.b + sx, mz + h, 1, 0, 0.2, stoff, teil)
      }
    }
  }

  /** Ellipsoid um einen Mittelpunkt, etwa für Dutt, Locken und Füße. */
  kugel(ort: P3, rx: number, ry: number, rz: number, stoff: Stoff, teil: number, y0 = 0) {
    const { m, c, s, q, k: kf } = this
    const [x, y, z] = this.gross(ort)
    rx *= kf; ry *= kf; rz *= kf
    const [px, py, pz] = this.ort([x, y, z])
    const w = Math.sqrt(rx * rx * c * c + rz * rz * s * s)
    for (let sy = Math.max(0, Math.floor(py - ry * m)); sy <= Math.min(this.h - 1, Math.ceil(py + ry * m)); sy++) {
      const dy = (py - sy - 0.5) / m
      const f2 = 1 - (dy * dy) / (ry * ry)
      if (f2 <= 0) continue
      const f = Math.sqrt(f2)
      const a = rx * f
      const b = rz * f
      const A = (s * s) / (a * a) + (c * c) / (b * b)
      const B = 2 * s * c * (1 / (b * b) - 1 / (a * a))
      const C = (c * c) / (a * a) + (s * s) / (b * b)
      for (let sx = Math.max(0, Math.floor(px - w * f * m)); sx <= Math.min(this.b - 1, Math.ceil(px + w * f * m)); sx++) {
        const dx = (sx + 0.5 - px) / m
        const d = B * B * dx * dx - 4 * A * (C * dx * dx - 1)
        if (d < 0) continue
        const dz = (-B * dx + Math.sqrt(d)) / (2 * A)
        const X = dx * c - dz * s
        const Z = dx * s + dz * c
        q.X = ort[0] + X / kf; q.Y = ort[1] + dy / kf - y0; q.Z = ort[2] + Z / kf
        q.phi = Math.atan2(X, Z); q.t = dy / ry; q.l = 0
        const nx = X / (rx * rx)
        const nz = Z / (rz * rz)
        this.punkt(sy * this.b + sx, pz + dz, nx * c + nz * s, dy / (ry * ry), -nx * s + nz * c, stoff, teil)
      }
    }
  }

  /** Arm, Bein oder Strähne zwischen zwei Punkten, mit eigener Dicke an beiden Enden. */
  glied(a0: P3, a1: P3, r0: number, r1: number, stoff: Stoff, teil: number, bauch = 0) {
    const { m, q } = this
    const [p0, p1] = [this.gross(a0), this.gross(a1)]
    r0 *= this.k; r1 *= this.k; bauch *= this.k
    const [ax, ay, az] = this.ort(p0)
    const [bx, by, bz] = this.ort(p1)
    const [dx, dy] = [bx - ax, by - ay]
    const l2 = dx * dx + dy * dy
    const laenge = Math.hypot(a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2])
    const r = (Math.max(r0, r1) + Math.max(0, bauch)) * m + 1
    for (let sy = Math.max(0, Math.floor(Math.min(ay, by) - r)); sy <= Math.min(this.h - 1, Math.ceil(Math.max(ay, by) + r)); sy++) {
      for (let sx = Math.max(0, Math.floor(Math.min(ax, bx) - r)); sx <= Math.min(this.b - 1, Math.ceil(Math.max(ax, bx) + r)); sx++) {
        const x = sx + 0.5
        const y = sy + 0.5
        const t = l2 < 0.01 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2))
        const ex = (x - ax - dx * t) / m
        const ey = (y - ay - dy * t) / m
        const rad = r0 + (r1 - r0) * t + (bauch ? Math.sin(t * Math.PI) * bauch : 0)
        const d2 = ex * ex + ey * ey
        if (d2 >= rad * rad) continue
        const h = Math.sqrt(rad * rad - d2)
        q.t = t; q.l = t * laenge
        q.X = a0[0] + (a1[0] - a0[0]) * t; q.Y = a0[1] + (a1[1] - a0[1]) * t; q.Z = a0[2] + (a1[2] - a0[2]) * t
        q.phi = Math.asin(Math.max(-1, Math.min(1, (ex * -dy + ey * dx) / (Math.sqrt(l2) || 1) / rad)))
        this.punkt(sy * this.b + sx, az + (bz - az) * t + h, ex, -ey, h, stoff, teil)
      }
    }
  }

  /** Kantenlinien ziehen und alles auf ein Bild übertragen. */
  fertig(ziel: Pixelbild, linien = true) {
    const { b, h, farbe, tief, teil, m } = this
    const grenze = 2.4 + 0.6 / m
    const aus = Int32Array.from(farbe)
    if (linien) for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
      const i = y * b + x
      if (farbe[i]! < 0) continue
      for (const j of [x > 0 ? i - 1 : -1, x < b - 1 ? i + 1 : -1, y > 0 ? i - b : -1, y < h - 1 ? i + b : -1]) {
        if (j < 0 || farbe[j]! < 0 || teil[j] === teil[i]) continue
        if (tief[j]! - tief[i]! > grenze) { aus[i] = mische(farbe[i]!, UMRISS, m < 0.5 ? 0.4 : 0.62); break }
      }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) {
      const i = y * b + x
      if (farbe[i]! >= 0) { ziel.setzeWert(x, y, aus[i]!); continue }
      if ((x > 0 && farbe[i - 1]! >= 0) || (x < b - 1 && farbe[i + 1]! >= 0) || (y > 0 && farbe[i - b]! >= 0) || (y < h - 1 && farbe[i + b]! >= 0)) ziel.setzeWert(x, y, UMRISS)
    }
  }
}

export const UMRISS = 0x3e2723
export function mische(a: number, b: number, t: number): number {
  const k = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t) << s
  return k(16) | k(8) | k(0)
}
export const wert = (hex: string) => Number.parseInt(hex.slice(1), 16)
/** Aus einem Grundton werden vier Helligkeiten. Schatten kippen ins Warme. */
export const rampe = (hex: string | number, kraft = 1): Rampe => {
  const f = typeof hex === 'number' ? hex : wert(hex)
  return [mische(f, 0xfff4dc, 0.24 * kraft), f, mische(f, 0x4a2a3a, 0.24 * kraft), mische(f, 0x3a1f30, 0.44 * kraft)]
}
export const mischrampe = (a: Rampe, b: Rampe, t: number): Rampe => [mische(a[0], b[0], t), mische(a[1], b[1], t), mische(a[2], b[2], t), mische(a[3], b[3], t)]
