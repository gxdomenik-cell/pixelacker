import { expect, test } from 'vitest'
import { vergehe } from '../src/core/ablauf.ts'
import { bereiteErfolge, behebeStoerung, entdecke, holeErfolg, holeGeschenk, holeTagesziel, istVollendet, minispielLohn, pruefeTagesziele, tippeFund } from '../src/core/belohnung.ts'
import { haendlerAngebote, jahreszeitVon, losfund, tageszeitVon, type Umgebung } from '../src/core/ereignisse.ts'
import { handle } from '../src/core/aktionen.ts'
import { neuerStand, zaehle } from '../src/core/stand.ts'
import { ALBUM_IDS, eintrag, type AlbumId } from '../src/data/album.ts'
import { GEBAEUDE_IDS, bauplan } from '../src/data/gebaeude.ts'
import { GEBIET_IDS } from '../src/data/gebiete.ts'
import { reicherStand, stelle } from './helfer.ts'

const U: Umgebung = { ort: 'farm', tageszeit: 'tag', jahreszeit: 'sommer' }

test('Minispiele bringen 100, 75, 50, 30, dann 15 % und erholen sich alle 10 Minuten um eine Stufe', () => {
  const s = reicherStand(10)
  stelle(s, 'markt', 10)
  const werte = Array.from({ length: 6 }, () => minispielLohn(s, 'gold', 1).muenzen)
  expect(werte.map((w) => Math.round((w / werte[0]!) * 20) * 5)).toEqual([100, 75, 50, 30, 15, 15])
  vergehe(s, 1200, { offen: false })
  expect(s.minispiele.gold.ermuedung).toBe(2)
  vergehe(s, 3600, { offen: false })
  expect(s.minispiele.gold.ermuedung).toBe(0)
})

test('Störungen kommen bei offenem Spiel alle 5 bis 10 Minuten, nie bei geschlossenem, und belohnen', () => {
  const s = reicherStand(5)
  vergehe(s, 3600, { offen: false })
  expect(s.stoerung).toBeNull()
  let anzahl = 0
  for (let i = 0; i < 360; i++) {
    vergehe(s, 10, { offen: true })
    if (s.stoerung) { anzahl++; expect(behebeStoerung(s, U)).not.toBeNull(); expect(s.stoerung).toBeNull() }
  }
  expect(anzahl).toBeGreaterThanOrEqual(5)
  expect(anzahl).toBeLessThanOrEqual(12)
})

test('Jeder Fund im Album ist erreichbar, in jeder Jahreszeit', () => {
  for (const id of ALBUM_IDS) {
    const e = eintrag(id)
    expect(e.zeiten.length, id).toBeGreaterThan(0)
    expect(e.gebiete.length, id).toBeGreaterThan(0)
  }
  const s = neuerStand(3, 0)
  const gefunden = new Set<AlbumId>()
  for (const jahreszeit of ['winter', 'sommer'] as const) for (const ort of GEBIET_IDS) for (const tageszeit of ['morgen', 'tag', 'abend', 'nacht'] as const) for (let i = 0; i < 400; i++) {
    const id = losfund(s, { ort, tageszeit, jahreszeit }, ['wild', 'insekt', 'fisch'])
    if (id) gefunden.add(id)
  }
  expect(gefunden.size).toBe(24 + 24 + 20)
})

test('Funde und Nachwuchs tauchen beim Spielen auf', () => {
  const s = reicherStand(8)
  for (const t of ['gefluegel', 'kuh', 'schaf'] as const) stelle(s, t, 5, { futter: 1e9 })
  let funde = 0
  for (let i = 0; i < 1440; i++) { vergehe(s, 10, { offen: true, umgebung: U }); if (tippeFund(s)) funde++ }
  expect(funde).toBeGreaterThan(40)
  expect(s.zaehler.nachwuchs).toBeGreaterThan(8)
  expect(s.nachwuchs.length).toBeLessThanOrEqual(12)
})

test('Der wandernde Händler kommt nach einer Stunde für zehn Minuten', () => {
  const s = reicherStand(8)
  vergehe(s, 3590, { offen: true })
  expect(s.haendler).toBeNull()
  vergehe(s, 40, { offen: true })
  expect(s.haendler?.angebote).toHaveLength(3)
  expect(handle(s, 0).ok).toBe(true)
  expect(handle(s, 0).ok).toBe(false)
  vergehe(s, 650, { offen: true })
  expect(s.haendler).toBeNull()
  for (let i = 0; i < 50; i++) for (const a of haendlerAngebote(s)) { expect(a.muenzen).toBeGreaterThan(0); expect(a.menge).toBeGreaterThan(0) }
})

test('Geschenk und Tagesziele gibt es einmal je Tag, Verpasstes setzt nichts zurück', () => {
  const s = neuerStand(4, 0)
  expect(holeGeschenk(s, '2026-01-01')).not.toBeNull()
  expect(holeGeschenk(s, '2026-01-01')).toBeNull()
  expect(holeGeschenk(s, '2026-02-15')).not.toBeNull()
  expect(s.geschenke).toBe(2)
  pruefeTagesziele(s, '2026-01-01')
  expect(s.tagesziele.ziele).toHaveLength(3)
  expect(new Set(s.tagesziele.ziele.map((z) => z.art)).size).toBe(3)
  const z = s.tagesziele.ziele[0]!
  expect(holeTagesziel(s, 0)).toBeNull()
  zaehle(s, z.art, z.ziel)
  const m = s.muenzen
  pruefeTagesziele(s, '2026-01-02')
  expect(s.muenzen, 'geschafftes Ziel wird gutgeschrieben').toBeGreaterThan(m)
  expect(s.tagesziele.ziele.every((n) => !n.belohnt)).toBe(true)
})

test('Erfolge zahlen einmal, der Vollausbau bringt die Königskleidung', () => {
  const s = reicherStand(20)
  zaehle(s, 'geerntet', 60)
  expect(bereiteErfolge(s).map((e) => e.id)).toContain('e1')
  expect(holeErfolg(s, 'e1')?.muenzen).toBeGreaterThan(0)
  expect(holeErfolg(s, 'e1')).toBeNull()
  s.gebaeude = []
  let id = 1
  for (const typ of GEBAEUDE_IDS) for (let i = 0; i < bauplan(typ).ab.length; i++) s.gebaeude.push({ id: id++, typ, gebiet: bauplan(typ).gebiet, x: 0, y: 0, stufe: 20, bau: null, vorrat: {}, wahl: null, aus: [], futter: 0, gegossen: 0, arbeiter: null, bezahlt: { muenzen: 0, holz: 0, stein: 0, barren: 0 } })
  expect(istVollendet(s)).toBe(true)
  holeErfolg(s, 'b10')
  expect(s.kleidung).toEqual(expect.arrayContaining(['o_koenig', 'h_koenig', 's_koenig']))
})

test('Nur der erste Fund zählt neu, jeder zehnte bringt Deko', () => {
  const s = neuerStand(1, 0)
  expect(entdecke(s, 'fuchs').neu).toBe(true)
  expect(entdecke(s, 'fuchs').neu).toBe(false)
  const andere = ALBUM_IDS.filter((i) => i !== 'fuchs').slice(0, 9)
  const deko = andere.map((i) => entdecke(s, i).lohn.deko)
  expect(deko.slice(0, 8).every((d) => d === undefined)).toBe(true)
  expect(deko[8]).toBeDefined()
})

test('Tageszeiten und Jahreszeiten wie im Bauplan', () => {
  expect([5, 6, 8, 9, 17, 18, 20, 21, 0].map(tageszeitVon)).toEqual(['nacht', 'morgen', 'morgen', 'tag', 'tag', 'abend', 'abend', 'nacht', 'nacht'])
  expect([jahreszeitVon(0, 15), jahreszeitVon(3, 1), jahreszeitVon(6, 1), jahreszeitVon(9, 1), jahreszeitVon(11, 28)]).toEqual(['winter', 'fruehling', 'sommer', 'herbst', 'winter'])
})
