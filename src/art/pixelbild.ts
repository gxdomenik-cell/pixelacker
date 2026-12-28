import { FARBEN, type Farbe } from '../data/farben.ts'

const RGB = Object.fromEntries(
  Object.entries(FARBEN).map(([name, hex]) => [name, [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))]),
) as Record<Farbe, [number, number, number]>

/** Eine Zeichenfläche aus einzelnen Bildpunkten. Braucht keinen Browser und läuft deshalb auch in Tests und Werkzeugen. */
export class Pixelbild {
  readonly breite: number
  readonly hoehe: number
  readonly daten: Uint8ClampedArray<ArrayBuffer>

  constructor(breite: number, hoehe: number) {
    this.breite = breite
    this.hoehe = hoehe
    this.daten = new Uint8ClampedArray(breite * hoehe * 4)
  }

  setze(x: number, y: number, farbe: Farbe) {
    x = Math.round(x)
    y = Math.round(y)
    if (x < 0 || y < 0 || x >= this.breite || y >= this.hoehe) return
    const [r, g, b] = RGB[farbe]
    const i = (y * this.breite + x) * 4
    this.daten[i] = r
    this.daten[i + 1] = g
    this.daten[i + 2] = b
    this.daten[i + 3] = 255
  }

  /** Setzt einen Punkt mit freiem Farbwert (0xRRGGBB). Nur für Figuren mit ihren eigenen Haut-, Haar- und Stofftönen. */
  setzeWert(x: number, y: number, wert: number) {
    if (x < 0 || y < 0 || x >= this.breite || y >= this.hoehe) return
    const i = (y * this.breite + x) * 4
    this.daten[i] = wert >> 16
    this.daten[i + 1] = (wert >> 8) & 255
    this.daten[i + 2] = wert & 255
    this.daten[i + 3] = 255
  }

  /** Kopiert ein anderes Bild hinein, durchsichtige Punkte bleiben frei. */
  lege(bild: Pixelbild, dx: number, dy: number) {
    for (let y = 0; y < bild.hoehe; y++) {
      for (let x = 0; x < bild.breite; x++) {
        const zx = x + dx
        const zy = y + dy
        const q = (y * bild.breite + x) * 4
        if (bild.daten[q + 3] === 0 || zx < 0 || zy < 0 || zx >= this.breite || zy >= this.hoehe) continue
        this.daten.set(bild.daten.subarray(q, q + 4), (zy * this.breite + zx) * 4)
      }
    }
  }
}
