import type { Spielstand } from '../core/stand.ts'
import { umwandeln } from './umwandeln.ts'

const NAME = 'pixelacker'
const LADE = 'staende'
const RESERVEN = 3
/** Reserven liegen mindestens so weit auseinander, sonst wären alle drei gleich kaputt */
const RESERVE_ABSTAND = 5 * 60_000

const warte = <T>(r: IDBRequest<T>) => new Promise<T>((ja, nein) => { r.onsuccess = () => ja(r.result); r.onerror = () => nein(r.error) })

/** Speichert in der Datenbank des Browsers. Der letzte Stand liegt unter „aktuell“, drei ältere bleiben als Reserve. */
export class Speicher {
  private db: Promise<IDBDatabase> | null = null
  private letzteReserve = 0
  private reserveNr = 0
  private laeuft: Promise<void> = Promise.resolve()
  gesperrt = false

  private oeffne(): Promise<IDBDatabase> {
    this.db ??= new Promise((ja, nein) => {
      const r = indexedDB.open(NAME, 1)
      r.onupgradeneeded = () => r.result.createObjectStore(LADE)
      r.onsuccess = () => {
        // iPhones schließen die Datenbank manchmal im Hintergrund, dann wird sie beim nächsten Mal neu geöffnet
        r.result.onclose = () => { this.db = null }
        r.result.onversionchange = () => { r.result.close(); this.db = null }
        ja(r.result)
      }
      r.onerror = () => { this.db = null; nein(r.error) }
    })
    return this.db
  }

  private async tu<T>(art: IDBTransactionMode, f: (l: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const versuch = async () => warte(f((await this.oeffne()).transaction(LADE, art).objectStore(LADE)))
    try { return await versuch() } catch { this.db = null; return versuch() }
  }

  /** Lädt den letzten Stand. Ist er beschädigt, wird die jüngste brauchbare Reserve genommen. */
  async lade(): Promise<{ stand: Spielstand; ausReserve: boolean } | null> {
    const namen = await this.tu('readonly', (l) => l.getAllKeys())
    const staende: { stand: Spielstand; ausReserve: boolean }[] = []
    for (const n of namen) {
      try {
        const roh: unknown = JSON.parse(await this.tu('readonly', (l) => l.get(n) as IDBRequest<string>))
        staende.push({ stand: umwandeln(roh), ausReserve: n !== 'aktuell' })
      } catch (e) { console.warn('Stand nicht lesbar', n, e) }
    }
    if (namen.length > 0 && staende.length === 0) throw new Error('Alle Spielstände sind unlesbar')
    staende.sort((a, b) => Number(a.ausReserve) - Number(b.ausReserve) || b.stand.zeit - a.stand.zeit)
    return staende[0] ?? null
  }

  speichere(s: Spielstand): Promise<void> {
    if (this.gesperrt) return Promise.resolve()
    const text = JSON.stringify(s)
    this.laeuft = this.laeuft.catch(() => {}).then(async () => {
      await this.tu('readwrite', (l) => l.put(text, 'aktuell'))
      if (Date.now() - this.letzteReserve < RESERVE_ABSTAND) return
      if (this.letzteReserve === 0) this.reserveNr = Number(localStorage.getItem('pixelacker-reserve') ?? 0)
      this.letzteReserve = Date.now()
      this.reserveNr = (this.reserveNr + 1) % RESERVEN
      localStorage.setItem('pixelacker-reserve', String(this.reserveNr))
      await this.tu('readwrite', (l) => l.put(text, `reserve${this.reserveNr}`))
    })
    return this.laeuft
  }

  async loesche() {
    await this.laeuft.catch(() => {})
    await this.tu('readwrite', (l) => l.clear())
  }
}

/** Bittet den Browser, den Spielstand nicht von sich aus zu löschen. */
export const dauerhaft = () => void navigator.storage?.persist?.().catch(() => {})
