import { baue } from '../src/core/aktionen.ts'
import { freierPlatz, rasterGroesse } from '../src/core/land.ts'
import { neuerStand, type Gebaeude, type Spielstand } from '../src/core/stand.ts'
import type { GebaeudeId } from '../src/data/gebaeude.ts'

/** Ein Stand mit offenem Land, vollen Taschen und beliebiger Farmhaus-Stufe. */
export function reicherStand(farmhaus = 10): Spielstand {
  const s = neuerStand(5, 1_000_000)
  s.gebaeude[0]!.stufe = farmhaus
  for (const g of Object.keys(s.offen) as (keyof typeof s.offen)[]) { s.offen[g] = true; s.hindernisse[g] = []; s.raster[g] = rasterGroesse(g, farmhaus) }
  s.muenzen = 1e9
  s.waren = { holz: 1e6, stein: 1e6, barren: 1e6 }
  return s
}

export function stelle(s: Spielstand, typ: GebaeudeId, stufe = 1, mehr: Partial<Gebaeude> = {}): Gebaeude {
  const ort = freierPlatz(s, typ)
  if (!ort) throw new Error(`Kein Platz für ${typ}`)
  const vorher = s.gebaeude.map((g) => g.bau)
  s.gebaeude.forEach((g) => { g.bau = null })
  const e = baue(s, typ, ort.x, ort.y)
  s.gebaeude.forEach((g, i) => { if (i < vorher.length) g.bau = vorher[i]! })
  if (!e.ok) throw new Error(`${typ}: ${e.grund}`)
  return Object.assign(e.gebaeude, { stufe, bau: null }, mehr)
}
