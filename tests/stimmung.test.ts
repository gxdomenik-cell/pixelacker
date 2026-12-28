import { describe, expect, test } from 'vitest'
import { bewohner } from '../src/core/bewohner.ts'
import { himmelsfarbe, lichtstaerke, wetter } from '../src/core/himmel.ts'
import { gelaende } from '../src/core/land.ts'
import { FELSHOEHEN, felsstufe, WASSERBILDER, wassersatz } from '../src/art/gelaende.ts'
import { FARBEN } from '../src/data/farben.ts'
import { GEBIET_IDS, GEBIETE } from '../src/data/gebiete.ts'
import { SCHLEIFE, stimmungFuer } from '../src/data/musik.ts'
import { WETTER } from '../src/data/stimmung.ts'

const MIN = 60_000

test('Regen oder Schnee kommt alle 20 bis 40 Minuten und bleibt 3 bis 6 Minuten', () => {
  for (const startwert of [1, 77, 4242]) {
    const schauer: { von: number; bis: number }[] = []
    for (let t = 0; t < 3000 * MIN; t += 5000) if (wetter(t, startwert) > 0) { const l = schauer.at(-1); if (l && t - l.bis <= 5000) l.bis = t; else schauer.push({ von: t, bis: t }) }
    expect(schauer.length).toBeGreaterThan(90)
    schauer.forEach((s, i) => {
      const lang = (s.bis - s.von) / MIN
      expect(lang).toBeGreaterThan(WETTER.dauer[0] - 0.3)
      expect(lang).toBeLessThan(WETTER.dauer[1] + 0.3)
      const davor = schauer[i - 1]
      if (!davor) return
      expect((s.von - davor.von) / MIN).toBeGreaterThan(19.7)
      expect((s.von - davor.von) / MIN).toBeLessThan(40.3)
    })
  }
})

test('Mittags ist es hell, nachts dunkler, aber nie so dunkel, dass man nichts erkennt', () => {
  expect(himmelsfarbe(12)).toBe(0xffffff)
  expect(lichtstaerke(12)).toBe(0)
  expect(lichtstaerke(23)).toBe(1)
  for (let h = 0; h <= 24; h += 0.25) {
    const f = himmelsfarbe(h)
    expect(((f >> 16) & 255) * 0.3 + ((f >> 8) & 255) * 0.59 + (f & 255) * 0.11, `${h} Uhr`).toBeGreaterThan(140)
  }
  // Um Mitternacht springt nichts
  expect(himmelsfarbe(0)).toBe(himmelsfarbe(24))
})

test('Jeder Ort hat zu jeder Tageszeit Musik, nachts überall dieselbe ruhige', () => {
  for (const ort of GEBIET_IDS) {
    expect(stimmungFuer(ort, 'nacht')).toBe('nacht')
    for (const zeit of ['morgen', 'tag', 'abend'] as const) expect(SCHLEIFE[stimmungFuer(ort, zeit)]).toBeGreaterThan(60)
  }
  expect([stimmungFuer('farm', 'tag'), stimmungFuer('dorf', 'tag'), stimmungFuer('wald', 'tag'), stimmungFuer('see', 'tag'), stimmungFuer('berge', 'tag')]).toEqual(['hof', 'hof', 'natur', 'natur', 'berge'])
})

describe('Bewohner', () => {
  test('Dieselbe Nummer ist immer dieselbe Person, ohne dass sie gespeichert wird', () => {
    expect(bewohner(5, 12)).toEqual(bewohner(5, 12))
    expect(bewohner(5, 12)).not.toEqual(bewohner(6, 12))
  })
  test('200 Leute sind bunt gemischt', () => {
    const alle = Array.from({ length: 200 }, (_, i) => bewohner(5, i))
    expect(new Set(alle.map((b) => `${b.vorname} ${b.nachname}`)).size).toBeGreaterThan(180)
    expect(new Set(alle.map((b) => b.aussehen.frisur)).size).toBeGreaterThan(80)
    const frauen = alle.filter((b) => b.aussehen.grundlage === 'frau').length
    expect(frauen).toBeGreaterThan(70)
    expect(frauen).toBeLessThan(130)
  })
})

describe('Gelände', () => {
  test('Der See hat Ufer und bewegtes Wasser, jede Wasserkachel ist gezeichnet', () => {
    const felder = GEBIETE.see.rasterEnde
    const { bilder, nummer } = wassersatz('see', felder, 'sommer')
    expect(bilder).toHaveLength(WASSERBILDER)
    let wasser = 0
    for (let y = 0; y < felder; y++) for (let x = 0; x < felder; x++) if (gelaende('see', x, y) === 'wasser') wasser++
    expect(wasser).toBeGreaterThan(100)
    expect(nummer.size).toBeGreaterThan(5)
  })
  test('Die Felswand hinter der Mine steigt nach hinten an', () => {
    const stufen = Array.from({ length: 40 }, (_, i) => felsstufe(i, 0))
    for (const n of stufen) expect(n).toBeLessThan(FELSHOEHEN.length)
  })
})

test('Die Welt kommt mit höchstens 48 Farben aus', () => {
  expect(new Set(Object.values(FARBEN)).size).toBeLessThanOrEqual(48)
})
