import { bauplan, FUTTER } from '../data/gebaeude.ts'
import { GEBIET_IDS, HINDERNISSE, type GebietId } from '../data/gebiete.ts'
import { WAREN, type Lagerart, type WareId } from '../data/waren.ts'
import { HELFER_STUFEN, MINISPIELE, WIRTSCHAFT as W, ZEITSCHRITTE, ZUFRIEDENHEIT } from '../data/wirtschaft.ts'
import { ereignisse, type Umgebung } from './ereignisse.ts'
import { ertragsfaktor, klemme } from './formeln.ts'
import { zuwuchern } from './land.ts'
import {
  buche, ertrag, frisst, futterwert, gebaeudespeicher, gewaehlt, gewinn, grundwert, hatMarkt, kauflust, lage, passtNoch, rezepte, vonAllein, vorratswert, wohnplaetze, type Lage,
} from './produktion.ts'
import { zaehle, type Gebaeude, type Spielstand, type Warenmenge } from './stand.ts'

export type Meldung =
  | { art: 'fertig'; gebaeude: number; stufe: number }
  | { art: 'geraeumt'; gebiet: GebietId; x: number; y: number; holz: number; stein: number }
  | { art: 'gebiet'; gebiet: GebietId }
  | { art: 'haendler' } | { art: 'stoerung' } | { art: 'fund' } | { art: 'nachwuchs'; gebaeude: number; farbe: number; neu: boolean }
  | { art: 'verkauft'; muenzen: number }

function dazu(s: Spielstand, l: Lage, w: WareId, n: number): number {
  const passt = Math.min(n, passtNoch(s, l, w))
  if (passt <= 0) return 0
  buche(s, l, w, passt)
  return passt
}

const weg = (s: Spielstand, l: Lage, w: WareId, n: number) => buche(s, l, w, -n)

/** Bringt den Vorrat eines Gebäudes ins Lager, so weit Platz ist. `hoechstens` begrenzt den Münzwert. */
export function abholen(s: Spielstand, l: Lage, g: Gebaeude, hoechstens = Infinity): Warenmenge {
  const geholt: Warenmenge = {}
  let rest = hoechstens
  for (const w in g.vorrat) {
    const id = w as WareId
    const menge = Math.min(g.vorrat[id]!, rest / WAREN[id].preis)
    const n = dazu(s, l, id, menge)
    if (n <= 0) continue
    rest -= n * WAREN[id].preis
    geholt[id] = n
    g.vorrat[id]! -= n
    if (g.vorrat[id]! < 1e-6) delete g.vorrat[id]
    const art = bauplan(g.typ).art
    zaehle(s, art === 'hersteller' ? 'hergestellt' : 'geerntet', n)
    if (art === 'feld') s.zaehler[`ernte_${id}`] = (s.zaehler[`ernte_${id}`] ?? 0) + n
    if (art === 'hersteller') s.zaehler[`werk_${id}`] = (s.zaehler[`werk_${id}`] ?? 0) + n
  }
  return geholt
}

/** Füllt den Trog aus dem Lager. Selbsttätiges Füttern lässt die Reserve stehen. Ergebnis: verbrauchter Münzwert. */
export function trogFuellen(s: Spielstand, l: Lage, g: Gebaeude, reserveAchten: boolean): number {
  const jeSekunde = futterwert(g)
  if (jeSekunde <= 0) return 0
  let bedarf = Math.max(0, W.futterVorrat - g.futter) * jeSekunde
  let gegeben = 0
  for (const w of FUTTER[g.typ] ?? []) {
    if (bedarf <= 1e-9) break
    const da = (s.waren[w] ?? 0) - (reserveAchten ? s.reserve[w] ?? 0 : 0)
    const n = Math.min(Math.max(0, da), bedarf / WAREN[w].preis)
    if (n <= 0) continue
    weg(s, l, w, n)
    bedarf -= n * WAREN[w].preis
    gegeben += n * WAREN[w].preis
  }
  g.futter += gegeben / jeSekunde
  return gegeben
}

const legeRein = (g: Gebaeude, w: WareId, wert: number, stueckwert: number) => {
  const platz = gebaeudespeicher(g) - vorratswert(g)
  const n = Math.max(0, Math.min(wert, platz)) / stueckwert
  if (n > 0) g.vorrat[w] = (g.vorrat[w] ?? 0) + n
  return n
}

function erzeuge(s: Spielstand, l: Lage, dt: number, offen: boolean, selbst: { ernte: boolean; tier: boolean; tragkraft: number }) {
  const tempo = offen ? 1 : W.tempoGeschlossen
  let getragen = selbst.tragkraft * dt * tempo
  for (const g of s.gebaeude) {
    if (g.stufe < 1) continue
    const p = bauplan(g.typ)
    if (p.art === 'dienst' || p.art === 'lager' || p.art === 'zentrum' || p.art === 'wohnen') continue
    let wert = ertrag(s, g, l) * dt * tempo
    if (p.art === 'geld') { s.muenzen += wert; zaehle(s, 'eingenommen', wert); continue }

    if (p.art === 'hersteller') {
      werke(s, l, g, wert)
    } else {
      if (p.art === 'tier') {
        if (g.typ === 'pferd') { g.futter = Math.max(0, g.futter - dt * tempo); continue }
        const satt = Math.min(1, g.futter / Math.max(1e-9, dt * tempo))
        g.futter = Math.max(0, g.futter - dt * tempo)
        // Ohne Futter ruhen die Tiere, bei geschlossenem Spiel arbeiten sie halb weiter
        wert *= (satt + (1 - satt) * (offen ? 0 : W.tempoOhneFutterGeschlossen)) / (1 - W.futterAnteil)
      }
      const w = gewaehlt(g)
      if (!w) continue
      const preis = WAREN[w].preis
      const holt = p.gebiet === 'farm' ? (p.art === 'tier' ? selbst.tier : selbst.ernte) : false
      if (!offen && holt) {
        // Bei großen Zeitschritten kommen die Helfer mehrmals vorbei, der Vorrat läuft also nicht über
        const n = dazu(s, l, w, wert / preis)
        zaehle(s, 'geerntet', n)
        if (p.art === 'feld') s.zaehler[`ernte_${w}`] = (s.zaehler[`ernte_${w}`] ?? 0) + n
        wert -= n * preis
      }
      if (wert > 0) legeRein(g, w, wert, preis)
    }
    // Pferde und Esel holen aus Wald, See und Bergen
    if (p.gebiet !== 'farm' && p.gebiet !== 'dorf' && getragen > 0) {
      const vorher = getragen
      const geholt = abholen(s, l, g, getragen)
      for (const w in geholt) getragen -= geholt[w as WareId]! * WAREN[w as WareId].preis
      if (getragen > vorher) getragen = vorher
    }
  }
}

/** Werkstatt: verteilt ihre Zeit auf alle eingeschalteten Rezepte, für die Zutaten da sind. */
function werke(s: Spielstand, l: Lage, g: Gebaeude, wert: number) {
  let offen = rezepte(g.typ).filter((r) => !g.aus.includes(r.ergibt))
  let rest = Math.min(wert, gebaeudespeicher(g) - vorratswert(g))
  for (let runde = 0; runde < 3 && offen.length > 0 && rest > 1e-9; runde++) {
    const anteil = rest / offen.length
    const weiter: typeof offen = []
    for (const r of offen) {
      const aus = Object.entries(r.aus) as [WareId, number][]
      let n = anteil / gewinn(r)
      for (const [w, je] of aus) n = Math.min(n, Math.max(0, (s.waren[w] ?? 0) - (s.reserve[w] ?? 0)) / je)
      if (n <= 0) continue
      for (const [w, je] of aus) weg(s, l, w, n * je)
      const wertvoll = n * gewinn(r)
      g.vorrat[r.ergibt] = (g.vorrat[r.ergibt] ?? 0) + n
      rest -= wertvoll
      if (wertvoll > anteil * 0.999) weiter.push(r)
    }
    offen = weiter
  }
}

function verkaufe(s: Spielstand, l: Lage, dt: number, offen: boolean) {
  const tempo = offen ? 1 : W.tempoGeschlossen
  s.kaufkraft += (l.kaufkraft / 60) * dt * tempo
  if (hatMarkt(s)) {
    const anteil = 1 - Math.exp((-dt * tempo) / W.verkaufsdauer)
    const angebot: { w: WareId; wert: number; je: number; lust: number }[] = []
    let summe = 0
    for (const w in s.waren) {
      const id = w as WareId
      if (!vonAllein(s, id)) continue
      const frei = s.waren[id]! - Math.max(s.reserve[id] ?? 0, Math.min(l.eigenbedarf[id] ?? 0, l.platz[WAREN[id].lager] * 0.2))
      if (frei <= 0) continue
      const preis = s.preise[id] ?? 1
      const lust = kauflust(preis, l.zufrieden)
      if (lust <= 0) continue
      const je = WAREN[id].preis * preis
      const wert = frei * je * anteil
      angebot.push({ w: id, wert, je, lust })
      summe += wert
    }
    const budget = s.kaufkraft
    let ein = 0
    for (const a of angebot) {
      const zahlt = Math.min(a.wert, budget * a.lust * (a.wert / summe))
      const n = zahlt / a.je
      weg(s, l, a.w, n)
      ein += zahlt
      s.zuletztVerkauft[a.w] = ZUFRIEDENHEIT.vielfaltDauer
      zaehle(s, 'verkauft', n)
    }
    s.kaufkraft -= ein
    s.muenzen += ein
    zaehle(s, 'eingenommen', ein)
  }
  s.kaufkraft = Math.min(s.kaufkraft, (l.kaufkraft / 60) * W.kaufkraftSpeicher)
  const steuern = (l.lohn / 60) * s.steuer * dt * tempo
  s.muenzen += steuern
  zaehle(s, 'eingenommen', steuern)
}

function baue(s: Spielstand, dt: number, melde: (m: Meldung) => void) {
  for (const g of s.gebaeude) {
    if (!g.bau) continue
    g.bau.rest -= dt
    if (g.bau.rest > 1e-6) continue
    g.bau = null
    g.stufe++
    if (g.stufe === 1 && frisst(g.typ)) g.futter = W.giessDauer
    zaehle(s, 'gebaut')
    if (g.typ === 'farmhaus') for (const gebiet of GEBIET_IDS) if (s.offen[gebiet]) zuwuchern(s, gebiet)
    melde({ art: 'fertig', gebaeude: g.id, stufe: g.stufe })
  }
  for (const gebiet of GEBIET_IDS) {
    const r = s.reparatur[gebiet]
    if (r && (r.rest -= dt) <= 1e-6) {
      delete s.reparatur[gebiet]
      s.offen[gebiet] = true
      zuwuchern(s, gebiet)
      melde({ art: 'gebiet', gebiet })
    }
    let hand = 0
    for (const h of [...s.hindernisse[gebiet]]) {
      if (h.rest === null) continue
      if (hand++ >= W.raeumenZugleich) break
      h.rest -= dt
      if (h.rest > 0) continue
      s.hindernisse[gebiet].splice(s.hindernisse[gebiet].indexOf(h), 1)
      const { holz, stein } = HINDERNISSE[h.art]
      if (holz) s.waren.holz = (s.waren.holz ?? 0) + holz
      if (stein) s.waren.stein = (s.waren.stein ?? 0) + stein
      zaehle(s, 'geraeumt')
      melde({ art: 'geraeumt', gebiet, x: h.x, y: h.y, holz, stein })
    }
  }
}

function helferrunden(s: Spielstand, l: Lage, dt: number) {
  const runde = (h: { stufe: number; uhr: number }, tu: () => void) => {
    if (h.stufe === 0) return
    h.uhr += dt
    if (h.uhr < HELFER_STUFEN[h.stufe - 1]!.abstand) return
    h.uhr = 0
    tu()
  }
  runde(s.helfer.ernte, () => { for (const g of s.gebaeude) if (g.stufe > 0 && bauplan(g.typ).gebiet === 'farm' && bauplan(g.typ).art !== 'tier') abholen(s, l, g) })
  runde(s.helfer.tier, () => { for (const g of s.gebaeude) if (g.stufe > 0 && bauplan(g.typ).art === 'tier') { abholen(s, l, g); trogFuellen(s, l, g, true) } })
}

function bewohnerZiehenEin(s: Spielstand, dt: number) {
  const plaetze = wohnplaetze(s)
  // Wird ein Haus abgerissen, rücken alle zusammen, niemand zieht weg
  if (s.bewohner >= plaetze) { s.einzug = 0; return }
  s.einzug += dt
  const n = Math.min(plaetze - s.bewohner, Math.floor(s.einzug / W.einzugSekunden))
  s.bewohner += n
  s.einzug -= n * W.einzugSekunden
}

const tragkraft = (s: Spielstand) => s.gebaeude.reduce((a, g) => a + (g.typ === 'pferd' && g.futter > 0 ? (W.traglast * ertragsfaktor(g.stufe) * (g.bau ? W.tempoImAusbau : 1)) / 60 : 0), 0)

/** Wann als Nächstes etwas fertig wird, damit kein Schritt darüber hinweg geht. */
function bisZumNaechsten(s: Spielstand): number {
  let t = Infinity
  for (const g of s.gebaeude) if (g.bau) t = Math.min(t, g.bau.rest)
  for (const r of Object.values(s.reparatur)) t = Math.min(t, r.rest)
  return Math.max(0.01, t)
}

export interface Ablauf { offen: boolean; umgebung?: Umgebung; melde?: (m: Meldung) => void }

/**
 * Lässt Zeit vergehen. Bei offenem Spiel in feinen Schritten, bei geschlossenem in wenigen großen,
 * die genau dort enden, wo ein Bau fertig wird.
 */
export function vergehe(s: Spielstand, sekunden: number, { offen, umgebung, melde = () => {} }: Ablauf) {
  let rest = Math.max(0, sekunden)
  const schritt = offen ? ZEITSCHRITTE.offen : Math.max(ZEITSCHRITTE.geschlossen, rest / ZEITSCHRITTE.hoechstens)
  while (rest > 1e-9) {
    const dt = Math.min(rest, schritt, bisZumNaechsten(s))
    rest -= dt
    const l = lage(s)
    if (offen) helferrunden(s, l, dt)
    erzeuge(s, l, dt, offen, { ernte: s.helfer.ernte.stufe > 0, tier: s.helfer.tier.stufe > 0, tragkraft: tragkraft(s) })
    if (!offen) {
      if (s.helfer.ernte.stufe > 0) for (const g of s.gebaeude) if (bauplan(g.typ).gebiet === 'farm' && bauplan(g.typ).art !== 'tier') abholen(s, l, g)
      if (s.helfer.tier.stufe > 0) for (const g of s.gebaeude) if (bauplan(g.typ).art === 'tier') { abholen(s, l, g); trogFuellen(s, l, g, true) }
    }
    verkaufe(s, l, dt, offen)
    baue(s, dt, melde)
    bewohnerZiehenEin(s, dt)

    for (const g of s.gebaeude) if (g.gegossen > 0) g.gegossen = Math.max(0, g.gegossen - dt)
    s.ernteBonus = Math.max(0, s.ernteBonus - dt)
    for (const w in s.zuletztVerkauft) {
      const n = s.zuletztVerkauft[w as WareId]! - dt * (offen ? 1 : W.tempoGeschlossen)
      if (n > 0) s.zuletztVerkauft[w as WareId] = n
      else delete s.zuletztVerkauft[w as WareId]
    }
    for (const m of Object.values(s.minispiele)) {
      if (m.ermuedung === 0) { m.uhr = 0; continue }
      m.uhr += dt
      const n = Math.min(m.ermuedung, Math.floor(m.uhr / MINISPIELE.erholung))
      m.ermuedung -= n
      m.uhr -= n * MINISPIELE.erholung
    }
    for (const j of s.nachwuchs) j.alter += dt
    if (offen) { s.spielzeit += dt; ereignisse(s, dt, melde, umgebung) }
  }
}

export interface Rueckkehr { sekunden: number; muenzen: number; waren: Warenmenge; fertig: { gebaeude: number; stufe: number }[]; gebiete: GebietId[]; vollesLager: Lagerart[] }

/** Holt die Zeit nach, in der das Spiel zu war. Eine rückwärts gestellte Uhr zählt als 0 Sekunden. */
export function kehreZurueck(s: Spielstand, jetzt: number): Rueckkehr {
  const sekunden = Math.max(0, (jetzt - s.zeit) / 1000)
  const vorher = { muenzen: s.muenzen, waren: { ...s.waren } }
  const bericht: Rueckkehr = { sekunden, muenzen: 0, waren: {}, fertig: [], gebiete: [], vollesLager: [] }
  vergehe(s, sekunden, {
    offen: false,
    melde: (m) => {
      if (m.art === 'fertig') bericht.fertig.push({ gebaeude: m.gebaeude, stufe: m.stufe })
      if (m.art === 'gebiet') bericht.gebiete.push(m.gebiet)
    },
  })
  s.zeit = jetzt
  bericht.muenzen = Math.floor(s.muenzen - vorher.muenzen)
  for (const w in s.waren) {
    const n = Math.floor(s.waren[w as WareId]! - (vorher.waren[w as WareId] ?? 0))
    if (n > 0) bericht.waren[w as WareId] = n
  }
  const l = lage(s)
  bericht.vollesLager = (['scheune', 'keller', 'holzlager'] as const).filter((a) => l.voll[a] >= l.platz[a] - 1)
  return bericht
}

/** Anteil, zu dem ein Lager gefüllt ist */
export const fuellung = (l: Lage, art: Lagerart) => klemme(l.voll[art] / Math.max(1, l.platz[art]), 0, 1)
/** Grundertrag je Minute, für die Anzeige im Baumenü */
export const anzeigewert = (g: Gebaeude) => grundwert(g)
