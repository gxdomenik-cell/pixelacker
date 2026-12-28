import { expect, test } from 'vitest'
import { Gesten } from '../src/scenes/gesten.ts'

const bild = { breite: 400, hoehe: 800 }
const grenzen = { min: 0.5, max: 6 }
const blick = { x: 0, y: 0, zoom: 2 }

test('Ein Tippen mit leichtem Wackeln verschiebt nichts', () => {
  const g = new Gesten(2)
  g.start(1, 100, 100, 0)
  expect(g.bewege(1, 105, 104, 10, blick, bild, grenzen)).toBe(blick)
  expect(g.ende(1, 20)).toEqual({ x: 0, y: 0 })
})

test('Ab der Schwelle folgt die Karte dem Finger ohne Verlust', () => {
  const g = new Gesten(1)
  g.start(1, 100, 100, 0)
  const b = g.bewege(1, 140, 80, 10, blick, bild, grenzen)
  expect(b).toEqual({ x: -20, y: 10, zoom: 2 })
})

test('Loslassen in Bewegung gibt Schwung, vorher innehalten nicht', () => {
  const wisch = (pause: number) => {
    const g = new Gesten(1)
    g.start(1, 0, 0, 0)
    for (let i = 1; i <= 5; i++) g.bewege(1, i * 10, 0, i * 10, blick, bild, grenzen)
    return g.ende(1, 50 + pause)
  }
  expect(wisch(5).x).toBeCloseTo(1000)
  expect(wisch(200)).toEqual({ x: 0, y: 0 })
})

test('Zwei Finger zoomen um ihre Mitte und halten die Grenzen ein', () => {
  const g = new Gesten(1)
  g.start(1, 150, 400, 0)
  g.start(2, 250, 400, 0)
  let b = g.bewege(1, 100, 400, 10, blick, bild, grenzen)
  b = g.bewege(2, 300, 400, 10, b, bild, grenzen)
  expect(b.zoom).toBeCloseTo(4)
  expect(b.x).toBeCloseTo(0)
  b = g.bewege(1, -900, 400, 20, b, bild, grenzen)
  expect(b.zoom).toBe(6)
})

test('Hebt man einen von zwei Fingern, springt die Karte nicht', () => {
  const g = new Gesten(1)
  g.start(1, 100, 100, 0)
  g.start(2, 200, 100, 0)
  g.ende(1, 10)
  const b = g.bewege(2, 210, 100, 20, blick, bild, grenzen)
  expect(b).toEqual({ x: -5, y: 0, zoom: 2 })
})

test('Ein dritter Finger stört nicht', () => {
  const g = new Gesten(1)
  g.start(1, 100, 100, 0)
  g.start(2, 200, 100, 0)
  g.start(3, 300, 100, 0)
  expect(g.bewege(3, 0, 0, 10, blick, bild, grenzen)).toBe(blick)
  expect(g.ende(3, 20)).toEqual({ x: 0, y: 0 })
  expect(g.zweiFinger).toBe(true)
})
