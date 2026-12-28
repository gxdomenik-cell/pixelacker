import type Phaser from 'phaser'
import { baustelle, gebaeudebild, muehlenfluegel } from '../art/gebaeude.ts'
import { Pixelbild } from '../art/pixelbild.ts'
import type { GebaeudeId } from '../data/gebaeude.ts'

/** Ein Bild in der Welt: Name der Textur und wie weit es gegenüber seinem Anker versetzt ist. */
export interface Stueck {
  name: string
  /** Linke obere Ecke, gemessen vom Anker aus */
  dx: number
  dy: number
  breite: number
  hoehe: number
  /** Welche Punkte gezeichnet sind, fürs Antippen */
  maske: Uint8Array
}

export interface Bogen { name: string; breite: number; hoehe: number; anzahl: number }

export interface Haussatz { bild: Stueck; licht: Stueck | null; vorn: Stueck | null; rauch: readonly (readonly [number, number])[]; nabe: readonly [number, number] | null }

/** Rund 14 Millionen Bildpunkte, das sind etwa 56 MB. Ältere iPhones geben Webseiten nicht viel mehr. */
const HOECHSTENS = 14e6

/** Schneidet den durchsichtigen Rand ab. Liefert null, wenn nichts gezeichnet ist. */
export function beschnitten(b: Pixelbild): { bild: Pixelbild; x: number; y: number } | null {
  const d = new Uint32Array(b.daten.buffer)
  let [x0, y0, x1, y1] = [b.breite, b.hoehe, -1, -1]
  for (let y = 0; y < b.hoehe; y++) for (let x = 0; x < b.breite; x++) {
    if (d[y * b.breite + x] === 0) continue
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    y1 = y
  }
  if (x1 < 0) return null
  const klein = new Pixelbild(x1 - x0 + 1, y1 - y0 + 1)
  const z = new Uint32Array(klein.daten.buffer)
  for (let y = 0; y < klein.hoehe; y++) z.set(d.subarray((y + y0) * b.breite + x0, (y + y0) * b.breite + x1 + 1), y * klein.breite)
  return { bild: klein, x: x0, y: y0 }
}

function maskeVon(b: Pixelbild): Uint8Array {
  const m = new Uint8Array(Math.ceil((b.breite * b.hoehe) / 8))
  for (let i = 0; i < b.breite * b.hoehe; i++) if (b.daten[i * 4 + 3]) m[i >> 3]! |= 1 << (i & 7)
  return m
}
export const getroffen = (s: Stueck, x: number, y: number) => {
  const [px, py] = [Math.floor(x - s.dx), Math.floor(y - s.dy)]
  if (px < 0 || py < 0 || px >= s.breite || py >= s.hoehe) return false
  const i = py * s.breite + px
  return (s.maske[i >> 3]! & (1 << (i & 7))) !== 0
}

/** Zeichnet jedes Bild erst, wenn es gebraucht wird, und merkt es sich als Textur. */
export class Bilder {
  private readonly t: Phaser.Textures.TextureManager
  private readonly gemerkt = new Map<string, unknown>()
  private punkte = 0
  constructor(t: Phaser.Textures.TextureManager) { this.t = t }

  hat(name: string) { return this.gemerkt.has(name) || this.t.exists(name) }

  private merke<T>(name: string, baue: () => T): T {
    if (!this.gemerkt.has(name)) this.gemerkt.set(name, baue())
    return this.gemerkt.get(name) as T
  }

  textur(name: string, bild: Pixelbild): Phaser.Textures.CanvasTexture {
    if (this.t.exists(name)) this.t.remove(name)
    const t = this.t.createCanvas(name, bild.breite, bild.hoehe)
    if (!t) throw new Error(`Textur ${name} fehlt`)
    t.context.putImageData(new ImageData(bild.daten, bild.breite, bild.hoehe), 0, 0)
    t.refresh()
    this.punkte += bild.breite * bild.hoehe
    return t
  }

  /** Ein einzelnes Bild. (ax, ay) ist der Anker im gezeichneten Bild. */
  stueck(name: string, male: () => { bild: Pixelbild; ax: number; ay: number }): Stueck {
    return this.merke(name, () => { const { bild, ax, ay } = male(); return this.lege(name, bild, ax, ay)! })
  }

  private lege(name: string, bild: Pixelbild, ax: number, ay: number): Stueck | null {
    const b = beschnitten(bild)
    if (!b) return null
    this.textur(name, b.bild)
    return { name, dx: b.x - ax, dy: b.y - ay, breite: b.bild.breite, hoehe: b.bild.hoehe, maske: maskeVon(b.bild) }
  }

  /** Mehrere gleich große Bilder nebeneinander auf einer Textur, die Einzelbilder heißen 0, 1, 2 … */
  bogen(name: string, anzahl: number, male: (nr: number) => Pixelbild): Bogen {
    return this.merke(name, () => {
      const erstes = male(0)
      const { breite, hoehe } = erstes
      const alle = new Pixelbild(breite * anzahl, hoehe)
      for (let i = 0; i < anzahl; i++) alle.lege(i === 0 ? erstes : male(i), i * breite, 0)
      const t = this.textur(name, alle)
      for (let i = 0; i < anzahl; i++) t.add(i, 0, i * breite, 0, breite, hoehe)
      return { name, breite, hoehe, anzahl }
    })
  }

  haus(typ: GebaeudeId, phase: number, variante: number): Haussatz {
    const name = `haus:${typ}:${phase}:${variante}`
    return this.merke(name, () => {
      const g = gebaeudebild(typ, phase, variante)
      return {
        bild: this.lege(name, g.bild, g.ax, g.ay)!,
        licht: this.lege(`${name}:licht`, g.licht, g.ax, g.ay),
        vorn: g.vorn && this.lege(`${name}:vorn`, g.vorn, g.ax, g.ay),
        rauch: g.rauch.map(([x, y]) => [x - g.ax, y - g.ay] as const),
        nabe: g.nabe ? [g.nabe[0] - g.ax, g.nabe[1] - g.ay] : null,
      }
    })
  }

  geruest(breite: number, tiefe: number, neu: boolean) { return this.stueck(`geruest:${breite}:${tiefe}:${neu}`, () => baustelle(breite, tiefe, neu)) }
  fluegel(phase: number) { return this.bogen(`fluegel:${phase}`, 8, (n) => muehlenfluegel((n / 8) * (Math.PI / 2), phase)) }

  /** Vor dem Wechsel in ein anderes Gebiet: Wird der Speicher knapp, wird alles außer dem Nötigsten neu gezeichnet. */
  raeumeAuf() {
    if (this.punkte < HOECHSTENS) return
    for (const anfang of ['haus:', 'mensch:', 'baum:', 'fels:', 'h:', 'deko:', 'beet:', 'obst:', 'geruest:', 'fluegel:', 'fund:', 'wasser:']) this.vergiss(anfang)
    this.punkte = 0
  }

  /** Räumt Bilder weg, die gerade niemand braucht. */
  vergiss(anfang: string) {
    for (const name of [...this.gemerkt.keys()]) if (name.startsWith(anfang)) { this.gemerkt.delete(name); if (this.t.exists(name)) this.t.remove(name) }
  }
}
