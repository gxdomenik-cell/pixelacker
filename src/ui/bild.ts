import type { Pixelbild } from '../art/pixelbild.ts'
import { dekobild } from '../art/dekobild.ts'
import { gebaeudebild, muehlenfluegel } from '../art/gebaeude.ts'
import { Pixelbild as PB } from '../art/pixelbild.ts'
import { knopfsymbol, warensymbol, type Knopfbild } from '../art/symbole.ts'
import { falter, fisch, hoftier, hund, insekt, katze, wildtier } from '../art/tiere.ts'
import { figurbild } from '../art/figur/figurbild.ts'
import type { Aussehen } from '../core/figur.ts'
import { eintrag, type AlbumId } from '../data/album.ts'
import type { DekoId } from '../data/deko.ts'
import type { GebaeudeId, TierId } from '../data/gebaeude.ts'
import type { WareId } from '../data/waren.ts'
import { beschnitten } from '../scenes/bilder.ts'
import { istFalter } from '../scenes/welt.ts'

export function leinwand(b: Pixelbild): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = b.breite
  c.height = b.hoehe
  c.getContext('2d')!.putImageData(new ImageData(b.daten, b.breite, b.hoehe), 0, 0)
  return c
}

/** Vergrößert in ganzen Schritten, damit jeder gezeichnete Punkt gleich groß bleibt. */
export function vergroessert(b: Pixelbild, n: number): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = b.breite * n
  c.height = b.hoehe * n
  const x = c.getContext('2d')!
  x.imageSmoothingEnabled = false
  x.drawImage(leinwand(b), 0, 0, c.width, c.height)
  return c
}

interface Fertig { url: string; breite: number; hoehe: number }
const fertig = new Map<string, Fertig>()
const wartend: (() => void)[] = []
let laeuft = false

function arbeite() {
  const ende = performance.now() + 8
  while (wartend.length > 0 && performance.now() < ende) wartend.shift()!()
  laeuft = wartend.length > 0
  if (laeuft) setTimeout(arbeite, 0)
}

export interface Bildwunsch {
  /** Beschriftung für Vorleseprogramme, sonst ist das Bild reine Verzierung */
  text?: string
  klasse?: string
  /** CSS-Pixel je gezeichnetem Punkt. Ohne Angabe passt sich das Bild seinem Platz an. */
  faktor?: number
  /** Durchsichtigen Rand abschneiden */
  knapp?: boolean
}

/** Ein gezeichnetes Bild als <img>. Große Listen bauen sich dadurch sofort auf, die Bilder folgen nach und nach. */
export function bild(name: string, male: () => Pixelbild, { text = '', klasse = '', faktor, knapp = true }: Bildwunsch = {}): HTMLImageElement {
  const e = document.createElement('img')
  e.alt = text
  e.className = `pixel ${klasse}`
  e.draggable = false
  const setze = (f: Fertig) => {
    if (faktor) { e.width = Math.round(f.breite * faktor); e.height = Math.round(f.hoehe * faktor) }
    e.src = f.url
  }
  const da = fertig.get(name)
  if (da) { setze(da); return e }
  wartend.push(() => {
    // Wer schon weitergeblättert hat, braucht das Bild nicht mehr
    if (!e.isConnected) return
    let f = fertig.get(name)
    if (!f) {
      const gemalt = male()
      const b = knapp ? beschnitten(gemalt)?.bild ?? gemalt : gemalt
      f = { url: leinwand(b).toDataURL(), breite: b.breite, hoehe: b.hoehe }
      if (fertig.size > 900) for (const alt of [...fertig.keys()].slice(0, 300)) fertig.delete(alt)
      fertig.set(name, f)
    }
    setze(f)
  })
  if (!laeuft) { laeuft = true; setTimeout(arbeite, 0) }
  return e
}

export const symbol = (name: Knopfbild, faktor = 1, text = '') => { const e = bild(`k:${name}`, () => knopfsymbol(name), { faktor, text, knapp: false, klasse: 'symbol' }); e.width = e.height = 24 * faktor; return e }
export const ware = (w: WareId, faktor = 1, text = '') => { const e = bild(`w:${w}`, () => warensymbol(w), { faktor, text, knapp: false, klasse: 'symbol' }); e.width = e.height = 24 * faktor; return e }

export const haus = (typ: GebaeudeId, phase = 0, variante = 0) => bild(`haus:${typ}:${phase}:${variante}`, () => {
  const g = gebaeudebild(typ, phase, variante)
  const b = new PB(g.bild.breite, g.bild.hoehe)
  b.lege(g.bild, 0, 0)
  if (g.vorn) b.lege(g.vorn, 0, 0)
  if (g.nabe) b.lege(muehlenfluegel(0.4, phase), g.nabe[0] - 66, g.nabe[1] - 66)
  return b
})
export const deko = (art: DekoId, nachbarn = 0) => bild(`deko:${art}:${nachbarn}`, () => dekobild(art, nachbarn, 'sommer').bild)
export const haustier = (art: 'katze' | 'hund', farbe: number, faktor = 2) => bild(`${art}:${farbe}`, () => (art === 'katze' ? katze(farbe) : hund(farbe)), { faktor })
export const portraet = (a: Aussehen, klasse = '') => bild(`gesicht:${JSON.stringify(a)}`, () => figurbild(a, 1, 'steht', 0, false, 'gesicht'), { klasse })

export function albumbild(id: AlbumId, schatten: boolean): HTMLImageElement {
  const e = eintrag(id)
  return bild(`album:${id}`, () => (e.gruppe === 'fell' ? hoftier(e.tier as TierId, e.farbe!) : e.gruppe === 'fisch' ? fisch(id) : e.gruppe === 'wild' ? wildtier(id) : istFalter(id) ? falter(id) : insekt(id)), { klasse: schatten ? 'schatten' : '' })
}
