import { bildeHelferAus, helferAusbau, setzeArbeiter, setzeSteuer } from '../core/aktionen.ts'
import { bewohner } from '../core/bewohner.ts'
import { bauphase } from '../core/formeln.ts'
import { arbeitsplaetze, wohnplaetze, zufriedenheitsteile } from '../core/produktion.ts'
import { bauplan } from '../data/gebaeude.ts'
import { TEXTE as T } from '../data/texte.ts'
import { HELFER_STUFEN, WIRTSCHAFT as W } from '../data/wirtschaft.ts'
import { haus, portraet, symbol } from './bild.ts'
import { balken, bereich, el, knopf, regler, reiter } from './dom.ts'
import { dauer, prozent, zahl } from './format.ts'
import type { Tafelwunsch } from './tafel.ts'
import { preis, type Ui } from './ui.ts'

const R = T.rathaus
const REITER = [{ id: 'dorf', text: R.zufriedenheit }, { id: 'helfer', text: R.helfer }, { id: 'arbeit', text: R.arbeitsplaetze }, { id: 'leute', text: R.leute }] as const
let offen: (typeof REITER)[number]['id'] = 'dorf'
const LEUTE = 24

export function rathaustafel(ui: Ui, seite?: typeof offen): Tafelwunsch {
  if (seite) offen = seite
  return {
    id: 'rathaus', titel: () => R.titel,
    inhalt: () => [
      reiter(R.titel, REITER, () => offen, (r) => { offen = r; ui.tafeln.frisch() }),
      bereich(() => offen, () => (offen === 'dorf' ? dorf(ui) : offen === 'helfer' ? helfer(ui) : offen === 'arbeit' ? arbeit(ui) : leute(ui))),
    ],
  }
}

function dorf(ui: Ui) {
  const s = () => ui.s
  const zeile = (text: string, wert: () => string) => el('p', { klasse: 'zeile weit' }, el('span', {}, text), el('span', { klasse: 'fett' }, wert))
  return el('div', { klasse: 'stapel' },
    el('p', { klasse: 'leise' }, R.willkommen(ui.s.namen.dorf)),
    el('div', { klasse: 'karte' }, zeile(R.bewohner, () => zahl(s().bewohner)), zeile(R.plaetze, () => zahl(wohnplaetze(s()))), zeile(R.arbeit, () => zahl([...ui.lage().arbeit.values()].reduce((a, n) => a + n, 0))), zeile(R.lohn, () => zahl(ui.lage().lohn))),
    el('div', { klasse: 'karte' },
      el('div', { klasse: 'zeile weit' }, el('h3', {}, R.steuern), el('span', { klasse: 'zahl-gross' }, () => prozent(s().steuer))),
      regler(R.steuern, { min: 0, max: W.steuerHoechst * 100 }, () => Math.round(s().steuer * 100), (n) => { setzeSteuer(s(), n / 100); ui.spiel.geaendert() }, (n) => `${n} %`),
      el('p', {}, () => R.steuerText(zahl(ui.lage().lohn * s().steuer))), el('p', { klasse: 'leise' }, R.steuerHoch)),
    el('div', { klasse: 'karte stapel' },
      el('div', { klasse: 'zeile weit' }, el('h3', {}, R.zufriedenheit), el('span', { klasse: 'zahl-gross' }, () => `${Math.round(ui.lage().zufrieden)}`)),
      balken(() => ui.lage().zufrieden / 100, R.zufriedenheit),
      bereich(() => Object.entries(zufriedenheitsteile(s())).map(([k, n]) => k + Math.round(n)).join(), () => Object.entries(zufriedenheitsteile(s())).filter(([, n]) => Math.round(n) !== 0).map(([k, n]) => el('p', { klasse: 'zeile weit leise' }, el('span', {}, R.teile[k] ?? k), el('span', {}, `${n > 0 ? '+' : '−'}${Math.abs(Math.round(n))}`))))))
}

function helfer(ui: Ui) {
  return el('div', { klasse: 'stapel' }, (['ernte', 'tier'] as const).map((wer) => bereich(() => `${ui.s.helfer[wer].stufe}:${ui.s.bewohner >= W.helferAb}`, () => {
    const n = ui.s.helfer[wer].stufe
    const naechste = HELFER_STUFEN[n]
    return el('div', { klasse: 'karte stapel' },
      el('div', { klasse: 'zeile' }, symbol(wer === 'ernte' ? 'korb' : 'futter', 2), el('div', { klasse: 'wachs' }, el('h3', {}, R[wer], n ? ` · ${T.stufe(n)}` : ''), el('p', { klasse: 'leise' }, n ? `${R[`${wer}Text`]}, ${R.alle(dauer(HELFER_STUFEN[n - 1]!.abstand))}` : `${R[`${wer}Text`]} (${R.nochKeine})`))),
      ui.s.bewohner < W.helferAb && n === 0 ? el('p', { klasse: 'zeile' }, symbol('schloss'), R.abBewohner(W.helferAb))
        : naechste ? el('div', { klasse: 'zeile weit um' }, el('div', {}, preis(() => naechste.muenzen, symbol('muenze', 1, 'Münzen'), () => ui.s.muenzen >= naechste.muenzen), el('p', { klasse: 'leise' }, `→ ${R.alle(dauer(naechste.abstand))}`)), knopf([symbol('hoch'), n ? R.ausbilden : R.anstellen], () => { if (ui.tu(() => bildeHelferAus(ui.s, wer)).ok) ui.klang('erfolg') }, { klasse: 'haupt', aus: () => !helferAusbau(ui.s, wer).ok }))
          : el('p', { klasse: 'zeile fett' }, symbol('stern'), T.gebaeude.hoechste))
  })))
}

function arbeit(ui: Ui) {
  const mitArbeit = () => ui.s.gebaeude.filter((g) => arbeitsplaetze(g) > 0)
  let auf = -1
  return el('div', { klasse: 'stapel' }, el('p', { klasse: 'leise' }, R.arbeitText), bereich(() => `${mitArbeit().map((g) => `${g.id}.${g.stufe}`).join()}:${auf}`, () => mitArbeit().map((g) => {
    const plaetze = arbeitsplaetze(g)
    const besetzt = () => ui.lage().arbeit.get(g.id) ?? 0
    return el('div', {},
      el('button', { klasse: 'warenzeile', merkmale: { type: 'button', 'aria-expanded': auf === g.id ? 'true' : 'false' }, bei: { click: () => { auf = auf === g.id ? -1 : g.id; ui.tafeln.frisch() } } }, el('span', { klasse: 'bildplatz winzig' }, haus(g.typ, bauphase(g.stufe))), el('span', { klasse: 'wachs' }, bauplan(g.typ).name, g.arbeiter !== null ? ' ✎' : ''), el('span', { klasse: 'menge' }, () => `${besetzt()}/${plaetze}`)),
      auf === g.id ? el('div', { klasse: 'karte' }, regler(`${bauplan(g.typ).name}: ${T.gebaeude.arbeiter}`, { min: 0, max: plaetze }, () => g.arbeiter ?? besetzt(), (n) => { setzeArbeiter(g, n); ui.spiel.geaendert() }), knopf(T.gebaeude.automatisch, () => { setzeArbeiter(g, null); ui.spiel.geaendert(); ui.tafeln.frisch() }, { klasse: 'breit', gedrueckt: () => g.arbeiter === null })) : null)
  })))
}

function leute(ui: Ui) {
  return bereich(() => Math.min(LEUTE, ui.s.bewohner), () => {
    const n = Math.min(LEUTE, Math.floor(ui.s.bewohner))
    return el('div', { klasse: 'stapel' }, el('p', { klasse: 'leise' }, n ? R.leuteText(n) : T.bauen.nichts), el('div', { klasse: 'kacheln leute' }, Array.from({ length: n }, (_, i) => { const b = bewohner(ui.s.startwert, i); return el('button', { klasse: 'kachel', merkmale: { type: 'button' }, bei: { click: () => ui.tafeln.oeffne(personentafel(ui, i), true) } }, portraet(b.aussehen, 'kopf'), `${b.vorname} ${b.nachname}`) })))
  })
}

export function personentafel(ui: Ui, nr: number): Tafelwunsch {
  const b = bewohner(ui.s.startwert, nr)
  const P = T.person
  const z = ui.lage().zufrieden
  return {
    id: 'person', klein: true, titel: () => `${b.vorname} ${b.nachname}`,
    inhalt: () => el('div', { klasse: 'zeile' }, portraet(b.aussehen, 'kopf gross'), el('div', { klasse: 'wachs stapel' }, el('p', {}, `${b.vorname} ${P.wohnt(ui.s.namen.dorf)} und ${z >= 80 ? P.froh : z >= 60 ? P.gut : z >= 40 ? P.mittel : P.schlecht}.`), el('p', { klasse: 'fett' }, `„${P.gruss[(nr * 7 + new Date().getHours()) % P.gruss.length]}“`))),
  }
}
