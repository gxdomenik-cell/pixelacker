import Phaser from 'phaser'
import { Pixelbild } from '../art/pixelbild.ts'
import { feldzufall } from '../core/zufall.ts'
import type { Jahreszeit } from '../data/album.ts'
import { HIMMEL, LICHTER, NACHTS, WETTER } from '../data/stimmung.ts'
import type { Bilder } from './bilder.ts'

export const TIEFE = { wiese: -3000, boden: -2000, wasser: -1999, raster: -1990, weg: -1500, geist: 5000, schleier: 9000, licht: 9001, wetter: 9100, blase: 9200 } as const

/** Mischt zwischen den Stützstellen einer Stundentabelle. */
export function verlauf<T>(tabelle: readonly (readonly [number, T])[], stunde: number, mische: (a: T, b: T, t: number) => T): T {
  for (let i = 1; i < tabelle.length; i++) {
    const [h1, b] = tabelle[i]!
    const [h0, a] = tabelle[i - 1]!
    if (stunde <= h1) return mische(a, b, (stunde - h0) / (h1 - h0))
  }
  return tabelle[0]![1]
}
const zahlen = (a: number, b: number, t: number) => a + (b - a) * t
export function farben(a: number, b: number, t: number): number {
  let n = 0
  for (const s of [16, 8, 0]) n |= Math.round(zahlen((a >> s) & 255, (b >> s) & 255, t)) << s
  return n
}
export const himmelsfarbe = (stunde: number) => verlauf(HIMMEL, stunde, farben)
export const lichtstaerke = (stunde: number) => verlauf(LICHTER, stunde, zahlen)
const nachts = (stunde: number) => verlauf(NACHTS, stunde, zahlen)

/** Wetter ergibt sich aus der Uhr, gespeichert werden muss nichts. Liefert die Stärke von 0 bis 1. */
export function wetter(ms: number, startwert: number): number {
  const lang = WETTER.alleMinuten * 60_000
  const nr = Math.floor(ms / lang)
  const w = (n: number) => feldzufall(startwert, nr % 100_000, n)
  if (w(0) > WETTER.chance) return 0
  const dauer = (WETTER.dauer[0] + w(1) * (WETTER.dauer[1] - WETTER.dauer[0])) * 60_000
  const seit = (ms % lang) - w(2) * (lang - dauer)
  return seit < 0 || seit > dauer ? 0 : Math.min(1, seit / 12_000, (dauer - seit) / 12_000)
}

interface Teilchen { bild: Phaser.GameObjects.Image; x: number; y: number; z: number }

/** Tageslicht, Regen, Schnee und Glühwürmchen über der Karte. */
export class Himmel {
  private readonly szene: Phaser.Scene
  private readonly schleier: Phaser.GameObjects.Rectangle
  private tropfen: Teilchen[] = []
  private wuermchen: Teilchen[] = []
  private zeit = 0
  /** Stärke von Regen oder Schnee, für den Ton */
  niederschlag = 0
  /** Nur für Tests und Vorschau */
  vorgabe: number | null = null

  constructor(szene: Phaser.Scene, bilder: Bilder) {
    this.szene = szene
    this.schleier = szene.add.rectangle(0, 0, 10, 10, 0xffffff).setOrigin(0, 0).setDepth(TIEFE.schleier).setBlendMode(Phaser.BlendModes.MULTIPLY)
    if (!bilder.hat('regen')) {
      const regen = new Pixelbild(4, 12)
      for (let i = 0; i < 12; i++) regen.setze(3 - Math.floor(i / 4), i, i < 4 ? 'blauHell' : 'wasserHell')
      bilder.textur('regen', regen)
      const flocke = new Pixelbild(3, 3)
      for (const [x, y] of [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]] as const) flocke.setze(x, y, 'weiss')
      bilder.textur('flocke', flocke)
      const wurm = new Pixelbild(5, 5)
      for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (Math.abs(x - 2) + Math.abs(y - 2) < 3) wurm.setze(x, y, Math.abs(x - 2) + Math.abs(y - 2) < 1 ? 'weiss' : 'akzent')
      bilder.textur('wurm', wurm)
    }
  }

  /** `sicht` ist der sichtbare Ausschnitt der Welt. */
  bewege(dt: number, sicht: Phaser.Geom.Rectangle, stunde: number, jahreszeit: Jahreszeit, startwert: number, sparen: boolean) {
    this.zeit += dt
    this.niederschlag = sparen ? 0 : this.vorgabe ?? wetter(Date.now(), startwert)
    const farbe = himmelsfarbe(stunde)
    const trueb = this.niederschlag > 0 ? farben(farbe, 0xa9b4c6, 0.35 * this.niederschlag) : farbe
    this.schleier.setPosition(sicht.x - 2, sicht.y - 2).setSize(sicht.width + 4, sicht.height + 4).setFillStyle(trueb).setVisible(trueb !== 0xffffff)

    const schnee = jahreszeit === WETTER.nurSchnee
    const soll = Math.round(this.niederschlag * (schnee ? WETTER.flocken : WETTER.tropfen))
    this.fuelle(this.tropfen, soll, schnee ? 'flocke' : 'regen', TIEFE.wetter, sicht)
    for (const t of this.tropfen) {
      if (schnee) { t.y += (26 + t.z * 30) * dt; t.x += Math.sin(this.zeit * 0.9 + t.z * 9) * 14 * dt } else { t.y += (430 + t.z * 190) * dt; t.x -= 110 * dt }
      umbrechen(t, sicht)
      t.bild.setPosition(Math.round(t.x), Math.round(t.y)).setAlpha(schnee ? 0.95 : 0.65)
    }
    const wald = nachts(stunde) * (jahreszeit === 'winter' ? 0 : 1)
    this.fuelle(this.wuermchen, sparen ? 0 : Math.round(wald * 16), 'wurm', TIEFE.licht, sicht)
    for (const t of this.wuermchen) {
      t.x += Math.sin(this.zeit * 0.5 + t.z * 30) * 12 * dt
      t.y += Math.cos(this.zeit * 0.7 + t.z * 20) * 9 * dt
      umbrechen(t, sicht)
      t.bild.setPosition(Math.round(t.x), Math.round(t.y)).setAlpha(Math.max(0, Math.sin(this.zeit * 1.4 + t.z * 40)) * wald)
    }
  }

  private fuelle(liste: Teilchen[], soll: number, name: string, tiefe: number, sicht: Phaser.Geom.Rectangle) {
    while (liste.length < soll) liste.push({ bild: this.szene.add.image(0, 0, name).setDepth(tiefe), x: sicht.x + Math.random() * sicht.width, y: sicht.y + Math.random() * sicht.height, z: Math.random() })
    while (liste.length > soll) liste.pop()!.bild.destroy()
  }
}

function umbrechen(t: Teilchen, r: Phaser.Geom.Rectangle) {
  if (t.x < r.x) t.x += r.width
  else if (t.x > r.right) t.x -= r.width
  if (t.y > r.bottom) t.y -= r.height
  else if (t.y < r.y) t.y += r.height
  // Nach einem großen Sprung der Kamera neu verteilen
  if (t.x < r.x || t.x > r.right || t.y < r.y || t.y > r.bottom) { t.x = r.x + Math.random() * r.width; t.y = r.y + Math.random() * r.height }
}
