export interface Einstellungen {
  /** Beim ersten Start wird gefragt, ob mit Ton gespielt wird */
  gefragt: boolean
  musik: boolean
  effekte: boolean
  sparen: boolean
  gross: boolean
}
const NAME = 'pixelacker-einstellungen'
const STANDARD: Einstellungen = { gefragt: false, musik: false, effekte: false, sparen: false, gross: false }

/** Einstellungen gehören zum Gerät, nicht zum Spielstand. */
export function ladeEinstellungen(): Einstellungen {
  try {
    const alt = JSON.parse(localStorage.getItem(NAME) ?? '{}') as Record<string, unknown>
    return Object.fromEntries(Object.entries(STANDARD).map(([k, v]) => [k, typeof alt[k] === 'boolean' ? alt[k] : v])) as unknown as Einstellungen
  } catch { return { ...STANDARD } }
}
export function sichereEinstellungen(e: Einstellungen) { try { localStorage.setItem(NAME, JSON.stringify(e)) } catch { /* Im privaten Modus nicht möglich */ } }
