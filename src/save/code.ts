import type { Spielstand } from '../core/stand.ts'
import { farmhausStufe } from '../core/land.ts'
import { umwandeln } from './umwandeln.ts'

const KENNUNG = 'PIXELACKER1'

/** CRC32, erkennt vertippte oder abgeschnittene Codes. */
export function pruefsumme(daten: Uint8Array): string {
  let c = 0xffffffff
  for (const b of daten) {
    c ^= b
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0)
  }
  return ((c ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0')
}

const zuText = (d: Uint8Array) => {
  let t = ''
  for (let i = 0; i < d.length; i += 8192) t += String.fromCharCode(...d.subarray(i, i + 8192))
  return btoa(t).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}
const zuDaten = (t: string) => Uint8Array.from(atob(t.replaceAll('-', '+').replaceAll('_', '/')), (z) => z.charCodeAt(0))

async function durch(daten: Uint8Array<ArrayBuffer>, strom: CompressionStream | DecompressionStream) {
  return new Uint8Array(await new Response(new Blob([daten]).stream().pipeThrough(strom)).arrayBuffer())
}

/** Ein langer Text, der den ganzen Spielstand enthält. */
export async function sicherungscode(s: Spielstand): Promise<string> {
  const roh = new TextEncoder().encode(JSON.stringify(s))
  // Ältere Browser können nicht packen, dann wird der Code einfach länger
  const gepackt = typeof CompressionStream === 'undefined' ? null : await durch(roh, new CompressionStream('deflate-raw'))
  const daten = gepackt ?? roh
  return [KENNUNG, gepackt ? 'P' : 'T', pruefsumme(daten), zuText(daten)].join('.')
}

export type Lesefehler = 'keinCode' | 'beschaedigt' | 'zuNeu'
export interface Vorschau { farm: string; dorf: string; stufe: number; spielzeit: number; zeit: number }

export async function liesCode(text: string): Promise<{ ok: true; stand: Spielstand; vorschau: Vorschau } | { ok: false; grund: Lesefehler }> {
  const teile = text.replace(/\s+/g, '').split('.')
  if (teile.length !== 4 || teile[0] !== KENNUNG) return { ok: false, grund: 'keinCode' }
  try {
    const daten = zuDaten(teile[3]!)
    if (pruefsumme(daten) !== teile[2]) return { ok: false, grund: 'beschaedigt' }
    const roh = teile[1] === 'P' ? await durch(daten, new DecompressionStream('deflate-raw')) : daten
    const stand = umwandeln(JSON.parse(new TextDecoder().decode(roh)))
    return { ok: true, stand, vorschau: vorschau(stand) }
  } catch (e) {
    return { ok: false, grund: e instanceof Error && e.message === 'Neuere Version' ? 'zuNeu' : 'beschaedigt' }
  }
}

export const vorschau = (s: Spielstand): Vorschau => ({ farm: s.namen.farm, dorf: s.namen.dorf, stufe: farmhausStufe(s), spielzeit: s.spielzeit, zeit: s.zeit })
