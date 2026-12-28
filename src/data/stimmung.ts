import type { Jahreszeit } from './album.ts'

/** Farbschleier über der Welt zu jeder Stunde, dazwischen wird weich gemischt. Weiß heißt unverändert. Nachts bleibt alles gut erkennbar. */
export const HIMMEL: readonly (readonly [stunde: number, farbe: number])[] = [
  [0, 0x8a93cf], [5, 0x8a93cf], [6, 0xc9b4d0], [7.2, 0xffe3c4], [9, 0xffffff], [17.5, 0xffffff], [18.8, 0xffdfb8], [20.2, 0xdcb2c6], [21.3, 0x9a9bd2], [24, 0x8a93cf],
]
/** Wie hell Fenster und Laternen leuchten, 0 bis 1 */
export const LICHTER: readonly (readonly [stunde: number, staerke: number])[] = [[0, 1], [5.5, 1], [7, 0], [17, 0], [18.5, 0.7], [20, 1], [24, 1]]
/** Glühwürmchen */
export const NACHTS: readonly (readonly [stunde: number, staerke: number])[] = [[0, 1], [5, 1], [6, 0], [20.5, 0], [21.5, 1], [24, 1]]

/** Wetter kommt im Schnitt alle 30 Minuten vorbei, um bis zu 5 Minuten nach vorn oder hinten verschoben, und bleibt 3 bis 6 Minuten. */
export const WETTER = { alleMinuten: 30, verschoben: 5, dauer: [3, 6], nurSchnee: 'winter' as Jahreszeit, tropfen: 130, flocken: 150 } as const

export const LEBEN = {
  /** Sichtbare Bewohner im Dorf, bei wenig Leistung oder im Energiesparmodus weniger */
  bewohner: 200,
  bewohnerSparsam: 50,
  /** Felder je Sekunde */
  tempoFigur: 3.4,
  tempoBewohner: 0.75,
  tempoTier: 0.45,
  tempoHaustier: 1.3,
  /** Unter dieser Bildrate werden nach und nach Bewohner ausgeblendet */
  bildrateMinimum: 32,
} as const
