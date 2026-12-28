import { besitzt, handle, kaufeKleidung } from '../core/aktionen.ts'
import { summeStufen } from '../core/produktion.ts'
import { DEKO } from '../data/deko.ts'
import { KLEIDUNG, KLEIDUNG_IDS } from '../data/kleidung.ts'
import { TEXTE as T } from '../data/texte.ts'
import { WAREN } from '../data/waren.ts'
import { deko, symbol, ware } from './bild.ts'
import { bereich, el, knopf } from './dom.ts'
import { kleidungsbild } from './figur.ts'
import { dauer, zahl } from './format.ts'
import type { Tafelwunsch } from './tafel.ts'
import { preis, type Ui } from './ui.ts'

const H = T.haendler

export function haendlertafel(ui: Ui): Tafelwunsch {
  return {
    id: 'haendler', titel: () => H.titel,
    inhalt: () => bereich(() => (ui.s.haendler ? ui.s.haendler.angebote.map((a) => (a.weg ? 1 : 0)).join('') : '-'), () => {
      const h = ui.s.haendler
      if (!h) return el('p', {}, H.gerade)
      return el('div', { klasse: 'stapel' }, el('p', { klasse: 'zeile leise' }, symbol('uhr'), () => H.text(dauer(ui.s.haendler?.rest ?? 0))), h.angebote.map((a, nr) => {
        const ankauf = a.art === 'ankauf'
        const reicht = () => (ankauf ? (ui.s.waren[a.ware!] ?? 0) >= a.menge : ui.s.muenzen >= a.muenzen)
        return el('div', { klasse: 'karte angebot' },
          el('div', { klasse: 'bildplatz' }, a.art === 'deko' ? deko(a.deko!) : ware(a.ware!, 2)),
          el('div', {}, el('p', { klasse: 'leise' }, H[a.art === 'rohstoff' ? 'ware' : a.art]), el('h3', {}, a.art === 'deko' ? DEKO[a.deko!].name : `${zahl(a.menge)} ${WAREN[a.ware!].name}`)),
          el('div', { klasse: 'unten' }, ankauf ? el('span', { klasse: 'preis' }, symbol('muenze', 1, 'Münzen'), `+${zahl(a.muenzen)}`) : preis(() => a.muenzen, symbol('muenze', 1, 'Münzen'), reicht),
            a.weg ? el('span', { klasse: 'zeile fett' }, symbol('haken'), H.weg) : knopf(ankauf ? H.verkaufen : H.kaufen, () => { if (ui.tu(() => handle(ui.s, nr)).ok) ui.klang('muenzen') }, { klasse: 'haupt', aus: () => !reicht() })))
      }))
    }),
  }
}

export function schneidertafel(ui: Ui): Tafelwunsch {
  const S = T.schneider
  const liste = KLEIDUNG_IDS.filter((i) => KLEIDUNG[i]!.quelle === 'schneider' || KLEIDUNG[i]!.quelle === 'gebiet')
  return {
    id: 'schneider', titel: () => S.titel,
    inhalt: () => el('div', { klasse: 'stapel' }, el('p', {}, S.text), knopf([symbol('bewohner'), S.anziehen], () => ui.oeffneFigur('figur'), { klasse: 'breit' }),
      bereich(() => `${summeStufen(ui.s, 'schneider') > 0}${ui.s.kleidung.length}`, () => (summeStufen(ui.s, 'schneider') < 1 ? el('p', {}, S.nochNicht) : (['gebiet', 'schneider'] as const).map((q) => el('div', { klasse: 'angebote' }, q === 'gebiet' ? el('h3', { klasse: 'ganz' }, S.gebiet) : null, liste.filter((i) => KLEIDUNG[i]!.quelle === q).map((i) => {
        const k = KLEIDUNG[i]!
        return el('article', { klasse: 'karte angebot' }, el('div', { klasse: 'bildplatz' }, kleidungsbild(ui.s.figur, i)), el('h3', {}, k.name),
          el('div', { klasse: 'unten' }, preis(() => k.muenzen, symbol('muenze', 1, 'Münzen'), () => besitzt(ui.s, i) || ui.s.muenzen >= k.muenzen), besitzt(ui.s, i) ? el('span', { klasse: 'zeile fett' }, symbol('haken'), S.gekauft) : knopf(S.kaufen, () => { if (ui.tu(() => kaufeKleidung(ui.s, i)).ok) ui.klang('muenzen') }, { klasse: 'haupt', aus: () => ui.s.muenzen < k.muenzen, name: `${k.name} kaufen` })))
      })))))),
  }
}
