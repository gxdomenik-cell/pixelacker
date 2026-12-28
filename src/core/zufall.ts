/** Zufall mit Startwert: gleicher Startwert, gleiche Folge. Nur so bleibt das Spiel nachrechenbar. */
export type Zufall = () => number

/** Mulberry32, liefert Werte von 0 bis knapp unter 1. */
export function zufall(startwert: number): Zufall {
  let z = startwert >>> 0
  return () => {
    z = (z + 0x6d2b79f5) >>> 0
    let t = z
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Fester Wert für ein Feld, unabhängig davon, in welcher Reihenfolge die Felder gefragt werden. */
export function feldzufall(startwert: number, x: number, y: number): number {
  return zufall(Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ startwert)()
}
