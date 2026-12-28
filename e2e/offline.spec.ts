import { createServer, type Server } from 'node:http'
import { readFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { extname, join } from 'node:path'
import { expect, test as grund } from '@playwright/test'
import { leererStand, lege } from './hilfen.ts'

const ARTEN: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.webmanifest': 'application/manifest+json' }

/** Ein kleiner Server für den fertigen Bau, der eine neuere Version ausliefern und ganz verschwinden kann. */
class Netz {
  version = 'eins'
  private server!: Server
  adresse = ''

  async an() {
    this.server = createServer((frage, antwort) => {
      const pfad = decodeURIComponent(new URL(frage.url!, 'http://x').pathname).replace('/pixelacker/', '') || 'index.html'
      readFile(join('dist', pfad)).then((inhalt) => {
        let aus: Buffer | string = inhalt
        // Eine neue Version unterscheidet sich in der Seite und in der Liste, mit der der Dienst sie erkennt
        if (pfad === 'index.html') aus = inhalt.toString().replace('<html lang="de">', `<html lang="de" data-version="${this.version}">`)
        if (pfad === 'sw.js') aus = inhalt.toString().replace(/(url:"index\.html",revision:")[^"]+/, `$1${this.version}`).replace(/(revision:")[^"]+(",url:"index\.html")/, `$1${this.version}$2`)
        antwort.writeHead(200, { 'content-type': ARTEN[extname(pfad)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(aus)
      }, () => antwort.writeHead(404).end())
    })
    await new Promise<void>((fertig) => this.server.listen(0, 'localhost', fertig))
    this.adresse = `http://localhost:${(this.server.address() as AddressInfo).port}/pixelacker/`
  }

  async aus() {
    this.server.closeAllConnections()
    await new Promise((fertig) => this.server.close(fertig))
  }
}

const test = grund.extend<{ netz: Netz; gelegt: void }>({
  gelegt: [async ({ page }, use) => { await lege(page, leererStand()); await use() }, { auto: true }],
  netz: async ({}, use) => {
    const netz = new Netz()
    await netz.an()
    await use(netz)
    await netz.aus().catch(() => {})
  },
})

test('Nach dem ersten Laden startet das Spiel ohne Internet', async ({ page, netz }) => {
  await page.goto(netz.adresse)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await netz.aus()
  await page.reload()
  await page.waitForFunction(() => 'pixelacker' in window)
  await expect(page.locator('canvas')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Näher heran' })).toBeVisible()
})

test('Eine neue Version meldet sich und lädt erst nach dem Tippen', async ({ page, netz }) => {
  const seite = page.locator('html')
  await page.goto(netz.adresse)
  await page.evaluate(() => navigator.serviceWorker.ready)
  const hinweis = page.locator('.hinweis')
  await expect(hinweis).toHaveCount(0)

  netz.version = 'zwei'
  await page.reload()
  await expect(hinweis).toContainText('Neue Version verfügbar')
  await expect(seite).toHaveAttribute('data-version', 'eins')
  // Später heißt später: weg, aber beim nächsten Öffnen wieder da
  await hinweis.getByRole('button', { name: 'Später' }).click()
  await expect(hinweis).toHaveCount(0)
  await page.reload()
  await expect(hinweis).toContainText('Neue Version verfügbar')
  await expect(seite).toHaveAttribute('data-version', 'eins')

  const r = (await hinweis.boundingBox())!
  expect(r.x).toBeGreaterThanOrEqual(0)
  expect(r.x + r.width).toBeLessThanOrEqual(360)
  const hoehen = await Promise.all((await hinweis.getByRole('button').all()).map(async (k) => (await k.boundingBox())!.y))
  expect(new Set(hoehen).size, 'Knöpfe stehen nebeneinander').toBe(1)
  await page.screenshot({ path: test.info().outputPath('hinweis.png') })

  await hinweis.getByRole('button', { name: 'Neu laden' }).click()
  await expect(seite).toHaveAttribute('data-version', 'zwei')
  await expect(hinweis).toHaveCount(0)
})

test('Auch wer beim ersten Besuch lange bleibt, kann auf eine neue Version wechseln', async ({ page, netz }) => {
  await page.goto(netz.adresse)
  await page.evaluate(() => navigator.serviceWorker.ready)
  netz.version = 'zwei'
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  const laden = page.getByRole('button', { name: 'Neu laden' })
  await expect(laden).toBeVisible()
  // Beim ersten Besuch wartet die neue Version auf niemanden und ist längst aktiv, bevor ein Mensch tippt
  await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.state)).toBe('activated')
  // Deutlich vor der Notlösung nach fünf Sekunden
  const neuGeladen = page.waitForEvent('framenavigated', { timeout: 4500 })
  await laden.click()
  await neuGeladen
  await expect(page.locator('html')).toHaveAttribute('data-version', 'zwei')
  await page.waitForFunction(() => 'pixelacker' in window)
})

test('Das Spiel ist installierbar beschrieben und der erste Start bleibt unter 5 MB', async ({ page, netz }) => {
  const groesse: number[] = []
  page.on('response', async (a) => { groesse.push((await a.body().catch(() => Buffer.alloc(0))).length) })
  await page.goto(netz.adresse, { waitUntil: 'networkidle' })
  const manifest = await page.evaluate(async () => (await fetch(document.querySelector<HTMLLinkElement>('link[rel=manifest]')!.href)).json())
  expect(manifest).toMatchObject({ name: 'Pixelacker', lang: 'de', display: 'standalone', orientation: 'any', start_url: '/pixelacker/', scope: '/pixelacker/' })
  for (const s of manifest.icons) expect((await page.request.get(netz.adresse + s.src)).ok()).toBe(true)
  const summe = groesse.reduce((a, b) => a + b, 0)
  expect(summe).toBeGreaterThan(1_000_000)
  expect(summe).toBeLessThan(5_000_000)
})
