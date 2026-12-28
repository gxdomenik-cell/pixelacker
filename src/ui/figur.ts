import { BUEHNE, buehnenbild } from '../art/buehne.ts'
import { figurbild } from '../art/figur/figurbild.ts'
import { BILDER, type Haltung } from '../art/figur/gestalt.ts'
import { Pixelbild } from '../art/pixelbild.ts'
import { besitzt, friseur } from '../core/aktionen.ts'
import { zufallsfigur } from '../core/bewohner.ts'
import type { Aussehen, Gesicht, Koerperbau, Koerpertyp } from '../core/figur.ts'
import { kopie } from '../core/stand.ts'
import { FARBEN } from '../data/farben.ts'
import { AUGENTOENE, DORFNAMEN, FARMNAMEN, GESICHT, GESICHT_NAMEN, GRUNDLAGEN, HAARTOENE, HAUTTOENE, KOERPERTYPEN, REGLER, REGLERWEITE, VORNAMEN } from '../data/figur.ts'
import { BAERTE, BART_IDS, FRISUREN, FRISUR_IDS, FRISURGRUPPEN, gruppeVon, type Frisurgruppe } from '../data/frisuren.ts'
import { KLEIDUNG, KLEIDUNG_IDS, STOFFFARBEN, teile, type Teil } from '../data/kleidung.ts'
import { TEXTE as T } from '../data/texte.ts'
import { WIRTSCHAFT as W } from '../data/wirtschaft.ts'
import { bild, leinwand, symbol } from './bild.ts'
import { bereich, el, knopf, mitSammler, regler, reiter, type Kind } from './dom.ts'
import { trennbar, zahl } from './format.ts'
import { dialog, fenster } from './tafel.ts'
import type { Ui } from './ui.ts'

const F = T.figur
type Seite = keyof typeof F.reiter
type Namen = { figur: string; farm: string; dorf: string }

/** Ausschnitt der großen Figur je Kleidungsteil: x, y, Breite, Höhe */
const AUSSCHNITT: Record<Teil, readonly [number, number, number, number]> = { oberteil: [36, 86, 120, 120], hose: [36, 160, 120, 145], schuhe: [46, 236, 100, 80] }
const ausschnitt = (b: Pixelbild, [x, y, w, h]: readonly [number, number, number, number]) => {
  const z = new Pixelbild(w, h)
  for (let i = 0; i < h; i++) { const a = ((y + i) * b.breite + x) * 4; z.daten.set(b.daten.subarray(a, a + w * 4), i * w * 4) }
  return z
}
const mitTeil = (a: Aussehen, id: string): Aussehen => ({ ...a, outfit: { ...a.outfit, [KLEIDUNG[id]!.teil]: id } })
export const kleidungsbild = (a: Aussehen, id: string) => { const neu = mitTeil(a, id); return bild(`kleid:${JSON.stringify(neu)}:${id}`, () => ausschnitt(figurbild(neu, 1, 'steht', 0), AUSSCHNITT[KLEIDUNG[id]!.teil])) }
const gesichtsbild = (a: Aussehen) => bild(`g:${JSON.stringify([a.grundlage, a.gesicht, a.haut, a.haarfarbe, a.augenfarbe, a.frisur, a.bart, a.outfit.oberteil, a.outfit.oberteilFarbe])}`, () => figurbild(a, 1, 'steht', 0, false, 'gesicht'), { knapp: false, klasse: 'kopf' })

const waehle = <X>(l: readonly X[]): X => l[Math.floor(Math.random() * l.length)]!

/**
 * Charaktererstellung. `neu` beim ersten Start mit allem, `friseur` gegen Münzen für Körper und Haare,
 * `figur` jederzeit für Kleidung, Outfits und Namen.
 */
export function figurwahl(ui: Ui, art: 'neu' | 'figur' | 'friseur'): Promise<boolean> {
  return new Promise((fertig) => {
    const s = ui.s
    let a = kopie(s.figur)
    let namen: Namen = { ...s.namen }
    const anfang = JSON.stringify([a, namen])
    const verlauf: string[] = []
    let letzte = { was: '', t: 0 }
    const seiten: Seite[] = art === 'neu' ? ['koerper', 'gesicht', 'haare', 'bart', 'kleidung', 'namen'] : art === 'friseur' ? ['haare', 'bart', 'gesicht', 'koerper', 'kleidung'] : ['kleidung', 'plaetze', 'namen']
    let seite = seiten[0]!
    let merkmal: keyof Gesicht | 'augenfarbe' = 'form'
    let teil: Teil = 'oberteil'
    let gruppe: Frisurgruppe = gruppeVon(a.frisur)
    let haarseite: 'frisuren' | 'farbe' = 'frisuren'
    let richtung = 1
    let haltung: Haltung = 'steht'
    let bildnr = 0
    const auffrischer: (() => void)[] = []
    const frisch = () => { for (const f of [...auffrischer]) f() }

    /** Merkt sich den Stand davor. Ziehen an einem Regler zählt als ein Schritt. */
    const merke = (was: string) => {
      const jetzt = Date.now()
      if (was !== letzte.was || jetzt - letzte.t > 700 || !was) { verlauf.push(JSON.stringify([a, namen])); if (verlauf.length > 60) verlauf.shift() }
      letzte = { was, t: jetzt }
    }
    const aendere = (neu: Aussehen, was = '') => { merke(was); a = neu; zeichneBald(); frisch() }

    // ------------------------------------------------ Bühne
    const leinen = el('canvas', { klasse: 'pixel buehne-figur', merkmale: { role: 'img', 'aria-label': F.buehne } })
    leinen.height = BUEHNE.hoehe
    let hinten: HTMLCanvasElement | null = null
    const rahmen = el('div', { klasse: 'buehne' }, leinen)
    const nah = () => seite === 'gesicht' || seite === 'haare' || seite === 'bart'
    const gemalt = new Map<string, HTMLCanvasElement>()
    let kennung = ''
    const zeichne = () => {
      const x = leinen.getContext('2d')!
      const jetzt = JSON.stringify(a)
      if (jetzt !== kennung) { gemalt.clear(); kennung = jetzt }
      const k = nah() ? `g${richtung}${bildnr % BILDER.steht}` : `${richtung}${haltung}${bildnr}`
      let f = gemalt.get(k)
      if (!f) { f = leinwand(nah() ? figurbild(a, richtung, 'steht', bildnr % BILDER.steht, false, 'gesicht') : figurbild(a, richtung, haltung, bildnr)); gemalt.set(k, f) }
      const mitte = leinen.width / 2 - f.width / 2
      if (!hinten) return
      if (nah()) {
        // Nahaufnahme: Die Kulisse rutscht tiefer, die Schultern stehen auf dem unteren Rand
        x.fillStyle = FARBEN.blauHell
        x.fillRect(0, 0, leinen.width, 90)
        x.drawImage(hinten, 0, 90)
        x.drawImage(f, mitte, BUEHNE.hoehe - f.height + 4)
      } else { x.drawImage(hinten, 0, 0); x.drawImage(f, mitte, BUEHNE.boden - f.height + 6) }
    }
    let bald = 0
    const zeichneBald = () => { cancelAnimationFrame(bald); bald = requestAnimationFrame(zeichne) }
    /** Ganze Gerätepunkte je Bildpunkt, so groß wie es hineinpasst. Die Bewegungsknöpfe stehen hochkant unter den Füßen und quer über dem Kopf. */
    const passeAn = () => {
      const dpr = window.devicePixelRatio || 1
      const r = rahmen.getBoundingClientRect()
      if (!r.width) return
      const leiste = nah() ? null : rahmen.querySelector<HTMLElement>('.haltungen')
      const knoepfe = leiste ? leiste.offsetHeight + 6 : 0
      const untenKnoepfe = leiste && leiste.offsetTop > r.height / 2
      const n = Math.max(1, Math.floor(Math.min(((r.height - knoepfe) * dpr) / (nah() ? 200 : 318), (r.width * dpr) / 190)))
      const breite = Math.ceil((r.width * dpr) / n / 2) * 2
      if (leinen.width !== breite || !hinten) { leinen.width = breite; hinten = leinwand(buehnenbild(breite)) }
      leinen.style.width = `${(breite * n) / dpr}px`
      leinen.style.height = `${(BUEHNE.hoehe * n) / dpr}px`
      leinen.style.bottom = `${untenKnoepfe ? Math.round((knoepfe - ((BUEHNE.hoehe - BUEHNE.boden - 8) * n) / dpr) * dpr) / dpr : 0}px`
      zeichne()
    }
    const takt = setInterval(() => { bildnr = (bildnr + 1) % BILDER[nah() ? 'steht' : haltung]; zeichneBald() }, 130)
    const langsam = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (langsam) clearInterval(takt)
    const drehe = (um: number) => { richtung = (richtung + um + 8) % 8; zeichneBald() }
    let zug: { x: number; r: number } | null = null
    rahmen.addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest('button')) return; zug = { x: e.clientX, r: richtung }; rahmen.setPointerCapture(e.pointerId) })
    rahmen.addEventListener('pointermove', (e) => { if (!zug) return; const r = (((zug.r + Math.round((e.clientX - zug.x) / 34)) % 8) + 8) % 8; if (r !== richtung) { richtung = r; zeichneBald() } })
    for (const ende of ['pointerup', 'pointercancel'] as const) rahmen.addEventListener(ende, () => { zug = null })
    rahmen.append(
      knopf(symbol('links'), () => drehe(-1), { klasse: 'rund dreh links', name: F.drehen.links }), knopf(symbol('rechts'), () => drehe(1), { klasse: 'rund dreh rechts', name: F.drehen.rechts }))

    // ------------------------------------------------ Bausteine
    const kachel = (inhalt: Kind, an: () => boolean, tu: () => void, name?: string, zu = false) => el('button', { klasse: 'kachel', merkmale: { type: 'button', role: 'radio', 'aria-checked': () => (an() ? 'true' : 'false'), ...(name ? { 'aria-label': name } : {}), ...(zu ? { 'aria-disabled': 'true' } : {}) }, bei: { click: tu } }, inhalt)
    const farben = (name: string, toene: readonly string[], lies: () => number, setze: (n: number) => void) => el('div', {}, el('h3', {}, name), el('div', { klasse: 'farben', merkmale: { role: 'radiogroup', 'aria-label': name } }, toene.map((t, i) => el('button', { klasse: 'farbe', stil: { '--ton': t }, merkmale: { type: 'button', role: 'radio', 'aria-label': `${name}, ${F.ton(i + 1)}`, 'aria-checked': () => (lies() === i ? 'true' : 'false') }, bei: { click: () => setze(i) } }))))
    const chips = <X extends string>(name: string, liste: readonly { id: X; text: string }[], lies: () => X, setze: (x: X) => void) => reiter(name, liste, lies, (x) => { setze(x); frisch() })

    const namensfeld = (feld: keyof Namen, beschriftung: string, vorschlaege: () => readonly string[]) => el('div', { klasse: 'zeile' },
      el('label', { klasse: 'feld wachs' }, beschriftung, (() => {
        const e = el('input', { merkmale: { type: 'text', maxlength: 20, autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'done', 'data-name': feld }, bei: { input: () => { merke(`name${feld}`); namen = { ...namen, [feld]: e.value } } } })
        mitSammler(auffrischer, () => {}); auffrischer.push(() => { if (e.value !== namen[feld]) e.value = namen[feld] })
        e.value = namen[feld]
        return e
      })()),
      knopf(symbol('wuerfel'), () => { merke(''); namen = { ...namen, [feld]: waehle(vorschlaege()) }; frisch() }, { klasse: 'rund', name: `${beschriftung}: ${F.vorschlag}` }))

    const seiteninhalt: Record<Seite, () => Kind> = {
      namen: () => el('div', { klasse: 'stapel' }, namensfeld('figur', F.name, () => VORNAMEN[a.grundlage]), namensfeld('farm', F.farm, () => FARMNAMEN), namensfeld('dorf', F.dorf, () => DORFNAMEN)),
      koerper: () => el('div', { klasse: 'stapel' },
        el('div', { klasse: 'zeile', merkmale: { role: 'radiogroup', 'aria-label': F.grundlage } }, (Object.keys(GRUNDLAGEN) as Aussehen['grundlage'][]).map((g) => el('button', { klasse: 'knopf wachs', merkmale: { type: 'button', role: 'radio', 'aria-checked': () => (a.grundlage === g ? 'true' : 'false'), 'aria-pressed': () => (a.grundlage === g ? 'true' : 'false') }, bei: { click: () => { if (a.grundlage !== g) aendere({ ...a, grundlage: g }) } } }, GRUNDLAGEN[g]))),
        farben(F.haut, HAUTTOENE, () => a.haut, (haut) => aendere({ ...a, haut })),
        el('h3', {}, F.typ),
        bereich(() => a.grundlage + a.haut, () => el('div', { klasse: 'kacheln', merkmale: { role: 'radiogroup', 'aria-label': F.typ } }, (Object.keys(KOERPERTYPEN) as Koerpertyp[]).map((typ) => { const probe: Aussehen = { ...a, typ, koerper: Object.fromEntries(Object.keys(a.koerper).map((k) => [k, 0])) as unknown as Koerperbau }; return kachel([bild(`typ:${JSON.stringify(probe)}`, () => figurbild(probe, 1, 'steht', 0, true), { faktor: 1 }), trennbar(KOERPERTYPEN[typ])], () => a.typ === typ, () => aendere({ ...a, typ })) }))),
        el('h3', {}, F.feinheiten),
        bereich(() => a.grundlage, () => (Object.keys(REGLER) as (keyof Koerperbau)[]).filter((k) => k !== 'oberweite' || a.grundlage === 'frau').map((k) => el('label', { klasse: 'reglerzeile' }, el('span', {}, REGLER[k]), regler(REGLER[k], { min: -REGLERWEITE, max: REGLERWEITE }, () => a.koerper[k], (n) => aendere({ ...a, koerper: { ...a.koerper, [k]: n } }, k), (n) => `${n > 0 ? '+' : ''}${n}`))))),
      gesicht: () => [
        chips(F.reiter.gesicht, [...(Object.keys(GESICHT) as (keyof Gesicht)[]).map((id) => ({ id, text: GESICHT_NAMEN[id] })), { id: 'augenfarbe' as const, text: F.augenfarbe }], () => merkmal, (m) => { merkmal = m }),
        bereich(() => merkmal, () => { const m = merkmal; return m === 'augenfarbe' ? farben(F.augenfarbe, AUGENTOENE, () => a.augenfarbe, (augenfarbe) => aendere({ ...a, augenfarbe })) : el('div', { klasse: 'kacheln gesichter', merkmale: { role: 'radiogroup', 'aria-label': GESICHT_NAMEN[m] } }, GESICHT[m].map((name, i) => kachel([gesichtsbild({ ...a, gesicht: { ...a.gesicht, [m]: i } }), trennbar(name)], () => a.gesicht[m] === i, () => aendere({ ...a, gesicht: { ...a.gesicht, [m]: i } })))) })],
      haare: () => [
        chips(F.reiter.haare, [{ id: 'frisuren', text: F.frisuren }, { id: 'farbe', text: F.haarfarbe }] as const, () => haarseite, (h) => { haarseite = h }),
        bereich(() => haarseite, () => (haarseite === 'farbe' ? farben(F.haarfarbe, HAARTOENE, () => a.haarfarbe, (haarfarbe) => aendere({ ...a, haarfarbe })) : [
          chips(F.frisuren, (Object.keys(FRISURGRUPPEN) as Frisurgruppe[]).map((id) => ({ id, text: FRISURGRUPPEN[id] })), () => gruppe, (g) => { gruppe = g }),
          bereich(() => gruppe, () => el('div', { klasse: 'kacheln gesichter', merkmale: { role: 'radiogroup', 'aria-label': F.frisuren } }, FRISUR_IDS.filter((f) => gruppeVon(f) === gruppe).map((f) => kachel([gesichtsbild({ ...a, frisur: f, bart: '' }), trennbar(FRISUREN[f]!.name)], () => a.frisur === f, () => aendere({ ...a, frisur: f }))))) ]))],
      bart: () => el('div', { klasse: 'kacheln gesichter', merkmale: { role: 'radiogroup', 'aria-label': F.reiter.bart } }, ['', ...BART_IDS].map((b) => kachel([gesichtsbild({ ...a, bart: b }), trennbar(b ? BAERTE[b]!.name : F.ohneBart)], () => a.bart === b, () => aendere({ ...a, bart: b })))),
      kleidung: () => [
        art === 'figur' ? el('p', { klasse: 'leise' }, F.friseurHinweis) : null,
        chips(F.reiter.kleidung, [{ id: 'oberteil', text: F.oberteil }, { id: 'hose', text: F.hose }, { id: 'schuhe', text: F.schuhe }] as const, () => teil, (t) => { teil = t }),
        bereich(() => teil, () => {
          const t = teil
          const feld = `${t === 'schuhe' ? 'schuh' : t}Farbe` as 'oberteilFarbe' | 'hoseFarbe' | 'schuhFarbe'
          const liste = [...teile(t)].sort((x, y) => Number(besitzt(s, y)) - Number(besitzt(s, x)))
          return el('div', { klasse: 'stapel' },
            el('div', { klasse: 'kacheln kleider', merkmale: { role: 'radiogroup', 'aria-label': F[t] } }, liste.map((id) => { const hat = besitzt(s, id); return kachel([el('span', { klasse: 'kleidplatz' }, kleidungsbild(a, id), hat ? null : symbol('schloss')), trennbar(KLEIDUNG[id]!.name)], () => a.outfit[t] === id, () => { if (hat) aendere(mitTeil(a, id)); else ui.melde(`${KLEIDUNG[id]!.name}: ${F.gesperrt[KLEIDUNG[id]!.quelle as keyof typeof F.gesperrt]}`, symbol('schloss')) }, undefined, !hat) })),
            farben(F.farbe, STOFFFARBEN, () => a.outfit[feld], (n) => aendere({ ...a, outfit: { ...a.outfit, [feld]: n } })))
        })],
      plaetze: () => el('div', { klasse: 'stapel' }, el('p', { klasse: 'leise' }, F.plaetzeText), bereich(() => JSON.stringify(s.outfits) + a.haut, () => el('div', { klasse: 'angebote' }, Array.from({ length: 6 }, (_, i) => {
        const o = s.outfits[i] ?? null
        return el('div', { klasse: 'karte zeile' }, el('div', { klasse: 'platzbild' }, o ? bild(`platz:${JSON.stringify({ ...a, outfit: o })}`, () => figurbild({ ...a, outfit: o }, 1, 'steht', 0, true), { faktor: 1 }) : null),
          el('div', { klasse: 'wachs' }, el('p', { klasse: 'fett' }, F.platz(i + 1)), o ? knopf(F.anziehen, () => aendere({ ...a, outfit: kopie(o) }), { klasse: 'breit haupt', name: `${F.platz(i + 1)}: ${F.anziehen}` }) : el('p', { klasse: 'leise' }, F.platzLeer), knopf(F.merken, () => { s.outfits[i] = kopie(a.outfit); ui.spiel.geaendert(); frisch() }, { klasse: 'breit', name: `${F.platz(i + 1)}: ${F.merken}` })))
      })))),
    }

    // ------------------------------------------------ Knöpfe unten
    const zufall = () => {
      merke('')
      const z = Math.random
      const eigene = (['oberteil', 'hose', 'schuhe'] as const).map((t) => KLEIDUNG_IDS.filter((i) => KLEIDUNG[i]!.teil === t && besitzt(s, i))) as [string[], string[], string[]]
      const neu = zufallsfigur(z, eigene, seite === 'koerper' && art === 'neu' ? undefined : a.grundlage)
      if (seite === 'namen') namen = { figur: waehle(VORNAMEN[a.grundlage]), farm: waehle(FARMNAMEN), dorf: waehle(DORFNAMEN) }
      else if (seite === 'kleidung' || seite === 'plaetze') a = { ...a, outfit: neu.outfit }
      else if (seite === 'gesicht') a = { ...a, gesicht: neu.gesicht, augenfarbe: neu.augenfarbe }
      else if (seite === 'haare') { a = { ...a, frisur: waehle(FRISUR_IDS), haarfarbe: neu.haarfarbe }; gruppe = gruppeVon(a.frisur) } else if (seite === 'bart') a = { ...a, bart: waehle(BART_IDS) }
      else a = art === 'neu' ? neu : { ...a, typ: neu.typ, koerper: neu.koerper, haut: neu.haut }
      zeichneBald()
      frisch()
    }
    const rueck = () => { const alt = verlauf.pop(); if (!alt) return; [a, namen] = JSON.parse(alt) as [Aussehen, Namen]; letzte = { was: '', t: 0 }; zeichneBald(); frisch() }
    const neuerLook = () => JSON.stringify({ ...a, outfit: 0 }) !== JSON.stringify({ ...s.figur, outfit: 0 })
    const zu = (ok: boolean) => { clearInterval(takt); cancelAnimationFrame(bald); beob.disconnect(); f.zu(); fertig(ok) }
    const ende = () => {
      const sauber = Object.fromEntries(Object.entries(namen).map(([k, v]) => [k, v.trim().replace(/\s+/g, ' ')])) as unknown as Namen
      if (!sauber.figur || !sauber.farm || !sauber.dorf) { ui.melde(F.namenFehlen, symbol('kreuz')); if (seiten.includes('namen')) { seite = 'namen'; frisch(); passeAn() } return }
      if (art === 'neu') s.figur = kopie(a)
      else { const e = friseur(s, art === 'figur' ? { ...s.figur, outfit: a.outfit } : a); if (!e.ok) { ui.spiel.melde('abgelehnt', e.grund); return } }
      s.namen = sauber
      ui.spiel.geaendert()
      ui.klang('erfolg')
      zu(true)
    }
    const abbruch = () => {
      if (art === 'neu') return
      if (JSON.stringify([a, namen]) === anfang) { zu(false); return }
      void dialog({ titel: F.verwerfen, inhalt: null, esc: 0, knoepfe: [{ text: T.abbrechen }, { text: F.verwerfenJa, klasse: 'haupt', tu: () => zu(false) }] })
    }

    const inhalt = mitSammler(auffrischer, () => el('div', { klasse: 'figurwahl' },
      rahmen,
      el('div', { klasse: 'figur-rechts' },
        el('header', { klasse: 'tafel-kopf' }, el('h2', {}, art === 'neu' ? F.titelNeu : art === 'friseur' ? F.titelFriseur : F.titel), art === 'neu' ? null : knopf(symbol('kreuz'), abbruch, { klasse: 'rund zu', name: T.schliessen })),
        reiter(F.titel, seiten.map((id) => ({ id, text: F.reiter[id] })), () => seite, (x) => { seite = x; bildnr = 0; frisch(); passeAn(); zeichneBald() }),
        bereich(() => seite, () => el('div', { klasse: 'figur-seite', merkmale: { role: 'tabpanel' } }, seiteninhalt[seite]())),
        el('footer', { klasse: 'figur-fuss' },
          knopf([symbol('wuerfel'), F.zufall], zufall), knopf([symbol('links'), el('span', { klasse: 'schmal-weg' }, F.rueckgaengig)], rueck, { aus: () => verlauf.length === 0, name: F.rueckgaengig }),
          knopf(() => (art === 'friseur' && neuerLook() ? `${F.fertig} · ${zahl(W.friseurPreis)}` : F.fertig), ende, { klasse: 'haupt' })))))
    const wechsler = el('div', { klasse: 'haltungen', merkmale: { role: 'group', 'aria-label': F.haltungGruppe } }, mitSammler(auffrischer, () => (Object.keys(F.haltung) as Haltung[]).map((h) => knopf(F.haltung[h], () => { haltung = h; bildnr = 0; zeichneBald(); frisch() }, { gedrueckt: () => haltung === h, klasse: 'klein' }))))
    rahmen.append(wechsler)
    auffrischer.push(() => { wechsler.hidden = nah() })
    const f = fenster('vollbild', art === 'neu' ? F.titelNeu : F.titel, inhalt, abbruch)
    const beob = new ResizeObserver(() => passeAn())
    beob.observe(rahmen)
    passeAn()
    frisch()
  })
}
