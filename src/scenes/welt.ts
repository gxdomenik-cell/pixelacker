import Phaser from 'phaser'
import { dekobild } from '../art/dekobild.ts'
import { felsstufe, felswand } from '../art/gelaende.ts'
import { baum, beet, hindernis, obstbaeume } from '../art/pflanzen.ts'
import { Pixelbild } from '../art/pixelbild.ts'
import { figurbild } from '../art/figur/figurbild.ts'
import { knopfsymbol, warensymbol, type Knopfbild } from '../art/symbole.ts'
import { falter, insekt, kraehe, wildtier } from '../art/tiere.ts'
import { baue, begehbar, ernte, giesse, kannAusbauen, kannDeko, raeume, raeumeDeko, stelleDeko, verschiebe, verschiebeDeko, type Ergebnis } from '../core/aktionen.ts'
import { behebeStoerung, tippeFund, type Stoerungslohn, type Lohn } from '../core/belohnung.ts'
import { bewohner } from '../core/bewohner.ts'
import { tierart } from '../core/ereignisse.ts'
import { bauphase } from '../core/formeln.ts'
import { finde, flaecheFrei, gelaende, passtHin, schluessel, type Belegt, belegung } from '../core/land.ts'
import { gewaehlt, istReif, reife, rezepte } from '../core/produktion.ts'
import { feldZuWelt, weltZuFeld, type Punkt } from '../core/raster.ts'
import { EINFUEHRUNG_FERTIG, zaehle, type Dekostueck, type Gebaeude, type Hindernis, type Warenmenge } from '../core/stand.ts'
import { feldzufall } from '../core/zufall.ts'
import { eintrag, type AlbumId } from '../data/album.ts'
import { DEKO, type DekoId } from '../data/deko.ts'
import { bauplan, type GebaeudeId } from '../data/gebaeude.ts'
import { HINDERNISSE } from '../data/gebiete.ts'
import { LEBEN } from '../data/stimmung.ts'
import type { WareId } from '../data/waren.ts'
import type { Spiel } from '../spiel.ts'
import { getroffen, type Bilder, type Bogen, type Haussatz, type Stueck } from './bilder.ts'
import { bewohnerbogen, Dorfbewohner, haustierbogen, hoftierbogen, Spielfigur, Tier, type Gaenger } from './gaenger.ts'
import { lichtstaerke } from '../core/himmel.ts'
import { TIEFE } from './himmel.ts'

type Bild = Phaser.GameObjects.Image

/** Was die Karte den Menüs meldet. */
export interface Rueckrufe {
  gebaeude(g: Gebaeude): void
  hindernis(h: Hindernis): void
  deko(d: Dekostueck): void
  haendler(): void
  bewohner(nr: number, ort: Punkt): void
  geerntet(g: Gebaeude, waren: Warenmenge): void
  gegossen(g: Gebaeude): void
  gestreichelt(wer: 'katze' | 'hund', ort: Punkt): void
  stoerung(lohn: Stoerungslohn): void
  fund(id: AlbumId, neu: boolean, lohn: Lohn): void
  /** Vorschau beim Bauen wurde bewegt */
  vorschau(passt: boolean): void
}

/** Eine Berührung, die auf der Karte etwas tut, statt sie zu verschieben. */
export interface Griff { ziehe(p: Punkt): void; lass(): void }

export type Setzen =
  | { art: 'bauen'; typ: GebaeudeId }
  | { art: 'verschieben'; g: Gebaeude }
  | { art: 'deko'; deko: DekoId }
  | { art: 'dekoVerschieben'; d: Dekostueck }
export type Wischen = 'giessen' | 'raeumen' | 'einpacken'

interface Haussicht {
  g: Gebaeude
  kennung: string
  satz: Haussatz | null
  bilder: Bild[]
  licht: Bild[]
  wind: { bild: Bild; bogen: Bogen; phase: number } | null
  fluegel: { bild: Bild; bogen: Bogen } | null
  hammer: Bild | null
  tiere: Tier[]
  tierkennung: string
  blase: Bild | null
  blasenart: string
}
interface Dinge { kennung: string; bilder: Bild[]; licht: Bild | null; stueck: Stueck | null }

const mitte = (x: number, y: number, b: number, t: number) => x + b / 2 + y + t / 2

/** Alles, was auf dem Boden eines Gebiets steht und sich bewegt. Zeigt nur, geändert wird über die Regeln in src/core. */
export class Welt {
  private readonly szene: Phaser.Scene
  private readonly spiel: Spiel
  private readonly bilder: Bilder
  private readonly ruf: Rueckrufe
  readonly gebiet
  private haeuser = new Map<number, Haussicht>()
  private hindernisse = new Map<string, Dinge>()
  private deko = new Map<number, Dinge>()
  private auftraege: { d: number; tu: () => void }[] = []
  private belegt: Map<number, Belegt> = new Map()
  private frei: (x: number, y: number) => boolean = () => false
  private figur: Spielfigur
  private haustiere: { wer: 'katze' | 'hund'; tier: Tier; farbe: number }[] = []
  private leute: Dorfbewohner[] = []
  private leuteSoll = 0
  private leuteHoechstens: number = LEBEN.bewohner
  private helfer: Dorfbewohner[] = []
  private kraehen: Bild[] = []
  private ausreisser: Tier | null = null
  private stoerungskennung = ''
  private fund: { bild: Bild; id: AlbumId; x: number; y: number; blase: Bild } | null = null
  private haendler: { bilder: Bild[]; x: number; y: number } | null = null
  private rauch: { bild: Bild; t: number; x: number; y: number }[] = []
  private uhren = { wind: 0, abgleich: 0, rauch: 0 }
  private windbild = 0
  private helligkeit = -1
  setzen: { was: Setzen; x: number; y: number; bild: Bild[]; flaeche: Phaser.GameObjects.Graphics; passt: boolean; groesse: readonly [number, number] } | null = null
  wischen: Wischen | null = null
  private raster: Phaser.GameObjects.Graphics | null = null
  /** Weltpunkt in der Bildmitte, damit zuerst gezeichnet wird, was man sieht */
  blick: Punkt = { x: 0, y: 0 }

  constructor(szene: Phaser.Scene, spiel: Spiel, bilder: Bilder, ruf: Rueckrufe, start: Punkt | null, blick: Punkt) {
    this.blick = blick
    this.szene = szene
    this.spiel = spiel
    this.bilder = bilder
    this.ruf = ruf
    this.gebiet = spiel.ort
    this.kulisse()
    this.neuBelegt()
    const ort = start ?? this.freiesFeld(this.gebiet === 'farm' ? { x: 11, y: 14 } : { x: spiel.felder / 2, y: spiel.felder - 6 })
    this.figur = new Spielfigur(szene.add.image(0, 0, '__DEFAULT'), bilder, spiel.s.figur, ort.x, ort.y, LEBEN.tempoFigur)
    this.figur.richtung = 0
    this.figur.zeichne()
    for (const wer of ['katze', 'hund'] as const) {
      const p = this.freiesFeld({ x: ort.x + (wer === 'katze' ? 1 : -1), y: ort.y + 1 })
      const farbe = spiel.s[wer].farbe
      this.haustiere.push({ wer, farbe, tier: new Tier(szene.add.image(0, 0, '__DEFAULT'), haustierbogen(bilder, wer, farbe), p.x, p.y, LEBEN.tempoHaustier) })
    }
    this.gleicheAb()
  }

  private get s() { return this.spiel.s }
  private get j() { return this.spiel.jahreszeit }
  get figurOrt(): Punkt { return { x: this.figur.x, y: this.figur.y } }
  get fertigGezeichnet() { return this.auftraege.length === 0 }
  get offeneBilder() { return this.auftraege.length }

  private bild(st: Stueck, wx: number, wy: number, tiefe: number): Bild { return this.szene.add.image(wx + st.dx, wy + st.dy, st.name).setOrigin(0, 0).setDepth(tiefe) }

  // ---------------------------------------------------------------- Umgebung

  /** Bäume und Felsen rund um das eigene Land und die Bergwand. */
  private kulisse() {
    const n = this.spiel.felder
    const j = this.j
    const dichte = { farm: 0.1, dorf: 0.09, wald: 0.5, see: 0.12, berge: 0.08 }[this.gebiet]
    const weite = 9
    for (let y = -weite; y < n + weite; y++) for (let x = -weite; x < n + weite; x++) {
      if (x >= 0 && y >= 0 && x < n && y < n) continue
      const w = feldzufall(this.s.startwert + 99, x + 50, y + 50)
      if (this.gebiet === 'berge' && (x < 0 || y < 0)) {
        if (x >= -2 && y >= -2 && x < n && y < n) this.fels(x, y, 3)
        continue
      }
      if (w > dichte) continue
      const v = Math.floor((w / dichte) * 6)
      const art = this.gebiet === 'wald' || this.gebiet === 'berge' ? (v % 3 === 0 ? 'laub' : 'tanne') : v === 1 ? 'birke' : v === 4 ? 'tanne' : 'laub'
      const p = feldZuWelt(x + 0.5, y + 0.5)
      this.spaeter(p, () => this.bild(this.bilder.stueck(`baum:${art}:${v}:${j}`, () => ({ bild: baum(art, j, v), ax: 32, ay: 90 })), p.x, p.y, x + y + 1))
    }
    if (this.gebiet === 'berge') for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (gelaende('berge', x, y) === 'fels') this.fels(x, y, felsstufe(x, y))
  }

  private fels(x: number, y: number, stufe: number) {
    const p = feldZuWelt(x, y)
    const s = (x * 7 + y * 3 + 40) % 5
    this.spaeter(p, () => this.bild(this.bilder.stueck(`fels:${stufe}:${s}:${this.j}`, () => felswand(stufe, s, this.j)), p.x, p.y, x + y + 1))
  }

  /** Zeichnen kostet Zeit. Aufträge werden nach und nach abgearbeitet, das Nächste zuerst. */
  private spaeter(ort: Punkt, tu: () => void) { this.auftraege.push({ d: Math.hypot(ort.x - this.blick.x, (ort.y - this.blick.y) * 2), tu }) }

  /** Zeichnet höchstens so viele Millisekunden lang. */
  arbeite(ms: number) {
    if (this.auftraege.length === 0) return
    this.auftraege.sort((a, b) => b.d - a.d)
    const ende = performance.now() + ms
    while (this.auftraege.length > 0 && performance.now() < ende) this.auftraege.pop()!.tu()
  }

  // ---------------------------------------------------------------- Abgleich mit dem Spielstand

  private neuBelegt() {
    this.belegt = belegung(this.s, this.gebiet)
    this.frei = begehbar(this.s, this.gebiet)
  }

  /** Bringt die Karte auf den Stand der Regeln. Darf jederzeit gerufen werden. */
  gleicheAb() {
    const s = this.s
    this.neuBelegt()
    const da = new Set<number>()
    for (const g of s.gebaeude) if (g.gebiet === this.gebiet) { da.add(g.id); this.haus(g) }
    for (const [id, h] of this.haeuser) if (!da.has(id)) { this.raeumHaus(h); this.haeuser.delete(id) }

    const orte = new Set<string>()
    for (const h of s.hindernisse[this.gebiet]) {
      const k = `${h.art}:${h.x}:${h.y}`
      orte.add(k)
      if (!this.hindernisse.has(k)) this.hindernisZeigen(k, h)
      const d = this.hindernisse.get(k)!
      for (const b of d.bilder) b.setAlpha(h.rest === null ? 1 : 0.55)
    }
    for (const [k, d] of this.hindernisse) if (!orte.has(k)) { this.raeumDing(d); this.hindernisse.delete(k) }

    const stuecke = new Set<number>()
    for (const d of s.deko) if (d.gebiet === this.gebiet) { stuecke.add(d.id); this.dekoZeigen(d) }
    for (const [id, d] of this.deko) if (!stuecke.has(id)) { this.raeumDing(d); this.deko.delete(id) }

    this.figur.kleide(s.figur)
    for (const h of this.haustiere) if (h.farbe !== s[h.wer].farbe) { h.farbe = s[h.wer].farbe; h.tier.bild.setTexture(haustierbogen(this.bilder, h.wer, h.farbe).name, 0) }
    this.stoerungZeigen()
    this.fundZeigen()
    this.haendlerZeigen()
    this.leuteZaehlen()
  }

  private raeumDing(d: Dinge) { for (const b of d.bilder) b.destroy(); d.licht?.destroy() }

  private hindernisZeigen(k: string, h: Hindernis) {
    const g = HINDERNISSE[h.art].groesse
    const p = feldZuWelt(h.x + g / 2, h.y + g / 2)
    const d: Dinge = { kennung: k, bilder: [], licht: null, stueck: null }
    this.hindernisse.set(k, d)
    const v = Math.floor(feldzufall(this.s.startwert + 3, h.x, h.y) * 6)
    this.spaeter(p, () => {
      if (this.hindernisse.get(k) !== d) return
      d.stueck = this.bilder.stueck(`h:${h.art}:${v}:${this.j}:${h.art === 'baum' ? this.gebiet : ''}`, () => { const b = hindernis(h.art, v, this.j, this.gebiet); return { bild: b.bild, ax: b.fx, ay: b.fy } })
      d.bilder.push(this.bild(d.stueck, p.x, p.y + 4, mitte(h.x, h.y, g, g)).setAlpha(h.rest === null ? 1 : 0.55))
    })
  }

  private gleicheDeko(x: number, y: number, art: DekoId) { const b = this.belegt.get(schluessel(x, y)); return b?.was === 'deko' && (b.d.art === art || (DEKO[art].gruppe === 'weg' && DEKO[b.d.art].gruppe === 'weg')) }
  private dekoNachbarn(d: { art: DekoId; x: number; y: number }) {
    const gruppe = DEKO[d.art].gruppe
    if (gruppe !== 'weg' && gruppe !== 'zaun') return 0
    return (this.gleicheDeko(d.x, d.y - 1, d.art) ? 1 : 0) | (this.gleicheDeko(d.x + 1, d.y, d.art) ? 2 : 0) | (this.gleicheDeko(d.x, d.y + 1, d.art) ? 4 : 0) | (this.gleicheDeko(d.x - 1, d.y, d.art) ? 8 : 0)
  }

  private dekosatz(art: DekoId, n: number): { bild: Stueck; licht: Stueck | null } {
    const name = `deko:${art}:${n}:${this.j}`
    let gemalt: ReturnType<typeof dekobild> | null = null
    const male = () => (gemalt ??= dekobild(art, n, this.j))
    const bild = this.bilder.stueck(name, male)
    const leuchtet = DEKO[art].gruppe === 'licht'
    return { bild, licht: leuchtet ? this.bilder.stueck(`${name}:licht`, () => { const m = male(); return { bild: m.licht, ax: m.ax, ay: m.ay } }) : null }
  }

  private dekoZeigen(d: Dekostueck) {
    const n = this.dekoNachbarn(d)
    const kennung = `${d.art}:${d.x}:${d.y}:${n}`
    const alt = this.deko.get(d.id)
    if (alt?.kennung === kennung) return
    if (alt) this.raeumDing(alt)
    const { bild, licht } = this.dekosatz(d.art, n)
    const p = feldZuWelt(d.x, d.y)
    const [b, t] = DEKO[d.art].groesse
    const tiefe = DEKO[d.art].gruppe === 'weg' ? TIEFE.weg + d.x + d.y : mitte(d.x, d.y, b, t)
    this.deko.set(d.id, { kennung, stueck: bild, bilder: [this.bild(bild, p.x, p.y, tiefe)], licht: licht && this.bild(licht, p.x, p.y, TIEFE.licht).setAlpha(this.helligkeit) })
  }

  private hauskennung(g: Gebaeude) {
    const art = bauplan(g.typ).art
    return [g.x, g.y, g.stufe === 0 ? 'neu' : bauphase(g.stufe), g.bau ? 1 : 0, art === 'feld' ? `${gewaehlt(g)}${reife(g)}` : '', g.gegossen > 0 && art === 'feld' ? 'n' : ''].join(':')
  }
  private variante(g: Gebaeude) { return g.typ === 'wohnhaus' ? g.id % 5 : 0 }

  private haus(g: Gebaeude) {
    let h = this.haeuser.get(g.id)
    if (!h) { h = { g, kennung: '', satz: null, bilder: [], licht: [], wind: null, fluegel: null, hammer: null, tiere: [], tierkennung: '', blase: null, blasenart: '' }; this.haeuser.set(g.id, h) }
    h.g = g
    const kennung = this.hauskennung(g)
    if (h.kennung !== kennung) {
      const neu = h.kennung === ''
      h.kennung = kennung
      const p = plan(g)
      const zeichne = () => { if (this.haeuser.get(g.id) === h && h.kennung === kennung) this.hausZeichnen(h) }
      if (neu) this.spaeter(feldZuWelt(g.x + p.breite / 2, g.y + p.tiefe / 2), zeichne)
      else zeichne()
    }
    this.blaseZeigen(h)
  }

  private leere(h: Haussicht) {
    for (const b of [...h.bilder, ...h.licht]) b.destroy()
    h.wind?.bild.destroy()
    h.fluegel?.bild.destroy()
    h.hammer?.destroy()
    Object.assign(h, { bilder: [], licht: [], wind: null, fluegel: null, hammer: null })
  }
  private raeumHaus(h: Haussicht) { this.leere(h); h.blase?.destroy(); for (const t of h.tiere) t.bild.destroy() }

  private hausZeichnen(h: Haussicht) {
    this.leere(h)
    const { g } = h
    const p = plan(g)
    const w = feldZuWelt(g.x, g.y)
    const tiefe = mitte(g.x, g.y, p.breite, p.tiefe)
    if (g.stufe > 0) {
      const phase = bauphase(g.stufe)
      const satz = this.bilder.haus(g.typ, phase, this.variante(g))
      h.satz = satz
      h.bilder.push(this.bild(satz.bild, w.x, w.y, p.art === 'feld' && g.typ !== 'obst' ? tiefe - 0.9 : tiefe))
      if (satz.licht) h.licht.push(this.bild(satz.licht, w.x, w.y, TIEFE.licht).setAlpha(Math.max(0, this.helligkeit)))
      if (satz.vorn) h.bilder.push(this.bild(satz.vorn, w.x, w.y, tiefe + (g.typ === 'obst' ? 0.02 : 0.3)))
      if (satz.nabe) {
        const bogen = this.bilder.fluegel(phase)
        h.fluegel = { bogen, bild: this.szene.add.image(w.x + satz.nabe[0], w.y + satz.nabe[1], bogen.name, 0).setDepth(tiefe + 0.02) }
      }
      if (p.art === 'feld') {
        const ware = gewaehlt(g)!
        const r = reife(g)
        if (g.typ === 'obst') {
          const st = this.bilder.stueck(`obst:${ware}:${r}:${this.j}`, () => obstbaeume(ware, r, this.j))
          h.bilder.push(this.bild(st, w.x, w.y, tiefe + 0.01))
        } else {
          const bogen = this.bilder.bogen(`beet:${ware}:${r}`, 4, (n) => beet(ware, r, n / 4).bild)
          h.wind = { bogen, phase: g.id % 4, bild: this.szene.add.image(w.x - 110, w.y - 44, bogen.name, 0).setOrigin(0, 0).setDepth(tiefe) }
          if (g.gegossen > 0) h.bilder[0]!.setTint(0xd2cfe0)
        }
      }
    } else h.satz = null
    if (g.bau) {
      const st = this.bilder.geruest(p.breite, p.tiefe, g.stufe === 0)
      h.bilder.push(this.bild(st, w.x, w.y, tiefe + 0.31))
      const f = feldZuWelt(g.x + p.breite - 0.15, g.y + p.tiefe - 0.15)
      const nr = g.id % 3
      const bogen = this.bilder.bogen(`hammer:${nr}`, 8, (n) => figurbild(bewohner(77, nr).aussehen, nr === 1 ? 5 : 3, 'arbeitet', n, true))
      h.hammer = this.szene.add.image(f.x, f.y, bogen.name, 0).setOrigin(0.5, 77 / 80).setDepth(g.x + p.breite + g.y + p.tiefe + 0.1)
    }
    this.tiereZeigen(h)
  }

  private tiereZeigen(h: Haussicht) {
    const { g } = h
    const art = tierart(g)
    if (!art) return
    const anzahl = g.stufe === 0 ? 0 : Math.min(8, 1 + Math.ceil(g.stufe / 2.8))
    const junge = this.s.nachwuchs.filter((n) => n.gebaeude === g.id)
    const kennung = `${art}:${anzahl}:${g.x}:${g.y}:${junge.map((n) => `${n.farbe}${n.alter > 43_200 ? 'g' : 'k'}`).join('')}`
    if (h.tierkennung === kennung) return
    h.tierkennung = kennung
    for (const t of h.tiere) t.bild.destroy()
    h.tiere = []
    const dazu = (farbe: number, klein: boolean) => {
      const p = this.imGehege(g)
      const t = new Tier(this.szene.add.image(0, 0, '__DEFAULT'), hoftierbogen(this.bilder, art, farbe), p.x, p.y, LEBEN.tempoTier, klein)
      t.richtung = Math.random() < 0.5 ? 1 : 5
      t.pause = Math.random() * 4
      h.tiere.push(t)
    }
    for (let i = 0; i < anzahl - Math.min(3, junge.length); i++) dazu(Math.floor(feldzufall(g.id, i, 5) * 3), false)
    // Nachwuchs wächst in einem Tag heran und behält seine Fellfarbe
    for (const n of junge.slice(-3)) dazu(n.farbe, n.alter < 43_200)
  }

  private imGehege(g: Gebaeude): Punkt { return { x: g.x + 0.35 + Math.random() * 2.3, y: g.y + 1.85 + Math.random() * 0.85 } }

  private blaseZeigen(h: Haussicht) {
    const { g } = h
    const p = plan(g)
    let art = ''
    if (g.stufe > 0) {
      if (p.art === 'tier' && g.futter <= 0) art = 'k:futter'
      else if (p.art !== 'feld' && p.art !== 'geld' && istReif(g)) art = `w:${rezepte(g.typ).length > 0 ? meiste(g) : gewaehlt(g)}`
      else if (!g.bau && kannAusbauen(this.s, g).ok) art = 'pfeil'
    }
    if (art === h.blasenart) return
    h.blasenart = art
    h.blase?.destroy()
    h.blase = null
    if (!art) return
    const w = feldZuWelt(g.x + p.breite / 2, g.y + p.tiefe / 2)
    const hoehe = art === 'pfeil' && p.art === 'feld' ? 34 : p.art === 'tier' ? 96 : 62 + p.breite * 14
    h.blase = this.szene.add.image(w.x, w.y - hoehe, this.blase(art)).setDepth(TIEFE.blase).setOrigin(0.5, 1)
  }

  private blase(art: string): string {
    if (art === 'pfeil') return this.bilder.stueck('blase:pfeil', () => ({ bild: pfeilbild(), ax: 0, ay: 0 })).name
    return this.bilder.stueck(`blase:${art}`, () => ({ bild: blasenbild(art.startsWith('w:') ? warensymbol(art.slice(2) as WareId) : knopfsymbol(art.slice(2) as Knopfbild)), ax: 0, ay: 0 })).name
  }

  // ---------------------------------------------------------------- Besucher und Störungen

  private stoerungZeigen() {
    const st = this.gebiet === 'farm' ? this.s.stoerung : null
    const g = st && this.s.gebaeude.find((x) => x.id === st.gebaeude)
    const kennung = st && g ? `${st.art}:${g.id}:${g.x}:${g.y}` : ''
    if (kennung === this.stoerungskennung) return
    this.stoerungskennung = kennung
    for (const k of this.kraehen) k.destroy()
    this.kraehen = []
    this.ausreisser?.bild.destroy()
    this.ausreisser = null
    if (!st || !g) return
    if (st.art === 'kraehen') {
      const bogen = this.bilder.bogen('kraehe', 7, (n) => kraehe(n))
      for (const [i, [x, y]] of ([[0.5, 0.6], [1.4, 0.9], [0.8, 1.5]] as const).entries()) {
        const p = feldZuWelt(g.x + x, g.y + y)
        this.kraehen.push(this.szene.add.image(p.x, p.y - 8, bogen.name, 0).setOrigin(0.5, 0.9).setDepth(g.x + g.y + x + y + 1).setFlipX(i === 1))
      }
    } else {
      const p = this.freiesFeld({ x: g.x + 1, y: g.y + plan(g).tiefe + 1.5 })
      this.ausreisser = new Tier(this.szene.add.image(0, 0, '__DEFAULT'), hoftierbogen(this.bilder, tierart(g) ?? 'huhn', g.id % 3), p.x, p.y, LEBEN.tempoHaustier)
    }
  }

  /** Wo die Störung gerade ist, für den Hinweis am Rand. */
  get stoerungsort(): Punkt | null {
    if (this.ausreisser) return { x: this.ausreisser.x, y: this.ausreisser.y }
    const st = this.s.stoerung
    const g = st && this.s.gebaeude.find((x) => x.id === st.gebaeude)
    return g ? { x: g.x + 1, y: g.y + 1 } : null
  }

  private fundZeigen() {
    const f = this.s.fund
    if (this.fund && this.fund.id === f?.eintrag) return
    if (this.fund) { this.fund.bild.destroy(); this.fund.blase.destroy(); this.fund = null }
    if (!f || f.gebiet !== this.gebiet) return
    const fm = weltZuFeld(this.blick.x, this.blick.y)
    const wasser = f.eintrag === 'wasserlaeufer' || f.eintrag === 'libelle'
    const ort = wasser ? this.freiesFeld({ x: 17, y: 20 }) : this.freiesFeld({ x: fm.x + (Math.random() - 0.5) * 7, y: fm.y + (Math.random() - 0.5) * 7 })
    const e = eintrag(f.eintrag)
    const fliegt = e.gruppe === 'insekt'
    const bogen = this.bilder.bogen(`fund:${f.eintrag}`, 2, (n) => (fliegt ? (istFalter(f.eintrag) ? falter(f.eintrag, n ? 0.35 : 1) : insekt(f.eintrag, n ? 0.4 : 1)) : wildtier(f.eintrag, n ? 6 : 0)))
    const w = feldZuWelt(ort.x, ort.y)
    this.fund = {
      id: f.eintrag, x: ort.x, y: ort.y,
      bild: this.szene.add.image(w.x, w.y, bogen.name, 0).setOrigin(0.5, 1).setDepth(fliegt ? TIEFE.schleier - 1 : ort.x + ort.y),
      blase: this.szene.add.image(w.x, w.y - bogen.hoehe - 4, this.blase('k:auge')).setOrigin(0.5, 1).setDepth(TIEFE.blase),
    }
  }

  private haendlerZeigen() {
    const da = this.gebiet === 'dorf' && this.s.haendler !== null
    if (da === (this.haendler !== null)) return
    if (this.haendler) { for (const b of this.haendler.bilder) b.destroy(); this.haendler = null; return }
    const n = this.spiel.felder
    let ort = this.freiesFeld({ x: n / 2, y: n / 2 })
    for (let r = 0; r < 400; r++) { const x = Math.floor(n / 2 + Math.cos(r) * r * 0.05); const y = Math.floor(n / 2 + Math.sin(r) * r * 0.05); if (flaecheFrei(this.s, 'dorf', x, y, 2, 2, undefined, this.belegt)) { ort = { x: x + 0.5, y: y + 0.5 }; break } }
    const [x, y] = [Math.floor(ort.x), Math.floor(ort.y)]
    const p = feldZuWelt(x, y)
    const karren = this.dekosatz('karren', 0).bild
    const bogen = this.bilder.bogen('haendler', 4, (k) => figurbild(HAENDLER, 0, k < 2 ? 'steht' : 'winkt', k, true))
    const f = feldZuWelt(x + 1, y + 1.4)
    this.haendler = {
      x: x + 1, y: y + 1,
      bilder: [this.bild(karren, p.x, p.y, x + y + 1.5), this.szene.add.image(f.x, f.y, bogen.name, 0).setOrigin(0.5, 77 / 80).setDepth(x + y + 2.4), this.szene.add.image(f.x, f.y - 74, this.blase('k:haendler')).setOrigin(0.5, 1).setDepth(TIEFE.blase)],
    }
  }
  get haendlerort(): Punkt | null { return this.haendler }

  // ---------------------------------------------------------------- Bewohner

  private leuteZaehlen() {
    const deckel = Math.min(this.spiel.einstellungen.sparen ? LEBEN.bewohnerSparsam : LEBEN.bewohner, this.leuteHoechstens)
    this.leuteSoll = this.gebiet === 'dorf' ? Math.min(this.s.bewohner, deckel) : 0
    while (this.leute.length > this.leuteSoll) this.leute.pop()!.bild.destroy()
    const helfer = this.gebiet === 'farm' ? (this.s.helfer.ernte.stufe > 0 ? 1 + Math.floor(this.s.helfer.ernte.stufe / 5) : 0) + (this.s.helfer.tier.stufe > 0 ? 1 + Math.floor(this.s.helfer.tier.stufe / 5) : 0) : 0
    while (this.helfer.length > helfer) this.helfer.pop()!.bild.destroy()
    while (this.helfer.length < helfer) this.helfer.push(this.neuerMensch(500 + this.helfer.length, { x: 14, y: 14 }))
  }

  /** Eine langsame Bildrate blendet Bewohner aus, statt dass alles ruckelt. */
  wenigerLeute() { if (this.leute.length > 40) { this.leuteHoechstens = Math.max(40, this.leute.length - 25); this.leuteZaehlen() } }
  get sichtbareLeute() { return this.leute.length }
  get leuteDa() { return this.leute.length >= this.leuteSoll }

  private neuerMensch(nr: number, nahe?: Punkt): Dorfbewohner {
    const n = this.spiel.felder
    const p = nahe ? this.freiesFeld(nahe) : this.freiesFeld({ x: Math.random() * n, y: Math.random() * n })
    const bogen = bewohnerbogen(this.bilder, `mensch:${nr}`, bewohner(this.s.startwert, nr).aussehen)
    return new Dorfbewohner(this.szene.add.image(0, 0, bogen.name, 0), nr, p.x, p.y, LEBEN.tempoBewohner)
  }

  /** Nächster Schritt eines Bewohners: gern geradeaus, gern auf Wegen, nie durch Häuser. */
  private schlendere(m: Dorfbewohner) {
    const [x, y] = [Math.floor(m.x), Math.floor(m.y)]
    if (Math.random() < 0.07) { m.pause = 1 + Math.random() * 4; return }
    const moeglich: { dx: number; dy: number; w: number }[] = []
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      if (!this.frei(x + dx, y + dy)) continue
      const b = this.belegt.get(schluessel(x + dx, y + dy))
      const weg = b?.was === 'deko' ? 5 : 1
      moeglich.push({ dx, dy, w: weg * (dx === m.schritt.x && dy === m.schritt.y ? 7 : dx === -m.schritt.x && dy === -m.schritt.y ? 0.15 : 1) })
    }
    if (moeglich.length === 0) {
      // Wurde hier gerade gebaut, geht es ein Feld weiter
      if (!this.frei(x, y)) { const p = this.freiesFeld(m); m.x = p.x; m.y = p.y }
      m.pause = 2
      return
    }
    let w = Math.random() * moeglich.reduce((a, e) => a + e.w, 0)
    const z = moeglich.find((e) => (w -= e.w) < 0) ?? moeglich[0]!
    m.schritt = { x: z.dx, y: z.dy }
    m.weg = [{ x: x + z.dx + m.spur.x, y: y + z.dy + m.spur.y }]
  }

  /** Mitte eines begehbaren Felds möglichst nah am Wunsch. */
  freiesFeld(um: Punkt): Punkt {
    const [mx, my] = [Math.floor(um.x), Math.floor(um.y)]
    for (let r = 0; r < 60; r++) {
      let beste: Punkt | null = null
      let weite = Infinity
      for (let y = my - r; y <= my + r; y++) for (let x = mx - r; x <= mx + r; x++) {
        if (Math.max(Math.abs(x - mx), Math.abs(y - my)) !== r || !this.frei(x, y)) continue
        const d = Math.hypot(x - mx, y - my)
        if (d < weite) { weite = d; beste = { x: x + 0.5, y: y + 0.5 } }
      }
      if (beste) return beste
    }
    return { x: mx + 0.5, y: my + 0.5 }
  }

  // ---------------------------------------------------------------- Bewegung

  bewege(dt: number, stunde: number) {
    this.arbeite(this.spiel.einstellungen.sparen ? 6 : 9)
    const u = this.uhren
    if ((u.abgleich += dt) > 0.5) { u.abgleich = 0; this.gleicheAb() }
    if ((u.wind += dt) > 0.24) {
      u.wind = 0
      this.windbild++
      for (const h of this.haeuser.values()) {
        if (h.wind) h.wind.bild.setFrame((this.windbild + h.wind.phase) % 4)
        if (h.fluegel && !h.g.bau) h.fluegel.bild.setFrame((this.windbild * 1) % 8)
        if (h.hammer) h.hammer.setFrame(this.windbild % 8)
        if (h.blase) h.blase.y += this.windbild % 4 < 2 ? 1 : -1
      }
      for (const [i, k] of this.kraehen.entries()) k.setFrame((this.windbild + i) % 3 === 0 ? 5 : 0)
      this.fund?.bild.setFrame(eintrag(this.fund.id).gruppe === 'insekt' ? this.windbild % 2 : this.windbild % 8 === 0 ? 1 : 0)
      this.haendler?.bilder[1]!.setFrame(Math.floor(this.windbild / 2) % 4)
    }
    const hell = lichtstaerke(stunde)
    if (Math.abs(hell - this.helligkeit) > 0.01) {
      this.helligkeit = hell
      for (const h of this.haeuser.values()) for (const l of h.licht) l.setAlpha(hell)
      for (const d of this.deko.values()) d.licht?.setAlpha(hell)
    }

    this.figur.bewege(dt)
    for (const h of this.haustiere) { h.tier.bewege(dt); this.streune(h.tier, dt, h.wer === 'hund' ? this.figur : null) }
    for (const h of this.haeuser.values()) for (const t of h.tiere) {
      t.traurig = h.g.futter <= 0
      t.bewege(dt)
      if (!t.laeuft && (t.pause -= dt) <= 0) {
        if (!t.traurig && Math.random() < 0.55) t.weg = [this.imGehege(h.g)]
        else t.ruhe(2 + Math.random() * 4, Math.random() < 0.7)
      }
    }
    if (this.ausreisser) { this.ausreisser.bewege(dt); this.streune(this.ausreisser, dt, null) }
    for (const m of [...this.leute, ...this.helfer]) {
      m.bewege(dt)
      if (!m.laeuft && (m.pause -= dt) <= 0) this.schlendere(m)
    }
    // Bewohner kommen nach und nach dazu, wenn der Rest schon steht
    if (this.leute.length < this.leuteSoll && this.auftraege.length === 0) this.leute.push(this.neuerMensch(this.leute.length))
    this.qualme(dt)
    if (this.setzen) this.setzen.flaeche.setAlpha(0.65 + 0.2 * Math.sin(performance.now() / 180))
  }

  private streune(t: Tier, dt: number, folgt: Gaenger | null) {
    if (t.laeuft || (t.pause -= dt) > 0) return
    if (Math.random() < 0.45) { t.ruhe(2 + Math.random() * 5, false); return }
    const um = folgt && Math.random() < 0.6 ? folgt : t
    const z = this.freiesFeld({ x: um.x + (Math.random() - 0.5) * 6, y: um.y + (Math.random() - 0.5) * 6 })
    t.weg = finde(this.frei, t, z, 300)
    if (t.weg.length === 0) t.ruhe(1, false)
  }

  private qualme(dt: number) {
    if (!this.spiel.einstellungen.sparen && (this.uhren.rauch += dt) > 0.55) {
      this.uhren.rauch = 0
      if (!this.bilder.hat('rauch')) { const b = new Pixelbild(9, 9); for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const d = Math.hypot(x - 4, y - 4); if (d < 4.4) b.setze(x, y, d > 3.4 ? 'steinHell' : y < 4 ? 'weiss' : 'schnee') } this.bilder.textur('rauch', b) }
      for (const h of this.haeuser.values()) {
        if (!h.satz || h.g.bau || h.satz.rauch.length === 0 || this.rauch.length > 60) continue
        const [x, y] = h.satz.rauch[Math.floor(Math.random() * h.satz.rauch.length)]!
        const w = feldZuWelt(h.g.x, h.g.y)
        this.rauch.push({ t: 0, x: w.x + x, y: w.y + y, bild: this.szene.add.image(0, 0, 'rauch').setDepth(TIEFE.schleier - 2) })
      }
    }
    this.rauch = this.rauch.filter((r) => {
      r.t += dt / 3
      if (r.t >= 1) { r.bild.destroy(); return false }
      r.bild.setPosition(Math.round(r.x + r.t * 18), Math.round(r.y - r.t * 46)).setAlpha(0.75 * (1 - r.t)).setScale(r.t < 0.5 ? 1 : 2)
      return true
    })
  }

  // ---------------------------------------------------------------- Antippen und Wischen

  private hausBei(p: Punkt): Gebaeude | null {
    const f = weltZuFeld(p.x, p.y)
    let bestes: Gebaeude | null = null
    let tiefe = -Infinity
    for (const h of this.haeuser.values()) {
      const { g } = h
      const { breite, tiefe: t } = plan(g)
      const d = mitte(g.x, g.y, breite, t)
      if (d <= tiefe) continue
      const w = feldZuWelt(g.x, g.y)
      const drin = f.x >= g.x && f.y >= g.y && f.x < g.x + breite && f.y < g.y + t
      if (drin || (h.satz && getroffen(h.satz.bild, p.x - w.x, p.y - w.y))) { bestes = g; tiefe = d }
    }
    return bestes
  }
  private dingBei(p: Punkt): Belegt | null {
    const f = weltZuFeld(p.x, p.y)
    const g = this.hausBei(p)
    const unten = this.belegt.get(schluessel(Math.floor(f.x), Math.floor(f.y)))
    if (unten && unten.was !== 'gebaeude') { if (!g || mitte(g.x, g.y, plan(g).breite, plan(g).tiefe) < f.x + f.y) return unten }
    if (g) return { was: 'gebaeude', g }
    // Bäume und Laternen ragen über ihr Feld hinaus
    let treffer: Belegt | null = null
    let tiefe = -Infinity
    const pruefe = (d: Dinge | undefined, x: number, y: number, t: number, b: Belegt) => { if (!d?.stueck || t < tiefe) return; const w = feldZuWelt(x, y); if (getroffen(d.stueck, p.x - w.x, p.y - w.y)) { treffer = b; tiefe = t } }
    for (const h of this.s.hindernisse[this.gebiet]) { if (Math.abs(h.x - f.x) > 5 || Math.abs(h.y - f.y) > 5) continue; const n = HINDERNISSE[h.art].groesse; pruefe(this.hindernisse.get(`${h.art}:${h.x}:${h.y}`), h.x + n / 2, h.y + n / 2, h.x + h.y + n, { was: 'hindernis', h }) }
    for (const d of this.s.deko) if (d.gebiet === this.gebiet && Math.abs(d.x - f.x) < 6 && Math.abs(d.y - f.y) < 6) pruefe(this.deko.get(d.id), d.x, d.y, d.x + d.y + 1, { was: 'deko', d })
    return treffer
  }

  private nah(bild: Bild, p: Punkt, spiel = 10): boolean {
    const r = bild.getBounds()
    return p.x > r.x - spiel && p.x < r.right + spiel && p.y > r.y - spiel && p.y < r.bottom + spiel
  }

  /** Beginnt hier etwas, das keine Kartenbewegung ist? */
  greife(p: Punkt): Griff | null {
    if (this.setzen) return this.greifeVorschau(p)
    if (this.wischen) return this.wische(p, (q) => this.wischeUeber(q))
    if (this.besonderes(p)) return null
    const g = this.hausBei(p)
    // Ist das Lager voll, bleibt die Bewegung eine Kartenbewegung
    if (!g || !istReif(g) || !this.ernte(g)) return null
    return this.wische(p, (q) => { const h = this.hausBei(q); if (h && istReif(h)) this.ernte(h) })
  }

  /** Ruft `tu` entlang des Fingers auf, auch bei schnellen Bewegungen ohne Lücken. */
  private wische(p: Punkt, tu: (p: Punkt) => void): Griff {
    let alt = p
    tu(p)
    return {
      ziehe: (q) => {
        const n = Math.max(1, Math.ceil(Math.hypot(q.x - alt.x, q.y - alt.y) / 20))
        for (let i = 1; i <= n; i++) tu({ x: alt.x + ((q.x - alt.x) * i) / n, y: alt.y + ((q.y - alt.y) * i) / n })
        alt = q
      },
      lass: () => {},
    }
  }

  private abgelehnt = 0
  private versuche(aktion: () => Ergebnis): boolean {
    const e = aktion()
    if (e.ok) { this.spiel.geaendert(); return true }
    // Beim Wischen nicht jeden Schritt melden
    if (e.grund !== 'nichts' && performance.now() - this.abgelehnt > 1500) { this.abgelehnt = performance.now(); this.spiel.melde('abgelehnt', e.grund) }
    return false
  }

  private ernte(g: Gebaeude): boolean {
    let waren: Warenmenge = {}
    const ok = this.versuche(() => { const e = ernte(this.s, g); if (e.ok) waren = e.waren; return e })
    if (ok) { this.haus(g); this.ruf.geerntet(g, waren) }
    return ok
  }

  private wischeUeber(p: Punkt) {
    const d = this.dingBei(p)
    if (!d) return
    if (this.wischen === 'giessen' && d.was === 'gebaeude' && plan(d.g).art === 'feld') { if (giesse(this.s, d.g).ok) { this.spiel.geaendert(); this.ruf.gegossen(d.g) } }
    else if (this.wischen === 'raeumen' && d.was === 'hindernis' && d.h.rest === null) this.versuche(() => raeume(this.s, d.h))
    else if (this.wischen === 'einpacken' && d.was === 'deko') { raeumeDeko(this.s, d.d.id); this.spiel.geaendert() }
  }

  private besonderes(p: Punkt): (() => void) | null {
    if (this.kraehen.some((k) => this.nah(k, p, 14)) || (this.ausreisser && this.nah(this.ausreisser.bild, p, 14))) return () => { const l = behebeStoerung(this.s, this.spiel.umgebung); this.spiel.geaendert(); if (l) this.ruf.stoerung(l) }
    if (this.fund && (this.nah(this.fund.bild, p, 14) || this.nah(this.fund.blase, p, 6))) return () => { const f = tippeFund(this.s); this.spiel.geaendert(); if (f) this.ruf.fund(f.id, f.neu, f.lohn) }
    if (this.haendler?.bilder.some((b) => this.nah(b, p, 4))) return () => this.ruf.haendler()
    // Was reif ist, geht dem Streicheln vor. In der Einführung alles, worauf der Pfeil zeigen kann.
    const g = this.hausBei(p)
    if ((g && istReif(g)) || (this.s.tutorial < EINFUEHRUNG_FERTIG && this.dingBei(p))) return null
    for (const h of this.haustiere) if (this.nah(h.tier.bild, p, 8)) return () => { h.tier.weg = []; h.tier.ruhe(3, false); zaehle(this.s, 'gestreichelt'); this.spiel.geaendert(); this.ruf.gestreichelt(h.wer, h.tier) }
    return null
  }

  tippe(p: Punkt) {
    const b = this.besonderes(p)
    if (b) { b(); return }
    const d = this.dingBei(p)
    if (d?.was === 'gebaeude') { if (!istReif(d.g) || !this.ernte(d.g)) this.ruf.gebaeude(d.g); return }
    const m = this.leute.filter((l) => this.nah(l.bild, p, 0)).sort((a, z) => z.x + z.y - a.x - a.y)[0]
    if (m) { m.weg = []; m.pause = 4; m.richtung = 1; this.ruf.bewohner(m.nr, m); return }
    if (this.nah(this.figur.bild, p, 0) && !(d && this.s.tutorial < EINFUEHRUNG_FERTIG)) { this.figur.winke(); return }
    if (d?.was === 'hindernis') { this.ruf.hindernis(d.h); return }
    if (d?.was === 'deko' && DEKO[d.d.art].gruppe !== 'weg') { this.ruf.deko(d.d); return }
    const f = weltZuFeld(p.x, p.y)
    if (!this.frei(Math.floor(f.x), Math.floor(f.y))) return
    this.figur.weg = finde(this.frei, this.figur, { x: f.x, y: f.y })
  }

  // ---------------------------------------------------------------- Bauen und Aufstellen mit Vorschau

  private groesse(was: Setzen): readonly [number, number] {
    if (was.art === 'deko') return DEKO[was.deko].groesse
    if (was.art === 'dekoVerschieben') return DEKO[was.d.art].groesse
    const p = bauplan(was.art === 'bauen' ? was.typ : was.g.typ)
    return [p.breite, p.tiefe]
  }

  private passt(was: Setzen, x: number, y: number): boolean {
    if (was.art === 'bauen') return passtHin(this.s, was.typ, x, y, undefined, this.belegt)
    if (was.art === 'verschieben') return passtHin(this.s, was.g.typ, x, y, was.g.id, this.belegt)
    const [b, t] = this.groesse(was)
    return flaecheFrei(this.s, this.gebiet, x, y, b, t, was.art === 'dekoVerschieben' ? was.d.id : undefined, this.belegt)
  }

  beginneSetzen(was: Setzen): Punkt {
    this.beendeSetzen()
    const [b, t] = this.groesse(was)
    const m = weltZuFeld(this.blick.x, this.blick.y)
    let ort = was.art === 'verschieben' ? { x: was.g.x, y: was.g.y } : was.art === 'dekoVerschieben' ? { x: was.d.x, y: was.d.y } : this.freierOrt(was, m.x - b / 2, m.y - t / 2)
    ort = { x: Math.round(ort.x), y: Math.round(ort.y) }
    const bilder: Bild[] = []
    if (was.art === 'bauen' || was.art === 'verschieben') {
      const typ = was.art === 'bauen' ? was.typ : was.g.typ
      const satz = this.bilder.haus(typ, was.art === 'bauen' ? 0 : bauphase(Math.max(1, was.g.stufe)), was.art === 'verschieben' ? this.variante(was.g) : 0)
      bilder.push(this.bild(satz.bild, 0, 0, TIEFE.geist))
      if (satz.vorn) bilder.push(this.bild(satz.vorn, 0, 0, TIEFE.geist + 1))
    } else bilder.push(this.bild(this.dekosatz(was.art === 'deko' ? was.deko : was.d.art, 0).bild, 0, 0, TIEFE.geist))
    for (const x of bilder) x.setAlpha(0.8)
    this.setzen = { was, x: ort.x, y: ort.y, bild: bilder, flaeche: this.szene.add.graphics().setDepth(TIEFE.geist - 1), passt: false, groesse: [b, t] }
    this.zeigeRaster()
    this.setzeVorschau(ort.x, ort.y)
    return feldZuWelt(ort.x + b / 2, ort.y + t / 2)
  }

  private freierOrt(was: Setzen, mx: number, my: number): Punkt {
    const n = this.spiel.felder
    let bester: Punkt = { x: Math.max(0, Math.min(n - 1, Math.round(mx))), y: Math.max(0, Math.min(n - 1, Math.round(my))) }
    let weite = Infinity
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - mx, y - my); if (d < weite && this.passt(was, x, y)) { weite = d; bester = { x, y } } }
    return bester
  }

  private zeigeRaster() {
    this.raster ??= this.szene.add.graphics().setDepth(TIEFE.raster)
    const g = this.raster.clear().lineStyle(1, 0xfffbf0, 0.38)
    const n = this.spiel.felder
    for (let i = 0; i <= n; i++) {
      const [a, b, c, d] = [feldZuWelt(i, 0), feldZuWelt(i, n), feldZuWelt(0, i), feldZuWelt(n, i)]
      g.lineBetween(a.x, a.y, b.x, b.y).lineBetween(c.x, c.y, d.x, d.y)
    }
  }

  private setzeVorschau(x: number, y: number) {
    const v = this.setzen!
    v.x = x
    v.y = y
    v.passt = this.passt(v.was, x, y)
    const w = feldZuWelt(x, y)
    const teile = v.was.art === 'bauen' || v.was.art === 'verschieben' ? this.hausstuecke(v.was) : [this.dekosatz(v.was.art === 'deko' ? v.was.deko : v.was.d.art, 0).bild]
    v.bild.forEach((b, i) => b.setPosition(w.x + teile[i]!.dx, w.y + teile[i]!.dy).setTint(v.passt ? 0xffffff : 0xffa8a0))
    const [br, ti] = v.groesse
    const ecken = [feldZuWelt(x, y), feldZuWelt(x + br, y), feldZuWelt(x + br, y + ti), feldZuWelt(x, y + ti)].map((e) => new Phaser.Math.Vector2(e.x, e.y))
    const farbe = v.passt ? 0x86b255 : 0xc43d3d
    v.flaeche.clear().fillStyle(farbe, 0.55).fillPoints(ecken, true).lineStyle(3, v.passt ? 0x3d6b3c : 0x863729, 1).strokePoints(ecken, true, true)
    // Nicht nur Farbe: Passt es nicht, liegt ein Kreuz über der Fläche
    if (!v.passt) v.flaeche.lineBetween(ecken[0]!.x, ecken[0]!.y, ecken[2]!.x, ecken[2]!.y).lineBetween(ecken[1]!.x, ecken[1]!.y, ecken[3]!.x, ecken[3]!.y)
    this.ruf.vorschau(v.passt)
  }
  private hausstuecke(was: Extract<Setzen, { art: 'bauen' | 'verschieben' }>): Stueck[] {
    const satz = was.art === 'bauen' ? this.bilder.haus(was.typ, 0, 0) : this.bilder.haus(was.g.typ, bauphase(Math.max(1, was.g.stufe)), this.variante(was.g))
    return satz.vorn ? [satz.bild, satz.vorn] : [satz.bild]
  }

  private greifeVorschau(p: Punkt): Griff | null {
    const v = this.setzen!
    const f = weltZuFeld(p.x, p.y)
    const [b, t] = v.groesse
    const drauf = (f.x >= v.x - 0.5 && f.y >= v.y - 0.5 && f.x < v.x + b + 0.5 && f.y < v.y + t + 0.5) || v.bild.some((x) => this.nah(x, p, 0))
    if (!drauf) return null
    const versatz = { x: f.x - v.x, y: f.y - v.y }
    return {
      ziehe: (q) => {
        const z = weltZuFeld(q.x, q.y)
        const [x, y] = [Math.round(z.x - versatz.x), Math.round(z.y - versatz.y)]
        if (this.setzen && (x !== this.setzen.x || y !== this.setzen.y)) this.setzeVorschau(x, y)
      },
      lass: () => {},
    }
  }

  /** Antippen beim Aufstellen holt die Vorschau an diese Stelle. */
  tippeVorschau(p: Punkt) {
    if (!this.setzen) return
    const f = weltZuFeld(p.x, p.y)
    const [b, t] = this.setzen.groesse
    this.setzeVorschau(Math.floor(f.x - (b - 1) / 2), Math.floor(f.y - (t - 1) / 2))
  }

  /** Stellt auf, was die Vorschau zeigt. Deko bleibt gewählt, solange sie noch bezahlbar ist. */
  setzeAb(): { fertig: boolean; ok: boolean; gebaeude?: Gebaeude } {
    const v = this.setzen
    if (!v) return { fertig: true, ok: false }
    const { was, x, y } = v
    if (was.art === 'deko') {
      const e = this.spiel.tu(() => stelleDeko(this.s, was.deko, this.gebiet, x, y))
      if (!e.ok) return { fertig: false, ok: false }
      this.neuBelegt()
      if (!kannDeko(this.s, was.deko).ok) { this.beendeSetzen(); return { fertig: true, ok: true } }
      // Bei Wegen und Zäunen geht es in der gleichen Richtung weiter
      const [b, t] = v.groesse
      const letzte = this.letzteDeko
      this.letzteDeko = { x, y }
      const dx = letzte && Math.abs(x - letzte.x) + Math.abs(y - letzte.y) === 1 ? x - letzte.x : b
      const dy = letzte && Math.abs(x - letzte.x) + Math.abs(y - letzte.y) === 1 ? y - letzte.y : 0
      const n = this.passt(was, x + dx, y + dy) ? { x: x + dx, y: y + dy } : this.freierOrt(was, x + dx, y + dy + (dx === 0 && dy === 0 ? t : 0))
      this.setzeVorschau(n.x, n.y)
      return { fertig: false, ok: true }
    }
    let neu: Gebaeude | undefined
    const e = this.spiel.tu((): Ergebnis => {
      if (was.art === 'bauen') { const r = baue(this.s, was.typ, x, y); if (r.ok) neu = r.gebaeude; return r }
      return was.art === 'verschieben' ? verschiebe(this.s, was.g, x, y) : verschiebeDeko(this.s, was.d.id, x, y)
    })
    if (!e.ok) return { fertig: false, ok: false }
    this.beendeSetzen()
    this.gleicheAb()
    return neu ? { fertig: true, ok: true, gebaeude: neu } : { fertig: true, ok: true }
  }
  private letzteDeko: Punkt | null = null

  beendeSetzen() {
    if (!this.setzen) return
    for (const b of this.setzen.bild) b.destroy()
    this.setzen.flaeche.destroy()
    this.setzen = null
    this.letzteDeko = null
    this.raster?.clear()
  }

  /** Mitte eines Gebäudes als Weltpunkt */
  ortVon(g: Gebaeude): Punkt { const p = plan(g); return feldZuWelt(g.x + p.breite / 2, g.y + p.tiefe / 2) }
}

const plan = (g: Gebaeude) => bauplan(g.typ)
const meiste = (g: Gebaeude): WareId => (Object.entries(g.vorrat) as [WareId, number][]).sort((a, b) => b[1] - a[1])[0]![0]
const FALTER = ['zitronenfalter', 'tagpfauenauge', 'admiral', 'schwalbenschwanz', 'kohlweissling', 'blaeuling', 'kleiner_fuchs', 'trauermantel', 'apollofalter', 'nachtpfauenauge', 'mondspinner']
export const istFalter = (id: string) => FALTER.includes(id)
const HAENDLER = { ...bewohner(4711, 3).aussehen, grundlage: 'mann' as const, bart: 'b17', frisur: 'mk1', outfit: { oberteil: 'o_weste', oberteilFarbe: 42, hose: 'h_weit', hoseFarbe: 20, schuhe: 's_stiefel', schuhFarbe: 5 } }

function blasenbild(symbol: Pixelbild): Pixelbild {
  const b = new Pixelbild(36, 42)
  for (let y = 0; y < 36; y++) for (let x = 0; x < 36; x++) {
    const ecke = Math.max(0, Math.abs(x - 17.5) + Math.abs(y - 17.5) - 30)
    if (ecke > 0) continue
    const rand = x < 2 || y < 2 || x > 33 || y > 33 || Math.abs(x - 17.5) + Math.abs(y - 17.5) > 28
    b.setze(x, y, rand ? 'umriss' : y > 31 ? 'putz' : 'putzHell')
  }
  for (let i = 0; i < 6; i++) for (let x = -6 + i; x <= 6 - i; x++) b.setze(17 + x, 34 + i, Math.abs(x) >= 5 - i ? 'umriss' : 'putz')
  b.lege(symbol, 6, 6)
  return b
}
function pfeilbild(): Pixelbild {
  const b = new Pixelbild(18, 18)
  b.lege(knopfsymbol('hoch'), -3, -3)
  return b
}
