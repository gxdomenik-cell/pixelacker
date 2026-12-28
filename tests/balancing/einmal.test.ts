import { expect, test } from 'vitest'
import { spiele, SPIELWEISEN } from '../../tools/spieler.ts'

test('Abschnitt 13, Bedingung 5: bei zwei Stunden am Tag höchstens etwa 350 offene Stunden', { timeout: 300_000 }, () => {
  const e = spiele(SPIELWEISEN[1]!)
  expect(e.fertig).toBe(true)
  expect(e.offeneStunden).toBeGreaterThanOrEqual(100)
  expect(e.offeneStunden).toBeLessThanOrEqual(350)
  expect(e.lagerZuKlein).toEqual([])
  // Bedingung 2 gilt auch für lange Sitzungen
  expect(e.farmhaus[5]).toBeLessThanOrEqual(2.5)
})

test('Bedingung 2 bei vier Stunden am Stück: Farmhaus 5 nach höchstens 2,5 Stunden', { timeout: 60_000 }, () => {
  const e = spiele({ ...SPIELWEISEN[2]!, hoechstStunden: 2.6 })
  expect(e.farmhaus[2]).toBeLessThanOrEqual(25 / 60)
  expect(e.farmhaus[5]).toBeLessThanOrEqual(2.5)
})
