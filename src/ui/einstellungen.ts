import { liesCode, sicherungscode, vorschau, type Vorschau } from '../save/code.ts'
import type { Spielstand } from '../core/stand.ts'
import { TEXTE as T } from '../data/texte.ts'
import { symbol } from './bild.ts'
import { bereich, el, knopf, schalter } from './dom.ts'
import { dauer } from './format.ts'
import { dialog, type Tafelwunsch } from './tafel.ts'
import type { Ui } from './ui.ts'

const E = T.einstellungen
const TAG = 86_400_000
/** Nach so vielen Tagen erinnert das Spiel freundlich ans Sichern */
export const ERINNERN_NACH = 7 * TAG

export function einstellungstafel(ui: Ui, extra: { tutorial: () => void; ton: () => void }): Tafelwunsch {
  const { spiel } = ui
  const zeile = (text: string, was: 'musik' | 'effekte' | 'gross' | 'sparen', hinweis?: string, danach?: () => void) => el('div', { klasse: 'zeile' }, el('div', { klasse: 'wachs' }, el('p', { klasse: 'fett' }, text), hinweis ? el('p', { klasse: 'leise' }, hinweis) : null), schalter(text, () => spiel.einstellungen[was], (an) => { spiel.setzeEinstellung(was, an); danach?.(); ui.tafeln.frisch() }))
  return {
    id: 'einstellungen', titel: () => E.titel,
    inhalt: () => el('div', { klasse: 'stapel' },
      el('div', { klasse: 'karte' }, el('h3', {}, E.ton), zeile(E.musik, 'musik', undefined, extra.ton), zeile(E.effekte, 'effekte', undefined, extra.ton)),
      el('div', { klasse: 'karte' }, el('h3', {}, E.anzeige), zeile(E.gross, 'gross'), zeile(E.sparen, 'sparen', E.sparenText)),
      sichern(ui), laden(ui),
      el('div', { klasse: 'karte stapel' }, el('h3', {}, E.installieren), el('p', { klasse: 'leise' }, E.installText)),
      knopf(E.tutorial, extra.tutorial, { klasse: 'breit' }),
      el('div', { klasse: 'karte stapel' }, el('p', { klasse: 'leise' }, E.neuText), knopf(E.neu, () => void neuAnfangen(ui), { klasse: 'gefahr breit' })),
      el('p', { klasse: 'leise mitte' }, `Pixelacker ${__VERSION__}. ${E.ueberText}`)),
  }
}

const datum = (ms: number) => new Date(ms).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })

function gesichert(ui: Ui) { ui.s.letzteSicherung = Date.now(); ui.spiel.geaendert(); ui.tafeln.frisch() }

async function kopiere(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true } catch { /* Ohne Erlaubnis bleibt der Weg über das Textfeld */ }
  return false
}

function sichern(ui: Ui) {
  let code = ''
  const feld = el('textarea', { merkmale: { readonly: true, rows: 3, 'aria-label': E.codefeld, hidden: true } })
  const datei = async () => {
    const text = code || (code = await sicherungscode(ui.s))
    const name = `pixelacker-${ui.spiel.tag}.txt`
    const f = new File([text], name, { type: 'text/plain' })
    // Auf dem Handy öffnet sich das Teilen-Menü, sonst wird heruntergeladen
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); gesichert(ui) } catch { /* Abgebrochen */ } return }
    const url = URL.createObjectURL(f)
    const a = el('a', { merkmale: { href: url, download: name } })
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 30_000)
    gesichert(ui)
  }
  return el('div', { klasse: 'karte stapel', merkmale: { 'data-teil': 'sichern' } }, el('h3', {}, E.sichern), el('p', { klasse: 'leise' }, E.sichernText),
    knopf([symbol('speichern'), E.kopieren], async () => {
      code = await sicherungscode(ui.s)
      const ok = await kopiere(code)
      feld.hidden = false
      feld.value = code
      if (ok) ui.melde(E.kopiert, symbol('haken')); else { feld.focus(); feld.select() }
      gesichert(ui)
    }, { klasse: 'haupt breit' }),
    feld, knopf(E.datei, () => void datei(), { klasse: 'breit' }),
    el('p', { klasse: 'leise' }, () => (ui.s.letzteSicherung > ui.s.begonnen ? E.zuletzt(datum(ui.s.letzteSicherung)) : E.nie)))
}

/** Zeigt, welcher Stand im Code steckt, bevor etwas ersetzt wird. */
function vorschaukasten(v: Vorschau) {
  const zeile = (a: string, b: string) => el('p', { klasse: 'zeile weit' }, a, el('span', { klasse: 'fett' }, b))
  return el('div', { klasse: 'karte' }, zeile(E.farm, v.farm), zeile(E.dorf, v.dorf), zeile(E.farmhaus, T.stufe(v.stufe)), zeile(E.spielzeit, dauer(v.spielzeit)))
}

function laden(ui: Ui) {
  const feld = el('textarea', { merkmale: { rows: 3, 'aria-label': E.codefeld, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'data-feld': 'code' } })
  let fehler = ''
  const pruefe = async (text: string) => {
    const e = await liesCode(text)
    fehler = e.ok ? '' : T.codefehler[e.grund]
    ui.tafeln.frisch()
    if (e.ok) await frageLaden(ui, e.stand, e.vorschau)
  }
  const wahl = el('input', { merkmale: { type: 'file', accept: '.txt,text/plain', hidden: true }, bei: { change: async (ev) => { const f = (ev.target as HTMLInputElement).files?.[0]; if (f) { feld.value = await f.text(); await pruefe(feld.value) } } } })
  return el('div', { klasse: 'karte stapel', merkmale: { 'data-teil': 'laden' } }, el('h3', {}, E.laden), el('p', { klasse: 'leise' }, E.ladenText), feld,
    bereich(() => fehler, () => (fehler ? el('p', { klasse: 'fett', merkmale: { role: 'alert' } }, `✗ ${fehler}`) : null)),
    el('div', { klasse: 'zeile um' }, knopf(E.dateiWaehlen, () => wahl.click(), { klasse: 'wachs' }), knopf(E.pruefen, () => void pruefe(feld.value), { klasse: 'haupt wachs' })), wahl)
}

async function frageLaden(ui: Ui, stand: Spielstand, v: Vorschau) {
  const nr = await dialog({ titel: E.laden, inhalt: [el('p', {}, E.gefunden), vorschaukasten(v), el('p', { klasse: 'fett' }, E.ersetzen)], esc: 0, knoepfe: [{ text: T.abbrechen }, { text: E.uebernehmen, klasse: 'haupt' }] })
  if (nr !== 1) return
  ui.tafeln.schliesse()
  ui.spiel.uebernimm(stand)
  await ui.spiel.speichere()
  ui.melde(E.geladen, symbol('haken'))
}

async function neuAnfangen(ui: Ui) {
  const eins = await dialog({ titel: E.neu, inhalt: [el('p', {}, E.neuFrage), vorschaukasten(vorschau(ui.s))], esc: 0, knoepfe: [{ text: T.abbrechen }, { text: E.neuJa, klasse: 'gefahr' }] })
  if (eins !== 1) return
  const zwei = await dialog({ titel: E.neu, inhalt: el('p', {}, E.neuFrage2), esc: 0, knoepfe: [{ text: T.abbrechen }, { text: E.neuJa2, klasse: 'gefahr' }] })
  if (zwei === 1) await ui.spiel.neuAnfangen()
}
