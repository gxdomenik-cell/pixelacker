import { SCHLEIFE, TON, type Stimmung } from '../data/musik.ts'
import type { Klang } from '../ui/ui.ts'

type Kontext = AudioContext
interface Stueck { stimmung: Stimmung; quelle: AudioBufferSourceNode; laut: GainNode }

/** OGG ist kleiner, ältere iPhones brauchen M4A */
const datei = (s: Stimmung) => `${import.meta.env.BASE_URL}ton/${s}.${document.createElement('audio').canPlayType('audio/ogg; codecs="opus"') !== '' ? 'ogg' : 'm4a'}`

/** Spielt Musik und Geräusche. Vor der ersten Berührung entsteht kein Ton, und andere Wiedergaben auf dem Gerät laufen weiter. */
export class Ton {
  private k: Kontext | null = null
  private musikAn = false
  private effekteAn = false
  private musikweg!: GainNode
  private effektweg!: GainNode
  private regenweg!: GainNode
  private rauschen!: AudioBuffer
  private stueck: Stueck | null = null
  private wunsch: Stimmung = 'hof'
  private laedt: Stimmung | null = null
  private gescheitert = new Set<Stimmung>()
  private still = false
  private regenlaut = 0
  private zuletzt = new Map<Klang, number>()
  private vorrat: number | undefined

  /** Bei jeder Berührung aufrufen. Erst hier darf der Browser Ton freigeben. */
  beruehrt() {
    if (!this.musikAn && !this.effekteAn) return
    if (!this.k) this.beginne()
    if (this.k && this.k.state !== 'running' && !this.still) void this.k.resume().catch(() => {})
    this.pruefeMusik()
  }

  private beginne() {
    const Art = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Art) return
    // Auf dem iPhone mischt sich „ambient“ unter andere Musik, statt sie anzuhalten
    const sitzung = (navigator as { audioSession?: { type: string } }).audioSession
    if (sitzung) try { sitzung.type = 'ambient' } catch { /* Ältere Geräte kennen das nicht */ }
    try { this.k = new Art({ latencyHint: 'interactive', sampleRate: 32000 }) } catch { this.k = new Art() }
    const { k } = this
    // Manche Browser geben den Ton sofort frei, andere erst einen Moment später
    k.onstatechange = () => this.pruefeMusik()
    this.musikweg = k.createGain(); this.effektweg = k.createGain(); this.regenweg = k.createGain()
    this.musikweg.gain.value = this.musikAn ? TON.musik : 0
    this.effektweg.gain.value = this.effekteAn ? TON.effekte : 0
    this.regenweg.gain.value = 0
    this.musikweg.connect(k.destination); this.effektweg.connect(k.destination); this.regenweg.connect(this.effektweg)
    this.rauschen = k.createBuffer(1, k.sampleRate * 2, k.sampleRate)
    const d = this.rauschen.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    const regen = k.createBufferSource()
    regen.buffer = this.rauschen
    regen.loop = true
    const filter = k.createBiquadFilter()
    filter.type = 'bandpass'; filter.frequency.value = 2600; filter.Q.value = 0.4
    regen.connect(filter).connect(this.regenweg)
    regen.start()
  }

  setze(musik: boolean, effekte: boolean) {
    this.musikAn = musik
    this.effekteAn = effekte
    if (this.k) {
      this.musikweg.gain.setTargetAtTime(musik ? TON.musik : 0, this.k.currentTime, 0.15)
      this.effektweg.gain.setTargetAtTime(effekte ? TON.effekte : 0, this.k.currentTime, 0.05)
    }
    this.pruefeMusik()
  }

  /** Im Hintergrund ist es still. */
  ruhe(an: boolean) {
    this.still = an
    if (!this.k) return
    if (an) void this.k.suspend().catch(() => {}); else if (this.musikAn || this.effekteAn) void this.k.resume().catch(() => {})
  }

  regen(staerke: number) {
    if (!this.k || Math.abs(staerke - this.regenlaut) < 0.02) return
    this.regenlaut = staerke
    this.regenweg.gain.setTargetAtTime(staerke * TON.regen, this.k.currentTime, 0.8)
  }

  musik(stimmung: Stimmung) { if (stimmung !== this.wunsch) { this.wunsch = stimmung; this.pruefeMusik() } }

  private pruefeMusik() {
    const { k } = this
    if (!k || k.state !== 'running') return
    if (!this.musikAn) { this.beende(0.4); return }
    if (this.stueck?.stimmung === this.wunsch || this.laedt === this.wunsch || this.gescheitert.has(this.wunsch)) return
    void this.lade(this.wunsch)
  }

  private beende(dauer: number) {
    const { k, stueck } = this
    if (!k || !stueck) return
    stueck.laut.gain.cancelScheduledValues(k.currentTime)
    stueck.laut.gain.setTargetAtTime(0, k.currentTime, dauer / 3)
    stueck.quelle.stop(k.currentTime + dauer * 1.5)
    this.stueck = null
  }

  private async lade(stimmung: Stimmung) {
    this.laedt = stimmung
    try {
      const k = this.k!
      const antwort = await fetch(datei(stimmung))
      if (!antwort.ok) throw new Error(`Musik ${stimmung}: ${antwort.status}`)
      const daten = await k.decodeAudioData(await antwort.arrayBuffer())
      // Inzwischen kann man woanders sein oder die Musik ausgemacht haben
      if (this.laedt !== stimmung || this.wunsch !== stimmung || !this.musikAn) return
      this.beende(TON.ueberblenden)
      const quelle = k.createBufferSource()
      quelle.buffer = daten
      quelle.loop = true
      quelle.loopStart = 0.15
      quelle.loopEnd = 0.15 + SCHLEIFE[stimmung]
      const laut = k.createGain()
      laut.gain.value = 0
      laut.gain.setTargetAtTime(1, k.currentTime, TON.ueberblenden / 3)
      quelle.connect(laut).connect(this.musikweg)
      quelle.start(0, 0.25)
      this.stueck = { stimmung, quelle, laut }
      this.vorrat ??= window.setTimeout(() => void this.holeVorrat(), TON.vorrat * 1000)
    } catch (e) {
      console.warn(e)
      this.gescheitert.add(stimmung)
      setTimeout(() => { this.gescheitert.delete(stimmung); this.pruefeMusik() }, 60_000)
    } finally { if (this.laedt === stimmung) this.laedt = null; if (this.wunsch !== stimmung) this.pruefeMusik() }
  }

  /** Lädt die übrigen Stücke nacheinander, damit sie auch ohne Internet da sind. Der Dienst im Hintergrund hebt sie auf. */
  private async holeVorrat() {
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData || !navigator.serviceWorker?.controller) return
    for (const s of Object.keys(SCHLEIFE) as Stimmung[]) try { await (await fetch(datei(s))).arrayBuffer() } catch { return }
  }

  // ---------------------------------------------------------------- Geräusche

  klang(was: Klang) {
    const { k } = this
    if (!k || k.state !== 'running' || !this.effekteAn) return
    // Beim Wischen über viele Beete nicht alles auf einmal
    const jetzt = k.currentTime
    if (jetzt - (this.zuletzt.get(was) ?? -1) < 0.055) return
    this.zuletzt.set(was, jetzt)
    KLAENGE[was](this.pinsel(jetzt))
  }

  private pinsel(t0: number): Pinsel {
    const k = this.k!
    const huelle = (start: number, dauer: number, laut: number, anstieg = 0.005) => {
      const g = k.createGain()
      g.gain.setValueAtTime(0.0001, start)
      g.gain.exponentialRampToValueAtTime(laut, start + anstieg)
      g.gain.exponentialRampToValueAtTime(0.0001, start + dauer)
      g.connect(this.effektweg)
      return g
    }
    return {
      ton: (hz, um, dauer, laut = 0.3, form = 'triangle', bisHz = hz) => {
        const o = k.createOscillator()
        o.type = form
        o.frequency.setValueAtTime(hz, t0 + um)
        if (bisHz !== hz) o.frequency.exponentialRampToValueAtTime(bisHz, t0 + um + dauer)
        o.connect(huelle(t0 + um, dauer, laut))
        o.start(t0 + um); o.stop(t0 + um + dauer + 0.02)
      },
      rausch: (um, dauer, laut, hz, guete = 1, bisHz = hz) => {
        const q = k.createBufferSource()
        q.buffer = this.rauschen
        const f = k.createBiquadFilter()
        f.type = 'bandpass'; f.Q.value = guete
        f.frequency.setValueAtTime(hz, t0 + um)
        if (bisHz !== hz) f.frequency.exponentialRampToValueAtTime(bisHz, t0 + um + dauer)
        q.connect(f).connect(huelle(t0 + um, dauer, laut))
        q.start(t0 + um, Math.random()); q.stop(t0 + um + dauer + 0.02)
      },
      zufall: 1 + (Math.random() - 0.5) * 0.12,
    }
  }
}

interface Pinsel {
  ton(hz: number, um: number, dauer: number, laut?: number, form?: OscillatorType, bisHz?: number): void
  rausch(um: number, dauer: number, laut: number, hz: number, guete?: number, bisHz?: number): void
  /** Leichte Verstimmung, damit Wiederholungen lebendig klingen */
  zufall: number
}

const KLAENGE: Record<Klang, (p: Pinsel) => void> = {
  knopf: (p) => { p.ton(320 * p.zufall, 0, 0.06, 0.16, 'triangle', 210); p.rausch(0, 0.02, 0.12, 1800) },
  ernte: (p) => { p.rausch(0, 0.13, 0.4, 2400 * p.zufall, 0.8, 5200); p.ton(520 * p.zufall, 0.03, 0.12, 0.2, 'triangle', 780) },
  muenzen: (p) => { for (const [i, hz] of [1320, 1760, 2217].entries()) { p.ton(hz * p.zufall, i * 0.055, 0.22, 0.13, 'sine'); p.ton(hz * 2.02 * p.zufall, i * 0.055, 0.1, 0.05, 'sine') } },
  bau: (p) => { for (const um of [0, 0.19, 0.38]) { p.ton(190 * p.zufall, um, 0.09, 0.45, 'triangle', 90); p.rausch(um, 0.05, 0.35, 1100, 2) } },
  hacken: (p) => { p.rausch(0, 0.09, 0.8, 900, 0.7); p.ton(150, 0, 0.13, 0.55, 'triangle', 60); p.rausch(0.05, 0.16, 0.3, 2600, 1.5) },
  erfolg: (p) => { for (const [i, hz] of [523, 659, 784, 1047].entries()) { p.ton(hz, i * 0.09, 0.32, 0.2); p.ton(hz / 2, i * 0.09, 0.26, 0.08, 'sine') } },
  fehler: (p) => { p.ton(210, 0, 0.11, 0.2, 'triangle', 170); p.ton(160, 0.1, 0.16, 0.2, 'triangle', 120) },
  giessen: (p) => { p.rausch(0, 0.32, 0.3, 1500, 0.6, 700); for (const um of [0.05, 0.13, 0.22]) p.ton(900 * p.zufall, um, 0.06, 0.07, 'sine', 1500) },
  tier: (p) => { p.ton(430 * p.zufall, 0, 0.16, 0.14, 'sawtooth', 620); p.ton(620 * p.zufall, 0.12, 0.2, 0.11, 'sawtooth', 380) },
  platsch: (p) => { p.rausch(0, 0.28, 0.55, 700, 0.6, 1900); p.ton(300, 0.02, 0.14, 0.3, 'sine', 90); p.ton(700, 0.16, 0.08, 0.1, 'sine', 1300) },
  funkeln: (p) => { for (const [i, hz] of [1568, 2093, 2637, 3136].entries()) p.ton(hz * p.zufall, i * 0.045, 0.26, 0.09, 'sine') },
}
