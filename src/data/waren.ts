export type Lagerart = 'scheune' | 'keller' | 'holzlager'
export type Warengruppe = 'getreide' | 'gemuese' | 'beeren' | 'obst' | 'tiere' | 'wald' | 'see' | 'berge' | 'hergestellt'

const zeile = <L extends Lagerart, G extends Warengruppe>(name: string, preis: number, lager: L, gruppe: G, essbar = true) => ({ name, preis, lager, gruppe, essbar })

export const WAREN = {
  weizen: zeile('Weizen', 2, 'scheune', 'getreide', false),
  hafer: zeile('Hafer', 2, 'scheune', 'getreide'),
  mais: zeile('Mais', 3, 'scheune', 'getreide'),
  roggen: zeile('Roggen', 4, 'scheune', 'getreide', false),
  karotte: zeile('Karotten', 3, 'scheune', 'gemuese'),
  kartoffel: zeile('Kartoffeln', 3, 'scheune', 'gemuese'),
  salat: zeile('Salat', 4, 'scheune', 'gemuese'),
  tomate: zeile('Tomaten', 5, 'scheune', 'gemuese'),
  kuerbis: zeile('Kürbisse', 8, 'scheune', 'gemuese'),
  erdbeere: zeile('Erdbeeren', 5, 'scheune', 'beeren'),
  himbeere: zeile('Himbeeren', 6, 'scheune', 'beeren'),
  heidelbeere: zeile('Heidelbeeren', 7, 'scheune', 'beeren'),
  apfel: zeile('Äpfel', 6, 'scheune', 'obst'),
  birne: zeile('Birnen', 7, 'scheune', 'obst'),
  kirsche: zeile('Kirschen', 9, 'scheune', 'obst'),
  ei: zeile('Eier', 4, 'keller', 'tiere'),
  entenei: zeile('Enteneier', 6, 'keller', 'tiere'),
  milch: zeile('Milch', 7, 'keller', 'tiere'),
  ziegenmilch: zeile('Ziegenmilch', 9, 'keller', 'tiere'),
  wolle: zeile('Wolle', 10, 'scheune', 'tiere', false),
  trueffel: zeile('Trüffel', 24, 'keller', 'tiere'),
  holz: zeile('Holz', 2, 'holzlager', 'wald', false),
  pilze: zeile('Pilze', 6, 'scheune', 'wald'),
  waldbeeren: zeile('Waldbeeren', 5, 'scheune', 'wald'),
  honig: zeile('Honig', 14, 'keller', 'wald'),
  karpfen: zeile('Karpfen', 8, 'keller', 'see'),
  forelle: zeile('Forellen', 12, 'keller', 'see'),
  hecht: zeile('Hechte', 20, 'keller', 'see'),
  stein: zeile('Stein', 5, 'holzlager', 'berge', false),
  eisenerz: zeile('Eisenerz', 12, 'holzlager', 'berge', false),
  edelstein: zeile('Edelsteine', 60, 'holzlager', 'berge', false),
  mehl: zeile('Mehl', 7, 'scheune', 'hergestellt', false),
  roggenmehl: zeile('Roggenmehl', 12, 'scheune', 'hergestellt', false),
  brot: zeile('Brot', 22, 'keller', 'hergestellt'),
  kuchen: zeile('Kuchen', 30, 'keller', 'hergestellt'),
  honigbrot: zeile('Honigbrot', 42, 'keller', 'hergestellt'),
  butter: zeile('Butter', 22, 'keller', 'hergestellt'),
  kaese: zeile('Käse', 34, 'keller', 'hergestellt'),
  ziegenkaese: zeile('Ziegenkäse', 44, 'keller', 'hergestellt'),
  saft: zeile('Apfelsaft', 28, 'keller', 'hergestellt'),
  marmelade: zeile('Marmelade', 24, 'keller', 'hergestellt'),
  kirschsaft: zeile('Kirschsaft', 42, 'keller', 'hergestellt'),
  stoff: zeile('Stoff', 32, 'scheune', 'hergestellt', false),
  kleidung: zeile('Kleidung', 95, 'scheune', 'hergestellt', false),
  raeucherfisch: zeile('Räucherfisch', 38, 'keller', 'hergestellt'),
  barren: zeile('Eisenbarren', 38, 'holzlager', 'hergestellt', false),
  werkzeug: zeile('Werkzeug', 60, 'holzlager', 'hergestellt', false),
} as const

export type WareId = keyof typeof WAREN
export const WAREN_IDS = Object.keys(WAREN) as WareId[]

export const LAGER: Record<Lagerart, { name: string; inhalt: string }> = {
  scheune: { name: 'Scheune', inhalt: 'Ernte, Futter, Wolle und Stoffe' },
  keller: { name: 'Keller', inhalt: 'Milch, Eier, Käse, Getränke, Fisch und Brot' },
  holzlager: { name: 'Holzlager', inhalt: 'Holz, Stein, Erz, Barren und Edelsteine' },
}

export const WARENGRUPPEN: Record<Warengruppe, string> = {
  getreide: 'Getreide', gemuese: 'Gemüse', beeren: 'Beeren', obst: 'Obst', tiere: 'Von den Tieren',
  wald: 'Aus dem Wald', see: 'Aus dem See', berge: 'Aus den Bergen', hergestellt: 'Selbst hergestellt',
}

/** Baustoffe und Zwischenwaren werden nicht von allein verkauft, solange man es nicht einschaltet. */
export const NICHT_VON_ALLEIN: readonly WareId[] = ['holz', 'stein', 'eisenerz', 'barren']

export interface Rezept { ergibt: WareId; aus: Partial<Record<WareId, number>> }

export const REZEPTE = {
  muehle: [{ ergibt: 'mehl', aus: { weizen: 2 } }, { ergibt: 'roggenmehl', aus: { roggen: 2 } }],
  baeckerei: [{ ergibt: 'brot', aus: { mehl: 2 } }, { ergibt: 'kuchen', aus: { mehl: 1, ei: 1, milch: 1 } }, { ergibt: 'honigbrot', aus: { roggenmehl: 1, honig: 1 } }],
  molkerei: [{ ergibt: 'butter', aus: { milch: 2 } }, { ergibt: 'kaese', aus: { milch: 3 } }, { ergibt: 'ziegenkaese', aus: { ziegenmilch: 3 } }],
  saft: [{ ergibt: 'saft', aus: { apfel: 3 } }, { ergibt: 'marmelade', aus: { erdbeere: 3 } }, { ergibt: 'kirschsaft', aus: { kirsche: 3 } }],
  weberei: [{ ergibt: 'stoff', aus: { wolle: 2 } }, { ergibt: 'kleidung', aus: { stoff: 2 } }],
  raeucher: [{ ergibt: 'raeucherfisch', aus: { forelle: 2 } }],
  schmelze: [{ ergibt: 'barren', aus: { eisenerz: 2 } }, { ergibt: 'werkzeug', aus: { barren: 1, holz: 1 } }],
} satisfies Record<string, Rezept[]>
