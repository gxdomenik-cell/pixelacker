import { TEXTE } from '../data/texte.ts'
import { bereich, el, kennung, knopf, knoten, mitSammler, type Kind } from './dom.ts'
import { symbol } from './bild.ts'

export interface Tafelwunsch {
  id: string
  titel: () => string
  inhalt: () => Kind
  /** Nur so hoch wie nötig, etwa für einen Busch oder einen Nachbarn */
  klein?: boolean
  beimSchliessen?: () => void
}

/** Holztafeln: immer nur eine offen, darunterliegende merkt sie sich für „Zurück“. Hochkant von unten, quer an der Seite. */
export class Tafeln {
  private readonly heim: HTMLElement
  private stapel: Tafelwunsch[] = []
  private element: HTMLElement | null = null
  private auffrischer: (() => void)[] = []
  private ausgeloest: Element | null = null
  /** Bescheid bei jedem Öffnen und Schließen */
  beiWechsel: () => void = () => {}

  constructor(heim: HTMLElement) { this.heim = heim }

  get offen(): string | null { return this.stapel.at(-1)?.id ?? null }
  get wurzel(): string | null { return this.stapel[0]?.id ?? null }
  get kasten(): DOMRect | null { return this.element?.getBoundingClientRect() ?? null }

  /** Öffnet eine Tafel. Mit `darueber` führt „Zurück“ zur vorherigen. */
  oeffne(t: Tafelwunsch, darueber = false) {
    if (!this.element) this.ausgeloest = document.activeElement
    if (darueber) this.stapel.push(t)
    else { const alt = this.stapel; this.stapel = [t]; for (const a of alt) a.beimSchliessen?.() }
    this.baue()
  }

  zurueck() {
    const weg = this.stapel.pop()
    if (this.stapel.length === 0) this.entferne()
    else this.baue()
    weg?.beimSchliessen?.()
  }

  schliesse() {
    if (this.stapel.length === 0) return
    const alt = this.stapel
    this.stapel = []
    this.entferne()
    for (const a of alt) a.beimSchliessen?.()
  }

  frisch() { for (const f of [...this.auffrischer]) f() }

  private entferne() {
    this.element?.remove()
    this.element = null
    this.auffrischer = []
    if (this.ausgeloest instanceof HTMLElement && this.ausgeloest.isConnected) this.ausgeloest.focus({ preventScroll: true })
    this.ausgeloest = null
    this.beiWechsel()
  }

  private baue() {
    const t = this.stapel.at(-1)!
    const war = this.element !== null
    this.element?.remove()
    this.auffrischer = []
    const titel = kennung('titel')
    this.element = mitSammler(this.auffrischer, () => {
      const kopf = el('header', { klasse: 'tafel-kopf' },
        this.stapel.length > 1 ? knopf(symbol('links'), () => this.zurueck(), { klasse: 'rund', name: TEXTE.zurueck }) : null,
        el('h2', { merkmale: { id: titel, tabindex: -1 } }, t.titel),
        knopf(symbol('kreuz'), () => this.schliesse(), { klasse: 'rund zu', name: TEXTE.schliessen }))
      return el('section', { klasse: `tafel ${t.klein ? 'klein' : ''} ${war ? 'da' : ''}`, merkmale: { role: 'dialog', 'aria-labelledby': titel, 'data-tafel': t.id } }, kopf, el('div', { klasse: 'tafel-inhalt' }, t.inhalt()))
    })
    this.heim.append(this.element)
    this.element.querySelector<HTMLElement>('h2')!.focus({ preventScroll: true })
    this.beiWechsel()
  }
}

export interface Dialogwunsch {
  titel: string
  inhalt: Kind
  knoepfe: readonly { text: Kind; klasse?: string; tu?: () => void }[]
  /** Schließt sich mit Esc und zählt dann wie dieser Knopf */
  esc?: number
  klasse?: string
}

const offen: HTMLDialogElement[] = []
/** Das oberste offene Fenster, dorthin wandern auch die Meldungen */
export const oberstes = () => offen.at(-1) ?? null
/** Verdeckt gerade ein Fenster den ganzen Bildschirm? */
export const allesVerdeckt = () => offen.some((d) => d.classList.contains('vollbild'))
export let beiFensterwechsel: { f: () => void } = { f: () => {} }

/** Zeigt ein Fenster über allem. Der Browser hält die Tastatur darin fest. */
export function fenster(klasse: string, titel: string, inhalt: Kind, beimEsc: () => void): { zu: () => void; element: HTMLDialogElement } {
  const d = el('dialog', { klasse, merkmale: { 'aria-label': titel } }, inhalt)
  const vorher = document.activeElement
  d.addEventListener('cancel', (e) => { e.preventDefault(); beimEsc() })
  document.body.append(d)
  if (typeof d.showModal === 'function') d.showModal()
  else d.setAttribute('open', '')
  offen.push(d)
  beiFensterwechsel.f()
  return {
    element: d,
    zu: () => {
      const i = offen.indexOf(d)
      if (i < 0) return
      offen.splice(i, 1)
      beiFensterwechsel.f()
      d.remove()
      if (vorher instanceof HTMLElement && vorher.isConnected) vorher.focus({ preventScroll: true })
    },
  }
}

let schlange: Promise<unknown> = Promise.resolve()

/** Fragt oder zeigt etwas in einer kleinen Tafel in der Bildmitte. Mehrere kommen nacheinander. */
export function dialog({ titel, inhalt, knoepfe, esc, klasse = '' }: Dialogwunsch): Promise<number> {
  const zeige = () => new Promise<number>((fertig) => {
    const wahl = (i: number) => { f.zu(); knoepfe[i]!.tu?.(); fertig(i) }
    const f = fenster(`dialog ${klasse}`, titel, el('div', { klasse: 'dialog-tafel' },
      el('h2', {}, titel), el('div', { klasse: 'dialog-inhalt' }, inhalt),
      el('div', { klasse: 'dialog-knoepfe' }, knoepfe.map((k, i) => knopf(k.text, () => wahl(i), { klasse: k.klasse ?? '' })))),
      () => { if (esc !== undefined) wahl(esc) })
    // Die Tastatur steht auf dem letzten Knopf, der ist immer der naheliegende
    f.element.querySelector<HTMLElement>('.dialog-knoepfe button:last-child')?.focus()
  })
  const p = schlange.then(zeige)
  schlange = p
  return p
}

export { bereich, knoten }
