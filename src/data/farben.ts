/** Die ganze Palette der Spielwelt, höchstens 48 Farben (Abschnitt 3 im Bauplan). Haut-, Haar- und Stofftöne der Figuren stehen in figur.ts und kleidung.ts. */
export const FARBEN = {
  umriss: '#3E2723',
  grasHell: '#A3B95A',
  gras: '#8FA84A',
  grasMittel: '#839C43',
  grasDunkel: '#6F8B3A',
  grasTief: '#5C7733',
  grasSchatten: '#4A622C',
  laubHell: '#86B255',
  laub: '#5B8F45',
  laubDunkel: '#3D6B3C',
  laubTief: '#2B4E34',
  erdeHell: '#A8774E',
  erde: '#8A5A3A',
  erdeDunkel: '#6B4229',
  holzHell: '#D0A067',
  holz: '#B07A45',
  holzDunkel: '#8A5833',
  holzTief: '#5E3C27',
  strohHell: '#F2D284',
  stroh: '#E0B24C',
  strohDunkel: '#B98638',
  ziegelHell: '#D57A56',
  ziegel: '#B8503A',
  ziegelDunkel: '#863729',
  putzHell: '#FCF2DA',
  putz: '#F0DDB5',
  putzDunkel: '#D2B98C',
  wasserHell: '#94C6CA',
  wasser: '#5E9CA8',
  wasserDunkel: '#407788',
  steinHell: '#C4BCB1',
  stein: '#9A9088',
  steinDunkel: '#6F6760',
  steinTief: '#4C4643',
  akzent: '#F2C14E',
  gold: '#D6962A',
  orange: '#DD8338',
  rot: '#C43D3D',
  rosa: '#EBA3A6',
  lila: '#8A66A6',
  lilaHell: '#C2A3D2',
  blau: '#4C7DB3',
  blauHell: '#A0C6E2',
  nacht: '#2D3459',
  weiss: '#FFFBF0',
  schnee: '#E4EDF2',
  schneeSchatten: '#B4C5D3',
  haut: '#E6B58C',
} as const

export type Farbe = keyof typeof FARBEN

/** Reihen von hell nach dunkel. Daraus ergibt sich zu jeder Farbe die nächste Schattenstufe. */
const REIHEN: readonly (readonly Farbe[])[] = [
  ['grasHell', 'gras', 'grasMittel', 'grasDunkel', 'grasTief', 'grasSchatten', 'laubTief'],
  ['laubHell', 'laub', 'laubDunkel', 'laubTief'],
  ['erdeHell', 'erde', 'erdeDunkel', 'umriss'],
  ['holzHell', 'holz', 'holzDunkel', 'holzTief', 'umriss'],
  ['strohHell', 'stroh', 'strohDunkel', 'holzDunkel'],
  ['ziegelHell', 'ziegel', 'ziegelDunkel', 'umriss'],
  ['putzHell', 'putz', 'putzDunkel', 'holz'],
  ['wasserHell', 'wasser', 'wasserDunkel', 'nacht'],
  ['steinHell', 'stein', 'steinDunkel', 'steinTief', 'umriss'],
  ['akzent', 'gold', 'strohDunkel'],
  ['orange', 'ziegel'],
  ['rosa', 'rot', 'ziegelDunkel'],
  ['lilaHell', 'lila', 'nacht'],
  ['blauHell', 'blau', 'nacht'],
  ['weiss', 'schnee', 'schneeSchatten', 'stein'],
  ['haut', 'holz'],
]
const DUNKLER = new Map<Farbe, Farbe>()
const HELLER = new Map<Farbe, Farbe>()
for (const r of REIHEN) for (let i = 0; i + 1 < r.length; i++) {
  if (!DUNKLER.has(r[i]!)) DUNKLER.set(r[i]!, r[i + 1]!)
  if (!HELLER.has(r[i + 1]!)) HELLER.set(r[i + 1]!, r[i]!)
}
export const dunkler = (f: Farbe): Farbe => DUNKLER.get(f) ?? f
export const heller = (f: Farbe): Farbe => HELLER.get(f) ?? f
