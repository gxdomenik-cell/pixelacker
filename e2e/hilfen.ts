import { expect, type Page } from '@playwright/test'
import { feldZuWelt } from '../src/core/raster.ts'

export interface Ansicht { x: number; y: number; zoom: number; stufe: number; stufen: number }

export const ansicht = (page: Page) => page.evaluate(() => (window as unknown as { pixelacker: { ansicht(): Ansicht } }).pixelacker.ansicht())

export async function oeffne(page: Page) {
  const fehler: string[] = []
  page.on('pageerror', (e) => fehler.push(e.message))
  await page.goto('')
  await page.waitForFunction(() => {
    const p = (window as unknown as { pixelacker?: { ansicht(): Ansicht } }).pixelacker
    return p !== undefined && p.ansicht().stufen > 0
  })
  await ruhig(page)
  return fehler
}

/** Wartet, bis sich die Karte nicht mehr bewegt. */
export async function ruhig(page: Page) {
  let vorher = ''
  await expect.poll(async () => {
    const jetzt = JSON.stringify(await ansicht(page))
    const gleich = jetzt === vorher
    vorher = jetzt
    return gleich
  }, { intervals: [120] }).toBe(true)
}

/** Wo ein Feld gerade auf dem Bildschirm liegt, in CSS-Pixeln. */
export async function feldAufBild(page: Page, x: number, y: number) {
  const a = await ansicht(page)
  const { width, height } = page.viewportSize()!
  const dpr = await page.evaluate(() => window.devicePixelRatio)
  const w = feldZuWelt(x, y)
  return { x: width / 2 + ((w.x - a.x) * a.zoom) / dpr, y: height / 2 + ((w.y - a.y) * a.zoom) / dpr }
}

/** Die häufigste Farbe rund um jeden der Punkte, gelesen aus einem einzigen Bildschirmfoto. */
export async function farbenBei(page: Page, punkte: { x: number; y: number }[]) {
  const bild = await page.screenshot({ scale: 'css' })
  return page.evaluate(async ([daten, stellen]) => {
    const b = await createImageBitmap(await (await fetch(`data:image/png;base64,${daten}`)).blob())
    const c = new OffscreenCanvas(b.width, b.height).getContext('2d', { willReadFrequently: true })!
    c.drawImage(b, 0, 0)
    return stellen.map(({ x, y }) => {
      const p = c.getImageData(Math.round(x) - 4, Math.round(y) - 4, 8, 8).data
      const zahl = new Map<string, number>()
      for (let i = 0; i < p.length; i += 4) {
        const f = `#${[p[i]!, p[i + 1]!, p[i + 2]!].map((n) => n.toString(16).padStart(2, '0')).join('')}`.toUpperCase()
        zahl.set(f, (zahl.get(f) ?? 0) + 1)
      }
      return [...zahl].sort((a, z) => z[1] - a[1])[0]![0]
    })
  }, [bild.toString('base64'), punkte] as const)
}
