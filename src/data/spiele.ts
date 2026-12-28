/** Zahlen für die drei Minispiele. Zeiten in Sekunden. */
export const ANGELN = { wuerfe: 4, warten: [1.6, 4.6], zupfer: 0.55, biss: 1.05, zeigen: 1.5, auswerfen: 0.9 } as const
export const HACKEN = {
  schlaege: 5,
  /** Breite des grünen Bereichs je Schlag, als Anteil der Leiste */
  gruen: [0.3, 0.27, 0.24, 0.21, 0.18],
  /** Durchläufe der Leiste je Sekunde */
  tempo: [0.62, 0.72, 0.82, 0.92, 1.02],
  /** Dieser innere Teil des grünen Bereichs ist ein Volltreffer */
  mitte: 0.36, treffer: 0.75, serie: 0.08, pause: 0.95,
} as const
export const WASCHEN = { dauer: 28, funde: 7, wischen: 0.17, frei: 0.6, steine: 9 } as const
