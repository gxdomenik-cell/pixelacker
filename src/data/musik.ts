import type { Tageszeit } from './album.ts'
import type { GebietId } from './gebiete.ts'

/** Vier Stimmungen, eine Datei je Stimmung unter public/ton. Herkunft und Lizenz stehen in CREDITS.md. */
export type Stimmung = 'hof' | 'natur' | 'berge' | 'nacht'
export const stimmungFuer = (ort: GebietId, zeit: Tageszeit): Stimmung => (zeit === 'nacht' ? 'nacht' : ort === 'berge' ? 'berge' : ort === 'wald' || ort === 'see' || zeit === 'abend' ? 'natur' : 'hof')

export const TON = { musik: 0.32, effekte: 0.5, regen: 0.1, ueberblenden: 3.5 } as const
