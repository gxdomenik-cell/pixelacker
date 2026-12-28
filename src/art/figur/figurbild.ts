import type { Aussehen } from '../../core/figur.ts'
import { Pixelbild } from '../pixelbild.ts'
import { Flaeche } from './flaeche.ts'
import { masse, pose, type Haltung } from './gestalt.ts'
import { maleHaar } from './haar.ts'
import { haarRampe, kleineAugen, kopf, KOPFGROESSE, maleHals, maleKopf } from './kopf.ts'
import { hatKopfteil, maleHose, maleKoerper, maleKopfteil, maleOberteil, maleSchuhe } from './kleid.ts'

export type Ausschnitt = 'ganz' | 'gesicht'

/**
 * Zeichnet eine Figur aus ihren Maßen. `richtung` 0 bis 7: 0 schaut nach vorn, jede Stufe dreht um 45 Grad.
 * Die große Figur ist 192×320, die in der Welt 48×80 Punkte groß.
 */
export function figurbild(a: Aussehen, richtung: number, haltung: Haltung, bild: number, klein = false, ausschnitt: Ausschnitt = 'ganz'): Pixelbild {
  const m = masse(a)
  const p = pose(m, haltung, bild)
  const k = kopf(a, m, p)
  const winkel = (richtung * Math.PI) / 4
  const f = klein ? new Flaeche(48, 80, 0.238, 24, 77, winkel) : ausschnitt === 'gesicht' ? new Flaeche(192, 192, 1.95, 96, k.y * 1.95 + 146, winkel) : new Flaeche(192, 320, 0.94, 96, 311, winkel)
  maleKoerper(f, a, m, p, klein)
  maleHose(f, a, m, p, klein)
  maleSchuhe(f, a, m, p, klein)
  maleOberteil(f, a, m, p, klein)
  const haar = haarRampe(a)
  maleHals(f, a, m, p, k, klein)
  f.vergroessert(KOPFGROESSE, k.y, k.cz, () => {
    maleKopf(f, a, m, p, k, klein, haar)
    maleHaar(f, a, k, klein, haar, hatKopfteil(a) !== undefined)
    maleKopfteil(f, a, k)
  })
  const ziel = new Pixelbild(f.b, f.h)
  f.fertig(ziel)
  if (klein) kleineAugen(f, k, p.lidschlag, (x, y, w) => { if (f.teil[y * f.b + x] === 3) ziel.setzeWert(x, y, w) })
  return ziel
}
