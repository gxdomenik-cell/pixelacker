import { ANSICHT } from '../data/ansicht.ts'
import type { Punkt } from '../core/raster.ts'
import { gezoomt, verschoben, type Bild, type Blick } from './kamera.ts'

interface Finger extends Punkt { startX: number; startY: number }

/**
 * Übersetzt Berührungen in Kamerabewegung: ein Finger verschiebt, zwei verschieben und zoomen.
 * Kennt weder Phaser noch den Browser. Alle Angaben in Gerätepunkten.
 */
export class Gesten {
  private finger = new Map<number, Finger>()
  private zieht = false
  private spur: { x: number; y: number; t: number }[] = []
  private readonly schwelle: number

  constructor(aufloesung: number) {
    this.schwelle = ANSICHT.ziehSchwelle * aufloesung
  }

  get aktiv() { return this.finger.size > 0 }
  get zweiFinger() { return this.finger.size >= 2 }

  /** Weitere Finger ab dem dritten zählen nicht mit. */
  start(id: number, x: number, y: number, t: number) {
    if (this.finger.size >= 2) return
    this.finger.set(id, { x, y, startX: x, startY: y })
    if (this.finger.size === 2) this.zieht = true
    this.spur = [{ x, y, t }]
  }

  bewege(id: number, x: number, y: number, t: number, blick: Blick, bild: Bild, grenzen: { min: number; max: number }): Blick {
    const f = this.finger.get(id)
    if (!f) return blick
    if (this.finger.size === 2) {
      const [a, b] = [...this.finger.values()] as [Finger, Finger]
      const vorher = { mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }
      f.x = x
      f.y = y
      const mx = (a.x + b.x) / 2
      const my = (a.y + b.y) / 2
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      const zoom = vorher.d > 0 && d > 0 ? Math.min(grenzen.max, Math.max(grenzen.min, (blick.zoom * d) / vorher.d)) : blick.zoom
      return gezoomt(verschoben(blick, mx - vorher.mx, my - vorher.my), bild, zoom, mx, my)
    }
    if (!this.zieht) {
      if (Math.hypot(x - f.startX, y - f.startY) < this.schwelle) return blick
      this.zieht = true
    }
    const neu = verschoben(blick, x - f.x, y - f.y)
    f.x = x
    f.y = y
    this.spur.push({ x, y, t })
    while (this.spur.length > 2 && t - this.spur[0]!.t > 100) this.spur.shift()
    return neu
  }

  /** Hebt einen Finger ab und liefert den Schwung in Gerätepunkten je Sekunde. */
  ende(id: number, t: number): Punkt {
    const still = { x: 0, y: 0 }
    if (!this.finger.delete(id)) return still
    if (this.finger.size > 0) {
      // Der verbliebene Finger verschiebt ohne Sprung weiter
      const rest = [...this.finger.values()][0]!
      this.spur = [{ x: rest.x, y: rest.y, t }]
      return still
    }
    const zog = this.zieht
    this.zieht = false
    const a = this.spur[0]
    const b = this.spur.at(-1)
    // Wer vor dem Loslassen kurz innehält, will genau hier stehen bleiben
    if (!zog || !a || !b || t - b.t > 60 || b.t - a.t < 10) return still
    return { x: ((b.x - a.x) / (b.t - a.t)) * 1000, y: ((b.y - a.y) / (b.t - a.t)) * 1000 }
  }

  abbruch() {
    this.finger.clear()
    this.zieht = false
    this.spur = []
  }
}
