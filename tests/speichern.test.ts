import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { kehreZurueck, vergehe } from '../src/core/ablauf.ts'
import { neuerStand, STAND_VERSION } from '../src/core/stand.ts'
import { liesCode, sicherungscode } from '../src/save/code.ts'
import { umwandeln } from '../src/save/umwandeln.ts'
import { reicherStand, stelle } from './helfer.ts'

function gespielt() {
  const s = reicherStand(12)
  s.namen = { figur: 'Käthe', farm: 'Größenhof', dorf: 'Süßwiese' }
  for (const t of ['gefluegel', 'markt', 'wohnhaus', 'muehle', 'steg'] as const) stelle(s, t, 6)
  vergehe(s, 1800, { offen: true })
  return s
}

test('Sicherungscode: hin und zurück ohne Unterschied, mit Umlauten und Vorschau', async () => {
  const s = gespielt()
  const code = await sicherungscode(s)
  expect(code).toMatch(/^PIXELACKER1\.[PT]\.[0-9a-f]{8}\.[\w-]+$/)
  const e = await liesCode(`  ${code.slice(0, 40)}\n${code.slice(40)} `)
  if (!e.ok) throw new Error(e.grund)
  expect(e.stand).toEqual(JSON.parse(JSON.stringify(s)))
  expect(e.vorschau).toMatchObject({ farm: 'Größenhof', dorf: 'Süßwiese', stufe: 12, spielzeit: 1800 })
})

test('Beschädigte und fremde Codes werden erkannt', async () => {
  const code = await sicherungscode(gespielt())
  expect(await liesCode('Hallo')).toEqual({ ok: false, grund: 'keinCode' })
  expect(await liesCode(code.slice(0, -10))).toEqual({ ok: false, grund: 'beschaedigt' })
  const mitte = Math.floor(code.length / 2)
  expect(await liesCode(code.slice(0, mitte) + (code[mitte] === 'A' ? 'B' : 'A') + code.slice(mitte + 1))).toEqual({ ok: false, grund: 'beschaedigt' })
})

test('Von jeder Version gibt es einen Beispielstand, und alle lassen sich laden und weiterspielen', () => {
  const dateien = readdirSync('tests/staende')
  for (let v = 1; v <= STAND_VERSION; v++) expect(dateien).toContain(`version-${v}.json`)
  for (const d of dateien) {
    const alt = JSON.parse(readFileSync(`tests/staende/${d}`, 'utf8')) as ReturnType<typeof gespielt>
    const s = umwandeln(alt)
    expect(s.version).toBe(STAND_VERSION)
    expect(s.gebaeude).toHaveLength(alt.gebaeude.length)
    expect(s.muenzen).toBe(alt.muenzen)
    kehreZurueck(s, s.zeit + 3600_000)
    vergehe(s, 600, { offen: true })
    expect(Number.isFinite(s.muenzen)).toBe(true)
  }
})

test('Fehlendes wird ergänzt, Unbekanntes und Kaputtes aussortiert, der Rest bleibt', () => {
  const s = JSON.parse(JSON.stringify(gespielt())) as Record<string, unknown> & { gebaeude: Record<string, unknown>[]; waren: Record<string, unknown> }
  delete s.haendler
  delete s.minispiele
  delete s.katze
  s.waren.quark = 5
  s.waren.weizen = null
  s.gebaeude.push({ typ: 'raumschiff', id: 99 })
  delete s.gebaeude[2]!.gegossen
  const neu = umwandeln(s)
  expect(neu.minispiele.angeln).toEqual({ ermuedung: 0, uhr: 0 })
  expect(neu.katze.name).toBe('Mimi')
  expect('quark' in neu.waren).toBe(false)
  expect(neu.gebaeude.some((g) => (g.typ as string) === 'raumschiff')).toBe(false)
  expect(neu.gebaeude[2]!.gegossen).toBe(0)
  expect(neu.namen.farm).toBe('Größenhof')
  vergehe(neu, 60, { offen: true })
})

test('Was kein Spielstand ist, wird abgelehnt', () => {
  for (const d of [null, 5, {}, { version: 1 }, { version: 1, gebaeude: [] }]) expect(() => umwandeln(d)).toThrow()
  expect(() => umwandeln({ ...neuerStand(1, 0), version: STAND_VERSION + 1 })).toThrow('Neuere Version')
})
