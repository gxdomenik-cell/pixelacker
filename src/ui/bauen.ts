import { erlaubt, kannBauen, kannDeko, ladenStufe, vorhanden } from '../core/aktionen.ts'
import { bauzeit, kosten } from '../core/formeln.ts'
import { farmhausStufe } from '../core/land.ts'
import { DEKO, DEKO_IDS, DEKOGRUPPEN, type Dekogruppe, type DekoId } from '../data/deko.ts'
import { bauplan, GEBAEUDE_IDS, type GebaeudeId } from '../data/gebaeude.ts'
import { TEXTE as T } from '../data/texte.ts'
import { deko, haus, symbol } from './bild.ts'
import { dezimal } from './format.ts'
import { bereich, el, knopf, reiter } from './dom.ts'
import type { Tafelwunsch } from './tafel.ts'
import { kostenzeile, preis, type Ui } from './ui.ts'

const B = T.bauen
let offen: 'gebaeude' | 'deko' = 'gebaeude'
let gruppe: Dekogruppe = 'weg'

export function bautafel(ui: Ui, mitDeko?: boolean): Tafelwunsch {
  if (mitDeko !== undefined) offen = mitDeko ? 'deko' : 'gebaeude'
  return {
    id: 'bauen', titel: () => B.titel,
    inhalt: () => [
      reiter(B.titel, [{ id: 'gebaeude', text: B.gebaeude }, { id: 'deko', text: B.deko }] as const, () => offen, (r) => { offen = r; ui.tafeln.frisch() }),
      bereich(() => offen, () => (offen === 'gebaeude' ? gebaeudeliste(ui) : dekoliste(ui))),
    ],
  }
}

function gebaeudeliste(ui: Ui) {
  const kennung = () => { const f = farmhausStufe(ui.s); return `${ui.spiel.ort}:${f}:${GEBAEUDE_IDS.map((t) => vorhanden(ui.s, t)).join('')}` }
  return bereich(kennung, () => {
    const f = farmhausStufe(ui.s)
    const hier = GEBAEUDE_IDS.filter((t) => bauplan(t).gebiet === ui.spiel.ort && vorhanden(ui.s, t) < bauplan(t).ab.length)
    const geht = (t: GebaeudeId) => vorhanden(ui.s, t) < erlaubt(t, f)
    // Zuerst, was jetzt schon geht, dann das nächste Ziel
    const naechste = (t: GebaeudeId) => bauplan(t).ab[vorhanden(ui.s, t)]!
    hier.sort((a, b) => Number(geht(b)) - Number(geht(a)) || naechste(a) - naechste(b))
    return el('div', { klasse: 'stapel' },
      hier.some(geht) ? null : el('p', {}, B.nichts),
      el('div', { klasse: 'angebote' }, hier.map((t) => gebaeudekarte(ui, t, geht(t) ? null : naechste(t)))),
      el('p', { klasse: 'leise' }, B.andere))
  })
}

function gebaeudekarte(ui: Ui, typ: GebaeudeId, ab: number | null) {
  const p = bauplan(typ)
  const n = vorhanden(ui.s, typ)
  return el('article', { klasse: 'karte angebot', merkmale: { 'data-bau': typ } },
    el('div', { klasse: 'bildplatz' }, haus(typ, 0, n % 5)),
    el('div', {}, el('h3', {}, p.name), el('p', { klasse: 'leise' }, p.text)),
    el('div', { klasse: 'unten' },
      el('div', {}, kostenzeile(ui, kosten(typ, 1), bauzeit(typ, 1)), p.ab.length > 1 ? el('span', { klasse: 'leise' }, B.anzahl(n, p.ab.length)) : null),
      ab !== null
        ? el('span', { klasse: 'zeile fett' }, symbol('schloss'), B.ab(ab))
        : knopf(B.knopf, () => { const k = kannBauen(ui.s, typ); if (!k.ok) { ui.spiel.melde('abgelehnt', k.grund); return } ui.setze({ art: 'bauen', typ }) }, { klasse: 'haupt', aus: () => !kannBauen(ui.s, typ).ok, name: `${p.name} bauen` })))
}

function dekoliste(ui: Ui) {
  const lager = (id: DekoId) => ui.s.dekoLager[id] ?? 0
  return el('div', { klasse: 'stapel' },
    bereich(() => (ladenStufe(ui.s) > 0 ? 1 : 0), () => (ladenStufe(ui.s) > 0 ? null : el('p', { klasse: 'karte' }, B.ohneLaden))),
    reiter(B.deko, (Object.keys(DEKOGRUPPEN) as Dekogruppe[]).map((id) => ({ id, text: DEKOGRUPPEN[id] })), () => gruppe, (g) => { gruppe = g; ui.tafeln.frisch() }),
    bereich(() => `${gruppe}:${ladenStufe(ui.s)}:${DEKO_IDS.map((i) => (lager(i) > 0 ? 1 : 0)).join('')}`, () => el('div', { klasse: 'angebote' }, DEKO_IDS.filter((i) => DEKO[i].gruppe === gruppe).map((id) => {
      const d = DEKO[id]
      const zu = lager(id) === 0 && (d.muenzen === 0 || ladenStufe(ui.s) < d.ab)
      return el('article', { klasse: 'karte angebot' },
        el('div', { klasse: 'bildplatz' }, deko(id, d.gruppe === 'zaun' ? 10 : 0)),
        el('div', {}, el('h3', {}, d.name), el('p', { klasse: 'leise' }, T.dekoteil.charme(dezimal(d.charme)))),
        el('div', { klasse: 'unten' },
          lager(id) > 0 ? el('span', { klasse: 'fett' }, () => B.imLager(lager(id))) : d.muenzen > 0 ? preis(() => d.muenzen, symbol('muenze', 1, 'Münzen'), () => ui.s.muenzen >= d.muenzen) : el('span', { klasse: 'leise' }, B.belohnung),
          zu ? (d.muenzen > 0 ? el('span', { klasse: 'zeile fett' }, symbol('schloss'), B.dekoladen(d.ab)) : symbol('schloss')) : knopf(B.stellen, () => { const k = kannDeko(ui.s, id); if (!k.ok) { ui.spiel.melde('abgelehnt', k.grund); return } ui.setze({ art: 'deko', deko: id }) }, { klasse: 'haupt', aus: () => !kannDeko(ui.s, id).ok, name: `${d.name} aufstellen` })))
    }))),
    bereich(() => (ui.s.deko.some((d) => d.gebiet === ui.spiel.ort) ? 1 : 0), () => (ui.s.deko.some((d) => d.gebiet === ui.spiel.ort) ? knopf([symbol('korb'), B.einpacken], () => ui.wische('einpacken'), { klasse: 'breit' }) : null)))
}
