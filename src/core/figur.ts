/** Aussehen einer Figur. Reine Daten, gezeichnet wird in src/art. */
export type Grundlage = 'frau' | 'mann'
export type Koerpertyp = 'zierlich' | 'schlank' | 'sportlich' | 'muskuloes' | 'kurvig' | 'kraeftig'

/** Jeder Regler geht von -3 bis 3, also sieben Schritte. */
export interface Koerperbau {
  groesse: number
  statur: number
  muskeln: number
  schultern: number
  taille: number
  huefte: number
  arme: number
  beine: number
  oberweite: number
}

export interface Gesicht {
  form: number
  augen: number
  brauen: number
  nase: number
  mund: number
  sommersprossen: number
  narbe: number
  muttermal: number
  makeup: number
}

export interface Outfit {
  oberteil: string
  oberteilFarbe: number
  hose: string
  hoseFarbe: number
  schuhe: string
  schuhFarbe: number
}

export interface Aussehen {
  grundlage: Grundlage
  typ: Koerpertyp
  koerper: Koerperbau
  gesicht: Gesicht
  haut: number
  haarfarbe: number
  augenfarbe: number
  frisur: string
  bart: string
  outfit: Outfit
}
