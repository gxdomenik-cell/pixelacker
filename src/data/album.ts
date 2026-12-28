import type { GebietId } from './gebiete.ts'

export type Albumgruppe = 'wild' | 'fell' | 'fisch' | 'insekt'
export type Tageszeit = 'morgen' | 'tag' | 'abend' | 'nacht'
export type Jahreszeit = 'fruehling' | 'sommer' | 'herbst' | 'winter'

export interface Albumeintrag {
  name: string
  gruppe: Albumgruppe
  gebiete: readonly GebietId[]
  zeiten: readonly Tageszeit[]
  /** Dann häufiger zu sehen, aber nie ausschließlich */
  jahreszeit?: Jahreszeit
  /** 1 häufig bis 4 sehr selten */
  selten: number
  tier?: string
  farbe?: number
}

const immer = ['morgen', 'tag', 'abend', 'nacht'] as const
const hell = ['morgen', 'tag', 'abend'] as const
const dunkel = ['abend', 'nacht'] as const
const w = (name: string, gebiete: readonly GebietId[], zeiten: readonly Tageszeit[], selten: number, jahreszeit?: Jahreszeit): Albumeintrag => ({ name, gruppe: 'wild', gebiete, zeiten, selten, ...(jahreszeit ? { jahreszeit } : {}) })
const f = (name: string, selten: number, zeiten: readonly Tageszeit[] = immer, jahreszeit?: Jahreszeit): Albumeintrag => ({ name, gruppe: 'fisch', gebiete: ['see'], zeiten, selten, ...(jahreszeit ? { jahreszeit } : {}) })
const i = (name: string, gebiete: readonly GebietId[], zeiten: readonly Tageszeit[], selten: number, jahreszeit?: Jahreszeit): Albumeintrag => ({ name, gruppe: 'insekt', gebiete, zeiten, selten, ...(jahreszeit ? { jahreszeit } : {}) })
const p = (name: string, tier: string, farbe: number, selten: number): Albumeintrag => ({ name, gruppe: 'fell', gebiete: ['farm'], zeiten: immer, selten, tier, farbe })

export const ALBUM = {
  fuchs: w('Fuchs', ['wald', 'farm'], dunkel, 2, 'herbst'),
  igel: w('Igel', ['farm', 'dorf', 'wald'], dunkel, 1, 'herbst'),
  reh: w('Reh', ['wald', 'farm'], ['morgen', 'abend'], 1),
  eule: w('Eule', ['wald', 'dorf'], ['nacht'], 2),
  hase: w('Feldhase', ['farm', 'wald'], ['morgen', 'tag', 'abend'], 1, 'fruehling'),
  eichhoernchen: w('Eichhörnchen', ['wald', 'dorf'], hell, 1, 'herbst'),
  dachs: w('Dachs', ['wald'], ['nacht'], 3),
  waschbaer: w('Waschbär', ['dorf', 'wald', 'see'], ['nacht'], 2),
  hirsch: w('Hirsch', ['wald', 'berge'], ['morgen', 'abend'], 3, 'herbst'),
  wildschwein: w('Wildschwein', ['wald'], dunkel, 2),
  maus: w('Feldmaus', ['farm', 'dorf'], immer, 1),
  maulwurf: w('Maulwurf', ['farm'], ['morgen', 'nacht'], 2, 'fruehling'),
  frosch: w('Frosch', ['see', 'farm'], immer, 1, 'sommer'),
  schwan: w('Schwan', ['see'], hell, 2),
  storch: w('Storch', ['farm', 'see'], hell, 3, 'fruehling'),
  reiher: w('Graureiher', ['see'], ['morgen', 'tag'], 2),
  biber: w('Biber', ['see'], dunkel, 3),
  otter: w('Fischotter', ['see'], ['morgen', 'abend'], 3, 'winter'),
  steinbock: w('Steinbock', ['berge'], hell, 2),
  murmeltier: w('Murmeltier', ['berge'], ['tag'], 1, 'sommer'),
  adler: w('Steinadler', ['berge'], ['tag'], 4),
  luchs: w('Luchs', ['berge', 'wald'], ['nacht', 'morgen'], 4, 'winter'),
  specht: w('Buntspecht', ['wald'], ['morgen', 'tag'], 2, 'fruehling'),
  fledermaus: w('Fledermaus', ['dorf', 'berge'], ['nacht'], 2, 'sommer'),

  huhn_0: p('Weißes Huhn', 'huhn', 0, 1), huhn_1: p('Braunes Huhn', 'huhn', 1, 1), huhn_2: p('Schwarzes Huhn', 'huhn', 2, 2), huhn_3: p('Goldenes Huhn', 'huhn', 3, 4),
  ente_0: p('Weiße Ente', 'ente', 0, 1), ente_1: p('Stockente', 'ente', 1, 1), ente_2: p('Gefleckte Ente', 'ente', 2, 2), ente_3: p('Blaue Ente', 'ente', 3, 4),
  kuh_0: p('Schwarzbunte Kuh', 'kuh', 0, 1), kuh_1: p('Braune Kuh', 'kuh', 1, 1), kuh_2: p('Rotbunte Kuh', 'kuh', 2, 2), kuh_3: p('Silberne Kuh', 'kuh', 3, 4),
  schaf_0: p('Weißes Schaf', 'schaf', 0, 1), schaf_1: p('Cremefarbenes Schaf', 'schaf', 1, 1), schaf_2: p('Schwarzes Schaf', 'schaf', 2, 2), schaf_3: p('Rosa Schaf', 'schaf', 3, 4),
  ziege_0: p('Weiße Ziege', 'ziege', 0, 1), ziege_1: p('Braune Ziege', 'ziege', 1, 1), ziege_2: p('Gescheckte Ziege', 'ziege', 2, 2), ziege_3: p('Graublaue Ziege', 'ziege', 3, 4),
  schwein_0: p('Rosa Schwein', 'schwein', 0, 1), schwein_1: p('Geflecktes Schwein', 'schwein', 1, 1), schwein_2: p('Rotes Schwein', 'schwein', 2, 2), schwein_3: p('Schokoschwein', 'schwein', 3, 4),
  pferd_0: p('Braunes Pferd', 'pferd', 0, 1), pferd_1: p('Fuchspferd', 'pferd', 1, 1), pferd_2: p('Schimmel', 'pferd', 2, 2), pferd_3: p('Goldfalbe', 'pferd', 3, 4),
  esel_0: p('Grauer Esel', 'esel', 0, 1), esel_1: p('Brauner Esel', 'esel', 1, 1), esel_2: p('Dunkler Esel', 'esel', 2, 2), esel_3: p('Weißer Esel', 'esel', 3, 4),

  karpfen: f('Karpfen', 1), forelle: f('Forelle', 1), hecht: f('Hecht', 2), barsch: f('Flussbarsch', 1), zander: f('Zander', 2, dunkel), aal: f('Aal', 2, ['nacht']),
  wels: f('Wels', 3, ['nacht']), schleie: f('Schleie', 1, ['morgen', 'abend']), rotauge: f('Rotauge', 1), rotfeder: f('Rotfeder', 1, hell, 'sommer'), brasse: f('Brasse', 1),
  karausche: f('Karausche', 1), stichling: f('Stichling', 1, immer, 'fruehling'), saibling: f('Saibling', 2, immer, 'winter'), regenbogenforelle: f('Regenbogenforelle', 2, hell),
  aesche: f('Äsche', 2, hell, 'herbst'), quappe: f('Quappe', 3, ['nacht'], 'winter'), renke: f('Renke', 2, immer, 'winter'), giebel: f('Giebel', 1), stoer: f('Stör', 4),
  goldorfe: f('Goldorfe', 3, hell, 'sommer'), koi: f('Koi', 4, hell), mondfisch: f('Mondscheinfisch', 4, ['nacht']), alter_stiefel: f('Alter Stiefel', 2),

  zitronenfalter: i('Zitronenfalter', ['farm', 'dorf'], ['morgen', 'tag'], 1, 'fruehling'), tagpfauenauge: i('Tagpfauenauge', ['farm', 'dorf'], ['tag'], 1, 'sommer'),
  admiral: i('Admiral', ['farm', 'wald'], ['tag'], 2, 'herbst'), schwalbenschwanz: i('Schwalbenschwanz', ['farm', 'berge'], ['tag'], 3, 'sommer'),
  kohlweissling: i('Kohlweißling', ['farm'], hell, 1), blaeuling: i('Bläuling', ['dorf', 'see'], ['tag'], 2, 'sommer'), kleiner_fuchs: i('Kleiner Fuchs', ['dorf', 'wald'], ['tag'], 1),
  trauermantel: i('Trauermantel', ['wald'], ['tag', 'abend'], 3), apollofalter: i('Apollofalter', ['berge'], ['tag'], 4, 'sommer'), nachtpfauenauge: i('Nachtpfauenauge', ['wald', 'dorf'], ['nacht'], 3, 'fruehling'),
  mondspinner: i('Mondspinner', ['wald'], ['nacht'], 4), marienkaefer: i('Marienkäfer', ['farm', 'dorf'], hell, 1, 'fruehling'), maikaefer: i('Maikäfer', ['farm', 'wald'], ['abend'], 2, 'fruehling'),
  hirschkaefer: i('Hirschkäfer', ['wald'], ['abend', 'nacht'], 3, 'sommer'), rosenkaefer: i('Rosenkäfer', ['dorf'], ['tag'], 2, 'sommer'), gluehwuermchen: i('Glühwürmchen', ['wald', 'see', 'farm'], ['nacht'], 1, 'sommer'),
  libelle: i('Königslibelle', ['see'], hell, 1, 'sommer'), wasserlaeufer: i('Wasserläufer', ['see'], hell, 1), hummel: i('Hummel', ['farm', 'dorf', 'wald'], hell, 1), bergkaefer: i('Alpenbock', ['berge'], ['tag', 'abend'], 3),
} as const satisfies Record<string, Albumeintrag>

export type AlbumId = keyof typeof ALBUM
export const ALBUM_IDS = Object.keys(ALBUM) as AlbumId[]
export const eintrag = (id: AlbumId): Albumeintrag => ALBUM[id]
export const ALBUMGRUPPEN: Record<Albumgruppe, string> = { wild: 'Wilde Tiere', fell: 'Hoftiere', fisch: 'Fische', insekt: 'Schmetterlinge und Käfer' }
export const TAGESZEITEN: Record<Tageszeit, string> = { morgen: 'morgens', tag: 'tagsüber', abend: 'abends', nacht: 'nachts' }
export const JAHRESZEITEN: Record<Jahreszeit, string> = { fruehling: 'im Frühling', sommer: 'im Sommer', herbst: 'im Herbst', winter: 'im Winter' }
