import { describe, expect, it } from 'vitest'
import { figurbild } from '../src/art/figur/figurbild.ts'
import type { Pixelbild } from '../src/art/pixelbild.ts'
import type { Aussehen, Koerperbau, Koerpertyp } from '../src/core/figur.ts'
import { ANFANGSFIGUR, GESICHT, GRUNDLAGEN, KOERPERTYPEN, REGLER, REGLERWEITE } from '../src/data/figur.ts'
import { BART_IDS, BAERTE, FRISUR_IDS, FRISUREN } from '../src/data/frisuren.ts'
import { KLEIDUNG, KLEIDUNG_IDS } from '../src/data/kleidung.ts'

const frau: Aussehen = ANFANGSFIGUR
const mann: Aussehen = { ...ANFANGSFIGUR, grundlage: 'mann', frisur: 'mk1' }

/** Anzahl der Bildpunkte, in denen sich zwei gleich große Bilder unterscheiden */
function abstand(a: Pixelbild, b: Pixelbild): number {
  const x = new Uint32Array(a.daten.buffer, a.daten.byteOffset, a.breite * a.hoehe)
  const y = new Uint32Array(b.daten.buffer, b.daten.byteOffset, b.breite * b.hoehe)
  let n = 0
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) n++
  return n
}

/** Kleinster Abstand zweier Bilder in der Liste, gemessen über mehrere Ansichten */
function aehnlichste(liste: { name: string; bilder: Pixelbild[] }[]) {
  let beste = { n: Infinity, paar: '' }
  liste.forEach((a, i) => liste.slice(i + 1).forEach((b) => {
    const n = a.bilder.reduce((summe, bild, k) => summe + abstand(bild, b.bilder[k]!), 0)
    if (n < beste.n) beste = { n, paar: `${a.name} / ${b.name}` }
  }))
  return beste
}

const gesichter = (a: Aussehen) => [0, 2, 4].map((r) => figurbild(a, r, 'steht', 0, false, 'gesicht'))

describe('Figuren', () => {
  // „Wolf Cut“ und vier weitere stehen im Bauplan bei Frauen und Männern. Die Gruppe steht immer daneben.
  it('hat 200 Frisuren und 20 Bärte, deren Name in ihrer Gruppe nur einmal vorkommt', () => {
    expect(FRISUR_IDS).toHaveLength(200)
    expect(BART_IDS).toHaveLength(20)
    for (const g of ['fk', 'fm', 'mk', 'mm']) expect(new Set(FRISUR_IDS.filter((id) => id.startsWith(g)).map((id) => FRISUREN[id]!.name)).size).toBe(50)
    expect(new Set(BART_IDS.map((id) => BAERTE[id]!.name)).size).toBe(20)
  })

  it('zeichnet jede Frisur sichtbar anders', () => {
    const beste = aehnlichste(FRISUR_IDS.map((id) => ({ name: `${id} ${FRISUREN[id]!.name}`, bilder: gesichter({ ...frau, frisur: id }) })))
    expect(beste.n, beste.paar).toBeGreaterThan(400)
  }, 60_000)

  it('zeichnet jeden Bart sichtbar anders', () => {
    const beste = aehnlichste(['', ...BART_IDS].map((id) => ({ name: id, bilder: gesichter({ ...mann, bart: id }) })))
    expect(beste.n, beste.paar).toBeGreaterThan(60)
  })

  it('macht jeden der sieben Reglerschritte sichtbar', () => {
    for (const grund of [frau, mann]) {
      for (const k of Object.keys(REGLER) as (keyof Koerperbau)[]) {
        // Die Oberweite lässt sich nur bei Frauen einstellen
        if (k === 'oberweite' && grund.grundlage === 'mann') continue
        for (let v = -REGLERWEITE; v < REGLERWEITE; v++) {
          const bei = (wert: number) => figurbild({ ...grund, koerper: { ...grund.koerper, [k]: wert } }, 1, 'steht', 0)
          expect(abstand(bei(v), bei(v + 1)), `${grund.grundlage} ${k} ${v}`).toBeGreaterThan(40)
        }
      }
    }
  })

  it('unterscheidet alle Körpertypen und Gesichtsmerkmale', () => {
    const typen = Object.keys(GRUNDLAGEN).flatMap((g) => (Object.keys(KOERPERTYPEN) as Koerpertyp[]).map((typ) => ({ name: `${g} ${typ}`, bilder: [figurbild({ ...(g === 'mann' ? mann : frau), typ }, 0, 'steht', 0)] })))
    const t = aehnlichste(typen)
    expect(t.n, t.paar).toBeGreaterThan(400)
    for (const [merkmal, liste] of Object.entries(GESICHT)) {
      const g = aehnlichste(liste.map((name, i) => ({ name: `${merkmal} ${name}`, bilder: gesichter({ ...frau, gesicht: { ...frau.gesicht, [merkmal]: i } }) })))
      expect(g.n, g.paar).toBeGreaterThan(merkmal === 'muttermal' || merkmal === 'narbe' ? 3 : 8)
    }
  })

  it('unterscheidet jedes Kleidungsstück', () => {
    for (const teil of ['oberteil', 'hose', 'schuhe'] as const) {
      const ids = KLEIDUNG_IDS.filter((id) => KLEIDUNG[id]!.teil === teil)
      const t = aehnlichste(ids.map((id) => ({ name: KLEIDUNG[id]!.name, bilder: [0, 3].map((r) => figurbild({ ...frau, outfit: { ...frau.outfit, hose: 'h_eng', [teil]: id } }, r, 'steht', 0)) })))
      expect(t.n, t.paar).toBeGreaterThan(30)
    }
  })

  it('schneidet keine Figur ab, auch die größte mit der höchsten Frisur nicht', () => {
    for (const grund of [frau, mann]) for (const frisur of FRISUR_IDS) {
      const b = figurbild({ ...grund, koerper: { ...grund.koerper, groesse: 3, beine: 3 }, frisur }, 0, 'steht', 0)
      let rand = 0
      for (let x = 0; x < b.breite; x++) if (b.daten[x * 4 + 3] !== 0) rand++
      expect(rand, `${grund.grundlage} ${frisur}`).toBe(0)
    }
  })
})
