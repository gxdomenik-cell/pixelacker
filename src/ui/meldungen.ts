import { el, knoten, type Kind } from './dom.ts'
import { beiFensterwechsel, oberstes } from './tafel.ts'

const DAUER = 3400
const HOECHSTENS = 3

/** Kurze Hinweise oben, die von allein verschwinden. */
export class Meldungen {
  private readonly heim: HTMLElement
  private readonly liste = el('div', { klasse: 'meldungen', merkmale: { role: 'status', 'aria-live': 'polite' } })

  constructor(heim: HTMLElement) {
    this.heim = heim
    heim.append(this.liste)
    // Fenster liegen über allem, also ziehen die Meldungen mit hinein
    beiFensterwechsel.f = () => { (oberstes() ?? this.heim).append(this.liste) }
  }

  zeige(text: string, bild?: Kind) {
    // Dieselbe Meldung nicht stapeln, sondern verlängern
    for (const alt of this.liste.children) if (alt instanceof HTMLElement && alt.dataset.text === text) alt.remove()
    while (this.liste.children.length >= HOECHSTENS) this.liste.firstElementChild!.remove()
    const m = el('div', { klasse: 'meldung', merkmale: { 'data-text': text } }, ...knoten(bild), el('span', {}, text))
    this.liste.append(m)
    setTimeout(() => { m.classList.add('weg'); setTimeout(() => m.remove(), 320) }, DAUER)
  }
}
