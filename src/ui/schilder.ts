import type { Punkt } from '../core/raster.ts'
import { feldZuWelt } from '../core/raster.ts'
import { bauplan } from '../data/gebaeude.ts'
import { HINDERNISSE } from '../data/gebiete.ts'
import type { Karte } from '../scenes/karte.ts'
import type { Spiel } from '../spiel.ts'
import { el, type Kind } from './dom.ts'
import { dauer } from './format.ts'
import { symbol } from './bild.ts'

interface Schild { element: HTMLElement; text: Text; ort: Punkt }

/** Restzeiten über Baustellen und aufsteigende Zahlen beim Ernten. Liegt über der Karte und fängt keine Berührungen ab. */
export class Schilder {
  private readonly spiel: Spiel
  private readonly karte: Karte
  private readonly ebene = el('div', { klasse: 'schilder', merkmale: { 'aria-hidden': 'true' } })
  private zeiten = new Map<string, Schild>()
  private steigend: { element: HTMLElement; ort: Punkt; bis: number }[] = []

  constructor(heim: HTMLElement, spiel: Spiel, karte: Karte) { this.spiel = spiel; this.karte = karte; heim.prepend(this.ebene) }

  steige(ort: Punkt, inhalt: Kind) {
    if (this.steigend.length > 14) this.steigend.shift()!.element.remove()
    const element = el('div', { klasse: 'schild steigt' }, el('span', {}, inhalt))
    this.ebene.append(element)
    this.steigend.push({ element, ort, bis: performance.now() + 1300 })
    this.setze(element, ort)
  }

  /** Einmal je Bild: Schilder wandern mit der Karte mit. */
  bewege() {
    const s = this.spiel.s
    const da = new Set<string>()
    const zeige = (id: string, ort: Punkt, rest: number) => {
      da.add(id)
      let z = this.zeiten.get(id)
      if (!z) {
        const text = document.createTextNode('')
        z = { text, ort, element: el('div', { klasse: 'schild' }, el('span', {}, symbol('uhr'), text)) }
        this.zeiten.set(id, z)
        this.ebene.append(z.element)
      }
      const neu = dauer(rest)
      if (z.text.data !== neu) z.text.data = neu
      this.setze(z.element, ort)
    }
    for (const g of s.gebaeude) if (g.bau && g.gebiet === this.spiel.ort) { const p = bauplan(g.typ); const w = feldZuWelt(g.x + p.breite / 2, g.y + p.tiefe / 2); zeige(`g${g.id}`, { x: w.x, y: w.y - 40 - p.breite * 16 }, g.bau.rest) }
    for (const h of s.hindernisse[this.spiel.ort]) if (h.rest !== null) { const n = HINDERNISSE[h.art].groesse; const w = feldZuWelt(h.x + n / 2, h.y + n / 2); zeige(`h${h.x}:${h.y}`, { x: w.x, y: w.y - 26 }, h.rest) }
    for (const [id, z] of this.zeiten) if (!da.has(id)) { z.element.remove(); this.zeiten.delete(id) }
    const jetzt = performance.now()
    this.steigend = this.steigend.filter((e) => { if (jetzt > e.bis) { e.element.remove(); return false } this.setze(e.element, e.ort); return true })
  }

  private setze(e: HTMLElement, ort: Punkt) {
    const p = this.karte.zuBild(ort)
    e.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`
  }

  leere() { for (const z of this.zeiten.values()) z.element.remove(); this.zeiten.clear(); for (const e of this.steigend) e.element.remove(); this.steigend = [] }
  set sichtbar(an: boolean) { this.ebene.hidden = !an }
}
