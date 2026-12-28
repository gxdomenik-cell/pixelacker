/** Zahlen für Kamera und Bedienung der Karte. */
export const ANSICHT = {
  /** Zoomstufen in CSS-Pixeln je Bildpunkt der Grafik */
  zoomstufen: [0.5, 1, 2, 3],
  startzoom: 1,
  /** So weit darf man beim Aufziehen mit zwei Fingern über die Endstufen hinaus, danach federt es zurück */
  zoomSpiel: 1.2,
  zoomDauerMs: 180,
  flugDauerMs: 420,
  /** Ab so vielen CSS-Pixeln gilt eine Berührung als Ziehen */
  ziehSchwelle: 6,
  /** Nach dem Loslassen gleitet die Karte aus: Anteil des Schwungs, der nach einer Sekunde noch übrig ist */
  schwungRest: 0.01,
  schwungMinimum: 40,
  schwungHoechst: 3000,
  /** Pfeiltasten: CSS-Pixel je Sekunde */
  tastenTempo: 700,
  /** Drehung am Mausrad, die eine Zoomstufe ausmacht */
  radSchritt: 80,
} as const
