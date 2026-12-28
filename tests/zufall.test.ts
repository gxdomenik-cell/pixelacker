import { expect, test } from 'vitest'
import { feldzufall, zufall } from '../src/core/zufall.ts'

test('Gleicher Startwert ergibt die gleiche Folge, ein anderer eine andere', () => {
  const folge = (s: number) => { const z = zufall(s); return Array.from({ length: 20 }, z) }
  expect(folge(7)).toEqual(folge(7))
  expect(folge(7)).not.toEqual(folge(8))
})

test('Werte liegen zwischen 0 und 1 und sind ungefähr gleich verteilt', () => {
  const z = zufall(1)
  const eimer = Array.from({ length: 10 }, () => 0)
  for (let i = 0; i < 20_000; i++) {
    const w = z()
    expect(w >= 0 && w < 1).toBe(true)
    eimer[Math.floor(w * 10)]!++
  }
  for (const n of eimer) expect(Math.abs(n - 2000)).toBeLessThan(200)
})

test('Der Feldzufall hängt nur vom Feld ab', () => {
  expect(feldzufall(5, 3, 9)).toBe(feldzufall(5, 3, 9))
  expect(feldzufall(5, 3, 9)).not.toBe(feldzufall(5, 9, 3))
})
