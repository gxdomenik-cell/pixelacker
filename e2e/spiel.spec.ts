import { expect, test, type Page } from '@playwright/test'
import { feldZuWelt } from '../src/core/raster.ts'
import { neuesGebaeude } from '../src/core/stand.ts'
import { tierart } from '../src/core/ereignisse.ts'
import { bauplan } from '../src/data/gebaeude.ts'
import { musterstand } from '../tools/muster.ts'
import { ansicht, bereit, feldAufBild, leererStand, oeffne, ruhig, stand, type Fenster } from './hilfen.ts'

const tafel = (page: Page) => page.locator('.tafel')
const haupt = (page: Page, name: string) => page.locator(`[data-knopf="${name}"]`)
const imSpiel = <T>(page: Page, f: (p: Fenster['pixelacker']) => T) => page.evaluate(`(${f.toString()})(window.pixelacker)`) as Promise<T>

async function wische(page: Page, punkte: { x: number; y: number }[]) {
  await page.mouse.move(punkte[0]!.x, punkte[0]!.y)
  await page.mouse.down()
  for (const p of punkte.slice(1)) await page.mouse.move(p.x, p.y, { steps: 6 })
  await page.mouse.up()
}

test('Vom ersten Start bis zum zweiten Beet: Ton, Figur, räumen, ernten, verkaufen, bauen', async ({ page }) => {
  const fehler = await oeffne(page, null)
  await page.getByRole('button', { name: 'Ohne Ton' }).click()
  const fertig = page.getByRole('button', { name: 'Fertig' })
  await expect(fertig).toBeVisible()
  // Ohne Namen geht es nicht weiter, stattdessen öffnet sich der passende Reiter
  await fertig.click()
  await page.getByRole('textbox', { name: 'Dein Name' }).fill('Ada')
  await page.getByRole('textbox', { name: 'Name der Farm' }).fill('Sonnenhof')
  await page.getByRole('button', { name: /Name des Dorfs: Vorschlag/ }).click()
  await fertig.click()
  const lehrer = page.locator('.lehrer')
  await expect(lehrer).toContainText('Willkommen, Ada!')

  const pfeil = async () => {
    await expect(page.locator('.zeiger img')).toBeVisible()
    await ruhig(page)
    const [x, y] = await page.locator('.zeiger').evaluate((e) => [...(e as HTMLElement).style.transform.matchAll(/-?[\d.]+/g)].map(Number))
    return { x: x!, y: y! }
  }
  const h = await pfeil()
  await page.mouse.click(h.x, h.y + 14)
  await tafel(page).getByRole('button', { name: 'Wegräumen' }).click()
  await expect(lehrer).toContainText('Dein Getreide ist reif')
  const b = await pfeil()
  await wische(page, [{ x: b.x - 20, y: b.y + 30 }, { x: b.x + 20, y: b.y + 34 }])
  await expect(lehrer).toContainText('Öffne das Lager')
  expect((await stand(page)).waren.weizen).toBeGreaterThanOrEqual(12)

  await haupt(page, 'lager').click()
  await page.locator('[data-ware="weizen"]').click()
  await page.getByRole('button', { name: /^Verkaufen für/ }).click()
  await tafel(page).getByRole('button', { name: 'Schließen' }).click()
  await expect(lehrer).toContainText('zweites Getreidebeet')
  await haupt(page, 'bauen').click()
  await page.locator('[data-bau="getreide"]').getByRole('button', { name: 'Bauen' }).click()
  await expect(page.locator('.modus-leiste')).toContainText('Passt')
  await page.getByRole('button', { name: 'Hier bauen' }).click()
  await expect(lehrer).toContainText('Bring deine Gebäude voran')
  const s = await stand(page)
  expect(s.gebaeude.filter((g) => g.typ === 'getreide')).toHaveLength(2)
  expect(s.namen).toMatchObject({ figur: 'Ada', farm: 'Sonnenhof' })
  await page.getByRole('button', { name: 'Überspringen' }).click()
  await expect(lehrer).toHaveCount(0)
  expect(fehler).toEqual([])
})

for (const gross of [false, true]) test(`Alle Tafeln passen ins Bild und sind gut lesbar, ${gross ? 'große' : 'normale'} Schrift`, async ({ page }) => {
  test.slow()
  const fehler = await oeffne(page, musterstand(10), { gross })
  const { width, height } = page.viewportSize()!
  const pruefe = async (was: string) => {
    await page.waitForTimeout(100)
    await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))))
    const maengel = await page.evaluate(([w, h, mindest]) => {
      const t = document.querySelector('dialog[open], .tafel')!
      const r = t.getBoundingClientRect()
      const liste: string[] = []
      if (r.left < -1 || r.right > w + 1 || r.top < -1 || r.bottom > h + 1) liste.push(`Tafel ragt hinaus: ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`)
      const i = t.querySelector('.tafel-inhalt')
      if (i && i.scrollWidth > i.clientWidth + 1) liste.push(`Inhalt breiter als die Tafel: ${i.scrollWidth} statt ${i.clientWidth}`)
      if (i && i.clientHeight < 120 && !t.classList.contains('klein')) liste.push(`Zu wenig Platz für den Inhalt: ${i.clientHeight}`)
      for (const k of t.querySelectorAll('button, input:not([hidden])')) { const b = k.getBoundingClientRect(); if (b.width && (b.width < 43.5 || b.height < 43.5)) liste.push(`Zu klein: ${k.getAttribute('aria-label') ?? k.textContent} ${Math.round(b.width)}×${Math.round(b.height)}`) }
      // Fließtext mindestens 15, mit großer Schrift 19 Punkte. Pixelschrift gibt es nur in Überschriften.
      const texte = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      while (texte.nextNode()) {
        const e = texte.currentNode.parentElement!
        if (!texte.currentNode.textContent!.trim() || !e.checkVisibility({ visibilityProperty: true }) || e.closest('.nur-ton, script, style')) continue
        const n = parseFloat(getComputedStyle(e).fontSize)
        if (n < mindest) liste.push(`Zu kleine Schrift: ${n} bei „${texte.currentNode.textContent!.trim().slice(0, 30)}“`)
      }
      // Die Zahl der Neuigkeiten sitzt absichtlich auf der Ecke, aller andere Text bleibt in seinem Knopf
      for (const k of document.querySelectorAll('button')) {
        const b = k.getBoundingClientRect()
        if (!b.width || !k.checkVisibility({ visibilityProperty: true })) continue
        const text = document.createTreeWalker(k, NodeFilter.SHOW_TEXT)
        const bereich = document.createRange()
        while (text.nextNode()) {
          if (text.currentNode.parentElement!.closest('.marke, .nur-ton')) continue
          bereich.selectNodeContents(text.currentNode)
          const r = bereich.getBoundingClientRect()
          if (r.width > 1 && (r.left < b.left + 1 || r.right > b.right - 1 || r.top < b.top || r.bottom > b.bottom)) liste.push(`Text ragt über: ${k.textContent!.slice(0, 30)} ${[r.left - b.left, b.right - r.right, r.top - b.top, b.bottom - r.bottom].map((z) => Math.round(z))}`)
        }
      }
      return [...new Set(liste)]
    }, [width, height, gross ? 19 : 15] as const)
    expect.soft(maengel, was).toEqual([])
  }
  const zu = () => tafel(page).getByRole('button', { name: 'Schließen' }).click()
  for (const n of ['bauen', 'lager', 'ziele', 'mehr']) { await haupt(page, n).click(); await pruefe(n); if (n === 'bauen') { await page.getByRole('tab', { name: 'Deko' }).click(); await pruefe('Deko') } if (n === 'lager') { await page.locator('.warenzeile').first().click(); await pruefe('Ware') } if (n !== 'mehr') await zu() }
  for (const n of ['Album', 'Erfolge', 'Katze und Hund', 'Einstellungen']) { await tafel(page).getByRole('button', { name: n }).first().click(); await pruefe(n); await tafel(page).getByRole('button', { name: 'Zurück' }).click() }
  await zu()
  await page.locator('.stand button').nth(2).click()
  for (const n of ['Zufriedenheit', 'Helfer anstellen', 'Arbeit verteilen', 'Wer hier wohnt']) { await page.getByRole('tab', { name: n }).click(); await pruefe(n) }
  await zu()
  for (const typ of ['farmhaus', 'getreide', 'kuh', 'baeckerei']) {
    await page.evaluate((t) => { const p = (window as unknown as { pixelacker: { spiel: Fenster['pixelacker']['spiel']; oben: { oeffneGebaeude(g: unknown): void } } }).pixelacker; p.oben.oeffneGebaeude(p.spiel.s.gebaeude.find((g) => g.typ === t)) }, typ)
    await pruefe(typ)
  }
  await zu()
  await page.evaluate(() => (window as unknown as { pixelacker: { oben: { oeffneFigur(a: string): void } } }).pixelacker.oben.oeffneFigur('friseur'))
  for (const n of ['Haare', 'Bart', 'Gesicht', 'Körper', 'Kleidung']) { await page.locator('dialog').getByRole('tab', { name: n, exact: true }).first().click(); await pruefe(`Friseur ${n}`) }
  expect(fehler).toEqual([])
})

test('Wischen erntet alles, worüber der Finger geht, und verschiebt dabei die Karte nicht', async ({ page }) => {
  const s = leererStand()
  s.hindernisse.farm = []
  const [, erstes] = s.gebaeude
  Object.assign(erstes!, { x: 9, y: 15, vorrat: { weizen: 7 } })
  s.gebaeude.push({ ...neuesGebaeude(50, 'getreide', 'farm', 9 + bauplan('getreide').breite, 15), stufe: 1, wahl: 'weizen', vorrat: { weizen: 5 } })
  await oeffne(page, s)
  const naht = 9 + bauplan('getreide').breite
  await page.evaluate((o) => (window as unknown as Fenster).pixelacker.karte.schaue(o), feldZuWelt(naht, 16.5))
  await ruhig(page)
  const vorher = await ansicht(page)
  const weizen = (await stand(page)).waren.weizen ?? 0
  await wische(page, [await feldAufBild(page, naht - 1, 16.5), await feldAufBild(page, naht + 1, 16.5)])
  const danach = await stand(page)
  expect((danach.waren.weizen ?? 0) - weizen).toBeGreaterThanOrEqual(12)
  expect(danach.gebaeude.filter((g) => g.typ === 'getreide').every((g) => (g.vorrat.weizen ?? 0) < 1)).toBe(true)
  expect(await ansicht(page)).toEqual(vorher)
})

test('Bauen: Auf besetztem Boden geht es nicht, Abreißen bringt alles zurück', async ({ page }) => {
  const s = leererStand()
  s.muenzen = 5000
  s.waren.holz = 500
  s.hindernisse.farm = []
  await oeffne(page, s)
  await haupt(page, 'bauen').click()
  await page.locator('[data-bau="holzplatz"]').getByRole('button', { name: 'Bauen' }).click()
  const leiste = page.locator('.modus-leiste')
  await expect(leiste.locator('.passt')).toHaveText('Passt')
  // Auf das Farmhaus tippen holt die Vorschau dorthin
  await ruhig(page)
  await imSpiel(page, (p) => { p.karte.welt.tippeVorschau({ x: 0, y: 24 * 22 }) })
  await expect(leiste.locator('.passt')).toHaveText('Passt nicht')
  // Der ausgegraute Knopf bleibt antippbar und sagt, warum es nicht geht
  await page.getByRole('button', { name: 'Hier bauen' }).click({ force: true })
  await expect(page.locator('.meldungen')).toContainText('Hier passt es nicht hin')
  expect((await stand(page)).gebaeude).toHaveLength(2)
  await imSpiel(page, (p) => { p.karte.welt.tippeVorschau({ x: 0, y: 24 * 38 }) })
  await expect(leiste.locator('.passt')).toHaveText('Passt')
  await page.getByRole('button', { name: 'Hier bauen' }).click()
  await expect(leiste).toHaveCount(0)
  const mitte = await stand(page)
  expect(mitte.gebaeude).toHaveLength(3)
  expect(mitte.muenzen).toBeLessThan(5000)

  await expect.poll(async () => (await stand(page)).gebaeude[2]!.stufe, { timeout: 20_000 }).toBe(1)
  await page.evaluate(() => { const p = (window as unknown as { pixelacker: { spiel: Fenster['pixelacker']['spiel']; oben: { oeffneGebaeude(g: unknown): void } } }).pixelacker; p.oben.oeffneGebaeude(p.spiel.s.gebaeude[2]) })
  await tafel(page).getByRole('button', { name: 'Abreißen' }).click()
  await page.locator('dialog').getByRole('button', { name: 'Abreißen' }).click()
  await expect(tafel(page)).toHaveCount(0)
  const ende = await stand(page)
  expect(ende.gebaeude).toHaveLength(2)
  expect(ende.muenzen).toBe(5000)
})

test('Der Spielstand übersteht das Neuladen und wandert per Sicherungscode auf ein neues Gerät', async ({ page, browser }) => {
  // Drei Starts in zwei Fenstern
  test.slow()
  const s = musterstand(6)
  s.namen.farm = 'Brombeerhof'
  await oeffne(page, s)
  await imSpiel(page, (p) => { p.spiel.s.muenzen = 123_456; return p.spiel.speichere() })
  await page.reload()
  await bereit(page)
  expect((await stand(page)).muenzen).toBeGreaterThanOrEqual(123_456)

  await haupt(page, 'mehr').click()
  await tafel(page).getByRole('button', { name: 'Einstellungen' }).click()
  await page.getByRole('button', { name: 'Code kopieren' }).click()
  const codefeld = page.locator('[data-teil="sichern"] textarea')
  await expect(codefeld).toHaveValue(/.{500}/)
  const code = await codefeld.inputValue()

  const anderes = await (await browser.newContext({ viewport: page.viewportSize(), locale: 'de-DE' })).newPage()
  await anderes.goto(page.url())
  await anderes.evaluate(() => sessionStorage.clear())
  await oeffne(anderes, leererStand())
  await haupt(anderes, 'mehr').click()
  await tafel(anderes).getByRole('button', { name: 'Einstellungen' }).click()
  const feld = anderes.locator('[data-feld="code"]')
  await feld.fill(code.slice(0, -40))
  await anderes.getByRole('button', { name: 'Code prüfen' }).click()
  await expect(anderes.getByRole('alert')).toBeVisible()
  await feld.fill(code)
  await anderes.getByRole('button', { name: 'Code prüfen' }).click()
  await expect(anderes.locator('dialog')).toContainText('Brombeerhof')
  await anderes.getByRole('button', { name: 'Diesen Stand laden' }).click()
  await bereit(anderes)
  const da = await stand(anderes)
  expect(da.namen.farm).toBe('Brombeerhof')
  expect(da.gebaeude).toHaveLength(s.gebaeude.length)
  await anderes.context().close()
})

test('Neu anfangen fragt zweimal nach', async ({ page }) => {
  await oeffne(page, musterstand(3))
  await haupt(page, 'mehr').click()
  await tafel(page).getByRole('button', { name: 'Einstellungen' }).click()
  await page.getByRole('button', { name: 'Neu anfangen' }).click()
  await page.getByRole('button', { name: 'Ja, neu anfangen' }).click()
  await page.getByRole('button', { name: 'Abbrechen' }).click()
  await expect(page.locator('dialog')).toHaveCount(0)
  expect((await stand(page)).namen.farm).toBe('Musterhof')
  await page.getByRole('button', { name: 'Neu anfangen' }).click()
  await page.getByRole('button', { name: 'Ja, neu anfangen' }).click()
  await page.getByRole('button', { name: 'Endgültig löschen' }).click()
  await expect(page.getByRole('dialog', { name: 'Wer bist du?' })).toBeVisible({ timeout: 20_000 })
})

test('Wer zurückkommt, sieht, was inzwischen passiert ist', async ({ page }) => {
  const s = musterstand(6)
  s.zeit = Date.now() - 2 * 3_600_000
  s.gebaeude.find((g) => g.typ === 'scheune')!.bau = { rest: 600, dauer: 600 }
  await oeffne(page, s)
  const d = page.locator('dialog')
  await expect(d).toContainText('Willkommen zurück!')
  await expect(d).toContainText('2 h')
  await expect(d).toContainText('Scheune')
  await d.getByRole('button').click()
  await expect(d).toHaveCount(0)
})

test('Über die Karte reisen, den Weg ins Dorf reparieren und Holz hacken', async ({ page }) => {
  const s = musterstand(6)
  s.offen.dorf = false
  s.gebaeude = s.gebaeude.filter((g) => g.gebiet !== 'dorf')
  s.muenzen = 50_000
  s.waren.holz = 5000
  await oeffne(page, s)
  await haupt(page, 'karte').click()
  await page.locator('[data-ort="dorf"]').click()
  await expect(page.locator('.uebersicht-unten')).toContainText('Alte Brücke')
  await page.getByRole('button', { name: 'Reparieren', exact: true }).click()
  await expect(page.locator('[data-ort="dorf"]')).toContainText('Wird repariert')
  // Die Reparatur dauert drei Minuten, im Test sind sie schon fast um
  await imSpiel(page, (p) => { p.spiel.s.reparatur.dorf!.rest = 0.5 })
  await expect(page.locator('[data-ort="dorf"]')).not.toContainText('repariert')
  await page.locator('[data-ort="wald"]').click()
  await expect.poll(() => imSpiel(page, (p) => p.spiel.ort)).toBe('wald')
  await bereit(page)
  await page.getByRole('button', { name: 'Holzhacken' }).click()
  await page.getByRole('button', { name: 'Los!' }).click()
  // Jeden Schlag genau dann, wenn der weiße Zeiger über dem hellgrünen Bereich steht
  await page.evaluate(() => new Promise<void>((fertig) => {
    const c = document.querySelector<HTMLCanvasElement>('.spielfeld')!
    const x = c.getContext('2d')!
    // Der Zeiger verdeckt einen Teil des schmalen Bereichs, darum zählt je Schlag das Weiteste, was zu sehen war
    let [von, bis, schlag] = [Infinity, -1, '']
    const schau = () => {
      if (document.querySelector('.uebersicht-unten .haupt')) { fertig(); return }
      const y = Math.round(c.height * 0.74 + 12) + 3
      const zeile = x.getImageData(0, y, c.width, 1).data
      const ist = (i: number, [r, g, b]: readonly number[]) => zeile[i * 4] === r && zeile[i * 4 + 1] === g && zeile[i * 4 + 2] === b
      const stellen = (f: readonly number[]) => Array.from({ length: c.width }, (_, i) => i).filter((i) => ist(i, f))
      const hell = stellen([0x86, 0xb2, 0x55])
      const jetzt = document.querySelector('.minispiel header p')!.textContent
      if (jetzt !== schlag) [von, bis, schlag] = [Infinity, -1, jetzt]
      if (hell.length > 0) [von, bis] = [Math.min(von, hell[0]!), Math.max(bis, hell.at(-1)!)]
      const zeiger = stellen([0xff, 0xfb, 0xf0]).at(-1) ?? -1
      if (zeiger > von && zeiger < bis + 4) c.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }))
      requestAnimationFrame(schau)
    }
    schau()
  }))
  await expect(page.locator('.uebersicht-unten')).toContainText('Gut gemacht!')
  await expect(page.locator('.uebersicht-unten')).toContainText('Holz')
  await page.getByRole('button', { name: 'Aufhören' }).click()
  expect((await stand(page)).zaehler.gehackt).toBe(1)
})

test('Esc schließt erst das Aufstellen, dann die Tafel', async ({ page }) => {
  await oeffne(page, musterstand(3))
  await haupt(page, 'bauen').click()
  await page.getByRole('tab', { name: 'Deko' }).click()
  await page.keyboard.press('Escape')
  await expect(tafel(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'Räumen' }).click()
  await expect(page.locator('.modus-leiste')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.modus-leiste')).toHaveCount(0)
})

test('Ein zweites Fenster übernimmt, das erste ruht', async ({ page, context }) => {
  await oeffne(page, musterstand(3))
  await imSpiel(page, (p) => { p.spiel.s.muenzen = 77_777 })
  const zweites = await context.newPage()
  await zweites.goto(page.url())
  await bereit(zweites)
  expect((await stand(zweites)).muenzen).toBeGreaterThanOrEqual(77_777)
  await expect(page.locator('dialog')).toContainText('Woanders geöffnet')
})

test('Musik beginnt erst nach dem ersten Tippen, wechselt mit dem Ort und lässt sich abschalten', async ({ page }) => {
  type Innen = { k: AudioContext | null; stueck: { stimmung: string; quelle: AudioBufferSourceNode } | null }
  const ton = () => page.evaluate(() => { const t = (window as unknown as { pixelacker: { oben: { ton: Innen } } }).pixelacker.oben.ton; return { an: t.k?.state ?? 'aus', stueck: t.stueck?.stimmung ?? null, puffer: t.stueck ? t.stueck.quelle.buffer!.duration - t.stueck.quelle.loopEnd : null } })
  await oeffne(page, musterstand(6), { musik: true, effekte: true })
  expect(await ton()).toMatchObject({ an: 'aus', stueck: null })
  await haupt(page, 'mehr').click()
  await expect.poll(async () => (await ton()).stueck, { timeout: 20_000 }).toBe('hof')
  // Hinter dem Ende der Schleife liegt noch Musik, sonst entstünde eine Lücke
  expect((await ton()).puffer).toBeGreaterThan(0.2)
  await imSpiel(page, (p) => p.spiel.reiseNach('wald'))
  await expect.poll(async () => (await ton()).stueck, { timeout: 20_000 }).toBe('natur')
  await bereit(page)
  if ((await tafel(page).count()) === 0) await haupt(page, 'mehr').click()
  await tafel(page).getByRole('button', { name: 'Einstellungen' }).click()
  await page.getByRole('switch', { name: 'Musik' }).click()
  await expect.poll(async () => (await ton()).stueck).toBe(null)
})

test('Auf der Karte: Figur läuft, Beet wandert, Gießen hilft, Krähen lassen sich verscheuchen', async ({ page }) => {
  const s = leererStand()
  s.hindernisse.farm = []
  Object.assign(s.gebaeude[1]!, { x: 9, y: 16, vorrat: {} })
  const fehler = await oeffne(page, s)
  const zeige = async (x: number, y: number) => { await page.evaluate((o) => (window as unknown as Fenster).pixelacker.karte.schaue(o), feldZuWelt(x, y)); await ruhig(page) }
  const tippe = async (x: number, y: number) => { const p = await feldAufBild(page, x, y); await page.mouse.click(p.x, p.y) }
  await zeige(10, 17)

  // Freier Boden: Die Figur geht hin
  await tippe(12.5, 18.5)
  await expect.poll(() => imSpiel(page, (p) => { const o = p.karte.welt.figurOrt; return Math.hypot(o.x - 12.5, o.y - 18.5) }), { timeout: 15_000 }).toBeLessThan(0.6)

  // Gießen über das Hauptwerkzeug
  await page.getByRole('button', { name: 'Gießen' }).click()
  await wische(page, [await feldAufBild(page, 9.4, 17), await feldAufBild(page, 10.6, 17)])
  await page.locator('.modus-leiste').getByRole('button', { name: 'Fertig' }).click()
  expect((await stand(page)).gebaeude[1]!.gegossen).toBeGreaterThan(500)

  // Verschieben kostet nichts
  const vorher = await stand(page)
  await page.evaluate(() => { const p = (window as unknown as { pixelacker: { spiel: Fenster['pixelacker']['spiel']; oben: { oeffneGebaeude(g: unknown): void } } }).pixelacker; p.oben.oeffneGebaeude(p.spiel.s.gebaeude[1]) })
  await tafel(page).getByRole('button', { name: 'Verschieben' }).click()
  await ruhig(page)
  const von = await feldAufBild(page, 10, 17)
  const nach = await feldAufBild(page, 12, 17)
  await wische(page, [von, nach])
  await page.getByRole('button', { name: 'Hierhin' }).click()
  const danach = await stand(page)
  expect([danach.gebaeude[1]!.x, danach.gebaeude[1]!.y]).toEqual([11, 16])
  expect(danach.muenzen).toBeGreaterThanOrEqual(vorher.muenzen)

  // Krähen auf dem Feld
  await imSpiel(page, (p) => { p.spiel.s.stoerung = { art: 'kraehen', gebaeude: p.spiel.s.gebaeude[1]!.id, rest: 90 }; p.spiel.geaendert() })
  await page.waitForTimeout(700)
  await zeige(12, 17)
  await tippe(11.5, 16.5)
  await expect.poll(async () => (await stand(page)).stoerung).toBe(null)
  expect(fehler).toEqual([])
})

test('Energie sparen bremst auf 20 Bilder und lässt weniger Leute laufen', async ({ page }) => {
  await oeffne(page, musterstand(10))
  await haupt(page, 'mehr').click()
  await tafel(page).getByRole('button', { name: 'Einstellungen' }).click()
  await page.getByRole('switch', { name: 'Energie sparen' }).click()
  expect(await imSpiel(page, (p) => p.karte.game.loop.fpsLimit)).toBe(20)
  await tafel(page).getByRole('button', { name: 'Schließen' }).click()
  await imSpiel(page, (p) => p.spiel.reiseNach('dorf'))
  await bereit(page)
  await page.waitForTimeout(1500)
  expect(await imSpiel(page, (p) => p.karte.welt.sichtbareLeute)).toBeLessThanOrEqual(50)
})

test('Beim Friseur kostet ein neuer Kopf 500 Münzen, nur gucken kostet nichts', async ({ page }) => {
  const s = leererStand()
  s.muenzen = 2000
  s.gebaeude[0]!.stufe = 6
  s.offen.dorf = true
  s.gebaeude.push({ ...neuesGebaeude(60, 'friseur', 'dorf', 5, 5), stufe: 1 })
  await oeffne(page, s)
  const editor = page.locator('dialog')
  const auf = () => page.evaluate(() => (window as unknown as { pixelacker: { oben: { oeffneFigur(a: string): void } } }).pixelacker.oben.oeffneFigur('friseur'))
  await auf()
  await editor.getByRole('radio', { name: 'Bienenkorb' }).click()
  await expect(editor.getByRole('button', { name: /^Fertig/ })).toContainText('500')
  // Ein neuer Kopf geht nicht aus Versehen verloren
  await editor.getByRole('button', { name: 'Schließen' }).click()
  await page.getByRole('button', { name: 'Verwerfen' }).click()
  await expect(editor).toHaveCount(0)
  expect(await stand(page)).toMatchObject({ muenzen: 2000, figur: { frisur: s.figur.frisur } })
  await auf()
  await editor.getByRole('radio', { name: 'Bienenkorb' }).click()
  await editor.getByRole('button', { name: /^Fertig/ }).click()
  await expect(editor).toHaveCount(0)
  const danach = await stand(page)
  expect(danach.muenzen).toBe(1500)
  expect(danach.figur.frisur).not.toBe(s.figur.frisur)
})

/** Setzt Hund und Katze auf ein Feld, wo sie sitzen bleiben. */
const setzeTiere = (page: Page, x: number, y: number) => page.evaluate(([x, y]) => {
  const { karte } = (window as unknown as Fenster).pixelacker
  const tiere = (karte.welt as unknown as { haustiere: { tier: { x: number; y: number; weg: unknown[]; ruhe(s: number, frisst: boolean): void; bewege(dt: number): void } }[] }).haustiere
  for (const { tier } of tiere) { Object.assign(tier, { x, y, weg: [] }); tier.ruhe(120, false); tier.bewege(0) }
  return tiere.length
}, [x, y] as const)

test('Sitzt ein Haustier im Weg, gehen Einführung und Ernte trotzdem', async ({ page }) => {
  const s = leererStand()
  s.tutorial = 1
  s.hindernisse.farm = [{ ...s.hindernisse.farm.find((h) => h.art === 'busch')!, x: 12, y: 18 }]
  const beet = s.gebaeude.find((g) => g.typ === 'getreide')!
  Object.assign(beet, { x: 9, y: 16, vorrat: { weizen: 12 } })
  await oeffne(page, s)
  // Zeigt sich die Einführung, fährt die Karte erst noch zum Busch
  await expect(page.locator('.lehrer')).toBeVisible()
  await expect(page.locator('.zeiger img')).toBeVisible()
  await ruhig(page)
  expect(await setzeTiere(page, 12.5, 18.5)).toBeGreaterThan(0)
  const busch = await feldAufBild(page, 12.5, 18.5)
  await page.mouse.click(busch.x, busch.y - 6)
  await tafel(page).getByRole('button', { name: 'Wegräumen' }).click()
  await expect(page.locator('.lehrer')).toContainText('Dein Getreide ist reif')
  // Die Karte fährt von selbst zum Beet
  await ruhig(page)
  await setzeTiere(page, 10, 17)
  await wische(page, [await feldAufBild(page, 10, 17), await feldAufBild(page, 10.5, 17)])
  await expect.poll(async () => (await stand(page)).waren.weizen ?? 0).toBeGreaterThanOrEqual(12)
})

test('Ein Minispiel läuft an, auch wenn die Uhr des ersten Bildes ein wenig nachgeht', async ({ page }) => {
  const s = musterstand(10)
  const fehler = await oeffne(page, s)
  await page.evaluate(() => {
    const p = (window as unknown as { pixelacker: { oben: { spiele(a: string): void } } }).pixelacker
    p.oben.spiele('angeln')
    const echt = performance.now.bind(performance)
    performance.now = () => echt() + 500
  })
  const flaeche = page.locator('.spielfeld')
  await page.getByRole('button', { name: 'Los!' }).click()
  await expect(page.locator('.uebersicht-unten .haupt')).toHaveCount(0)
  const foto = () => flaeche.evaluate((c) => (c as HTMLCanvasElement).toDataURL())
  const vorher = await foto()
  await expect.poll(foto).not.toBe(vorher)
  expect(fehler).toEqual([])
})

test('Ausreißer einfangen, beim Händler im Dorf kaufen', async ({ page }) => {
  const s = musterstand(10)
  s.naechsterFund = s.naechsteStoerung = s.naechsterHaendler = 99_999
  s.fund = s.haendler = null
  const stall = s.gebaeude.find((g) => g.gebiet === 'farm' && tierart(g))!
  s.stoerung = { art: 'ausreisser', gebaeude: stall.id, rest: 90 }
  s.muenzen = 900_000
  const fehler = await oeffne(page, s)
  const zu = async (was: 'stoerungsort' | 'haendlerort') => {
    await expect.poll(() => page.evaluate((w) => (window as unknown as Fenster).pixelacker.karte.welt[w] !== null, was)).toBe(true)
    // Das Tier läuft umher, darum Karte und Tipp dicht hintereinander
    const ort = () => page.evaluate((w) => { const { x, y } = (window as unknown as Fenster).pixelacker.karte.welt[w]!; return { x, y } }, was)
    const ziel = await ort()
    await page.evaluate((o) => (window as unknown as Fenster).pixelacker.karte.schaue(o), feldZuWelt(ziel.x, ziel.y))
    await ruhig(page)
    const o = await ort()
    const p = await feldAufBild(page, o.x, o.y)
    await page.mouse.click(p.x, p.y - 8)
  }
  await zu('stoerungsort')
  await expect.poll(async () => (await stand(page)).stoerung).toBe(null)
  expect((await stand(page)).zaehler.ausreisser).toBeGreaterThan(0)

  await imSpiel(page, (p) => { p.spiel.s.naechsterHaendler = 0; p.spiel.reiseNach('dorf') })
  await bereit(page)
  await expect.poll(async () => (await stand(page)).haendler?.angebote.length ?? 0).toBeGreaterThan(0)
  await zu('haendlerort')
  await expect(tafel(page)).toContainText('Händler')
  const angebot = tafel(page).locator('.knopf:not(.rund):not([aria-disabled="true"])').first()
  const vorher = (await stand(page)).haendler!.angebote.filter((a) => a.weg).length
  await angebot.click()
  await expect.poll(async () => (await stand(page)).haendler?.angebote.filter((a) => a.weg).length ?? 99).toBeGreaterThan(vorher)
  expect(fehler).toEqual([])
})

test('Nach sieben Tagen erinnert das Spiel einmal an die Sicherung', async ({ page }) => {
  const s = leererStand()
  s.letzteSicherung = Date.now() - 8 * 86_400_000
  await oeffne(page, s)
  const frage = page.locator('dialog')
  await expect(frage).toBeVisible()
  await frage.getByRole('button', { name: 'Später' }).click()
  await expect(frage).toHaveCount(0)
  await page.waitForTimeout(1500)
  await expect(frage).toHaveCount(0)
  // Morgen wieder, nicht erst in einer Woche
  const seit = (Date.now() - (await stand(page)).letzteSicherung) / 86_400_000
  expect(seit).toBeGreaterThan(5.9)
  expect(seit).toBeLessThan(6.1)
})
