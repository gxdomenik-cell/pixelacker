import { geschenkBereit, holeGeschenk, holeTagesziel, zielstand } from '../core/belohnung.ts'
import { farmhausStufe } from '../core/land.ts'
import { naechsteSchritte, type Schritt } from '../core/ziele.ts'
import { bauplan } from '../data/gebaeude.ts'
import { GEBIETE } from '../data/gebiete.ts'
import { TEXTE as T } from '../data/texte.ts'
import { WAREN } from '../data/waren.ts'
import { haus, symbol, ware } from './bild.ts'
import { balken, bereich, el, knopf, type Kind } from './dom.ts'
import { zahl } from './format.ts'
import { fortschritt } from './gebaeude.ts'
import type { Tafelwunsch } from './tafel.ts'
import { lohnzeilen, type Ui } from './ui.ts'
import { WIRTSCHAFT as W } from '../data/wirtschaft.ts'
import { dialog } from './tafel.ts'

const Z = T.ziele

function schrittText(sch: Schritt): string {
  switch (sch.art) {
    case 'ausbauen': return Z.ausbauen(bauplan(sch.g.typ).name, sch.g.stufe + 1)
    case 'bauen': return Z.bauen(bauplan(sch.typ).name)
    case 'reparieren': return Z.reparieren(GEBIETE[sch.gebiet].reparatur!.name, GEBIETE[sch.gebiet].name)
    case 'ernten': return Z.ernten(bauplan(sch.g.typ).name)
    case 'fuettern': return Z.fuettern(bauplan(sch.g.typ).name)
    case 'verkaufen': return Z.verkaufen
    case 'helfer': return Z.helfer(T.rathaus[sch.wer])
    case 'raeumen': return Z.raeumen
    case 'sparen': return Z.sparen(zahl(sch.menge), sch.fehlt === 'muenzen' ? 'Münzen' : WAREN[sch.fehlt].name, Z.mit(bauplan(sch.typ).name, sch.stufe))
    case 'warten': return Z.warten
    case 'fertig': return Z.fertig
  }
}

function schrittBild(sch: Schritt): Kind {
  switch (sch.art) {
    case 'ausbauen': case 'ernten': case 'fuettern': return haus(sch.g.typ, 0)
    case 'bauen': return haus(sch.typ, 0)
    case 'reparieren': return symbol('karte', 2)
    case 'verkaufen': return symbol('muenze', 2)
    case 'helfer': return symbol('bewohner', 2)
    case 'raeumen': return symbol('blatt', 2)
    case 'sparen': return sch.fehlt === 'muenzen' ? symbol('muenze', 2) : ware(sch.fehlt, 2)
    case 'warten': return symbol('uhr', 2)
    case 'fertig': return symbol('stern', 2)
  }
}

/** Führt dorthin, wo der Schritt erledigt wird. Erledigen muss man ihn selbst. */
export function bringeHin(ui: Ui, sch: Schritt, rathaus: () => void) {
  switch (sch.art) {
    case 'ausbauen': case 'fuettern': void ui.zeige(sch.g).then(() => ui.oeffneGebaeude(sch.g)); break
    case 'ernten': ui.tafeln.schliesse(); void ui.zeige(sch.g); break
    case 'bauen': void ui.reise(bauplan(sch.typ).gebiet).then(() => ui.oeffneBauen(false)); break
    case 'reparieren': ui.oeffneUebersicht(); break
    case 'verkaufen': ui.oeffneLager(); break
    case 'helfer': rathaus(); break
    case 'raeumen': void ui.reise('farm').then(() => { ui.tafeln.schliesse(); ui.wische('raeumen') }); break
    default: ui.tafeln.schliesse()
  }
}
const fuehrtHin = (sch: Schritt) => !['sparen', 'warten', 'fertig'].includes(sch.art)

export function zieletafel(ui: Ui, rathaus: () => void): Tafelwunsch {
  const schritte = () => naechsteSchritte(ui.s).slice(0, 3)
  return {
    id: 'ziele', titel: () => Z.titel,
    inhalt: () => el('div', { klasse: 'stapel' },
      el('h3', {}, Z.naechstes),
      bereich(() => schritte().map(schrittText).join('|'), () => el('div', { klasse: 'stapel' }, schritte().map((sch, i) => el('div', { klasse: `karte zeile ${i === 0 ? 'hervor' : ''}` },
        el('div', { klasse: 'bildplatz' }, schrittBild(sch)),
        el('div', { klasse: 'wachs stapel' }, el('p', { klasse: i === 0 ? 'fett' : '' }, schrittText(sch)), fuehrtHin(sch) ? knopf([symbol('ziel'), Z.hin], () => bringeHin(ui, sch, rathaus), { klasse: i === 0 ? 'haupt' : '', name: `${Z.hin}: ${schrittText(sch)}` }) : null))))),
      bereich(() => (farmhausStufe(ui.s) >= W.hoechststufe ? 0 : 1), () => (farmhausStufe(ui.s) >= W.hoechststufe ? null : el('div', { klasse: 'karte' }, fortschritt(ui)))),
      el('h3', {}, Z.heute),
      bereich(() => (geschenkBereit(ui.s, ui.spiel.tag) ? 1 : 0), () => el('div', { klasse: 'karte zeile' }, symbol('geschenk', 1.5),
        geschenkBereit(ui.s, ui.spiel.tag) ? [el('div', { klasse: 'wachs' }, el('p', { klasse: 'fett' }, Z.geschenk), el('p', { klasse: 'leise' }, Z.geschenkText)), knopf(Z.abholen, () => void packeAus(ui), { klasse: 'haupt' })] : el('p', { klasse: 'wachs leise' }, Z.geschenkMorgen))),
      bereich(() => ui.s.tagesziele.tag + ui.s.tagesziele.ziele.map((z) => (z.belohnt ? 2 : zielstand(ui.s, z) >= z.ziel ? 1 : 0)).join(''), () => ui.s.tagesziele.ziele.map((z, nr) => {
        const da = zielstand(ui.s, z) >= z.ziel
        return el('div', { klasse: 'karte zeile' },
          el('div', { klasse: 'wachs' }, el('p', { klasse: 'zeile weit' }, el('span', { klasse: 'fett' }, tageszieltext(z.art, z.ziel)), z.belohnt ? null : el('span', { klasse: 'leise' }, () => `${zahl(zielstand(ui.s, z))}/${zahl(z.ziel)}`)), z.belohnt ? null : balken(() => zielstand(ui.s, z) / z.ziel, tageszieltext(z.art, z.ziel))),
          z.belohnt ? el('span', { klasse: 'zeile fett' }, symbol('haken'), Z.abgeholt) : da ? knopf(Z.abholen, () => { const l = holeTagesziel(ui.s, nr); if (l) { ui.spiel.geaendert(); ui.klang('erfolg'); ui.melde(T.lohn.muenzen(zahl(l.muenzen)), symbol('muenze')) } }, { klasse: 'haupt' }) : null)
      }), 'stapel'),
      el('p', { klasse: 'leise' }, Z.neuUm)),
  }
}

export const tageszieltext = (art: string, ziel: number) => (T.tagesziele[art] ?? art).replace('{n}', zahl(ziel))

export async function packeAus(ui: Ui) {
  const l = holeGeschenk(ui.s, ui.spiel.tag)
  if (!l) return
  ui.spiel.geaendert()
  ui.klang('erfolg')
  await dialog({ titel: T.geschenk.titel, inhalt: el('div', { klasse: 'stapel mitte' }, symbol('geschenk', 3), el('p', {}, T.geschenk.text), lohnzeilen(l)), esc: 0, knoepfe: [{ text: T.gut, klasse: 'haupt' }] })
}
