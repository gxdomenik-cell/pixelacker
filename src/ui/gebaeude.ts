import { baueAus, ernte, farmhausFortschritt, fuettere, kannAusbauen, reisseAb, schalteRezept, setzeArbeiter, waehleWare } from '../core/aktionen.ts'
import { bauphase, bauzeit, ertragsfaktor, kosten } from '../core/formeln.ts'
import { arbeitsplaetze, ertrag, frisst, gewaehlt, gewinn, rezepte, vorratsmenge } from '../core/produktion.ts'
import type { Gebaeude } from '../core/stand.ts'
import { bauplan, FUTTER, type GebaeudeId } from '../data/gebaeude.ts'
import { TEXTE as T } from '../data/texte.ts'
import { WAREN, type WareId } from '../data/waren.ts'
import { WIRTSCHAFT as W } from '../data/wirtschaft.ts'
import { haus, symbol, ware } from './bild.ts'
import { balken, bereich, el, knopf, regler, schalter, type Kind } from './dom.ts'
import { dauer, dezimal, prozent, zahl } from './format.ts'
import { dialog, type Tafelwunsch } from './tafel.ts'
import { kostenzeile, type Ui } from './ui.ts'

const G = T.gebaeude

/** Zu welchem Menü ein besonderes Gebäude führt. */
export interface Wege { rathaus(): void; album(): void; schneider(): void }

export function gebaeudetafel(ui: Ui, id: number, wege: Wege): Tafelwunsch {
  const finde = () => ui.s.gebaeude.find((g) => g.id === id)
  const start = finde()!
  const p = bauplan(start.typ)
  const variante = start.typ === 'wohnhaus' ? id % 5 : 0
  return {
    id: 'gebaeude',
    titel: () => { const g = finde(); return g && g.stufe > 0 ? `${p.name} · ${T.stufe(g.stufe)}` : p.name },
    inhalt: () => bereich(() => { const g = finde(); return g ? `${g.stufe}:${g.bau ? 1 : 0}` : 'weg' }, () => {
      const g = finde()
      if (!g) { queueMicrotask(() => ui.tafeln.schliesse()); return null }
      return el('div', { klasse: 'stapel' },
        el('div', { klasse: 'zeile' }, el('div', { klasse: 'bildplatz' }, haus(g.typ, bauphase(Math.max(1, g.stufe)), variante)), el('p', { klasse: 'wachs' }, p.text)),
        g.bau ? baustelle(g) : null,
        g.stufe > 0 ? besonderes(ui, g, wege) : null,
        g.stufe > 0 ? betrieb(ui, g) : null,
        g.bau ? null : ausbau(ui, g),
        el('div', { klasse: 'zeile um' },
          knopf([symbol('verschieben'), G.verschieben], () => ui.setze({ art: 'verschieben', g }), { klasse: 'wachs' }),
          g.typ === 'farmhaus' || g.typ === 'rathaus' ? null : knopf(G.abreissen, () => { void frageAbriss(ui, g) }, { klasse: 'wachs' })))
    }),
  }
}

async function frageAbriss(ui: Ui, g: Gebaeude) {
  const nr = await dialog({ titel: G.abreissen, inhalt: [el('p', { klasse: 'mitte' }, G.abreissenFrage(bauplan(g.typ).name)), kostenzeile(ui, { ...g.bezahlt })], esc: 0, knoepfe: [{ text: T.abbrechen }, { text: G.abreissen, klasse: 'gefahr' }] })
  if (nr !== 1) return
  if (ui.tu(() => reisseAb(ui.s, g)).ok) { ui.tafeln.schliesse(); ui.melde(G.abgerissen, symbol('haken')) }
}

const baustelle = (g: Gebaeude) => el('div', { klasse: 'karte stapel' },
  el('p', { klasse: 'zeile weit fett' }, el('span', {}, g.stufe === 0 ? G.imBau : G.imAusbau), el('span', { klasse: 'preis' }, symbol('uhr'), () => dauer(g.bau?.rest ?? 0))),
  balken(() => (g.bau ? 1 - g.bau.rest / g.bau.dauer : 1), G.imBau, 'bau'))

function nutzen(g: Gebaeude): string {
  const p = bauplan(g.typ)
  if (g.typ === 'wohnhaus') return G.mehrWohnen(Math.round(W.wohnplaetzeJeStufe * (g.stufe + 1)) - Math.round(W.wohnplaetzeJeStufe * g.stufe))
  if (g.typ === 'pferd') return G.mehrTrag
  if (p.art === 'lager') return G.mehrPlatz
  if (p.wert > 0) return G.mehrErtrag(prozent(ertragsfaktor(g.stufe + 1) / ertragsfaktor(g.stufe) - 1))
  return ''
}

function ausbau(ui: Ui, g: Gebaeude): Kind {
  if (g.stufe >= W.hoechststufe) return el('p', { klasse: 'zeile fett' }, symbol('stern'), G.hoechste)
  const n = g.stufe + 1
  const kann = () => kannAusbauen(ui.s, g)
  const text = nutzen(g)
  return el('div', { klasse: 'karte hervor stapel' },
    g.typ === 'farmhaus' ? fortschritt(ui) : null,
    text ? el('p', { klasse: 'leise' }, `${G.nachStufe}: ${text}`) : null,
    kostenzeile(ui, kosten(g.typ, n), bauzeit(g.typ, n)),
    // Woran es liegt, steht direkt am Knopf
    bereich(() => { const k = kann(); return k.ok ? '' : k.grund }, () => { const k = kann(); return k.ok || k.grund === 'imBau' ? null : el('p', { klasse: 'zeile leise' }, symbol(k.grund === 'helfer' ? 'helm' : 'schloss'), k.grund === 'farmhaus' ? T.bauen.ab(n) : T.grund[k.grund]) }),
    knopf([symbol('hoch'), G.aufStufe(n)], () => { if (ui.tu(() => baueAus(ui.s, g)).ok) ui.klang('bau') }, { klasse: 'haupt breit', aus: () => !kann().ok, merkmale: { 'data-ausbauen': g.typ } }))
}

/** Wie weit es bis zur nächsten Farmhaus-Stufe ist, auch im Ziele-Menü. */
export function fortschritt(ui: Ui) {
  const f = () => farmhausFortschritt(ui.s)
  return el('div', { klasse: 'stapel' },
    el('p', { klasse: 'zeile weit' }, el('span', { klasse: 'fett' }, G.fortschritt), el('span', {}, () => { const { ist, soll } = f(); return G.fortschrittText(Math.min(ist, soll), soll) })),
    balken(() => { const { ist, soll } = f(); return ist / soll }, G.fortschritt),
    bereich(() => (f().erfuellt ? 1 : 0), () => (f().erfuellt ? el('p', { klasse: 'zeile fett' }, symbol('haken'), G.fortschrittFertig) : null)))
}

function besonderes(ui: Ui, g: Gebaeude, wege: Wege): Kind {
  const zu = (text: string, bild: Parameters<typeof symbol>[0], tu: () => void) => knopf([symbol(bild), text], tu, { klasse: 'haupt breit' })
  switch (g.typ) {
    case 'farmhaus': return zu(G.figur, 'bewohner', () => ui.oeffneFigur('figur'))
    case 'rathaus': return zu(G.rathaus, 'bewohner', wege.rathaus)
    case 'markt': return zu(G.markt, 'korb', () => ui.oeffneLager())
    case 'deko': return zu(G.deko, 'blatt', () => ui.oeffneBauen(true))
    case 'friseur': return [zu(G.friseur, 'schere', () => ui.oeffneFigur('friseur')), el('p', { klasse: 'leise' }, G.friseurPreis(zahl(W.friseurPreis)))]
    case 'schneider': return zu(G.schneider, 'schere', wege.schneider)
    case 'hochsitz': return zu(G.album, 'auge', wege.album)
    case 'steg': return zu(T.leiste.angeln, 'angel', () => ui.spiele('angeln'))
    case 'holzfaeller': return zu(T.leiste.holz, 'axt', () => ui.spiele('holz'))
    case 'mine': case 'edelstein': return zu(T.leiste.gold, 'spitzhacke', () => ui.spiele('gold'))
    case 'wohnhaus': return el('p', { klasse: 'zeile' }, symbol('bewohner'), G.wohnt(Math.round(W.wohnplaetzeJeStufe * g.stufe)))
    default: return null
  }
}

/** Alles, was im laufenden Betrieb zählt: Vorrat, Auswahl, Futter, Rezepte, Arbeiter. */
function betrieb(ui: Ui, g: Gebaeude): Kind {
  const p = bauplan(g.typ)
  const liste = rezepte(g.typ)
  const teile: Kind[] = []
  if (vorratsfaehig(g.typ)) teile.push(vorrat(ui, g))
  if (frisst(g.typ)) teile.push(futter(ui, g))
  if (p.waren && p.waren.length > 1) teile.push(auswahl(ui, g, p.waren))
  if (liste.length > 0) teile.push(herstellung(ui, g))
  if (arbeitsplaetze(g) > 0 && ui.s.offen.dorf) teile.push(arbeiter(ui, g))
  return teile
}

const vorratsfaehig = (typ: GebaeudeId) => (bauplan(typ).waren?.length ?? 0) > 0 || rezepte(typ).length > 0

const minutenmenge = (ui: Ui, g: Gebaeude) => {
  const w = gewaehlt(g)
  return w ? (ertrag(ui.s, g, ui.lage()) * 60) / WAREN[w].preis : 0
}

function vorrat(ui: Ui, g: Gebaeude) {
  return el('div', { klasse: 'karte' },
    el('div', { klasse: 'zeile weit' },
      el('div', { klasse: 'wachs' },
        el('p', { klasse: 'fett' }, G.vorrat),
        bereich(() => Object.entries(g.vorrat).filter(([, n]) => n >= 1).map(([w]) => w).join(), () => {
          const waren = (Object.keys(g.vorrat) as WareId[]).filter((w) => g.vorrat[w]! >= 1)
          return waren.length ? el('div', { klasse: 'preise' }, waren.map((w) => el('span', { klasse: 'preis' }, ware(w, 1, WAREN[w].name), () => zahl(g.vorrat[w] ?? 0)))) : el('p', { klasse: 'leise' }, G.leer)
        })),
      knopf([symbol('korb'), G.holen], () => { const e = ui.tu(() => ernte(ui.s, g)); if (e.ok) ui.klang('ernte') }, { aus: () => vorratsmenge(g) < 1 })),
    rezepte(g.typ).length === 0 ? el('p', { klasse: 'leise' }, () => { const n = minutenmenge(ui, g); return `${G.ertrag}: ${n < 10 ? dezimal(n) : zahl(n)} ${WAREN[gewaehlt(g)!].name} ${T.jeMinute}` }) : null,
    bereich(() => (g.gegossen > 0 ? 1 : 0), () => (g.gegossen > 0 ? el('p', { klasse: 'zeile' }, symbol('regen'), () => G.gegossen(dauer(g.gegossen))) : null)))
}

function futter(ui: Ui, g: Gebaeude) {
  const sorten = FUTTER[g.typ]!
  return el('div', { klasse: 'karte' },
    el('div', { klasse: 'zeile weit' },
      el('div', { klasse: 'wachs' }, el('p', { klasse: 'fett' }, G.futter), el('p', { klasse: 'leise' }, () => (g.futter <= 0 ? G.futterLeer : G.futterReicht(dauer(g.futter)))), el('p', { klasse: 'zeile leise' }, G.frisst(sorten.map((w) => WAREN[w].name).join(' oder ')))),
      knopf([symbol('futter'), G.fuettern], () => { if (ui.tu(() => fuettere(ui.s, g)).ok) ui.klang('tier') }, { klasse: 'haupt', aus: () => g.futter > W.futterVorrat * 0.95 })),
    balken(() => g.futter / W.futterVorrat, G.futter))
}

function auswahl(ui: Ui, g: Gebaeude, waren: readonly WareId[]) {
  const art = bauplan(g.typ).art
  return el('div', {},
    el('h3', {}, art === 'feld' ? G.wasWaechst : art === 'tier' ? G.wasTiere : g.typ === 'steg' ? G.wasFisch : G.wasSuchen),
    el('div', { klasse: 'kacheln', merkmale: { role: 'radiogroup' } }, waren.map((w) => el('button', {
      klasse: 'kachel', merkmale: { type: 'button', role: 'radio', 'aria-checked': () => (gewaehlt(g) === w ? 'true' : 'false') },
      bei: { click: () => { waehleWare(g, w); ui.spiel.geaendert() } },
    }, ware(w), WAREN[w].name, el('span', { klasse: 'preis' }, symbol('muenze', 0.75), WAREN[w].preis)))))
}

function herstellung(ui: Ui, g: Gebaeude) {
  const liste = rezepte(g.typ)
  return el('div', { klasse: 'stapel' }, el('h3', {}, G.rezepte), liste.map((r) => {
    const an = () => !g.aus.includes(r.ergibt)
    const fehlt = () => (Object.entries(r.aus) as [WareId, number][]).some(([w, n]) => (ui.s.waren[w] ?? 0) - (ui.s.reserve[w] ?? 0) < n)
    const menge = () => { const aktive = liste.filter((x) => !g.aus.includes(x.ergibt)).length; return an() && aktive ? (ertrag(ui.s, g, ui.lage()) * 60) / aktive / gewinn(r) : 0 }
    return el('div', { klasse: 'karte zeile' },
      el('div', { klasse: 'wachs' },
        el('p', { klasse: 'zeile fett' }, ware(r.ergibt), WAREN[r.ergibt].name),
        el('p', { klasse: 'preise leise' }, (Object.entries(r.aus) as [WareId, number][]).map(([w, n]) => el('span', { klasse: 'preis' }, ware(w, 0.75), `${n} ${WAREN[w].name}`))),
        el('p', { klasse: 'leise' }, () => (!an() ? G.aus : fehlt() ? G.zutatenFehlen : `${dezimal(menge())} ${T.jeMinute}`))),
      schalter(`${WAREN[r.ergibt].name} herstellen`, an, () => { schalteRezept(g, r.ergibt); ui.spiel.geaendert() }))
  }))
}

function arbeiter(ui: Ui, g: Gebaeude) {
  const plaetze = arbeitsplaetze(g)
  const besetzt = () => ui.lage().arbeit.get(g.id) ?? 0
  return el('div', { klasse: 'karte' },
    el('div', { klasse: 'zeile weit' }, el('div', { klasse: 'wachs' }, el('p', { klasse: 'fett' }, G.arbeiter), el('p', { klasse: 'leise' }, () => G.arbeiterText(besetzt(), plaetze))), el('span', { klasse: 'leise' }, G.automatisch), schalter(G.automatisch, () => g.arbeiter === null, (an) => { setzeArbeiter(g, an ? null : besetzt()); ui.spiel.geaendert() })),
    bereich(() => (g.arbeiter === null ? 1 : 0), () => (g.arbeiter === null ? null : regler(G.arbeiter, { min: 0, max: plaetze }, () => g.arbeiter ?? besetzt(), (n) => { setzeArbeiter(g, n); ui.spiel.geaendert() }))),
    el('p', { klasse: 'leise' }, G.arbeiterBonus))
}
