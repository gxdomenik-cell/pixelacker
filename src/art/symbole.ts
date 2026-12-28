import { dunkler, heller, type Farbe } from '../data/farben.ts'
import type { WareId } from '../data/waren.ts'
import { Pixelbild } from './pixelbild.ts'
import { ellipse, korn, kugel, linie, rechteck, umrande, vieleck, type Fuellung } from './zeichnen.ts'

/** Symbole für Waren und Knöpfe, alle 24×24 Punkte groß. */
type Maler = (b: Pixelbild) => void

const ku = (b: Pixelbild, x: number, y: number, rx: number, ry: number, f: Farbe) => kugel(b, x, y, rx, ry, heller(f), f, dunkler(f))
const blatt = (b: Pixelbild, x: number, y: number, x2: number, y2: number) => { linie(b, x, y, x2, y2, 'laub', 2); b.setze(x2, y2, 'laubHell') }
const aehre = (hell: Farbe, mittel: Farbe, dunkel: Farbe, granne = false): Maler => (b) => {
  for (const [x, y, s] of [[5, 7, -1], [19, 7, 1], [12, 3, 0]] as const) {
    linie(b, 12, 21, x, y + 8, dunkel, 2)
    for (let k = 0; k < 5; k++) { const f = k < 2 ? hell : mittel; const j = y + k * 2 + 1; const m = x - s * k * 0.5; rechteck(b, m - 2, j, 2, 2, f); rechteck(b, m + 1, j - 1, 2, 2, k % 2 ? dunkel : mittel); b.setze(m, j, dunkel); if (granne) { b.setze(m - 3, j - 2, hell); b.setze(m + 3, j - 3, hell) } }
    rechteck(b, x, y - 1, 1, 2, hell)
  }
  rechteck(b, 9, 17, 7, 2, 'rot')
}
const flasche = (inhalt: Farbe, etikett: Farbe): Maler => (b) => {
  rechteck(b, 9, 7, 6, 3, 'schnee'); rechteck(b, 7, 10, 10, 12, (u, v) => (v < 2 ? 'schnee' : u < 2 ? heller(inhalt) : u > 8 ? dunkler(inhalt) : inhalt))
  rechteck(b, 9, 3, 6, 3, 'holz'); rechteck(b, 8, 14, 8, 5, 'putzHell'); ku(b, 12, 16.5, 2, 2, etikett)
}
const kanne = (f: Farbe): Maler => (b) => { rechteck(b, 6, 9, 12, 13, (u, v) => (v === 0 ? 'steinDunkel' : u < 3 ? 'weiss' : u > 9 ? 'stein' : 'schneeSchatten')); rechteck(b, 8, 5, 8, 4, 'steinHell'); rechteck(b, 7, 3, 10, 3, 'schneeSchatten'); rechteck(b, 9, 13, 6, 5, f) }
const eier = (f: Farbe): Maler => (b) => { for (const [x, y] of [[12, 9], [7, 13], [17, 13]] as const) { ellipse(b, x, y, 5, 6.2, 'umriss'); ellipse(b, x, y, 4, 5.2, (u, v) => (-u + v > 0.5 ? 'weiss' : u - v > 0.7 ? dunkler(f) : f)) } vieleck(b, [[2, 15], [22, 15], [19, 21], [5, 21]], (x, y) => ((x + y) % 4 < 2 ? 'strohDunkel' : 'stroh')) }
const beeren = (f: Farbe, art: 'glatt' | 'koernig'): Maler => (b) => {
  for (const [x, y] of [[6.5, 11], [17, 11], [12, 17]] as const) { ellipse(b, x, y, 5.4, 5.4, 'umriss'); ku(b, x, y, 4.4, 4.4, f); if (art === 'koernig') for (let k = 0; k < 6; k++) b.setze(x - 3 + korn(k, 1) * 6, y - 3 + korn(k, 2) * 6, k % 2 ? heller(f) : dunkler(f)); else { b.setze(x, y - 3, 'nacht'); b.setze(x - 2, y - 2, 'blauHell') } }
  blatt(b, 12, 7, 6, 4); blatt(b, 12, 7, 18, 4)
}
const kaese = (f: Farbe, loch: Farbe): Maler => (b) => { vieleck(b, [[2, 13], [14, 5], [22, 11], [22, 19], [2, 19]], (x, y) => (y < 13 - (x > 14 ? 13 - x : (x - 2) * 0.66) + 8 && y < 13 ? heller(f) : f)); rechteck(b, 2, 13, 20, 1, 'strohHell'); for (const [x, y, r] of [[7, 16, 1.7], [14, 15.5, 1.3], [18, 17, 1.7], [13, 9.5, 1.4]] as const) ellipse(b, x, y, r, r, loch) }
const sack = (f: Farbe): Maler => (b) => { ellipse(b, 12, 15, 9, 8, (u, v) => (-u + v > 0.5 ? 'weiss' : u - v * 0.5 > 0.6 ? 'putzDunkel' : 'putz')); vieleck(b, [[7, 3], [17, 3], [15, 9], [9, 9]], 'putzHell'); rechteck(b, 8, 7, 8, 2, 'holzDunkel'); ku(b, 12, 15, 3, 3, f) }
const laib = (oben: Farbe, belag?: Farbe): Maler => (b) => { ellipse(b, 12, 13, 10, 7, (u, v) => (-u * 0.4 + v > 0.35 ? heller(oben) : v < -0.45 ? dunkler(oben) : oben)); for (const x of [7, 12, 17]) linie(b, x + 1, 8, x - 2, 14, 'putzHell', 2); if (belag) { vieleck(b, [[4, 9], [20, 9], [19, 13], [16, 12], [15, 17], [13, 13], [9, 13], [8, 16], [6, 12]], belag); linie(b, 6, 10, 12, 10, 'strohHell') } }
const fischbild = (o: Farbe, m: Farbe, u: Farbe, extra?: Farbe, lang = false): Maler => (b) => {
  vieleck(b, [[6, 13], [0.5, 8], [2, 13], [0.5, 18]], o)
  ellipse(b, 13, 13, 9, lang ? 4.2 : 6, (_x, v) => (v > 0.3 ? o : v > -0.3 ? m : u))
  vieleck(b, [[9, 8], [14, 4], [16, 8]], o)
  if (extra) for (const [x, y] of [[8, 12], [11, 14], [12, 11], [15, 13]] as const) b.setze(x, y, extra)
  rechteck(b, 18, 11, 2, 2, 'umriss'); linie(b, 16, 9, 16, 16, o)
}
const brocken = (f: Farbe, funkel?: Farbe): Maler => (b) => { for (const [x, y, r] of [[8, 14, 6.5], [16, 15, 6], [12, 9, 5.5]] as const) { ellipse(b, x, y, r + 1, r * 0.9 + 1, 'umriss'); ellipse(b, x, y, r, r * 0.9, (u, v) => { const k = korn(Math.floor(u * 3), Math.floor(v * 3), x) - 0.5; return funkel && korn(Math.floor(u * 4), Math.floor(v * 4), y) < 0.3 ? funkel : -u + v + k > 0.45 ? heller(f) : u - v + k > 0.6 ? dunkler(f) : f }) } }

export const WARENBILD: Record<WareId, Maler> = {
  weizen: aehre('strohHell', 'akzent', 'strohDunkel'), hafer: aehre('weiss', 'putz', 'putzDunkel'), roggen: aehre('stroh', 'strohDunkel', 'holzDunkel', true),
  mais: (b) => { ellipse(b, 12, 11, 5, 9, (u, v) => ((Math.floor(u * 5) + Math.floor(v * 7)) % 2 ? 'akzent' : u > 0.3 ? 'gold' : 'strohHell')); vieleck(b, [[4, 9], [10, 22], [13, 21], [8, 14]], 'laub'); vieleck(b, [[20, 9], [14, 22], [11, 21], [16, 14]], 'laubDunkel') },
  karotte: (b) => { vieleck(b, [[8, 8], [16, 8], [13, 22], [11, 22]], (x, y) => (Math.floor(y) % 4 === 0 && x > 12 ? 'ziegel' : x < 11 ? 'strohHell' : x > 14 ? 'ziegel' : 'orange')); for (const x of [8, 12, 16]) linie(b, 12, 8, x, 2, 'laub', 2); b.setze(8, 2, 'laubHell') },
  kartoffel: (b) => { ku(b, 9, 14, 7, 6, 'strohDunkel'); ku(b, 16, 10, 6, 5, 'strohDunkel'); for (const [x, y] of [[7, 13], [11, 16], [15, 9], [18, 11]] as const) b.setze(x, y, 'holzTief') },
  salat: (b) => { ellipse(b, 12, 13, 10, 8.5, (u, v) => (Math.abs(Math.sin(Math.atan2(v, u) * 4)) < 0.2 ? 'laub' : u * u + v * v < 0.35 ? 'grasHell' : 'laubHell')); ellipse(b, 12, 13, 4, 3.5, 'strohHell') },
  tomate: (b) => { ku(b, 12, 14, 9, 7.5, 'rot'); for (const [x, y] of [[7, 7], [17, 7], [12, 11], [12, 3]] as const) linie(b, 12, 7, x, y, 'laub', 2); b.setze(7, 12, 'weiss') },
  kuerbis: (b) => { ellipse(b, 12, 14, 10, 7.5, (u, v) => (Math.abs(Math.sin(u * 5)) < 0.25 ? 'ziegel' : -u * 0.5 + v > 0.35 ? 'strohHell' : u > 0.6 ? 'ziegel' : 'orange')); rechteck(b, 11, 3, 3, 5, 'laubDunkel'); linie(b, 14, 4, 18, 5, 'laub') },
  erdbeere: (b) => { vieleck(b, [[4, 9], [8, 6], [16, 6], [20, 9], [17, 16], [12, 22], [7, 16]], (x) => (x < 9 ? 'ziegelHell' : x > 16 ? 'ziegelDunkel' : 'rot')); for (const [x, y] of [[8, 10], [12, 12], [16, 10], [10, 15], [14, 16], [12, 9]] as const) b.setze(x, y, 'strohHell'); vieleck(b, [[5, 8], [12, 3], [19, 8], [12, 7]], 'laub') },
  himbeere: beeren('rosa', 'koernig'), heidelbeere: beeren('blau', 'glatt'), waldbeeren: beeren('lila', 'koernig'),
  apfel: (b) => { ku(b, 9, 14, 6, 7, 'rot'); ku(b, 15, 14, 6, 7, 'rot'); rechteck(b, 6, 11, 2, 3, 'rosa'); rechteck(b, 11, 3, 2, 6, 'holzDunkel'); blatt(b, 13, 6, 18, 3) },
  birne: (b) => { ellipse(b, 12, 16, 7, 6.5, (u, v) => (-u + v > 0.4 ? 'strohHell' : u - v > 0.7 ? 'laub' : 'grasHell')); ellipse(b, 12, 9, 4.2, 5, (u) => (u < -0.1 ? 'strohHell' : 'grasHell')); rechteck(b, 11, 2, 2, 4, 'holzDunkel'); blatt(b, 13, 4, 18, 3) },
  kirsche: (b) => { linie(b, 7, 14, 13, 3, 'laub', 2); linie(b, 17, 15, 13, 3, 'laub', 2); ku(b, 7, 16, 5, 5, 'rot'); ku(b, 17, 17, 5, 5, 'rot'); blatt(b, 13, 4, 19, 4) },
  ei: eier('putzHell'), entenei: eier('wasserHell'), milch: kanne('blau'), ziegenmilch: kanne('laub'),
  wolle: (b) => { for (const [x, y] of [[7, 14], [17, 14], [12, 9], [12, 16], [8, 9], [16, 9]] as const) ku(b, x, y, 5, 5, 'schnee'); linie(b, 8, 12, 14, 13, 'schneeSchatten'); linie(b, 10, 16, 16, 15, 'schneeSchatten') },
  trueffel: (b) => { ellipse(b, 11, 13, 8, 7, (u, v) => (korn(Math.floor(u * 6), Math.floor(v * 6)) < 0.35 ? 'umriss' : -u + v > 0.5 ? 'holzDunkel' : 'holzTief')); ellipse(b, 18, 17, 4, 4, (u, v) => (korn(Math.floor(u * 4), Math.floor(v * 4)) < 0.4 ? 'putz' : 'holzDunkel')) },
  holz: (b) => { for (const [x, y] of [[7, 16], [17, 16], [12, 8]] as const) { ellipse(b, x, y, 6, 6, 'umriss'); ellipse(b, x, y, 5, 5, (u, v) => { const r = Math.sqrt(u * u + v * v); return r > 0.8 ? 'erdeDunkel' : r > 0.5 ? 'holzHell' : r > 0.25 ? 'holz' : 'strohHell' }) } },
  pilze: (b) => { rechteck(b, 9, 12, 6, 9, (u) => (u < 3 ? 'weiss' : 'putz')); ellipse(b, 12, 11, 9.5, 8, (u, v) => (v < -0.1 ? null : -u + v > 0.6 ? 'ziegelHell' : u > 0.4 ? 'ziegelDunkel' : 'rot')); for (const [x, y] of [[8, 7], [13, 5], [16, 9]] as const) rechteck(b, x, y, 2, 2, 'weiss') },
  honig: (b) => { rechteck(b, 5, 8, 14, 13, (u) => (u < 3 ? 'strohHell' : u > 11 ? 'gold' : 'akzent')); rechteck(b, 4, 4, 16, 4, (u) => (u < 6 ? 'holzHell' : 'holz')); rechteck(b, 7, 11, 10, 6, 'putzHell'); vieleck(b, [[12, 11.5], [15, 13], [15, 15], [12, 16.5], [9, 15], [9, 13]], 'gold') },
  karpfen: fischbild('holzDunkel', 'strohDunkel', 'stroh'), forelle: fischbild('steinDunkel', 'steinHell', 'putzHell', 'rot', true), hecht: fischbild('laubDunkel', 'laub', 'strohHell', 'strohHell', true),
  raeucherfisch: fischbild('ziegelDunkel', 'orange', 'gold', 'holzTief', true),
  stein: brocken('stein'), eisenerz: brocken('steinDunkel', 'ziegelHell'),
  edelstein: (b) => { vieleck(b, [[6, 5], [18, 5], [22, 11], [12, 22], [2, 11]], (x, y) => (y < 11 ? (x < 9 ? 'schnee' : x < 15 ? 'blauHell' : 'lilaHell') : x < 9 ? 'lilaHell' : x < 15 ? 'lila' : 'blau')); linie(b, 3, 11, 21, 11, 'weiss') },
  mehl: sack('stroh'), roggenmehl: sack('holzDunkel'),
  brot: laib('holz'), honigbrot: laib('holz', 'akzent'),
  kuchen: (b) => { rechteck(b, 4, 12, 16, 9, (_u, v) => (v < 3 ? 'weiss' : v < 5 ? 'holzHell' : v < 6 ? 'rot' : 'holzHell')); ellipse(b, 12, 11, 8.5, 3.5, 'weiss'); for (const x of [7, 12, 17]) ku(b, x, 8, 2, 2, 'rot') },
  butter: (b) => { vieleck(b, [[3, 12], [9, 8], [21, 8], [21, 15], [15, 19], [3, 19]], (x, y) => (y < 12 - (x - 3) * 0.1 ? 'strohHell' : x > 15 ? 'gold' : 'akzent')); linie(b, 3, 12, 15, 12, 'weiss'); linie(b, 8, 13, 8, 18, 'gold') },
  kaese: kaese('akzent', 'gold'), ziegenkaese: kaese('putzHell', 'putzDunkel'),
  saft: flasche('akzent', 'rot'), kirschsaft: flasche('ziegel', 'rot'),
  marmelade: (b) => { rechteck(b, 5, 8, 14, 13, (u) => (u < 3 ? 'rosa' : u > 11 ? 'ziegelDunkel' : 'rot')); rechteck(b, 4, 4, 16, 5, (u, v) => ((Math.floor(u / 2) + Math.floor(v / 2)) % 2 ? 'weiss' : 'rot')); rechteck(b, 7, 12, 10, 5, 'putzHell'); ku(b, 12, 14.5, 2, 2, 'rot') },
  stoff: (b) => { rechteck(b, 3, 6, 18, 6, (u, v) => (v < 2 ? 'blauHell' : u > 14 ? 'nacht' : 'blau')); rechteck(b, 3, 12, 18, 8, (u, v) => ((Math.floor(u) + Math.floor(v)) % 5 === 0 ? 'weiss' : v < 1 ? 'nacht' : 'blau')); ellipse(b, 20, 9, 2, 3, 'putz') },
  kleidung: (b) => { vieleck(b, [[7, 3], [17, 3], [23, 8], [20, 12], [17, 10], [17, 21], [7, 21], [7, 10], [4, 12], [1, 8]], (x) => (x < 9 ? 'laubHell' : x > 15 ? 'laubDunkel' : 'laub')); ellipse(b, 12, 3, 3, 2, 'putz'); for (const y of [9, 13, 17]) b.setze(12, y, 'akzent') },
  barren: (b) => { for (const [x, y] of [[2, 13], [12, 13], [7, 5]] as const) { vieleck(b, [[x + 2, y], [x + 8, y], [x + 10, y + 7], [x, y + 7]], 'umriss'); vieleck(b, [[x + 2.5, y + 0.8], [x + 7.5, y + 0.8], [x + 9, y + 6], [x + 1, y + 6]], (_x, j) => (j < y + 2 ? 'weiss' : 'steinHell')) } },
  werkzeug: (b) => { linie(b, 5, 21, 16, 7, 'holzHell', 3); vieleck(b, [[10, 4], [15, 1], [22, 8], [19, 12]], (x, y) => (x - y < 7 ? 'steinHell' : 'steinDunkel')); linie(b, 19, 21, 8, 7, 'holz', 3); ellipse(b, 6, 5, 4.5, 4.5, (_u, v) => (v > 0.3 ? null : 'stein')) },
}

const stern = (b: Pixelbild, x: number, y: number, r: number, f: Fuellung) => vieleck(b, Array.from({ length: 10 }, (_, k) => { const w = -Math.PI / 2 + (k * Math.PI) / 5; const d = k % 2 ? r * 0.45 : r; return [x + Math.cos(w) * d, y + Math.sin(w) * d] as const }), f)
const pfeil = (b: Pixelbild, dx: number, dy: number, f: Farbe) => { const p = (l: number, q: number) => [12 + dx * l - dy * q, 12 + dy * l + dx * q] as const; vieleck(b, [p(9, 0), p(1, 7), p(1, 3), p(-8, 3), p(-8, -3), p(1, -3), p(1, -7)], f) }

export const KNOPFBILD = {
  muenze: (b: Pixelbild) => { ellipse(b, 12, 12, 10, 10, (u, v) => (u * u + v * v > 0.72 ? 'gold' : -u + v > 0.5 ? 'strohHell' : 'akzent')); linie(b, 12, 7, 12, 17, 'gold', 2); for (const y of [8, 11, 14]) { linie(b, 9, y - 1, 12, y + 1, 'gold'); linie(b, 15, y - 1, 12, y + 1, 'gold') } },
  bauen: (b: Pixelbild) => { linie(b, 5, 20, 14, 10, 'holz', 4); linie(b, 4, 19, 13, 9, 'holzHell'); vieleck(b, [[8, 6], [13, 1], [21, 9], [16, 14]], (x, y) => (x - y < 5 ? 'steinHell' : 'steinDunkel')) },
  lager: (b: Pixelbild) => { rechteck(b, 3, 10, 18, 11, (u, v) => (Math.floor(u) % 6 === 5 ? 'holzTief' : v > 8 ? 'holzDunkel' : 'holz')); rechteck(b, 3, 5, 18, 5, 'holzHell'); rechteck(b, 2, 9, 20, 2, 'holzTief'); rechteck(b, 10, 8, 4, 5, 'akzent') },
  album: (b: Pixelbild) => { vieleck(b, [[3, 4], [12, 6], [21, 4], [21, 19], [12, 21], [3, 19]], (x) => (x < 12 ? 'putzHell' : 'putz')); linie(b, 12, 6, 12, 21, 'holzDunkel'); ellipse(b, 7.5, 11, 2.5, 3, 'laub'); for (const y of [9, 12, 15]) linie(b, 14, y + 1, 19, y, 'putzDunkel'); linie(b, 4, 16, 10, 17, 'putzDunkel') },
  stern: (b: Pixelbild) => stern(b, 12, 12.5, 11, (x, y) => (x + y < 22 ? 'strohHell' : x > 14 ? 'gold' : 'akzent')),
  karte: (b: Pixelbild) => { vieleck(b, [[2, 5], [8, 3], [15, 6], [22, 3], [22, 19], [15, 22], [8, 19], [2, 21]], (x, y) => (x + y < 14 ? 'laubHell' : y > 16 ? 'wasser' : 'gras')); linie(b, 8, 3, 8, 19, 'laubDunkel'); linie(b, 15, 6, 15, 21, 'laubDunkel'); linie(b, 4, 16, 11, 11, 'putz'); linie(b, 16, 8, 20, 12, 'rot', 2); linie(b, 20, 8, 16, 12, 'rot', 2) },
  zahnrad: (b: Pixelbild) => { for (let k = 0; k < 8; k++) { const w = (k * Math.PI) / 4; rechteck(b, 12 + Math.cos(w) * 9 - 2, 12 + Math.sin(w) * 9 - 2, 4, 4, 'steinHell') } ellipse(b, 12, 12, 8.5, 8.5, (u, v) => (u * u + v * v < 0.16 ? null : -u + v > 0.3 ? 'weiss' : u - v > 0.5 ? 'stein' : 'steinHell')) },
  bewohner: (b: Pixelbild) => { ellipse(b, 12, 21, 9, 8, (_u, v) => (v < 0 ? null : 'laub')); ellipse(b, 12, 9, 6, 6.5, 'haut'); ellipse(b, 12, 6, 6.6, 5, (_u, v) => (v < -0.1 ? null : 'holzDunkel')); b.setze(10, 10, 'umriss'); b.setze(14, 10, 'umriss') },
  herz: (b: Pixelbild) => { ellipse(b, 7.5, 9, 5.5, 5.5, (u, v) => (-u + v > 0.5 ? 'rosa' : 'rot')); ellipse(b, 16.5, 9, 5.5, 5.5, 'rot'); vieleck(b, [[2.5, 11], [21.5, 11], [12, 21.5]], (x) => (x > 15 ? 'ziegelDunkel' : 'rot')) },
  uhr: (b: Pixelbild) => { ellipse(b, 12, 12, 10, 10, (u, v) => (u * u + v * v > 0.7 ? 'holz' : 'weiss')); linie(b, 12, 12, 12, 6, 'umriss', 2); linie(b, 12, 12, 16, 14, 'umriss', 2) },
  korb: (b: Pixelbild) => { for (let k = 0; k < 20; k++) { const w = Math.PI + (k / 19) * Math.PI; rechteck(b, 12 + Math.cos(w) * 8, 12 + Math.sin(w) * 9, 2, 2, 'holzDunkel') } ku(b, 8, 10, 3, 3, 'rot'); ku(b, 14, 9, 3.5, 3.5, 'orange'); vieleck(b, [[2, 11], [22, 11], [19, 21], [5, 21]], (x, y) => ((Math.floor(x / 2) + Math.floor(y / 2)) % 2 ? 'holzHell' : 'holz')) },
  schloss: (b: Pixelbild) => { ellipse(b, 12, 9, 6.5, 7, (u, v) => (u * u + v * v < 0.35 ? null : 'steinHell')); rechteck(b, 4, 10, 16, 11, (u) => (u < 5 ? 'strohHell' : u > 12 ? 'gold' : 'akzent')); rechteck(b, 11, 13, 2, 5, 'umriss') },
  haken: (b: Pixelbild) => { linie(b, 4, 12, 9, 18, 'laub', 4); linie(b, 9, 18, 20, 5, 'laub', 4); linie(b, 9, 16, 19, 4, 'laubHell') },
  kreuz: (b: Pixelbild) => { linie(b, 5, 5, 19, 19, 'rot', 4); linie(b, 19, 5, 5, 19, 'rot', 4) },
  hoch: (b: Pixelbild) => pfeil(b, 0, -1, 'laubHell'), runter: (b: Pixelbild) => pfeil(b, 0, 1, 'orange'), links: (b: Pixelbild) => pfeil(b, -1, 0, 'putz'), rechts: (b: Pixelbild) => pfeil(b, 1, 0, 'putz'),
  plus: (b: Pixelbild) => { rechteck(b, 10, 4, 4, 16, 'putzHell'); rechteck(b, 4, 10, 16, 4, 'putzHell') }, minus: (b: Pixelbild) => rechteck(b, 4, 10, 16, 4, 'putzHell'),
  verschieben: (b: Pixelbild) => { for (const [x, y] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) { linie(b, 12, 12, 12 + x * 7, 12 + y * 7, 'putzHell', 3); vieleck(b, [[12 + x * 11, 12 + y * 11], [12 + x * 6 - y * 4.5, 12 + y * 6 + x * 4.5], [12 + x * 6 + y * 4.5, 12 + y * 6 - x * 4.5]], 'putzHell') } },
  drehen: (b: Pixelbild) => { for (let k = 0; k < 40; k++) { const w = 0.4 + (k / 40) * 5; rechteck(b, 12 + Math.cos(w) * 7.5 - 1, 12 + Math.sin(w) * 7.5 - 1, 3, 3, 'putzHell') } vieleck(b, [[14, 12], [23, 12], [18, 19]], 'putzHell') },
  futter: (b: Pixelbild) => { vieleck(b, [[2, 11], [22, 11], [18, 20], [6, 20]], (_x, y) => (y > 17 ? 'holzTief' : 'holz')); ellipse(b, 12, 11, 9, 4, (u, v) => (korn(Math.floor(u * 9), Math.floor(v * 4)) < 0.4 ? 'strohHell' : 'akzent')); for (const x of [7, 12, 17]) linie(b, x, 8, x + (x - 12) * 0.4, 3, 'laubHell', 2) },
  geschenk: (b: Pixelbild) => { rechteck(b, 3, 9, 18, 12, (u) => (u > 7 && u < 11 ? 'akzent' : u < 7 ? 'rot' : 'ziegel')); rechteck(b, 2, 6, 20, 5, (u) => (u > 8 && u < 12 ? 'strohHell' : 'rot')); ellipse(b, 8, 4, 3.5, 2.5, 'akzent'); ellipse(b, 16, 4, 3.5, 2.5, 'akzent') },
  axt: (b: Pixelbild) => { linie(b, 6, 22, 15, 5, 'holzHell', 3); vieleck(b, [[12, 2], [19, 6], [22, 14], [13, 11]], (x, y) => (x + y > 26 ? 'weiss' : 'steinHell')) },
  netz: (b: Pixelbild) => { linie(b, 4, 22, 11, 13, 'holzHell', 3); ellipse(b, 15, 8, 7, 7, (u, v) => (u * u + v * v > 0.7 ? 'holzDunkel' : (Math.floor(u * 6) + Math.floor(v * 6)) % 2 ? 'schnee' : 'blauHell')) },
  spitzhacke: (b: Pixelbild) => { linie(b, 6, 22, 14, 6, 'holzHell', 3); for (let k = 0; k <= 20; k++) { const t = k / 20; rechteck(b, 3 + t * 18, 8 - Math.sin(t * Math.PI) * 5 + t * 5, 3, 3, t < 0.15 || t > 0.85 ? 'weiss' : 'steinDunkel') } },
  angel: (b: Pixelbild) => { linie(b, 3, 21, 17, 3, 'holz', 2); linie(b, 17, 3, 19, 14, 'weiss'); ellipse(b, 19, 16, 2.6, 2.6, (_u, v) => (v > 0 ? 'rot' : 'weiss')); ellipse(b, 7, 17, 2.5, 2.5, 'steinDunkel') },
  note: (b: Pixelbild) => { rechteck(b, 8, 4, 2, 14, 'putzHell'); rechteck(b, 18, 3, 2, 13, 'putzHell'); vieleck(b, [[8, 4], [20, 2], [20, 6], [8, 8]], 'putzHell'); ellipse(b, 6.5, 18, 3.5, 2.8, 'akzent'); ellipse(b, 16.5, 16, 3.5, 2.8, 'akzent') },
  ton: (b: Pixelbild) => { vieleck(b, [[3, 9], [8, 9], [14, 4], [14, 20], [8, 15], [3, 15]], 'putzHell'); linie(b, 17, 9, 17, 15, 'akzent', 2); linie(b, 21, 6, 21, 18, 'akzent', 2) },
  blatt: (b: Pixelbild) => { ellipse(b, 13, 11, 8, 8, (u, v) => (u < -0.4 && v < -0.4 ? null : -u + v > 0.3 ? 'laubHell' : 'laub')); linie(b, 4, 21, 17, 7, 'laubDunkel') },
  haendler: (b: Pixelbild) => { rechteck(b, 4, 11, 16, 7, 'holz'); vieleck(b, [[3, 11], [5, 3], [19, 3], [21, 11]], (x) => (Math.floor(x / 3) % 2 ? 'rot' : 'weiss')); for (const x of [8, 16]) { ellipse(b, x, 19, 3.5, 3.5, 'holzTief'); ellipse(b, x, 19, 1.5, 1.5, 'holzHell') } },
  ziel: (b: Pixelbild) => ellipse(b, 12, 12, 10, 10, (u, v) => { const r = Math.sqrt(u * u + v * v); return r < 0.25 ? 'akzent' : r < 0.5 ? 'rot' : r < 0.75 ? 'weiss' : 'rot' }),
  schere: (b: Pixelbild) => { linie(b, 7, 17, 18, 3, 'steinHell', 3); linie(b, 17, 17, 6, 3, 'stein', 3); for (const x of [6, 18]) ellipse(b, x, 18.5, 3.8, 3.8, (u, v) => (u * u + v * v < 0.25 ? null : 'rot')) },
  sonne: (b: Pixelbild) => { for (let k = 0; k < 8; k++) { const w = (k * Math.PI) / 4; linie(b, 12 + Math.cos(w) * 8, 12 + Math.sin(w) * 8, 12 + Math.cos(w) * 10.5, 12 + Math.sin(w) * 10.5, 'akzent', 2) } ku(b, 12, 12, 6.5, 6.5, 'akzent') },
  mond: (b: Pixelbild) => ellipse(b, 12, 12, 9.5, 9.5, (u, v) => ((u - 0.45) ** 2 + (v - 0.25) ** 2 < 0.62 ? null : 'strohHell')),
  regen: (b: Pixelbild) => { ku(b, 8, 9, 5, 4.5, 'schneeSchatten'); ku(b, 15, 8, 6, 5.5, 'schneeSchatten'); for (const x of [7, 12, 17]) linie(b, x, 16, x - 2, 21, 'blau', 2) },
  schnee: (b: Pixelbild) => { for (let k = 0; k < 3; k++) { const w = (k * Math.PI) / 3; linie(b, 12 - Math.cos(w) * 9, 12 - Math.sin(w) * 9, 12 + Math.cos(w) * 9, 12 + Math.sin(w) * 9, 'schnee', 2) } },
  nebel: (b: Pixelbild) => { for (const [y, x] of [[6, 5], [11, 2], [16, 6]] as const) rechteck(b, x, y, 16, 3, 'schneeSchatten') },
  auge: (b: Pixelbild) => { ellipse(b, 12, 12, 10, 6, 'weiss'); ellipse(b, 12, 12, 4, 4, 'laub'); ellipse(b, 12, 12, 2, 2, 'umriss') },
  helm: (b: Pixelbild) => { ellipse(b, 12, 15, 9, 9, (_u, v) => (v < 0 ? null : 'akzent')); rechteck(b, 1, 15, 22, 3, 'gold'); rechteck(b, 11, 6, 3, 9, 'strohHell') },
  speichern: (b: Pixelbild) => { rechteck(b, 3, 3, 18, 18, 'blau'); rechteck(b, 7, 3, 10, 7, 'steinHell'); rechteck(b, 13, 4, 2, 5, 'steinTief'); rechteck(b, 6, 13, 12, 8, 'weiss'); linie(b, 8, 16, 15, 16, 'stein') },
  wuerfel: (b: Pixelbild) => { rechteck(b, 3, 3, 18, 18, (u, v) => (u + v < 16 ? 'weiss' : 'putzHell')); for (const [x, y] of [[7, 7], [16, 7], [12, 12], [7, 16], [16, 16]] as const) ellipse(b, x, y, 1.7, 1.7, 'umriss') },
  kraehe: (b: Pixelbild) => { ellipse(b, 11, 15, 7, 5, 'umriss'); ellipse(b, 16, 8, 4, 4, 'steinTief'); vieleck(b, [[19, 7], [23, 9], [19, 10]], 'gold'); b.setze(17, 7, 'weiss'); vieleck(b, [[5, 13], [0, 19], [7, 18]], 'umriss'); rechteck(b, 9, 20, 1, 3, 'gold'); rechteck(b, 13, 20, 1, 3, 'gold') },
} satisfies Record<string, Maler>
export type Knopfbild = keyof typeof KNOPFBILD

const fertig = (m: Maler) => { const b = new Pixelbild(24, 24); m(b); umrande(b); return b }
export const warensymbol = (w: WareId) => fertig(WARENBILD[w])
export const knopfsymbol = (k: Knopfbild) => fertig(KNOPFBILD[k])
export const istWare = (n: string): n is WareId => n in WARENBILD
