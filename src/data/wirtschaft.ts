/** Alle Stellschrauben der Wirtschaft. Mit `npm run sim` prüfen, ob die Bedingungen aus Abschnitt 13 noch gelten. */
export const WIRTSCHAFT = {
  hoechststufe: 20,
  /** Anteil der möglichen Gebäudestufen, den das nächste Farmhaus verlangt */
  farmhausAnteil: 0.8,

  // Kosten und Zeiten
  kostenWachstum: 1.7,
  /** Ab dieser Stufe wachsen die Kosten langsamer, sonst dauert der Schluss zu lange */
  spaetAb: 12,
  spaetWachstum: 1.7,
  anfangsrabatt: [0.3, 0.45, 0.65, 0.85],
  /** Für Holz gilt der Rabatt länger. Bis Farmhaus 5 gibt es nur Holzplatz und Gestrüpp, danach die Holzfäller im Wald. */
  anfangsrabattHolz: [0.25, 0.3, 0.35, 0.4, 0.5, 0.7],
  farmhausFaktor: 3,
  /** Beim Holz etwas milder, sonst steht der Bau um Stufe 4 lange still */
  farmhausHolzFaktor: 2,
  holzWachstum: 1.45,
  holzSpaetWachstum: 1.52,
  steinAb: 11,
  steinAnteil: 0.25,
  barrenAb: 16,
  barrenAnteil: 0.05,
  bauzeitWachstum: 1.6,
  bauzeitHoechst: 1.5 * 3600,
  ertragWachstum: 1.35,

  // Betrieb
  tempoImAusbau: 0.5,
  tempoGeschlossen: 0.25,
  tempoOhneFutterGeschlossen: 0.5,
  giessBonus: 0.25,
  giessDauer: 600,
  /** So viele Sekunden eigener Produktion passen in ein Gebäude */
  gebaeudeSpeicher: 2 * 3600,
  futterAnteil: 0.2,
  futterVorrat: 2 * 3600,
  /** Futterbedarf der Pferde in Münzwert je Minute auf Stufe 1 */
  pferdeFutter: 4,
  /** Münzwert, den ein Pferdestall je Minute auf Stufe 1 holt */
  traglast: 620,
  arbeiterBonus: 0.5,
  arbeitsplaetzeJeStufe: 0.7,

  // Lager
  /** Grundplatz ohne eigenes Lagergebäude */
  lagerBasis: { scheune: 300, keller: 200, holzlager: 300 },
  /** Platz je Lagergebäude auf Stufe 1 */
  lagerGrund: { scheune: 900, keller: 500, holzlager: 700 },
  /** So viele Stunden Vollproduktion passen immer hinein, egal wie weit die Lager ausgebaut sind */
  lagerStunden: 4,
  /** Der teuerste nächste Ausbau passt immer hinein, mit etwas Luft */
  lagerPuffer: 1.25,
  /** Dieser Anteil bleibt für jede Ware frei, die gerade entsteht. So verstopft keine Ware das ganze Lager. */
  lagerFrei: { stein: 0.2, barren: 0.12, eisenerz: 0.08, edelstein: 0.04, werkzeug: 0.04, sonst: 0.03 },
  /** Eigenbedarf für Futter und Herstellung, der nicht von allein verkauft wird, in Sekunden */
  eigenbedarf: 1800,

  // Verkauf
  grosshandel: 0.5,
  preisMin: 0.5,
  preisMax: 2,
  /** Kaufkraft der Laufkundschaft in Münzen je Minute auf Farmhaus-Stufe 1 */
  laufkundschaft: 45,
  marktBonus: 0.06,
  /** Angesparte Kaufkraft in Sekunden */
  kaufkraftSpeicher: 1800,
  /** Freigegebene Waren gehen nach und nach weg: Sekunden, bis etwa zwei Drittel verkauft sind */
  verkaufsdauer: 40,
  /** Lohn je Minute und Wohnhaus als Vielfaches seines Wertes, bei voller Beschäftigung */
  lohnFaktor: 9,
  rathausLohn: 0.01,

  // Bewohner
  wohnplaetzeJeStufe: 2.5,
  einzugSekunden: 20,
  /** Gestrüpp, das gleichzeitig weggeräumt wird */
  raeumenZugleich: 3,
  helferAb: 20,
  steuerHoechst: 0.3,
  steuerFrei: 0.1,

  // Bauhelfer
  bauhelferStart: 2,
  bauhelferBei: [5, 10, 15],

  friseurPreis: 500,

  startMuenzen: 120,
  startWaren: { holz: 40, weizen: 10 },
} as const

/** Erntehelfer und Tierpfleger: Abstand zwischen zwei Runden in Sekunden und Preis für die jeweilige Stufe */
export const HELFER_STUFEN = [
  { abstand: 300, muenzen: 2000 }, { abstand: 240, muenzen: 6000 }, { abstand: 180, muenzen: 18000 }, { abstand: 130, muenzen: 60000 },
  { abstand: 95, muenzen: 200000 }, { abstand: 70, muenzen: 700000 }, { abstand: 50, muenzen: 2200000 }, { abstand: 35, muenzen: 7000000 },
  { abstand: 26, muenzen: 20000000 }, { abstand: 20, muenzen: 50000000 },
] as const

/** Wachstums- oder Arbeitszeit in Sekunden, bis etwas Einsammelbares da ist: Grundwert je Münze Warenpreis */
export const REIFE = { grund: 14, jeMuenze: 3, hoechst: 75 } as const

export const ZUFRIEDENHEIT = {
  grund: 42,
  vielfaltJeWare: 1.4,
  vielfaltHoechst: 28,
  vielfaltDauer: 1200,
  dekoHoechst: 14,
  gasthausJeStufe: 0.5,
  friseurJeStufe: 0.25,
  steuerJeProzent: 1.6,
  preisWirkung: 24,
} as const

/** Alles, was nur bei offenem Spiel vorbeikommt. Zeiten in Sekunden. */
export const EREIGNISSE = {
  stoerungAlle: [300, 600],
  stoerungDauer: 90,
  stoerungMinuten: 2,
  ernteBonusDauer: 300,
  fundAlle: [110, 220],
  fundDauer: 75,
  /** Jede Stufe der Wildbeobachtung verkürzt die Wartezeit um so viel */
  hochsitzWirkung: 0.02,
  haendlerAlle: 3600,
  haendlerDauer: 600,
  nachwuchsAlle: [700, 1500],
  nachwuchsDauer: 86400,
  /** Unentdecktes kommt so viel häufiger */
  neuesBevorzugt: 3,
  jahreszeitBevorzugt: 2,
} as const

export const MINISPIELE = {
  belohnung: [1, 0.75, 0.5, 0.3, 0.15],
  erholung: 600,
  /** Volle Belohnung in Minuten Gesamtproduktion */
  minuten: 3,
} as const

export const GESCHENK = { minuten: 12, ziele: 3, zielMinuten: 5, albumMinuten: [3, 5, 9, 16] } as const

/** Längere Abwesenheit wird in größeren Schritten gerechnet, nie in mehr als so vielen. */
export const ZEITSCHRITTE = { offen: 30, geschlossen: 300, hoechstens: 1200 } as const

/** Tagesziele: Messwert, Grundmenge und Wachstum je Farmhaus-Stufe */
export const TAGESZIELE = {
  geerntet: { menge: 40, wachstum: 1.33, ab: 1 },
  verkauft: { menge: 30, wachstum: 1.33, ab: 1 },
  gebaut: { menge: 3, wachstum: 1, ab: 1 },
  geraeumt: { menge: 6, wachstum: 1, ab: 1 },
  gegossen: { menge: 4, wachstum: 1.03, ab: 1 },
  gefuettert: { menge: 3, wachstum: 1.03, ab: 3 },
  gestreichelt: { menge: 3, wachstum: 1, ab: 1 },
  hergestellt: { menge: 15, wachstum: 1.3, ab: 4 },
  minispiel: { menge: 2, wachstum: 1, ab: 6 },
} as const
