import type { Ergebnis } from '../core/aktionen.ts'
import type { Lohn } from '../core/belohnung.ts'
import type { Lage } from '../core/produktion.ts'
import type { Gebaeude, Kosten, MinispielId, Spielstand } from '../core/stand.ts'
import { DEKO } from '../data/deko.ts'
import type { GebietId } from '../data/gebiete.ts'
import { KLEIDUNG } from '../data/kleidung.ts'
import { TEXTE as T } from '../data/texte.ts'
import type { Karte } from '../scenes/karte.ts'
import type { Setzen, Wischen } from '../scenes/welt.ts'
import type { Spiel } from '../spiel.ts'
import { symbol, ware } from './bild.ts'
import { el, type Kind } from './dom.ts'
import { dauer, zahl } from './format.ts'
import type { Tafeln } from './tafel.ts'

/** Geräusche, die Menüs auslösen können */
export type Klang = 'knopf' | 'muenzen' | 'ernte' | 'bau' | 'erfolg' | 'fehler' | 'giessen' | 'tier' | 'platsch' | 'hacken' | 'funkeln'

/** Was jedes Menü zur Verfügung hat. */
export interface Ui {
  readonly spiel: Spiel
  readonly karte: Karte
  readonly tafeln: Tafeln
  readonly s: Spielstand
  /** Zufriedenheit, Lagerfüllung und Arbeit, einmal je Auffrischung berechnet */
  lage(): Lage
  tu<E extends Ergebnis>(aktion: () => E): E
  melde(text: string, bild?: Kind): void
  klang(k: Klang): void
  reise(ort: GebietId): Promise<void>
  /** Bringt die Kamera zu einem Gebäude, bei Bedarf mit Reise */
  zeige(g: Gebaeude): Promise<void>
  oeffneGebaeude(g: Gebaeude, darueber?: boolean): void
  oeffneLager(): void
  oeffneBauen(deko?: boolean): void
  oeffneFigur(art: 'figur' | 'friseur'): void
  oeffneUebersicht(): void
  spiele(art: MinispielId): void
  setze(was: Setzen): void
  wische(was: Wischen | null): void
}

export const preis = (n: () => number, bild: HTMLElement, reicht: () => boolean = () => true) => el('span', { klasse: 'preis', wenn: { fehlt: () => !reicht() } }, bild, () => zahl(n()))

/** Kosten mit Symbolen. Was fehlt, ist rot und trägt ein Kreuz. */
export function kostenzeile(ui: Ui, k: Kosten, zeit?: number): HTMLElement {
  const da = (w: 'holz' | 'stein' | 'barren') => ui.s.waren[w] ?? 0
  return el('div', { klasse: 'preise' },
    k.muenzen ? preis(() => k.muenzen, symbol('muenze', 1, 'Münzen'), () => ui.s.muenzen >= k.muenzen) : null,
    (['holz', 'stein', 'barren'] as const).map((w) => (k[w] ? preis(() => k[w], ware(w, 1, w), () => da(w) >= k[w]) : null)),
    zeit !== undefined ? el('span', { klasse: 'preis' }, symbol('uhr', 1, T.bauen.bauzeit), dauer(zeit)) : null)
}

/** Was eine Belohnung gebracht hat, als Liste. */
export function lohnzeilen(l: Lohn): Kind {
  const kleidung = l.kleidung === 'set_koenig' ? T.lohn.koenig : l.kleidung ? T.lohn.kleidung(KLEIDUNG[l.kleidung]!.name) : ''
  return el('div', { klasse: 'preise' },
    l.muenzen ? el('span', { klasse: 'preis' }, symbol('muenze'), T.lohn.muenzen(zahl(l.muenzen))) : null,
    l.holz ? el('span', { klasse: 'preis' }, ware('holz'), T.lohn.holz(zahl(l.holz))) : null,
    l.deko ? el('span', { klasse: 'preis' }, symbol('geschenk'), T.lohn.deko(DEKO[l.deko].name)) : null,
    kleidung ? el('span', { klasse: 'preis' }, symbol('stern'), kleidung) : null)
}
export const lohntext = (l: Lohn) => [l.muenzen ? T.lohn.muenzen(zahl(l.muenzen)) : '', l.holz ? T.lohn.holz(zahl(l.holz)) : '', l.deko ? T.lohn.deko(DEKO[l.deko].name) : '', l.kleidung ? (l.kleidung === 'set_koenig' ? T.lohn.koenig : T.lohn.kleidung(KLEIDUNG[l.kleidung]!.name)) : ''].filter(Boolean).join(', ')
