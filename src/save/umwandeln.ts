import { landPruefen } from '../core/aktionen.ts'
import { neuerStand, STAND_VERSION, type Gebaeude, type Spielstand } from '../core/stand.ts'
import { ALBUM } from '../data/album.ts'
import { DEKO } from '../data/deko.ts'
import { ERFOLGE } from '../data/erfolge.ts'
import { GEBAEUDE } from '../data/gebaeude.ts'
import { GEBIET_IDS, HINDERNISSE } from '../data/gebiete.ts'
import { KLEIDUNG } from '../data/kleidung.ts'
import { WAREN } from '../data/waren.ts'

type Roh = Record<string, unknown>
const istRoh = (d: unknown): d is Roh => typeof d === 'object' && d !== null && !Array.isArray(d)

/**
 * Schritte von einer Version zur nächsten: SCHRITTE[1] macht aus Version 1 Version 2 und so weiter.
 * Alte Stände werden immer umgewandelt, nie verworfen. Zu jeder Version liegt ein Beispielstand in tests/staende.
 */
const SCHRITTE: Record<number, (alt: Roh) => Roh> = {}

/** Ergänzt fehlende Angaben aus einem frischen Stand, passende bleiben, wie sie sind. */
function ergaenze(vorlage: unknown, wert: unknown): unknown {
  if (vorlage === null || vorlage === undefined) return wert ?? vorlage
  if (Array.isArray(vorlage)) return Array.isArray(wert) ? wert : vorlage
  if (typeof vorlage === 'object') {
    const w = istRoh(wert) ? wert : {}
    const v = vorlage as Roh
    return Object.fromEntries([...new Set([...Object.keys(v), ...Object.keys(w)])].map((k) => [k, k in v ? ergaenze(v[k], w[k]) : w[k]]))
  }
  if (typeof vorlage === 'number') return typeof wert === 'number' && Number.isFinite(wert) ? wert : vorlage
  return typeof wert === typeof vorlage ? wert : vorlage
}

const nurBekannte = <T extends object>(o: T, tabelle: object): T => Object.fromEntries(Object.entries(o).filter(([k, v]) => k in tabelle && (typeof v !== 'number' || (Number.isFinite(v) && v >= 0)))) as T

/** Macht aus einem beliebig alten Stand einen heutigen. Wirft nur, wenn es gar kein Spielstand ist. */
export function umwandeln(daten: unknown): Spielstand {
  if (!istRoh(daten) || typeof daten.version !== 'number' || !Array.isArray(daten.gebaeude) || !daten.gebaeude.some((g) => istRoh(g) && g.typ === 'farmhaus')) throw new Error('Kein Spielstand')
  let roh: Roh = daten
  if ((roh.version as number) > STAND_VERSION) throw new Error('Neuere Version')
  for (let v = roh.version as number; v < STAND_VERSION; v++) roh = { ...SCHRITTE[v]?.(roh) ?? roh, version: v + 1 }

  const startwert = typeof roh.startwert === 'number' ? roh.startwert : 1
  const zeit = typeof roh.zeit === 'number' ? roh.zeit : 0
  const s = ergaenze({ ...neuerStand(startwert, zeit), waren: {} }, roh) as Spielstand
  const muster: Gebaeude = s.gebaeude.find((g) => g.typ === 'farmhaus')!
  s.gebaeude = s.gebaeude.filter((g) => g.typ in GEBAEUDE).map((g) => {
    const neu = { ...ergaenze({ ...muster, wahl: null, bau: null, arbeiter: null, vorrat: {}, aus: [], stufe: 0 }, g) as Gebaeude }
    neu.vorrat = nurBekannte(neu.vorrat, WAREN)
    if (neu.wahl && !(neu.wahl in WAREN)) neu.wahl = null
    return neu
  })
  s.waren = nurBekannte(s.waren, WAREN)
  s.preise = nurBekannte(s.preise, WAREN)
  s.reserve = nurBekannte(s.reserve, WAREN)
  s.album = nurBekannte(s.album, ALBUM)
  s.dekoLager = nurBekannte(s.dekoLager, DEKO)
  s.deko = s.deko.filter((d) => d.art in DEKO)
  s.kleidung = s.kleidung.filter((k) => k in KLEIDUNG)
  s.erfolge = s.erfolge.filter((e) => ERFOLGE.some((x) => x.id === e))
  for (const g of GEBIET_IDS) s.hindernisse[g] = s.hindernisse[g].filter((h) => h.art in HINDERNISSE)
  for (const teil of ['oberteil', 'hose', 'schuhe'] as const) if (!(s.figur.outfit[teil] in KLEIDUNG)) s.figur.outfit[teil] = neuerStand(1, 0).figur.outfit[teil]
  s.naechsteId = Math.max(s.naechsteId, ...s.gebaeude.map((g) => g.id + 1), ...s.deko.map((d) => d.id + 1))
  landPruefen(s)
  return s
}
