import { defineConfig } from '@playwright/test'

const adresse = 'http://localhost:4179/pixelacker/'
const TOUCH = { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }

export default defineConfig({
  testDir: 'e2e',
  testMatch: 'karte.spec.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: { baseURL: adresse, locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: 'block' },
  // Die vier Größen aus dem Bauplan, Abschnitt 18
  projects: [
    { name: 'handy-hoch', use: { viewport: { width: 360, height: 640 }, ...TOUCH } },
    { name: 'handy-quer', use: { viewport: { width: 640, height: 360 }, ...TOUCH } },
    { name: 'tablet', use: { viewport: { width: 820, height: 1180 }, ...TOUCH } },
    { name: 'pc', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'installiert', testMatch: 'offline.spec.ts', use: { viewport: { width: 360, height: 640 }, ...TOUCH, serviceWorkers: 'allow' } },
  ],
  webServer: { command: 'npx vite preview --port 4179 --strictPort', url: adresse, reuseExistingServer: !process.env.CI },
})
