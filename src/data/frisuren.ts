/** Alle Frisuren und Bärte, zusammengesetzt aus Bausteinen. Längen sind Bildpunkte der großen Figur, gemessen vom Kinn nach unten. */
export type Frisurgruppe = 'fk' | 'fm' | 'mk' | 'mm'
export type Pony = 'keins' | 'gerade' | 'lang' | 'mikro' | 'rund' | 'flasche' | 'vorhang' | 'vorhangkurz' | 'seite' | 'seitelang' | 'komma' | 'zottel' | 'locken'
export type Ansatz = 'normal' | 'gerade' | 'spitz' | 'geheim' | 'kranz' | 'halb' | 'glatze'
export type Seiten = 'frei' | 'ohr' | 'kinn'
export type Struktur = 'glatt' | 'wellig' | 'lockig' | 'kringel' | 'kraus' | 'strubbel' | 'krepp' | 'glanz' | 'finger' | 'reihen' | 'wirbel'
/** p Pferdeschwanz, z geflochten, f Fischgrät, d Dutt, m wilder Dutt, b Bubble, s Schnecke am Ohr, r Rolle, k Kranz, w Puff, n Banane */
export type Zopfart = 'p' | 'z' | 'f' | 'd' | 'm' | 'b' | 's' | 'r' | 'k' | 'w' | 'n'
/** Art, Ort (rechts, hoch über Kinn, vorn), Länge, Dicke */
export type Zopf = readonly [Zopfart, number, number, number, number, number]
export interface Straehnen { art: 'zoepfchen' | 'locs' | 'twists'; n: number; laenge: number; dicke: number; kurz?: boolean }
export type Band = 'haarband' | 'stirnband' | 'schleife' | 'tuch' | 'klammer' | 'hippie'
export type Rasur = 'low' | 'mid' | 'high' | 'haut' | 'taper' | 'burst' | 'drop' | 'unter' | 'eine'

export interface Frisur {
  name: string
  /** Fülle oben, an den Seiten und hinten */
  o: number; s: number; h: number
  pony: Pony
  ansatz: Ansatz
  seiten: Seiten
  /** Höhe über dem Kinn, bis zu der das Haar im Nacken reicht */
  nacken: number
  struktur: Struktur
  /** Länge des offenen Haars unter dem Kinn */
  lang?: number
  /** Breite am unteren Ende, 1 ist so breit wie der Kopf */
  breit?: number
  /** Länge der vorderen Strähnen unter dem Kinn */
  vorn?: number
  scheitel?: 'mitte' | 'links' | 'rechts'
  /** Vorn länger als hinten */
  keil?: number
  /** Fransiges Ende, höher heißt zackiger */
  fransen?: number
  zopf?: readonly Zopf[]
  straehnen?: Straehnen
  band?: Band
  rasur?: Rasur
  linien?: boolean
  /** Tolle über der Stirn: Höhe und Breite */
  tolle?: readonly [number, number]
  /** Zacken: Länge und Anzahl */
  zacken?: readonly [number, number]
  /** Kamm in der Mitte: Höhe und Breite */
  kamm?: readonly [number, number]
  flach?: boolean
  /** Helle Spitzen */
  spitzen?: boolean
  /** Eng anliegend und nach hinten gekämmt */
  zurueck?: boolean
}

type Mehr = Partial<Omit<Frisur, 'name' | 'o' | 's' | 'h'>>
const f = (name: string, [o, s, h]: readonly [number, number, number], mehr: Mehr = {}): Frisur => ({ name, o, s, h, pony: 'keins', ansatz: 'normal', seiten: 'ohr', nacken: 9, struktur: 'glatt', ...mehr })
const m = (name: string, v: readonly [number, number, number], mehr: Mehr = {}) => f(name, v, { seiten: 'frei', nacken: 14, ...mehr })

const FRAUEN_KLASSISCH = [
  f('Klassischer Bob', [5, 4, 4], { seiten: 'kinn', lang: 1, pony: 'gerade' }),
  f('Pagenkopf', [6, 5, 5], { seiten: 'kinn', lang: -4, pony: 'rund', breit: 0.86 }),
  f('Bienenkorb', [25, 3, 9], { pony: 'seite', nacken: 12, struktur: 'glanz' }),
  f('Farrah-Welle', [7, 7, 5], { seiten: 'kinn', lang: 34, vorn: 26, breit: 1.35, struktur: 'wellig', pony: 'vorhang', fransen: 5 }),
  f('Fingerwellen', [2, 2, 2], { seiten: 'kinn', lang: -6, struktur: 'finger', pony: 'seite', scheitel: 'links' }),
  f('Wasserwelle', [4, 5, 4], { seiten: 'kinn', lang: 6, struktur: 'finger', pony: 'seitelang', scheitel: 'rechts', breit: 1.15 }),
  f('Victory Rolls', [4, 3, 4], { seiten: 'ohr', lang: 14, struktur: 'wellig', zopf: [['r', -11, 53, 9, 0, 9], ['r', 11, 53, 9, 0, 9]], breit: 1.1 }),
  f('Marilyn-Locken', [6, 6, 5], { seiten: 'kinn', lang: -2, struktur: 'lockig', pony: 'seite', scheitel: 'links' }),
  f('Audrey-Hochsteckfrisur', [7, 1.5, 3], { pony: 'mikro', nacken: 14, zopf: [['d', 0, 52, -16, 0, 13]], struktur: 'glanz' }),
  f('Französischer Dutt', [3, 1.5, 3], { zurueck: true, zopf: [['d', 0, 34, -26, 0, 10]], pony: 'seite' }),
  f('Banane', [5, 1.5, 4], { zurueck: true, zopf: [['n', 0, 32, -23, 26, 7]], pony: 'seitelang' }),
  f('Chignon', [3, 2, 2], { zopf: [['d', 0, 14, -23, 0, 10]], scheitel: 'mitte', pony: 'vorhangkurz' }),
  f('Strenger Ballettdutt', [1, 0.8, 1], { zurueck: true, seiten: 'frei', zopf: [['d', 0, 58, -7, 0, 9]], struktur: 'glanz' }),
  f('Gibson-Girl-Dutt', [13, 9, 9], { zopf: [['d', 0, 73, -2, 0, 10]], nacken: 16 }),
  f('Haarkranz', [2, 2, 2], { zopf: [['k', 0, 47, 0, 0, 5]], scheitel: 'mitte' }),
  f('Gretchenfrisur', [2, 2, 2], { zopf: [['k', 0, 41, 0, 0, 6]], pony: 'vorhangkurz', scheitel: 'mitte' }),
  f('Schneckenfrisur', [2, 2, 2], { zopf: [['s', -25, 24, -3, 0, 11], ['s', 25, 24, -3, 0, 11]], scheitel: 'mitte' }),
  f('Zwei Bauernzöpfe', [3, 2.5, 2], { zopf: [['z', -21, 8, 3, 46, 5.5], ['z', 21, 8, 3, 46, 5.5]], scheitel: 'mitte' }),
  f('Einzelner Bauernzopf', [3, 2, 3], { zopf: [['z', 0, 12, -20, 64, 7]], pony: 'gerade' }),
  f('Französischer Zopf', [4, 2, 4], { zurueck: true, zopf: [['z', 0, 24, -24, 62, 7]] }),
  f('Holländischer Zopf', [3, 2, 3], { zurueck: true, zopf: [['z', 0, 56, -8, 88, 7.5]] }),
  f('Fischgrätenzopf', [4, 3, 3], { zopf: [['f', 0, 12, -20, 72, 8]], pony: 'vorhang' }),
  f('Seitlicher Zopf', [4, 3, 3], { zopf: [['z', 20, 8, 5, 52, 7]], pony: 'seitelang', scheitel: 'links' }),
  f('Zwei Rattenschwänze', [3, 2, 2], { zopf: [['p', -24, 34, -4, 40, 7], ['p', 24, 34, -4, 40, 7]], pony: 'gerade', scheitel: 'mitte' }),
  f('Hoher Pferdeschwanz', [3, 1.5, 3], { zurueck: true, zopf: [['p', 0, 56, -15, 72, 9]] }),
  f('Tiefer Pferdeschwanz', [3, 2, 3], { zopf: [['p', 0, 14, -21, 58, 8]], scheitel: 'mitte' }),
  f('Seitlicher Pferdeschwanz', [4, 3, 3], { zopf: [['p', 23, 26, -4, 54, 8]], pony: 'rund' }),
  f('Halboffen mit Schleife', [4, 3, 4], { seiten: 'ohr', lang: 42, band: 'schleife' }),
  f('Halboffen geflochten', [3, 3, 4], { lang: 46, zopf: [['k', 0, 40, 0, 0, 4]], struktur: 'wellig' }),
  f('Lang und glatt mit Mittelscheitel', [3, 3, 3], { seiten: 'kinn', lang: 58, vorn: 40, scheitel: 'mitte' }),
  f('Lang und glatt mit Seitenscheitel', [4, 3.5, 4], { seiten: 'kinn', lang: 50, vorn: 30, scheitel: 'links', pony: 'seitelang' }),
  f('Lang mit geradem Pony', [4, 3.5, 4], { seiten: 'kinn', lang: 56, vorn: 34, pony: 'gerade' }),
  f('Lange Naturwellen', [5, 5, 5], { seiten: 'kinn', lang: 54, vorn: 36, struktur: 'wellig', breit: 1.3 }),
  f('Lange Korkenzieherlocken', [6, 6, 6], { seiten: 'kinn', lang: 48, vorn: 34, struktur: 'kringel', breit: 1.35 }),
  f('Dauerwelle', [8, 10, 8], { seiten: 'kinn', lang: 18, struktur: 'lockig', breit: 1.35, pony: 'locken' }),
  f('Kringellocken mit Band', [7, 7, 6], { seiten: 'kinn', lang: 8, struktur: 'kringel', band: 'haarband' }),
  f('Rachel-Stufenschnitt', [6, 5, 5], { seiten: 'kinn', lang: 18, vorn: 14, pony: 'vorhang', fransen: 6, breit: 1.12 }),
  f('Klassischer Stufenschnitt', [6, 4, 5], { seiten: 'kinn', lang: 30, fransen: 10, breit: 1.05, pony: 'seite' }),
  f('Föhnwelle', [9, 8, 7], { seiten: 'kinn', lang: 10, breit: 1.35, struktur: 'glanz', pony: 'seitelang' }),
  f('Vokuhila der 80er', [9, 3, 6], { lang: 26, fransen: 8, pony: 'zottel', struktur: 'strubbel', breit: 0.95 }),
  f('Krepplook', [8, 10, 7], { seiten: 'kinn', lang: 32, struktur: 'krepp', breit: 1.5 }),
  f('Pixie der 60er', [4, 1.5, 2.5], { seiten: 'frei', pony: 'gerade', nacken: 12 }),
  f('Twiggy-Kurzhaar', [3, 1.2, 2], { seiten: 'frei', pony: 'seite', scheitel: 'links', struktur: 'glanz' }),
  f('Bubikopf der 20er', [4, 4, 3], { seiten: 'kinn', lang: -9, pony: 'gerade', struktur: 'glanz' }),
  f('Kurze Locken der 50er', [6, 5, 5], { struktur: 'lockig', pony: 'locken', nacken: 6 }),
  f('Poodle-Frisur', [13, 1.5, 3], { struktur: 'lockig', pony: 'locken', nacken: 14, seiten: 'frei' }),
  f('Klassischer Afro', [15, 14, 14], { struktur: 'kraus', nacken: 6 }),
  f('Afro mit Haarband', [17, 12, 13], { struktur: 'kraus', nacken: 6, band: 'haarband' }),
  f('Kopftuch mit Pony', [4, 3, 4], { band: 'tuch', pony: 'locken', nacken: 8 }),
  f('Hippie-Haar mit Stirnband', [3, 4, 4], { seiten: 'kinn', lang: 62, vorn: 46, band: 'hippie', scheitel: 'mitte', struktur: 'wellig' }),
]

const FRAUEN_MODERN = [
  f('Wolf Cut', [9, 5, 6], { seiten: 'kinn', lang: 24, pony: 'zottel', struktur: 'strubbel', fransen: 11, breit: 0.95 }),
  f('Butterfly Cut', [8, 7, 6], { seiten: 'kinn', lang: 46, vorn: 8, pony: 'vorhang', fransen: 7, breit: 1.25 }),
  f('Moderner Shag', [8, 6, 5], { seiten: 'kinn', lang: 14, pony: 'zottel', struktur: 'wellig', fransen: 9 }),
  f('Curtain Bangs lang', [5, 4, 4], { seiten: 'kinn', lang: 54, vorn: 32, pony: 'vorhang', scheitel: 'mitte' }),
  f('Curtain Bangs mittellang', [5, 4, 4], { seiten: 'kinn', lang: 16, vorn: 10, pony: 'vorhang', scheitel: 'mitte' }),
  f('Bottleneck-Pony', [5, 4, 4], { seiten: 'kinn', lang: 30, vorn: 22, pony: 'flasche' }),
  f('Micro-Pony', [4, 3.5, 4], { seiten: 'kinn', lang: 8, pony: 'mikro' }),
  f('Hime Cut', [4, 4, 4], { seiten: 'kinn', lang: 62, vorn: -4, pony: 'gerade', struktur: 'glanz' }),
  f('Jellyfish Cut', [6, 7, 6], { seiten: 'kinn', lang: 50, pony: 'rund', breit: 0.55, vorn: -8 }),
  f('Octopus Cut', [9, 7, 6], { seiten: 'kinn', lang: 40, pony: 'zottel', breit: 0.7, fransen: 14, struktur: 'strubbel' }),
  f('French Bob', [5, 5, 4], { seiten: 'kinn', lang: -8, pony: 'gerade', struktur: 'wellig' }),
  f('Italian Bob', [8, 6, 6], { seiten: 'kinn', lang: 4, pony: 'seitelang', breit: 1.12, struktur: 'wellig' }),
  f('Micro Bob', [4, 4, 3], { seiten: 'kinn', lang: -13, scheitel: 'mitte' }),
  f('Blunt Bob', [3, 3.5, 3], { seiten: 'kinn', lang: 4, scheitel: 'mitte', struktur: 'glanz' }),
  f('Box Bob', [6, 7, 5], { seiten: 'kinn', lang: 2, scheitel: 'mitte', breit: 1.15 }),
  f('Bixie', [6, 3, 4], { seiten: 'ohr', nacken: 4, pony: 'vorhangkurz', fransen: 5, struktur: 'strubbel' }),
  f('Longbob glatt', [4, 3.5, 4], { seiten: 'kinn', lang: 13, vorn: 12, scheitel: 'mitte', struktur: 'glanz' }),
  f('Longbob gewellt', [6, 6, 5], { seiten: 'kinn', lang: 14, vorn: 10, scheitel: 'links', struktur: 'wellig', breit: 1.2, pony: 'seitelang' }),
  f('A-Linien-Bob', [5, 4, 4], { seiten: 'kinn', lang: 8, keil: 14, scheitel: 'links' }),
  f('Moderner Pixie', [7, 1.5, 3], { seiten: 'frei', pony: 'zottel', struktur: 'strubbel' }),
  f('Undercut-Pixie', [8, 0.8, 1], { seiten: 'frei', pony: 'seite', rasur: 'high' }),
  f('Pixie mit langem Pony', [6, 1.5, 3], { seiten: 'frei', pony: 'seitelang', scheitel: 'links' }),
  f('Undercut lang', [6, 3, 4], { lang: 44, rasur: 'unter', pony: 'seitelang', seiten: 'frei' }),
  f('Sidecut', [6, 4, 4], { seiten: 'kinn', lang: 36, rasur: 'eine', scheitel: 'links' }),
  f('Moderner Mullet', [6, 1.5, 5], { seiten: 'frei', lang: 22, pony: 'gerade', fransen: 8, breit: 0.8 }),
  f('Mixie', [7, 2, 5], { seiten: 'frei', lang: 6, pony: 'mikro', fransen: 6, struktur: 'strubbel', breit: 0.75 }),
  f('Kurzer Buzz Cut', [0.7, 0.6, 0.6], { seiten: 'frei', nacken: 12 }),
  f('Glass Hair', [2, 2.5, 2], { seiten: 'kinn', lang: 34, vorn: 30, struktur: 'glanz', scheitel: 'mitte' }),
  f('Beach Waves', [6, 6, 5], { seiten: 'kinn', lang: 28, vorn: 22, struktur: 'wellig', breit: 1.25, scheitel: 'rechts', fransen: 5 }),
  f('Mermaid Waves', [5, 6, 5], { seiten: 'kinn', lang: 78, vorn: 56, struktur: 'wellig', breit: 1.5 }),
  f('Hollywood-Wellen modern', [5, 5, 5], { seiten: 'kinn', lang: 34, vorn: 28, struktur: 'finger', breit: 1.2, scheitel: 'links', pony: 'seitelang' }),
  f('Blowout', [11, 9, 8], { seiten: 'kinn', lang: 36, vorn: 24, breit: 1.4, pony: 'vorhang', struktur: 'glanz' }),
  f('Space Buns', [3, 2, 2], { zopf: [['d', -15, 60, -3, 0, 10], ['d', 15, 60, -3, 0, 10]], scheitel: 'mitte', pony: 'vorhangkurz' }),
  f('Halboffene Space Buns', [3, 3, 3], { seiten: 'kinn', lang: 44, vorn: 28, zopf: [['d', -14, 60, -2, 0, 9], ['d', 14, 60, -2, 0, 9]], scheitel: 'mitte' }),
  f('Messy Bun', [5, 3, 3], { zopf: [['m', 0, 62, -9, 0, 12]], pony: 'vorhangkurz', struktur: 'strubbel' }),
  f('Sleek Bun', [1, 0.8, 1], { zurueck: true, zopf: [['d', 0, 12, -22, 0, 9]], struktur: 'glanz', scheitel: 'mitte' }),
  f('Clean-Girl-Dutt', [1, 0.8, 1], { zurueck: true, seiten: 'frei', zopf: [['d', 0, 38, -26, 0, 8]], struktur: 'glanz', scheitel: 'mitte' }),
  f('Halboffener Top Knot', [4, 3, 4], { seiten: 'kinn', lang: 28, zopf: [['m', 0, 62, -4, 0, 10]] }),
  f('Klammerfrisur', [5, 2.5, 4], { zopf: [['n', 0, 34, -23, 20, 8]], band: 'klammer', pony: 'vorhang' }),
  f('Bubble-Zopf', [2, 1, 2], { zurueck: true, zopf: [['b', 0, 52, -16, 74, 9]] }),
  f('Doppelter Bubble-Zopf', [2, 1.5, 2], { zopf: [['b', -22, 26, -4, 54, 7.5], ['b', 22, 26, -4, 54, 7.5]], scheitel: 'mitte' }),
  f('Boxer Braids', [1, 1, 1], { seiten: 'frei', zurueck: true, struktur: 'reihen', zopf: [['z', -13, 12, -17, 50, 5], ['z', 13, 12, -17, 50, 5]], scheitel: 'mitte' }),
  f('Box Braids lang', [2, 2, 2], { straehnen: { art: 'zoepfchen', n: 20, laenge: 66, dicke: 2.7 }, scheitel: 'mitte' }),
  f('Knotless Braids', [1.5, 1.5, 1.5], { straehnen: { art: 'zoepfchen', n: 26, laenge: 50, dicke: 2 }, scheitel: 'links' }),
  f('Fulani Braids', [1.5, 1, 1.5], { zurueck: true, struktur: 'reihen', straehnen: { art: 'zoepfchen', n: 14, laenge: 56, dicke: 2.3 }, zopf: [['z', -23, 18, 5, 32, 2.6], ['z', 23, 18, 5, 32, 2.6]] }),
  f('Cornrows mit Dutt', [1, 0.8, 1], { zurueck: true, seiten: 'frei', struktur: 'reihen', zopf: [['d', 0, 54, -17, 0, 10]] }),
  f('Faux Locs', [3, 3, 3], { straehnen: { art: 'locs', n: 18, laenge: 60, dicke: 3.4 }, scheitel: 'rechts' }),
  f('Twists mittellang', [4, 4, 3], { straehnen: { art: 'twists', n: 22, laenge: 20, dicke: 3 }, scheitel: 'mitte' }),
  f('Puff mit Baby Hair', [1.2, 1, 1.2], { zurueck: true, seiten: 'frei', ansatz: 'spitz', zopf: [['w', 0, 62, -8, 0, 17]] }),
  f('Curly Shag', [10, 9, 7], { seiten: 'kinn', lang: 14, struktur: 'kringel', pony: 'locken', breit: 1.2 }),
]

const MAENNER_KLASSISCH = [
  m('Klassischer Seitenscheitel', [5, 1.8, 2.5], { scheitel: 'links', pony: 'seite' }),
  m('Mittelscheitel der 90er', [5, 3, 3], { scheitel: 'mitte', pony: 'vorhangkurz', seiten: 'ohr' }),
  m('Pompadour', [7, 1.5, 2.5], { tolle: [15, 17], zurueck: true }),
  m('Elvis-Tolle', [7, 2.5, 3], { tolle: [12, 13], seiten: 'ohr', struktur: 'glanz' }),
  m('Entenschwanz', [6, 3.5, 5], { tolle: [8, 12], zopf: [['n', 0, 16, -23, 20, 4]], struktur: 'glanz', zurueck: true }),
  m('Slick Back', [3, 1.2, 2.5], { zurueck: true, struktur: 'glanz' }),
  m('Bürstenschnitt', [6, 1, 1.4], { zacken: [4, 60], flach: true }),
  m('Crew Cut', [3.2, 0.9, 1.2], { ansatz: 'gerade' }),
  m('Ivy League', [4, 1.2, 1.8], { scheitel: 'links', tolle: [4, 13] }),
  m('Flat Top', [13, 1, 1.5], { flach: true, ansatz: 'gerade' }),
  m('Butch Cut', [2, 1.5, 1.6], {}),
  m('Caesar-Schnitt', [2.6, 1.4, 1.8], { pony: 'mikro', ansatz: 'gerade' }),
  m('Topfschnitt', [6, 6, 5], { seiten: 'ohr', nacken: 24, pony: 'gerade' }),
  m('Pilzkopf', [7, 5, 5], { seiten: 'ohr', nacken: 8, pony: 'lang' }),
  m('Mod-Schnitt', [6, 3.5, 4], { seiten: 'ohr', nacken: 4, pony: 'zottel' }),
  m('Surfer-Mähne', [6, 6, 5], { seiten: 'kinn', lang: 12, struktur: 'wellig', scheitel: 'mitte', fransen: 7, breit: 1.12, spitzen: true }),
  m('Schulterlang der 70er', [6, 6, 5], { seiten: 'kinn', lang: 14, scheitel: 'mitte', breit: 1.2 }),
  m('Vokuhila klassisch', [6, 1.8, 5], { lang: 20, breit: 0.95, pony: 'seite', fransen: 5 }),
  m('Föhnfrisur der 80er', [10, 6, 6], { seiten: 'ohr', nacken: 5, tolle: [8, 17], struktur: 'glanz' }),
  m('Glam-Rock-Mähne', [14, 13, 8], { seiten: 'kinn', lang: 34, struktur: 'strubbel', breit: 1.6, fransen: 12, pony: 'zottel' }),
  m('Lange Metal-Mähne', [4, 4, 4], { seiten: 'kinn', lang: 66, vorn: 48, scheitel: 'mitte', breit: 1.2 }),
  m('Tiefer Pferdeschwanz', [3, 1.8, 3], { zurueck: true, zopf: [['p', 0, 14, -20, 44, 6]] }),
  m('Kleiner Nackenzopf', [4, 2, 3], { zopf: [['p', 0, 9, -17, 12, 3.5]], scheitel: 'rechts', pony: 'seite' }),
  m('Barocke Locken', [9, 9, 7], { seiten: 'kinn', lang: 48, vorn: 40, struktur: 'lockig', breit: 1.45, scheitel: 'mitte' }),
  m('Prinz-Eisenherz-Schnitt', [5, 5, 5], { seiten: 'kinn', lang: -2, pony: 'gerade', struktur: 'glanz' }),
  m('Mönchskranz', [2.5, 3, 3], { ansatz: 'kranz', seiten: 'ohr' }),
  m('Kurzer Naturhaarschnitt', [3.5, 2.6, 3], { struktur: 'kraus' }),
  m('Klassischer Afro', [13, 11, 11], { struktur: 'kraus', nacken: 8, seiten: 'ohr' }),
  m('High-Top-Fade der 80er', [22, 1, 1], { flach: true, struktur: 'kraus', rasur: 'high' }),
  m('Jheri Curls', [6, 7, 6], { seiten: 'ohr', lang: 6, struktur: 'kringel', breit: 1.1, spitzen: false }),
  m('Kurze Dreadlocks', [4, 3, 3], { seiten: 'ohr', straehnen: { art: 'locs', n: 22, laenge: -14, dicke: 3.2, kurz: true } }),
  m('Lange Dreadlocks', [4, 3, 4], { seiten: 'ohr', straehnen: { art: 'locs', n: 18, laenge: 48, dicke: 3.8 } }),
  m('Cornrows klassisch', [1.2, 0.8, 1.2], { zurueck: true, struktur: 'reihen', straehnen: { art: 'zoepfchen', n: 7, laenge: 6, dicke: 2.2, kurz: true } }),
  m('Irokese klassisch', [0.4, 0.4, 0.4], { kamm: [20, 4.5], rasur: 'haut' }),
  m('Liberty Spikes', [1, 0.6, 1], { zacken: [26, 13], rasur: 'mid' }),
  m('Stachelhaare der 90er', [4, 1.8, 2.5], { zacken: [10, 34], struktur: 'glanz' }),
  m('Frosted Tips', [4, 1.6, 2.2], { zacken: [7, 44], spitzen: true }),
  m('Boyband-Vorhang', [7, 4, 4], { seiten: 'ohr', pony: 'vorhang', scheitel: 'mitte', nacken: 10, struktur: 'glanz' }),
  m('Grunge-Haar', [5, 5, 4], { seiten: 'kinn', lang: 10, struktur: 'strubbel', scheitel: 'mitte', pony: 'vorhang', fransen: 9 }),
  m('Undercut der 20er', [5, 0.6, 0.8], { zurueck: true, rasur: 'high', scheitel: 'links', struktur: 'glanz' }),
  m('Wet Look der 30er', [1.6, 1, 1.6], { zurueck: true, struktur: 'finger', ansatz: 'spitz' }),
  m('Rockabilly-Tolle', [6, 1, 2], { tolle: [18, 12], rasur: 'low', struktur: 'glanz' }),
  m('Bauernschnitt', [5, 4, 4], { seiten: 'ohr', nacken: 18, pony: 'rund', fransen: 4, struktur: 'strubbel' }),
  m('Strubbelhaar', [6, 4, 4], { seiten: 'ohr', struktur: 'strubbel', pony: 'zottel', zacken: [7, 26] }),
  m('Halbglatze', [0, 2.2, 2.6], { ansatz: 'halb' }),
  m('Geheimratsecken kurz', [2.4, 1.2, 1.6], { ansatz: 'geheim' }),
  m('Glatze', [0, 0, 0], { ansatz: 'glatze' }),
  m('Samuraiknoten', [2, 1.4, 2], { zurueck: true, zopf: [['d', 0, 59, -10, 0, 6.5], ['p', 0, 60, -12, 12, 3]] }),
  m('Wikingerzopf', [5, 0.6, 1.2], { rasur: 'high', zurueck: true, zopf: [['z', 0, 40, -24, 62, 6]], struktur: 'reihen' }),
  m('Kinnlange Wellen', [6, 5, 5], { seiten: 'kinn', lang: 0, struktur: 'wellig', scheitel: 'mitte', breit: 1.1 }),
]

const MAENNER_MODERN = [
  m('Low Fade', [5, 1.3, 1.6], { rasur: 'low', pony: 'seite' }), m('Mid Fade', [5, 1.2, 1.4], { rasur: 'mid', tolle: [5, 14] }), m('High Fade', [5.5, 0.8, 1], { rasur: 'high', zacken: [4, 34] }),
  m('Skin Fade mit Tolle', [6, 0.5, 0.6], { rasur: 'haut', tolle: [11, 15] }), m('Taper Fade', [4.5, 1.8, 2], { rasur: 'taper', scheitel: 'links' }), m('Burst Fade', [6, 1.2, 2.6], { rasur: 'burst', struktur: 'lockig' }),
  m('Drop Fade', [4, 1.2, 1.4], { rasur: 'drop', ansatz: 'gerade' }), m('Textured Crop', [4.5, 1, 1.3], { rasur: 'mid', pony: 'zottel', struktur: 'strubbel' }), m('French Crop', [4, 1.1, 1.5], { rasur: 'mid', pony: 'mikro', ansatz: 'gerade' }),
  m('Crop mit Fade', [3.4, 0.6, 0.7], { rasur: 'high', pony: 'gerade' }), m('Edgar Cut', [5, 0.7, 0.8], { rasur: 'high', pony: 'gerade', ansatz: 'gerade', struktur: 'glanz' }), m('Buzz Cut mit Fade', [1, 0.6, 0.7], { rasur: 'mid' }),
  m('Buzz Cut mit Linien', [1.1, 0.8, 0.9], { rasur: 'low', linien: true }), m('Moderner Mullet', [6, 1.2, 4], { lang: 14, rasur: 'taper', breit: 0.8, struktur: 'wellig', pony: 'zottel' }), m('Burst-Fade-Mullet', [7, 0.8, 4], { lang: 10, rasur: 'burst', breit: 0.6, struktur: 'lockig' }),
  m('Modern Quiff', [6, 1, 1.4], { rasur: 'low', tolle: [10, 14], zurueck: true }), m('Textured Quiff', [6, 1.3, 1.6], { rasur: 'taper', tolle: [9, 14], struktur: 'strubbel', zacken: [6, 14] }), m('Messy Fringe', [6, 2, 2.4], { pony: 'zottel', struktur: 'strubbel', rasur: 'taper' }),
  m('Textured Fringe', [6.5, 1, 1.4], { pony: 'lang', rasur: 'mid', struktur: 'strubbel' }), m('Curly Fringe', [7, 1.2, 1.8], { pony: 'locken', rasur: 'mid', struktur: 'lockig' }), m('Middle Part modern', [7, 2, 2.4], { pony: 'vorhang', scheitel: 'mitte', rasur: 'taper' }),
  m('Two-Block-Cut', [7, 4, 4], { seiten: 'ohr', nacken: 26, pony: 'vorhangkurz', rasur: 'unter' }), m('Comma Hair', [7, 1.6, 2], { pony: 'komma', rasur: 'low', struktur: 'glanz' }), m('Wolf Cut', [9, 4, 5], { seiten: 'ohr', lang: 10, pony: 'zottel', struktur: 'strubbel', fransen: 10, breit: 0.85 }),
  m('E-Boy-Schnitt', [7, 3, 3], { seiten: 'ohr', nacken: 16, pony: 'vorhang', scheitel: 'mitte', struktur: 'wellig', spitzen: true }), m('Broccoli Cut', [10, 1, 1.4], { pony: 'locken', struktur: 'kringel', rasur: 'high' }), m('Flow', [6, 4, 4], { seiten: 'ohr', nacken: 3, struktur: 'wellig', zurueck: true }),
  m('Bro Flow lang', [6, 5, 5], { seiten: 'ohr', lang: 10, struktur: 'wellig', zurueck: true, breit: 1.05 }), m('Undercut lang', [6, 3, 4], { rasur: 'unter', lang: 16, pony: 'seitelang', scheitel: 'links' }), m('Undercut mit Zopf', [4, 0.6, 0.8], { rasur: 'unter', zurueck: true, zopf: [['p', 0, 50, -20, 34, 5]] }),
  m('Man Bun', [3.4, 1.8, 3], { zurueck: true, zopf: [['m', 0, 40, -25, 0, 8]] }), m('Top Knot', [4, 0.7, 0.9], { zurueck: true, rasur: 'high', zopf: [['d', 0, 62, -5, 0, 7.5]] }), m('Halboffener Man Bun', [4, 3, 4], { seiten: 'ohr', lang: 12, zurueck: true, zopf: [['m', 0, 48, -22, 0, 7]] }),
  m('Slick Back mit Fade', [4.4, 0.8, 1], { zurueck: true, rasur: 'mid', struktur: 'glanz' }), m('Side Part mit Fade', [5.4, 0.9, 1.1], { rasur: 'mid', scheitel: 'links', pony: 'seite' }), m('Hard Part', [5, 0.8, 1], { rasur: 'mid', scheitel: 'links', linien: true, tolle: [6, 13] }),
  m('Moderner Pompadour', [7, 0.8, 1.2], { rasur: 'mid', tolle: [14, 16], struktur: 'wellig' }), m('Faux Hawk', [4, 0.9, 1.2], { rasur: 'mid', kamm: [9, 8], zacken: [5, 16] }), m('Locken mit Fade', [8, 0.8, 1.2], { rasur: 'mid', struktur: 'lockig' }),
  m('Afro mit Fade', [10, 2, 3], { rasur: 'mid', struktur: 'kraus' }), m('Sponge Curls', [6, 1, 1.4], { rasur: 'mid', struktur: 'kringel', ansatz: 'gerade' }), m('360 Waves', [1.4, 1, 1.2], { struktur: 'wirbel', ansatz: 'gerade', rasur: 'taper' }),
  m('Kurze Twists', [4, 2, 2.4], { straehnen: { art: 'twists', n: 24, laenge: -30, dicke: 2.8, kurz: true } }), m('Twists mit Fade', [6, 0.9, 1.2], { rasur: 'mid', straehnen: { art: 'twists', n: 16, laenge: -34, dicke: 3, kurz: true } }), m('Dreads mit Fade', [6, 0.8, 1.2], { rasur: 'high', straehnen: { art: 'locs', n: 16, laenge: -22, dicke: 3.4, kurz: true } }),
  m('Box Braids kurz', [3, 2.4, 2.6], { seiten: 'ohr', straehnen: { art: 'zoepfchen', n: 22, laenge: -8, dicke: 2.6, kurz: true }, scheitel: 'mitte' }), m('Braids mit Fade', [2, 0.7, 1], { rasur: 'mid', struktur: 'reihen', zurueck: true, zopf: [['z', -6, 34, -23, 34, 3.4], ['z', 6, 34, -23, 34, 3.4]] }), m('Zöpfe nach hinten', [2, 1.2, 1.6], { struktur: 'reihen', zurueck: true, zopf: [['z', -9, 16, -20, 28, 3], ['z', 0, 16, -22, 30, 3], ['z', 9, 16, -20, 28, 3]] }),
  m('Spiky modern', [5, 1, 1.4], { rasur: 'low', zacken: [12, 22] }), m('Wellige Mittellänge', [7, 5, 5], { seiten: 'ohr', lang: -4, struktur: 'wellig', scheitel: 'rechts', pony: 'seitelang' }),
]

const nummeriert = (gruppe: Frisurgruppe, liste: readonly Frisur[]) => liste.map((e, i) => [`${gruppe}${i + 1}`, e] as const)
export const FRISUREN: Record<string, Frisur> = Object.fromEntries([...nummeriert('fk', FRAUEN_KLASSISCH), ...nummeriert('fm', FRAUEN_MODERN), ...nummeriert('mk', MAENNER_KLASSISCH), ...nummeriert('mm', MAENNER_MODERN)])
export const FRISUR_IDS = Object.keys(FRISUREN)
export const FRISURGRUPPEN: Record<Frisurgruppe, string> = { fk: 'Frauen klassisch', fm: 'Frauen modern', mk: 'Männer klassisch', mm: 'Männer modern' }
export const gruppeVon = (id: string) => id.slice(0, 2) as Frisurgruppe

export interface Bart {
  name: string
  /** 0 bis 1, wie dicht Stoppeln oder Haar stehen */
  dicht: number
  schnurr?: 'normal' | 'chevron' | 'zwirbel' | 'stift' | 'walross' | 'hufeisen' | 'lang'
  kinn?: 'voll' | 'spitz' | 'fleck' | 'anker' | 'ring' | 'rund' | 'balbo'
  /** Haar auf den Wangen: Höhe über dem Kinn */
  backen?: number
  /** Nur Koteletten */
  kotelette?: boolean
  /** Dicke und Länge unter dem Kinn */
  dick: number; lang?: number
  zopf?: boolean
}
const b = (name: string, dicht: number, dick: number, mehr: Partial<Bart>): Bart => ({ name, dicht, dick, ...mehr })
export const BAERTE: Record<string, Bart> = {
  b1: b('Dreitagebart', 0.42, 0.3, { schnurr: 'normal', kinn: 'voll', backen: 17 }), b2: b('Stoppeln kurz', 0.24, 0.3, { schnurr: 'normal', kinn: 'voll', backen: 14 }),
  b3: b('Schnurrbart klassisch', 1, 1.4, { schnurr: 'normal' }), b4: b('Chevron', 1, 1.8, { schnurr: 'chevron' }), b5: b('Handlebar', 1, 1.4, { schnurr: 'zwirbel' }), b6: b('Pencil-Schnurrbart', 1, 0.6, { schnurr: 'stift' }),
  b7: b('Walross', 1, 2.6, { schnurr: 'walross' }), b8: b('Hufeisen', 1, 1.5, { schnurr: 'hufeisen' }), b9: b('Ziegenbart', 1, 2, { kinn: 'spitz', lang: 10 }), b10: b('Van Dyke', 1, 1.6, { schnurr: 'zwirbel', kinn: 'spitz', lang: 6 }),
  b11: b('Kinnbart', 1, 1.6, { kinn: 'rund', lang: 3 }), b12: b('Soul Patch', 1, 1, { kinn: 'fleck' }), b13: b('Ankerbart', 1, 1.2, { schnurr: 'stift', kinn: 'anker', lang: 2 }), b14: b('Balbo', 1, 1.5, { schnurr: 'normal', kinn: 'balbo', lang: 2 }),
  b15: b('Circle Beard', 1, 1.3, { schnurr: 'normal', kinn: 'ring', lang: 1 }), b16: b('Kurzer Vollbart', 0.85, 1, { schnurr: 'normal', kinn: 'voll', backen: 18 }), b17: b('Gepflegter Vollbart', 1, 2.4, { schnurr: 'normal', kinn: 'voll', backen: 17, lang: 5 }),
  b18: b('Langer Vollbart', 1, 3, { schnurr: 'lang', kinn: 'voll', backen: 18, lang: 30 }), b19: b('Wikingerbart geflochten', 1, 2.8, { schnurr: 'lang', kinn: 'voll', backen: 18, lang: 12, zopf: true }), b20: b('Koteletten', 1, 1.8, { kotelette: true }),
}
export const BART_IDS = Object.keys(BAERTE)
