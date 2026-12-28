import type Phaser from 'phaser'
import { TEXTE } from '../data/texte.ts'
import { STUFE_GEWECHSELT } from '../scenes/karte.ts'

/** Plus und Minus für alle, die weder zwei Finger noch ein Mausrad benutzen. */
export function zoomknoepfe(ui: HTMLElement, spiel: Phaser.Game, zoome: (richtung: 1 | -1) => void) {
  const gruppe = document.createElement('div')
  gruppe.className = 'zoom'
  gruppe.setAttribute('role', 'group')
  gruppe.setAttribute('aria-label', TEXTE.zoomGruppe)
  const baue = (zeichen: string, name: string, richtung: 1 | -1) => {
    const k = document.createElement('button')
    k.type = 'button'
    k.className = zeichen
    k.setAttribute('aria-label', name)
    k.addEventListener('click', () => { if (k.getAttribute('aria-disabled') !== 'true') zoome(richtung) })
    gruppe.append(k)
    return k
  }
  const plus = baue('plus', TEXTE.naeher, 1)
  const minus = baue('minus', TEXTE.weiter, -1)
  // aria-disabled statt disabled, sonst springt die Tastatur am Ende der Stufen weg
  spiel.events.on(STUFE_GEWECHSELT, (stufe: number, anzahl: number) => {
    plus.setAttribute('aria-disabled', String(stufe === anzahl - 1))
    minus.setAttribute('aria-disabled', String(stufe === 0))
  })
  ui.append(gruppe)
}
