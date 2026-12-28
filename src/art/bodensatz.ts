import { KACHEL_BREITE as B, KACHEL_HOEHE as H } from '../core/raster.ts'
import { feldzufall } from '../core/zufall.ts'
import { graskachel, type Rand } from './boden.ts'
import { Pixelbild } from './pixelbild.ts'

/** Alle Bodenkacheln liegen auf einer Textur, mit Luft dazwischen, damit nichts von der Nachbarkachel durchscheint. */
export const KACHELSATZ = { rand: 2, abstand: 4, spalten: 8 } as const

const VARIANTEN = 8
/** Reihenfolge der Randkacheln, je 2 Farbtöne und 2 Varianten */
const RAENDER: readonly Rand[] = [
  { nw: true, no: false, so: false, sw: false },
  { nw: false, no: true, so: false, sw: false },
  { nw: false, no: false, so: true, sw: false },
  { nw: false, no: false, so: false, sw: true },
  { nw: true, no: true, so: false, sw: false },
  { nw: false, no: true, so: true, sw: false },
  { nw: false, no: false, so: true, sw: true },
  { nw: true, no: false, so: false, sw: true },
]
const GLEICH = (a: Rand, b: Rand) => a.nw === b.nw && a.no === b.no && a.so === b.so && a.sw === b.sw
const ANZAHL = VARIANTEN * 2 + RAENDER.length * 4

export function bodenkacheln(startwert: number): Pixelbild {
  const zeilen = Math.ceil(ANZAHL / KACHELSATZ.spalten)
  const { rand, abstand, spalten } = KACHELSATZ
  const satz = new Pixelbild(rand * 2 + spalten * (B + abstand) - abstand, rand * 2 + zeilen * (H + abstand) - abstand)
  for (let i = 0; i < ANZAHL; i++) {
    const x = rand + (i % spalten) * (B + abstand)
    const y = rand + Math.floor(i / spalten) * (H + abstand)
    const ton = (i % 2) as 0 | 1
    const kante = i < VARIANTEN * 2 ? undefined : RAENDER[Math.floor((i - VARIANTEN * 2) / 4)]
    satz.lege(graskachel(startwert + i, ton, kante), x, y)
  }
  return satz
}

/** Nummer der Kachel für ein Feld im eigenen Land. */
export function kachelFuer(x: number, y: number, felder: number, startwert: number): number {
  const ton = (x + y) % 2
  const wurf = feldzufall(startwert, x, y)
  const rand: Rand = { nw: x === 0, no: y === 0, so: x === felder - 1, sw: y === felder - 1 }
  const i = RAENDER.findIndex((r) => GLEICH(r, rand))
  if (i < 0) return Math.floor(wurf * VARIANTEN) * 2 + ton
  return VARIANTEN * 2 + i * 4 + Math.floor(wurf * 2) * 2 + ton
}
