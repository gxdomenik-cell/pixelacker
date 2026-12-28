import { TEXTE } from '../data/texte.ts'
import { el, knopf } from './dom.ts'

/** „Neue Version verfügbar“. Neu geladen wird nur, wenn man darauf tippt. */
export function zeigeHinweis(ui: HTMLElement, wechseln: () => void) {
  ui.querySelector('.hinweis')?.remove()
  const laden = knopf(TEXTE.neuLaden, () => { laden.disabled = true; wechseln() }, { klasse: 'haupt' })
  const tafel = el('div', { klasse: 'hinweis', merkmale: { role: 'status' } }, el('p', {}, TEXTE.neueVersion), knopf(TEXTE.spaeter, () => tafel.remove()), laden)
  ui.append(tafel)
}
