import { starte } from './start.ts'
import { TEXTE } from './data/texte.ts'
import './ui/stil.css'
import { beobachteVersion } from './version.ts'
import { zeigeHinweis } from './ui/hinweis.ts'

const buehne = document.getElementById('spiel')!
const ui = document.getElementById('ui')!

starte(buehne, ui).catch((fehler: unknown) => {
  console.error(fehler)
  buehne.textContent = TEXTE.startFehler
  buehne.classList.add('fehler')
})

void beobachteVersion((wechseln) => zeigeHinweis(ui, wechseln))
