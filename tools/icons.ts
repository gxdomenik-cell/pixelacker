/** Zeichnet die App-Symbole neu: `npm run icons` */
import { writeFileSync } from 'node:fs'
import { appSymbol } from '../src/art/symbol.ts'
import { alsPng } from './png.ts'

const ziel = (name: string) => new URL(`../public/${name}`, import.meta.url)
const symbol = appSymbol()
writeFileSync(ziel('icon-192.png'), alsPng(symbol, 3))
writeFileSync(ziel('apple-touch-icon.png'), alsPng(symbol, 3))
writeFileSync(ziel('icon-512.png'), alsPng(symbol, 8))
writeFileSync(ziel('icon-maskable-512.png'), alsPng(symbol, 8))
