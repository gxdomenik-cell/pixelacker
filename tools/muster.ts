/**
 * Baut einen Vorzeige-Stand für Bildschirmfotos und Messungen: node tools/muster.ts <datei> <farmhaus>
 * Alles steht auf dem Platz, den die Regeln erlauben, dazu Wege und Deko.
 */
import { writeFileSync } from 'node:fs'
import { erlaubt } from '../src/core/aktionen.ts'
import { flaecheFrei, freierPlatz, rasterGroesse } from '../src/core/land.ts'
import { wohnplaetze } from '../src/core/produktion.ts'
import { neuerStand, neuesGebaeude, type Spielstand } from '../src/core/stand.ts'
import { DEKO, DEKO_IDS } from '../src/data/deko.ts'
import { bauplan, GEBAEUDE_IDS } from '../src/data/gebaeude.ts'
import { GEBIET_IDS, GEBIETE } from '../src/data/gebiete.ts'
import { WAREN_IDS } from '../src/data/waren.ts'

export function musterstand(farmhaus: number, jetzt = Date.now()): Spielstand {
  const s = neuerStand(4242, jetzt)
  s.gebaeude[0]!.stufe = farmhaus
  s.muenzen = 25_000 * farmhaus
  s.tutorial = 99
  s.gesehen = [...GEBIET_IDS]
  s.namen = { figur: 'Ada', farm: 'Musterhof', dorf: 'Musterdorf' }
  s.tagesziele = { ...s.tagesziele }
  for (const g of GEBIET_IDS) {
    if (GEBIETE[g].abFarmhaus > farmhaus) continue
    s.offen[g] = true
    s.raster[g] = rasterGroesse(g, farmhaus)
    if (g !== 'farm') s.hindernisse[g] = []
    else s.hindernisse.farm = s.hindernisse.farm.filter((h) => h.x > 20 || h.y > 20)
  }
  let nr = 0
  for (const typ of GEBAEUDE_IDS) for (let i = 0; i < erlaubt(typ, farmhaus) && !(typ === 'farmhaus' && i === 0); i++) {
    if (typ === 'farmhaus') continue
    const ort = freierPlatz(s, typ)
    if (!ort) continue
    const g = neuesGebaeude(s.naechsteId++, typ, bauplan(typ).gebiet, ort.x, ort.y)
    g.stufe = Math.max(1, farmhaus - (nr % 4))
    const waren = bauplan(typ).waren
    if (waren) g.wahl = waren[nr % waren.length]!
    g.futter = nr % 5 === 0 ? 0 : 3000
    nr++
    s.gebaeude.push(g)
  }
  for (const w of WAREN_IDS) s.waren[w] = 40 * farmhaus
  s.bewohner = wohnplaetze(s)
  s.helfer = { ernte: { ...s.helfer.ernte, stufe: Math.floor(farmhaus / 3) }, tier: { ...s.helfer.tier, stufe: Math.floor(farmhaus / 4) } }
  // Wege und Deko im Dorf
  if (s.offen.dorf) {
    const n = rasterGroesse('dorf', farmhaus)
    const m = Math.floor(n / 2)
    for (let i = 2; i < n - 2; i++) for (const [x, y] of [[i, m], [m, i]] as const) if (flaecheFrei(s, 'dorf', x, y, 1, 1)) s.deko.push({ id: s.naechsteId++, art: 'weg_stein', gebiet: 'dorf', x, y })
    let k = 0
    for (let y = 1; y < n - 2; y += 3) for (let x = 1; x < n - 2; x += 4) {
      const art = DEKO_IDS[(k * 7 + 3) % DEKO_IDS.length]!
      k++
      if (DEKO[art].gruppe === 'weg' || !flaecheFrei(s, 'dorf', x, y, ...DEKO[art].groesse)) continue
      s.deko.push({ id: s.naechsteId++, art, gebiet: 'dorf', x, y })
    }
  }
  return s
}

if (process.argv[1]?.endsWith('muster.ts')) {
  const s = musterstand(Number(process.argv[3] ?? 10))
  writeFileSync(process.argv[2]!, JSON.stringify(s))
  console.log(`${s.gebaeude.length} Gebäude, ${s.bewohner} Bewohner, ${s.deko.length} Deko`)
}
