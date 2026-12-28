import { expect, test } from 'vitest'
import { spiele, SPIELWEISEN } from '../../tools/spieler.ts'

test('Abschnitt 13, Bedingung 5: bei zwei Stunden am Tag höchstens etwa 350 offene Stunden', { timeout: 300_000 }, () => {
  const e = spiele(SPIELWEISEN[1]!)
  expect(e.fertig).toBe(true)
  expect(e.offeneStunden).toBeGreaterThanOrEqual(100)
  expect(e.offeneStunden).toBeLessThanOrEqual(350)
  expect(e.lagerZuKlein).toEqual([])
})
