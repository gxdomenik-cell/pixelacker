import type { Ergebnis, Grund } from './core/aktionen.ts'
import { kehreZurueck, vergehe, type Meldung, type Rueckkehr } from './core/ablauf.ts'
import { jahreszeitVon, tageszeitVon, type Umgebung } from './core/ereignisse.ts'
import { farmhausStufe, rasterGroesse } from './core/land.ts'
import { pruefeTagesziele } from './core/belohnung.ts'
import { neuerStand, type Spielstand } from './core/stand.ts'
import type { Jahreszeit } from './data/album.ts'
import type { GebietId } from './data/gebiete.ts'
import { ladeEinstellungen, sichereEinstellungen, type Einstellungen } from './save/einstellungen.ts'
import { Speicher } from './save/speicher.ts'

/** Was zwischen Regeln, Karte und Menüs hin- und hergemeldet wird. */
export interface Nachrichten {
  /** Etwas aus den Regeln: fertig gebaut, Händler da … */
  meldung: Meldung
  /** Eine Aktion hat geklappt, Karte und Menüs zeigen den neuen Stand */
  geaendert: undefined
  /** Eine Aktion ging nicht */
  abgelehnt: Grund
  ort: GebietId
  einstellungen: Einstellungen
  zurueck: Rueckkehr
  stand: undefined
  speicherfehler: undefined
  gesperrt: undefined
}
type Hoerer<K extends keyof Nachrichten> = (n: Nachrichten[K]) => void

const SPEICHERN_ALLE = 10_000
/** Länger als das ohne Rechenschritt heißt: Das Gerät hat geschlafen, es gelten die Regeln für das geschlossene Spiel. */
const GESCHLAFEN = 5_000
/** So lange muss man weg gewesen sein, damit die Rückkehrtafel erscheint */
const TAFEL_AB = 60

/** Hält den Spielstand, lässt die Zeit laufen und speichert. Kennt weder Karte noch Menüs. */
export class Spiel {
  s: Spielstand
  ort: GebietId = 'farm'
  readonly speicher = new Speicher()
  einstellungen = ladeEinstellungen()
  /** Nur für Tests und Vorschau: feste Uhrzeit oder Jahreszeit */
  vorgabe: { stunde?: number; jahreszeit?: Jahreszeit } = {}
  private hoerer = new Map<string, Set<(n: never) => void>>()
  private gespeichert = 0
  private bald: ReturnType<typeof setTimeout> | null = null
  private angehalten = false
  /** Was während der Abwesenheit passiert ist, bis es jemand gezeigt hat. Beim Laden gibt es noch keine Menüs, die zuhören. */
  rueckkehr: Rueckkehr | null = null

  constructor() { this.s = neuerStand((Math.random() * 2 ** 31) | 0, Date.now()) }

  an<K extends keyof Nachrichten>(was: K, f: Hoerer<K>): () => void {
    if (!this.hoerer.has(was)) this.hoerer.set(was, new Set())
    this.hoerer.get(was)!.add(f as (n: never) => void)
    return () => this.hoerer.get(was)!.delete(f as (n: never) => void)
  }
  melde<K extends keyof Nachrichten>(was: K, n: Nachrichten[K]) { for (const f of [...(this.hoerer.get(was) ?? [])]) (f as Hoerer<K>)(n) }

  // Uhr

  /** Uhrzeit in Stunden mit Bruchteilen */
  get stunde() { const d = new Date(); return this.vorgabe.stunde ?? d.getHours() + d.getMinutes() / 60 }
  get jahreszeit(): Jahreszeit { const d = new Date(); return this.vorgabe.jahreszeit ?? jahreszeitVon(d.getMonth(), d.getDate()) }
  get tag() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
  get umgebung(): Umgebung { return { ort: this.ort, tageszeit: tageszeitVon(this.stunde), jahreszeit: this.jahreszeit } }

  /** Lädt den gespeicherten Stand. Liefert false, wenn es noch keinen gibt. */
  async lade(): Promise<boolean> {
    const alt = await this.speicher.lade()
    if (!alt) return false
    this.uebernimm(alt.stand)
    return true
  }

  uebernimm(s: Spielstand) {
    this.s = s
    if (!s.offen[this.ort]) this.ort = 'farm'
    this.holeNach()
    pruefeTagesziele(this.s, this.tag)
    this.melde('stand', undefined)
  }

  private holeNach() {
    const r = kehreZurueck(this.s, Date.now())
    if (r.sekunden < TAFEL_AB) return
    this.rueckkehr = r
    this.melde('zurueck', r)
  }

  /** Ein Rechenschritt. Wird mehrmals je Sekunde aufgerufen. */
  tick() {
    if (this.angehalten) return
    const jetzt = Date.now()
    const ms = jetzt - this.s.zeit
    if (ms > GESCHLAFEN) this.holeNach()
    else {
      vergehe(this.s, Math.max(0, ms) / 1000, { offen: true, umgebung: this.umgebung, melde: (m) => this.melde('meldung', m) })
      this.s.zeit = jetzt
    }
    pruefeTagesziele(this.s, this.tag)
    if (jetzt - this.gespeichert > SPEICHERN_ALLE) this.speichere()
  }

  /** Führt eine Aktion aus und sagt allen Bescheid. */
  tu<E extends Ergebnis>(aktion: () => E): E {
    const e = aktion()
    if (e.ok) this.geaendert()
    else this.melde('abgelehnt', e.grund)
    return e
  }

  geaendert() {
    this.melde('geaendert', undefined)
    this.bald ??= setTimeout(() => this.speichere(), 400)
  }

  reiseNach(ort: GebietId) {
    if (!this.s.offen[ort] || ort === this.ort) return
    this.ort = ort
    this.melde('ort', ort)
  }

  get felder() { return rasterGroesse(this.ort, farmhausStufe(this.s)) }

  setzeEinstellung<K extends keyof Einstellungen>(was: K, wert: Einstellungen[K]) {
    this.einstellungen = { ...this.einstellungen, [was]: wert }
    sichereEinstellungen(this.einstellungen)
    this.melde('einstellungen', this.einstellungen)
  }

  speichere(): Promise<void> {
    if (this.bald) { clearTimeout(this.bald); this.bald = null }
    this.gespeichert = Date.now()
    return this.speicher.speichere(this.s).catch((e: unknown) => { console.error('Speichern fehlgeschlagen', e); this.melde('speicherfehler', undefined) })
  }

  /** Im Hintergrund ruht das Spiel. Beim Zurückkommen gelten die Regeln für das geschlossene Spiel. */
  pause() { if (this.angehalten) return; this.tick(); this.angehalten = true; void this.speichere() }
  weiter() { if (!this.angehalten || this.speicher.gesperrt) return; this.angehalten = false; this.holeNach(); this.geaendert() }

  /** Ein anderes Fenster hat übernommen. Hier wird nichts mehr gerechnet und nichts mehr gespeichert. */
  async uebergib() {
    if (this.speicher.gesperrt) return
    this.tick()
    this.angehalten = true
    await this.speichere()
    this.speicher.gesperrt = true
    this.melde('gesperrt', undefined)
  }

  async neuAnfangen() {
    this.angehalten = true
    await this.speicher.loesche()
    this.speicher.gesperrt = true
    location.reload()
  }
}
