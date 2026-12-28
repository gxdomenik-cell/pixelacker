import type { Farbe } from '../data/farben.ts'
import { Pixelbild } from './pixelbild.ts'

/** App-Symbol: ein Stück Acker mit drei Ähren. Alles Wichtige liegt im inneren Kreis, damit runde Symbole nichts abschneiden. */
export function appSymbol(): Pixelbild {
  const bild = new Pixelbild(64, 64)
  const p = (x: number, y: number, f: Farbe) => bild.setze(x, y, f)
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) p(x, y, 'putz')

  // Block: Oberseite 40×20, darunter 7 Punkte Erde
  const oben = 31
  const halb = (y: number) => (y < 10 ? 2 * y + 1 : 2 * (19 - y) + 1)
  const seite = 7
  for (let x = -20; x < 20; x++) {
    const h = Math.floor((x < 0 ? -x - 1 : x) / 2)
    const kante = oben + 19 - h
    for (let y = 0; y <= seite; y++) p(32 + x, kante + y, y === seite ? 'umriss' : y === 0 ? 'grasSchatten' : x < 0 ? 'erde' : 'erdeDunkel')
    for (const y of [h - 1, h]) p(32 + x, oben + y, 'umriss')
  }
  for (let y = 0; y < 20; y++) for (let x = -halb(y); x < halb(y); x++) p(32 + x, oben + y, 'gras')
  for (let y = 9; y <= 9 + seite; y++) { p(11, oben + y, 'umriss'); p(52, oben + y, 'umriss') }
  // Zwei Furchen, die schräg über den Acker laufen
  for (const v of [-5, 1, 7]) for (let i = 0; i < 24; i++) {
    const x = 32 - 12 + i + v
    const y = oben + 10 - 6 + Math.floor(i / 2) - Math.floor(v / 2)
    p(x, y, 'erde')
    p(x, y + 1, 'erdeDunkel')
  }

  aehre(p, 24, 40, 17)
  aehre(p, 40, 40, 17)
  aehre(p, 32, 44, 25)
  return bild
}

function aehre(p: (x: number, y: number, f: Farbe) => void, x: number, unten: number, hoehe: number) {
  const spitze = unten - hoehe
  const korn = 13
  // Umriss zuerst, dann Halm und Körner darüber
  for (let y = 0; y < hoehe; y++) {
    const b = y < korn ? (y < 2 ? 1 : 3) : 1
    for (let i = -b; i <= b + 1; i++) p(x + i, spitze + y, 'umriss')
  }
  for (let i = 0; i <= 1; i++) p(x + i, spitze - 1, 'umriss')
  for (let y = korn - 1; y < hoehe; y++) { p(x, spitze + y, 'grasHell'); p(x + 1, spitze + y, 'grasDunkel') }
  for (let y = 0; y < korn - 1; y++) {
    p(x, spitze + y, 'akzent')
    p(x + 1, spitze + y, 'stroh')
    if (y < 2) continue
    if (y % 4 === 1) { p(x, spitze + y, 'holz'); p(x + 1, spitze + y, 'holz'); continue }
    p(x - 1, spitze + y, 'akzent')
    p(x + 2, spitze + y, 'stroh')
    if (y % 4 !== 2) { p(x - 2, spitze + y, 'akzent'); p(x + 3, spitze + y, 'holz') }
  }
}
