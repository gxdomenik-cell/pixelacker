import { expect, test } from 'vitest'
import { graskachel, inRaute, wildwiese } from '../src/art/boden.ts'
import { bodenkacheln, kachelFuer } from '../src/art/bodensatz.ts'
import { appSymbol } from '../src/art/symbol.ts'
import type { Pixelbild } from '../src/art/pixelbild.ts'
import { FARBEN } from '../src/data/farben.ts'

const farben = (b: Pixelbild) => {
  const s = new Set<string>()
  for (let i = 0; i < b.daten.length; i += 4) if (b.daten[i + 3]! > 0) s.add(`#${[...b.daten.subarray(i, i + 3)].map((n) => n.toString(16).padStart(2, '0')).join('')}`.toUpperCase())
  return s
}

test('Die Palette hat höchstens 48 verschiedene Farben, alle Grafiken halten sich daran', () => {
  const palette: string[] = Object.values(FARBEN)
  expect(new Set(palette).size).toBe(palette.length)
  expect(palette.length).toBeLessThanOrEqual(48)
  for (const b of [bodenkacheln(1), wildwiese(1, 256, 128), appSymbol()]) for (const f of farben(b)) expect(palette).toContain(f)
})

test('Die Rauten decken den Boden lückenlos und ohne Überlappung ab', () => {
  // Alle Nachbarn, die das Rechteck einer Kachel berühren können
  const lagen = [[0, 0], [48, 24], [-48, 24], [48, -24], [-48, -24]] as const
  for (let y = 0; y < 48; y++) for (let x = 0; x < 96; x++) {
    const treffer = lagen.filter(([dx, dy]) => y - dy >= 0 && y - dy < 48 && inRaute(x - dx, y - dy)).length
    expect(treffer, `${x}/${y}`).toBe(1)
  }
})

test('Gleicher Startwert zeichnet das gleiche Bild', () => {
  expect(graskachel(3, 0).daten).toEqual(graskachel(3, 0).daten)
  expect(graskachel(3, 0).daten).not.toEqual(graskachel(4, 0).daten)
})

test('Randfelder bekommen eigene Kacheln, die Mitte nie', () => {
  const n = 24
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const rand = x === 0 || y === 0 || x === n - 1 || y === n - 1
    const nr = kachelFuer(x, y, n, 9)
    expect(nr >= 16, `${x}/${y}`).toBe(rand)
    expect(nr).toBeLessThan(48)
  }
})
