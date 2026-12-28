import { bauplan, type GebaeudeId } from '../data/gebaeude.ts'
import { WIRTSCHAFT as W } from '../data/wirtschaft.ts'
import type { Kosten } from './stand.ts'

/** Rundet auf angenehme Zahlen, ohne kleine Beträge zu verfälschen. */
export function rund(n: number): number {
  if (n < 100) return Math.round(n)
  const stelle = 10 ** (Math.floor(Math.log10(n)) - 1)
  return Math.round(n / (stelle / 2)) * (stelle / 2)
}

const wachstum = (stufe: number, frueh: number, spaet: number) =>
  frueh ** (Math.min(stufe, W.spaetAb - 1) - 1) * spaet ** Math.max(0, stufe - (W.spaetAb - 1))

const rabatt = (stufe: number) => W.anfangsrabatt[stufe - 1] ?? 1
const holzrabatt = (stufe: number) => W.anfangsrabattHolz[stufe - 1] ?? 1

/** Preis, um `stufe` zu erreichen. Stufe 1 ist der Neubau. */
export function kosten(typ: GebaeudeId, stufe: number): Kosten {
  const name = `${typ}${stufe}`
  let k = preisliste.get(name)
  if (!k) preisliste.set(name, k = berechneKosten(typ, stufe))
  return { ...k }
}
const preisliste = new Map<string, Kosten>()

function berechneKosten(typ: GebaeudeId, stufe: number): Kosten {
  const p = bauplan(typ)
  const mal = rabatt(stufe) * (typ === 'farmhaus' ? W.farmhausFaktor : 1)
  // Stein gibt es erst in den Bergen, und die öffnen sich mit Farmhaus 11. Der Schritt dorthin kommt deshalb ohne aus.
  const steinAb = typ === 'farmhaus' ? W.steinAb + 1 : W.steinAb
  const holz = p.holz * wachstum(stufe, W.holzWachstum, W.holzSpaetWachstum) * holzrabatt(stufe) * (typ === 'farmhaus' ? W.farmhausHolzFaktor : 1)
  return {
    muenzen: rund(p.muenzen * wachstum(stufe, W.kostenWachstum, W.spaetWachstum) * mal),
    holz: rund(holz),
    stein: stufe >= steinAb ? rund(holz * W.steinAnteil) : 0,
    barren: stufe >= W.barrenAb ? rund(holz * W.barrenAnteil) : 0,
  }
}

/** Bauzeit bis zu dieser Stufe in Sekunden, höchstens vier Stunden. */
export const bauzeit = (typ: GebaeudeId, stufe: number) => Math.min(W.bauzeitHoechst, Math.round(bauplan(typ).bauzeit * W.bauzeitWachstum ** (stufe - 1)))

const FAKTOREN = Array.from({ length: W.hoechststufe + 1 }, (_, n) => (n < 1 ? 0 : W.ertragWachstum ** (n - 1)))
export const ertragsfaktor = (stufe: number) => FAKTOREN[stufe] ?? 0

export const klemme = (n: number, von: number, bis: number) => Math.min(bis, Math.max(von, n))

/** Vier Bauphasen: 1–5, 6–10, 11–15, 16–20 */
export const bauphase = (stufe: number) => klemme(Math.floor((stufe - 1) / 5), 0, 3)
