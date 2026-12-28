import Phaser from 'phaser'
import { FARBEN } from './data/farben.ts'
import { GEBIETE } from './data/gebiete.ts'
import { TEXTE } from './data/texte.ts'
import { Karte, type Kartendaten } from './scenes/karte.ts'
import { zeigeHinweis } from './ui/hinweis.ts'
import './ui/stil.css'
import { zoomknoepfe } from './ui/zoom.ts'
import { beobachteVersion } from './version.ts'

const buehne = document.getElementById('spiel')!
const ui = document.getElementById('ui')!

/** Die Leinwand hat genau so viele Bildpunkte wie der Bildschirm. Nur so bleibt Pixelgrafik auf jedem Gerät scharf. */
const masse = () => {
  const aufloesung = window.devicePixelRatio || 1
  return { aufloesung, breite: Math.max(1, Math.round(buehne.clientWidth * aufloesung)), hoehe: Math.max(1, Math.round(buehne.clientHeight * aufloesung)) }
}

function starte() {
  let jetzt = masse()
  const karte = new Karte()
  const spiel = new Phaser.Game({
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
  const daten: Kartendaten = { gebiet: GEBIETE.farm, felder: GEBIETE.farm.rasterStart, startwert: 2024, aufloesung: jetzt.aufloesung }
  spiel.scene.add('karte', karte, true, daten)

  const anpassen = () => {
    const neu = masse()
    if (neu.breite === jetzt.breite && neu.hoehe === jetzt.hoehe && neu.aufloesung === jetzt.aufloesung) return
    const andereAufloesung = neu.aufloesung !== jetzt.aufloesung
    jetzt = neu
    // Diese Reihenfolge ist nötig: Nur setZoom setzt die sichtbare Größe auch auf einfachen Bildschirmen neu
    spiel.scale.resize(neu.breite, neu.hoehe)
    spiel.scale.setZoom(1 / neu.aufloesung)
    if (andereAufloesung) karte.neueAufloesung(neu.aufloesung)
  }
  new ResizeObserver(anpassen).observe(buehne)
  window.addEventListener('resize', anpassen)

  spiel.canvas.setAttribute('role', 'img')
  spiel.canvas.setAttribute('aria-label', TEXTE.karteLabel)
  zoomknoepfe(ui, spiel, (richtung) => karte.zoomeUm(richtung))

  // Nur zum Ablesen, für die automatischen Tests
  Object.assign(window, { pixelacker: { ansicht: () => karte.ansicht } })
}

try {
  starte()
} catch (fehler) {
  console.error(fehler)
  buehne.textContent = TEXTE.startFehler
  buehne.classList.add('fehler')
}

void beobachteVersion((wechseln) => zeigeHinweis(ui, wechseln))
