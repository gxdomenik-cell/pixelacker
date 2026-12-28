import { expect, test } from 'vitest'
import { spiele, SPIELWEISEN } from '../../tools/spieler.ts'

test('Abschnitt 13, Bedingungen 1 bis 4: sechsmal 20 Minuten am Tag', { timeout: 300_000 }, () => {
  const e = spiele(SPIELWEISEN[0]!)
  expect(e.fertig).toBe(true)
  // 1. Mindestens 100 Stunden offene Zeit
  expect(e.offeneStunden).toBeGreaterThanOrEqual(100)
  // 2. Stufe 2 nach höchstens 25 Minuten, Stufe 5 nach höchstens 2,5 Stunden
  expect(e.farmhaus[2]).toBeLessThanOrEqual(25 / 60)
  expect(e.farmhaus[5]).toBeLessThanOrEqual(2.5)
  // 3. In den ersten 30 Minuten spätestens alle 60 Sekunden etwas zu tun
  expect(e.laengstePause).toBeLessThanOrEqual(60)
  // 4. Jeder Ausbau passt ins Lager, und nie fehlt etwas so lange, dass das Spiel steht
  expect(e.lagerZuKlein).toEqual([])
  expect(e.stillstand).toBeLessThan(180)
})
