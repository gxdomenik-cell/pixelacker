import paket from './package.json' with { type: 'json' }
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

// Auf GitHub Pages liegt das Spiel unter /Name-des-Repos/. Die Veröffentlichung setzt BASIS passend.
const basis = process.env.BASIS ?? '/pixelacker/'

export default defineConfig({
  base: basis,
  define: { __VERSION__: JSON.stringify(paket.version) },
  plugins: [
    VitePWA({
      // Neue Versionen melden sich und warten, bis man darauf tippt
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['apple-touch-icon.png'],
      manifest: {
        id: basis,
        name: 'Pixelacker',
        short_name: 'Pixelacker',
        description: 'Ein gemütliches Aufbauspiel: Räum verwildertes Land auf, bau deine Farm und lass ein Dorf wachsen.',
        lang: 'de',
        display: 'standalone',
        orientation: 'any',
        background_color: '#6F8B3A',
        theme_color: '#6F8B3A',
        categories: ['games'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,woff2}'], maximumFileSizeToCacheInBytes: 4_000_000,
        // Musik lädt erst, wenn sie gebraucht wird, und bleibt dann für unterwegs liegen
        runtimeCaching: [{ urlPattern: ({ url }) => /\/ton\/\w+\.(ogg|m4a)$/.test(url.pathname), handler: 'CacheFirst', options: { cacheName: 'pixelacker-ton', cacheableResponse: { statuses: [200] } } }],
      },
    }),
  ],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1600,
    // Phaser ändert sich selten. Als eigene Datei muss es bei neuen Versionen nicht noch einmal geladen werden.
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'phaser', test: /node_modules[\\/]phaser/ }] } } },
  },
  test: { include: ['tests/**/*.test.ts'] },
})
