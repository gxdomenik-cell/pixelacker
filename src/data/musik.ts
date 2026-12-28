import type { Tageszeit } from './album.ts'
import type { GebietId } from './gebiete.ts'

/** Vier Stimmungen, eine Datei je Stimmung unter public/ton. Herkunft und Lizenz stehen in CREDITS.md. */
export type Stimmung = 'hof' | 'natur' | 'berge' | 'nacht'
export const stimmungFuer = (ort: GebietId, zeit: Tageszeit): Stimmung => (zeit === 'nacht' ? 'nacht' : ort === 'berge' ? 'berge' : ort === 'wald' || ort === 'see' || zeit === 'abend' ? 'natur' : 'hof')

/**
 * Länge jeder Schleife in Sekunden. In der Datei steht vor dem Anfang noch einmal das Ende und nach dem Ende noch einmal
 * der Anfang, je eine Viertelsekunde. So bleibt die Naht unhörbar, auch wenn ein Browser vorn ein wenig Stille einfügt.
 */
export const SCHLEIFE: Record<Stimmung, number> = { hof: 194, natur: 189.5, berge: 153.6, nacht: 126 }

export const TON = { musik: 0.32, effekte: 0.5, regen: 0.1, ueberblenden: 3.5, /** Sekunden, bis die übrigen Stücke für unterwegs geladen werden */ vorrat: 45 } as const
