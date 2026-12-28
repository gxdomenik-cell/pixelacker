import type { GebietId } from './gebiete.ts'
import type { WareId } from './waren.ts'

/**
 * feld/tier/sammler erzeugen eine wählbare Ware, hersteller verarbeiten nach Rezept, geld bringt direkt Münzen,
 * wohnen schafft Wohnplätze, lager Platz und dienst eine besondere Wirkung.
 */
export type Bauart = 'zentrum' | 'feld' | 'tier' | 'sammler' | 'hersteller' | 'geld' | 'wohnen' | 'lager' | 'dienst'

export interface Bauplan {
  name: string
  gebiet: GebietId
  art: Bauart
  breite: number
  tiefe: number
  /** Farmhaus-Stufe, ab der das jeweilige Exemplar gebaut werden darf */
  ab: readonly number[]
  muenzen: number
  holz: number
  /** Sekunden für Stufe 1 */
  bauzeit: number
  /** Verkaufswert der Produktion je Minute auf Stufe 1, nach Abzug der Zutaten */
  wert: number
  waren?: readonly WareId[]
  text: string
}

const plan = (
  name: string, gebiet: GebietId, art: Bauart, [breite, tiefe]: readonly [number, number], ab: readonly number[],
  muenzen: number, holz: number, bauzeit: number, wert: number, text: string, waren?: readonly WareId[],
): Bauplan => ({ name, gebiet, art, breite, tiefe, ab, muenzen, holz, bauzeit, wert, text, ...(waren ? { waren } : {}) })

export const GEBAEUDE = {
  farmhaus: plan('Farmhaus', 'farm', 'zentrum', [4, 4], [1], 200, 60, 60, 0, 'Das Herz deiner Farm. Kein Gebäude darf höher sein als das Farmhaus.'),
  getreide: plan('Getreidebeet', 'farm', 'feld', [2, 2], [1, 1, 3, 6, 10, 14], 30, 5, 10, 10, 'Weizen, Hafer, Mais oder Roggen wachsen hier immer wieder nach.', ['weizen', 'hafer', 'mais', 'roggen']),
  gemuese: plan('Gemüsebeet', 'farm', 'feld', [2, 2], [2, 2, 4, 8, 12], 60, 10, 15, 14, 'Hier wachsen Karotten, Kartoffeln, Salat, Tomaten oder Kürbisse.', ['karotte', 'kartoffel', 'salat', 'tomate', 'kuerbis']),
  beeren: plan('Beerenbeet', 'farm', 'feld', [2, 2], [4, 5, 9, 13], 140, 25, 30, 20, 'Erdbeeren, Himbeeren oder Heidelbeeren, frisch vom Strauch.', ['erdbeere', 'himbeere', 'heidelbeere']),
  obst: plan('Obstgarten', 'farm', 'feld', [3, 3], [6, 8, 11], 300, 50, 60, 30, 'Bäume voller Äpfel, Birnen oder Kirschen.', ['apfel', 'birne', 'kirsche']),
  gefluegel: plan('Geflügelhof', 'farm', 'tier', [3, 3], [2, 5, 11], 90, 30, 20, 14, 'Hühner oder Enten legen hier Eier.', ['ei', 'entenei']),
  kuh: plan('Kuhstall', 'farm', 'tier', [3, 3], [4, 9], 250, 80, 45, 24, 'Zufriedene Kühe geben Milch.', ['milch']),
  schaf: plan('Schafweide', 'farm', 'tier', [3, 3], [5, 10], 300, 90, 60, 26, 'Schafe schenken dir ihre Wolle.', ['wolle']),
  ziege: plan('Ziegenstall', 'farm', 'tier', [3, 3], [7], 420, 110, 75, 32, 'Ziegen geben würzige Milch.', ['ziegenmilch']),
  schwein: plan('Schweinestall', 'farm', 'tier', [3, 3], [8], 520, 130, 90, 36, 'Schweine erschnüffeln Trüffel.', ['trueffel']),
  pferd: plan('Pferdestall', 'farm', 'tier', [3, 3], [6, 12], 450, 120, 90, 0, 'Pferde und Esel holen Waren aus Wald, See und Bergen.'),
  holzplatz: plan('Holzplatz', 'farm', 'sammler', [2, 2], [1], 50, 0, 10, 8, 'Hier wird Holz für deine Bauten gehackt.', ['holz']),
  scheune: plan('Scheune', 'farm', 'lager', [3, 3], [1, 4, 9, 14], 80, 40, 25, 0, 'Platz für Ernte, Futter, Wolle und Stoffe.'),
  keller: plan('Keller', 'farm', 'lager', [2, 2], [3, 8, 13], 120, 50, 30, 0, 'Kühler Platz für Milch, Eier, Käse, Getränke, Fisch und Brot.'),
  holzlager: plan('Holzlager', 'farm', 'lager', [2, 2], [1, 5, 10], 60, 20, 25, 0, 'Platz für Holz, Stein, Erz, Barren und Edelsteine.'),
  muehle: plan('Mühle', 'farm', 'hersteller', [2, 2], [3], 200, 70, 45, 14, 'Mahlt Weizen und Roggen zu Mehl.'),
  baeckerei: plan('Bäckerei', 'farm', 'hersteller', [3, 3], [4], 350, 110, 60, 30, 'Backt Brot, Kuchen und Honigbrot.'),
  molkerei: plan('Molkerei', 'farm', 'hersteller', [3, 3], [6], 500, 150, 90, 36, 'Macht aus Milch Butter und Käse.'),
  saft: plan('Saftküche', 'farm', 'hersteller', [3, 3], [7], 600, 160, 100, 36, 'Presst Säfte und kocht Marmelade.'),
  weberei: plan('Weberei', 'farm', 'hersteller', [3, 3], [9], 800, 220, 120, 44, 'Webt Wolle zu Stoff und näht Kleidung.'),
  rathaus: plan('Rathaus', 'dorf', 'dienst', [4, 4], [3], 400, 150, 90, 0, 'Hier regelst du Steuern und Arbeit. Jede Stufe hebt die Löhne im Dorf.'),
  markt: plan('Marktstand', 'dorf', 'dienst', [2, 2], [3, 7, 12], 150, 60, 30, 0, 'Zieht Kundschaft an und verkauft freigegebene Waren von allein.'),
  wohnhaus: plan('Wohnhaus', 'dorf', 'wohnen', [2, 2], [3, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 16, 17, 17, 18, 18], 180, 70, 40, 9, 'Gibt Bewohnern ein Zuhause. Sie arbeiten, kaufen ein und zahlen Steuern.'),
  deko: plan('Dekoladen', 'dorf', 'dienst', [2, 2], [4], 250, 80, 45, 0, 'Verkauft Wege, Zäune, Blumen und mehr. Höhere Stufen bringen neue Stücke.'),
  friseur: plan('Friseur', 'dorf', 'dienst', [2, 2], [5], 300, 90, 50, 0, 'Verändert dein Aussehen und macht das Dorf etwas zufriedener.'),
  schneider: plan('Schneiderei', 'dorf', 'geld', [3, 3], [7], 500, 150, 90, 24, 'Näht dir neue Kleidung und verdient mit Nebenaufträgen.'),
  gasthaus: plan('Gasthaus', 'dorf', 'geld', [3, 3], [8], 700, 200, 120, 30, 'Macht das Dorf zufriedener und bringt Einnahmen.'),
  holzfaeller: plan('Holzfäller', 'wald', 'sammler', [2, 2], [5, 6, 9, 13], 220, 20, 45, 22, 'Fällt Bäume und pflanzt neue.', ['holz']),
  pilz: plan('Pilzhütte', 'wald', 'sammler', [2, 2], [5, 10], 240, 60, 50, 20, 'Sammelt Pilze oder Waldbeeren.', ['pilze', 'waldbeeren']),
  imker: plan('Imkerei', 'wald', 'sammler', [2, 2], [7, 11], 380, 90, 70, 28, 'Fleißige Bienen machen Honig.', ['honig']),
  hochsitz: plan('Wildbeobachtung', 'wald', 'dienst', [2, 2], [8], 450, 120, 80, 0, 'Lockt wilde Tiere für dein Album an.'),
  steg: plan('Angelsteg', 'see', 'sammler', [2, 3], [8, 10, 13], 480, 140, 90, 34, 'Fängt von allein Fische. Muss am Ufer stehen.', ['karpfen', 'forelle', 'hecht']),
  raeucher: plan('Räucherei', 'see', 'hersteller', [2, 2], [9], 650, 180, 110, 42, 'Räuchert Forellen über Buchenholz.'),
  bootshaus: plan('Bootshaus', 'see', 'sammler', [3, 3], [12], 1100, 300, 150, 50, 'Boote fahren hinaus und holen Fisch.', ['forelle', 'karpfen', 'hecht']),
  steinbruch: plan('Steinbruch', 'berge', 'sammler', [3, 3], [11, 11, 14], 900, 240, 140, 44, 'Bricht Stein für große Bauten.', ['stein']),
  mine: plan('Erzmine', 'berge', 'sammler', [3, 3], [12, 15], 1200, 320, 160, 54, 'Fördert Eisenerz.', ['eisenerz']),
  schmelze: plan('Schmelze', 'berge', 'hersteller', [3, 3], [13], 1500, 400, 180, 66, 'Schmilzt Erz zu Barren und schmiedet Werkzeug.'),
  edelstein: plan('Edelsteinmine', 'berge', 'sammler', [3, 3], [15], 2200, 600, 240, 84, 'Fördert funkelnde Edelsteine.', ['edelstein']),
} as const satisfies Record<string, Bauplan>

export type GebaeudeId = keyof typeof GEBAEUDE
export const GEBAEUDE_IDS = Object.keys(GEBAEUDE) as GebaeudeId[]
export const bauplan = (id: GebaeudeId): Bauplan => GEBAEUDE[id]

/** Welche Tiere je nach gewählter Ware im Gehege laufen. */
export type TierId = 'huhn' | 'ente' | 'kuh' | 'schaf' | 'ziege' | 'schwein' | 'pferd' | 'esel'

/** Was die Tiere fressen, in der Reihenfolge, in der zugegriffen wird. */
export const FUTTER: Partial<Record<GebaeudeId, readonly WareId[]>> = {
  gefluegel: ['weizen', 'mais'],
  kuh: ['hafer', 'salat'],
  schaf: ['hafer', 'salat'],
  ziege: ['hafer', 'salat'],
  schwein: ['kartoffel'],
  pferd: ['hafer', 'karotte'],
}
