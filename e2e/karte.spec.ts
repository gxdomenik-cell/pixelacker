import { expect, test, type Page } from '@playwright/test'
import { weltZuFeld } from '../src/core/raster.ts'
import { FARBEN } from '../src/data/farben.ts'
import { GEBIETE } from '../src/data/gebiete.ts'
import { ansicht, farbenBei, feldAufBild, leererStand, oeffne, ruhig } from './hilfen.ts'

const EIGEN: string[] = [FARBEN.gras, FARBEN.grasMittel]

test('Alle sichtbaren Felder des eigenen Landes sind gezeichnet, dahinter beginnt die Wildwiese', async ({ page }) => {
  const s = leererStand()
  s.hindernisse.farm = []
  s.gebaeude = s.gebaeude.slice(0, 1)
  const fehler = await oeffne(page, s)
  await page.getByRole('button', { name: 'Weiter weg' }).click()
  await ruhig(page)
  const n = GEBIETE.farm.rasterStart
  const { width, height } = page.viewportSize()!
  const orte = async (felder: (readonly [number, number])[]) => {
    const alle = await Promise.all(felder.map(async ([x, y]) => ({ feld: `${x}/${y}`, ...(await feldAufBild(page, x, y)) })))
    // Nur Stellen mit Abstand zu allen Knöpfen, denn deren Rand ist ein Schatten und zählt nicht zum Knopf
    return page.evaluate(([punkte, w, h]) => punkte.filter((p) => p.x > 15 && p.y > 15 && p.x < w - 15 && p.y < h - 15 && [-14, 0, 14].every((dx) => [-14, 0, 14].every((dy) => document.elementFromPoint(p.x + dx, p.y + dy)?.tagName === 'CANVAS'))), [alle, width, height] as const)
  }
  // Am Rand ragen Bäume aus der Wildwiese herein
  const reihe = [2, 4, 9, 14, 19, n - 3]
  // Rund ums Farmhaus stehen Haus, Figur und Tiere
  const innen = await orte(reihe.flatMap((x) => reihe.map((y) => [x + 0.5, y + 0.5] as const)).filter(([x, y]) => x < 5 || y < 5 || x > 17 || y > 17))
  // Zwei Felder jenseits der Grenze ist nirgends mehr heller Boden
  const aussen = await orte([[-2, 12], [12, -2], [n + 2, 12], [12, n + 2]])
  expect(innen.length).toBeGreaterThan(3)
  // Katze, Hund und Schmetterlinge laufen umher. Jede Stelle muss darum nur einmal frei zu sehen sein.
  let offen = innen
  await expect.poll(async () => {
    const farben = await farbenBei(page, offen)
    offen = offen.filter((_, i) => !EIGEN.includes(farben[i]!))
    return offen.map((p) => p.feld)
  }, { intervals: [700], timeout: 20_000 }).toEqual([])
  const draussen = await farbenBei(page, aussen)
  aussen.forEach((p, i) => expect(EIGEN, `Rand ${p.feld}`).not.toContain(draussen[i]))
  expect(fehler).toEqual([])
})

/** Berührungen mit einem oder mehreren Fingern, so wie sie ein Handy meldet. Nur in Chromium, WebKit bietet Tests dafür keinen Zugang. */
async function finger(page: Page) {
  const cdp = await page.context().newCDPSession(page)
  // Feste Zeitabstände, damit das Ergebnis nicht davon abhängt, wie schnell der Testrechner ist
  let zeit = Date.now() / 1000
  const sende = (type: 'touchStart' | 'touchMove' | 'touchEnd', punkte: [number, number][]) => {
    zeit += 0.012
    return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punkte.map(([x, y], id) => ({ x, y, id })), timestamp: zeit })
  }
  const warte = (s: number) => { zeit += s }
  return { warte, runter: (...p: [number, number][]) => sende('touchStart', p), zieh: (...p: [number, number][]) => sende('touchMove', p), hoch: (...p: [number, number][]) => sende('touchEnd', p) }
}

test('Ziehen verschiebt die Karte genau mit dem Finger oder der Maus', async ({ page, hasTouch, browserName }) => {
  await oeffne(page)
  const { width, height } = page.viewportSize()!
  const [x, y] = [width / 2, height / 2]
  const feld = await feldAufBild(page, 12, 12)
  if (hasTouch && browserName === 'chromium') {
    const f = await finger(page)
    await f.runter([x, y])
    for (let i = 1; i <= 8; i++) await f.zieh([x + i * 10, y - i * 5])
    f.warte(0.15)
    await f.hoch()
  } else {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 80, y - 40, { steps: 8 })
    await page.waitForTimeout(150)
    await page.mouse.up()
  }
  await ruhig(page)
  const danach = await feldAufBild(page, 12, 12)
  expect(danach.x - feld.x).toBeCloseTo(80, 0)
  expect(danach.y - feld.y).toBeCloseTo(-40, 0)
})

test('Schwung lässt die Karte ausgleiten, mit „Weniger Bewegung“ bleibt sie sofort stehen', async ({ page, hasTouch, deviceScaleFactor, browserName }) => {
  test.skip(!hasTouch || browserName !== 'chromium', 'Braucht echte Fingerbewegungen')
  const wisch = async () => {
    const f = await finger(page)
    const vorher = await ansicht(page)
    await f.runter([200, 180])
    for (let i = 1; i <= 6; i++) await f.zieh([200 - i * 12, 180])
    await f.hoch()
    await ruhig(page)
    return (((await ansicht(page)).x - vorher.x) * vorher.zoom) / deviceScaleFactor!
  }
  await oeffne(page)
  expect(await wisch()).toBeGreaterThan(90)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await oeffne(page)
  expect(await wisch()).toBeLessThanOrEqual(73)
})

test('Mit zwei Fingern zoomen rastet auf einer scharfen Stufe ein', async ({ page, hasTouch, deviceScaleFactor, browserName }) => {
  test.skip(!hasTouch || browserName !== 'chromium', 'Braucht echte Fingerbewegungen')
  await oeffne(page)
  const { width, height } = page.viewportSize()!
  const [x, y] = [width / 2, height / 2]
  const doppelt = 2 * deviceScaleFactor!
  const f = await finger(page)
  await f.runter([x - 40, y], [x + 40, y])
  for (let i = 1; i <= 8; i++) await f.zieh([x - 40 - i * 5, y], [x + 40 + i * 5, y])
  expect((await ansicht(page)).zoom).toBeCloseTo(doppelt, 1)
  await f.zieh([x - 88, y], [x + 88, y])
  await f.hoch([x - 88, y])
  await f.hoch()
  await ruhig(page)
  const a = await ansicht(page)
  expect(a).toMatchObject({ zoom: doppelt, stufe: 2 })
  // Danach verschiebt ein einzelner Finger wieder ganz normal
  await f.runter([x, y])
  for (let i = 1; i <= 6; i++) await f.zieh([x, y + i * 10])
  f.warte(0.15)
  await f.hoch()
  await ruhig(page)
  expect(((a.y - (await ansicht(page)).y) * doppelt) / deviceScaleFactor!).toBeCloseTo(60, 0)
})

test('Mausrad zoomt dorthin, wo der Zeiger steht', async ({ page, hasTouch }) => {
  test.skip(hasTouch === true)
  await oeffne(page)
  const zeiger = await feldAufBild(page, 6, 12)
  await page.mouse.move(zeiger.x, zeiger.y)
  await page.mouse.wheel(0, -120)
  await ruhig(page)
  expect((await ansicht(page)).stufe).toBe(2)
  const danach = await feldAufBild(page, 6, 12)
  expect(danach.x).toBeCloseTo(zeiger.x, 0)
  expect(danach.y).toBeCloseTo(zeiger.y, 0)
  await page.mouse.wheel(0, 120)
  await ruhig(page)
  expect((await ansicht(page)).stufe).toBe(1)
})

test('Tastatur: Pfeile verschieben, Plus und Minus zoomen, am Ende der Stufen ist Schluss', async ({ page }) => {
  await oeffne(page)
  const a = await ansicht(page)
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(300)
  await page.keyboard.up('ArrowRight')
  await ruhig(page)
  expect((await ansicht(page)).x).toBeGreaterThan(a.x + 20)
  for (let i = 0; i < 5; i++) { await page.keyboard.press('+'); await ruhig(page) }
  expect((await ansicht(page)).stufe).toBe(3)
  await expect(page.getByRole('button', { name: 'Näher heran' })).toHaveAttribute('aria-disabled', 'true')
  for (let i = 0; i < 5; i++) { await page.keyboard.press('-'); await ruhig(page) }
  expect((await ansicht(page)).stufe).toBe(0)
  await expect(page.getByRole('button', { name: 'Weiter weg' })).toHaveAttribute('aria-disabled', 'true')
})

test('Die Farm lässt sich nicht aus dem Bild schieben', async ({ page }) => {
  await oeffne(page)
  await page.keyboard.down('ArrowLeft')
  await page.waitForTimeout(3500)
  await page.keyboard.up('ArrowLeft')
  await ruhig(page)
  const a = await ansicht(page)
  const f = weltZuFeld(a.x, a.y)
  for (const n of [f.x, f.y]) { expect(n).toBeGreaterThanOrEqual(-0.001); expect(n).toBeLessThanOrEqual(24.001) }
})

test('Beim Drehen des Geräts bleibt der Ort in der Mitte und die Leinwand füllt den Bildschirm', async ({ page }) => {
  await oeffne(page)
  const a = await ansicht(page)
  const { width, height } = page.viewportSize()!
  await page.setViewportSize({ width: height, height: width })
  await ruhig(page)
  expect(await ansicht(page)).toEqual(a)
  await expect.poll(() => page.locator('canvas').evaluate((c) => c.clientWidth)).toBe(height)
  const mass = await page.locator('canvas').evaluate((c: HTMLCanvasElement) => ({ w: c.width, h: c.height, cw: c.clientWidth, ch: c.clientHeight, dpr: devicePixelRatio }))
  expect(mass).toMatchObject({ cw: height, ch: width, w: height * mass.dpr, h: width * mass.dpr })
})

test('Knöpfe sind groß genug, ganz im Bild und nichts lässt sich scrollen', async ({ page }) => {
  await oeffne(page)
  const { width, height } = page.viewportSize()!
  for (const k of await page.getByRole('button').all()) {
    const r = (await k.boundingBox())!
    expect(r.width).toBeGreaterThanOrEqual(44)
    expect(r.height).toBeGreaterThanOrEqual(44)
    expect(r.x).toBeGreaterThanOrEqual(0)
    expect(r.y).toBeGreaterThanOrEqual(0)
    expect(r.x + r.width).toBeLessThanOrEqual(width)
    expect(r.y + r.height).toBeLessThanOrEqual(height)
  }
  expect(await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight])).toEqual([width, height])
})
