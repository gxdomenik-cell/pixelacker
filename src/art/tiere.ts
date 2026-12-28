import type { TierId } from '../data/gebaeude.ts'
import { dunkler, heller, type Farbe } from '../data/farben.ts'
import { Pixelbild } from './pixelbild.ts'
import { ellipse, korn, linie, rechteck, umrande, vieleck, type Muster } from './zeichnen.ts'

/** Haltungen: 0 steht, 1 bis 4 läuft, 5 und 6 frisst. Alle Tiere schauen nach rechts, gespiegelt wird beim Anzeigen. */
export const HALTUNGEN = 7
const beinlage = (haltung: number, bein: number) => (haltung >= 1 && haltung <= 4 ? Math.sin(((haltung - 1) / 4) * Math.PI * 2 + (bein % 2 ? Math.PI : 0)) : 0)

type Drei = readonly [Farbe, Farbe, Farbe]
const glatt = ([hell, mittel, dunkel]: Drei): Muster => (u, v) => { const l = -u * 0.35 + v * 0.95; return l > 0.42 ? hell : l > -0.45 ? mittel : dunkel }
const scheckig = (a: Drei, f: Drei, s: number, dichte = 0.45): Muster => (u, v) => {
  const x = u * 2.2 + 5
  const y = v * 1.4 + 5
  const w = Math.sin(x * 1.7 + s) + Math.sin(y * 2.3 + s * 2 + x) + Math.sin((x - y) * 1.1 + s * 3)
  return glatt(w > 1.2 - dichte * 2 ? f : a)(u, v)
}

const WEISS: Drei = ['weiss', 'schnee', 'schneeSchatten']
const BRAUN: Drei = ['erdeHell', 'erde', 'erdeDunkel']
const DUNKEL: Drei = ['steinDunkel', 'steinTief', 'umriss']
const CREME: Drei = ['putzHell', 'putz', 'putzDunkel']
const ROTBRAUN: Drei = ['ziegelHell', 'ziegel', 'ziegelDunkel']
const GOLD: Drei = ['strohHell', 'akzent', 'gold']
const GRAU: Drei = ['steinHell', 'stein', 'steinDunkel']
const ROSA: Drei = ['haut', 'rosa', 'ziegelHell']
const SILBER: Drei = ['weiss', 'schneeSchatten', 'stein']
const BLAU: Drei = ['blauHell', 'blau', 'nacht']

interface Vierbeiner {
  fell: Muster; ton: Drei
  /** Länge und Höhe des Rumpfs, Beinlänge und Beindicke */
  l: number; h: number; bein: number; dick: number
  kopf: number; schnauze: number; hals: number
  ohr: 'spitz' | 'haengend' | 'lang' | 'rund' | 'pinsel' | 'klein'
  schwanz: 'quaste' | 'stummel' | 'buschig' | 'ringel' | 'lang' | 'ringe' | 'flach' | 'kringel' | 'keiner' | 'schweif'
  maehne?: Farbe; hoerner?: 'kuh' | 'ziege' | 'geweih' | 'steinbock' | 'reh'; hufe?: Farbe; maske?: Farbe; nase?: Farbe; wolle?: boolean; stacheln?: boolean; bauch?: Farbe; euter?: boolean; bart?: boolean; streifen?: Farbe
}

/** Ein vierbeiniges Tier in Seitenansicht. Der Boden liegt 3 Punkte über dem unteren Bildrand. */
export function vierbeiner(t: Vierbeiner, haltung = 0): Pixelbild {
  const links = t.schwanz === 'buschig' || t.schwanz === 'flach' ? 22 : t.schwanz === 'ringe' || t.schwanz === 'kringel' ? 18 : t.schwanz === 'lang' ? t.l * 0.7 + 3 : 12
  const breite = Math.ceil(links + t.l * 1.35 + t.kopf * 2.6 + 6)
  const hoehe = Math.ceil(t.bein + t.h * 1.3 + t.hals + t.kopf * 2.4 + 22)
  const b = new Pixelbild(breite, hoehe)
  const boden = hoehe - 4
  const mx = t.l * 0.5 + links
  const wippen = haltung >= 1 && haltung <= 4 ? (haltung % 2 ? 0 : 1) : 0
  const my = boden - t.bein - t.h * 0.42 - wippen
  const frisst = haltung >= 5
  const bein = (x: number, nr: number, hinten: boolean) => {
    const w = beinlage(haltung, nr) * t.bein * 0.32
    const f = hinten ? dunkler(t.ton[2]) : t.ton[1]
    for (let j = 0; j <= t.bein + 1; j++) rechteck(b, x + (w * j) / t.bein, boden - t.bein - 1 + j - (Math.abs(w) > 1 ? 0.4 : 0), t.dick, 1, j > t.bein - 1.5 ? t.hufe ?? dunkler(f) : f)
  }
  const [hinten, vorn] = [mx - t.l * 0.36, mx + t.l * 0.3 - t.dick / 2]
  bein(hinten + t.dick * 0.8, 1, true)
  bein(vorn + t.dick * 0.8, 2, true)

  // Schwanz
  const [sx, sy] = [mx - t.l * 0.5, my - t.h * 0.2]
  if (t.schwanz === 'quaste') { linie(b, sx, sy, sx - 4, sy + t.h * 0.6, t.ton[2], 2); rechteck(b, sx - 6, sy + t.h * 0.55, 4, 5, dunkler(t.ton[2])) }
  if (t.schwanz === 'schweif') for (let k = 0; k < 4; k++) linie(b, sx + 1, sy - 1, sx - 5 - k, sy + t.h * 0.7 + k * 2, k % 2 ? t.maehne! : dunkler(t.maehne!), 2)
  if (t.schwanz === 'stummel') ellipse(b, sx - 1, sy, 3, 3, t.bauch ?? t.ton[0])
  if (t.schwanz === 'buschig') { const k = Math.min(1, t.l / 26); ellipse(b, sx - 5 * k, sy + 1, 9 * k, 4.5 * k, glatt(t.ton)); ellipse(b, sx - 12 * k, sy + 3, 5 * k, 3.5 * k, t.bauch ?? 'weiss') }
  if (t.schwanz === 'ringe') { for (let k = 0; k < 14; k++) ellipse(b, sx - k, sy + k * 0.35, 3.4, 3.4, Math.floor(k / 3) % 2 ? t.ton[2] : t.ton[0]) }
  if (t.schwanz === 'lang') { for (let k = 0; k < t.l * 0.7; k++) rechteck(b, sx - k, sy + 2 + Math.sin(k * 0.3) * 2 - k * 0.2, 1, 2, t.ton[1]) }
  if (t.schwanz === 'flach') ellipse(b, sx - 8, boden - 4, 10, 3.5, (u, v) => ((Math.floor(u * 6) + Math.floor(v * 3)) % 2 ? 'steinTief' : 'steinDunkel'))
  if (t.schwanz === 'ringel') { ellipse(b, sx - 2, sy, 3, 3, t.ton[2]); ellipse(b, sx - 2, sy, 1.4, 1.4, t.ton[0]) }
  if (t.schwanz === 'kringel') { ellipse(b, sx - 5, sy - 9, 8, 13, glatt(t.ton)); ellipse(b, sx - 9, sy - 18, 5, 5, t.ton[0]) }

  // Rumpf
  if (t.wolle) { for (let k = 0; k < 11; k++) { const w = (k / 11) * Math.PI * 2; ellipse(b, mx + Math.cos(w) * t.l * 0.44, my + Math.sin(w) * t.h * 0.42, t.h * 0.24, t.h * 0.22, (u, v) => t.fell(Math.cos(w) * 0.7 + u * 0.4, -Math.sin(w) * 0.7 + v * 0.4)) } }
  ellipse(b, mx, my, t.l * 0.5, t.h * 0.5, t.wolle ? (u, v) => (korn(Math.floor(u * 7), Math.floor(v * 6)) < 0.25 ? t.ton[2] : t.fell(u, v)) : (u, v) => (t.bauch && v < -0.55 ? t.bauch : t.streifen && Math.sin(u * 9) > 0.55 && v > -0.3 ? t.streifen : t.fell(u, v)))
  if (t.stacheln) ellipse(b, mx - 1, my - 1, t.l * 0.5, t.h * 0.56, (u, v) => (v < -0.3 || u > 0.62 ? null : korn(Math.floor(u * 9 + v * 4), Math.floor(v * 7)) < 0.4 ? 'holzTief' : korn(Math.floor(u * 8), Math.floor(v * 6), 2) < 0.4 ? 'holzHell' : 'holzDunkel'))
  if (t.euter) ellipse(b, mx - t.l * 0.16, my + t.h * 0.46, 5, 3.5, 'rosa')
  bein(hinten, 0, false)
  bein(vorn, 3, false)

  // Hals und Kopf
  const kx = mx + t.l * 0.5 + (frisst ? t.kopf * 0.9 : t.kopf * 0.55)
  const ky = frisst ? boden - t.kopf * 0.75 - (haltung === 6 ? 2 : 0) : my - t.h * 0.3 - t.hals - wippen
  const ax = mx + t.l * 0.34
  const dick = Math.max(3, t.kopf * 0.75)
  const n = Math.ceil(Math.hypot(kx - ax, ky - my))
  for (let k = 0; k <= n; k++) ellipse(b, ax + ((kx - t.kopf * 0.2 - ax) * k) / n, my - t.h * 0.12 + ((ky - my + t.h * 0.12) * k) / n, dick * (1.15 - (0.35 * k) / n), dick * (1.1 - (0.3 * k) / n), glatt(t.ton))
  if (t.maehne) for (let k = 0; k <= n; k += 1) { const px = ax + ((kx - t.kopf * 0.5 - ax) * k) / n; const py = my - t.h * 0.2 + ((ky - my) * k) / n; ellipse(b, px - dick * 0.75, py - dick * 0.4, 2.8, 3.2, korn(k, 1) < 0.4 ? dunkler(t.maehne) : t.maehne) }
  const kopf = t.wolle ? (t.maske ?? 'steinTief') : null
  const hinteresOhr = (d: number, f: Farbe) => ohr(b, t.ohr, kx - t.kopf * 0.35 + d, ky - t.kopf * 0.7, t.kopf, f)
  hinteresOhr(3, dunkler(t.ton[2]))
  ellipse(b, kx, ky, t.kopf, t.kopf * 0.82, kopf ? glatt([heller(kopf), kopf, dunkler(kopf)]) : glatt(t.ton))
  ellipse(b, kx + t.kopf * 0.72, ky + t.kopf * 0.24, t.schnauze, t.schnauze * 0.72, kopf ? kopf : t.nase === 'rosa' ? 'rosa' : t.bauch ?? t.ton[0])
  if (t.maske && !kopf) ellipse(b, kx + t.kopf * 0.25, ky - t.kopf * 0.1, t.kopf * 0.55, t.kopf * 0.28, t.maske)
  if (t.streifen && t.maske) rechteck(b, kx - t.kopf * 0.4, ky - t.kopf * 0.75, t.kopf * 1.2, 2, 'weiss')
  hinteresOhr(0, t.ton[1])
  const nx = kx + t.kopf * 0.72 + t.schnauze * 0.7
  rechteck(b, nx - 1, ky + t.kopf * 0.1, 2, 2, t.nase === 'rosa' ? 'ziegelDunkel' : 'umriss')
  const auge = Math.max(1, Math.round(t.kopf * 0.18))
  rechteck(b, kx + t.kopf * 0.2, ky - t.kopf * 0.22, auge, auge + 1, 'umriss')
  if (auge > 1) b.setze(kx + t.kopf * 0.2, ky - t.kopf * 0.22, 'weiss')
  if (t.bart) linie(b, kx + t.kopf * 0.5, ky + t.kopf * 0.7, kx + t.kopf * 0.4, ky + t.kopf * 1.3, t.ton[0], 2)
  if (t.hoerner) hoerner(b, t.hoerner, kx - t.kopf * 0.1, ky - t.kopf * 0.7, t.kopf)
  umrande(b)
  return b
}

function ohr(b: Pixelbild, art: Vierbeiner['ohr'], x: number, y: number, k: number, f: Farbe) {
  if (art === 'spitz' || art === 'pinsel') { vieleck(b, [[x - k * 0.35, y + k * 0.4], [x, y - k * 0.55], [x + k * 0.4, y + k * 0.35]], f); if (art === 'pinsel') linie(b, x, y - k * 0.5, x - 1, y - k * 0.95, 'umriss') }
  if (art === 'haengend') ellipse(b, x - k * 0.15, y + k * 0.5, k * 0.32, k * 0.55, dunkler(f))
  if (art === 'lang') ellipse(b, x - k * 0.2, y - k * 0.5, k * 0.24, k * 1.05, (u) => (Math.abs(u) < 0.4 ? 'rosa' : f))
  if (art === 'rund') ellipse(b, x, y, k * 0.32, k * 0.32, f)
  if (art === 'klein') ellipse(b, x, y + 1, k * 0.2, k * 0.2, f)
}

function hoerner(b: Pixelbild, art: NonNullable<Vierbeiner['hoerner']>, x: number, y: number, k: number) {
  if (art === 'kuh') { linie(b, x - 2, y + 1, x - 5, y - 4, 'putzDunkel', 2); linie(b, x + 3, y + 1, x + 6, y - 4, 'putz', 2) }
  if (art === 'ziege') { linie(b, x, y + 1, x - 3, y - 5, 'steinDunkel', 2); linie(b, x - 3, y - 5, x - 7, y - 6, 'stein', 2) }
  if (art === 'reh') { linie(b, x, y, x - 1, y - 6, 'holzDunkel'); linie(b, x - 1, y - 4, x + 2, y - 7, 'holzDunkel') }
  if (art === 'steinbock') { for (let i = 0; i < 16; i++) { const w = i / 16; rechteck(b, x - w * 13, y - Math.sin(w * 2.4) * 13, 3, 3, i % 3 ? 'holzDunkel' : 'holzTief') } }
  if (art === 'geweih') for (const d of [-1, 1]) { const f: Farbe = d < 0 ? 'holzDunkel' : 'holz'; linie(b, x + d, y, x + d * 6, y - k * 1.6, f, 2); linie(b, x + d * 3, y - k * 0.7, x + d * 8, y - k * 0.8, f); linie(b, x + d * 5, y - k * 1.2, x + d * 10, y - k * 1.5, f); linie(b, x + d * 6, y - k * 1.6, x + d * 3, y - k * 2.1, f) }
}

interface Vogel { ton: Drei; muster?: Muster; l: number; h: number; bein: number; hals: number; kopf: number; schnabel: Farbe; schnabellaenge: number; kamm?: boolean; schwanz: Farbe; kopffarbe?: Farbe; brust?: Farbe; fluegel?: Farbe; beinfarbe?: Farbe; aufrecht?: boolean; ring?: Farbe }

export function vogel(t: Vogel, haltung = 0): Pixelbild {
  const breite = Math.ceil(t.l * 1.3 + t.kopf * 2 + t.schnabellaenge + 16)
  const hoehe = Math.ceil(t.bein + t.h + t.hals + t.kopf * 2 + 14)
  const b = new Pixelbild(breite, hoehe)
  const boden = hoehe - 3
  const mx = t.l * 0.5 + 8
  const my = boden - t.bein - t.h * 0.45
  const frisst = haltung >= 5
  for (const [k, d] of [[0, -1], [1, 2]] as const) { const w = beinlage(haltung, k) * 3; linie(b, mx + d, boden - t.bein - 1, mx + d + w, boden, t.beinfarbe ?? 'orange', t.bein > 8 ? 2 : 1); linie(b, mx + d + w, boden, mx + d + w + 2, boden, t.beinfarbe ?? 'orange') }
  vieleck(b, [[mx - t.l * 0.3, my - t.h * 0.1], [mx - t.l * 0.68, my - t.h * (t.aufrecht ? -0.7 : 0.6)], [mx - t.l * 0.62, my - t.h * (t.aufrecht ? -0.85 : 0.1)], [mx - t.l * 0.25, my + t.h * 0.3]], t.schwanz)
  ellipse(b, mx, my, t.l * 0.5, t.h * 0.5, t.muster ?? glatt(t.ton))
  if (t.brust) ellipse(b, mx + t.l * 0.22, my + t.h * 0.1, t.l * 0.26, t.h * 0.34, t.brust)
  const kx = mx + t.l * 0.42 + (frisst ? 4 : 0)
  const ky = frisst ? boden - t.kopf - (haltung === 6 ? 2 : 0) : my - t.h * 0.35 - t.hals
  const n = Math.max(1, Math.ceil(Math.hypot(kx - mx, ky - my)))
  for (let k = 0; k <= n; k++) ellipse(b, mx + t.l * 0.25 + ((kx - mx - t.l * 0.25) * k) / n, my - 1 + ((ky - my + 1) * k) / n, t.kopf * 0.85, t.kopf * 0.75, t.ring && k > n * 0.45 && k < n * 0.65 ? t.ring : k > n * 0.5 && t.kopffarbe ? t.kopffarbe : t.ton[0])
  ellipse(b, kx, ky, t.kopf, t.kopf * 0.92, t.kopffarbe ? glatt([heller(t.kopffarbe), t.kopffarbe, dunkler(t.kopffarbe)]) : glatt(t.ton))
  vieleck(b, [[kx + t.kopf * 0.6, ky - 1.5], [kx + t.kopf + t.schnabellaenge, ky + 1], [kx + t.kopf * 0.6, ky + 2.5]], t.schnabel)
  if (t.kamm) { for (const d of [-2, 0, 2]) rechteck(b, kx + d - 1, ky - t.kopf - 2 + Math.abs(d) * 0.4, 2, 3, 'rot'); rechteck(b, kx + t.kopf * 0.7, ky + 2, 2, 3, 'rot') }
  ellipse(b, mx - t.l * 0.06, my + t.h * 0.02, t.l * 0.3, t.h * 0.28, (_u, v) => (v < -0.45 ? dunkler(t.fluegel ?? t.ton[1]) : t.fluegel ?? t.ton[1]))
  rechteck(b, kx + t.kopf * 0.15, ky - 2, 2, 2, 'umriss')
  umrande(b)
  return b
}

type Farbnr = 0 | 1 | 2 | 3
const wahl = <T>(liste: readonly [T, T, T, T], f: number): T => liste[f as Farbnr] ?? liste[0]

/** Ein Hoftier in einer seiner vier Fellfarben. */
export function hoftier(art: TierId, farbe: number, haltung = 0): Pixelbild {
  switch (art) {
    case 'huhn': { const t = wahl([WEISS, BRAUN, DUNKEL, GOLD], farbe); return vogel({ ton: t, l: 17, h: 13, bein: 5, hals: 5, kopf: 4, schnabel: 'orange', schnabellaenge: 3, kamm: true, schwanz: t[2] }, haltung) }
    case 'ente': {
      if (farbe === 1) return vogel({ ton: GRAU, l: 19, h: 11, bein: 3, hals: 4, kopf: 4.5, schnabel: 'akzent', schnabellaenge: 5, schwanz: 'steinTief', kopffarbe: 'laubDunkel', brust: 'erde', ring: 'weiss' }, haltung)
      const t = wahl([WEISS, GRAU, WEISS, BLAU], farbe)
      return vogel({ ton: t, ...(farbe === 2 ? { muster: scheckig(WEISS, BRAUN, 3) } : {}), l: 19, h: 11, bein: 3, hals: 4, kopf: 4.5, schnabel: 'orange', schnabellaenge: 5, schwanz: t[2] }, haltung)
    }
    case 'kuh': { const t = wahl([WEISS, BRAUN, WEISS, SILBER], farbe); return vierbeiner({ ton: t, fell: farbe === 0 ? scheckig(WEISS, DUNKEL, 1) : farbe === 2 ? scheckig(WEISS, ROTBRAUN, 4) : farbe === 3 ? scheckig(SILBER, BLAU, 2, 0.2) : glatt(t), l: 40, h: 24, bein: 12, dick: 5, kopf: 8.5, schnauze: 6, hals: 4, ohr: 'haengend', schwanz: 'quaste', hoerner: 'kuh', hufe: 'steinTief', nase: 'rosa', euter: true }, haltung) }
    case 'schaf': { const t = wahl([WEISS, CREME, DUNKEL, ['weiss', 'rosa', 'ziegelHell'] as Drei], farbe); return vierbeiner({ ton: t, fell: glatt(t), l: 28, h: 21, bein: 8, dick: 3, kopf: 6.5, schnauze: 4, hals: 2, ohr: 'haengend', schwanz: 'stummel', wolle: true, maske: farbe === 2 ? 'umriss' : farbe === 1 ? 'holzDunkel' : 'steinTief', hufe: 'umriss' }, haltung) }
    case 'ziege': { const t = wahl([WEISS, BRAUN, WEISS, GRAU], farbe); return vierbeiner({ ton: t, fell: farbe === 2 ? scheckig(WEISS, BRAUN, 2) : farbe === 3 ? scheckig(SILBER, BLAU, 5, 0.3) : glatt(t), l: 26, h: 16, bein: 11, dick: 3, kopf: 6, schnauze: 4, hals: 7, ohr: 'haengend', schwanz: 'stummel', hoerner: 'ziege', hufe: 'umriss', bart: true }, haltung) }
    case 'schwein': { const t = wahl([ROSA, ROSA, ROTBRAUN, ['erde', 'erdeDunkel', 'umriss'] as Drei], farbe); return vierbeiner({ ton: t, fell: farbe === 1 ? scheckig(ROSA, DUNKEL, 2, 0.35) : glatt(t), l: 31, h: 20, bein: 6, dick: 4, kopf: 8, schnauze: 4.5, hals: 0, ohr: 'spitz', schwanz: 'ringel', nase: 'rosa' }, haltung) }
    case 'pferd': { const t = wahl([BRAUN, ROTBRAUN, WEISS, GOLD], farbe); return vierbeiner({ ton: t, fell: glatt(t), l: 40, h: 21, bein: 18, dick: 4, kopf: 7, schnauze: 5.5, hals: 14, ohr: 'spitz', schwanz: 'schweif', maehne: wahl(['umriss', 'stroh', 'stein', 'putzHell'], farbe), hufe: 'umriss' }, haltung) }
    case 'esel': { const t = wahl([GRAU, BRAUN, DUNKEL, WEISS], farbe); return vierbeiner({ ton: t, fell: glatt(t), l: 33, h: 19, bein: 13, dick: 4, kopf: 7.5, schnauze: 5, hals: 9, ohr: 'lang', schwanz: 'quaste', maehne: farbe === 3 ? 'steinHell' : 'steinTief', hufe: 'umriss', bauch: 'steinHell' }, haltung) }
  }
}

export function katze(farbe: number, haltung = 0): Pixelbild {
  const t = [GRAU, ['strohHell', 'orange', 'ziegel'] as Drei, DUNKEL, WEISS, WEISS, CREME][farbe] ?? GRAU
  const fell = farbe === 4 ? scheckig(WEISS, ['orange', 'orange', 'umriss'], 3) : glatt(t)
  return vierbeiner({ ton: t, fell, l: 19, h: 10, bein: 6, dick: 2.5, kopf: 5.5, schnauze: 2.6, hals: 2, ohr: 'spitz', schwanz: 'lang', ...(farbe < 2 ? { streifen: t[2] } : {}), ...(farbe === 5 ? { maske: 'holzTief' as Farbe } : {}), nase: 'rosa' }, haltung)
}
export function hund(farbe: number, haltung = 0): Pixelbild {
  const t = [BRAUN, WEISS, GOLD, WEISS, GRAU, ['erde', 'erdeDunkel', 'umriss'] as Drei][farbe] ?? BRAUN
  return vierbeiner({ ton: t, fell: farbe === 1 ? scheckig(WEISS, DUNKEL, 1) : glatt(t), l: 24, h: 13, bein: 9, dick: 3, kopf: 6.5, schnauze: 4, hals: 4, ohr: 'haengend', schwanz: 'buschig', bauch: 'putzHell' }, haltung)
}

const REH: Drei = ['holzHell', 'holz', 'holzDunkel']
const FUCHS: Drei = ['orange', 'orange', 'ziegel']

/** Die 24 wilden Tiere des Albums. */
export function wildtier(id: string, haltung = 0): Pixelbild {
  const v = (t: Partial<Vierbeiner> & { ton: Drei }) => vierbeiner({ fell: glatt(t.ton), l: 24, h: 13, bein: 8, dick: 3, kopf: 6, schnauze: 3.5, hals: 3, ohr: 'spitz', schwanz: 'stummel', ...t }, haltung)
  const g = (t: Partial<Vogel> & { ton: Drei }) => vogel({ l: 18, h: 12, bein: 6, hals: 4, kopf: 5, schnabel: 'orange', schnabellaenge: 4, schwanz: t.ton[2], ...t }, haltung)
  switch (id) {
    case 'fuchs': return v({ ton: FUCHS, schwanz: 'buschig', bauch: 'weiss', hufe: 'umriss' })
    case 'igel': return v({ ton: CREME, l: 20, h: 14, bein: 3, kopf: 5, hals: -3, ohr: 'klein', schwanz: 'keiner', stacheln: true })
    case 'reh': return v({ ton: REH, l: 28, h: 15, bein: 15, dick: 2.5, hals: 10, ohr: 'lang', bauch: 'putz', hoerner: 'reh', hufe: 'umriss' })
    case 'eule': return eule()
    case 'hase': return v({ ton: REH, l: 18, h: 12, bein: 5, kopf: 5.5, ohr: 'lang', bauch: 'weiss' })
    case 'eichhoernchen': return v({ ton: ['orange', 'ziegel', 'ziegelDunkel'], l: 14, h: 9, bein: 4, dick: 2, kopf: 4.5, schnauze: 2.5, ohr: 'pinsel', schwanz: 'kringel', bauch: 'weiss' })
    case 'dachs': return v({ ton: GRAU, l: 25, h: 14, bein: 5, hals: 0, ohr: 'klein', maske: 'umriss', bauch: 'steinTief', streifen: 'steinDunkel' })
    case 'waschbaer': return v({ ton: GRAU, l: 21, h: 14, bein: 6, ohr: 'rund', schwanz: 'ringe', maske: 'umriss' })
    case 'hirsch': return v({ ton: ['holz', 'erde', 'erdeDunkel'], l: 36, h: 19, bein: 19, kopf: 7, hals: 13, hoerner: 'geweih', bauch: 'putzDunkel', hufe: 'umriss' })
    case 'wildschwein': return v({ ton: ['erde', 'erdeDunkel', 'umriss'], l: 32, h: 20, bein: 7, kopf: 8, schnauze: 5, hals: -1, schwanz: 'quaste', maehne: 'umriss' })
    case 'maus': return v({ ton: REH, l: 12, h: 8, bein: 2.5, dick: 2, kopf: 4, schnauze: 2, hals: -1, ohr: 'rund', schwanz: 'lang' })
    case 'maulwurf': return v({ ton: DUNKEL, l: 18, h: 12, bein: 2, dick: 4, kopf: 5, schnauze: 3, hals: -3, ohr: 'klein', schwanz: 'stummel', nase: 'rosa', hufe: 'rosa' })
    case 'frosch': return frosch()
    case 'schwan': return g({ ton: WEISS, l: 32, h: 15, bein: 2, hals: 15, kopf: 4.5, schnabellaenge: 6 })
    case 'storch': return g({ ton: WEISS, l: 24, h: 13, bein: 18, hals: 12, kopf: 4.5, schnabel: 'rot', schnabellaenge: 11, schwanz: 'umriss', fluegel: 'steinTief', beinfarbe: 'rot' })
    case 'reiher': return g({ ton: SILBER, l: 24, h: 12, bein: 17, hals: 14, kopf: 4, schnabel: 'gold', schnabellaenge: 10, schwanz: 'steinDunkel', fluegel: 'steinDunkel', beinfarbe: 'strohDunkel' })
    case 'biber': return v({ ton: ['erde', 'erdeDunkel', 'umriss'], l: 25, h: 16, bein: 4, hals: 0, ohr: 'rund', schwanz: 'flach' })
    case 'otter': return v({ ton: ['erdeHell', 'erdeDunkel', 'umriss'], l: 30, h: 11, bein: 4, hals: 4, kopf: 5, ohr: 'klein', schwanz: 'lang', bauch: 'putzDunkel' })
    case 'steinbock': return v({ ton: ['holz', 'holzDunkel', 'holzTief'], l: 29, h: 18, bein: 13, hals: 7, hoerner: 'steinbock', bauch: 'putzDunkel', bart: true, hufe: 'umriss' })
    case 'murmeltier': return v({ ton: ['holzHell', 'holzDunkel', 'holzTief'], l: 21, h: 15, bein: 4, hals: 1, ohr: 'rund', schwanz: 'buschig', bauch: 'putzDunkel' })
    case 'adler': return g({ ton: ['holz', 'erdeDunkel', 'umriss'], l: 26, h: 17, bein: 5, hals: 3, kopf: 6, schnabel: 'akzent', schnabellaenge: 6, kopffarbe: 'gold', aufrecht: true, beinfarbe: 'akzent' })
    case 'luchs': return v({ ton: ['strohHell', 'holzHell', 'holz'], l: 29, h: 16, bein: 12, dick: 4, kopf: 7, hals: 4, ohr: 'pinsel', bauch: 'weiss', fell: (u, w) => (korn(Math.floor(u * 7), Math.floor(w * 5), 3) < 0.22 ? 'holzTief' : glatt(['strohHell', 'holzHell', 'holz'])(u, w)) })
    case 'specht': return g({ ton: ['steinTief', 'umriss', 'umriss'], l: 16, h: 11, bein: 3, hals: 3, kopf: 4.5, schnabel: 'steinDunkel', schnabellaenge: 6, brust: 'weiss', schwanz: 'rot', kopffarbe: 'rot', fluegel: 'weiss', aufrecht: true })
    default: return fledermaus()
  }
}

function eule(): Pixelbild {
  const b = new Pixelbild(34, 40)
  ellipse(b, 17, 24, 11, 13, (u, v) => (v < 0.1 && Math.abs(u) < 0.55 ? (korn(Math.floor(u * 6), Math.floor(v * 6)) < 0.4 ? 'holz' : 'putz') : Math.abs(u) > 0.6 ? 'holzTief' : 'holzDunkel'))
  ellipse(b, 17, 13, 11, 9, 'holzDunkel')
  vieleck(b, [[7, 10], [6, 2], [13, 6]], 'holzTief'); vieleck(b, [[27, 10], [28, 2], [21, 6]], 'holzTief')
  for (const x of [12, 22]) { ellipse(b, x, 13, 5, 5, 'putz'); ellipse(b, x, 13, 3.2, 3.2, 'akzent'); ellipse(b, x, 13, 1.7, 1.7, 'umriss') }
  vieleck(b, [[15, 15], [19, 15], [17, 20]], 'gold')
  for (const x of [13, 20]) rechteck(b, x, 36, 3, 2, 'gold')
  umrande(b)
  return b
}
function frosch(): Pixelbild {
  const b = new Pixelbild(34, 26)
  ellipse(b, 9, 19, 7, 5, 'laub'); ellipse(b, 25, 19, 7, 5, 'laub')
  ellipse(b, 17, 16, 11, 8, (u, v) => (v < -0.35 ? 'grasHell' : -u + v > 0.4 ? 'laubHell' : 'laub'))
  for (const x of [11, 23]) { ellipse(b, x, 8, 4, 4, 'laubHell'); ellipse(b, x, 7.5, 2.4, 2.4, 'weiss'); rechteck(b, x - 1, 6, 2, 3, 'umriss') }
  linie(b, 11, 16, 17, 18, 'laubTief'); linie(b, 17, 18, 23, 16, 'laubTief')
  for (const x of [6, 25]) rechteck(b, x, 22, 5, 2, 'laubDunkel')
  umrande(b)
  return b
}
function fledermaus(): Pixelbild {
  const b = new Pixelbild(48, 30)
  for (const d of [-1, 1]) vieleck(b, [[24, 12], [24 + d * 10, 4], [24 + d * 22, 7], [24 + d * 18, 14], [24 + d * 15, 12], [24 + d * 11, 18], [24 + d * 8, 15], [24, 21]], (x) => (Math.abs(x - 24) % 7 === 0 ? 'umriss' : 'holzTief'))
  ellipse(b, 24, 15, 5, 7, 'holzDunkel'); ellipse(b, 24, 9, 4.5, 4, 'holz')
  vieleck(b, [[20, 8], [20, 1], [23, 6]], 'holzDunkel'); vieleck(b, [[28, 8], [28, 1], [25, 6]], 'holzDunkel')
  rechteck(b, 22, 8, 1, 2, 'umriss'); rechteck(b, 25, 8, 1, 2, 'umriss')
  umrande(b)
  return b
}

interface Fisch { ton: Drei; l: number; h: number; form?: 'spitz' | 'rund' | 'aal' | 'platt'; flosse?: Farbe; punkte?: Farbe; streifen?: Farbe; barteln?: boolean; bauch?: Farbe }
const FISCHE: Record<string, Fisch> = {
  karpfen: { ton: ['stroh', 'strohDunkel', 'holzTief'], l: 34, h: 17, flosse: 'holzDunkel', barteln: true }, forelle: { ton: ['steinHell', 'stein', 'steinDunkel'], l: 34, h: 12, punkte: 'rot', bauch: 'putzHell' },
  hecht: { ton: ['laubHell', 'laubDunkel', 'laubTief'], l: 42, h: 11, form: 'spitz', punkte: 'strohHell', bauch: 'putz' }, barsch: { ton: ['grasHell', 'grasDunkel', 'grasSchatten'], l: 30, h: 15, streifen: 'laubTief', flosse: 'rot' },
  zander: { ton: ['steinHell', 'grasTief', 'grasSchatten'], l: 38, h: 12, form: 'spitz', streifen: 'steinTief' }, aal: { ton: ['holzDunkel', 'holzTief', 'umriss'], l: 44, h: 7, form: 'aal', bauch: 'putzDunkel' },
  wels: { ton: ['steinDunkel', 'steinTief', 'umriss'], l: 42, h: 15, form: 'platt', barteln: true, bauch: 'steinHell' }, schleie: { ton: ['laubHell', 'grasDunkel', 'laubDunkel'], l: 31, h: 14, bauch: 'stroh' },
  rotauge: { ton: ['schnee', 'schneeSchatten', 'steinDunkel'], l: 28, h: 13, flosse: 'rot' }, rotfeder: { ton: ['strohHell', 'stroh', 'strohDunkel'], l: 27, h: 14, flosse: 'rot' }, brasse: { ton: ['putz', 'putzDunkel', 'holz'], l: 30, h: 20, form: 'rund', flosse: 'steinDunkel' },
  karausche: { ton: ['akzent', 'gold', 'strohDunkel'], l: 26, h: 17, form: 'rund', flosse: 'holzDunkel' }, stichling: { ton: ['schnee', 'wasser', 'wasserDunkel'], l: 20, h: 8, bauch: 'rot' }, saibling: { ton: ['wasserHell', 'wasserDunkel', 'nacht'], l: 33, h: 12, punkte: 'rosa', bauch: 'orange', flosse: 'weiss' },
  regenbogenforelle: { ton: ['schnee', 'schneeSchatten', 'laubDunkel'], l: 35, h: 13, punkte: 'steinTief', bauch: 'rosa' }, aesche: { ton: ['steinHell', 'stein', 'steinDunkel'], l: 33, h: 12, flosse: 'lila', punkte: 'steinTief' }, quappe: { ton: ['strohDunkel', 'holzDunkel', 'holzTief'], l: 37, h: 11, form: 'platt', barteln: true, punkte: 'holzTief' },
  renke: { ton: ['weiss', 'schneeSchatten', 'blau'], l: 31, h: 11, flosse: 'steinDunkel' }, giebel: { ton: ['steinHell', 'putzDunkel', 'steinDunkel'], l: 25, h: 15, form: 'rund' }, stoer: { ton: ['steinHell', 'steinDunkel', 'steinTief'], l: 46, h: 11, form: 'spitz', streifen: 'steinHell', bauch: 'putz', barteln: true },
  goldorfe: { ton: ['strohHell', 'orange', 'ziegel'], l: 31, h: 12, flosse: 'orange' }, koi: { ton: ['weiss', 'schnee', 'schneeSchatten'], l: 34, h: 16, punkte: 'orange', flosse: 'weiss', barteln: true }, mondfisch: { ton: ['blauHell', 'lilaHell', 'lila'], l: 27, h: 22, form: 'rund', flosse: 'akzent', punkte: 'weiss' },
}

export function fisch(id: string): Pixelbild {
  if (id === 'alter_stiefel') {
    const b = new Pixelbild(34, 34)
    vieleck(b, [[9, 4], [20, 4], [20, 18], [30, 22], [30, 29], [9, 29]], (x, y) => (y > 26 ? 'umriss' : x < 12 ? 'holz' : 'holzDunkel'))
    for (let k = 0; k < 4; k++) linie(b, 15, 8 + k * 4, 20, 7 + k * 4, 'putz')
    ellipse(b, 14, 4, 5, 2, 'holzTief'); linie(b, 24, 24, 27, 26, 'putz'); linie(b, 27, 24, 24, 26, 'putz')
    umrande(b)
    return b
  }
  const t = FISCHE[id] ?? FISCHE.karpfen!
  const b = new Pixelbild(t.l + 14, t.h + 16)
  const [x, y] = [t.l / 2 + 9, t.h / 2 + 8]
  const fl = t.flosse ?? t.ton[2]
  if (t.form === 'aal') {
    for (let k = 0; k < t.l; k++) { const j = y + Math.sin(k * 0.24) * 5; ellipse(b, 6 + k, j, 2, t.h * 0.5 * Math.min(1, 0.35 + k / 16), (_u, v) => (v < -0.3 ? t.bauch ?? t.ton[0] : v > 0.4 ? t.ton[0] : t.ton[1])) }
    rechteck(b, 6 + t.l - 3, y + Math.sin(t.l * 0.24) * 5 - 2, 2, 2, 'umriss'); umrande(b); return b
  }
  vieleck(b, [[x - t.l * 0.4, y], [x - t.l * 0.5 - 7, y - t.h * 0.42], [x - t.l * 0.5 - 4, y], [x - t.l * 0.5 - 7, y + t.h * 0.42]], fl)
  vieleck(b, [[x - t.l * 0.15, y - t.h * 0.38], [x - t.l * 0.1, y - t.h * 0.5 - 5], [x + t.l * 0.15, y - t.h * 0.4]], fl)
  vieleck(b, [[x - t.l * 0.12, y + t.h * 0.36], [x - t.l * 0.18, y + t.h * 0.5 + 4], [x + t.l * 0.06, y + t.h * 0.4]], fl)
  const spitz = t.form === 'spitz' ? 0.55 : t.form === 'platt' ? 1.5 : 0.85
  ellipse(b, x, y, t.l / 2, t.h / 2, (u, v) => {
    if (Math.abs(v) > (1 - Math.max(0, u) ** (1 / spitz)) * 1.6 + 0.12) return null
    if (t.bauch && v < -0.35) return t.bauch
    if (t.streifen && Math.sin(u * 11) > 0.45 && v > -0.35) return t.streifen
    if (t.punkte && korn(Math.floor((u + 1) * t.l * 0.22), Math.floor((v + 1) * t.h * 0.3), 5) < 0.2 && u < 0.5) return t.punkte
    if (u > 0.42 && u < 0.5) return t.ton[2]
    return v > 0.35 ? t.ton[2] : v > -0.25 ? t.ton[1] : t.ton[0]
  })
  ellipse(b, x + t.l * 0.34, y - t.h * 0.1, 2.4, 2.4, 'weiss'); rechteck(b, x + t.l * 0.34, y - t.h * 0.1 - 1, 1.6, 2, 'umriss')
  if (t.barteln) { linie(b, x + t.l * 0.44, y + 2, x + t.l * 0.4, y + 7, t.ton[2]); linie(b, x + t.l * 0.48, y + 2, x + t.l * 0.52, y + 6, t.ton[2]) }
  umrande(b)
  return b
}

const FALTER: Record<string, readonly [Farbe, Farbe, Farbe]> = {
  zitronenfalter: ['akzent', 'strohHell', 'gold'], tagpfauenauge: ['ziegel', 'blau', 'strohHell'], admiral: ['umriss', 'rot', 'weiss'], schwalbenschwanz: ['strohHell', 'umriss', 'blau'], kohlweissling: ['weiss', 'schnee', 'steinTief'], blaeuling: ['blau', 'blauHell', 'weiss'],
  kleiner_fuchs: ['orange', 'umriss', 'blauHell'], trauermantel: ['ziegelDunkel', 'putz', 'blau'], apollofalter: ['weiss', 'rot', 'steinDunkel'], nachtpfauenauge: ['holz', 'putzDunkel', 'umriss'], mondspinner: ['laubHell', 'lilaHell', 'akzent'],
}
/** Schmetterling von oben, `offen` von 0,3 bis 1 für den Flügelschlag. */
export function falter(id: string, offen = 1): Pixelbild {
  const [grund, rand, punkt] = FALTER[id] ?? FALTER.zitronenfalter!
  const b = new Pixelbild(36, 32)
  for (const d of [-1, 1]) {
    ellipse(b, 18 + d * 8 * offen, 11, 8.5 * offen, 8, (u, v) => (u * d > 0.55 || v > 0.62 ? rand : (u - 0.2 * d) ** 2 + (v - 0.1) ** 2 < 0.09 ? punkt : grund))
    ellipse(b, 18 + d * 6.5 * offen, 21, 6.5 * offen, 6.5, (u, v) => (v < -0.55 ? rand : u * u + v * v < 0.12 ? punkt : grund))
    if (id === 'schwalbenschwanz' || id === 'mondspinner') linie(b, 18 + d * 8 * offen, 26, 18 + d * 10 * offen, 30, rand, 2)
    linie(b, 18, 7, 18 + d * 4, 2, 'umriss')
  }
  ellipse(b, 18, 15, 1.8, 9, 'umriss')
  umrande(b)
  return b
}
const KAEFER: Record<string, readonly [Farbe, Farbe, Farbe]> = { marienkaefer: ['rot', 'umriss', 'umriss'], maikaefer: ['holz', 'umriss', 'holzTief'], hirschkaefer: ['ziegelDunkel', 'umriss', 'umriss'], rosenkaefer: ['laubHell', 'laubDunkel', 'akzent'], gluehwuermchen: ['holzTief', 'umriss', 'akzent'], bergkaefer: ['blauHell', 'umriss', 'nacht'], hummel: ['umriss', 'umriss', 'akzent'], wasserlaeufer: ['steinDunkel', 'steinTief', 'stein'] }
export function insekt(id: string, offen = 1): Pixelbild {
  if (id in FALTER) return falter(id, offen)
  if (id === 'libelle') {
    const b = new Pixelbild(38, 30)
    for (const d of [-1, 1]) { ellipse(b, 19 + d * 9, 10, 9, 2.6, 'blauHell'); ellipse(b, 19 + d * 8, 15, 8, 2.6, 'schnee') }
    for (let k = 0; k < 18; k++) rechteck(b, 18, 8 + k, 3, 1, k % 4 === 3 ? 'nacht' : 'blau')
    ellipse(b, 19.5, 6, 3.4, 3, 'laub')
    umrande(b)
    return b
  }
  const [ruecken, kopf, punkt] = KAEFER[id] ?? KAEFER.marienkaefer!
  const b = new Pixelbild(32, 34)
  const lang = id === 'wasserlaeufer' || id === 'bergkaefer' ? 5 : 8.5
  for (const [y, w] of [[13, 1], [19, 1], [25, 0.8]] as const) for (const d of [-1, 1]) { const l = id === 'wasserlaeufer' ? 14 : 12; linie(b, 16, y, 16 + d * l * w, y + (y - 19) * 0.6, 'umriss') }
  ellipse(b, 16, 20, lang, 10, (u, v) => {
    if (id === 'hummel') return v > 0.5 ? 'akzent' : v > 0.05 ? 'umriss' : v > -0.4 ? 'akzent' : v > -0.75 ? 'umriss' : 'weiss'
    if (Math.abs(u) < 0.09) return kopf
    if (id === 'gluehwuermchen' && v < -0.35) return 'akzent'
    if (id === 'marienkaefer' && [[-0.5, 0.35], [0.5, 0.35], [-0.45, -0.35], [0.45, -0.35]].some(([a, c]) => (u - a!) ** 2 + (v - c!) ** 2 < 0.05)) return punkt
    if (id === 'bergkaefer' && Math.abs(Math.sin(v * 5)) < 0.35) return punkt
    return -u * 0.6 + v > 0.45 ? heller(ruecken) : u > 0.55 ? dunkler(ruecken) : ruecken
  })
  if (id === 'hummel') for (const d of [-1, 1]) ellipse(b, 16 + d * 9, 15, 6, 4, 'schnee')
  ellipse(b, 16, 9, lang * 0.6, 4, kopf)
  if (id === 'hirschkaefer') for (const d of [-1, 1]) { linie(b, 16 + d * 3, 7, 16 + d * 7, 2, 'ziegelDunkel', 2); linie(b, 16 + d * 7, 2, 16 + d * 3, 1, 'ziegelDunkel', 2) } else for (const d of [-1, 1]) linie(b, 16 + d * 2, 6, 16 + d * (id === 'bergkaefer' ? 11 : 6), id === 'bergkaefer' ? 1 : 3, 'umriss')
  umrande(b)
  return b
}

export function kraehe(haltung = 0): Pixelbild { return vogel({ ton: ['steinTief', 'umriss', 'umriss'], l: 18, h: 11, bein: 4, hals: 3, kopf: 4.5, schnabel: 'steinDunkel', schnabellaenge: 5, schwanz: 'umriss', fluegel: 'nacht', beinfarbe: 'steinTief' }, haltung) }
