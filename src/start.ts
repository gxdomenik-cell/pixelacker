import Phaser from 'phaser'
import { FARBEN } from './data/farben.ts'
import { TEXTE } from './data/texte.ts'
import { ERSTELLT, Karte } from './scenes/karte.ts'
import { dauerhaft } from './save/speicher.ts'
import { Spiel } from './spiel.ts'
import { Oberflaeche } from './ui/oberflaeche.ts'

/** Läuft das Spiel schon in einem anderen Fenster, sichert jenes zuerst und ruht dann. */
async function uebernimmVonAnderen() {
  if (typeof BroadcastChannel !== 'function') return
  const funk = new BroadcastChannel('pixelacker')
  await new Promise<void>((weiter) => {
    const ohneAntwort = setTimeout(weiter, 250)
    funk.onmessage = (e: MessageEvent<string>) => { if (e.data === 'frei') { clearTimeout(ohneAntwort); weiter() } }
    funk.postMessage('neu')
  })
  funk.close()
}

/** Baut das Spiel zusammen: Spielstand laden, Leinwand anlegen, Menüs anschließen. */
export async function starte(buehne: HTMLElement, ui: HTMLElement) {
  const spiel = new Spiel()
  await uebernimmVonAnderen()
  await spiel.lade()
  const karte = new Karte()

  /** Die Leinwand hat genau so viele Bildpunkte wie der Bildschirm. Nur so bleibt Pixelgrafik auf jedem Gerät scharf. */
  const masse = () => {
    const aufloesung = window.devicePixelRatio || 1
    return { aufloesung, breite: Math.max(1, Math.round(buehne.clientWidth * aufloesung)), hoehe: Math.max(1, Math.round(buehne.clientHeight * aufloesung)) }
  }
  let jetzt = masse()
  const phaser = new Phaser.Game({
    type: Phaser.AUTO,
    parent: buehne,
    width: jetzt.breite,
    height: jetzt.hoehe,
    pixelArt: true,
    backgroundColor: FARBEN.grasDunkel,
    banner: false,
    audio: { noAudio: true },
    // Echte Zeit statt Mittelwert, sonst laufen Bewegungen auf langsamen Geräten in Zeitlupe
    fps: { smoothStep: false },
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / jetzt.aufloesung },
  })
  const oben = new Oberflaeche(ui, spiel, karte)
  phaser.events.once(ERSTELLT, () => oben.beginne(phaser))
  phaser.scene.add('karte', karte, true, { spiel, aufloesung: jetzt.aufloesung, ruf: oben.ruf })

  const anpassen = () => {
    const neu = masse()
    if (neu.breite === jetzt.breite && neu.hoehe === jetzt.hoehe && neu.aufloesung === jetzt.aufloesung) return
    const andereAufloesung = neu.aufloesung !== jetzt.aufloesung
    jetzt = neu
    // Diese Reihenfolge ist nötig: Nur setZoom setzt die sichtbare Größe auch auf einfachen Bildschirmen neu
    phaser.scale.resize(neu.breite, neu.hoehe)
    phaser.scale.setZoom(1 / neu.aufloesung)
    if (andereAufloesung) karte.neueAufloesung(neu.aufloesung)
  }
  new ResizeObserver(anpassen).observe(buehne)
  window.addEventListener('resize', anpassen)
  phaser.canvas.setAttribute('role', 'img')
  phaser.canvas.setAttribute('aria-label', TEXTE.karteLabel)

  dauerhaft()
  // Für Tests und zum Nachsehen in der Konsole
  Object.assign(window, { pixelacker: { spiel, karte, oben, ansicht: () => karte.ansicht } })
}
