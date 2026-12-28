import { expect, type Page } from '@playwright/test'
import { feldZuWelt } from '../src/core/raster.ts'
import { neuerStand, type Spielstand } from '../src/core/stand.ts'
import type { Karte } from '../src/scenes/karte.ts'
import type { Spiel } from '../src/spiel.ts'

export interface Ansicht { x: number; y: number; zoom: number; stufe: number; stufen: number }

export interface Fenster { pixelacker: { spiel: Spiel; karte: Karte; ansicht(): Ansicht } }

export const ansicht = (page: Page) => page.evaluate(() => (window as unknown as Fenster).pixelacker.ansicht())

/** Ein frischer Spielstand ohne Einführung. Nichts ist reif, damit Wischen die Karte bewegt. */
export function leererStand(): Spielstand {
  const s = neuerStand(4242, Date.now())
  s.tutorial = 99
  s.namen = { figur: 'Ada', farm: 'Musterhof', dorf: 'Musterdorf' }
  for (const g of s.gebaeude) g.vorrat = {}
  return s
}

/** Legt den Stand in die Datenbank, bevor das Spiel sie öffnet. Beim Neuladen bleibt, was das Spiel selbst gespeichert hat. */
export async function lege(page: Page, stand: Spielstand | null, einstellungen: Record<string, boolean> = {}) {
  await page.addInitScript(([text, e]) => {
    if (sessionStorage.getItem('gelegt')) return
    sessionStorage.setItem('gelegt', '1')
    if (e) localStorage.setItem('pixelacker-einstellungen', e)
    if (!text) return
    const r = indexedDB.open('pixelacker', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('staende')
    r.onsuccess = () => { r.result.transaction('staende', 'readwrite').objectStore('staende').put(text, 'aktuell'); r.result.close() }
  }, [stand ? JSON.stringify(stand) : '', stand ? JSON.stringify({ gefragt: true, ...einstellungen }) : ''] as const)
}

/** Mittags im Sommer bei gutem Wetter, damit Farben und Figuren in jedem Lauf gleich sind. */
export async function bereit(page: Page) {
  // Je nach Browser legt Phaser die Karte erst ein wenig später an
  await page.waitForFunction(() => Boolean((window as unknown as Partial<Fenster>).pixelacker?.karte.game))
  await page.evaluate(() => {
    const p = (window as unknown as Fenster).pixelacker
    p.spiel.vorgabe = { stunde: 12, jahreszeit: 'sommer' }
    const f = () => { if (p.karte.himmel) p.karte.himmel.vorgabe = 0 }
    f()
    p.karte.game.events.on('erstellt', f)
  })
  await page.waitForFunction(() => { const p = (window as unknown as Fenster).pixelacker; return p.ansicht().stufen > 0 && p.karte.welt?.fertigGezeichnet && document.querySelector('.vorhang.weg') !== null })
}

export async function oeffne(page: Page, stand: Spielstand | null = leererStand(), einstellungen: Record<string, boolean> = {}) {
  const fehler: string[] = []
  page.on('pageerror', (e) => fehler.push(e.message))
  await lege(page, stand, einstellungen)
  await page.goto('')
  await bereit(page)
  await ruhig(page)
  return fehler
}

export const stand = (page: Page) => page.evaluate(() => JSON.stringify((window as unknown as Fenster).pixelacker.spiel.s)).then((t) => JSON.parse(t) as Spielstand)

/** Wartet, bis sich die Karte nicht mehr bewegt. Dazwischen müssen Bilder gezeichnet sein, sonst sähe auch ein langsamer Rechner ruhig aus. */
export async function ruhig(page: Page) {
  let vorher = ''
  await expect.poll(async () => {
    await page.evaluate(() => new Promise<void>((fertig) => { let n = 4; const bild = () => { if (n-- > 0) requestAnimationFrame(bild); else fertig() }; bild() }))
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
