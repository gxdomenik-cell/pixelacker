import { feldZuWelt, weltZuFeld, type Punkt } from '../core/raster.ts'
import { ANSICHT } from '../data/ansicht.ts'

/** Was die Kamera zeigt: der Weltpunkt in der Bildmitte und die Gerätepunkte je Bildpunkt der Grafik. */
export interface Blick extends Punkt { zoom: number }

export interface Bild { breite: number; hoehe: number }

/**
 * Zoomstufen für diesen Bildschirm in Gerätepunkten. Immer ganzzahlig, damit jeder gezeichnete Bildpunkt gleich groß bleibt.
 * Nur auf einfachen Bildschirmen gibt es zusätzlich genau 0,5. Fallen Stufen zusammen, zählt jede nur einmal.
 */
export function zoomstufen(aufloesung: number): number[] {
  return [...new Set(ANSICHT.zoomstufen.map((s) => (s * aufloesung < 0.75 ? 0.5 : Math.max(1, Math.round(s * aufloesung)))))]
}

/** Die Stufe, die dem Zoom am nächsten liegt, gemessen als Verhältnis. */
export function naechsteStufe(zoom: number, stufen: readonly number[]): number {
  let beste = 0
  stufen.forEach((s, i) => { if (Math.abs(Math.log(zoom / s)) < Math.abs(Math.log(zoom / stufen[beste]!))) beste = i })
  return beste
}

export function bildZuWelt(b: Blick, bild: Bild, x: number, y: number): Punkt {
  return { x: b.x + (x - bild.breite / 2) / b.zoom, y: b.y + (y - bild.hoehe / 2) / b.zoom }
}

export function verschoben(b: Blick, dx: number, dy: number): Blick {
  return { ...b, x: b.x - dx / b.zoom, y: b.y - dy / b.zoom }
}

/** Zoomt so, dass der Weltpunkt unter dem Finger oder Mauszeiger dort bleibt. */
export function gezoomt(b: Blick, bild: Bild, zoom: number, x: number, y: number): Blick {
  const fest = bildZuWelt(b, bild, x, y)
  return { zoom, x: fest.x - (x - bild.breite / 2) / zoom, y: fest.y - (y - bild.hoehe / 2) / zoom }
}

/** Die Bildmitte bleibt immer über dem eigenen Land, so geht die Farm nie verloren. */
export function begrenzt(b: Blick, felder: number): Blick {
  const f = weltZuFeld(b.x, b.y)
  const klemme = (n: number) => Math.min(felder, Math.max(0, n))
  const p = feldZuWelt(klemme(f.x), klemme(f.y))
  return { ...b, ...p }
}

/** Linke obere Ecke für Phaser, auf ganze Gerätepunkte gerundet, damit beim Verschieben nichts flimmert. */
export function ecke(b: Blick, bild: Bild): Punkt {
  // Bei 0,5 ist nur jeder zweite Bildpunkt zu sehen. Der Versatz trifft ihn genau in der Mitte statt auf der Kante zum nächsten.
  const versatz = b.zoom === 0.5 ? 0.5 : 0
  const runde = (n: number) => Math.round(n * b.zoom) / b.zoom + versatz
  return { x: runde(b.x - bild.breite / 2 / b.zoom), y: runde(b.y - bild.hoehe / 2 / b.zoom) }
}

/** Weg und Restschwung nach `s` Sekunden. In einem Schritt gerechnet, damit es nicht vom Tempo des Geräts abhängt. */
export function ausgleiten(schwung: Punkt, s: number): { weg: Punkt; schwung: Punkt } {
  const rest = ANSICHT.schwungRest ** s
  const strecke = (1 - rest) / -Math.log(ANSICHT.schwungRest)
  return { weg: { x: schwung.x * strecke, y: schwung.y * strecke }, schwung: { x: schwung.x * rest, y: schwung.y * rest } }
}
