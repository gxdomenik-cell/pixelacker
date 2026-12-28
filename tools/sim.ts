/** Balancing-Simulation: `npm run sim`. Prüft die fünf Bedingungen aus Abschnitt 13 des Bauplans. */
import { gesamtproduktion } from '../src/core/produktion.ts'
import { spiele, SPIELWEISEN } from './spieler.ts'

const nur = process.argv[2]
for (const [i, w] of SPIELWEISEN.entries()) {
  if (nur && String(i) !== nur) continue
  const t = Date.now()
  const e = spiele(w)
  const h = (n: number) => (e.farmhaus[n] === undefined ? '–' : `${e.farmhaus[n]!.toFixed(n < 6 ? 2 : 0)} h`)
  console.log(`\n${w.name}  (${((Date.now() - t) / 1000).toFixed(1)} s gerechnet)`)
  console.log(`  Farmhaus 2: ${h(2)}, 3: ${h(3)}, 5: ${h(5)}, 8: ${h(8)}, 10: ${h(10)}, 12: ${h(12)}, 15: ${h(15)}, 18: ${h(18)}, 20: ${h(20)}`)
  console.log(`  ${e.fertig ? 'Vollausbau' : 'NICHT FERTIG'} nach ${e.offeneStunden.toFixed(0)} offenen Stunden, ${e.tage} Tagen`)
  console.log(`  Längste Pause am Anfang: ${e.laengstePause} s, längster Stillstand beim Bauen: ${e.stillstand.toFixed(0)} min (${e.woran}), Lager zu klein: ${e.lagerZuKlein.join(', ') || 'nie'}`)
  console.log(`  Am Ende: ${e.s.bewohner} Bewohner, ${Math.round(gesamtproduktion(e.s)).toLocaleString('de')} Münzwert je Minute, ${Math.round(e.s.muenzen).toLocaleString('de')} Münzen, Holz ${Math.round(e.s.waren.holz ?? 0).toLocaleString('de')}`)
}
