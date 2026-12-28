const ganz = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 })
const komma = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2, minimumFractionDigits: 2 })
const einKomma = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 })

/** Zahlen zum Lesen: bis eine Million ausgeschrieben, danach kurz. Immer abgerundet, damit nie mehr dasteht, als da ist. */
export function zahl(n: number): string {
  n = Math.floor(n + 1e-9)
  if (Math.abs(n) < 1e6) return ganz.format(n)
  const [teiler, wort] = Math.abs(n) < 1e9 ? [1e6, 'Mio.'] : [1e9, 'Mrd.']
  const wert = n / teiler
  return `${wert < 100 ? komma.format(Math.floor(wert * 100) / 100) : ganz.format(Math.floor(wert))} ${wort}`
}
export const dezimal = (n: number) => einKomma.format(n)
export const prozent = (n: number) => `${ganz.format(Math.round(n * 100))} %`

/** Dauer in Worten: „45 s“, „3 min 20 s“, „1 h 5 min“, „2 Tage 3 h“. */
export function dauer(s: number): string {
  s = Math.max(0, Math.ceil(s))
  if (s < 60) return `${s} s`
  const min = Math.floor(s / 60)
  if (min < 60) return s % 60 && min < 10 ? `${min} min ${s % 60} s` : `${min} min`
  const h = Math.floor(min / 60)
  if (h < 48) return min % 60 ? `${h} h ${min % 60} min` : `${h} h`
  const tage = Math.floor(h / 24)
  return h % 24 ? `${tage} Tage ${h % 24} h` : `${tage} Tage`
}

const VOKAL = 'aeiouyäöüAEIOUYÄÖÜ'
/** Laute, die beim Trennen zusammenbleiben, längste zuerst */
const LAUTE = ['schw', 'schl', 'schm', 'schn', 'schr', 'sch', 'pfl', 'str', 'ch', 'ck', 'ph', 'pf', 'st', 'sp', 'br', 'bl', 'fr', 'fl', 'gr', 'gl', 'kr', 'kl', 'tr', 'dr', 'pr', 'zw', 'qu', 'kn', 'sh']
/**
 * Setzt in lange Wörter unsichtbare Trennstellen, damit schmale Kacheln sie sauber umbrechen.
 * Getrennt wird vor dem letzten Laut zwischen zwei Vokalen: Drei-ta-ge-bart.
 */
export function trennbar(text: string): string {
  return text.replace(/halboff/gi, (w) => `${w.slice(0, 4)}\u00ad${w.slice(4)}`).replace(/badeober/gi, (w) => `${w.slice(0, 4)}\u00ad${w.slice(4)}`).replace(/[a-zäöüß]{9,}/gi, (wort) => {
    let aus = ''
    for (let i = 0; i < wort.length;) {
      if (VOKAL.includes(wort[i]!)) { aus += wort[i++]!; continue }
      let bis = i
      while (bis < wort.length && !VOKAL.includes(wort[bis]!)) bis++
      const mitlaute = wort.slice(i, bis)
      const letzter = LAUTE.find((l) => mitlaute.toLowerCase().endsWith(l))?.length ?? 1
      const vorn = mitlaute.length - letzter
      // Weder ein einzelner Buchstabe am Anfang noch einer am Ende
      aus += i < 2 || bis >= wort.length - 1 ? mitlaute : `${mitlaute.slice(0, vorn)}\u00ad${mitlaute.slice(vorn)}`
      i = bis
    }
    return aus
  })
}
