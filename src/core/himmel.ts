import { HIMMEL, LICHTER, NACHTS, WETTER } from '../data/stimmung.ts'
import { feldzufall } from './zufall.ts'

/** Mischt zwischen den Stützstellen einer Stundentabelle. */
export function verlauf<T>(tabelle: readonly (readonly [number, T])[], stunde: number, mische: (a: T, b: T, t: number) => T): T {
  for (let i = 1; i < tabelle.length; i++) {
    const [h1, b] = tabelle[i]!
    const [h0, a] = tabelle[i - 1]!
    if (stunde <= h1) return mische(a, b, (stunde - h0) / (h1 - h0))
  }
  return tabelle[0]![1]
}
const zahlen = (a: number, b: number, t: number) => a + (b - a) * t
export function farben(a: number, b: number, t: number): number {
  let n = 0
  for (const s of [16, 8, 0]) n |= Math.round(zahlen((a >> s) & 255, (b >> s) & 255, t)) << s
  return n
}
export const himmelsfarbe = (stunde: number) => verlauf(HIMMEL, stunde, farben)
export const lichtstaerke = (stunde: number) => verlauf(LICHTER, stunde, zahlen)
export const nachts = (stunde: number) => verlauf(NACHTS, stunde, zahlen)

/** Wetter ergibt sich aus der Uhr, gespeichert werden muss nichts. Liefert die Stärke von 0 bis 1. */
export function wetter(ms: number, startwert: number): number {
  const min = ms / 60_000
  const nr = Math.floor(min / WETTER.alleMinuten)
  const w = (n: number) => feldzufall(startwert, nr % 100_000, n)
  const [kurz, lang] = WETTER.dauer
  const dauer = kurz + w(1) * (lang - kurz)
  // Jeder Schauer beginnt ein Stück nach vorn oder hinten verschoben, so liegen zwischen zwei Anfängen 20 bis 40 Minuten
  const seit = min % WETTER.alleMinuten - WETTER.verschoben * 2 * w(2)
  return seit < 0 || seit > dauer ? 0 : Math.min(1, seit / 0.2, (dauer - seit) / 0.2)
}
