import { ANFANGSFIGUR, HAARTOENE, HAUTTOENE, AUGENTOENE, GESICHT, KOERPERTYPEN, NACHNAMEN, REGLERWEITE, VORNAMEN } from '../data/figur.ts'
import { BART_IDS, FRISUR_IDS } from '../data/frisuren.ts'
import { KLEIDUNG_IDS, KLEIDUNG, STOFFFARBEN } from '../data/kleidung.ts'
import type { Aussehen, Koerperbau, Koerpertyp } from './figur.ts'
import { zufall, type Zufall } from './zufall.ts'

const aus = <T>(z: Zufall, liste: readonly T[]): T => liste[Math.floor(z() * liste.length)]!
const alltag = (teil: string) => KLEIDUNG_IDS.filter((id) => KLEIDUNG[id]!.teil === teil && (KLEIDUNG[id]!.quelle === 'start' || KLEIDUNG[id]!.quelle === 'schneider'))
const [OBERTEILE, HOSEN, SCHUHE] = ['oberteil', 'hose', 'schuhe'].map(alltag) as [string[], string[], string[]]
/** Natürliche Haartöne stehen vorn in der Tabelle, bunte hinten. Bunt trägt nur jede zehnte Person. */
const NATUERLICH = 27

/** Zufälliges Aussehen, auch für den Knopf „Zufall“ in der Charaktererstellung. Bunt gemischt, immer erwachsen. */
export function zufallsfigur(z: Zufall, teile: readonly [readonly string[], readonly string[], readonly string[]] = [OBERTEILE, HOSEN, SCHUHE], grundlage = z() < 0.5 ? ('frau' as const) : ('mann' as const)): Aussehen {
  const bau = Object.fromEntries(Object.keys(ANFANGSFIGUR.koerper).map((k) => [k, Math.max(-REGLERWEITE, Math.min(REGLERWEITE, Math.round((z() + z() + z() - 1.5) * 2.6)))])) as unknown as Koerperbau
  const passend = FRISUR_IDS.filter((f) => f.startsWith(grundlage[0]!))
  const seltener = (n: number, chance: number) => (z() < chance ? 1 + Math.floor(z() * (n - 1)) : 0)
  return {
    grundlage, typ: aus(z, Object.keys(KOERPERTYPEN) as Koerpertyp[]), koerper: bau,
    gesicht: {
      form: Math.floor(z() * GESICHT.form.length), augen: Math.floor(z() * GESICHT.augen.length), brauen: Math.floor(z() * GESICHT.brauen.length), nase: Math.floor(z() * GESICHT.nase.length), mund: Math.floor(z() * GESICHT.mund.length),
      sommersprossen: seltener(GESICHT.sommersprossen.length, 0.25), narbe: seltener(GESICHT.narbe.length, 0.06), muttermal: seltener(GESICHT.muttermal.length, 0.15), makeup: seltener(GESICHT.makeup.length, grundlage === 'frau' ? 0.4 : 0.04),
    },
    haut: Math.floor(z() * HAUTTOENE.length), haarfarbe: Math.floor(z() * (z() < 0.1 ? HAARTOENE.length : NATUERLICH)), augenfarbe: Math.floor(z() * AUGENTOENE.length),
    frisur: aus(z, passend), bart: grundlage === 'mann' && z() < 0.45 ? aus(z, BART_IDS) : '',
    outfit: { oberteil: aus(z, teile[0]), oberteilFarbe: Math.floor(z() * STOFFFARBEN.length), hose: aus(z, teile[1]), hoseFarbe: Math.floor(z() * STOFFFARBEN.length), schuhe: aus(z, teile[2]), schuhFarbe: Math.floor(z() * 12) },
  }
}

export interface Bewohner { nr: number; vorname: string; nachname: string; aussehen: Aussehen }

/** Bewohner Nummer `nr`. Immer dieselbe Person bei gleichem Startwert, gespeichert werden muss dafür nichts. */
export function bewohner(startwert: number, nr: number): Bewohner {
  const z = zufall(Math.imul(nr + 1, 2654435761) ^ startwert)
  z()
  const aussehen = zufallsfigur(z)
  return { nr, vorname: aus(z, VORNAMEN[aussehen.grundlage]), nachname: aus(z, NACHNAMEN), aussehen }
}
