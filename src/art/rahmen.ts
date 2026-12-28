import type { Farbe } from '../data/farben.ts'
import { Pixelbild } from './pixelbild.ts'
import { korn } from './zeichnen.ts'

/** Breite des Holzrahmens in gezeichneten Punkten */
export const RAND = 9
const KANTE = 24

/** Holzrahmen für Tafeln: vier Ecken mit Beschlag, dazwischen Bretter, die sich wiederholen. Die Mitte bleibt frei. */
export function holzrahmen(): Pixelbild {
  const n = RAND * 2 + KANTE
  const b = new Pixelbild(n, n)
  // Tiefe von außen nach innen
  const lagen: Farbe[] = ['umriss', 'holzHell', 'holz', 'holz', 'holz', 'holz', 'holzDunkel', 'umriss', 'putzDunkel']
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const [ex, ey] = [Math.min(x, n - 1 - x), Math.min(y, n - 1 - y)]
    const d = Math.min(ex, ey)
    if (d >= RAND) continue
    if (ex + ey < 2) continue
    const waagrecht = ey <= ex
    let f = lagen[d]!
    // Maserung läuft entlang des Bretts und wiederholt sich nahtlos
    if (d > 1 && d < 6) { const t = ((waagrecht ? x : y) - RAND + KANTE) % KANTE; if (korn(Math.floor(t / 6), d, 3) < 0.35) f = 'holzDunkel'; else if (korn(Math.floor(t / 4), d, 9) < 0.18) f = 'holzHell' }
    b.setze(x, y, f)
  }
  // Eckbeschläge
  for (const [cx, cy] of [[4, 4], [n - 5, 4], [4, n - 5], [n - 5, n - 5]] as const) {
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const d = Math.abs(x) + Math.abs(y); if (d <= 4 && Math.max(Math.abs(x), Math.abs(y)) <= 3) b.setze(cx + x, cy + y, d > 3 ? 'umriss' : x + y < -1 ? 'akzent' : x + y > 1 ? 'strohDunkel' : 'stroh') }
    b.setze(cx, cy, 'umriss')
  }
  return b
}

/** Papier hinter den Texten, kachelbar. */
export function papier(): Pixelbild {
  const n = 48
  const b = new Pixelbild(n, n)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) b.setze(x, y, korn(Math.floor(x / 5), y, 21) < 0.035 ? 'putz' : 'putzHell')
  return b
}

/** Brett für Leisten und Überschriften, kachelbar in beide Richtungen. */
export function brett(): Pixelbild {
  const [w, h] = [96, 32]
  const b = new Pixelbild(w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const reihe = Math.floor(y / 16)
    const v = y % 16
    const stoss = (x + reihe * 37) % w === 0
    const k = korn(Math.floor(((x + reihe * 37) % w) / 9), v + reihe * 40, 5)
    b.setze(x, y, v === 15 || stoss ? 'holzTief' : v === 0 ? 'holzHell' : k < 0.16 ? 'holzDunkel' : k > 0.93 ? 'holzHell' : 'holz')
  }
  return b
}
