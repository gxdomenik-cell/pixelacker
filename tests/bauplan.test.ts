import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { ALBUM, ALBUM_IDS } from '../src/data/album.ts'
import { DEKO_IDS } from '../src/data/deko.ts'
import { ERFOLGE, REIHEN } from '../src/data/erfolge.ts'
import { AUGENTOENE, GESICHT, HAARTOENE, HAUTTOENE, KOERPERTYPEN, REGLER, REGLERWEITE } from '../src/data/figur.ts'
import { BAERTE, BART_IDS, FRISUR_IDS, FRISUREN, gruppeVon } from '../src/data/frisuren.ts'
import { bauplan, GEBAEUDE_IDS, type GebaeudeId } from '../src/data/gebaeude.ts'
import { GEBIETE, GEBIET_IDS } from '../src/data/gebiete.ts'
import { KLEIDUNG, KLEIDUNG_IDS, STOFFFARBEN } from '../src/data/kleidung.ts'
import { REZEPTE, WAREN, WAREN_IDS } from '../src/data/waren.ts'

/** Vergleicht die Tabellen und Listen im Bauplan mit dem, was wirklich im Spiel steckt. */
const PLAN = readFileSync('CLAUDE.md', 'utf8')
const abschnitt = (n: number) => PLAN.split(new RegExp(`^## ${n}\\. `, 'm'))[1]!.split(/^## \d+\. /m)[0]!
const zeilen = (text: string) => text.split('\n').filter((z) => z.startsWith('|') && !/^\|\s*-/.test(z)).map((z) => z.split('|').slice(1, -1).map((f) => f.trim()))
const zahl = (t: string) => (t === '–' ? 0 : Number(t.replaceAll('.', '').replace(/ s$/, '')))
const preise = (text: string) => Object.fromEntries([...text.matchAll(/([A-ZÄÖÜ][a-zäöüß]+)\s\(?(\d+)\)?/g)].map((m) => [m[1]!, Number(m[2])]))

describe('Der Bauplan und das Spiel', () => {
  test('Alle Gebäude mit Größe, Stufen, Kosten, Bauzeit und Wert', () => {
    const tabelle = zeilen(abschnitt(5)).filter((z) => z[0]!.startsWith('`'))
    expect(tabelle.map((z) => z[0]!.replaceAll('`', '')).sort()).toEqual([...GEBAEUDE_IDS].sort())
    for (const [id, name, groesse, ab, muenzen, holz, zeit, wert] of tabelle as [string, string, string, string, string, string, string, string][]) {
      const b = bauplan(id.replaceAll('`', '') as GebaeudeId)
      expect({ name: b.name, groesse: `${b.breite}×${b.tiefe}`, ab: b.ab.join(', '), muenzen: b.muenzen, holz: b.holz, zeit: b.bauzeit, wert: b.wert }, id)
        .toEqual({ name: name.replace(/ \(.*/, ''), groesse, ab, muenzen: zahl(muenzen), holz: zahl(holz), zeit: zahl(zeit), wert: zahl(wert) })
    }
  })

  test('Alle Gebiete mit Reparatur', () => {
    const tabelle = zeilen(abschnitt(4)).slice(1)
    expect(tabelle).toHaveLength(GEBIET_IDS.length)
    for (const [name, ab, was, kosten, dauer] of tabelle as string[][]) {
      const g = GEBIET_IDS.map((i) => GEBIETE[i]).find((e) => e.name === name)!
      expect(g.abFarmhaus).toBe(Number(ab))
      if (was === '–') { expect(g.reparatur).toBeUndefined(); continue }
      const [muenzen, holz] = kosten!.match(/[\d.]+/g)!.map(zahl)
      const [n, einheit] = dauer!.split(' ')
      expect(g.reparatur).toEqual({ name: was, muenzen, holz, dauer: Number(n) * (einheit === 'h' ? 3600 : 60) })
    }
  })

  test('Alle Waren mit ihrem Preis', () => {
    // Im Spiel stehen manche Namen in der Mehrzahl
    const heisst: Record<string, string> = { Karotte: 'Karotten', Kartoffel: 'Kartoffeln', Tomate: 'Tomaten', Kürbis: 'Kürbisse', Erdbeere: 'Erdbeeren', Himbeere: 'Himbeeren', Heidelbeere: 'Heidelbeeren', Apfel: 'Äpfel', Birne: 'Birnen', Kirsche: 'Kirschen', Ei: 'Eier', Entenei: 'Enteneier', Forelle: 'Forellen', Hecht: 'Hechte', Edelstein: 'Edelsteine', Saft: 'Apfelsaft' }
    const [grund, rezepte] = [zeilen(abschnitt(6)).filter((z) => !z[1]!.includes('→')), zeilen(abschnitt(6)).filter((z) => z[1]!.includes('→'))]
    const soll = { ...preise(grund.map((z) => z[1]).join(', ')), ...preise([...rezepte.map((z) => z[1]).join(', ').matchAll(/→ ([^,|]+)/g)].map((m) => m[1]).join(', ')) }
    const ist = Object.fromEntries(WAREN_IDS.map((w) => [WAREN[w].name, WAREN[w].preis]))
    expect(Object.fromEntries(Object.entries(soll).map(([n, p]) => [heisst[n] ?? n, p]))).toEqual(ist)
    expect(Object.values(REZEPTE).flat()).toHaveLength([...rezepte.map((z) => z[1]).join().matchAll(/→/g)].length)
  })

  test('Alle 200 Frisuren und 20 Bärte beim Namen', () => {
    for (const [gruppe, kopf] of [['fk', 'Frauen, klassisch'], ['fm', 'Frauen, modern'], ['mk', 'Männer, klassisch'], ['mm', 'Männer, modern']] as const) {
      const soll = PLAN.match(new RegExp(`\\*\\*${kopf} \\(50\\):\\*\\* (.+)\\.`))![1]!.split(', ')
      expect(soll).toHaveLength(50)
      expect(FRISUR_IDS.filter((f) => gruppeVon(f) === gruppe).map((f) => FRISUREN[f]!.name).sort(), kopf).toEqual([...soll].sort())
    }
    const baerte = PLAN.match(/\*\*Bärte \(20\):\*\* (.+)\./)![1]!.split(', ')
    expect(BART_IDS.map((b) => BAERTE[b]!.name).sort()).toEqual([...baerte].sort())
  })

  test('Die Auswahl in der Charaktererstellung', () => {
    expect([HAUTTOENE.length, HAARTOENE.length, AUGENTOENE.length, STOFFFARBEN.length]).toEqual([24, 36, 20, 48])
    expect(Object.keys(KOERPERTYPEN)).toHaveLength(6)
    expect(Object.keys(REGLER)).toHaveLength(9)
    expect(REGLERWEITE * 2 + 1).toBeGreaterThanOrEqual(7)
    expect([GESICHT.form, GESICHT.augen, GESICHT.brauen, GESICHT.nase, GESICHT.mund].map((l) => l.length)).toEqual([8, 12, 10, 10, 12])
    const von = (quelle: string, teil?: string) => KLEIDUNG_IDS.filter((i) => KLEIDUNG[i]!.quelle === quelle && (!teil || KLEIDUNG[i]!.teil === teil)).length
    expect([von('start', 'oberteil'), von('start', 'hose'), von('start', 'schuhe')]).toEqual([12, 10, 6])
    expect(von('schneider')).toBe(30)
    expect(von('gebiet')).toBeGreaterThan(0)
    expect(von('erfolg')).toBeGreaterThan(0)
  })

  test('Album, Erfolge und Deko', () => {
    const zaehle = (g: string) => ALBUM_IDS.filter((i) => ALBUM[i].gruppe === g).length
    expect([zaehle('wild'), zaehle('fell'), zaehle('fisch'), zaehle('insekt')]).toEqual([24, 32, 24, 20])
    for (const r of Object.keys(REIHEN)) expect(ERFOLGE.filter((e) => e.reihe === r), r).toHaveLength(10)
    expect(Math.abs(DEKO_IDS.length - 40)).toBeLessThanOrEqual(4)
  })
})
