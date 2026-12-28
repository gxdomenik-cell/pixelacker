import { TEXTE } from '../data/texte.ts'

/** „Neue Version verfügbar“. Neu geladen wird nur, wenn man darauf tippt. */
export function zeigeHinweis(ui: HTMLElement, wechseln: () => void) {
  ui.querySelector('.hinweis')?.remove()
  const tafel = document.createElement('div')
  tafel.className = 'hinweis'
  tafel.setAttribute('role', 'status')
  const text = document.createElement('p')
  text.textContent = TEXTE.neueVersion
  const laden = knopf(TEXTE.neuLaden, () => { laden.disabled = true; wechseln() })
  const spaeter = knopf(TEXTE.spaeter, () => tafel.remove())
  spaeter.classList.add('leise')
  tafel.append(text, spaeter, laden)
  ui.append(tafel)
}

function knopf(text: string, tippen: () => void) {
  const k = document.createElement('button')
  k.type = 'button'
  k.textContent = text
  k.addEventListener('click', tippen)
  return k
}
