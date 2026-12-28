export type Kind = Node | string | number | null | undefined | false | (() => string | number) | readonly Kind[]

type Auffrischer = () => void
let sammler: Auffrischer[] | null = null

/** Läuft sofort und danach bei jedem Auffrischen der umgebenden Tafel noch einmal. */
export function lebendig(f: Auffrischer) { f(); sammler?.push(f) }

export function mitSammler<T>(liste: Auffrischer[], baue: () => T): T {
  const alt = sammler
  sammler = liste
  try { return baue() } finally { sammler = alt }
}

export function knoten(k: Kind): Node[] {
  if (k === null || k === undefined || k === false) return []
  if (Array.isArray(k)) return (k as readonly Kind[]).flatMap(knoten)
  if (typeof k === 'function') {
    const t = document.createTextNode('')
    lebendig(() => { const neu = String(k()); if (t.data !== neu) t.data = neu })
    return [t]
  }
  return [k instanceof Node ? k : document.createTextNode(String(k))]
}

export interface Wie {
  klasse?: string
  /** Zusätzliche Klassen, die an- und ausgehen */
  wenn?: Record<string, () => boolean>
  merkmale?: Record<string, string | number | boolean | (() => string | number | boolean)>
  bei?: Partial<{ [K in keyof HTMLElementEventMap]: (e: HTMLElementEventMap[K]) => void }>
  stil?: Record<string, string | (() => string)>
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, wie: Wie = {}, ...kinder: Kind[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  if (wie.klasse) e.className = wie.klasse
  for (const [name, wert] of Object.entries(wie.merkmale ?? {})) {
    const setze = (w: string | number | boolean) => { if (w === false) e.removeAttribute(name); else { const neu = w === true ? '' : String(w); if (e.getAttribute(name) !== neu) e.setAttribute(name, neu) } }
    if (typeof wert === 'function') lebendig(() => setze(wert())); else setze(wert)
  }
  for (const [name, wert] of Object.entries(wie.stil ?? {})) { if (typeof wert === 'function') lebendig(() => e.style.setProperty(name, wert())); else e.style.setProperty(name, wert) }
  for (const [name, an] of Object.entries(wie.wenn ?? {})) lebendig(() => { e.classList.toggle(name, an()) })
  for (const [name, f] of Object.entries(wie.bei ?? {})) e.addEventListener(name, f as EventListener)
  e.append(...knoten(kinder))
  return e
}

/** Ein Stück Oberfläche, das nur neu gebaut wird, wenn sich seine Kennung ändert. Dazwischen frischen nur die lebenden Texte auf. */
export function bereich(kennung: () => string | number, baue: () => Kind, klasse = ''): HTMLElement {
  const huelle = el('div', { klasse })
  let alt: string | number | undefined
  let eigene: Auffrischer[] = []
  lebendig(() => {
    const neu = kennung()
    if (neu === alt) { for (const f of [...eigene]) f(); return }
    alt = neu
    eigene = []
    // Die Tastatur bleibt, wo sie war, auch wenn der Bereich neu entsteht
    const stelle = huelle.contains(document.activeElement) ? [...huelle.querySelectorAll('button, input')].indexOf(document.activeElement!) : -1
    huelle.replaceChildren(...mitSammler(eigene, () => knoten(baue())))
    if (stelle >= 0) (huelle.querySelectorAll('button, input')[stelle] as HTMLElement | undefined)?.focus({ preventScroll: true })
  })
  return huelle
}

export interface Knopfwunsch { klasse?: string; aus?: () => boolean; gedrueckt?: () => boolean; name?: string | (() => string); merkmale?: Wie['merkmale'] }

/** Ausgegraute Knöpfe bleiben erreichbar und sagen beim Antippen, warum etwas nicht geht. */
export function knopf(inhalt: Kind, tippen: (e: MouseEvent) => void, { klasse = '', aus, gedrueckt, name, merkmale = {} }: Knopfwunsch = {}): HTMLButtonElement {
  return el('button', {
    klasse: `knopf ${klasse}`,
    merkmale: { type: 'button', ...(name ? { 'aria-label': name } : {}), ...(aus ? { 'aria-disabled': () => (aus() ? 'true' : 'false') } : {}), ...(gedrueckt ? { 'aria-pressed': () => (gedrueckt() ? 'true' : 'false') } : {}), ...merkmale },
    bei: { click: tippen },
  }, inhalt)
}

let nummer = 0
export const kennung = (vor: string) => `${vor}-${++nummer}`

/** Regler mit eigenem Aussehen, bedienbar mit Finger, Maus und Pfeiltasten. */
export function regler(name: string, werte: { min: number; max: number; schritt?: number }, lies: () => number, setze: (n: number) => void, anzeige?: (n: number) => string): HTMLInputElement {
  const e = el('input', { klasse: 'regler', merkmale: { type: 'range', min: werte.min, max: () => werte.max, step: werte.schritt ?? 1, 'aria-label': name } })
  const zeige = () => {
    const n = Number(e.value)
    e.style.setProperty('--anteil', `${((n - werte.min) / Math.max(1e-9, werte.max - werte.min)) * 100}%`)
    if (anzeige) e.setAttribute('aria-valuetext', anzeige(n))
  }
  let zieht = false
  e.addEventListener('pointerdown', () => { zieht = true })
  for (const ende of ['pointerup', 'pointercancel', 'change', 'blur'] as const) e.addEventListener(ende, () => { zieht = false })
  e.addEventListener('input', () => { setze(Number(e.value)); zeige() })
  lebendig(() => { if (!zieht && Number(e.value) !== lies()) e.value = String(lies()); zeige() })
  return e
}

export function schalter(name: string, lies: () => boolean, setze: (an: boolean) => void): HTMLButtonElement {
  return el('button', { klasse: 'schalter', merkmale: { type: 'button', role: 'switch', 'aria-label': name, 'aria-checked': () => (lies() ? 'true' : 'false') }, bei: { click: () => setze(!lies()) } }, el('span', { klasse: 'schalter-griff' }))
}

/** Balken für Lager, Bauzeit und Fortschritt. */
export function balken(anteil: () => number, name: string, klasse = ''): HTMLElement {
  return el('div', { klasse: `balken ${klasse}`, merkmale: { role: 'progressbar', 'aria-label': name, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': () => Math.round(Math.min(1, anteil()) * 100) }, stil: { '--anteil': () => `${Math.min(100, Math.max(0, anteil() * 100)).toFixed(1)}%` } }, el('span'))
}

/** Reiter mit Pfeiltasten-Bedienung. */
export function reiter<T extends string>(name: string, liste: readonly { id: T; text: Kind; marke?: () => boolean }[], lies: () => T, waehle: (id: T) => void): HTMLElement {
  const leiste = el('div', { klasse: 'reiter', merkmale: { role: 'tablist', 'aria-label': name } })
  liste.forEach(({ id, text, marke }) => {
    const k = el('button', { klasse: 'reiterknopf', merkmale: { type: 'button', role: 'tab', 'aria-selected': () => (lies() === id ? 'true' : 'false'), tabindex: () => (lies() === id ? 0 : -1) }, ...(marke ? { wenn: { 'marke-an': marke } } : {}), bei: { click: () => { waehle(id); k.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }) } } }, text)
    leiste.append(k)
  })
  leiste.addEventListener('keydown', (e) => {
    const um = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!um) return
    const i = (liste.findIndex((r) => r.id === lies()) + um + liste.length) % liste.length
    waehle(liste[i]!.id)
    ;(leiste.children[i] as HTMLElement).focus()
    e.preventDefault()
  })
  return leiste
}
