type Wechseln = () => void

/**
 * Hält das Spiel offline bereit und meldet neue Versionen, sobald sie vollständig geladen sind.
 * Gewechselt wird erst, wenn die übergebene Funktion aufgerufen wird.
 */
export async function beobachteVersion(melde: (wechseln: Wechseln) => void) {
  try {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    const dienst = navigator.serviceWorker
    // Erst das Spiel, dann der Vorrat für unterwegs
    if (document.readyState !== 'complete') await new Promise((fertig) => window.addEventListener('load', fertig, { once: true }))
    const lief = dienst.controller !== null
    const anmeldung = await dienst.register(`${import.meta.env.BASE_URL}sw.js`)

    let wechselt = false
    const neuLaden = () => window.location.reload()
    const biete = (neu: ServiceWorker) => melde(() => {
      wechselt = true
      // Beim ersten Besuch ist die neue Version oft schon aktiv, dann kommt keine Meldung mehr
      const bereit = () => { if (neu.state === 'activated' || neu.state === 'redundant') neuLaden() }
      neu.addEventListener('statechange', bereit)
      neu.postMessage({ type: 'SKIP_WAITING' })
      bereit()
      // Falls der Browser den Wechsel nicht meldet, darf der Knopf trotzdem nicht ins Leere führen
      setTimeout(neuLaden, 5000)
    })
    const verfolge = () => {
      const neu = anmeldung.installing
      // Beim allerersten Besuch gibt es nichts Altes, das zu ersetzen wäre
      neu?.addEventListener('statechange', () => { if (neu.state === 'installed' && anmeldung.active) biete(neu) })
    }
    if (anmeldung.waiting) biete(anmeldung.waiting)
    verfolge()
    anmeldung.addEventListener('updatefound', verfolge)
    // Ein anderes Fenster hat schon gewechselt
    if (lief) dienst.addEventListener('controllerchange', () => { if (!wechselt) melde(neuLaden) })

    // Browser sehen von sich aus nur manchmal nach, und installiert bleibt das Spiel oft tagelang offen
    const nachsehen = () => { if (document.visibilityState === 'visible' && navigator.onLine) anmeldung.update().catch(() => {}) }
    if (lief) nachsehen()
    document.addEventListener('visibilitychange', nachsehen)
    setInterval(nachsehen, 60 * 60 * 1000)
  } catch { /* Ohne den Dienst läuft das Spiel weiter, nur nicht offline */ }
}
