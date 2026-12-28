import { bauhelfer } from '../core/aktionen.ts'
import { bereiteErfolge, geschenkBereit, zielstand } from '../core/belohnung.ts'
import { fuellung } from '../core/ablauf.ts'
import { LAGERARTEN, wohnplaetze } from '../core/produktion.ts'
import { bauplan } from '../data/gebaeude.ts'
import { TEXTE as T } from '../data/texte.ts'
import { STUFE_GEWECHSELT } from '../scenes/karte.ts'
import { symbol } from './bild.ts'
import { bereich, el, knopf } from './dom.ts'
import { zahl } from './format.ts'
import type { Ui } from './ui.ts'

const L = T.leiste

/** Wie viele Belohnungen gerade abgeholt werden können. */
export const abholbar = (ui: Ui) => (geschenkBereit(ui.s, ui.spiel.tag) ? 1 : 0) + ui.s.tagesziele.ziele.filter((z) => !z.belohnt && zielstand(ui.s, z) >= z.ziel).length

/** Münzen, Bauhelfer und Bewohner oben, die fünf Hauptknöpfe unten oder rechts, dazu Werkzeuge und Zoom. */
export function leisten(ui: Ui, wege: { rathaus: () => void; ziele: () => void; mehr: () => void }): HTMLElement[] {
  const { spiel } = ui
  const stand = el('div', { klasse: 'stand', merkmale: { role: 'group', 'aria-label': L.stand } },
    knopf([symbol('muenze'), () => zahl(ui.s.muenzen)], () => ui.oeffneLager(), { name: () => L.muenzen(zahl(ui.s.muenzen)) }),
    knopf([symbol('helm'), () => { const h = bauhelfer(ui.s); return `${h.frei}/${h.gesamt}` }], () => ui.oeffneBauen(), { name: () => { const h = bauhelfer(ui.s); return L.helfer(h.frei, h.gesamt) } }),
    bereich(() => (ui.s.offen.dorf ? 1 : 0), () => (ui.s.offen.dorf ? knopf([symbol('bewohner'), () => `${zahl(ui.s.bewohner)}/${zahl(wohnplaetze(ui.s))}`], wege.rathaus, { name: () => L.bewohner(zahl(ui.s.bewohner), zahl(wohnplaetze(ui.s))) }) : null)))

  const marke = (n: () => number) => el('span', { klasse: 'marke', merkmale: { 'aria-hidden': 'true' } }, () => n() || '')
  const haupt = (id: string, bild: Parameters<typeof symbol>[0], text: string, tu: () => void, n: () => number = () => 0) =>
    knopf([symbol(bild, 1.25), text, marke(n)], () => { if (ui.tafeln.wurzel === id) ui.tafeln.schliesse(); else tu() }, { gedrueckt: () => ui.tafeln.wurzel === id, name: () => (n() > 0 ? `${text}, ${L.neu(n())}` : text), merkmale: { 'data-knopf': id } })
  const volle = () => LAGERARTEN.filter((a) => fuellung(ui.lage(), a) > 0.985).length
  const menue = el('nav', { klasse: 'hauptmenue', merkmale: { 'aria-label': L.name } },
    haupt('karte', 'karte', L.karte, () => ui.oeffneUebersicht()),
    haupt('bauen', 'bauen', L.bauen, () => ui.oeffneBauen()),
    haupt('lager', 'lager', L.lager, () => ui.oeffneLager(), volle),
    haupt('ziele', 'ziel', L.ziele, wege.ziele, () => abholbar(ui)),
    haupt('mehr', 'album', L.mehr, wege.mehr, () => bereiteErfolge(ui.s).length))

  const werkzeuge = bereich(() => `${spiel.ort}:${ui.s.hindernisse[spiel.ort].length > 0}:${ui.s.gebaeude.some((g) => g.stufe > 0 && bauplan(g.typ).art === 'feld')}`, () => [
    spiel.ort === 'farm' && ui.s.gebaeude.some((g) => g.stufe > 0 && bauplan(g.typ).art === 'feld') ? knopf([symbol('regen'), L.giessen], () => ui.wische('giessen')) : null,
    spiel.ort === 'wald' ? knopf([symbol('axt'), L.holz], () => ui.spiele('holz')) : null,
    spiel.ort === 'see' ? knopf([symbol('angel'), L.angeln], () => ui.spiele('angeln')) : null,
    spiel.ort === 'berge' ? knopf([symbol('spitzhacke'), L.gold], () => ui.spiele('gold')) : null,
    ui.s.hindernisse[spiel.ort].length > 0 ? knopf([symbol('blatt'), L.raeumen], () => ui.wische('raeumen')) : null,
  ], 'werkzeuge')
  werkzeuge.setAttribute('role', 'group')
  werkzeuge.setAttribute('aria-label', L.werkzeuge)

  // Plus und Minus für alle, die weder zwei Finger noch ein Mausrad benutzen. aria-disabled statt disabled, sonst springt die Tastatur am Ende der Stufen weg.
  const plus = knopf(symbol('plus'), () => { if (plus.getAttribute('aria-disabled') !== 'true') ui.karte.zoomeUm(1) }, { klasse: 'plus', name: T.naeher })
  const minus = knopf(symbol('minus'), () => { if (minus.getAttribute('aria-disabled') !== 'true') ui.karte.zoomeUm(-1) }, { klasse: 'minus', name: T.weiter })
  const stufe = (n: number, anzahl: number) => { plus.setAttribute('aria-disabled', String(n === anzahl - 1)); minus.setAttribute('aria-disabled', String(n === 0)) }
  ui.karte.game.events.on(STUFE_GEWECHSELT, stufe)
  const a = ui.karte.ansicht
  stufe(a.stufe, a.stufen)
  const zoom = el('div', { klasse: 'zoom', merkmale: { role: 'group', 'aria-label': T.zoomGruppe } }, plus, minus)
  return [stand, werkzeuge, zoom, menue]
}
