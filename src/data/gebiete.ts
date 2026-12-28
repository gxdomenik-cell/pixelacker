export type GebietId = 'farm' | 'dorf' | 'wald' | 'see' | 'berge'

export interface Gebiet {
  id: GebietId
  name: string
  /** Felder je Seite zu Beginn und voll ausgebaut */
  rasterStart: number
  rasterEnde: number
}

export const GEBIETE: Record<GebietId, Gebiet> = {
  farm: { id: 'farm', name: 'Farm', rasterStart: 24, rasterEnde: 48 },
  dorf: { id: 'dorf', name: 'Dorf', rasterStart: 28, rasterEnde: 56 },
  wald: { id: 'wald', name: 'Wald', rasterStart: 32, rasterEnde: 32 },
  see: { id: 'see', name: 'See', rasterStart: 32, rasterEnde: 32 },
  berge: { id: 'berge', name: 'Berge', rasterStart: 32, rasterEnde: 32 },
}
