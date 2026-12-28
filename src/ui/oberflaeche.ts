import type Phaser from 'phaser'
import { raeume, raeumeDeko, type Ergebnis } from '../core/aktionen.ts'
import type { Meldung } from '../core/ablauf.ts'
import { istVollendet, type Lohn, type Stoerungslohn } from '../core/belohnung.ts'
import { bauphase } from '../core/formeln.ts'
import { lage, type Lage } from '../core/produktion.ts'
import type { Punkt } from '../core/raster.ts'
import { EINFUEHRUNG_FERTIG, type Dekostueck, type Gebaeude, type Hindernis, type MinispielId, type Warenmenge } from '../core/stand.ts'
import { ALBUM, type AlbumId } from '../data/album.ts'
import { DEKO } from '../data/deko.ts'
import { bauplan } from '../data/gebaeude.ts'
import { GEBIETE, HINDERNISSE, WACHSTUM_BEI, type GebietId } from '../data/gebiete.ts'
import { stimmungFuer } from '../data/musik.ts'
import { TEXTE as T } from '../data/texte.ts'
import { LAGER, type WareId } from '../data/waren.ts'
import { BILD_FERTIG, GEZEICHNET, type Karte } from '../scenes/karte.ts'
import type { Rueckrufe, Setzen, Wischen } from '../scenes/welt.ts'
import type { Spiel } from '../spiel.ts'
import { Ton } from '../ton/ton.ts'
import { legeRahmen } from './aussehen.ts'
import { bautafel } from './bauen.ts'
import { albumbild, deko, haus, symbol, ware } from './bild.ts'
import { bereich, el, knopf, mitSammler, type Kind } from './dom.ts'
import { einstellungstafel, ERINNERN_NACH } from './einstellungen.ts'
import { figurwahl } from './figur.ts'
import { dauer, dezimal, zahl } from './format.ts'
import { gebaeudetafel } from './gebaeude.ts'
import { haendlertafel, schneidertafel } from './haendler.ts'
import { lagertafel } from './lager.ts'
import { Lehrer } from './lehrer.ts'
import { leisten } from './leiste.ts'
import { albumtafel, mehrtafel } from './mehr.ts'
import { Meldungen } from './meldungen.ts'
import { personentafel, rathaustafel } from './rathaus.ts'
import { Schilder } from './schilder.ts'
import { spieleMinispiel } from './spiele.ts'
import { allesVerdeckt, beiFensterwechsel, dialog, oberstes, Tafeln } from './tafel.ts'
import { oeffneUebersicht } from './uebersicht.ts'
import { kostenzeile, lohntext, type Klang, type Ui } from './ui.ts'
import { zieletafel } from './ziele.ts'

const TAKT_MS = 250
const TAG = 86_400_000
/** Bilder je Sekunde im Energiesparmodus */
const SPARBILDER = 20

/** Hält Menüs, Meldungen, Ton und Karte zusammen. */
export class Oberflaeche implements Ui {
  readonly spiel: Spiel
  readonly karte: Karte
  readonly tafeln: Tafeln
  private readonly heim: HTMLElement
  private readonly meldungen: Meldungen
  private readonly schilder: Schilder
  private readonly ton = new Ton()
  private lehrer!: Lehrer
  private leistenfrisch: (() => void)[] = []
  private modusfrisch: (() => void)[] = []
  private leiste: HTMLElement | null = null
  private gerechnet: Lage | null = null
  private readonly vorhang = el('div', { klasse: 'vorhang', merkmale: { role: 'status' } }, T.laedt)
  /** Gebiete, in denen etwas fertig wurde, seit man zuletzt dort war */
  private readonly frischFertig = new Set<GebietId>()
  private angekommen: (() => void)[] = []
  private bereit = false
  private erinnert = false

  constructor(heim: HTMLElement, spiel: Spiel, karte: Karte) {
    this.heim = heim
    this.spiel = spiel
    this.karte = karte
    legeRahmen()
    heim.append(this.vorhang)
    this.schilder = new Schilder(heim, spiel, karte)
    this.meldungen = new Meldungen(heim)
    this.tafeln = new Tafeln(heim)
    const ziehtUm = beiFensterwechsel.f
    beiFensterwechsel.f = () => { ziehtUm(); this.ruheKarte() }
    this.tafeln.beiWechsel = () => { this.karte.gesperrt = this.tafeln.offen !== null; document.body.classList.toggle('tafel-offen', this.tafeln.offen !== null); this.frisch() }
  }

  get s() { return this.spiel.s }
  lage() { return (this.gerechnet ??= lage(this.s)) }

  /** Rückrufe für die Karte. Sie werden schon gebraucht, bevor die Szene fertig ist. */
  readonly ruf: Rueckrufe = {
    gebaeude: (g) => this.oeffneGebaeude(g),
    hindernis: (h) => this.tafeln.oeffne(this.hindernistafel(h)),
    deko: (d) => this.tafeln.oeffne(this.dekotafel(d)),
    haendler: () => this.tafeln.oeffne(haendlertafel(this)),
    bewohner: (nr) => this.tafeln.oeffne(personentafel(this, nr)),
    geerntet: (g, waren) => this.geerntet(g, waren),
    gegossen: (g) => { this.klang('giessen'); this.schilder.steige(this.karte.welt.ortVon(g), symbol('regen')) },
    gestreichelt: (wer, ort) => { this.klang('tier'); this.schilder.steige({ x: ort.x, y: ort.y - 26 }, symbol('herz')); this.melde(T.meldung.gestreichelt(this.s[wer].name), symbol('herz')) },
    stoerung: (l) => this.stoerungBehoben(l),
    fund: (id, neu, lohn) => this.gefunden(id, neu, lohn),
    vorschau: () => { for (const f of this.modusfrisch) f() },
  }

  /** Wird aufgerufen, sobald die Szene läuft. */
  beginne(phaser: Phaser.Game) {
    this.leiste = el('div', { klasse: 'leisten' }, mitSammler(this.leistenfrisch, () => leisten(this, { rathaus: () => this.oeffneRathaus(), ziele: () => this.tafeln.oeffne(zieletafel(this, () => this.oeffneRathaus())), mehr: () => this.tafeln.oeffne(mehrtafel(this, () => this.einstellungen())) })))
    this.heim.prepend(this.leiste)
    this.lehrer = new Lehrer(this.heim, this)
    this.wendeAn()

    phaser.events.on(GEZEICHNET, () => { this.vorhang.classList.add('weg'); this.bereit = true; for (const f of this.angekommen.splice(0)) f(); this.ruheKarte() })
    phaser.events.on(BILD_FERTIG, () => { this.schilder.bewege(); this.lehrer.bewege() })
    const { spiel } = this
    spiel.an('geaendert', () => { this.karte.welt?.gleicheAb(); this.frisch() })
    spiel.an('abgelehnt', (grund) => { if (grund === 'nichts') return; this.melde(T.grund[grund], symbol('kreuz')); this.klang('fehler') })
    spiel.an('meldung', (m) => this.meldung(m))
    spiel.an('einstellungen', () => this.wendeAn())
    spiel.an('stand', () => { this.beendeModus(); this.schilder.leere(); this.zieheZu(T.laedt); this.karte.neu(true); this.frisch() })
    spiel.an('ort', () => { this.schilder.leere(); this.zieheZu(T.unterwegs); this.karte.neu() })
    spiel.an('zurueck', () => void this.willkommen())
    spiel.an('speicherfehler', () => this.melde(T.meldung.speicherfehler, symbol('kreuz')))
    spiel.an('gesperrt', () => void this.zeigeGesperrt())

    setInterval(() => { spiel.tick(); this.frisch() }, TAKT_MS)
    this.lausche()
    void this.eroeffne()
  }

  /** Reihenfolge am Anfang: Ton, Figur, dann das Spiel. */
  private async eroeffne() {
    await this.wennBereit()
    if (!this.spiel.einstellungen.gefragt) {
      const ton = await dialog({ titel: T.ton.titel, inhalt: el('p', { klasse: 'mitte' }, T.ton.text), knoepfe: [{ text: T.ton.nein }, { text: [symbol('note'), T.ton.ja], klasse: 'haupt' }], esc: 0 })
      this.spiel.setzeEinstellung('gefragt', true)
      this.spiel.setzeEinstellung('musik', ton === 1)
      this.spiel.setzeEinstellung('effekte', ton === 1)
      this.ton.beruehrt()
    }
    if (this.s.tutorial === 0) {
      await figurwahl(this, 'neu')
      this.s.tutorial = 1
      this.karte.welt.gleicheAb()
      await this.spiel.speichere()
    }
    await this.willkommen()
    this.frisch()
  }
  private wennBereit() { return this.bereit ? Promise.resolve() : new Promise<void>((f) => { this.angekommen.push(f) }) }

  private wendeAn() {
    const { musik, effekte, gross, sparen } = this.spiel.einstellungen
    this.ton.setze(musik, effekte)
    document.documentElement.classList.toggle('gross', gross)
    const { loop } = this.karte.game
    const grenze = sparen ? SPARBILDER : 0
    if (loop.fpsLimit !== grenze) loop.setFPSLimit(grenze)
  }

  private lausche() {
    const { spiel } = this
    window.addEventListener('pointerdown', () => this.ton.beruehrt(), { capture: true })
    window.addEventListener('keydown', (e) => { this.ton.beruehrt(); if (e.key === 'Escape' && !oberstes()) { if (this.karte.welt?.setzen || this.karte.welt?.wischen) this.beendeModus(); else if (this.tafeln.offen) this.tafeln.zurueck() } })
    document.addEventListener('click', (e) => { if ((e.target as Element).closest?.('button')) this.klang('knopf') }, { capture: true })
    const sicht = () => { const weg = document.visibilityState === 'hidden'; this.ton.ruhe(weg); if (weg) spiel.pause(); else spiel.weiter() }
    document.addEventListener('visibilitychange', sicht)
    window.addEventListener('pagehide', () => spiel.pause())
    window.addEventListener('pageshow', () => { if (document.visibilityState === 'visible') spiel.weiter() })

    // Zwei offene Fenster würden sich gegenseitig den Stand überschreiben. Das neue übernimmt, das alte ruht.
    if (typeof BroadcastChannel === 'function') {
      const funk = new BroadcastChannel('pixelacker')
      funk.onmessage = async (e: MessageEvent<string>) => { if (e.data === 'neu') { await spiel.uebergib(); funk.postMessage('frei') } }
    }
  }

  private async zeigeGesperrt() {
    this.tafeln.schliesse()
    await dialog({ titel: T.gesperrt.titel, inhalt: el('p', { klasse: 'mitte' }, T.gesperrt.text), knoepfe: [{ text: T.gesperrt.knopf, klasse: 'haupt' }] })
    location.reload()
  }

  // ---------------------------------------------------------------- Auffrischen

  private frisch() {
    this.gerechnet = null
    for (const f of this.leistenfrisch) f()
    this.tafeln.frisch()
    for (const f of this.modusfrisch) f()
    if (!this.bereit) return
    this.lehrer.frisch()
    this.ton.musik(stimmungFuer(this.spiel.ort, this.spiel.umgebung.tageszeit))
    this.ton.regen(this.spiel.jahreszeit === 'winter' ? 0 : this.karte.himmel?.niederschlag ?? 0)
    if (!this.s.fertigGefeiert && istVollendet(this.s)) void this.feiere()
    if (!this.erinnert && this.s.tutorial >= EINFUEHRUNG_FERTIG && Date.now() - this.s.letzteSicherung > ERINNERN_NACH && !oberstes()) void this.erinnere()
  }

  /** Unter einem Menü, das alles verdeckt, muss die Karte nicht weiterzeichnen. */
  private ruheKarte() {
    const game = this.karte.game as Phaser.Game | undefined
    if (!game) return
    const verdeckt = this.bereit && allesVerdeckt() && this.karte.welt.fertigGezeichnet
    if (verdeckt && !game.isPaused) game.pause()
    else if (!verdeckt && game.isPaused) game.resume()
  }

  private zieheZu(text: string) { this.bereit = false; this.vorhang.textContent = text; this.vorhang.classList.remove('weg') }

  // ---------------------------------------------------------------- Ui für die Menüs

  tu<E extends Ergebnis>(aktion: () => E): E { return this.spiel.tu(aktion) }
  melde(text: string, bild?: Kind) { this.meldungen.zeige(text, bild) }
  klang(k: Klang) { this.ton.klang(k) }

  async reise(ort: GebietId) {
    this.tafeln.schliesse()
    this.beendeModus()
    this.frischFertig.delete(ort)
    if (ort === this.spiel.ort) return
    this.spiel.reiseNach(ort)
    await this.wennBereit()
  }

  async zeige(g: Gebaeude) {
    await this.reise(g.gebiet)
    this.blicke(this.karte.welt.ortVon(g))
  }

  /** Rückt einen Ort in den Teil der Karte, den keine Tafel verdeckt. */
  private blicke(p: Punkt) {
    const k = this.tafeln.kasten
    const quer = innerWidth >= innerHeight
    this.karte.schaue(p, k && !quer ? k.height / 2 - 20 : 0, k && quer ? k.width / 2 : 0)
  }

  oeffneGebaeude(g: Gebaeude, darueber = false) {
    this.tafeln.oeffne(gebaeudetafel(this, g.id, { rathaus: () => this.oeffneRathaus(true), album: () => this.tafeln.oeffne(albumtafel(this), true), schneider: () => this.tafeln.oeffne(schneidertafel(this), true) }), darueber)
    if (g.gebiet === this.spiel.ort) this.blicke(this.karte.welt.ortVon(g))
  }
  private oeffneRathaus(darueber = false) { this.tafeln.oeffne(rathaustafel(this), darueber) }
  oeffneLager() { this.tafeln.oeffne(lagertafel(this)) }
  oeffneBauen(mitDeko = false) { this.tafeln.oeffne(bautafel(this, mitDeko)) }
  oeffneFigur(art: 'figur' | 'friseur') { void figurwahl(this, art).then(() => { this.karte.welt.gleicheAb(); this.frisch() }) }
  oeffneUebersicht() { this.tafeln.schliesse(); this.beendeModus(); oeffneUebersicht(this, this.frischFertig) }
  spiele(art: MinispielId) { this.tafeln.schliesse(); spieleMinispiel(this, art) }
  private einstellungen() { return einstellungstafel(this, { tutorial: () => this.lehrer.wiederhole(), ton: () => { this.ton.beruehrt() } }) }

  // ---------------------------------------------------------------- Aufstellen und Wischen

  setze(was: Setzen) {
    this.tafeln.schliesse()
    this.beendeModus()
    const ort = this.karte.welt.beginneSetzen(was)
    const M = T.modus
    const name = was.art === 'bauen' ? bauplan(was.typ).name : was.art === 'verschieben' ? bauplan(was.g.typ).name : DEKO[was.art === 'deko' ? was.deko : was.d.art].name
    const passt = () => this.karte.welt.setzen?.passt ?? false
    this.modusleiste(M.setzen(name), () => [
      bereich(() => (passt() ? 1 : 0), () => el('span', { klasse: `passt ${passt() ? '' : 'nein'}` }, symbol(passt() ? 'haken' : 'kreuz'), passt() ? M.passt : M.passtNicht), 'passtfeld'),
      knopf(was.art === 'deko' ? T.fertig : T.abbrechen, () => this.beendeModus()),
      knopf(was.art === 'bauen' ? M.hierBauen : was.art === 'deko' ? M.aufstellen : M.hierhin, () => {
        const e = this.karte.welt.setzeAb()
        if (!e.ok) { if (!passt()) { this.melde(T.grund.platz, symbol('kreuz')); this.klang('fehler') } return }
        this.klang('bau')
        if (e.fertig) this.beendeModus()
      }, { klasse: 'haupt', aus: () => !passt() }),
    ])
    this.karte.schaue(ort, 40)
  }

  wische(was: Wischen | null) {
    this.tafeln.schliesse()
    this.beendeModus()
    if (!was) return
    this.karte.welt.wischen = was
    this.modusleiste(T.modus[was], () => [knopf(T.fertig, () => this.beendeModus(), { klasse: 'haupt' })])
  }

  /** Die Knöpfe entstehen erst hier drin, damit sie beim Auffrischen mit dabei sind. */
  private modusleiste(text: string, knoepfe: () => Kind) {
    this.modusfrisch = []
    document.body.classList.add('modus')
    this.heim.append(mitSammler(this.modusfrisch, () => el('div', { klasse: 'modus-leiste', merkmale: { role: 'group', 'aria-label': text } }, el('p', {}, text), el('div', { klasse: 'zeile' }, knoepfe()))))
    this.heim.querySelector<HTMLElement>('.modus-leiste .haupt')?.focus({ preventScroll: true })
  }

  private beendeModus() {
    this.modusfrisch = []
    this.heim.querySelector('.modus-leiste')?.remove()
    document.body.classList.remove('modus')
    if (!this.karte.welt) return
    this.karte.welt.beendeSetzen()
    this.karte.welt.wischen = null
  }

  // ---------------------------------------------------------------- Kleine Tafeln

  private hindernistafel(h: Hindernis) {
    const H = T.hindernis
    const p = HINDERNISSE[h.art]
    const ertrag = (['holz', 'stein'] as const).filter((w) => p[w] > 0)
    return {
      id: 'hindernis', klein: true, titel: () => p.name,
      inhalt: () => bereich(() => (h.rest === null ? 0 : 1), () => (h.rest !== null ? el('p', { klasse: 'zeile' }, symbol('uhr'), H.laeuft) : el('div', { klasse: 'stapel' },
        el('div', { klasse: 'zeile um' }, el('span', {}, `${H.bringt} `), ertrag.map((w) => el('span', { klasse: 'preis' }, ware(w), `+${p[w]}`))),
        kostenzeile(this, { muenzen: p.muenzen, holz: 0, stein: 0, barren: 0 }, p.dauer),
        el('div', { klasse: 'zeile um' }, knopf(H.mehrere, () => this.wische('raeumen'), { klasse: 'wachs' }), knopf([symbol('blatt'), H.raeumen], () => { if (this.tu(() => raeume(this.s, h)).ok) { this.klang('hacken'); this.tafeln.schliesse() } }, { klasse: 'haupt wachs', aus: () => this.s.muenzen < p.muenzen }))))),
    }
  }

  private dekotafel(d: Dekostueck) {
    const D = T.dekoteil
    return {
      id: 'deko', klein: true, titel: () => DEKO[d.art].name,
      inhalt: () => el('div', { klasse: 'zeile' }, el('div', { klasse: 'bildplatz' }, deko(d.art)), el('div', { klasse: 'stapel wachs' },
        el('p', { klasse: 'zeile leise' }, symbol('herz'), D.charme(dezimal(DEKO[d.art].charme))),
        el('div', { klasse: 'zeile um' }, knopf([symbol('verschieben'), D.verschieben], () => this.setze({ art: 'dekoVerschieben', d }), { klasse: 'wachs' }), knopf(D.einpacken, () => { raeumeDeko(this.s, d.id); this.spiel.geaendert(); this.tafeln.schliesse() }, { klasse: 'wachs' })))),
    }
  }

  // ---------------------------------------------------------------- Was auf der Karte passiert

  private geerntet(g: Gebaeude, waren: Warenmenge) {
    this.klang('ernte')
    const o = this.karte.welt.ortVon(g)
    ;(Object.entries(waren) as [WareId, number][]).slice(0, 3).forEach(([w, n], i) => this.schilder.steige({ x: o.x, y: o.y - 30 - i * 30 }, [ware(w), `+${zahl(n)}`]))
  }

  private stoerungBehoben(l: Stoerungslohn) {
    this.klang(l.art === 'fund' ? 'funkeln' : 'muenzen')
    if (l.art === 'fund') this.gefunden(l.id, l.neu, l.lohn)
    else if (l.art === 'bonus') this.melde(T.lohn.bonus, symbol('stern'))
    else this.melde(T.lohn.muenzen(zahl(l.muenzen)), symbol('muenze'))
  }

  private gefunden(id: AlbumId, neu: boolean, lohn: Lohn) {
    this.klang(neu ? 'erfolg' : 'funkeln')
    this.melde([`${neu ? T.album.neu : T.album.wieder}: ${ALBUM[id].name}`, lohntext(lohn)].filter(Boolean).join('. '), albumbild(id, false))
  }

  private gebaeude(id: number) { return this.s.gebaeude.find((g) => g.id === id) }

  private meldung(m: Meldung) {
    const M = T.meldung
    if (m.art === 'fertig') {
      const g = this.gebaeude(m.gebaeude)
      if (!g) return
      const { typ, gebiet } = g
      this.klang('bau')
      this.melde(M.fertig(bauplan(typ).name, m.stufe), symbol('haken'))
      if (gebiet !== this.spiel.ort) this.frischFertig.add(gebiet)
      if (typ === 'farmhaus') { this.klang('erfolg'); if ((WACHSTUM_BEI as readonly number[]).includes(m.stufe)) this.melde(M.landNeu, symbol('karte')) }
    } else if (m.art === 'geraeumt') { if (m.gebiet === this.spiel.ort) this.klang('hacken') } else if (m.art === 'gebiet') { this.klang('erfolg'); this.melde(T.uebersicht.offen(GEBIETE[m.gebiet].name), symbol('karte')); this.frischFertig.add(m.gebiet) } else if (m.art === 'haendler') this.melde(T.haendler.da, symbol('haendler'))
    else if (m.art === 'stoerung') { if (this.s.stoerung) this.melde(this.s.stoerung.art === 'kraehen' ? M.kraehen : M.ausreisser, symbol(this.s.stoerung.art === 'kraehen' ? 'kraehe' : 'futter')) } else if (m.art === 'fund') this.melde(M.fund, symbol('auge'))
    else if (m.art === 'nachwuchs') this.melde(m.neu ? `${M.nachwuchs} ${T.album.neu}` : M.nachwuchs, symbol('herz'))
    this.karte.welt?.gleicheAb()
  }

  private async willkommen() {
    const r = this.spiel.rueckkehr
    this.spiel.rueckkehr = null
    if (!r) return
    await this.wennBereit()
    const W = T.rueckkehr
    for (const g of r.gebiete) this.frischFertig.add(g)
    const fertig = r.fertig.flatMap(({ gebaeude, stufe }) => { const g = this.gebaeude(gebaeude); return g ? [{ g, stufe }] : [] })
    for (const { g } of fertig) if (g.gebiet !== this.spiel.ort) this.frischFertig.add(g.gebiet)
    const waren = (Object.entries(r.waren) as [WareId, number][]).filter(([, n]) => n >= 1).sort((a, b) => b[1] - a[1])
    const inhalt: Kind = [
      el('p', { klasse: 'mitte' }, W.weg(dauer(r.sekunden))),
      r.muenzen >= 1 ? el('p', { klasse: 'zeile weit' }, W.muenzen, el('span', { klasse: 'preis' }, symbol('muenze'), `+${zahl(r.muenzen)}`)) : null,
      fertig.length || r.gebiete.length ? el('div', {}, el('h3', {}, W.fertig), el('div', { klasse: 'stapel eng' }, r.gebiete.map((g) => el('p', { klasse: 'zeile' }, symbol('karte'), T.uebersicht.offen(GEBIETE[g].name))), fertig.slice(0, 12).map(({ g, stufe }) => el('p', { klasse: 'zeile' }, el('span', { klasse: 'bildplatz winzig' }, haus(g.typ, bauphase(stufe))), T.meldung.fertig(bauplan(g.typ).name, stufe))))) : null,
      waren.length ? el('div', {}, el('h3', {}, W.waren), el('div', { klasse: 'preise' }, waren.map(([w, n]) => el('span', { klasse: 'preis' }, ware(w, 1, w), `+${zahl(n)}`)))) : null,
      r.vollesLager.length ? el('p', { klasse: 'zeile' }, symbol('lager'), el('strong', {}, `${W.voll}: `), r.vollesLager.map((a) => LAGER[a].name).join(', ')) : null,
      !waren.length && r.muenzen < 1 && !fertig.length ? el('p', { klasse: 'mitte leise' }, W.wenig) : null,
    ]
    await dialog({ titel: W.titel, klasse: 'rueckkehr', inhalt, knoepfe: [{ text: W.knopf, klasse: 'haupt' }], esc: 0 })
  }

  private async feiere() {
    this.s.fertigGefeiert = true
    this.spiel.geaendert()
    this.klang('erfolg')
    await dialog({ titel: T.feier.titel, klasse: 'feier', inhalt: [el('div', { klasse: 'mitte' }, symbol('stern', 3)), el('p', { klasse: 'mitte' }, T.feier.text(this.s.namen.farm, this.s.namen.dorf))], knoepfe: [{ text: T.feier.knopf, klasse: 'haupt' }], esc: 0 })
  }

  private async erinnere() {
    this.erinnert = true
    const jetzt = await dialog({ titel: T.einstellungen.sichern, inhalt: el('p', { klasse: 'mitte' }, T.erinnerung.text), knoepfe: [{ text: T.spaeter }, { text: T.erinnerung.knopf, klasse: 'haupt' }], esc: 0 })
    // „Später“ heißt: morgen noch einmal
    if (jetzt === 0) this.s.letzteSicherung = Date.now() - ERINNERN_NACH + TAG
    else this.tafeln.oeffne(this.einstellungen())
  }
}
