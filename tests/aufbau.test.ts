import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

test('Die Regeln in src/core und die Tabellen in src/data hängen weder an Phaser noch an der Darstellung', () => {
  const dateien = ['src/core', 'src/data'].flatMap((o) => readdirSync(o, { recursive: true, encoding: 'utf8' }).filter((d) => d.endsWith('.ts')).map((d) => `${o}/${d}`))
  expect(dateien.length).toBeGreaterThan(3)
  for (const d of dateien) {
    const quellen = [...readFileSync(d, 'utf8').matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)].map((m) => m[1]!)
    for (const q of quellen) expect(q, d).toMatch(/^(\.\/|\.\.\/(core|data)\/)/)
  }
})
