import { describe, expect, test } from 'vitest'
import { Angelrunde, Hackrunde, Waschrunde } from '../src/core/minispiele.ts'
import { zufall } from '../src/core/zufall.ts'
import { ANGELN, HACKEN, WASCHEN } from '../src/data/spiele.ts'

const TAKT = 1 / 60
/** Spielt bis zum Ende und liefert die gebrauchten Sekunden. */
function spiele(r: { fertig: boolean; laufe(dt: number): unknown }, jeBild: (t: number) => void): number {
  let t = 0
  while (!r.fertig && t < 200) { jeBild(t); r.laufe(TAKT); t += TAKT }
  return t
}

describe('Angeln', () => {
  test('Wer immer beim Untertauchen tippt, fängt mit jedem Wurf etwas', () => {
    for (let k = 1; k < 20; k++) {
      const r = new Angelrunde(zufall(k))
      const zeit = spiele(r, () => { if (r.phase === 'biss') r.tippe() })
      expect(r.leistung).toBe(1)
      expect(r.gefangen).toBe(ANGELN.wuerfe)
      expect(zeit).toBeLessThan(60)
    }
  })
  test('Zu früh tippen verscheucht den Fisch, gar nicht tippen lässt ihn entwischen', () => {
    const r = new Angelrunde(zufall(3))
    while (r.phase !== 'warten') r.laufe(TAKT)
    expect(r.tippe()).toBe('zuFrueh')
    expect(r.gefangen).toBe(0)
    const faul = new Angelrunde(zufall(4))
    spiele(faul, () => {})
    expect(faul.leistung).toBe(0)
  })
  test('Dauerndes Tippen lohnt sich nicht', () => {
    const r = new Angelrunde(zufall(5))
    spiele(r, () => r.tippe())
    expect(r.leistung).toBe(0)
  })
})

describe('Holzhacken', () => {
  test('Fünf Volltreffer in Folge sind die volle Leistung', () => {
    for (let k = 1; k < 20; k++) {
      const r = new Hackrunde(zufall(k))
      const zeit = spiele(r, () => { if (Math.abs(r.zeiger - (r.gruen.von + r.gruen.breite / 2)) < 0.02) r.tippe() })
      expect(r.leistung).toBeCloseTo(1, 5)
      expect(zeit).toBeLessThan(40)
    }
  })
  test('Der grüne Bereich liegt immer ganz auf der Leiste, der Zeiger verlässt sie nie', () => {
    const r = new Hackrunde(zufall(9))
    spiele(r, (t) => {
      expect(r.gruen.von).toBeGreaterThanOrEqual(0)
      expect(r.gruen.von + r.gruen.breite).toBeLessThanOrEqual(1)
      expect(r.zeiger).toBeGreaterThanOrEqual(0)
      expect(r.zeiger).toBeLessThanOrEqual(1)
      if (Math.floor(t) % 2) r.tippe()
    })
    expect(r.schlag).toBe(HACKEN.schlaege)
  })
  test('Daneben beendet die Serie', () => {
    const r = new Hackrunde(zufall(2))
    r.gruen = { von: 0.4, breite: 0.2 }
    r.t = 0.5 / HACKEN.tempo[0]!
    expect(r.tippe()).toBe('voll')
    expect(r.serie).toBe(1)
    expect(r.tippe()).toBeNull()
    r.laufe(HACKEN.pause)
    r.gruen = { von: 0.1, breite: 0.1 }
    r.t = 0.9 / HACKEN.tempo[1]!
    expect(r.tippe()).toBe('daneben')
    expect(r.serie).toBe(0)
  })
})

describe('Goldwaschen', () => {
  test('Funde lassen sich erst nehmen, wenn der Sand weg ist, und alles ist zu schaffen', () => {
    for (let k = 1; k < 20; k++) {
      const r = new Waschrunde(zufall(k))
      expect(r.funde).toHaveLength(WASCHEN.funde)
      expect(r.tippe(r.funde[0]!.x, r.funde[0]!.y)).toBeNull()
      for (let y = -1; y <= 1; y += 0.07) r.wische(-1, y, 1, y)
      for (const f of r.funde) expect(r.tippe(f.x, f.y)).not.toBeNull()
      expect(r.leistung).toBe(1)
      expect(r.fertig).toBe(true)
    }
  })
  test('Nach Ablauf der Zeit ist Schluss, das Gefundene zählt', () => {
    const r = new Waschrunde(zufall(1))
    for (let y = -1; y <= 1; y += 0.07) r.wische(-1, y, 1, y)
    r.tippe(r.funde[0]!.x, r.funde[0]!.y)
    expect(spiele(r, () => {})).toBeCloseTo(WASCHEN.dauer, 0)
    expect(r.tippe(r.funde[1]!.x, r.funde[1]!.y)).toBeNull()
    expect(r.leistung).toBeCloseTo(1 / WASCHEN.funde, 5)
  })
})
