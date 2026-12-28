import { Pixelbild } from './pixelbild.ts'
import { ellipse, korn, rechteck } from './zeichnen.ts'

export const BUEHNE = { hoehe: 400, boden: 306 } as const

/** Kleine Bühne für die Charaktererstellung: Himmel, Hügel und ein Holzpodest. Die Füße stehen in der Mitte bei `boden`. */
export function buehnenbild(w = 420): Pixelbild {
  const { hoehe: h, boden } = BUEHNE
  const b = new Pixelbild(w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const huegel1 = 196 + Math.sin(x * 0.019 + 1) * 17 + Math.sin(x * 0.051) * 4
    const huegel2 = 232 + Math.sin(x * 0.024 + 3.4) * 13
    const stufe = Math.floor(y / 6)
    const k = korn(Math.floor(x / 3), stufe, 4)
    if (y > huegel2) b.setze(x, y, y > huegel2 + 3 && korn(Math.floor(x / 4), Math.floor(y / 2), 9) < 0.08 ? 'grasHell' : y < huegel2 + 3 ? 'grasHell' : 'gras')
    else if (y > huegel1) b.setze(x, y, y < huegel1 + 3 ? 'gras' : korn(Math.floor(x / 5), Math.floor(y / 3), 2) < 0.1 ? 'gras' : 'grasMittel')
    else b.setze(x, y, y < 70 + k * 14 ? 'blauHell' : y < 140 + k * 14 ? 'wasserHell' : 'schnee')
  }
  // Wolken
  for (const [cx, cy, r] of [[w / 2 - 140, 58, 20], [w / 2 + 120, 90, 26], [w / 2 + 20, 34, 15], [w / 2 - 330, 96, 24], [w / 2 + 320, 50, 20]] as const) { for (const [dx, dy, f] of [[-1.1, 0.25, 0.75], [0, 0, 1], [1.05, 0.3, 0.7]] as const) ellipse(b, cx + dx * r, cy + dy * r, r * f, r * f * 0.62, 'weiss'); rechteck(b, cx - r * 1.7, cy + r * 0.5, r * 3.4, r * 0.35, 'schnee') }
  // Podest aus Brettern
  const cx = w / 2
  for (let y = -26; y <= 44; y++) for (let x = -104; x <= 104; x++) {
    const oben = (x / 104) ** 2 + (y / 26) ** 2 <= 1
    const unten = (x / 104) ** 2 + ((y - 14) / 26) ** 2 <= 1
    if (!oben && !(unten && y > 0)) continue
    const kante = !oben
    const fuge = kante ? Math.abs((x + 400) % 26) < 1 : Math.abs((x * 0.5 + y * 2 + 600) % 24) < 1.5
    b.setze(cx + x, boden + 4 + y, fuge ? 'holzTief' : kante ? 'holzDunkel' : korn(Math.floor((x * 0.5 + y * 2 + 600) / 24), Math.floor(x / 14), 3) < 0.25 ? 'holzHell' : 'holz')
  }
  for (let x = -104; x <= 104; x++) for (const [m, f] of [[0, 'holzHell'], [14, 'umriss']] as const) { const y = 26 * Math.sqrt(1 - (x / 104) ** 2); b.setze(cx + x, boden + 4 + Math.round(y + m), f) }
  ellipse(b, cx, boden + 1, 44, 9, 'holzDunkel')
  return b
}
