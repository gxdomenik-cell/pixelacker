export type Dekogruppe = 'weg' | 'zaun' | 'pflanze' | 'licht' | 'moebel' | 'schmuck'

export interface Deko {
  name: string
  gruppe: Dekogruppe
  groesse: readonly [number, number]
  /** Preis in Münzen, 0 heißt: nur als Belohnung oder beim Händler */
  muenzen: number
  /** Stufe des Dekoladens, ab der es das Stück gibt */
  ab: number
  /** Wie sehr es das Dorf verschönert */
  charme: number
}

const d = (name: string, gruppe: Dekogruppe, muenzen: number, ab: number, charme: number, groesse: readonly [number, number] = [1, 1]): Deko => ({ name, gruppe, groesse, muenzen, ab, charme })

export const DEKO = {
  weg_erde: d('Trampelpfad', 'weg', 10, 1, 0.1),
  weg_kies: d('Kiesweg', 'weg', 25, 1, 0.2),
  weg_stein: d('Pflasterweg', 'weg', 80, 3, 0.3),
  weg_ziegel: d('Ziegelweg', 'weg', 200, 6, 0.4),
  weg_holz: d('Bohlenweg', 'weg', 120, 5, 0.3),
  weg_mosaik: d('Mosaikweg', 'weg', 0, 0, 0.8),
  zaun_holz: d('Lattenzaun', 'zaun', 30, 1, 0.2),
  zaun_weide: d('Weidenzaun', 'zaun', 45, 2, 0.3),
  zaun_stein: d('Steinmauer', 'zaun', 160, 5, 0.4),
  zaun_eisen: d('Eisenzaun', 'zaun', 600, 9, 0.6),
  hecke: d('Hecke', 'zaun', 90, 3, 0.5),
  hecke_bunt: d('Blühende Hecke', 'zaun', 380, 8, 0.8),
  blume_mohn: d('Mohnblumen', 'pflanze', 40, 1, 0.6),
  blume_sonne: d('Sonnenblumen', 'pflanze', 70, 1, 0.7),
  blume_lavendel: d('Lavendel', 'pflanze', 110, 2, 0.8),
  blume_tulpe: d('Tulpenbeet', 'pflanze', 180, 4, 0.9),
  blume_rose: d('Rosenstrauch', 'pflanze', 420, 7, 1.2),
  busch_rund: d('Buchsbaum', 'pflanze', 130, 3, 0.7),
  busch_form: d('Buchs in Hahnform', 'pflanze', 0, 0, 2.5),
  baum_birke: d('Birke', 'pflanze', 220, 4, 1),
  baum_kirsch: d('Zierkirsche', 'pflanze', 800, 9, 1.8),
  baum_weide: d('Trauerweide', 'pflanze', 1500, 11, 2.4, [2, 2]),
  blumenkuebel: d('Blumenkübel', 'pflanze', 260, 6, 1),
  laterne_holz: d('Holzlaterne', 'licht', 150, 2, 0.8),
  laterne_eisen: d('Straßenlaterne', 'licht', 700, 8, 1.4),
  laterne_gold: d('Goldlaterne', 'licht', 0, 0, 3),
  fackel: d('Feuerkorb', 'licht', 320, 6, 1),
  lichterkette: d('Lichterkette', 'licht', 1200, 10, 1.8, [2, 1]),
  bank_holz: d('Holzbank', 'moebel', 120, 1, 0.9),
  bank_stein: d('Steinbank', 'moebel', 480, 7, 1.3),
  tisch: d('Picknicktisch', 'moebel', 350, 5, 1.3),
  schaukel: d('Baumschaukel', 'moebel', 900, 9, 1.9, [2, 1]),
  strohballen: d('Strohballen', 'moebel', 35, 1, 0.4),
  karren: d('Alter Heukarren', 'moebel', 240, 4, 1.1, [2, 1]),
  brunnen: d('Dorfbrunnen', 'schmuck', 1000, 5, 3, [2, 2]),
  springbrunnen: d('Springbrunnen', 'schmuck', 12000, 13, 6, [3, 3]),
  teich: d('Seerosenteich', 'schmuck', 2600, 8, 4, [3, 2]),
  vogelscheuche: d('Vogelscheuche', 'schmuck', 90, 1, 0.8),
  wegweiser: d('Wegweiser', 'schmuck', 60, 1, 0.5),
  windrad: d('Buntes Windrad', 'schmuck', 140, 2, 0.8),
  vogelhaus: d('Vogelhaus', 'schmuck', 170, 3, 0.9),
  maibaum: d('Maibaum', 'schmuck', 5000, 12, 4),
  statue_kuh: d('Kuhstatue', 'schmuck', 0, 0, 5, [2, 2]),
  statue_huhn: d('Goldenes Huhn', 'schmuck', 0, 0, 5),
} as const satisfies Record<string, Deko>

export type DekoId = keyof typeof DEKO
export const DEKO_IDS = Object.keys(DEKO) as DekoId[]
export const DEKO_BELOHNUNG = DEKO_IDS.filter((i) => DEKO[i].muenzen === 0)
export const DEKOGRUPPEN: Record<Dekogruppe, string> = { weg: 'Wege', zaun: 'Zäune', pflanze: 'Pflanzen', licht: 'Lichter', moebel: 'Möbel', schmuck: 'Schmuckstücke' }
