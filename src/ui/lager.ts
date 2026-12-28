import { fuellung } from '../core/ablauf.ts'
import { setzePreis, verkaufe, verkaufswert } from '../core/aktionen.ts'
import { hatMarkt, kauflust, LAGERARTEN, rezepte, vonAllein } from '../core/produktion.ts'
import { bauplan, FUTTER, GEBAEUDE_IDS } from '../data/gebaeude.ts'
import { TEXTE as T } from '../data/texte.ts'
import { LAGER, WAREN, WAREN_IDS, type Lagerart, type WareId } from '../data/waren.ts'
import { WIRTSCHAFT as W } from '../data/wirtschaft.ts'
import { symbol, ware } from './bild.ts'
import { balken, bereich, el, knopf, regler, reiter, schalter } from './dom.ts'
import { prozent, zahl } from './format.ts'
import type { Tafelwunsch } from './tafel.ts'
import type { Ui } from './ui.ts'

const L = T.lager
let offen: Lagerart = 'scheune'

export function lagertafel(ui: Ui): Tafelwunsch {
  return {
    id: 'lager', titel: () => L.titel,
    inhalt: () => [
      reiter(L.titel, LAGERARTEN.map((a) => ({ id: a, text: LAGER[a].name, marke: () => fuellung(ui.lage(), a) > 0.985 })), () => offen, (a) => { offen = a; ui.tafeln.frisch() }),
      bereich(() => offen, () => lager(ui, offen)),
    ],
  }
}

function lager(ui: Ui, art: Lagerart) {
  const voll = () => fuellung(ui.lage(), art) > 0.985
  const da = () => WAREN_IDS.filter((w) => WAREN[w].lager === art && (ui.s.waren[w] ?? 0) >= 1)
  return el('div', { klasse: 'stapel' },
    el('div', {},
      el('p', { klasse: 'zeile weit' }, el('span', { klasse: 'leise' }, LAGER[art].inhalt), el('span', { klasse: 'fett' }, () => { const l = ui.lage(); return L.platz(zahl(l.voll[art]), zahl(l.platz[art])) })),
      balken(() => fuellung(ui.lage(), art), LAGER[art].name),
      bereich(() => (voll() ? 1 : 0), () => (voll() ? el('p', { klasse: 'fett' }, `⚠ ${L.voll}`) : null))),
    bereich(() => da().join(), () => (da().length === 0 ? el('p', { klasse: 'leise' }, L.leer) : el('div', { klasse: 'warenliste' }, da().map((w) => el('button', { klasse: 'warenzeile', merkmale: { type: 'button', 'data-ware': w }, bei: { click: () => ui.tafeln.oeffne(warentafel(ui, w), true) } },
      ware(w), el('span', { klasse: 'wachs' }, WAREN[w].name), el('span', { klasse: 'menge' }, () => zahl(ui.s.waren[w] ?? 0)), symbol('rechts')))))),
    ui.s.offen.wald ? el('p', { klasse: 'leise' }, L.reist) : null)
}

const gesicht = (n: number) => (n > 0.7 ? [':)', L.froh] : n > 0.35 ? [':|', L.neutral] : n > 0 ? [':(', L.sauer] : [':(', L.niemand]) as [string, string]
/** Kleines Pixelgesicht aus Punkten: froh, neutral oder verärgert. Der Satz daneben sagt dasselbe in Worten. */
function mienenbild(n: () => number) {
  return bereich(() => gesicht(n())[1], () => {
    const [form] = gesicht(n())
    const c = document.createElement('canvas')
    c.width = c.height = 16
    const x = c.getContext('2d')!
    const punkt = (px: number, py: number, b = 1, h = 1) => x.fillRect(px, py, b, h)
    x.fillStyle = '#3e2723'
    punkt(4, 0, 8, 16); punkt(0, 4, 16, 8); punkt(2, 1, 12, 14); punkt(1, 2, 14, 12)
    x.fillStyle = form === ':)' ? '#86b255' : form === ':|' ? '#f2c14e' : '#cf6a5c'
    punkt(4, 1, 8, 14); punkt(1, 4, 14, 8); punkt(2, 2, 12, 12)
    x.fillStyle = '#3e2723'
    punkt(4, 5, 2, 3); punkt(10, 5, 2, 3)
    if (form === ':)') { punkt(4, 10); punkt(11, 10); punkt(5, 11, 6) } else if (form === ':|') punkt(5, 11, 6); else { punkt(5, 10, 6); punkt(4, 11); punkt(11, 11); if (n() <= 0.05) { punkt(3, 3, 2); punkt(11, 3, 2) } }
    c.className = 'pixel'
    c.style.width = c.style.height = '32px'
    c.setAttribute('aria-hidden', 'true')
    return c
  })
}

export function warentafel(ui: Ui, w: WareId): Tafelwunsch {
  const da = () => Math.floor(ui.s.waren[w] ?? 0)
  const mein = () => ui.s.preise[w] ?? 1
  const lust = () => kauflust(mein(), ui.lage().zufrieden)
  let anteil = 1
  const menge = () => Math.max(da() > 0 ? 1 : 0, Math.round(da() * anteil))
  const wert = () => verkaufswert(ui.s, w, menge())
  const verkauf = (handel: boolean) => {
    const e = ui.tu(() => verkaufe(ui.s, w, menge(), handel))
    if (e.ok) { ui.klang('muenzen'); ui.melde(L.verkauft(zahl(e.menge), WAREN[w].name, zahl(e.muenzen)), symbol('muenze')) }
  }
  const verwendet = GEBAEUDE_IDS.filter((t) => ui.s.gebaeude.some((g) => g.typ === t) && (rezepte(t).some((r) => w in r.aus) || FUTTER[t]?.includes(w)))
  return {
    id: 'ware', titel: () => WAREN[w].name,
    inhalt: () => el('div', { klasse: 'stapel' },
      el('div', { klasse: 'zeile' }, ware(w, 2), el('div', { klasse: 'wachs' }, el('p', { klasse: 'zahl-gross' }, () => zahl(da())), el('p', { klasse: 'leise' }, LAGER[WAREN[w].lager].name))),
      bereich(() => (da() > 0 ? 1 : 0), () => (da() === 0 ? el('p', { klasse: 'leise' }, L.nichts) : el('div', { klasse: 'karte hervor stapel' },
        el('div', { klasse: 'zeile weit' }, el('h3', {}, L.verkaufen), el('span', { klasse: 'fett' }, () => zahl(menge()))),
        regler(L.menge, { min: 0, max: 100 }, () => Math.round(anteil * 100), (n) => { anteil = n / 100; ui.tafeln.frisch() }, () => zahl(menge())),
        el('p', { klasse: 'zeile' }, symbol('bewohner'), () => { const v = wert(); return L.anKunden(zahl(v.kunden), zahl(v.anKunden)) }),
        bereich(() => (wert().grosshandel > 0 ? 1 : 0), () => (wert().grosshandel > 0 ? el('p', { klasse: 'zeile' }, symbol('haendler'), () => { const v = wert(); return L.anHandel(zahl(v.grosshandel), zahl(v.muenzen - v.anKunden)) }) : null)),
        knopf([symbol('muenze'), () => L.fuer(zahl(wert().muenzen))], () => verkauf(true), { klasse: 'haupt breit', aus: () => wert().menge < 1, merkmale: { 'data-verkaufen': w } }),
        bereich(() => (wert().grosshandel > 0 && wert().kunden > 0 ? 1 : 0), () => (wert().grosshandel > 0 && wert().kunden > 0 ? [knopf(() => `${L.nurKunden}: ${zahl(wert().anKunden)}`, () => verkauf(false), { klasse: 'breit' }), el('p', { klasse: 'leise' }, L.handelText)] : null))))),
      el('div', { klasse: 'karte' },
        el('div', { klasse: 'zeile weit' }, el('div', {}, el('h3', {}, L.preis), el('p', { klasse: 'leise' }, L.grundpreis(String(WAREN[w].preis)))), el('div', { klasse: 'zeile' }, el('span', { klasse: 'zahl-gross' }, () => prozent(mein())), mienenbild(lust))),
        regler(L.preis, { min: W.preisMin * 100, max: W.preisMax * 100, schritt: 5 }, () => Math.round(mein() * 100), (n) => { setzePreis(ui.s, w, n / 100); ui.spiel.geaendert() }, (n) => `${n} %, ${gesicht(lust())[1]}`),
        el('p', { klasse: 'fett mitte' }, () => gesicht(lust())[1])),
      el('div', { klasse: 'karte' },
        bereich(() => (hatMarkt(ui.s) ? 1 : 0), () => (hatMarkt(ui.s) ? el('div', { klasse: 'zeile' }, el('div', { klasse: 'wachs' }, el('p', { klasse: 'fett' }, L.vonAllein), el('p', { klasse: 'leise' }, L.vonAlleinText)), schalter(L.vonAllein, () => vonAllein(ui.s, w), (an) => { ui.s.verkauf[w] = an; ui.spiel.geaendert() })) : el('p', { klasse: 'leise' }, `${L.vonAllein}: ${L.ohneMarkt}`))),
        el('div', { klasse: 'zeile weit' }, el('div', {}, el('p', { klasse: 'fett' }, L.reserve), el('p', { klasse: 'leise' }, L.reserveText)), el('span', { klasse: 'zahl-gross' }, () => zahl(ui.s.reserve[w] ?? 0))),
        el('div', { klasse: 'zeile um reserven' }, reserveknopf(ui, w, 0), reserveknopf(ui, w, 0.25), reserveknopf(ui, w, 0.5), reserveknopf(ui, w, 1))),
      verwendet.length ? el('p', { klasse: 'leise' }, `${L.gebraucht}: ${verwendet.map((t) => bauplan(t).name).join(', ')}. ${L.eigenbedarf}`) : null),
  }
}

/** Reserve in runden Schritten, gemessen am freien Platz, damit es auf jeder Stufe passt. */
function reserveknopf(ui: Ui, w: WareId, anteil: number) {
  const wert = () => { if (anteil === 0) return 0; const n = ui.lage().platz[WAREN[w].lager] * 0.2 * anteil; const p = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, n)))); return Math.max(5, Math.round(n / p) * p) }
  return knopf(() => zahl(wert()), () => { ui.s.reserve[w] = wert(); ui.spiel.geaendert() }, { klasse: 'wachs', gedrueckt: () => (ui.s.reserve[w] ?? 0) === wert(), name: () => `${L.reserve} ${zahl(wert())}` })
}
