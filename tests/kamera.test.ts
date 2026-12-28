import { expect, test } from 'vitest'
import { feldZuWelt, weltZuFeld } from '../src/core/raster.ts'
import { ausgleiten, begrenzt, bildZuWelt, ecke, gezoomt, naechsteStufe, zoomstufen } from '../src/scenes/kamera.ts'

const bild = { breite: 361, hoehe: 640 }

test('Zoomstufen sind auf jedem Bildschirm ganzzahlig, höchstens dazu genau 0,5', () => {
  expect(zoomstufen(1)).toEqual([0.5, 1, 2, 3])
  expect(zoomstufen(2)).toEqual([1, 2, 4, 6])
  expect(zoomstufen(3)).toEqual([2, 3, 6, 9])
  for (let a = 0.5; a <= 4; a += 0.05) {
    const s = zoomstufen(a)
    expect(s.length).toBeGreaterThanOrEqual(3)
    s.forEach((z, i) => {
      expect(z === 0.5 || Number.isInteger(z)).toBe(true)
      if (i > 0) expect(z).toBeGreaterThan(s[i - 1]!)
    })
  }
})

test('Die nächste Stufe wird nach dem Verhältnis gewählt', () => {
  const s = [1, 2, 4, 6]
  expect(s[naechsteStufe(1.3, s)]).toBe(1)
  expect(s[naechsteStufe(1.5, s)]).toBe(2)
  expect(s[naechsteStufe(9, s)]).toBe(6)
})

test('Beim Zoomen bleibt der Punkt unter dem Finger stehen', () => {
  const vorher = { x: 100, y: 200, zoom: 1 }
  const nachher = gezoomt(vorher, bild, 3, 40, 500)
  const [a, b] = [bildZuWelt(vorher, bild, 40, 500), bildZuWelt(nachher, bild, 40, 500)]
  expect(b.x).toBeCloseTo(a.x)
  expect(b.y).toBeCloseTo(a.y)
})

test('Die Bildmitte bleibt über dem eigenen Land', () => {
  const mitte = { ...feldZuWelt(12, 12), zoom: 1 }
  expect(begrenzt(mitte, 24)).toEqual(mitte)
  for (const [x, y] of [[-9999, 0], [9999, 0], [0, -9999], [0, 9999], [5000, 5000]] as const) {
    const b = begrenzt({ x, y, zoom: 1 }, 24)
    const f = weltZuFeld(b.x, b.y)
    for (const n of [f.x, f.y]) { expect(n).toBeGreaterThanOrEqual(0); expect(n).toBeLessThanOrEqual(24) }
  }
})

test('Die Kameraecke liegt auf ganzen Gerätepunkten', () => {
  for (const zoom of [1, 2, 3, 6]) {
    const e = ecke({ x: 12.3456, y: -7.891, zoom }, bild)
    expect(e.x * zoom).toBeCloseTo(Math.round(e.x * zoom), 9)
    expect(e.y * zoom).toBeCloseTo(Math.round(e.y * zoom), 9)
  }
  // Bei 0,5 trifft jeder Gerätepunkt die Mitte eines Bildpunkts, sonst flimmert die Karte
  const e = ecke({ x: 12.3456, y: -7.891, zoom: 0.5 }, bild)
  expect(Math.abs(e.x % 2)).toBeOneOf([0.5, 1.5])
})

test('Die Karte gleitet auf langsamen und schnellen Geräten gleich weit und gleich lang aus', () => {
  const lauf = (bilder: number) => {
    let s = { x: 1000, y: -500 }
    const weg = { x: 0, y: 0 }
    for (let i = 0; i < bilder; i++) {
      const a = ausgleiten(s, 1 / bilder)
      weg.x += a.weg.x
      weg.y += a.weg.y
      s = a.schwung
    }
    return [weg.x, weg.y, s.x, s.y]
  }
  const [schnell, langsam] = [lauf(120), lauf(3)]
  schnell.forEach((n, i) => expect(langsam[i]).toBeCloseTo(n, 6))
  expect(schnell[2]).toBeCloseTo(10)
})
