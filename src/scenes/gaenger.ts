import type Phaser from 'phaser'
import { figurbild } from '../art/figur/figurbild.ts'
import { Pixelbild } from '../art/pixelbild.ts'
import { hoftier, hund, HALTUNGEN, katze } from '../art/tiere.ts'
import type { Aussehen } from '../core/figur.ts'
import { feldZuWelt, type Punkt } from '../core/raster.ts'
import type { TierId } from '../data/gebaeude.ts'
import { beschnitten, type Bilder, type Bogen } from './bilder.ts'

/** Blickrichtung 0 bis 7 aus einer Bewegung im Raster: 0 nach vorn, 2 nach rechts, 4 nach hinten, 6 nach links */
export const blickNach = (dx: number, dy: number) => (Math.round(Math.atan2(dx - dy, dx + dy) / (Math.PI / 4)) + 8) % 8

/** Alles, was durch die Welt läuft. Orte in Feldern, `bild` folgt von selbst. */
export abstract class Gaenger implements Punkt {
  x: number
  y: number
  weg: Punkt[] = []
  richtung = 1
  tempo: number
  /** Sekunden bis zur nächsten Entscheidung */
  pause = 0
  /** Laufzeit für das Schrittbild */
  protected zeit = Math.random() * 10
  readonly bild: Phaser.GameObjects.Image
  tiefe = 0

  constructor(bild: Phaser.GameObjects.Image, x: number, y: number, tempo: number) { this.bild = bild; this.x = x; this.y = y; this.tempo = tempo }

  get laeuft() { return this.weg.length > 0 }

  bewege(dt: number) {
    this.zeit += dt
    let rest = this.tempo * dt
    while (rest > 0 && this.weg.length > 0) {
      const z = this.weg[0]!
      const [dx, dy] = [z.x - this.x, z.y - this.y]
      const d = Math.hypot(dx, dy)
      if (d > 0.01) this.richtung = blickNach(dx, dy)
      if (d <= rest) { this.x = z.x; this.y = z.y; rest -= d; this.weg.shift() } else { this.x += (dx / d) * rest; this.y += (dy / d) * rest; rest = 0 }
    }
    this.zeichne()
  }

  protected abstract schrittbild(): void

  zeichne() {
    const w = feldZuWelt(this.x, this.y)
    this.bild.setPosition(Math.round(w.x), Math.round(w.y)).setDepth(this.x + this.y + this.tiefe)
    this.schrittbild()
  }
}

const SCHRITTE = [0, 2, 4, 6] as const

/** Bewohner brauchen nur zwei gezeichnete Richtungen, die anderen entstehen durch Spiegeln. */
export class Dorfbewohner extends Gaenger {
  readonly nr: number
  /** Eigene Spur im Feld, damit sich nicht alle auf derselben Linie bewegen */
  readonly spur: Punkt = { x: 0.2 + Math.random() * 0.6, y: 0.2 + Math.random() * 0.6 }
  schritt: Punkt = { x: 1, y: 0 }
  constructor(bild: Phaser.GameObjects.Image, nr: number, x: number, y: number, tempo: number) {
    super(bild, x, y, tempo * (0.8 + Math.random() * 0.5))
    this.nr = nr
    bild.setOrigin(0.5, 77 / 80)
  }
  protected schrittbild() {
    const hinten = this.richtung >= 3 && this.richtung <= 5
    this.bild.setFrame(this.laeuft ? (hinten ? 4 : 0) + (Math.floor(this.zeit * 6.5) % 4) : hinten ? 9 : 8)
    this.bild.setFlipX(this.richtung >= 5)
  }
}

export const bewohnerbogen = (b: Bilder, name: string, a: Aussehen): Bogen => b.bogen(name, 10, (n) => (n < 8 ? figurbild(a, n < 4 ? 1 : 3, 'geht', SCHRITTE[n % 4]!, true) : figurbild(a, n === 8 ? 1 : 3, 'steht', 0, true)))

/** Die eigene Figur in allen acht Richtungen. */
export class Spielfigur extends Gaenger {
  private readonly bilder: Bilder
  private aussehen: Aussehen
  private kennung = ''
  private winkt = 0
  constructor(bild: Phaser.GameObjects.Image, bilder: Bilder, a: Aussehen, x: number, y: number, tempo: number) {
    super(bild, x, y, tempo)
    this.bilder = bilder
    this.aussehen = a
    this.kleide(a)
    bild.setOrigin(0.5, 77 / 80)
  }
  kleide(a: Aussehen) {
    const kennung = JSON.stringify(a)
    if (kennung === this.kennung) return
    if (this.kennung) this.bilder.vergiss('ich:')
    this.kennung = kennung
    this.aussehen = a
    this.schrittbild()
  }
  winke() { this.weg = []; this.richtung = 0; this.winkt = 1.8 }
  override bewege(dt: number) { this.winkt = Math.max(0, this.winkt - dt); super.bewege(dt) }
  protected schrittbild() {
    const r = this.richtung
    // 0–7 gehen, 8–9 stehen, 10–15 winken
    const bogen = this.bilder.bogen(`ich:${r}`, 16, (n) => (n < 8 ? figurbild(this.aussehen, r, 'geht', n, true) : n < 10 ? figurbild(this.aussehen, r, 'steht', (n - 8) * 2, true) : figurbild(this.aussehen, r, 'winkt', n - 10, true)))
    this.bild.setTexture(bogen.name, this.laeuft ? Math.floor(this.zeit * 11) % 8 : this.winkt > 0 ? 10 + (Math.floor(this.zeit * 8) % 6) : 8 + (Math.floor(this.zeit * 1.2) % 2))
  }
}

export interface Tierbogen extends Bogen { fx: number; fy: number }
function tierbogen(b: Bilder, name: string, male: (haltung: number) => Pixelbild): Tierbogen {
  const bogen = b.bogen(name, HALTUNGEN, male) as Tierbogen
  if (bogen.fx === undefined) { const m = male(0); const k = beschnitten(m)!; bogen.fx = (k.x + k.bild.breite / 2) / m.breite; bogen.fy = (k.y + k.bild.hoehe - 2) / m.hoehe }
  return bogen
}
export const hoftierbogen = (b: Bilder, art: TierId, farbe: number) => tierbogen(b, `tier:${art}:${farbe}`, (h) => hoftier(art, farbe, h))
export const haustierbogen = (b: Bilder, art: 'katze' | 'hund', farbe: number) => tierbogen(b, `haustier:${art}:${farbe}`, (h) => (art === 'katze' ? katze(farbe, h) : hund(farbe, h)))

/** Hoftiere, Katze und Hund. Laufen, stehen und fressen. */
export class Tier extends Gaenger {
  private frisst = false
  traurig = false
  constructor(bild: Phaser.GameObjects.Image, bogen: Tierbogen, x: number, y: number, tempo: number, klein = false) {
    super(bild, x, y, tempo * (0.8 + Math.random() * 0.4))
    bild.setTexture(bogen.name, 0).setOrigin(bogen.fx, bogen.fy).setScale(klein ? 0.5 : 1)
  }
  ruhe(s: number, frisst: boolean) { this.pause = s; this.frisst = frisst }
  protected schrittbild() {
    const n = this.laeuft ? 1 + (Math.floor(this.zeit * 7) % 4) : this.frisst && !this.traurig ? 5 + (Math.floor(this.zeit * 2.5) % 2) : 0
    this.bild.setFrame(n)
    if (this.laeuft && this.richtung !== 0 && this.richtung !== 4) this.bild.setFlipX(this.richtung > 4)
  }
}
