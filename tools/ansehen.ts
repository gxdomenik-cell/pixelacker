/** Legt gezeichnete Grafiken als Bild ab, um sie anzusehen: node tools/ansehen.ts <was> <datei> [Faktor] */
import { writeFileSync } from 'node:fs'
import { ALBUM, ALBUM_IDS } from '../src/data/album.ts'
import { baum, beet, hindernis, obstbaeume } from '../src/art/pflanzen.ts'
import { fisch, hoftier, hund, insekt, katze, kraehe, wildtier } from '../src/art/tiere.ts'
import { dekobild } from '../src/art/dekobild.ts'
import { KNOPFBILD, knopfsymbol, WARENBILD, warensymbol, type Knopfbild } from '../src/art/symbole.ts'
import { DEKO, DEKO_IDS } from '../src/data/deko.ts'
import type { WareId } from '../src/data/waren.ts'
import { bodenfarben, felsstufe, felswand, getauscht, wassersatz, wiesenfarben } from '../src/art/gelaende.ts'
import { bodenkacheln, kachelFuer } from '../src/art/bodensatz.ts'
import { wildwiese } from '../src/art/boden.ts'
import { gelaende } from '../src/core/land.ts'
import type { GebietId } from '../src/data/gebiete.ts'
import type { Jahreszeit } from '../src/data/album.ts'
import { ORTE_HOCH, ORTE_QUER, uebersichtsbild } from '../src/art/uebersicht.ts'
import { buehnenbild } from '../src/art/buehne.ts'
import { brett, holzrahmen, papier } from '../src/art/rahmen.ts'
import { figurbild } from '../src/art/figur/figurbild.ts'
import { ANFANGSFIGUR, GESICHT, KOERPERTYPEN, REGLER } from '../src/data/figur.ts'
import { KLEIDUNG, KLEIDUNG_IDS } from '../src/data/kleidung.ts'
import { BART_IDS, FRISUR_IDS } from '../src/data/frisuren.ts'
import type { Aussehen, Koerpertyp } from '../src/core/figur.ts'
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
export function schneide(b: Pixelbild, oben: number, hoehe = b.hoehe - oben): Pixelbild { const z = new Pixelbild(b.breite, hoehe); z.lege(b, 0, -oben); return z }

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
const mann: Aussehen = { ...ANFANGSFIGUR, grundlage: 'mann', typ: 'sportlich', frisur: 'mk1', haarfarbe: 4 }
if (was.startsWith('uebersicht:')) {
  const [, b, h, j] = was.split(':')
  bilder.push(uebersichtsbild(Number(b), Number(h), Number(h) > Number(b) ? ORTE_HOCH : ORTE_QUER, (j ?? 'sommer') as Jahreszeit, 2))
} else if (was === 'buehne') bilder.push(buehnenbild(), holzrahmen(), brett(), papier())
else if (was.startsWith('land:')) {
  const [, g, j] = was.split(':') as [string, GebietId, Jahreszeit]
  const n = 14
  const b = new Pixelbild(n * 96, n * 48 + 200)
  const boden = getauscht(bodenkacheln(2024), bodenfarben(g, j))
  b.lege(getauscht(wildwiese(5, 1024, 512), wiesenfarben(g, j)), 0, 200); 
  const { bilder: w, nummer } = wassersatz(g, 32, j)
  const [ox, oy] = g === 'see' ? [6, 3] : [0, 0]
  const kachel = (satz: Pixelbild, i: number) => { const k = new Pixelbild(96, 48); for (let y = 0; y < 48; y++) for (let x = 0; x < 96; x++) { const q = ((2 + Math.floor(i / 8) * 52 + y) * satz.breite + 2 + (i % 8) * 100 + x) * 4; k.daten.set(satz.daten.subarray(q, q + 4), (y * 96 + x) * 4) } return k }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const nr = nummer.get((y + oy) * 1000 + x + ox); b.lege(nr === undefined ? kachel(boden, kachelFuer(x + 3, y + 3, 99, 5)) : kachel(w[0]!, nr), (x - y) * 48 + n * 48 - 48, (x + y) * 24 + 200) }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (gelaende(g, x, y) === 'fels') { const f = felswand(felsstufe(x, y), (x * 7 + y * 3) % 5, j); b.lege(f.bild, (x - y) * 48 + n * 48 - f.ax, (x + y) * 24 + 200 - f.ay) }
  bilder.push(b)
} else if (was === 'figur') {
  for (let r = 0; r < 8; r++) bilder.push(figurbild(ANFANGSFIGUR, r, 'steht', 0))
  for (let b = 0; b < 8; b++) bilder.push(figurbild(mann, 1, 'geht', b))
  for (let b = 0; b < 4; b++) bilder.push(figurbild(mann, 0, 'winkt', b))
  for (let b = 0; b < 8; b += 2) bilder.push(figurbild(ANFANGSFIGUR, 1, 'arbeitet', b))
} else if (was === 'klein') {
  for (const a of [ANFANGSFIGUR, mann]) { for (let r = 0; r < 8; r++) bilder.push(figurbild(a, r, 'steht', 0, true)); for (let b = 0; b < 8; b++) bilder.push(figurbild(a, 1, 'geht', b, true)) }
} else if (was === 'baerte') { for (const id of BART_IDS) for (const r of [0, 1]) bilder.push(figurbild({ ...mann, bart: id, frisur: 'mk1' }, r, 'steht', 0, false, 'gesicht')) } else if (was === 'gesichter') {
  for (const [k, liste] of Object.entries(GESICHT)) for (let i = 0; i < liste.length; i++) bilder.push(figurbild({ ...ANFANGSFIGUR, frisur: 'fk13', gesicht: { ...ANFANGSFIGUR.gesicht, sommersprossen: 0, [k]: i } }, 0, 'steht', 0, false, 'gesicht'))
} else if (was === 'koerper') {
  for (const g of ['frau', 'mann'] as const) for (const t of Object.keys(KOERPERTYPEN) as Koerpertyp[]) for (const r of [0, 1]) bilder.push(figurbild({ ...(g === 'mann' ? mann : ANFANGSFIGUR), typ: t, outfit: { ...ANFANGSFIGUR.outfit, oberteil: 'o_shirt', hose: 'h_eng' } }, r, 'steht', 0))
  for (const g of ['frau', 'mann'] as const) for (const k of Object.keys(REGLER)) for (const v of [-3, 3]) bilder.push(figurbild({ ...(g === 'mann' ? mann : ANFANGSFIGUR), koerper: { ...ANFANGSFIGUR.koerper, [k]: v }, outfit: { ...ANFANGSFIGUR.outfit, oberteil: 'o_traeger', hose: 'h_eng' } }, 0, 'steht', 0))
} else if (was === 'kleider') {
  let n = 0
  for (const id of KLEIDUNG_IDS) { const teil = KLEIDUNG[id]!.teil; n++; for (const r of [0, 1]) bilder.push(figurbild({ ...(n % 2 ? mann : ANFANGSFIGUR), outfit: { ...ANFANGSFIGUR.outfit, oberteil: teil === 'oberteil' ? id : 'o_shirt', oberteilFarbe: teil === 'oberteil' ? (n * 7) % 48 : 0, hose: teil === 'hose' ? id : 'h_eng', hoseFarbe: teil === 'hose' ? (n * 11) % 48 : 38, schuhe: teil === 'schuhe' ? id : 's_schuhe', schuhFarbe: teil === 'schuhe' ? (n * 5) % 48 : 4 } }, r, r ? 'geht' : 'steht', r)) }
} else if (was.startsWith('haar:')) {
  const [von = 0, bis = 50] = was.slice(5).split('-').map(Number)
  for (const id of FRISUR_IDS.slice(von, bis)) for (const r of [0, 3]) bilder.push(schneide(figurbild({ ...(id[0] === 'm' ? mann : ANFANGSFIGUR), frisur: id }, r, 'steht', 0), 0, 150))
}
if (bilder.length > 0) writeFileSync(datei, alsPng(bogen(bilder, Number(faktor) > 1 ? 850 : 1700), Number(faktor)))
