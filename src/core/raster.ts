/**
 * Isometrisches Raster. Feld (0,0) liegt oben, x läuft nach rechts unten, y nach links unten.
 * Weltpunkte sind Bildpunkte der Grafik; der Ursprung ist die obere Spitze von Feld (0,0).
 */
export const KACHEL_BREITE = 96
export const KACHEL_HOEHE = 48

export interface Punkt { x: number; y: number }

/** Obere Spitze eines Feldes. Halbe Felder sind erlaubt: (0.5, 0.5) ist die Mitte von Feld (0,0). */
export function feldZuWelt(x: number, y: number): Punkt {
  return { x: ((x - y) * KACHEL_BREITE) / 2, y: ((x + y) * KACHEL_HOEHE) / 2 }
}

/** Umkehrung von feldZuWelt. Abgerundet ergibt sich das Feld, in dem der Punkt liegt. */
export function weltZuFeld(x: number, y: number): Punkt {
  const a = x / KACHEL_BREITE
  const b = y / KACHEL_HOEHE
  return { x: b + a, y: b - a }
}
