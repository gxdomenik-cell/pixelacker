/** Die ganze Palette des Spiels, höchstens 48 Farben (Abschnitt 3 im Bauplan). Gezeichnet wird nur mit diesen Tönen. */
export const FARBEN = {
  umriss: '#3E2723',
  grasHell: '#A3B95A',
  gras: '#8FA84A',
  grasMittel: '#839C43',
  grasDunkel: '#6F8B3A',
  grasTief: '#5C7733',
  grasSchatten: '#4A622C',
  erde: '#8A5A3A',
  erdeDunkel: '#6B4229',
  holz: '#B07A45',
  stroh: '#E0B24C',
  ziegel: '#B8503A',
  putz: '#F0DDB5',
  wasser: '#5E9CA8',
  stein: '#9A9088',
  akzent: '#F2C14E',
} as const

export type Farbe = keyof typeof FARBEN
