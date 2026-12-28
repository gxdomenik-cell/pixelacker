import { ANGELN as A, HACKEN as H, WASCHEN as G } from '../data/spiele.ts'

/** Zufallszahl von 0 bis unter 1 */
export type Zufall = () => number
const zwischen = (z: Zufall, [von, bis]: readonly [number, number]) => von + z() * (bis - von)

/** Angeln: warten, bis der Schwimmer untertaucht, dann tippen. */
export class Angelrunde {
  phase: 'auswerfen' | 'warten' | 'biss' | 'gefangen' | 'entwischt' | 'zuFrueh' = 'auswerfen'
  /** Zeit in der jetzigen Phase */
  t = 0
  wurf = 1
  gefangen = 0
  fertig = false
  /** Bis zum Biss, und wann es vorher nur zupft */
  private bis = 0
  zupfer: number[] = []
  private readonly zufall: Zufall

  constructor(zufall: Zufall) { this.zufall = zufall }

  get zupft() { return this.phase === 'warten' && this.zupfer.some((z) => this.t > z && this.t < z + 0.22) }
  get leistung() { return this.gefangen / A.wuerfe }

  tippe(): 'gefangen' | 'zuFrueh' | null {
    if (this.fertig) return null
    if (this.phase === 'biss') { this.gefangen++; this.wechsle('gefangen'); return 'gefangen' }
    if (this.phase === 'warten') { this.wechsle('zuFrueh'); return 'zuFrueh' }
    return null
  }

  /** Meldet den Phasenwechsel, der gerade passiert ist. */
  laufe(dt: number): Angelrunde['phase'] | null {
    if (this.fertig) return null
    this.t += dt
    if (this.phase === 'auswerfen' && this.t >= A.auswerfen) {
      this.bis = zwischen(this.zufall, A.warten)
      this.zupfer = Array.from({ length: Math.floor(this.zufall() * 3) }, () => 0.4 + this.zufall() * Math.max(0, this.bis - 1.1))
      return this.wechsle('warten')
    }
    if (this.phase === 'warten' && this.t >= this.bis) return this.wechsle('biss')
    if (this.phase === 'biss' && this.t >= A.biss) return this.wechsle('entwischt')
    if (['gefangen', 'entwischt', 'zuFrueh'].includes(this.phase) && this.t >= A.zeigen) {
      if (this.wurf >= A.wuerfe) { this.fertig = true; return null }
      this.wurf++
      return this.wechsle('auswerfen')
    }
    return null
  }

  private wechsle(p: Angelrunde['phase']) { this.phase = p; this.t = 0; return p }
}

/** Holzhacken: Der Zeiger pendelt, im grünen Bereich tippen. Fünf Schläge, eine Serie bringt mehr. */
export class Hackrunde {
  schlag = 1
  serie = 0
  t = 0
  /** Läuft nach einem Schlag, bis der nächste Stamm steht */
  pause = 0
  fertig = false
  letzter: 'voll' | 'gut' | 'daneben' | null = null
  gruen: { von: number; breite: number } = { von: 0, breite: 0 }
  private punkte = 0
  private readonly zufall: Zufall

  constructor(zufall: Zufall) { this.zufall = zufall; this.stelle() }

  private stelle() {
    const breite = H.gruen[this.schlag - 1]!
    this.gruen = { von: 0.12 + this.zufall() * (0.8 - breite), breite }
    this.t = this.zufall()
  }

  /** Wo der Zeiger steht, von 0 bis 1. Er pendelt gleichmäßig hin und her. */
  get zeiger() { const x = (this.t * H.tempo[this.schlag - 1]!) % 2; return x > 1 ? 2 - x : x }
  /** Fünf Volltreffer in Folge sind 1 */
  get leistung() { return Math.min(1, this.punkte / Hackrunde.hoechstens) }
  static readonly hoechstens = Array.from({ length: H.schlaege }, (_, i) => 1 + i * H.serie).reduce((a, b) => a + b, 0)

  tippe(): Hackrunde['letzter'] {
    if (this.fertig || this.pause > 0) return null
    const { von, breite } = this.gruen
    const weg = Math.abs(this.zeiger - (von + breite / 2)) / (breite / 2)
    this.letzter = weg <= H.mitte ? 'voll' : weg <= 1 ? 'gut' : 'daneben'
    if (this.letzter === 'daneben') this.serie = 0
    else { this.punkte += (this.letzter === 'voll' ? 1 : H.treffer) + this.serie * H.serie; this.serie++ }
    this.pause = H.pause
    return this.letzter
  }

  laufe(dt: number) {
    if (this.fertig) return
    if (this.pause <= 0) { this.t += dt; return }
    this.pause -= dt
    if (this.pause > 0) return
    this.pause = 0
    if (this.schlag >= H.schlaege) { this.fertig = true; return }
    this.schlag++
    this.letzter = null
    this.stelle()
  }
}

export interface Fund { x: number; y: number; r: number; art: 'gold' | 'edelstein'; ton: number; geholt: boolean }

/** Goldwaschen: Sand wegwischen, dann antippen, was funkelt. Die Pfanne ist ein Kreis mit Radius 1. */
export class Waschrunde {
  static readonly raster = 48
  rest: number = G.dauer
  geholt = 0
  readonly funde: Fund[] = []
  readonly steine: { x: number; y: number; ton: number }[] = []
  /** Sandhöhe je Rasterfeld, 1 ist voll bedeckt */
  readonly sand = new Float32Array(Waschrunde.raster ** 2).fill(1)

  constructor(zufall: Zufall) {
    for (let i = 0; this.funde.length < G.funde && i < 400; i++) {
      const [x, y] = [zufall() * 1.6 - 0.8, zufall() * 1.6 - 0.8]
      if (Math.hypot(x, y) > 0.74 || this.funde.some((f) => Math.hypot(f.x - x, f.y - y) < 0.3)) continue
      this.funde.push({ x, y, r: 0.1, art: zufall() < 0.65 ? 'gold' : 'edelstein', ton: Math.floor(zufall() * 3), geholt: false })
    }
    for (let i = 0; i < G.steine; i++) { const w = zufall() * 7; const r = Math.sqrt(zufall()) * 0.8; this.steine.push({ x: Math.cos(w) * r, y: Math.sin(w) * r, ton: Math.floor(zufall() * 3) }) }
  }

  get fertig() { return this.rest <= 0 || this.geholt === this.funde.length }
  get leistung() { return this.funde.length ? this.geholt / this.funde.length : 0 }
  laufe(dt: number) { this.rest = Math.max(0, this.rest - dt) }

  /** Schiebt Sand entlang einer Strecke weg. */
  wische(vonX: number, vonY: number, bisX: number, bisY: number) {
    const n = Waschrunde.raster
    const schritte = Math.max(1, Math.ceil(Math.hypot(bisX - vonX, bisY - vonY) / 0.05))
    for (let i = 0; i <= schritte; i++) {
      const [x, y] = [vonX + ((bisX - vonX) * i) / schritte, vonY + ((bisY - vonY) * i) / schritte]
      const [mx, my, r] = [((x + 1) / 2) * n, ((y + 1) / 2) * n, (G.wischen / 2) * n]
      for (let ry = Math.max(0, Math.floor(my - r)); ry <= Math.min(n - 1, my + r); ry++) for (let rx = Math.max(0, Math.floor(mx - r)); rx <= Math.min(n - 1, mx + r); rx++) {
        const d = Math.hypot(rx + 0.5 - mx, ry + 0.5 - my) / r
        if (d < 1) this.sand[ry * n + rx] = Math.max(0, this.sand[ry * n + rx]! - (1.15 - d) * 0.55)
      }
    }
  }

  /** Wie viel von einem Fund schon frei liegt, von 0 bis 1 */
  frei(f: Fund): number {
    const n = Waschrunde.raster
    let summe = 0
    let anzahl = 0
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
      const [rx, ry] = [Math.floor(((f.x + x * f.r * 0.6 + 1) / 2) * n), Math.floor(((f.y + y * f.r * 0.6 + 1) / 2) * n)]
      summe += 1 - (this.sand[ry * n + rx] ?? 0)
      anzahl++
    }
    return summe / anzahl
  }

  /** Antippen darf großzügig danebenliegen. */
  tippe(x: number, y: number): Fund | null {
    if (this.fertig) return null
    const f = this.funde.filter((g) => !g.geholt && this.frei(g) >= G.frei).map((g) => ({ g, d: Math.hypot(g.x - x, g.y - y) })).sort((a, b) => a.d - b.d)[0]
    if (!f || f.d > 0.2) return null
    f.g.geholt = true
    this.geholt++
    return f.g
  }
}
