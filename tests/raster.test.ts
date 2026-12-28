import { expect, test } from 'vitest'
import { feldZuWelt, weltZuFeld } from '../src/core/raster.ts'

test('Felder liegen eine halbe Kachel versetzt', () => {
  expect(feldZuWelt(0, 0)).toEqual({ x: 0, y: 0 })
  expect(feldZuWelt(1, 0)).toEqual({ x: 48, y: 24 })
  expect(feldZuWelt(0, 1)).toEqual({ x: -48, y: 24 })
  expect(feldZuWelt(24, 24)).toEqual({ x: 0, y: 1152 })
})

test('Hin und zurück ergibt wieder dasselbe Feld', () => {
  for (let x = 0; x < 56; x += 5) {
    for (let y = 0; y < 56; y += 5) {
      const w = feldZuWelt(x + 0.5, y + 0.5)
      const f = weltZuFeld(w.x, w.y)
      expect([Math.floor(f.x), Math.floor(f.y)]).toEqual([x, y])
    }
  }
})
