import { feldZuWelt, type Punkt } from '../core/raster.ts'
import { istReif } from '../core/produktion.ts'
import { farmhausStufe } from '../core/land.ts'
import type { Hindernis, Spielstand } from '../core/stand.ts'
import type { GebietId } from '../data/gebiete.ts'
import { HINDERNISSE } from '../data/gebiete.ts'
import { TEXTE as T } from '../data/texte.ts'
import { portraet, symbol } from './bild.ts'
import { el, knopf } from './dom.ts'
import type { Ui } from './ui.ts'

/** Fertig oder übersprungen */
export const FERTIG = 99
type Schritt = { text: string; geschafft: (s: Spielstand) => boolean; ort?: (ui: Ui) => Punkt | null; knopf?: (ui: Ui) => string | null }

let gewaehlt: Hindernis | null = null
const zahl = (s: Spielstand, was: string) => s.zaehler[was] ?? 0
const beete = (s: Spielstand) => s.gebaeude.filter((g) => g.typ === 'getreide')
const farmhaus = (s: Spielstand) => s.gebaeude.find((g) => g.typ === 'farmhaus')!
const L = T.tutorial.schritte
/** Ein Schalter in einer offenen Tafel, sonst der Hauptknopf, der dorthin führt */
const weg = (tafel: string, ziel: string, haupt: string) => (ui: Ui) => (ui.tafeln.offen === tafel ? ziel : ui.tafeln.offen ? null : `[data-knopf="${haupt}"]`)

/** Die Schritte der Einführung. Nummer 0 ist die Charaktererstellung. */
const SCHRITTE: readonly Schritt[] = [
  {
    text: L.raeumen, geschafft: (s) => zahl(s, 'geraeumt') > 0 || s.hindernisse.farm.some((h) => h.rest !== null),
    ort: (ui) => {
      const a = ui.karte.ansicht
      const mitte = (h: Hindernis) => feldZuWelt(h.x + HINDERNISSE[h.art].groesse / 2, h.y + HINDERNISSE[h.art].groesse / 2)
      const weit = (h: Hindernis) => Math.hypot(mitte(h).x - a.x, mitte(h).y - a.y - 60)
      // Einmal ausgesucht bleibt es dabei, sonst spränge der Pfeil beim Verschieben der Karte
      if (!gewaehlt || gewaehlt.rest !== null || !ui.s.hindernisse.farm.includes(gewaehlt)) gewaehlt = ui.s.hindernisse.farm.filter((x) => (x.art === 'busch' || x.art === 'baum') && x.rest === null).sort((p, q) => weit(p) - weit(q))[0] ?? null
      return gewaehlt ? { x: mitte(gewaehlt).x, y: mitte(gewaehlt).y - (gewaehlt.art === 'baum' ? 74 : 24) } : null
    },
  },
  { text: L.ernten, geschafft: (s) => zahl(s, 'geerntet') > 0, ort: (ui) => { const g = beete(ui.s).find(istReif) ?? beete(ui.s)[0]; return g ? { x: ui.karte.welt.ortVon(g).x, y: ui.karte.welt.ortVon(g).y - 30 } : null } },
  { text: L.verkaufen, geschafft: (s) => zahl(s, 'verkauft') > 0, knopf: weg('lager', '[data-ware="weizen"]', 'lager') },
  { text: L.bauen, geschafft: (s) => beete(s).length > 1, knopf: weg('bauen', '[data-bau="getreide"]', 'bauen') },
  { text: L.ausbauen, geschafft: (s) => farmhausStufe(s) > 1 || farmhaus(s).bau !== null },
]

/** Führt durch die ersten Minuten und stellt neue Gebiete vor. Nichts davon ist Pflicht. */
export class Lehrer {
  private readonly ui: Ui
  private readonly heim: HTMLElement
  private auffrischer: (() => void)[] = []
  private readonly pfeil = el('div', { klasse: 'zeiger', merkmale: { 'aria-hidden': 'true', hidden: true } }, el('div', {}, symbol('runter', 2)))
  /** Noch einmal ansehen: blättert mit „Weiter“, egal was schon geschafft ist */
  private nochmal = 0
  private blatt = 0
  private kennung = ''
  private gezeigt = 0

  constructor(heim: HTMLElement, ui: Ui) { this.heim = heim; this.ui = ui; heim.append(this.pfeil) }

  private get schritt(): number { return this.nochmal || this.ui.s.tutorial }

  wiederhole() { this.nochmal = 1; this.ui.s.gesehen = this.ui.s.gesehen.filter((g) => !(g in T.gebiete)); this.ui.tafeln.schliesse(); this.frisch() }

  private weiter() {
    if (this.nochmal) this.nochmal = this.nochmal > SCHRITTE.length ? 0 : this.nochmal + 1
    else this.ui.s.tutorial = this.ui.s.tutorial > SCHRITTE.length ? FERTIG : this.ui.s.tutorial + 1
    this.ui.spiel.geaendert()
    this.frisch()
  }

  /** Prüft mehrmals je Sekunde, ob der Schritt geschafft ist. */
  frisch() {
    const { s } = this.ui
    if (!this.nochmal && s.tutorial > 0) while (s.tutorial <= SCHRITTE.length && SCHRITTE[s.tutorial - 1]!.geschafft(s)) { s.tutorial++; this.ui.klang('erfolg') }
    const n = this.schritt
    const lernt = n > 0 && n <= SCHRITTE.length + 1
    const ort = this.ui.spiel.ort
    const seiten = !lernt && s.tutorial > 0 && ort in T.gebiete && !s.gesehen.includes(ort) ? T.gebiete[ort as Exclude<GebietId, 'farm'>] : null
    const kennung = lernt ? `t${n}${this.nochmal ? 'w' : ''}` : seiten ? `${ort}${this.blatt}` : ''
    if (kennung !== this.kennung) {
      this.kennung = kennung
      this.heim.querySelector('.lehrer')?.remove()
      this.auffrischer = []
      if (!seiten) this.blatt = 0
      if (lernt) this.zeige(n > SCHRITTE.length ? L.fertig : n === 1 ? `${T.tutorial.start(s.namen.figur)} ${L.raeumen}` : SCHRITTE[n - 1]!.text, n > SCHRITTE.length ? T.tutorial.verstanden : this.nochmal ? T.weiterKnopf : null, () => this.weiter(), n <= SCHRITTE.length ? () => { if (this.nochmal) this.nochmal = 0; else s.tutorial = FERTIG; this.ui.spiel.geaendert(); this.frisch() } : null, n > SCHRITTE.length ? '' : `${n}/${SCHRITTE.length}`)
      else if (seiten) {
        const letzte = this.blatt >= seiten.length - 1
        const zu = () => { s.gesehen.push(ort); this.blatt = 0; this.ui.spiel.geaendert(); this.frisch() }
        this.zeige(seiten[this.blatt]!, letzte ? T.tutorial.verstanden : T.weiterKnopf, letzte ? zu : () => { this.blatt++; this.frisch() }, letzte ? null : zu, `${this.blatt + 1}/${seiten.length}`)
      }
    }
    for (const f of this.auffrischer) f()
    // Liegt das Ziel außerhalb oder unter der Tafel, fährt die Karte einmal hin
    if (lernt && !this.nochmal && this.gezeigt !== n && ort === 'farm' && !this.ui.tafeln.offen) {
      this.gezeigt = n
      const p = SCHRITTE[n - 1]?.ort?.(this.ui)
      const b = p && this.ui.karte.zuBild(p)
      const hoch = innerWidth < innerHeight
      const frei = hoch ? { links: 60, rechts: 110, oben: 250, unten: 200 } : { links: 130, rechts: 160, oben: 90, unten: 190 }
      if (p && b && (b.x < frei.links || b.x > innerWidth - frei.rechts || b.y < frei.oben || b.y > innerHeight - frei.unten)) this.ui.karte.schaue(p, hoch ? -50 : 40)
    }
  }

  private zeige(text: string, weiter: string | null, tu: () => void, ueberspringen: (() => void) | null, stand: string) {
    this.heim.append(el('section', { klasse: 'lehrer', merkmale: { 'aria-live': 'polite', 'aria-label': T.tutorial.name } },
      portraet(this.ui.s.figur, 'kopf'), el('p', {}, text),
      el('div', { klasse: 'zeile' }, el('span', { klasse: 'leise wachs' }, stand), ueberspringen ? knopf(T.tutorial.ueberspringen, ueberspringen, { klasse: 'klein' }) : null, weiter ? knopf(weiter, tu, { klasse: 'haupt klein' }) : null)))
  }

  /** Der hüpfende Pfeil folgt Karte und Knöpfen, einmal je Bild. */
  bewege() {
    const n = this.ui.s.tutorial
    const sch = this.nochmal || n < 1 || n > SCHRITTE.length ? null : SCHRITTE[n - 1]!
    let p: Punkt | null = null
    if (sch && !document.body.classList.contains('modus') && !document.querySelector('dialog[open]')) {
      if (sch.knopf) {
        const ziel = sch.knopf(this.ui)
        const r = ziel ? document.querySelector(ziel)?.getBoundingClientRect() : null
        if (r && r.width > 0 && r.top < innerHeight && r.bottom > 0) p = { x: r.left + r.width / 2, y: r.top + 6 }
      } else if (sch.ort && this.ui.spiel.ort === 'farm' && !this.ui.tafeln.offen) { const w = sch.ort(this.ui); if (w) p = this.ui.karte.zuBild(w) }
    }
    this.pfeil.hidden = !p
    if (p) this.pfeil.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`
  }
}
