/** Legt gezeichnete Grafiken als Bild ab, um sie anzusehen: node tools/ansehen.ts <was> <datei> [Faktor] */
import { writeFileSync } from 'node:fs'
import { ALBUM, ALBUM_IDS } from '../src/data/album.ts'
import { baum, beet, hindernis, obstbaeume } from '../src/art/pflanzen.ts'
import { fisch, hoftier, hund, insekt, katze, kraehe, wildtier } from '../src/art/tiere.ts'
import { dekobild } from '../src/art/dekobild.ts'
import { KNOPFBILD, knopfsymbol, WARENBILD, warensymbol, type Knopfbild } from '../src/art/symbole.ts'
import { DEKO, DEKO_IDS } from '../src/data/deko.ts'
import type { WareId } from '../src/data/waren.ts'
import { baustelle, gebaeudebild } from '../src/art/gebaeude.ts'
import { Pixelbild } from '../src/art/pixelbild.ts'
import { GEBAEUDE_IDS, type GebaeudeId } from '../src/data/gebaeude.ts'
import { alsPng } from './png.ts'

/** Ordnet Bilder in Zeilen auf Grasgrün an. */
export function bogen(bilder: Pixelbild[], breite: number): Pixelbild {
  let x = 0
  let y = 0
  let zeile = 0
  const orte = bilder.map((b) => {
    if (x + b.breite > breite) { x = 0; y += zeile + 6; zeile = 0 }
    const ort = [x, y] as const
    x += b.breite + 6
    zeile = Math.max(zeile, b.hoehe)
    return ort
  })
  const z = new Pixelbild(breite, y + zeile)
  for (let j = 0; j < z.hoehe; j++) for (let i = 0; i < z.breite; i++) z.setze(i, j, 'gras')
  bilder.forEach((b, i) => z.lege(b, orte[i]![0], orte[i]![1]))
  return z
}

/** Schneidet oben Leeres ab. */
export function schneide(b: Pixelbild, oben: number): Pixelbild { const z = new Pixelbild(b.breite, b.hoehe - oben); z.lege(b, 0, -oben); return z }

const [was = '', datei = 'bild.png', faktor = '1'] = process.argv.slice(2)
const bilder: Pixelbild[] = []
if (was.startsWith('haus:')) for (const typ of was.slice(5).split(',') as GebaeudeId[]) for (let p = 0; p < 4; p++) { const g = gebaeudebild(typ, p, p); if (g.vorn) g.bild.lege(g.vorn, 0, 0); bilder.push(g.bild) }
else if (was.startsWith('alle:')) { const p = Number(was.slice(5)); for (const typ of GEBAEUDE_IDS) { const g = gebaeudebild(typ, p, 1); if (g.vorn) g.bild.lege(g.vorn, 0, 0); bilder.push(g.bild) } } else if (was === 'bau') bilder.push(baustelle(2, 2, true).bild, baustelle(3, 3, false).bild)
else if (was === 'beete') { for (const w of ['weizen', 'hafer', 'mais', 'roggen', 'karotte', 'kartoffel', 'salat', 'tomate', 'kuerbis', 'erdbeere', 'himbeere', 'heidelbeere'] as const) for (let n = 0; n < 4; n++) { const g = gebaeudebild('getreide', n); const p = beet(w, n, 0.2); g.bild.lege(p.bild, g.ax - p.ax, g.ay - p.ay); bilder.push(schneide(g.bild, 160)) } } else if (was === 'baeume') {
  for (const j of ['fruehling', 'sommer', 'herbst', 'winter'] as const) { for (const a of ['laub', 'tanne', 'birke', 'kirsche'] as const) bilder.push(baum(a, j, 3)); for (const [i, h] of (['busch', 'stein', 'stumpf', 'baum', 'geroell', 'geruempel'] as const).entries()) bilder.push(hindernis(h, i, j, 'farm').bild) }
  for (let n = 0; n < 4; n++) bilder.push(obstbaeume((['apfel', 'birne', 'kirsche', 'apfel'] as const)[n]!, n, 'sommer').bild)
} else if (was === 'tiere') {
  for (const t of ['huhn', 'ente', 'kuh', 'schaf', 'ziege', 'schwein', 'pferd', 'esel'] as const) for (let f = 0; f < 4; f++) for (const h of [0, 2, 5]) bilder.push(hoftier(t, f, h))
  for (let f = 0; f < 6; f++) bilder.push(katze(f), hund(f))
  bilder.push(kraehe())
} else if (was === 'symbole') { for (const w of Object.keys(WARENBILD)) bilder.push(warensymbol(w as WareId)); for (const k of Object.keys(KNOPFBILD)) bilder.push(knopfsymbol(k as Knopfbild)) } else if (was === 'deko') { for (const d of DEKO_IDS) bilder.push(dekobild(d, DEKO[d].gruppe === 'weg' ? 10 : DEKO[d].gruppe === 'zaun' ? 6 : 0, 'sommer').bild) } else if (was === 'album') for (const id of ALBUM_IDS) { const g = ALBUM[id].gruppe; if (g !== 'fell') bilder.push(g === 'wild' ? wildtier(id) : g === 'fisch' ? fisch(id) : insekt(id)) }
if (bilder.length > 0) writeFileSync(datei, alsPng(bogen(bilder, Number(faktor) > 1 ? 850 : 1700), Number(faktor)))
