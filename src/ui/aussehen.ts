import { brett, holzrahmen, papier, RAND } from '../art/rahmen.ts'
import type { Pixelbild } from '../art/pixelbild.ts'
import { vergroessert } from './bild.ts'

/** Zwei CSS-Pixel je gezeichnetem Punkt, vergrößert auf die echten Bildpunkte des Geräts. So bleiben Rahmen auf jedem Bildschirm scharf. */
export function legeRahmen() {
  const faktor = Math.max(1, Math.round(2 * (window.devicePixelRatio || 1)))
  const wurzel = document.documentElement.style
  const url = (b: Pixelbild) => `url(${vergroessert(b, faktor).toDataURL()})`
  wurzel.setProperty('--rahmen', url(holzrahmen()))
  wurzel.setProperty('--schnitt', String(RAND * faktor))
  wurzel.setProperty('--papier', url(papier()))
  wurzel.setProperty('--brett', url(brett()))
}
