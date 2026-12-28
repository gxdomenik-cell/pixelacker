import { bauplan, GEBAEUDE_IDS, type GebaeudeId } from '../data/gebaeude.ts'
import { GEBIET_IDS, GEBIETE, type GebietId } from '../data/gebiete.ts'
import { WIRTSCHAFT as W } from '../data/wirtschaft.ts'
import { bauhelfer, erlaubt, farmhausFortschritt, fehlt, helferAusbau, kannAusbauen, kannBauen, vorhanden } from './aktionen.ts'
import { kosten } from './formeln.ts'
import { farmhausStufe } from './land.ts'
import { frisst, hatMarkt, istReif, lage, LAGERARTEN } from './produktion.ts'
import type { Gebaeude, Kosten, Spielstand } from './stand.ts'

export type Schritt =
  | { art: 'ausbauen'; g: Gebaeude }
  | { art: 'bauen'; typ: GebaeudeId }
  | { art: 'reparieren'; gebiet: GebietId }
  | { art: 'ernten'; g: Gebaeude }
  | { art: 'fuettern'; g: Gebaeude }
  | { art: 'verkaufen' }
  | { art: 'helfer'; wer: 'ernte' | 'tier' }
  | { art: 'raeumen' }
  | { art: 'sparen'; typ: GebaeudeId; stufe: number; fehlt: 'muenzen' | 'holz' | 'stein' | 'barren'; menge: number }
  | { art: 'warten' }
  | { art: 'fertig' }

/** Alle Bauten, die auf dieser Farmhaus-Stufe noch möglich sind, die günstigsten zuerst. */
export function offeneBauten(s: Spielstand): { typ: GebaeudeId; g?: Gebaeude; stufe: number; kosten: Kosten }[] {
  const f = farmhausStufe(s)
  const liste: { typ: GebaeudeId; g?: Gebaeude; stufe: number; kosten: Kosten }[] = []
  for (const typ of GEBAEUDE_IDS) if (s.offen[bauplan(typ).gebiet] && vorhanden(s, typ) < erlaubt(typ, f)) liste.push({ typ, stufe: 1, kosten: kosten(typ, 1) })
  for (const g of s.gebaeude) if (!g.bau && g.typ !== 'farmhaus' && g.stufe < f) liste.push({ typ: g.typ, g, stufe: g.stufe + 1, kosten: kosten(g.typ, g.stufe + 1) })
  return liste.sort((a, b) => a.kosten.muenzen + a.kosten.holz * 2 - (b.kosten.muenzen + b.kosten.holz * 2))
}

/** Was als Nächstes sinnvoll ist, das Wichtigste zuerst. */
export function naechsteSchritte(s: Spielstand): Schritt[] {
  const schritte: Schritt[] = []
  const f = farmhausStufe(s)
  const { frei } = bauhelfer(s)
  const haus = s.gebaeude.find((g) => g.typ === 'farmhaus')!
  const hungrig = s.gebaeude.find((g) => g.stufe > 0 && frisst(g.typ) && g.futter <= 0)
  if (hungrig) schritte.push({ art: 'fuettern', g: hungrig })
  if (frei > 0) {
    if (kannAusbauen(s, haus).ok) schritte.push({ art: 'ausbauen', g: haus })
    for (const gebiet of GEBIET_IDS) {
      const r = GEBIETE[gebiet].reparatur
      if (r && !s.offen[gebiet] && !s.reparatur[gebiet] && f >= GEBIETE[gebiet].abFarmhaus && !fehlt(s, { muenzen: r.muenzen, holz: r.holz, stein: 0, barren: 0 })) schritte.push({ art: 'reparieren', gebiet })
    }
    const geht = offeneBauten(s).find((b) => (b.g ? kannAusbauen(s, b.g) : kannBauen(s, b.typ)).ok)
    if (geht) schritte.push(geht.g ? { art: 'ausbauen', g: geht.g } : { art: 'bauen', typ: geht.typ })
  }
  const reif = s.gebaeude.filter((g) => istReif(g))
  if (reif.length > 0 && s.helfer.ernte.stufe === 0) schritte.push({ art: 'ernten', g: reif[0]! })
  const l = lage(s)
  const voll = LAGERARTEN.some((a) => l.voll[a] > l.platz[a] * 0.9)
  const verkaeuflich = Object.entries(s.waren).some(([w, n]) => w !== 'holz' && w !== 'stein' && w !== 'barren' && n! >= 8)
  if (voll || (!hatMarkt(s) && verkaeuflich)) schritte.push({ art: 'verkaufen' })
  for (const wer of ['ernte', 'tier'] as const) if (s.helfer[wer].stufe < 3 && helferAusbau(s, wer).ok) schritte.push({ art: 'helfer', wer })
  if (schritte.length === 0 && s.hindernisse.farm.some((h) => h.rest === null) && f < 8) schritte.push({ art: 'raeumen' })
  if (f >= W.hoechststufe && offeneBauten(s).length === 0 && !s.gebaeude.some((g) => g.bau)) schritte.push({ art: 'fertig' })
  else if (frei > 0) {
    const ziel = farmhausFortschritt(s).erfuellt && f < W.hoechststufe && !haus.bau ? { typ: 'farmhaus' as const, stufe: f + 1, kosten: kosten('farmhaus', f + 1) } : offeneBauten(s)[0]
    const was = ziel && fehlt(s, ziel.kosten)
    if (ziel && was && was in ziel.kosten) {
      const w = was as keyof Kosten
      schritte.push({ art: 'sparen', typ: ziel.typ, stufe: ziel.stufe, fehlt: w, menge: Math.ceil(ziel.kosten[w] - (w === 'muenzen' ? s.muenzen : s.waren[w] ?? 0)) })
    }
  }
  if (schritte.length === 0) schritte.push({ art: 'warten' })
  return schritte
}
