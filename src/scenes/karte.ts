import Phaser from 'phaser'
import { bodenkacheln, kachelFuer, KACHELSATZ } from '../art/bodensatz.ts'
import { wildwiese } from '../art/boden.ts'
import type { Pixelbild } from '../art/pixelbild.ts'
import { feldZuWelt, KACHEL_BREITE, KACHEL_HOEHE, type Punkt } from '../core/raster.ts'
import { ANSICHT } from '../data/ansicht.ts'
import type { Gebiet } from '../data/gebiete.ts'
import { Gesten } from './gesten.ts'
import { ausgleiten, begrenzt, ecke, gezoomt, naechsteStufe, verschoben, zoomstufen, type Bild, type Blick } from './kamera.ts'

const WIESE = { breite: 1024, hoehe: 512 }

/** Meldet (Stufe, Anzahl der Stufen), damit die Knöpfe am Ende ausgrauen. */
export const STUFE_GEWECHSELT = 'stufe'

export interface Kartendaten {
  gebiet: Gebiet
  felder: number
  startwert: number
  aufloesung: number
}

/** Zeigt ein Gebiet und kümmert sich um Verschieben und Zoomen. */
export class Karte extends Phaser.Scene {
  private daten!: Kartendaten
  private blick: Blick = { x: 0, y: 0, zoom: 1 }
  private stufen: number[] = []
  private gesten!: Gesten
  private schwung: Punkt = { x: 0, y: 0 }
  private fahrt: { von: Blick; nach: number; x: number; y: number; t: number } | null = null
  private rad = 0
  private gemeldet = ''
  private tasten = new Set<string>()
  private wiese!: Phaser.GameObjects.TileSprite

  constructor() { super('karte') }

  init(daten: Kartendaten) { this.daten = daten }

  create() {
    const { felder, startwert, aufloesung } = this.daten
    this.textur('wiese', wildwiese(startwert, WIESE.breite, WIESE.hoehe))
    this.textur('boden', bodenkacheln(startwert))
    this.wiese = this.add.tileSprite(0, 0, WIESE.breite, WIESE.hoehe, 'wiese').setOrigin(0, 0)
    this.legeBoden(felder, startwert)

    // Phaser würde jede Kachel einzeln runden, das reißt beim Zoomen Lücken auf. Gerundet wird deshalb nur die Kamera.
    this.cameras.main.setOrigin(0, 0).setRoundPixels(false)
    this.gesten = new Gesten(aufloesung)
    this.stufen = zoomstufen(aufloesung)
    this.blick = { ...feldZuWelt(felder / 2, felder / 2), zoom: this.stufen[naechsteStufe(ANSICHT.startzoom * aufloesung, this.stufen)]! }

    this.eingaben()
    this.scale.on(Phaser.Scale.Events.RESIZE, this.zeige, this)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, this.zeige, this))
    this.zeige()
  }

  override update(_zeit: number, delta: number) {
    const s = delta / 1000
    if (this.fahrt) this.fahre(delta)
    else if (this.tasten.size > 0) this.tastenlauf(Math.min(s, 0.1))
    else if (!this.gesten.aktiv && (this.schwung.x !== 0 || this.schwung.y !== 0)) this.gleite(s)
  }

  get ansicht() {
    return { x: this.blick.x, y: this.blick.y, zoom: this.blick.zoom, stufe: naechsteStufe(this.blick.zoom, this.stufen), stufen: this.stufen.length }
  }

  /** Eine Stufe näher heran (+1) oder weiter weg (-1), ohne Angabe um die Bildmitte. */
  zoomeUm(richtung: 1 | -1, x = this.scale.width / 2, y = this.scale.height / 2) {
    const jetzt = this.fahrt?.nach ?? this.blick.zoom
    const ziel = this.stufen[Math.min(this.stufen.length - 1, Math.max(0, naechsteStufe(jetzt, this.stufen) + richtung))]!
    this.fahreZu(ziel, x, y)
  }

  /** Neuer Bildschirm mit anderer Auflösung, etwa nach dem Zoomen im Browser: gleiche Stufe, gleicher Ort. */
  neueAufloesung(aufloesung: number) {
    const zoom = ((this.fahrt?.nach ?? this.blick.zoom) / this.daten.aufloesung) * aufloesung
    this.fahrt = null
    this.schwung = { x: 0, y: 0 }
    this.gesten = new Gesten(aufloesung)
    this.daten.aufloesung = aufloesung
    this.stufen = zoomstufen(aufloesung)
    this.setze({ ...this.blick, zoom: this.stufen[naechsteStufe(zoom, this.stufen)]! })
  }

  private get bild(): Bild { return { breite: this.scale.width, hoehe: this.scale.height } }

  private textur(name: string, bild: Pixelbild) {
    if (this.textures.exists(name)) return
    const t = this.textures.createCanvas(name, bild.breite, bild.hoehe)
    if (!t) throw new Error(`Textur ${name} fehlt`)
    t.context.putImageData(new ImageData(bild.daten, bild.breite, bild.hoehe), 0, 0)
    t.refresh()
  }

  private legeBoden(felder: number, startwert: number) {
    // Die Kartenart muss schon beim Erzeugen feststehen, sonst schneidet Phaser den sichtbaren Teil falsch zu
    const karte = new Phaser.Tilemaps.Tilemap(this, new Phaser.Tilemaps.MapData({
      width: felder, height: felder, tileWidth: KACHEL_BREITE, tileHeight: KACHEL_HOEHE,
      orientation: Phaser.Tilemaps.Orientation.ISOMETRIC, format: Phaser.Tilemaps.Formats.ARRAY_2D,
    }))
    const satz = karte.addTilesetImage('boden', 'boden', KACHEL_BREITE, KACHEL_HOEHE, KACHELSATZ.rand, KACHELSATZ.abstand)
    if (!satz) throw new Error('Kachelsatz fehlt')
    const ebene = karte.createBlankLayer('boden', satz, -KACHEL_BREITE / 2, 0)
    if (!ebene) throw new Error('Bodenebene fehlt')
    for (let y = 0; y < felder; y++) for (let x = 0; x < felder; x++) ebene.putTileAt(kachelFuer(x, y, felder, startwert), x, y)
  }

  private setze(blick: Blick) {
    this.blick = begrenzt(blick, this.daten.felder)
    this.zeige()
  }

  private zeige() {
    const kamera = this.cameras.main
    const { zoom } = this.blick
    const e = ecke(this.blick, this.bild)
    kamera.setSize(this.bild.breite, this.bild.hoehe).setZoom(zoom).setScroll(e.x, e.y)
    // Die Wildwiese wandert in ganzen Mustern mit und deckt immer genau den sichtbaren Ausschnitt ab
    const ab = (n: number, muster: number) => Math.floor(n / muster) * muster
    const x = ab(e.x, WIESE.breite)
    const y = ab(e.y, WIESE.hoehe)
    this.wiese.setPosition(x, y).setSize(
      ab(e.x + this.bild.breite / zoom, WIESE.breite) + WIESE.breite - x,
      ab(e.y + this.bild.hoehe / zoom, WIESE.hoehe) + WIESE.hoehe - y,
    )
    const { stufe, stufen } = this.ansicht
    if (this.gemeldet === `${stufe}/${stufen}`) return
    this.gemeldet = `${stufe}/${stufen}`
    this.game.events.emit(STUFE_GEWECHSELT, stufe, stufen)
  }

  private eingaben() {
    // Gerechnet wird mit dem Zeitpunkt der Berührung. So stimmt der Schwung auch, wenn das Gerät gerade langsam ist.
    const e = Phaser.Input.Events
    this.input.addPointer(1)
    this.input.on(e.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      this.schwung = { x: 0, y: 0 }
      this.fahrt = null
      this.gesten.start(p.id, p.x, p.y, p.event.timeStamp)
    })
    this.input.on(e.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      if (!p.isDown) return
      const grenzen = { min: this.stufen[0]! / ANSICHT.zoomSpiel, max: this.stufen.at(-1)! * ANSICHT.zoomSpiel }
      const neu = this.gesten.bewege(p.id, p.x, p.y, p.event.timeStamp, this.blick, this.bild, grenzen)
      if (neu !== this.blick) this.setze(neu)
    })
    const hoch = (p: Phaser.Input.Pointer) => {
      const zweiVorher = this.gesten.zweiFinger
      const schwung = this.gesten.ende(p.id, p.event.timeStamp)
      if (zweiVorher) this.raste(p.x, p.y)
      else if (!this.wenigBewegung()) this.schwung = this.begrenzterSchwung(schwung)
    }
    this.input.on(e.POINTER_UP, hoch)
    this.input.on(e.POINTER_UP_OUTSIDE, hoch)
    this.input.on(e.POINTER_WHEEL, (p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => {
      // Mausräder melden große Sprünge, Touchpads viele kleine
      if (Math.sign(dy) !== Math.sign(this.rad)) this.rad = 0
      this.rad += dy
      if (Math.abs(this.rad) < ANSICHT.radSchritt) return
      this.zoomeUm(this.rad > 0 ? -1 : 1, p.x, p.y)
      this.rad = 0
    })

    const tasteRunter = (ev: KeyboardEvent) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return
      if (ev.key === '+') this.zoomeUm(1)
      else if (ev.key === '-') this.zoomeUm(-1)
      else if (ev.key.startsWith('Arrow')) { this.schwung = { x: 0, y: 0 }; this.tasten.add(ev.key) } else return
      ev.preventDefault()
    }
    const tasteHoch = (ev: KeyboardEvent) => { this.tasten.delete(ev.key) }
    const verlassen = () => { this.tasten.clear(); this.gesten.abbruch() }
    window.addEventListener('keydown', tasteRunter)
    window.addEventListener('keyup', tasteHoch)
    window.addEventListener('blur', verlassen)
    this.game.canvas.addEventListener('touchcancel', verlassen)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', tasteRunter)
      window.removeEventListener('keyup', tasteHoch)
      window.removeEventListener('blur', verlassen)
      this.game.canvas.removeEventListener('touchcancel', verlassen)
    })
  }

  private wenigBewegung() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches }

  private begrenzterSchwung(s: Punkt): Punkt {
    const a = this.daten.aufloesung
    const tempo = Math.hypot(s.x, s.y)
    if (tempo < ANSICHT.schwungMinimum * a) return { x: 0, y: 0 }
    const f = Math.min(1, (ANSICHT.schwungHoechst * a) / tempo)
    return { x: s.x * f, y: s.y * f }
  }

  private gleite(s: number) {
    const { weg, schwung } = ausgleiten(this.schwung, s)
    this.setze(verschoben(this.blick, weg.x, weg.y))
    this.schwung = Math.hypot(schwung.x, schwung.y) < ANSICHT.schwungMinimum * this.daten.aufloesung ? { x: 0, y: 0 } : schwung
  }

  private tastenlauf(s: number) {
    const w = ANSICHT.tastenTempo * this.daten.aufloesung * s
    const an = (t: string) => (this.tasten.has(t) ? w : 0)
    this.setze(verschoben(this.blick, an('ArrowLeft') - an('ArrowRight'), an('ArrowUp') - an('ArrowDown')))
  }

  /** Nach dem Aufziehen mit zwei Fingern auf die nächste scharfe Stufe einrasten. */
  private raste(x: number, y: number) { this.fahreZu(this.stufen[naechsteStufe(this.blick.zoom, this.stufen)]!, x, y) }

  private fahreZu(zoom: number, x: number, y: number) {
    this.schwung = { x: 0, y: 0 }
    if (zoom === this.blick.zoom) { this.fahrt = null; return }
    if (this.wenigBewegung()) { this.fahrt = null; this.setze(gezoomt(this.blick, this.bild, zoom, x, y)); return }
    this.fahrt = { von: this.blick, nach: zoom, x, y, t: 0 }
  }

  private fahre(delta: number) {
    const f = this.fahrt!
    f.t = Math.min(1, f.t + delta / ANSICHT.zoomDauerMs)
    const weich = 1 - (1 - f.t) ** 3
    const zoom = f.t === 1 ? f.nach : f.von.zoom * (f.nach / f.von.zoom) ** weich
    this.setze(gezoomt(f.von, this.bild, zoom, f.x, f.y))
    if (f.t === 1) this.fahrt = null
  }
}
