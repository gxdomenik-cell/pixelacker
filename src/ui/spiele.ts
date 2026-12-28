import { axt, bachbild, fundbild, lichtung, scheit, schwimmerbild, seebild } from '../art/spielbilder.ts'
import { figurbild } from '../art/figur/figurbild.ts'
import { entdecke, minispielAnteil, minispielLohn, type Lohn } from '../core/belohnung.ts'
import { losfund } from '../core/ereignisse.ts'
import { Angelrunde, Hackrunde, Waschrunde } from '../core/minispiele.ts'
import { zaehle, type MinispielId } from '../core/stand.ts'
import { ALBUM, type AlbumId } from '../data/album.ts'
import { FARBEN, type Farbe } from '../data/farben.ts'
import { HACKEN, WASCHEN } from '../data/spiele.ts'
import { TEXTE as T } from '../data/texte.ts'
import { albumbild, leinwand, symbol } from './bild.ts'
import { el, knopf, type Kind } from './dom.ts'
import { prozent } from './format.ts'
import { fisch } from '../art/tiere.ts'
import { fenster } from './tafel.ts'
import { lohnzeilen, type Ui } from './ui.ts'

const S = T.spiele
type Pinsel = CanvasRenderingContext2D
interface Punkt { x: number; y: number }

/** Was jedes Minispiel können muss. Koordinaten sind Bildpunkte der Zeichenfläche. */
interface Runde {
  readonly fertig: boolean
  readonly leistung: number
  laufe(dt: number): void
  male(x: Pinsel, t: number): void
  runter(p: Punkt): void
  ziehe?(von: Punkt, nach: Punkt): void
  stand(): string
  funde?: AlbumId[]
}
interface Flaeche { ui: Ui; w: number; h: number; ruf: (text: string) => void }

const punkt = (x: Pinsel, f: Farbe, a: number, b: number, w: number, h: number) => { x.fillStyle = FARBEN[f]; x.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)) }

function angeln({ ui, w, h, ruf }: Flaeche): Runde {
  const r = new Angelrunde(Math.random)
  const szene = seebild(w, h, ui.spiel.jahreszeit)
  const hinten = leinwand(szene.bild)
  const schwimmer = leinwand(schwimmerbild())
  const figuren = [0, 1, 2, 3].map((i) => leinwand(figurbild(ui.s.figur, 7, 'steht', i, true)))
  const [sx, sy] = szene.schwimmer
  const [bx, by] = szene.steg
  const funde: AlbumId[] = []
  let fang: HTMLCanvasElement | null = null
  const ringe: { t: number; r: number }[] = []
  return {
    funde,
    get fertig() { return r.fertig },
    get leistung() { return r.leistung },
    stand: () => S.wuerfe(5 - r.wurf),
    runter() {
      const e = r.tippe()
      if (e === 'zuFrueh') { ruf(S.zuFrueh); ui.klang('fehler') }
      if (e !== 'gefangen') return
      const id = losfund(ui.s, { ...ui.spiel.umgebung, ort: 'see' }, ['fisch'], 'see')
      zaehle(ui.s, 'geangelt')
      ui.klang('platsch')
      if (!id) return
      const { neu } = entdecke(ui.s, id)
      ui.spiel.geaendert()
      funde.push(id)
      fang = leinwand(fisch(id))
      ruf(neu ? `${T.album.neu}: ${ALBUM[id].name}` : S.gefangen(ALBUM[id].name))
      ui.klang(neu ? 'erfolg' : 'ernte')
    },
    laufe(dt) {
      const p = r.laufe(dt)
      if (p === 'biss') { ruf(S.bereit); ui.klang('platsch'); ringe.push({ t: 0, r: 26 }) }
      if (p === 'entwischt') ruf(S.weg)
      if (p === 'warten') { ruf(S.warte); ringe.push({ t: 0, r: 16 }) }
      if (p === 'auswerfen') fang = null
      if (r.zupft && Math.random() < dt * 8) ringe.push({ t: 0, r: 9 })
      for (const x of ringe) x.t += dt
      while (ringe[0] && ringe[0].t > 0.9) ringe.shift()
    },
    male(x, t) {
      x.drawImage(hinten, 0, 0)
      for (const q of ringe) { const a = q.t / 0.9; const [rx, ry] = [q.r * (0.3 + a), q.r * 0.4 * (0.3 + a)]; for (let i = 0; i < 40; i++) { const k = (i / 40) * Math.PI * 2; if ((i + Math.floor(a * 10)) % 4 < 3) punkt(x, 'wasserHell', sx + Math.cos(k) * rx, sy + Math.sin(k) * ry, 1, 1) } }
      const f = figuren[Math.floor(t * 3) % 4]!
      const [fx, fy] = [bx - f.width / 2, by - f.height + 8]
      // Angel: Rute von der Hand nach rechts oben, Schnur zum Schwimmer
      const wurf = r.phase === 'auswerfen' ? Math.min(1, r.t / 0.9) : 1
      const hand = { x: bx + 7, y: by - 22 }
      const spitze = { x: hand.x + 46 + (r.phase === 'biss' ? -4 : 0) - (1 - wurf) * 40, y: hand.y - 40 + (r.phase === 'biss' ? 7 : 0) }
      const tief = r.phase === 'biss' ? 9 : r.zupft ? 3 : Math.sin(t * 2.2) * 1
      const ziel = { x: spitze.x + (sx - spitze.x) * wurf, y: spitze.y + (sy - 8 + tief - spitze.y) * wurf - Math.sin(wurf * Math.PI) * 30 }
      const strich = (a: Punkt, b: Punkt, farbe: Farbe, dick: number, durchhang = 0) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)); for (let i = 0; i <= n; i++) { const k = i / n; punkt(x, farbe, a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * durchhang, dick, dick) } }
      const imWasser = r.phase === 'warten' || r.phase === 'biss' || r.phase === 'auswerfen'
      strich(hand, spitze, 'umriss', 3); strich(hand, spitze, 'holzHell', 2)
      if (imWasser) {
        strich(spitze, ziel, 'weiss', 1, r.phase === 'biss' ? 0 : 10)
        x.save()
        if (r.phase !== 'auswerfen') { x.beginPath(); x.rect(0, 0, w, sy + 2); x.clip() }
        x.drawImage(schwimmer, Math.round(ziel.x - 6), Math.round(ziel.y - 6))
        x.restore()
        if (r.phase === 'biss') { punkt(x, 'weiss', sx - 2, sy - 34 + Math.sin(t * 20) * 2, 4, 14); punkt(x, 'weiss', sx - 2, sy - 16 + Math.sin(t * 20) * 2, 4, 4) }
      } else if (r.phase === 'gefangen' && fang) {
        const hoch = Math.min(1, r.t / 0.35)
        const [zx, zy] = [sx + (w * 0.5 - sx) * hoch, sy + (h * 0.4 - sy) * hoch - Math.sin(hoch * Math.PI) * 20]
        strich(spitze, { x: zx, y: zy - fang.height / 2 }, 'weiss', 1)
        x.drawImage(fang, Math.round(zx - fang.width), Math.round(zy - fang.height), fang.width * 2, fang.height * 2)
      }
      x.drawImage(f, Math.round(fx), Math.round(fy))
    },
  }
}

function hacken({ ui, w, h, ruf }: Flaeche): Runde {
  const r = new Hackrunde(Math.random)
  const szene = lichtung(w, h, ui.spiel.jahreszeit)
  const hinten = leinwand(szene.bild)
  const [kx, ky] = szene.klotz
  const teile = { ganz: leinwand(scheit('ganz')), links: leinwand(scheit('links')), rechts: leinwand(scheit('rechts')) }
  const axte = [0, 0.35, 0.7, 1].map((a) => leinwand(axt(a)))
  const leiste = { x: Math.round(w * 0.1), y: Math.round(h * 0.74 + 12), w: Math.round(w * 0.8), h: 18 }
  const spaene: { x: number; y: number; vx: number; vy: number; f: Farbe }[] = []
  return {
    get fertig() { return r.fertig },
    get leistung() { return r.leistung },
    stand: () => S.schlag(r.schlag, HACKEN.schlaege),
    runter() {
      const e = r.tippe()
      if (!e) return
      ruf(`${e === 'voll' ? S.volltreffer : e === 'gut' ? S.getroffen : S.daneben}${r.serie > 1 ? ` ${S.serie(r.serie)}` : ''}`)
      ui.klang(e === 'daneben' ? 'fehler' : 'hacken')
      if (e !== 'daneben') for (let i = 0; i < 16; i++) spaene.push({ x: kx, y: ky - 30, vx: (Math.random() - 0.5) * 150, vy: -40 - Math.random() * 90, f: i % 2 ? 'holzHell' : 'strohHell' })
    },
    laufe(dt) { r.laufe(dt); for (const s of spaene) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 320 * dt } while (spaene[0] && spaene[0].y > h) spaene.shift() },
    male(x) {
      x.drawImage(hinten, 0, 0)
      const seit = HACKEN.pause - r.pause
      const nach = r.pause > 0
      const schwung = nach ? Math.min(3, Math.floor(seit / 0.05)) : 0
      const getroffen = nach && r.letzter !== 'daneben' && seit > 0.12
      const oben = ky - 50
      if (getroffen) {
        const a = Math.min(1, (seit - 0.12) / 0.45)
        const fall = Math.round(a * 26 + a * a * 8)
        x.drawImage(teile.links, kx - 22 - fall, oben + Math.round(a * a * 20)); x.drawImage(teile.rechts, kx - 22 + fall, oben + Math.round(a * a * 20))
      } else x.drawImage(teile.ganz, kx - 22, oben)
      const a = axte[seit > 0.55 ? 0 : schwung]!
      const daneben = nach && r.letzter === 'daneben' ? 24 : 0
      x.drawImage(a, kx - 58 + daneben + (schwung === 0 || seit > 0.55 ? 20 : 0), oben - 62 + (schwung === 0 || seit > 0.55 ? 0 : 0))
      for (const s of spaene) punkt(x, s.f, s.x, s.y, 3, 2)
      // Leiste mit grünem Bereich. Ein Haken und helle Striche zeigen ihn auch ohne Farbe.
      const l = leiste
      punkt(x, 'umriss', l.x - 3, l.y - 3, l.w + 6, l.h + 6)
      punkt(x, 'ziegelHell', l.x, l.y, l.w, l.h); punkt(x, 'ziegel', l.x, l.y + l.h - 5, l.w, 5)
      const [gx, gw] = [l.x + r.gruen.von * l.w, r.gruen.breite * l.w]
      punkt(x, 'laub', gx, l.y, gw, l.h); punkt(x, 'laubDunkel', gx, l.y + l.h - 5, gw, 5)
      const mitte = gw * HACKEN.mitte
      punkt(x, 'laubHell', gx + gw / 2 - mitte / 2, l.y, mitte, l.h)
      punkt(x, 'umriss', gx - 1, l.y, 2, l.h); punkt(x, 'umriss', gx + gw - 1, l.y, 2, l.h)
      for (const [dx, dy] of [[-4, 0], [-3, 1], [-2, 2], [-1, 1], [0, 0], [1, -1], [2, -2], [3, -3]] as const) punkt(x, 'weiss', gx + gw / 2 + dx, l.y + l.h / 2 + dy, 2, 2)
      const zx = l.x + r.zeiger * l.w
      punkt(x, 'umriss', zx - 4, l.y - 9, 8, l.h + 18); punkt(x, 'weiss', zx - 2, l.y - 7, 4, l.h + 14); punkt(x, 'akzent', zx - 2, l.y - 7, 4, 6)
    },
  }
}

function waschen({ ui, w, h, ruf }: Flaeche): Runde {
  const r = new Waschrunde(Math.random)
  const szene = bachbild(w, h)
  const hinten = leinwand(szene.bild)
  const [mx, my] = szene.mitte
  const R = szene.radius
  const bilder = { gold: [0, 1, 2].map((t) => leinwand(fundbild('gold', t))), edelstein: [0, 1, 2].map((t) => leinwand(fundbild('edelstein', t))), stein: [0, 1, 2].map((t) => leinwand(fundbild('stein', t))) }
  const sand = document.createElement('canvas')
  sand.width = sand.height = R * 2
  const sx = sand.getContext('2d')!
  const feld = Waschrunde.raster
  let neu = true
  const toene: Farbe[] = ['stroh', 'strohHell', 'putzDunkel', 'strohDunkel']
  const maleSand = () => {
    sx.clearRect(0, 0, R * 2, R * 2)
    const bild = sx.createImageData(R * 2, R * 2)
    for (let y = 0; y < R * 2; y++) for (let x = 0; x < R * 2; x++) {
      if (Math.hypot(x - R, y - R) > R) continue
      const hoehe = r.sand[Math.floor((y / (R * 2)) * feld) * feld + Math.floor((x / (R * 2)) * feld)]!
      const k = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1
      if (k > hoehe * 1.15) continue
      const f = FARBEN[toene[k < 0.1 ? 3 : k < 0.24 ? 2 : k < 0.4 ? 1 : 0]!]
      const i = (y * R * 2 + x) * 4
      bild.data[i] = Number.parseInt(f.slice(1, 3), 16); bild.data[i + 1] = Number.parseInt(f.slice(3, 5), 16); bild.data[i + 2] = Number.parseInt(f.slice(5, 7), 16); bild.data[i + 3] = 255
    }
    sx.putImageData(bild, 0, 0)
  }
  const ins = (p: Punkt) => [(p.x - mx) / R, (p.y - my) / R] as const
  const fliegend: { bild: HTMLCanvasElement; x: number; y: number; t: number }[] = []
  return {
    get fertig() { return r.fertig },
    get leistung() { return r.leistung },
    stand: () => `${S.funde(r.geholt)} · ${Math.ceil(r.rest)} s`,
    runter(p) {
      const [x, y] = ins(p)
      const f = r.tippe(x, y)
      if (!f) { r.wische(x, y, x, y); neu = true; return }
      ui.klang('funkeln')
      ruf(`${r.geholt}/${r.funde.length}`)
      fliegend.push({ bild: bilder[f.art][f.ton]!, x: mx + f.x * R, y: my + f.y * R, t: 0 })
    },
    ziehe(a, b) { const [x0, y0] = ins(a); const [x1, y1] = ins(b); r.wische(x0, y0, x1, y1); neu = true },
    laufe(dt) { r.laufe(dt); for (const f of fliegend) f.t += dt; while (fliegend[0] && fliegend[0].t > 0.7) fliegend.shift() },
    male(x, t) {
      x.drawImage(hinten, 0, 0)
      for (const s of r.steine) { const b = bilder.stein[s.ton]!; x.drawImage(b, Math.round(mx + s.x * R - 11), Math.round(my + s.y * R - 11)) }
      for (const f of r.funde) if (!f.geholt) { const b = bilder[f.art][f.ton]!; x.drawImage(b, Math.round(mx + f.x * R - 11), Math.round(my + f.y * R - 11)) }
      if (neu) { maleSand(); neu = false }
      x.drawImage(sand, mx - R, my - R)
      // Funkeln auf allem, was frei liegt
      r.funde.forEach((f, i) => { if (f.geholt || r.frei(f) < WASCHEN.frei) return; const a = (t * 1.6 + i * 0.37) % 1; const n = a < 0.5 ? 2 + Math.round(a * 8) : 0; if (n) { const [gx, gy] = [mx + f.x * R + 6, my + f.y * R - 7]; punkt(x, 'weiss', gx - n, gy, n * 2 + 1, 1); punkt(x, 'weiss', gx, gy - n, 1, n * 2 + 1) } })
      for (const f of fliegend) x.drawImage(f.bild, Math.round(f.x - 11), Math.round(f.y - 11 - f.t * 70))
    },
  }
}

const SPIELE: Record<MinispielId, (f: Flaeche) => Runde> = { angeln, holz: hacken, gold: waschen }

/** Zeigt ein Minispiel im Vollbild. Lässt sich jederzeit beenden, Erspieltes bleibt. */
export function spieleMinispiel(ui: Ui, art: MinispielId) {
  const flaeche = el('canvas', { klasse: 'pixel spielfeld', merkmale: { role: 'img', 'aria-label': `${S.namen[art]}. ${S.regeln[art]}`, tabindex: 0 } })
  const stand = el('p', { klasse: 'spielstand' })
  const ruftext = el('p', { klasse: 'spielruf', merkmale: { role: 'status' } })
  const unten = el('div', { klasse: 'uebersicht-unten' })
  let runde: Runde | null = null
  let laeuft = false
  let raf = 0
  let alt = 0
  let zeit = 0
  let n = 1
  const maler = flaeche.getContext('2d')!
  const ruf = (text: string) => { ruftext.textContent = text; ruftext.classList.remove('da'); void ruftext.offsetWidth; ruftext.classList.add('da') }
  const zu = () => { cancelAnimationFrame(raf); beob.disconnect(); zahleAus(); f.zu() }
  const f = fenster('vollbild minispiel', S.namen[art], [flaeche, el('header', { klasse: 'uebersicht-kopf' }, el('div', {}, el('h2', {}, S.namen[art]), stand), knopf(symbol('kreuz'), () => zu(), { klasse: 'rund zu', name: S.beenden })), ruftext, unten], () => zu())

  const neueRunde = () => {
    const { clientWidth: w, clientHeight: h } = f.element
    n = Math.max(1, Math.round(Math.min(w, h) / 200))
    // Beide Seiten gerade, damit Bildmitten auf ganzen Punkten liegen
    flaeche.width = Math.ceil(w / n / 2) * 2
    flaeche.height = Math.ceil(h / n / 2) * 2
    flaeche.style.width = `${flaeche.width * n}px`
    flaeche.style.height = `${flaeche.height * n}px`
    maler.imageSmoothingEnabled = false
    runde = SPIELE[art]({ ui, w: flaeche.width, h: flaeche.height, ruf })
    runde.male(maler, 0)
  }
  /** Bezahlt, was bis hierher erreicht ist. Wer nichts getroffen hat, verliert auch keine Belohnung für den nächsten Versuch. */
  const zahleAus = (): Lohn | null => {
    if (!laeuft || !runde) return null
    laeuft = false
    if (runde.leistung <= 0) return null
    const l = minispielLohn(ui.s, art, runde.leistung)
    ui.spiel.geaendert()
    return l
  }
  const zeigeStart = (oben: Kind, knopftext: string) => {
    const anteil = minispielAnteil(ui.s, art)
    unten.replaceChildren(el('div', { klasse: 'dialog-tafel stapel' }, oben,
      el('p', { klasse: 'leise' }, S.lohn(prozent(anteil)), anteil < 1 ? `. ${S.erholt}` : ''),
      el('div', { klasse: 'dialog-knoepfe' }, knopf(S.aufhoeren, () => zu()), knopf(knopftext, los, { klasse: 'haupt' }))))
    unten.querySelector<HTMLElement>('.haupt')!.focus({ preventScroll: true })
  }
  const los = () => { if (runde!.leistung > 0 || runde!.fertig) neueRunde(); unten.replaceChildren(); ruftext.textContent = ''; laeuft = true; alt = performance.now(); flaeche.focus({ preventScroll: true }); raf = requestAnimationFrame(bild) }
  const bild = (t: number) => {
    // Die Zeit des ersten Bildes kann knapp vor dem Tippen auf „Los!“ liegen
    const dt = Math.max(0, Math.min(0.05, (t - alt) / 1000))
    alt = t
    zeit += dt
    runde!.laufe(dt)
    runde!.male(maler, zeit)
    const s = runde!.stand()
    if (stand.textContent !== s) stand.textContent = s
    if (!runde!.fertig) { raf = requestAnimationFrame(bild); return }
    const l = zahleAus()
    ui.klang(runde!.leistung > 0 ? 'erfolg' : 'knopf')
    zeigeStart([el('h3', {}, runde!.leistung >= 0.5 ? S.ergebnis : S.knapp), l ? lohnzeilen(l) : null,
      runde!.funde?.length ? el('div', { klasse: 'zeile um fang' }, runde!.funde.map((id) => el('span', { klasse: 'zeile' }, albumbild(id, false), ALBUM[id].name))) : null], S.nochmal)
  }
  const ort = (e: PointerEvent): Punkt => { const r = flaeche.getBoundingClientRect(); return { x: (e.clientX - r.left) / n, y: (e.clientY - r.top) / n } }
  let finger: { id: number; p: Punkt } | null = null
  flaeche.addEventListener('pointerdown', (e) => { if (!laeuft || finger) return; e.preventDefault(); flaeche.setPointerCapture(e.pointerId); finger = { id: e.pointerId, p: ort(e) }; runde!.runter(finger.p) })
  flaeche.addEventListener('pointermove', (e) => { if (!laeuft || finger?.id !== e.pointerId) return; const p = ort(e); runde!.ziehe?.(finger.p, p); finger.p = p })
  for (const ende of ['pointerup', 'pointercancel'] as const) flaeche.addEventListener(ende, (e) => { if (finger?.id === e.pointerId) finger = null })
  flaeche.addEventListener('keydown', (e) => { if (laeuft && !e.repeat && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); runde!.runter({ x: flaeche.width / 2, y: flaeche.height / 2 }) } })

  neueRunde()
  let masse = `${f.element.clientWidth}:${f.element.clientHeight}`
  // Beim Drehen des Geräts wird ausgezahlt und neu begonnen
  const beob = new ResizeObserver(() => {
    const neu = `${f.element.clientWidth}:${f.element.clientHeight}`
    if (neu === masse) return
    masse = neu
    cancelAnimationFrame(raf)
    const lief = laeuft
    zahleAus()
    neueRunde()
    if (lief) zeigeStart(el('p', {}, S.regeln[art]), S.los)
  })
  beob.observe(f.element)
  zeigeStart(el('p', {}, S.regeln[art]), S.los)
}
