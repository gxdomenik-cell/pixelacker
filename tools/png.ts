import { deflateSync } from 'node:zlib'
import type { Pixelbild } from '../src/art/pixelbild.ts'

const tabelle = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

function pruefsumme(daten: Buffer) {
  let c = 0xffffffff
  for (const b of daten) c = tabelle[(c ^ b) & 0xff]! ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function block(art: string, inhalt: Buffer) {
  const kern = Buffer.concat([Buffer.from(art, 'latin1'), inhalt])
  const laenge = Buffer.alloc(4)
  laenge.writeUInt32BE(inhalt.length)
  const summe = Buffer.alloc(4)
  summe.writeUInt32BE(pruefsumme(kern))
  return Buffer.concat([laenge, kern, summe])
}

/** Schreibt ein Pixelbild als PNG, jeden Bildpunkt `faktor`-fach vergrößert. */
export function alsPng(bild: Pixelbild, faktor = 1): Buffer {
  const breite = bild.breite * faktor
  const hoehe = bild.hoehe * faktor
  const roh = Buffer.alloc((breite * 4 + 1) * hoehe)
  for (let y = 0; y < hoehe; y++) {
    for (let x = 0; x < breite; x++) {
      const q = (Math.floor(y / faktor) * bild.breite + Math.floor(x / faktor)) * 4
      roh.set(bild.daten.subarray(q, q + 4), y * (breite * 4 + 1) + 1 + x * 4)
    }
  }
  const kopf = Buffer.alloc(13)
  kopf.writeUInt32BE(breite, 0)
  kopf.writeUInt32BE(hoehe, 4)
  kopf.set([8, 6, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), block('IHDR', kopf), block('IDAT', deflateSync(roh, { level: 9 })), block('IEND', Buffer.alloc(0))])
}
