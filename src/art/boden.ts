import { KACHEL_BREITE as B, KACHEL_HOEHE as H, weltZuFeld } from '../core/raster.ts'
import { feldzufall, zufall } from '../core/zufall.ts'
import type { Farbe } from '../data/farben.ts'
import { Pixelbild } from './pixelbild.ts'

/** Welche Seiten eines Feldes an die Wildwiese grenzen. */
export interface Rand { nw: boolean; no: boolean; so: boolean; sw: boolean }

const OHNE_RAND: Rand = { nw: false, no: false, so: false, sw: false }

/** Liegt der Bildpunkt in der Raute? Die Rauten greifen lückenlos und ohne Überlappung ineinander. */
export function inRaute(x: number, y: number): boolean {
  const zeile = y < H / 2 ? y : H - 1 - y
  const halb = 2 * zeile + 1
  return x >= B / 2 - halb && x < B / 2 + halb
}

/** Weiches Rauschen mit Periode, damit Muster an den Rändern nahtlos weiterlaufen. */
function rauschen(startwert: number, x: number, y: number, weite: number, periodeX: number, periodeY: number): number {
  const gx = Math.floor(x / weite)
  const gy = Math.floor(y / weite)
  const fx = x / weite - gx
  const fy = y / weite - gy
  const wert = (i: number, j: number) => feldzufall(startwert, (((gx + i) % periodeX) + periodeX) % periodeX, (((gy + j) % periodeY) + periodeY) % periodeY)
  const glatt = (t: number) => t * t * (3 - 2 * t)
  const oben = wert(0, 0) + (wert(1, 0) - wert(0, 0)) * glatt(fx)
  const unten = wert(0, 1) + (wert(1, 1) - wert(0, 1)) * glatt(fx)
  return oben + (unten - oben) * glatt(fy)
}

/** Ein kurzes Grasbüschel: drei Halme, der linke vom Licht getroffen. */
function bueschel(setze: (x: number, y: number, f: Farbe) => void, x: number, y: number) {
  for (let h = 0; h < 5; h++) setze(x, y - h, h > 1 ? 'grasHell' : 'grasDunkel')
  for (let h = 0; h < 4; h++) setze(x - 2 - (h > 1 ? 1 : 0), y - h, h > 1 ? 'grasHell' : 'grasDunkel')
  for (let h = 0; h < 4; h++) setze(x + 2 + (h > 1 ? 1 : 0), y - h, 'grasDunkel')
  for (let i = -1; i <= 3; i++) setze(x + i, y + 1, 'grasDunkel')
}

/** Eine Bodenkachel aus kurzem Gras. `ton` wechselt von Feld zu Feld, damit das Raster ohne Linien erkennbar ist. */
export function graskachel(startwert: number, ton: 0 | 1, rand: Rand = OHNE_RAND): Pixelbild {
  const bild = new Pixelbild(B, H)
  const z = zufall(startwert * 7919 + 13)
  const grund: Farbe = ton === 0 ? 'gras' : 'grasMittel'
  const setze = (x: number, y: number, f: Farbe) => { if (inRaute(x, y)) bild.setze(x, y, f) }

  for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) setze(x, y, grund)

  // Kurze Striche statt Einzelpunkte, sonst wirkt die Wiese verrauscht
  for (let i = 0; i < 16; i++) {
    const x = Math.floor(z() * B)
    const y = Math.floor(z() * H)
    const f: Farbe = z() < 0.5 ? 'grasHell' : 'grasDunkel'
    setze(x, y, f)
    setze(x + 1, y, f)
    if (z() < 0.4) setze(x + 1, y - 1, f)
  }
  const anzahl = z() < 0.6 ? 1 : 2
  for (let i = 0; i < anzahl; i++) bueschel(setze, 22 + Math.floor(z() * 52), 14 + Math.floor(z() * 22))

  if (rand.nw || rand.no || rand.so || rand.sw) wildrand(bild, z, rand)
  return bild
}

/** Hohes Gras der Wildwiese ragt unregelmäßig in das Feld hinein. */
function wildrand(bild: Pixelbild, z: () => number, rand: Rand) {
  const wellen = Array.from({ length: 4 }, () => Array.from({ length: 13 }, () => 0.05 + z() * 0.1))
  // An den Ecken der Kachel überall gleich tief, damit die Kante von Feld zu Feld weiterläuft
  for (const w of wellen) { w[0] = 0.1; w[12] = 0.1 }
  const tiefe = (seite: number, t: number) => {
    const s = Math.min(11.999, Math.max(0, t * 12))
    const i = Math.floor(s)
    const w = wellen[seite]!
    return w[i]! + (w[i + 1]! - w[i]!) * (s - i)
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < B; x++) {
      if (!inRaute(x, y)) continue
      const f = weltZuFeld(x + 0.5 - B / 2, y + 0.5)
      const abstand = Math.min(
        rand.nw ? f.x - tiefe(0, f.y) : 1,
        rand.no ? f.y - tiefe(1, f.x) : 1,
        rand.so ? 1 - f.x - tiefe(2, f.y) : 1,
        rand.sw ? 1 - f.y - tiefe(3, f.x) : 1,
      )
      if (abstand < 0) bild.setze(x, y, 'grasDunkel')
      else if (abstand < 0.035) bild.setze(x, y, 'grasTief')
    }
  }
}

/** Nahtlos wiederholbares Stück Wildwiese für alles, was noch nicht zum eigenen Land gehört. */
export function wildwiese(startwert: number, breite: number, hoehe: number): Pixelbild {
  const bild = new Pixelbild(breite, hoehe)
  const setze = (x: number, y: number, f: Farbe) => bild.setze(((x % breite) + breite) % breite, ((y % hoehe) + hoehe) % hoehe, f)
  for (let y = 0; y < hoehe; y++) for (let x = 0; x < breite; x++) setze(x, y, 'grasDunkel')

  // Das hohe Gras steht in lockeren Gruppen. Höhe gestaucht, damit sie in der schrägen Ansicht flach auf dem Boden liegen.
  const dichte = (x: number, y: number) => {
    const grob = rauschen(startwert, x / 2, y, 64, breite / 128, hoehe / 64)
    const fein = rauschen(startwert + 1, x / 2, y, 16, breite / 32, hoehe / 16)
    return grob * 0.65 + fein * 0.35
  }
  const z = zufall(startwert)
  const zeile = 5
  // Von hinten nach vorn, damit vordere Halme die hinteren verdecken
  for (let y = 0; y < hoehe; y += zeile) {
    for (let x = 0; x < breite; x += 9) {
      const wurf = z()
      const px = x + Math.floor(z() * 9)
      const py = y + Math.floor(z() * zeile)
      const d = dichte(px % breite, py % hoehe)
      if (d > 0.56) { if (wurf < 0.75) halme(setze, z, px, py, d > 0.64) }
      else if (d > 0.48 && wurf < 0.3) halme(setze, z, px, py, false)
      else if (wurf < 0.05) { setze(px, py, 'grasMittel'); setze(px + 1, py, 'grasMittel') }
    }
  }
  return bild
}

/** Ein Schopf hohes Gras aus geneigten Halmen. Die linken trifft das Licht, unten bleibt es dunkel. */
function halme(setze: (x: number, y: number, f: Farbe) => void, z: () => number, x: number, y: number, hoch: boolean) {
  const anzahl = hoch ? 5 : 3
  for (let i = -3; i <= 3; i++) setze(x + i, y + 1, 'grasTief')
  for (let i = 0; i < anzahl; i++) {
    const laenge = (hoch ? 7 : 5) + Math.floor(z() * 3)
    const lage = i - (anzahl - 1) / 2
    for (let h = 0; h < laenge; h++) {
      const neigung = Math.round(lage * 1.5 + (lage * h * h) / 45)
      setze(x + neigung, y - h, h < 2 ? 'grasSchatten' : lage <= 0 && h > laenge - 4 ? 'grasMittel' : 'grasTief')
    }
  }
}
