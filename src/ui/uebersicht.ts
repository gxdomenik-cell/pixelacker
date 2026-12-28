import { ORTE_HOCH, ORTE_QUER, uebersichtsbild } from '../art/uebersicht.ts'
import { bauhelfer, fehlt, repariere } from '../core/aktionen.ts'
import { fuellung } from '../core/ablauf.ts'
import { bauphase } from '../core/formeln.ts'
import { farmhausStufe } from '../core/land.ts'
import { gebaeudespeicher, istReif, LAGERARTEN, vorratswert } from '../core/produktion.ts'
import { GEBIET_IDS, GEBIETE, type GebietId } from '../data/gebiete.ts'
import { TEXTE as T } from '../data/texte.ts'
import { himmelsfarbe } from '../scenes/himmel.ts'
import { symbol, vergroessert } from './bild.ts'
import type { Knopfbild } from '../art/symbole.ts'
import { bereich, el, knopf, mitSammler, type Kind } from './dom.ts'
import { dauer } from './format.ts'
import { fenster } from './tafel.ts'
import { kostenzeile, type Ui } from './ui.ts'

const U = T.uebersicht

/** Welche Symbole über einem Gebiet stehen. */
export function zeichenFuer(ui: Ui, g: GebietId, frisch: ReadonlySet<GebietId>): { bild: Knopfbild; text: string }[] {
  const { s } = ui
  const hier = s.gebaeude.filter((x) => x.gebiet === g && x.stufe > 0)
  const liste: { bild: Knopfbild; text: string }[] = []
  if (g === 'farm' && s.stoerung) liste.push({ bild: s.stoerung.art === 'kraehen' ? 'kraehe' : 'futter', text: U.stoerung })
  if (g === 'dorf' && s.haendler) liste.push({ bild: 'haendler', text: U.haendler })
  const voll = g === 'farm' ? LAGERARTEN.some((a) => fuellung(ui.lage(), a) > 0.985) : hier.some((x) => { const platz = gebaeudespeicher(x); return platz > 0 && vorratswert(x) > platz * 0.97 })
  if (voll) liste.push({ bild: 'lager', text: U.voll })
  if (frisch.has(g)) liste.push({ bild: 'haken', text: U.fertig })
  if (!voll && hier.some(istReif)) liste.push({ bild: 'korb', text: U.bereit })
  if (s.gebaeude.some((x) => x.gebiet === g && x.bau)) liste.push({ bild: 'bauen', text: U.baut })
  return liste
}

/** Große gemalte Karte zum Reisen und Freischalten. */
export function oeffneUebersicht(ui: Ui, frisch: ReadonlySet<GebietId>) {
  const auffrischer: (() => void)[] = []
  let wahl: GebietId | null = null
  const zu = () => { clearInterval(uhr); beob.disconnect(); f.zu() }
  const status = (g: GebietId): string => {
    const r = ui.s.reparatur[g]
    if (r) return U.repariert(dauer(r.rest))
    if (!ui.s.offen[g]) return farmhausStufe(ui.s) >= GEBIETE[g].abFarmhaus ? U.reparieren : U.ab(GEBIETE[g].abFarmhaus)
    return g === ui.spiel.ort ? U.hier : ''
  }
  const tippe = (g: GebietId) => {
    if (ui.s.offen[g]) { zu(); void ui.reise(g) } else { wahl = g; frische() }
  }
  const frische = () => { for (const a of [...auffrischer]) a() }

  const malgrund = el('div', { klasse: 'uebersicht-bild' })
  const orte = el('div', { klasse: 'uebersicht-orte' })
  const inhalt = mitSammler(auffrischer, () => {
    for (const g of GEBIET_IDS) {
      const zeichen = () => (ui.s.offen[g] ? zeichenFuer(ui, g, frisch) : [])
      orte.append(el('button', {
        klasse: 'ort', wenn: { zu: () => !ui.s.offen[g], hier: () => ui.spiel.ort === g },
        merkmale: { type: 'button', 'data-ort': g, 'aria-label': () => [GEBIETE[g].name, status(g), ...zeichen().map((z) => z.text)].filter(Boolean).join(', ') },
        bei: { click: () => tippe(g) },
      },
      bereich(() => zeichen().map((z) => z.bild).join(), () => zeichen().map((z) => el('span', { klasse: 'ortszeichen', merkmale: { title: z.text } }, symbol(z.bild))), 'ortszeichenreihe'),
      el('span', { klasse: 'ortsschild' }, bereich(() => (ui.s.offen[g] ? 1 : 0), () => (ui.s.offen[g] ? null : symbol('schloss', 0.75))), el('span', {}, GEBIETE[g].name, el('small', {}, () => status(g))))))
    }
    return [malgrund, orte,
      el('header', { klasse: 'uebersicht-kopf' }, el('h2', {}, U.titel), knopf(symbol('kreuz'), zu, { klasse: 'rund zu', name: T.schliessen })),
      bereich(() => (wahl ? `${wahl}${ui.s.reparatur[wahl] ? 1 : 0}${ui.s.offen[wahl] ? 1 : 0}` : ''), () => (wahl ? gebietskasten(ui, wahl, () => { wahl = null; frische() }) : null), 'uebersicht-unten')]
  })
  const f = fenster('vollbild uebersicht', U.titel, inhalt, () => { if (wahl) { wahl = null; frische() } else zu() })
  const male = () => {
    const { clientWidth: w, clientHeight: h } = f.element
    if (!w || !h) return
    // Auf großen Bildschirmen doppelt so große Punkte
    const n = Math.max(1, Math.round(Math.min(w, h) / 480))
    const lage = h > w ? ORTE_HOCH : ORTE_QUER
    const b = uebersichtsbild(Math.ceil(w / n), Math.ceil(h / n), lage, ui.spiel.jahreszeit, bauphase(farmhausStufe(ui.s)))
    const c = vergroessert(b, 1)
    c.className = 'pixel'
    c.style.width = `${b.breite * n}px`
    c.style.height = `${b.hoehe * n}px`
    malgrund.replaceChildren(c, el('div', { klasse: 'uebersicht-licht', stil: { background: `#${himmelsfarbe(ui.spiel.stunde).toString(16).padStart(6, '0')}` } }))
    for (const o of orte.children) { const [x, y] = lage[(o as HTMLElement).dataset.ort as GebietId]; (o as HTMLElement).style.left = `${x * 100}%`; (o as HTMLElement).style.top = `${y * 100}%` }
  }
  male()
  const beob = new ResizeObserver(male)
  beob.observe(f.element)
  const uhr = setInterval(frische, 500)
}

function gebietskasten(ui: Ui, g: GebietId, zu: () => void): Kind {
  const { reparatur: r, name, text, abFarmhaus } = GEBIETE[g]
  if (!r || ui.s.offen[g]) return null
  const k = { muenzen: r.muenzen, holz: r.holz, stein: 0, barren: 0 }
  const grund = () => (farmhausStufe(ui.s) < abFarmhaus ? 'farmhaus' : fehlt(ui.s, k) ?? (bauhelfer(ui.s).frei === 0 ? 'helfer' : null))
  return el('div', { klasse: 'dialog-tafel stapel' },
    el('div', { klasse: 'zeile' }, el('h3', { klasse: 'wachs' }, name), knopf(symbol('kreuz'), zu, { klasse: 'rund', name: T.schliessen })),
    el('p', {}, text),
    ui.s.reparatur[g] ? el('p', { klasse: 'zeile fett' }, symbol('uhr'), () => U.repariert(dauer(ui.s.reparatur[g]?.rest ?? 0))) : [
      el('p', { klasse: 'fett' }, r.name), kostenzeile(ui, k, r.dauer),
      bereich(() => grund() ?? '', () => { const w = grund(); return w ? el('p', { klasse: 'zeile leise' }, symbol('schloss'), w === 'farmhaus' ? U.ab(abFarmhaus) : T.grund[w]) : null }),
      knopf([symbol('bauen'), U.reparieren], () => { if (ui.tu(() => repariere(ui.s, g)).ok) ui.klang('bau') }, { klasse: 'haupt breit', aus: () => grund() !== null })])
}
