import { DEKO } from '../data/deko.ts'
import { bauplan, type GebaeudeId } from '../data/gebaeude.ts'
import { GEBIETE, HINDERNISSE, WACHSTUM_BEI, WILDWUCHS, type GebietId, type HindernisId } from '../data/gebiete.ts'
import type { Dekostueck, Gebaeude, Hindernis, Spielstand } from './stand.ts'
import { feldzufall } from './zufall.ts'

export type Gelaende = 'wiese' | 'wasser' | 'fels'

export const farmhausStufe = (s: Spielstand) => s.gebaeude.find((g) => g.typ === 'farmhaus')?.stufe ?? 1

/** Felder je Seite auf dieser Farmhaus-Stufe. Farm und Dorf wachsen alle zwei Stufen. */
export function rasterGroesse(gebiet: GebietId, farmhaus: number): number {
  const { rasterStart, rasterEnde } = GEBIETE[gebiet]
  const schritte = WACHSTUM_BEI.filter((a) => farmhaus >= a).length
  return rasterStart + Math.round(((rasterEnde - rasterStart) * schritte) / WACHSTUM_BEI.length)
}

/** Festes Gelände: der See hat Wasser, die Berge eine Felswand im Hintergrund. */
export function gelaende(gebiet: GebietId, x: number, y: number): Gelaende {
  if (gebiet === 'see') {
    const w = Math.atan2(y - 12.5, x - 18)
    const rand = 1 + 0.09 * Math.sin(w * 3 + 1) + 0.06 * Math.sin(w * 5)
    return Math.hypot((x - 17.5) / 10.5, (y - 12) / 8.5) < rand ? 'wasser' : 'wiese'
  }
  if (gebiet === 'berge') {
    const tief = (n: number) => 3 + 1.6 * Math.sin(n * 0.7) + Math.sin(n * 1.9)
    return x < tief(y) || y < tief(x + 9) ? 'fels' : 'wiese'
  }
  return 'wiese'
}

export const schluessel = (x: number, y: number) => y * 1000 + x

export type Belegt = { was: 'gebaeude'; g: Gebaeude } | { was: 'hindernis'; h: Hindernis } | { was: 'deko'; d: Dekostueck }

export function belegung(s: Spielstand, gebiet: GebietId): Map<number, Belegt> {
  const m = new Map<number, Belegt>()
  const fuelle = (x: number, y: number, b: number, t: number, e: Belegt) => { for (let j = 0; j < t; j++) for (let i = 0; i < b; i++) m.set(schluessel(x + i, y + j), e) }
  for (const d of s.deko) if (d.gebiet === gebiet) { const [b, t] = DEKO[d.art].groesse; fuelle(d.x, d.y, b, t, { was: 'deko', d }) }
  for (const h of s.hindernisse[gebiet]) { const n = HINDERNISSE[h.art].groesse; fuelle(h.x, h.y, n, n, { was: 'hindernis', h }) }
  for (const g of s.gebaeude) if (g.gebiet === gebiet) { const p = bauplan(g.typ); fuelle(g.x, g.y, p.breite, p.tiefe, { was: 'gebaeude', g }) }
  return m
}

/** Passt ein Rechteck auf diese Felder? Das Gebäude, das gerade verschoben wird, zählt nicht mit. */
export function flaecheFrei(s: Spielstand, gebiet: GebietId, x: number, y: number, breite: number, tiefe: number, ohne?: number, belegt = belegung(s, gebiet), wasserErlaubt = false): boolean {
  const n = rasterGroesse(gebiet, farmhausStufe(s))
  if (x < 0 || y < 0 || x + breite > n || y + tiefe > n) return false
  for (let j = 0; j < tiefe; j++) for (let i = 0; i < breite; i++) {
    const b = belegt.get(schluessel(x + i, y + j))
    if (b && !(b.was === 'gebaeude' && b.g.id === ohne) && !(b.was === 'deko' && b.d.id === ohne)) return false
    const boden = gelaende(gebiet, x + i, y + j)
    if (boden === 'fels' || (boden === 'wasser' && !wasserErlaubt)) return false
  }
  return true
}

/** Angelstege stehen am Ufer: mit einem Ende an Land, mit dem anderen im Wasser. */
export function passtHin(s: Spielstand, typ: GebaeudeId, x: number, y: number, ohne?: number, belegt?: Map<number, Belegt>): boolean {
  const p = bauplan(typ)
  if (!flaecheFrei(s, p.gebiet, x, y, p.breite, p.tiefe, ohne, belegt, typ === 'steg')) return false
  if (typ !== 'steg') return true
  let nass = 0
  for (let j = 0; j < p.tiefe; j++) for (let i = 0; i < p.breite; i++) if (gelaende('see', x + i, y + j) === 'wasser') nass++
  return nass >= 2 && nass <= 4
}

/** Ein freier Platz möglichst nah an der Mitte oder einem Wunschfeld. */
export function freierPlatz(s: Spielstand, typ: GebaeudeId, umX?: number, umY?: number): { x: number; y: number } | null {
  const p = bauplan(typ)
  const n = rasterGroesse(p.gebiet, farmhausStufe(s))
  const belegt = belegung(s, p.gebiet)
  const [mx, my] = [umX ?? n / 2, umY ?? n / 2]
  let bester: { x: number; y: number } | null = null
  let weite = Infinity
  for (let y = 0; y <= n - p.tiefe; y++) for (let x = 0; x <= n - p.breite; x++) {
    const d = Math.hypot(x + p.breite / 2 - mx, y + p.tiefe / 2 - my)
    if (d < weite && passtHin(s, typ, x, y, undefined, belegt)) { weite = d; bester = { x, y } }
  }
  return bester
}

/** Lässt neues Land zuwuchern. Schon Bekanntes bleibt, wie es ist. */
export function zuwuchern(s: Spielstand, gebiet: GebietId) {
  const alt = s.raster[gebiet]
  const n = rasterGroesse(gebiet, farmhausStufe(s))
  if (n <= alt) return
  s.raster[gebiet] = n
  const { dichte, mischung } = WILDWUCHS[gebiet]
  const arten = Object.entries(mischung) as [HindernisId, number][]
  const summe = arten.reduce((a, [, w]) => a + w, 0)
  const belegt = belegung(s, gebiet)
  const grundwert = s.startwert ^ (gebiet.charCodeAt(0) * 977)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (x < alt && y < alt) continue
    if (feldzufall(grundwert, x, y) >= dichte) continue
    // Rund um das Farmhaus ist schon etwas Platz
    if (gebiet === 'farm' && x > 6 && x < 17 && y > 7 && y < 15) continue
    let w = feldzufall(grundwert + 1, x, y) * summe
    const art = (arten.find(([, g]) => (w -= g) < 0) ?? arten[0]!)[0]
    const g = HINDERNISSE[art].groesse
    if (!flaecheFrei(s, gebiet, x, y, g, g, undefined, belegt)) continue
    const h: Hindernis = { art, x, y, rest: null }
    s.hindernisse[gebiet].push(h)
    for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) belegt.set(schluessel(x + i, y + j), { was: 'hindernis', h })
  }
}

/** Kürzester Weg um Gebäude und Gestrüpp herum. Liefert Feldmitten, leer wenn es keinen Weg gibt. */
export function finde(frei: (x: number, y: number) => boolean, von: { x: number; y: number }, nach: { x: number; y: number }, grenze = 4000): { x: number; y: number }[] {
  const start = { x: Math.floor(von.x), y: Math.floor(von.y) }
  const ziel = { x: Math.floor(nach.x), y: Math.floor(nach.y) }
  if (!frei(ziel.x, ziel.y)) return []
  const k = (p: { x: number; y: number }) => schluessel(p.x, p.y)
  const schaetze = (p: { x: number; y: number }) => { const [a, b] = [Math.abs(p.x - ziel.x), Math.abs(p.y - ziel.y)]; return Math.max(a, b) + 0.41 * Math.min(a, b) }
  const rand = [{ ...start, f: schaetze(start) }]
  const weg = new Map<number, number>([[k(start), 0]])
  const her = new Map<number, { x: number; y: number }>()
  let runden = 0
  while (rand.length > 0 && runden++ < grenze) {
    let b = 0
    for (let i = 1; i < rand.length; i++) if (rand[i]!.f < rand[b]!.f) b = i
    const p = rand.splice(b, 1)[0]!
    if (p.x === ziel.x && p.y === ziel.y) {
      const pfad = [{ x: p.x + 0.5, y: p.y + 0.5 }]
      let h = her.get(k(p))
      while (h) { pfad.unshift({ x: h.x + 0.5, y: h.y + 0.5 }); h = her.get(k(h)) }
      return pfad.slice(1)
    }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue
      const q = { x: p.x + dx, y: p.y + dy }
      if (!frei(q.x, q.y)) continue
      // Nicht schräg durch Ecken schlüpfen
      if (dx !== 0 && dy !== 0 && (!frei(p.x + dx, p.y) || !frei(p.x, p.y + dy))) continue
      const g = weg.get(k(p))! + (dx !== 0 && dy !== 0 ? 1.41 : 1)
      if (g >= (weg.get(k(q)) ?? Infinity)) continue
      weg.set(k(q), g)
      her.set(k(q), { x: p.x, y: p.y })
      rand.push({ ...q, f: g + schaetze(q) })
    }
  }
  return []
}
