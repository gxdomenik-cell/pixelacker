import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { DEKO } from '../src/data/deko.ts'
import { BART_IDS, BAERTE, FRISUREN, FRISUR_IDS } from '../src/data/frisuren.ts'
import { GEBAEUDE } from '../src/data/gebaeude.ts'
import { KLEIDUNG } from '../src/data/kleidung.ts'
import { dauer, prozent, trennbar, zahl } from '../src/ui/format.ts'

const geteilt = (t: string) => trennbar(t).replaceAll('\u00ad', '-')

describe('Zahlen und Zeiten', () => {
  test('Zahlen stehen deutsch da und zeigen nie mehr, als da ist', () => {
    expect([zahl(0), zahl(999.99), zahl(12_345), zahl(999_999)]).toEqual(['0', '999', '12.345', '999.999'])
    expect([zahl(1_999_999), zahl(12_345_678), zahl(123_456_789), zahl(2.5e9)]).toEqual(['1,99 Mio.', '12,34 Mio.', '123 Mio.', '2,50 Mrd.'])
    expect(prozent(0.755)).toBe('76 %')
  })
  test('Zeiten sind kurz und lesbar', () => {
    expect([0, 45, 200, 660, 3900, 7200, 180_000].map(dauer)).toEqual(['0 s', '45 s', '3 min 20 s', '11 min', '1 h 5 min', '2 h', '2 Tage 2 h'])
  })
})

describe('Trennstellen', () => {
  test('Lange Wörter trennen sich an sinnvollen Stellen, kurze bleiben ganz', () => {
    expect(geteilt('Dreitagebart')).toBe('Drei-ta-ge-bart')
    expect(geteilt('Bäckerei')).toBe('Bäckerei')
  })
  test('Sichtbar ändert sich kein einziger Buchstabe', () => {
    const namen = [...Object.values(FRISUREN), ...Object.values(BAERTE), ...Object.values(KLEIDUNG), ...Object.values(GEBAEUDE), ...Object.values(DEKO)].map((x) => (typeof x === 'string' ? x : x.name))
    expect(namen.length).toBeGreaterThan(300)
    for (const n of namen) {
      const t = trennbar(n)
      expect(t.replaceAll('\u00ad', '')).toBe(n)
      for (const stueck of t.split(/[\u00ad\s-]/)) expect(stueck.length, t).toBeLessThan(16)
    }
  })
})

test('200 Frisuren und 20 Bärte haben eigene Namen', () => {
  expect(FRISUR_IDS).toHaveLength(200)
  expect(BART_IDS).toHaveLength(20)
})

test('In den Menüs stehen keine Texte, die nicht aus src/data kommen', () => {
  const verdacht: string[] = []
  for (const ordner of ['src/ui', 'src/scenes']) for (const d of readdirSync(ordner).filter((x) => x.endsWith('.ts'))) {
    readFileSync(`${ordner}/${d}`, 'utf8').split('\n').forEach((z, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(z) || /console\.|new Error/.test(z)) return
      // Zwei Wörter hintereinander, das erste groß: Das ist ein Satz und keine Kennung
      for (const m of z.replace(/\/\/ .*$/, '').matchAll(/'([A-ZÄÖÜ][a-zäöüß]+ [A-Za-zäöüß][^']*)'/g)) verdacht.push(`${d}:${i + 1} ${m[1]}`)
    })
  }
  expect(verdacht).toEqual([])
})
