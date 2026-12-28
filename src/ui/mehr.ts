import { albumStand, erfolgBereit, holeErfolg, messwert, bereiteErfolge } from '../core/belohnung.ts'
import { ALBUM_IDS, ALBUMGRUPPEN, eintrag, JAHRESZEITEN, TAGESZEITEN, type Albumgruppe, type AlbumId } from '../data/album.ts'
import { ERFOLGE, REIHEN, type Erfolgsreihe } from '../data/erfolge.ts'
import { HUNDEFELLE, KATZENFELLE } from '../data/figur.ts'
import { GEBIETE } from '../data/gebiete.ts'
import { TEXTE as T } from '../data/texte.ts'
import { albumbild, haustier, symbol } from './bild.ts'
import { balken, bereich, el, knopf, reiter } from './dom.ts'
import { trennbar, zahl } from './format.ts'
import type { Tafelwunsch } from './tafel.ts'
import { lohntext, type Ui } from './ui.ts'

export function mehrtafel(ui: Ui, einstellungen: () => Tafelwunsch): Tafelwunsch {
  const zeile = (bild: Parameters<typeof symbol>[0], text: string, tu: () => void, rechts?: () => string) => el('button', { klasse: 'warenzeile', merkmale: { type: 'button' }, bei: { click: tu } }, symbol(bild, 1.25), el('span', { klasse: 'wachs fett' }, text), rechts ? el('span', { klasse: 'menge leise' }, rechts) : null, symbol('rechts'))
  return {
    id: 'mehr', titel: () => T.mehr.titel,
    inhalt: () => [
      zeile('album', T.mehr.album, () => ui.tafeln.oeffne(albumtafel(ui), true), () => { const a = albumStand(ui.s); return `${a.gefunden}/${a.gesamt}` }),
      zeile('stern', T.mehr.erfolge, () => ui.tafeln.oeffne(erfolgstafel(ui), true), () => { const n = bereiteErfolge(ui.s).length; return n ? T.leiste.neu(n) : `${ui.s.erfolge.length}/${ERFOLGE.length}` }),
      zeile('bewohner', T.mehr.figur, () => ui.oeffneFigur('figur'), () => ui.s.namen.figur),
      zeile('herz', T.mehr.tiere, () => ui.tafeln.oeffne(haustiertafel(ui), true)),
      zeile('zahnrad', T.mehr.einstellungen, () => ui.tafeln.oeffne(einstellungen(), true)),
    ],
  }
}

export function haustiertafel(ui: Ui): Tafelwunsch {
  const H = T.haustiere
  return {
    id: 'haustiere', titel: () => H.titel,
    inhalt: () => el('div', { klasse: 'stapel' }, el('p', {}, H.text), (['katze', 'hund'] as const).map((wer) => el('div', { klasse: 'karte stapel' },
      el('div', { klasse: 'zeile' }, bereich(() => ui.s[wer].farbe, () => haustier(wer, ui.s[wer].farbe), 'haustierbild'),
        el('label', { klasse: 'wachs feld' }, `${H[wer]}: ${H.name}`, el('input', { merkmale: { type: 'text', maxlength: 16, value: ui.s[wer].name, autocomplete: 'off', enterkeyhint: 'done' }, bei: { input: (e) => { const n = (e.target as HTMLInputElement).value.trim(); if (n) { ui.s[wer].name = n; ui.spiel.geaendert() } } } }))),
      el('div', { klasse: 'kacheln', merkmale: { role: 'radiogroup', 'aria-label': `${H[wer]}: ${H.fell}` } }, (wer === 'katze' ? KATZENFELLE : HUNDEFELLE).map((name, i) => el('button', { klasse: 'kachel', merkmale: { type: 'button', role: 'radio', 'aria-checked': () => (ui.s[wer].farbe === i ? 'true' : 'false') }, bei: { click: () => { ui.s[wer].farbe = i; ui.spiel.geaendert() } } }, haustier(wer, i, 1), trennbar(name))))))),
  }
}

let gruppe: Albumgruppe = 'wild'
export function albumtafel(ui: Ui): Tafelwunsch {
  const A = T.album
  return {
    id: 'album', titel: () => A.titel,
    inhalt: () => [
      reiter(A.titel, (Object.keys(ALBUMGRUPPEN) as Albumgruppe[]).map((id) => ({ id, text: ALBUMGRUPPEN[id] })), () => gruppe, (g) => { gruppe = g; ui.tafeln.frisch() }),
      bereich(() => `${gruppe}${Object.keys(ui.s.album).length}`, () => {
        const alle = ALBUM_IDS.filter((i) => eintrag(i).gruppe === gruppe)
        const n = alle.filter((i) => ui.s.album[i]).length
        return el('div', { klasse: 'stapel' },
          el('div', {}, el('p', { klasse: 'zeile weit fett' }, ALBUMGRUPPEN[gruppe], el('span', {}, A.stand(n, alle.length))), balken(() => n / alle.length, A.stand(n, alle.length))),
          el('div', { klasse: 'kacheln album' }, alle.map((i) => el('button', { klasse: 'kachel', merkmale: { type: 'button', 'aria-label': ui.s.album[i] ? eintrag(i).name : `${A.unbekannt}. ${hinweis(i)}` }, bei: { click: () => ui.tafeln.oeffne(eintragstafel(ui, i), true) } }, el('span', { klasse: 'albumplatz' }, albumbild(i, !ui.s.album[i])), el('span', {}, ui.s.album[i] ? eintrag(i).name : '?')))))
      }),
    ],
  }
}

/** Hinweis auf Gebiet, Tageszeit und Jahreszeit. */
export function hinweis(id: AlbumId): string {
  const e = eintrag(id)
  const A = T.album
  if (e.gruppe === 'fell') return A.fell
  const zeit = e.zeiten.length === 4 ? A.immer : e.zeiten.map((z) => TAGESZEITEN[z]).join(' oder ')
  const wo = e.gruppe === 'fisch' ? A.fisch : e.gebiete.map((g) => GEBIETE[g].name).join(', ')
  return `${wo}, ${zeit}${e.jahreszeit ? `. ${A.oefter} ${JAHRESZEITEN[e.jahreszeit]}` : ''}`
}

function eintragstafel(ui: Ui, id: AlbumId): Tafelwunsch {
  const e = eintrag(id)
  const da = ui.s.album[id] ?? 0
  return {
    id: 'eintrag', titel: () => (da ? e.name : T.album.unbekannt),
    inhalt: () => el('div', { klasse: 'stapel mitte' }, el('div', { klasse: 'albumgross' }, albumbild(id, !da)), da ? el('p', { klasse: 'fett' }, T.album.gesehen(da)) : null, el('p', {}, hinweis(id)), el('p', { klasse: 'leise' }, T.album.selten[e.selten]!)),
  }
}

let reihe: Erfolgsreihe = 'bauen'
export function erfolgstafel(ui: Ui): Tafelwunsch {
  const E = T.erfolge
  const bereit = bereiteErfolge(ui.s)[0]
  if (bereit) reihe = bereit.reihe
  return {
    id: 'erfolge', titel: () => E.titel,
    inhalt: () => [
      el('p', { klasse: 'fett' }, () => E.stand(ui.s.erfolge.length, ERFOLGE.length)),
      reiter(E.titel, (Object.keys(REIHEN) as Erfolgsreihe[]).map((id) => ({ id, text: REIHEN[id], marke: () => ERFOLGE.some((e) => e.reihe === id && erfolgBereit(ui.s, e)) })), () => reihe, (r) => { reihe = r; ui.tafeln.frisch() }),
      bereich(() => `${reihe}${ERFOLGE.filter((e) => e.reihe === reihe).map((e) => (ui.s.erfolge.includes(e.id) ? 2 : erfolgBereit(ui.s, e) ? 1 : 0)).join('')}`, () => el('div', { klasse: 'stapel' }, ERFOLGE.filter((e) => e.reihe === reihe).map((e) => {
        const hat = ui.s.erfolge.includes(e.id)
        const kann = erfolgBereit(ui.s, e)
        const extra = lohntext({ muenzen: 0, ...(e.deko ? { deko: e.deko } : {}), ...(e.kleidung ? { kleidung: e.kleidung } : {}) })
        return el('div', { klasse: `karte zeile ${kann ? 'hervor' : ''}` }, symbol(hat ? 'haken' : 'stern', 1.25),
          el('div', { klasse: 'wachs' }, el('p', { klasse: 'fett' }, e.name), el('p', { klasse: 'leise' }, e.text, extra ? `. ${extra}` : ''), hat || kann ? null : [balken(() => messwert(ui.s, e.mass) / e.ziel, e.name), el('p', { klasse: 'leise' }, () => `${zahl(Math.min(e.ziel, messwert(ui.s, e.mass)))} von ${zahl(e.ziel)}`)]),
          hat ? el('span', { klasse: 'leise' }, E.geschafft) : kann ? knopf(E.abholen, () => { const l = holeErfolg(ui.s, e.id); if (l) { ui.spiel.geaendert(); ui.klang('erfolg'); ui.melde(lohntext(l), symbol('stern')) } }, { klasse: 'haupt' }) : null)
      }))),
    ],
  }
}
