import { defineConfig } from '@playwright/test'

const adresse = 'http://localhost:4179/pixelacker/'
const TOUCH = { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }

export default defineConfig({
  testDir: 'e2e',
  testMatch: ['karte.spec.ts', 'spiel.spec.ts'],
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  // Die Rechner von GitHub haben keine Grafikkarte und zeichnen langsam
  timeout: process.env.CI ? 90_000 : 30_000,
  expect: { timeout: process.env.CI ? 15_000 : 5_000 },
  use: { baseURL: adresse, locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: 'block' },
  // Die vier Größen aus dem Bauplan, Abschnitt 18, dazu ein iPhone
  projects: [
    { name: 'handy-hoch', use: { viewport: { width: 360, height: 640 }, ...TOUCH } },
    { name: 'handy-quer', use: { viewport: { width: 640, height: 360 }, ...TOUCH } },
    // Safari baut auf WebKit auf. Das gibt es nur auf den Rechnern von GitHub, sonst läuft hier Chromium in derselben Größe.
    { name: 'iphone', use: { viewport: { width: 390, height: 844 }, ...TOUCH, browserName: process.env.CI ? 'webkit' : 'chromium' } },
    // Einfache Auflösung: Die feine prüfen schon die Handys, und ohne Grafikkarte dauert das große Bild sonst zu lange
    { name: 'tablet', use: { viewport: { width: 820, height: 1180 }, ...TOUCH, deviceScaleFactor: 1 } },
    { name: 'pc', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'installiert', testMatch: 'offline.spec.ts', use: { viewport: { width: 360, height: 640 }, ...TOUCH, serviceWorkers: 'allow' } },
  ],
  webServer: { command: 'npx vite preview --port 4179 --strictPort', url: adresse, reuseExistingServer: !process.env.CI },
})
