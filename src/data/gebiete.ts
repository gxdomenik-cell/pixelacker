export type GebietId = 'farm' | 'dorf' | 'wald' | 'see' | 'berge'

export interface Reparatur { name: string; muenzen: number; holz: number; dauer: number }

export interface Gebiet {
  id: GebietId
  name: string
  abFarmhaus: number
  /** Felder je Seite zu Beginn und voll ausgebaut */
  rasterStart: number
  rasterEnde: number
  reparatur?: Reparatur
  text: string
}

export const GEBIETE: Record<GebietId, Gebiet> = {
  farm: { id: 'farm', name: 'Farm', abFarmhaus: 1, rasterStart: 24, rasterEnde: 48, text: 'Dein Zuhause' },
  dorf: { id: 'dorf', name: 'Dorf', abFarmhaus: 3, rasterStart: 28, rasterEnde: 56, reparatur: { name: 'Alte Brücke', muenzen: 600, holz: 200, dauer: 180 }, text: 'Hier leben und arbeiten deine Bewohner' },
  wald: { id: 'wald', name: 'Wald', abFarmhaus: 5, rasterStart: 32, rasterEnde: 32, reparatur: { name: 'Zugewachsener Weg', muenzen: 2500, holz: 700, dauer: 600 }, text: 'Holz, Pilze, Beeren und Honig' },
  see: { id: 'see', name: 'See', abFarmhaus: 8, rasterStart: 32, rasterEnde: 32, reparatur: { name: 'Morscher Steg', muenzen: 15000, holz: 4000, dauer: 2700 }, text: 'Fische und stilles Wasser' },
  berge: { id: 'berge', name: 'Berge', abFarmhaus: 11, rasterStart: 32, rasterEnde: 32, reparatur: { name: 'Minentor', muenzen: 80000, holz: 20000, dauer: 7200 }, text: 'Stein, Erz und Edelsteine' },
}

export const GEBIET_IDS = Object.keys(GEBIETE) as GebietId[]

/** Farmhaus-Stufen, bei denen Farm und Dorf größer werden */
export const WACHSTUM_BEI = [3, 5, 7, 9, 11, 13, 15, 17, 19] as const

/** Was das Land zuwuchert: Größe in Feldern, Kosten, Dauer in Sekunden und Ertrag */
export const HINDERNISSE = {
  busch: { name: 'Gestrüpp', groesse: 1, muenzen: 2, dauer: 3, holz: 4, stein: 0 },
  stein: { name: 'Steine', groesse: 1, muenzen: 4, dauer: 6, holz: 0, stein: 3 },
  stumpf: { name: 'Baumstumpf', groesse: 1, muenzen: 4, dauer: 8, holz: 10, stein: 0 },
  baum: { name: 'Baum', groesse: 1, muenzen: 6, dauer: 12, holz: 18, stein: 0 },
  geroell: { name: 'Felsbrocken', groesse: 2, muenzen: 10, dauer: 20, holz: 0, stein: 14 },
  geruempel: { name: 'Altes Gerümpel', groesse: 2, muenzen: 8, dauer: 16, holz: 24, stein: 4 },
} as const

export type HindernisId = keyof typeof HINDERNISSE

/** Womit ein Gebiet zugewuchert ist: Anteil der Felder und Mischung */
export const WILDWUCHS: Record<GebietId, { dichte: number; mischung: Partial<Record<HindernisId, number>> }> = {
  farm: { dichte: 0.16, mischung: { busch: 9, baum: 5, stein: 4, stumpf: 3, geroell: 1, geruempel: 1.2 } },
  dorf: { dichte: 0.07, mischung: { busch: 6, baum: 4, stein: 3, geruempel: 1 } },
  wald: { dichte: 0.24, mischung: { baum: 14, busch: 5, stumpf: 3, stein: 1 } },
  see: { dichte: 0.08, mischung: { busch: 7, stein: 3, baum: 2 } },
  berge: { dichte: 0.18, mischung: { stein: 8, geroell: 5, baum: 2, busch: 2 } },
}
