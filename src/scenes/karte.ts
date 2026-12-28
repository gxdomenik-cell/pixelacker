import Phaser from 'phaser'
import { wildwiese } from '../art/boden.ts'
import { bodenkacheln, kachelFuer, KACHELSATZ } from '../art/bodensatz.ts'
import { bodenfarben, getauscht, WASSERBILDER, wassersatz, wiesenfarben } from '../art/gelaende.ts'
import { feldZuWelt, KACHEL_BREITE, KACHEL_HOEHE, type Punkt } from '../core/raster.ts'
import { ANSICHT } from '../data/ansicht.ts'
import type { GebietId } from '../data/gebiete.ts'
import type { Spiel } from '../spiel.ts'
import { Bilder } from './bilder.ts'
import { Gesten } from './gesten.ts'
import { Himmel, TIEFE } from './himmel.ts'
import { ausgleiten, begrenzt, bildZuWelt, ecke, gezoomt, naechsteStufe, verschoben, zoomstufen, type Bild, type Blick } from './kamera.ts'
import { Welt, type Griff, type Rueckrufe } from './welt.ts'

const WIESE = { breite: 1024, hoehe: 512 }
const WASSERTAKT = 0.42

/** Meldet (Stufe, Anzahl der Stufen), damit die Knöpfe am Ende ausgrauen. */
export const STUFE_GEWECHSELT = 'stufe'
/** Das Gebiet ist gezeichnet und kann gezeigt werden. */
export const GEZEICHNET = 'gezeichnet'
/** Nach jedem Bild, für Schilder über der Karte. */
export const BILD_FERTIG = 'bildfertig'

/** Die Szene steht und ihre Welt ist angelegt. */
export const ERSTELLT = 'erstellt'

export interface Kartendaten { spiel: Spiel; ruf: Rueckrufe; aufloesung: number }

/** Zeigt ein Gebiet und kümmert sich um Verschieben, Zoomen, Wischen und Tippen. */
export class Karte extends Phaser.Scene {
  private daten!: Kartendaten
  private bilder!: Bilder
  welt!: Welt
  himmel!: Himmel
  private blick: Blick = { x: 0, y: 0, zoom: 0 }
  private felder = 0
  private jahreszeit = ''
  private stufen: number[] = []
  private gesten!: Gesten
  private schwung: Punkt = { x: 0, y: 0 }
  private fahrt: { von: Blick; nach: number; x: number; y: number; t: number } | null = null
  private flug: { von: Punkt; nach: Punkt; t: number } | null = null
  private griff: { id: number; griff: Griff } | null = null
  private tipp: { id: number; x: number; y: number; t: number } | null = null
  private rad = 0
  private gemeldet = ''
  private tasten = new Set<string>()
  private wiese!: Phaser.GameObjects.TileSprite
  private wasser: { satz: Phaser.Tilemaps.Tileset; namen: string[]; uhr: number; nr: number } | null = null
  /** Ort und Zoom je Gebiet, damit man beim Zurückkommen dort weitermacht */
  private gemerkt = new Map<GebietId, Punkt>()
  private neuGezeichnet = false
  private langsam = 0
  /** Ein Menü, das die ganze Fläche bedeckt, hält die Pfeiltasten an */
  gesperrt = false

  constructor() { super('karte') }

  init(daten: Kartendaten) { this.daten = daten }

  create() {
    const { spiel, aufloesung, ruf } = this.daten
    const { startwert } = spiel.s
    const gebiet = spiel.ort
    const j = spiel.jahreszeit
    const wechsel = this.welt?.gebiet !== gebiet
    const figur = wechsel || !this.welt ? null : this.welt.figurOrt
    this.felder = spiel.felder
    this.jahreszeit = j
    this.bilder ??= new Bilder(this.textures)
    if (wechsel) this.bilder.raeumeAuf()

    const wiese = `wiese:${startwert}:${gebiet}:${j}`
    if (!this.bilder.hat(wiese)) { this.bilder.vergiss('wiese:'); this.bilder.textur(wiese, getauscht(wildwiese(startwert, WIESE.breite, WIESE.hoehe), wiesenfarben(gebiet, j))) }
    this.wiese = this.add.tileSprite(0, 0, WIESE.breite, WIESE.hoehe, wiese).setOrigin(0, 0).setDepth(TIEFE.wiese)
    this.legeBoden(gebiet, startwert)

    // Phaser würde jede Kachel einzeln runden, das reißt beim Zoomen Lücken auf. Gerundet wird deshalb nur die Kamera.
    this.cameras.main.setOrigin(0, 0).setRoundPixels(false)
    this.gesten = new Gesten(aufloesung)
    this.stufen = zoomstufen(aufloesung)
    const zoom = this.blick.zoom || this.stufen[naechsteStufe(ANSICHT.startzoom * aufloesung, this.stufen)]!
    const ort = wechsel ? this.gemerkt.get(gebiet) ?? (gebiet === 'farm' ? feldZuWelt(11, 11.5) : feldZuWelt(this.felder * 0.55, this.felder * 0.6)) : this.blick
    this.blick = { x: ort.x, y: ort.y, zoom }

    this.himmel = new Himmel(this, this.bilder)
    this.welt = new Welt(this, spiel, this.bilder, ruf, figur, this.blick)
    this.neuGezeichnet = true
    this.fahrt = null
    this.flug = null
    this.eingaben()
    this.scale.on(Phaser.Scale.Events.RESIZE, this.zeige, this)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, this.zeige, this))
    this.zeige()
    this.game.events.emit(ERSTELLT)
  }

  /** Baut das Gebiet neu auf, etwa nach einer Reise, nach dem Laden oder wenn das Land größer geworden ist. */
  neu(standNeu = false) {
    this.gemerkt.set(this.welt.gebiet, { x: this.blick.x, y: this.blick.y })
    if (standNeu) { this.gemerkt.clear(); this.bilder.vergiss('mensch:'); this.bilder.vergiss('ich:'); (this as { welt: Welt | undefined }).welt = undefined }
    this.scene.restart(this.daten)
  }

  override update(_zeit: number, delta: number) {
    const s = Math.min(delta / 1000, 0.25)
    const { spiel } = this.daten
    if (this.fahrt) this.fahre(delta)
    else if (this.flug) this.fliege(delta)
    else if (this.tasten.size > 0 && !this.gesperrt) this.tastenlauf(Math.min(s, 0.1))
    else if (!this.gesten.aktiv && (this.schwung.x !== 0 || this.schwung.y !== 0)) this.gleite(s)

    if (spiel.felder !== this.felder || spiel.jahreszeit !== this.jahreszeit) { this.neu(); return }
    this.welt.blick = this.blick
    if (this.neuGezeichnet) this.welt.arbeite(60)
    this.welt.bewege(s, spiel.stunde)
    if (this.neuGezeichnet && this.welt.fertigGezeichnet) { this.neuGezeichnet = false; this.game.events.emit(GEZEICHNET) }
    this.himmel.bewege(s, this.sicht, spiel.stunde, spiel.jahreszeit, spiel.s.startwert, spiel.einstellungen.sparen)
    if (this.wasser && (this.wasser.uhr += s) > WASSERTAKT) {
      this.wasser.uhr = 0
      this.wasser.nr = (this.wasser.nr + 1) % this.wasser.namen.length
      this.wasser.satz.setImage(this.textures.get(this.wasser.namen[this.wasser.nr]!))
    }
    this.achteAufTempo(delta)
    this.game.events.emit(BILD_FERTIG)
  }

  /** Bleibt die Bildrate zwei Sekunden lang zu niedrig, werden Bewohner ausgeblendet. */
  private achteAufTempo(delta: number) {
    if (this.daten.spiel.einstellungen.sparen || !this.welt.fertigGezeichnet) { this.langsam = 0; return }
    this.langsam = delta > 1000 / 32 ? this.langsam + delta : Math.max(0, this.langsam - delta * 2)
    if (this.langsam > 2500) { this.langsam = 0; this.welt.wenigerLeute() }
  }

  get ansicht() {
    return { x: this.blick.x, y: this.blick.y, zoom: this.blick.zoom, stufe: naechsteStufe(this.blick.zoom, this.stufen), stufen: this.stufen.length }
  }

  get sicht(): Phaser.Geom.Rectangle {
    const { zoom } = this.blick
    const e = ecke(this.blick, this.bild)
    return new Phaser.Geom.Rectangle(e.x, e.y, this.bild.breite / zoom, this.bild.hoehe / zoom)
  }

  /** Wo ein Weltpunkt auf dem Bildschirm liegt, in CSS-Pixeln. */
  zuBild(p: Punkt): Punkt {
    const { zoom } = this.blick
    const a = this.daten.aufloesung
    return { x: ((p.x - this.blick.x) * zoom + this.bild.breite / 2) / a, y: ((p.y - this.blick.y) * zoom + this.bild.hoehe / 2) / a }
  }

  /** Fährt weich zu einem Weltpunkt. `oben` schiebt ihn um so viele CSS-Pixel nach oben, wenn unten eine Tafel liegt. */
  schaue(p: Punkt, oben = 0, links = 0) {
    const a = this.daten.aufloesung
    const nach = begrenzt({ x: p.x + (links * a) / this.blick.zoom, y: p.y + (oben * a) / this.blick.zoom, zoom: this.blick.zoom }, this.felder)
    this.schwung = { x: 0, y: 0 }
    this.fahrt = null
    if (this.wenigBewegung()) this.setze({ ...this.blick, ...nach })
    else this.flug = { von: { ...this.blick }, nach, t: 0 }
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

  private ebene(name: string, bild: string, nummer: (x: number, y: number) => number | null, tiefe: number) {
    const n = this.felder
    // Die Kartenart muss schon beim Erzeugen feststehen, sonst schneidet Phaser den sichtbaren Teil falsch zu
    const karte = new Phaser.Tilemaps.Tilemap(this, new Phaser.Tilemaps.MapData({
      width: n, height: n, tileWidth: KACHEL_BREITE, tileHeight: KACHEL_HOEHE,
      orientation: Phaser.Tilemaps.Orientation.ISOMETRIC, format: Phaser.Tilemaps.Formats.ARRAY_2D,
    }))
    const satz = karte.addTilesetImage(name, bild, KACHEL_BREITE, KACHEL_HOEHE, KACHELSATZ.rand, KACHELSATZ.abstand)
    if (!satz) throw new Error('Kachelsatz fehlt')
    const ebene = karte.createBlankLayer(name, satz, -KACHEL_BREITE / 2, 0)
    if (!ebene) throw new Error('Bodenebene fehlt')
    ebene.setDepth(tiefe)
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const nr = nummer(x, y); if (nr !== null) ebene.putTileAt(nr, x, y) }
    return satz
  }

  private legeBoden(gebiet: GebietId, startwert: number) {
    const j = this.daten.spiel.jahreszeit
    const n = this.felder
    const boden = `boden:${startwert}:${gebiet}:${j}`
    if (!this.bilder.hat(boden)) { this.bilder.vergiss('boden:'); this.bilder.textur(boden, getauscht(bodenkacheln(startwert), bodenfarben(gebiet, j))) }
    this.ebene('boden', boden, (x, y) => kachelFuer(x, y, n, startwert), TIEFE.boden)
    this.wasser = null
    if (gebiet !== 'see') return
    const { bilder, nummer } = wassersatz(gebiet, n, j)
    const namen = bilder.map((b, i) => { const name = `wasser:${i}`; this.bilder.textur(name, b); return name })
    if (namen.length !== WASSERBILDER) throw new Error('Wasserbilder fehlen')
    this.wasser = { satz: this.ebene('wasser', namen[0]!, (x, y) => nummer.get(y * 1000 + x) ?? null, TIEFE.wasser), namen, uhr: 0, nr: 0 }
  }

  private setze(blick: Blick) {
    this.blick = begrenzt(blick, this.felder)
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

  private weltpunkt(p: Punkt): Punkt { return bildZuWelt(this.blick, this.bild, p.x, p.y) }

  private eingaben() {
    // Gerechnet wird mit dem Zeitpunkt der Berührung. So stimmt der Schwung auch, wenn das Gerät gerade langsam ist.
    const e = Phaser.Input.Events
    if (this.input.manager.pointersTotal < 3) this.input.addPointer(1)
    this.input.on(e.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      this.schwung = { x: 0, y: 0 }
      this.fahrt = null
      this.flug = null
      if (this.griff) {
        // Der zweite Finger macht aus dem Wischen immer Verschieben und Zoomen
        const erster = this.input.manager.pointers.find((q) => q.id === this.griff!.id)
        this.griff.griff.lass()
        this.griff = null
        if (erster) this.gesten.start(erster.id, erster.x, erster.y, p.event.timeStamp)
        this.tipp = null
      } else if (!this.gesten.aktiv) {
        const griff = this.welt.greife(this.weltpunkt(p))
        if (griff) { this.griff = { id: p.id, griff }; return }
        this.tipp = { id: p.id, x: p.x, y: p.y, t: p.event.timeStamp }
      } else this.tipp = null
      this.gesten.start(p.id, p.x, p.y, p.event.timeStamp)
    })
    this.input.on(e.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      if (!p.isDown) return
      if (this.griff) { if (this.griff.id === p.id) this.griff.griff.ziehe(this.weltpunkt(p)); return }
      if (this.tipp && Math.hypot(p.x - this.tipp.x, p.y - this.tipp.y) >= ANSICHT.ziehSchwelle * this.daten.aufloesung) this.tipp = null
      const grenzen = { min: this.stufen[0]! / ANSICHT.zoomSpiel, max: this.stufen.at(-1)! * ANSICHT.zoomSpiel }
      const neu = this.gesten.bewege(p.id, p.x, p.y, p.event.timeStamp, this.blick, this.bild, grenzen)
      if (neu !== this.blick) this.setze(neu)
    })
    const hoch = (p: Phaser.Input.Pointer) => {
      if (this.griff) { if (this.griff.id === p.id) { this.griff.griff.lass(); this.griff = null } return }
      const zweiVorher = this.gesten.zweiFinger
      const schwung = this.gesten.ende(p.id, p.event.timeStamp)
      const tipp = this.tipp
      this.tipp = null
      if (zweiVorher) this.raste(p.x, p.y)
      else if (tipp && tipp.id === p.id && p.event.timeStamp - tipp.t < 700) { if (this.welt.setzen) this.welt.tippeVorschau(this.weltpunkt(p)); else if (!this.welt.wischen) this.welt.tippe(this.weltpunkt(p)) } else if (!this.wenigBewegung()) this.schwung = this.begrenzterSchwung(schwung)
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
      if (this.gesperrt || ev.ctrlKey || ev.metaKey || ev.altKey || (ev.target instanceof HTMLElement && ev.target.matches('input, textarea, select, [role="slider"]'))) return
      if (ev.key === '+') this.zoomeUm(1)
      else if (ev.key === '-') this.zoomeUm(-1)
      else if (ev.key.startsWith('Arrow')) { this.schwung = { x: 0, y: 0 }; this.flug = null; this.tasten.add(ev.key) } else return
      ev.preventDefault()
    }
    const tasteHoch = (ev: KeyboardEvent) => { this.tasten.delete(ev.key) }
    const verlassen = () => { this.tasten.clear(); this.gesten.abbruch(); this.griff?.griff.lass(); this.griff = null; this.tipp = null }
    window.addEventListener('keydown', tasteRunter)
    window.addEventListener('keyup', tasteHoch)
    window.addEventListener('blur', verlassen)
    this.game.canvas.addEventListener('touchcancel', verlassen)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', tasteRunter)
      window.removeEventListener('keyup', tasteHoch)
      window.removeEventListener('blur', verlassen)
      this.game.canvas.removeEventListener('touchcancel', verlassen)
      verlassen()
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
    this.flug = null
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

  private fliege(delta: number) {
    const f = this.flug!
    f.t = Math.min(1, f.t + delta / ANSICHT.flugDauerMs)
    const weich = f.t < 0.5 ? 2 * f.t * f.t : 1 - (2 - 2 * f.t) ** 2 / 2
    this.setze({ ...this.blick, x: f.von.x + (f.nach.x - f.von.x) * weich, y: f.von.y + (f.nach.y - f.von.y) * weich })
    if (f.t === 1) this.flug = null
  }
}
