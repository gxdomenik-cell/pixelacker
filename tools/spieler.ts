/** Ein Computerspieler, der mit den echten Regeln spielt. Wird von der Simulation und von den Tests benutzt. */
import { kehreZurueck, vergehe } from '../src/core/ablauf.ts'
import {
  baue, baueAus, bauhelfer, bildeHelferAus, ernte, farmhausFortschritt, fehlt, fuettere, giesse, helferAusbau, kannAusbauen, kannBauen, raeume, repariere, verkaufe, waehleWare,
} from '../src/core/aktionen.ts'
import { bereiteErfolge, behebeStoerung, holeErfolg, holeGeschenk, holeTagesziel, istVollendet, minispielLohn, pruefeTagesziele, tippeFund } from '../src/core/belohnung.ts'
import { kosten } from '../src/core/formeln.ts'
import { farmhausStufe, freierPlatz } from '../src/core/land.ts'
import { eigenbedarf, frisst, hatMarkt, istReif, lage, lagerplatz } from '../src/core/produktion.ts'
import { neuerStand, type Spielstand } from '../src/core/stand.ts'
import { naechsteSchritte, offeneBauten } from '../src/core/ziele.ts'
import { bauplan } from '../src/data/gebaeude.ts'
import { GEBIET_IDS, GEBIETE, HINDERNISSE } from '../src/data/gebiete.ts'
import { WAREN, type WareId } from '../src/data/waren.ts'
import { WIRTSCHAFT as W } from '../src/data/wirtschaft.ts'

export interface Spielweise { name: string; sitzungenJeTag: number; minuten: number; hoechstStunden: number; mitBonus: boolean }

export interface Ergebnis {
  fertig: boolean
  offeneStunden: number
  tage: number
  /** Offene Stunden bis zu jeder Farmhaus-Stufe */
  farmhaus: Record<number, number>
  /** Längste Pause ohne etwas zu tun in den ersten 30 Minuten, in Sekunden */
  laengstePause: number
  /** Ausbauten, die nicht ins Lager gepasst hätten */
  lagerZuKlein: string[]
  /** Längste offene Zeit in Minuten, in der kein neuer Bau begonnen werden konnte, obwohl ein Helfer frei war */
  stillstand: number
  /** Farmhaus-Stufe und Grund des längsten Stillstands */
  woran: string
  s: Spielstand
}

const TAG = 86400
const SORTEN: Partial<Record<string, WareId[]>> = {
  getreide: ['weizen', 'hafer', 'weizen', 'roggen', 'mais', 'hafer'], gemuese: ['kartoffel', 'karotte', 'salat', 'tomate', 'kuerbis'], beeren: ['erdbeere', 'himbeere', 'heidelbeere', 'erdbeere'],
  obst: ['apfel', 'kirsche', 'birne'], gefluegel: ['ei', 'entenei', 'ei'], pilz: ['pilze', 'waldbeeren'], steg: ['forelle', 'karpfen', 'hecht'], bootshaus: ['forelle'],
}

/** Eine Runde: alles, was ein aufmerksamer Mensch in diesem Moment tun würde. Ergebnis: ob es etwas zu tun gab. */
export function runde(s: Spielstand, w: Spielweise, uhr: { minispiel: number }, zuKlein: string[]): { getan: boolean; gebaut: boolean } {
  let getan = false
  let gebaut = false
  if (behebeStoerung(s, { ort: 'farm', tageszeit: 'tag', jahreszeit: 'sommer' })) getan = true
  if (tippeFund(s)) getan = true
  for (const g of s.gebaeude) {
    if (g.stufe < 1) continue
    if (istReif(g) && ernte(s, g).ok) getan = true
    if (frisst(g.typ) && g.futter < W.futterVorrat * 0.3 && fuettere(s, g).ok) getan = true
    if (bauplan(g.typ).art === 'feld' && g.gegossen <= 0 && giesse(s, g).ok) getan = true
  }
  if (w.mitBonus) {
    for (const e of bereiteErfolge(s)) { holeErfolg(s, e.id); getan = true }
    s.tagesziele.ziele.forEach((_, i) => { if (holeTagesziel(s, i)) getan = true })
    if (s.offen.wald && s.spielzeit - uhr.minispiel > 600) { uhr.minispiel = s.spielzeit; minispielLohn(s, s.offen.see ? 'angeln' : 'holz', 0.8); getan = true }
  }

  const platz = lagerplatz(s)
  for (let i = 0; i < 6; i++) {
    const { frei } = bauhelfer(s)
    if (frei === 0) break
    const haus = s.gebaeude.find((g) => g.typ === 'farmhaus')!
    const f = farmhausStufe(s)
    if (baueAus(s, haus).ok) { gebaut = true; continue }
    const gebiet = GEBIET_IDS.find((g) => repariere(s, g).ok)
    if (gebiet) { gebaut = true; continue }
    // Erst sparen: Farmhaus und Reparaturen gehen vor
    const spare = { muenzen: 0, holz: 0, stein: 0, barren: 0 }
    if (!haus.bau && f < W.hoechststufe && farmhausFortschritt(s).erfuellt) Object.assign(spare, kosten('farmhaus', f + 1))
    for (const g of GEBIET_IDS) { const r = GEBIETE[g].reparatur; if (r && !s.offen[g] && !s.reparatur[g] && f >= GEBIETE[g].abFarmhaus) { spare.muenzen += r.muenzen; spare.holz += r.holz } }
    for (const [name, k] of [['farmhaus', spare]] as const) if (k.holz + k.stein + k.barren > platz.holzlager) zuKlein.push(`${name} ${f + 1}`)
    const bauten = offeneBauten(s)
    // Holz ist oft knapp: Holzfäller zuerst
    const knapp = (s.waren.holz ?? 0) < (bauten[0]?.kosten.holz ?? 0) * 3
    const liste = knapp ? [...bauten.filter((b) => b.typ === 'holzfaeller' || b.typ === 'holzplatz'), ...bauten] : bauten
    let begonnen = false
    for (const b of liste) {
      const k = b.kosten
      if (k.holz + k.stein + k.barren > platz.holzlager) zuKlein.push(`${b.typ} ${b.stufe}`)
      if (fehlt(s, { muenzen: k.muenzen + spare.muenzen, holz: k.holz + spare.holz, stein: k.stein + spare.stein, barren: k.barren + spare.barren })) continue
      if (b.g) { if (!kannAusbauen(s, b.g).ok || !baueAus(s, b.g).ok) continue } else {
        const ort = kannBauen(s, b.typ).ok ? freierPlatz(s, b.typ) : null
        if (!ort) {
          // Kein Platz: Gestrüpp in der Nähe wegräumen
          const h = s.hindernisse[bauplan(b.typ).gebiet].filter((e) => e.rest === null).slice(0, 3)
          for (const e of h) if (raeume(s, e).ok) getan = true
          continue
        }
        const neu = baue(s, b.typ, ort.x, ort.y)
        if (!neu.ok) continue
        const sorten = SORTEN[b.typ]
        if (sorten) waehleWare(neu.gebaeude, sorten[(s.gebaeude.filter((g) => g.typ === b.typ).length - 1) % sorten.length]!)
      }
      begonnen = true
      break
    }
    if (!begonnen) break
    gebaut = true
  }
  getan ||= gebaut

  // Fehlt Holz, räumt man auf: Bäume und Stümpfe bringen schnell welches
  const fehltHolz = naechsteSchritte(s).some((e) => e.art === 'sparen' && e.fehlt === 'holz')
  if (fehltHolz && s.muenzen > 15) {
    const inArbeit = s.hindernisse.farm.filter((e) => e.rest !== null).length
    const liste = s.hindernisse.farm.filter((e) => e.rest === null && HINDERNISSE[e.art].holz > 0).sort((a, b) => HINDERNISSE[b.art].holz - HINDERNISSE[a.art].holz)
    for (const h of liste.slice(0, Math.max(0, W.raeumenZugleich - inArbeit))) if (raeume(s, h).ok) getan = true
  }

  const l = lage(s)
  const bedarf = eigenbedarf(s)
  for (const [ware, n] of Object.entries(s.waren) as [WareId, number][]) {
    if (ware === 'holz' || ware === 'stein' || ware === 'barren' || ware === 'eisenerz') continue
    const ueber = n - Math.min(bedarf[ware] ?? 0, l.platz[WAREN[ware].lager] * 0.2)
    const voll = l.voll[WAREN[ware].lager] > l.platz[WAREN[ware].lager] * 0.85
    if (ueber >= 6 && (voll || !hatMarkt(s)) && verkaufe(s, ware, ueber).ok) getan = true
  }
  for (const wer of ['ernte', 'tier'] as const) {
    const kann = helferAusbau(s, wer)
    if (kann.ok && kann.muenzen < s.muenzen * 0.5) { bildeHelferAus(s, wer); getan = true }
  }
  return { getan, gebaut }
}

export function spiele(w: Spielweise, startwert = 7, melde?: (stufe: number, stunden: number, s: Spielstand) => void): Ergebnis {
  const s = neuerStand(startwert, 0)
  const farmhaus: Record<number, number> = { 1: 0 }
  const uhr = { minispiel: 0 }
  const zuKlein: string[] = []
  let pause = 0
  let laengste = 0
  let ohneBau = 0
  let stillstand = 0
  let woran = ''
  let tag = 0
  for (; s.spielzeit < w.hoechstStunden * 3600 && !istVollendet(s); tag++) {
    for (let i = 0; i < w.sitzungenJeTag && !istVollendet(s); i++) {
      // Sitzungen gleichmäßig über einen Tag von 16 Stunden verteilt
      const beginn = (tag * TAG + ((i + 0.5) / w.sitzungenJeTag) * 16 * 3600) * 1000
      kehreZurueck(s, Math.max(s.zeit, beginn))
      const name = `Tag ${tag}`
      pruefeTagesziele(s, name)
      if (w.mitBonus) holeGeschenk(s, name)
      const ende = s.spielzeit + w.minuten * 60
      while (s.spielzeit < ende - 0.01) {
        const { getan, gebaut } = runde(s, w, uhr, zuKlein)
        const schritt = s.spielzeit < 1800 ? 5 : s.spielzeit < 36000 ? 20 : 30
        if (s.spielzeit < 1800) { pause = getan ? 0 : pause + schritt; laengste = Math.max(laengste, pause) }
        ohneBau = gebaut || bauhelfer(s).frei === 0 || offeneBauten(s).length === 0 ? 0 : ohneBau + schritt
        if (ohneBau / 60 > stillstand) {
          stillstand = ohneBau / 60
          const n = naechsteSchritte(s).find((e) => e.art === 'sparen')
          woran = `Farmhaus ${farmhausStufe(s)}${n?.art === 'sparen' ? `, ${n.typ} ${n.stufe} braucht ${n.menge} ${n.fehlt}` : ''}`
        }
        vergehe(s, schritt, { offen: true })
        s.zeit += schritt * 1000
        const f = farmhausStufe(s)
        if (farmhaus[f] === undefined) { farmhaus[f] = s.spielzeit / 3600; melde?.(f, s.spielzeit / 3600, s) }
      }
    }
  }
  return { fertig: istVollendet(s), offeneStunden: s.spielzeit / 3600, tage: tag, farmhaus, laengstePause: laengste, lagerZuKlein: [...new Set(zuKlein)], stillstand, woran, s }
}

export const SPIELWEISEN: readonly Spielweise[] = [
  { name: '6 × 20 min am Tag', sitzungenJeTag: 6, minuten: 20, hoechstStunden: 400, mitBonus: true },
  { name: '1 × 2 h am Tag', sitzungenJeTag: 1, minuten: 120, hoechstStunden: 700, mitBonus: true },
  { name: '1 × 4 h am Tag', sitzungenJeTag: 1, minuten: 240, hoechstStunden: 900, mitBonus: true },
]
