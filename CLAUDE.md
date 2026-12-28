# Pixelacker – Bauplan für Claude Code

Du baust dieses Spiel vollständig. Alles hier ist mit der Auftraggeberin abgestimmt oder als **[Vorschlag]** markiert. Vorschläge darfst du begründet anpassen, alles andere nur nach Rückfrage. Antworte ihr auf Deutsch, kurz und ohne Fachjargon.

## 1. Das Spiel in Kürze

Pixelacker ist ein gemütliches Idle-Aufbauspiel in 2D-Pixel-Art, das man nebenbei beim Anime-Schauen spielt. Man räumt verwildertes Land auf, baut eine Farm und wird Bürgermeister eines wachsenden Dorfes. Das Bauprinzip ähnelt Clash of Clans (freies Raster, Bauhelfer, Bauzeiten, zentrales Gebäude), der Wechsel zwischen Gebieten ähnelt Idle Miner Tycoon.

**Unverrückbar**

- Name: **Pixelacker**. Sprache: nur Deutsch. Klassisches Landleben, keine Handlung.
- Nur eine Währung: **Münzen**. Keine Premiumwährung, kein Echtgeld, keine Werbung, kein Beschleunigen von Bauzeiten.
- Nichts geht verloren: keine verdorbene Ernte, keine sterbenden Tiere, niemand zieht weg.
- Mindestens **100 Stunden offene Spielzeit** bis zum Vollausbau (Prüfung in Abschnitt 13).
- Läuft auf Handy (hoch und quer gleich gut), Tablet und PC.
- Öffentlich über GitHub Pages spielbar, installierbar und offline nutzbar.
- Eigene Grafiken, Namen und Texte. Nichts aus den genannten Vorbildern kopieren.

**Noch nicht bauen:** Kampfmodus mit Rittern gegen Freunde (Abschnitt 16) und Inhalte nach dem Vollausbau. Beides wird später entschieden.

## 2. Technik

- TypeScript (strict), Vite, **Phaser 4**: aktuelle stabile 4.x beim Start prüfen und exakt festschreiben.
- Achtung: Phasers GPU-Tilemap-Ebenen können nur gerade Raster, keine isometrischen. Boden daher als normale isometrische Ebene oder als vorgerenderte Textur zeichnen.
- Menüs als HTML/CSS über dem Canvas (gut lesbar, scrollbar, bedienbar mit Tastatur). Die Spielwelt läuft in Phaser.
- Tests: Vitest für Regeln, Playwright für Bedienung und Bildschirmfotos.
- PWA mit Manifest und Service Worker. Neue Version meldet sich mit „Neue Version verfügbar“ und lädt erst nach Tippen neu.
- GitHub Actions: Tests, Build, Veröffentlichung auf Pages. `base` in Vite auf den Repo-Namen setzen.

**Wichtigste Regel:** Spiellogik strikt von der Darstellung trennen. `src/core` kennt weder Phaser noch DOM und läuft in Node. Nur so ist das Balancing simulierbar.

```
src/core/     Regeln: Wirtschaft, Bau, Bewohner, Zeit, Zufall (mit Startwert)
src/data/     Alle Zahlen und Texte als typisierte Tabellen, nichts im Code verstreut
src/scenes/   Karte, Gebiete, Minispiele, Charaktererstellung
src/art/      Gezeichnete Pixelgrafik und Figurenbaukasten
src/ui/       Holztafel-Menüs
src/save/     Speichern, Umwandeln alter Stände, Sicherungscode
tools/sim.ts  Balancing-Simulation
assets/ + CREDITS.md
```

## 3. Aussehen

- Isometrisch, schräg von oben. Bodenkachel **96×48 px**, Feindetails entsprechend 48×48 pro Feldseite.
- Ganzzahlige Vergrößerung, `pixelArt: true`, Kamera auf ganze Pixel runden. Zoomstufen 0,5×, 1×, 2×, 3×.
- Lichtquelle immer oben links. Umrisse dunkelbraun (`#3E2723`), nie schwarz.
- Warme, erdige Palette mit höchstens 48 Farben. Kern: Gras `#8FA84A` `#6F8B3A`, Erde `#8A5A3A` `#6B4229`, Holz `#B07A45`, Stroh `#E0B24C`, Ziegel `#B8503A`, Putz `#F0DDB5`, Wasser `#5E9CA8`, Stein `#9A9088`, Akzent `#F2C14E`.
- Gebäude ändern sich sichtbar in vier Bauphasen: Stufe 1–5 schiefes Holz und Stroh, 6–10 stabile Bretter und Ziegel, 11–15 Stein, Blumenkästen und Laternen, 16–20 Prachtbau mit goldenen Details.
- Baustellen zeigen Gerüst, hämmernde Helfer, Balken und Restzeit.
- Animationen mit 4–8 Bildern: pickende Hühner, wiegendes Getreide, Mühlenflügel, Rauch, Wasser.

**Tag und Nacht:** folgt der Uhrzeit des Geräts mit weichen Übergängen. Morgen 6–9, Tag 9–18, Abend 18–21, Nacht 21–6 Uhr. Abends leuchten Fenster und Laternen, nachts gibt es Glühwürmchen. Nachts muss alles gut erkennbar bleiben.

**Jahreszeiten:** nach echtem Kalender (Nordhalbkugel), nur Aussehen. **Wetter:** Regen und Schnee, nur Aussehen, Schnee nur im Winter. [Vorschlag] alle 20–40 Minuten für 3–6 Minuten.

**Menüs:** Holztafeln mit Pixelrahmen. Pixelschrift nur für Überschriften, alles andere in gut lesbarer Schrift (mindestens 15 px, Schalter „Größere Schrift“ auf 19 px). Tippflächen mindestens 44×44 px. Schriften lokal einbinden, Umlaute und ß prüfen.

**Grafikquellen:** Mischung aus selbst gezeichnet und kostenlos fertig. Gebäude, Tiere, Pflanzen und Figuren selbst zeichnen, damit alles zusammenpasst. Fertiges nur für Symbole, Klänge oder Kleinteile, die exakt zum Stil passen. Vor jeder Übernahme die Lizenz auf der Originalseite prüfen: Sie muss die **Weitergabe der Dateien in einem öffentlichen Repo** erlauben. Am liebsten CC0. Alles in `CREDITS.md` mit Link, Urheber und Lizenz.

## 4. Gebiete und Karte

Jedes Gebiet ist eine eigene Karte mit freiem Bauraster. Man wechselt über den Knopf „Karte“ zu einer großen gemalten Übersicht und tippt dort das Ziel an. Kein direkter Wechsel. Auf der Übersicht zeigen kleine Symbole: volle Lager, fertige Bauten, Störungen.

Freigeschaltet wird durch eine **Reparatur** (belegt einen Bauhelfer):

| Gebiet | Ab Farmhaus | Reparatur | Kosten | Dauer | Raster |
|---|---|---|---|---|---|
| Farm | 1 | – | – | – | 24×24, wächst bis 48×48 |
| Dorf | 3 | Alte Brücke | 600 Münzen, 200 Holz | 3 min | 28×28 bis 56×56 |
| Wald | 5 | Zugewachsener Weg | 2.500 Münzen, 700 Holz | 10 min | 32×32 |
| See | 8 | Morscher Steg | 15.000 Münzen, 4.000 Holz | 45 min | 32×32 |
| Berge | 11 | Minentor | 80.000 Münzen, 20.000 Holz | 2 h | 32×32 |

Die Farm startet zugewuchert mit Büschen, Bäumen, Steinen und altem Gerümpel. Wegräumen kostet wenig Münzen und 3–20 Sekunden, bringt Holz oder Stein. Das Raster wächst alle zwei Farmhaus-Stufen, neues Land ist wieder zugewuchert.

## 5. Bauen und Ausbauen

- Baumenü öffnen, Gebäude wählen, Vorschau auf den Platz ziehen, bestätigen. Grün passt, rot nicht.
- Verschieben jederzeit kostenlos. **Abreißen gibt alle bezahlten Kosten zurück**, das Farmhaus und das Rathaus ausgenommen. Rückgabe darf das Lager überschreiten.
- Farmhaus: 20 Stufen. Kein Gebäude darf höher sein als das Farmhaus.
- Nächste Farmhaus-Stufe: die Summe aller Gebäudestufen erreicht **80 %** des derzeit Möglichen. Fortschritt immer anzeigen.
- Während eines Ausbaus arbeitet das Gebäude mit **50 % Tempo**.
- Bauhelfer: Start 2, weitere bei Farmhaus-Stufe 5, 10 und 15, zusammen **5**.
- Kein Ausbau dauert länger als **4 Stunden**.

**Formeln für Stufe n** (Startwerte aus den Tabellen unten)

```
Kosten(n)  = Basis × 1.70^(n-1) × Anfangsrabatt(n)
Anfangsrabatt: n=1 0.30, n=2 0.45, n=3 0.65, n=4 0.85, sonst 1
Farmhaus   = zusätzlich × 3
Bauzeit(n) = min(4 h, Basis × 1.70^(n-1))
Ertrag(n)  = Basis × 1.35^(n-1)
```

Ab Stufe 11 kosten Ausbauten zusätzlich Stein, ab Stufe 16 Eisenbarren. [Vorschlag] Dann ein Viertel der Holzmenge in Stein, ein Zwanzigstel in Barren. „Wert/min“ ist der Verkaufswert der Produktion je Minute auf Stufe 1, nach Abzug der Zutaten. Es gibt 95 Bauplätze insgesamt.

### Farm
| ID | Gebäude | Größe | Ab Farmhaus-Stufe (je Exemplar) | Münzen | Holz | Bauzeit | Wert/min |
|---|---|---|---|---|---|---|---|
| `farmhaus` | Farmhaus | 4×4 | 1 | 200 | 60 | 60 s | – |
| `getreide` | Getreidebeet | 2×2 | 1, 1, 3, 6, 10, 14 | 30 | 5 | 10 s | 10 |
| `gemuese` | Gemüsebeet | 2×2 | 2, 2, 4, 8, 12 | 60 | 10 | 15 s | 14 |
| `beeren` | Beerenbeet | 2×2 | 4, 5, 9, 13 | 140 | 25 | 30 s | 20 |
| `obst` | Obstgarten | 3×3 | 6, 8, 11 | 300 | 50 | 60 s | 30 |
| `gefluegel` | Geflügelhof (Hühner, Enten) | 3×3 | 2, 5, 11 | 90 | 30 | 20 s | 14 |
| `kuh` | Kuhstall | 3×3 | 4, 9 | 250 | 80 | 45 s | 24 |
| `schaf` | Schafweide | 3×3 | 5, 10 | 300 | 90 | 60 s | 26 |
| `ziege` | Ziegenstall | 3×3 | 7 | 420 | 110 | 75 s | 32 |
| `schwein` | Schweinestall | 3×3 | 8 | 520 | 130 | 90 s | 36 |
| `pferd` | Pferdestall (Pferde, Esel) | 3×3 | 6, 12 | 450 | 120 | 90 s | – |
| `holzplatz` | Holzplatz | 2×2 | 1 | 50 | 0 | 10 s | 8 |
| `scheune` | Scheune | 3×3 | 1, 4, 9, 14 | 80 | 40 | 25 s | – |
| `keller` | Keller | 2×2 | 3, 8, 13 | 120 | 50 | 30 s | – |
| `holzlager` | Holzlager | 2×2 | 1, 5, 10 | 60 | 20 | 25 s | – |
| `muehle` | Mühle | 2×2 | 3 | 200 | 70 | 45 s | 14 |
| `baeckerei` | Bäckerei | 3×3 | 4 | 350 | 110 | 60 s | 30 |
| `molkerei` | Molkerei | 3×3 | 6 | 500 | 150 | 90 s | 36 |
| `saft` | Saftküche | 3×3 | 7 | 600 | 160 | 100 s | 36 |
| `weberei` | Weberei | 3×3 | 9 | 800 | 220 | 120 s | 44 |

### Dorf
| ID | Gebäude | Größe | Ab Farmhaus-Stufe (je Exemplar) | Münzen | Holz | Bauzeit | Wert/min |
|---|---|---|---|---|---|---|---|
| `rathaus` | Rathaus | 4×4 | 3 | 400 | 150 | 90 s | – |
| `markt` | Marktstand | 2×2 | 3, 7, 12 | 150 | 60 | 30 s | – |
| `wohnhaus` | Wohnhaus | 2×2 | 3, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 16, 17, 17, 18, 18 | 180 | 70 | 40 s | 9 |
| `deko` | Dekoladen | 2×2 | 4 | 250 | 80 | 45 s | – |
| `friseur` | Friseur | 2×2 | 5 | 300 | 90 | 50 s | – |
| `schneider` | Schneiderei | 3×3 | 7 | 500 | 150 | 90 s | 24 |
| `gasthaus` | Gasthaus | 3×3 | 8 | 700 | 200 | 120 s | 30 |

### Wald
| ID | Gebäude | Größe | Ab Farmhaus-Stufe (je Exemplar) | Münzen | Holz | Bauzeit | Wert/min |
|---|---|---|---|---|---|---|---|
| `holzfaeller` | Holzfäller | 2×2 | 5, 6, 9, 13 | 220 | 20 | 45 s | 22 |
| `pilz` | Pilzhütte | 2×2 | 5, 10 | 240 | 60 | 50 s | 20 |
| `imker` | Imkerei | 2×2 | 7, 11 | 380 | 90 | 70 s | 28 |
| `hochsitz` | Wildbeobachtung | 2×2 | 8 | 450 | 120 | 80 s | – |

### See
| ID | Gebäude | Größe | Ab Farmhaus-Stufe (je Exemplar) | Münzen | Holz | Bauzeit | Wert/min |
|---|---|---|---|---|---|---|---|
| `steg` | Angelsteg | 2×3 | 8, 10, 13 | 480 | 140 | 90 s | 34 |
| `raeucher` | Räucherei | 2×2 | 9 | 650 | 180 | 110 s | 42 |
| `bootshaus` | Bootshaus | 3×3 | 12 | 1100 | 300 | 150 s | 50 |

### Berge
| ID | Gebäude | Größe | Ab Farmhaus-Stufe (je Exemplar) | Münzen | Holz | Bauzeit | Wert/min |
|---|---|---|---|---|---|---|---|
| `steinbruch` | Steinbruch | 3×3 | 11, 11, 14 | 900 | 240 | 140 s | 44 |
| `mine` | Erzmine | 3×3 | 12, 15 | 1200 | 320 | 160 s | 54 |
| `schmelze` | Schmelze | 3×3 | 13 | 1500 | 400 | 180 s | 66 |
| `edelstein` | Edelsteinmine | 3×3 | 15 | 2200 | 600 | 240 s | 84 |

Beim Wohnhaus und Gasthaus stammt der Wert aus Steuern und Einkäufen, bei der Schneiderei aus Nebenaufträgen.

## 6. Rohstoffe und Herstellung

Jeder Rohstoff zählt einzeln. **Drei Lager:** Scheune (Ernte, Futter, Wolle, Stoffe), Keller (Milch, Eier, Käse, Getränke, Fisch, Brot), Holzlager (Holz, Stein, Erz, Barren, Edelsteine). Ein Lager hat gemeinsamen Platz für alle seine Waren. [Vorschlag] Die Lager fassen zusammen immer mindestens 4 Stunden Vollproduktion und stets die Kosten des nächsten nötigen Ausbaus. Volles Lager stoppt nur die Produktion.

| Gruppe | Waren und Grundpreis in Münzen |
|---|---|
| Getreide (eigene Beete) | Weizen 2, Hafer 2, Mais 3, Roggen 4 |
| Gemüse (eigene Beete) | Karotte 3, Kartoffel 3, Salat 4, Tomate 5, Kürbis 8 |
| Beeren (eigene Beete) | Erdbeere 5, Himbeere 6, Heidelbeere 7 |
| Obst (Obstgarten) | Apfel 6, Birne 7, Kirsche 9 |
| Tiere | Ei 4, Entenei 6, Milch 7, Ziegenmilch 9, Wolle 10, Trüffel 24 |
| Wald | Holz 2, Pilze 6, Waldbeeren 5, Honig 14 |
| See | Karpfen 8, Forelle 12, Hecht 20 |
| Berge | Stein 5, Eisenerz 12, Edelstein 60 |

Schweine finden Trüffel, es wird nicht geschlachtet.

**Felder:** Pflanzengruppen haben eigene Beetarten. Im Beet wählt man eine Pflanze seiner Gruppe, danach wächst sie **immer wieder von selbst nach**. Wechsel jederzeit kostenlos. Vier Wachstumsbilder. Alle Pflanzen einer Gruppe bringen denselben Wert pro Minute, teurere wachsen langsamer. Gießen ist freiwillig: Wischen gibt für 10 Minuten 25 % mehr Tempo.

**Herstellung** läuft automatisch, solange Zutaten da sind. Pro Ware gibt es einen Schalter und eine Mindestreserve, die nie verbraucht wird.

| Gebäude | Rezepte (Preis) |
|---|---|
| Mühle | 2 Weizen → Mehl (7), 2 Roggen → Roggenmehl (12) |
| Bäckerei | 2 Mehl → Brot (22), Mehl + Ei + Milch → Kuchen (30), Roggenmehl + Honig → Honigbrot (42) |
| Molkerei | 2 Milch → Butter (22), 3 Milch → Käse (34), 3 Ziegenmilch → Ziegenkäse (44) |
| Saftküche | 3 Äpfel → Saft (28), 3 Erdbeeren → Marmelade (24), 3 Kirschen → Kirschsaft (42) |
| Weberei | 2 Wolle → Stoff (32), 2 Stoff → Kleidung (95) |
| Räucherei | 2 Forellen → Räucherfisch (38) |
| Schmelze | 2 Eisenerz → Eisenbarren (38), Barren + Holz → Werkzeug (60) |

## 7. Tiere

- Hühner, Enten, Kühe, Schafe, Ziegen, Schweine, Pferde und Esel. Sie laufen im Gehege, größere Stufen zeigen mehr Tiere (höchstens 8 je Stall).
- **Futter** stammt aus eigener Ernte: Geflügel frisst Weizen oder Mais, Kühe, Schafe und Ziegen fressen Hafer oder Salat, Schweine Kartoffeln, Pferde Hafer oder Karotten. Futter kostet etwa 20 % des Ertrags.
- **Ohne Futter:** bei offenem Spiel machen die Tiere Pause und zeigen eine leere Futterblase. Bei geschlossenem Spiel arbeiten sie mit 50 % des Offline-Tempos weiter.
- Später füttern angestellte Bewohner automatisch.
- **Pferde und Esel** holen gesammelte Waren aus Wald, See und Bergen. Ohne sie muss man dort selbst abholen. Je Stallstufe mehr Traglast.
- **Nachwuchs** erscheint zufällig, nur fürs Aussehen, und wächst in einem Tag heran. Seltene Fellfarben zählen fürs Album.
- **Katze und Hund** laufen frei über alle Gebiete, lassen sich streicheln und bringen keinen Vorteil. Name und Fellfarbe wählbar.

## 8. Einsammeln und Automatik

- Mit dem Finger **über reife Felder und volle Gebäude wischen** sammelt alles Berührte ein. Beginnt die Bewegung auf etwas Erntereifem, wird gesammelt, sonst die Karte verschoben. Mit zwei Fingern lässt sich immer verschieben und zoomen. Einzelnes Tippen geht auch.
- Ein Gebäude speichert bis zu 2 Stunden eigene Produktion.
- Ab 20 Bewohnern lassen sich Erntehelfer und Tierpfleger anstellen. Anfangs sammeln sie alle 5 Minuten, voll ausgebaut alle 20 Sekunden. Das Spiel muss am Ende minutenlang ohne Tippen sinnvoll laufen.

## 9. Dorf und Bewohner

Die Spielfigur ist Bürgermeisterin oder Bürgermeister und schafft Wohn- und Arbeitsplätze.

- **Wohnplätze:** 2,5 je Wohnhaus-Stufe (gerundet), mit 20 Häusern auf Stufe 20 also **1.000 Bewohner**. Freie Plätze füllen sich nach und nach.
- **Sichtbar** sind höchstens **200** Bewohner im voll ausgebauten Dorf. Alle übrigen existieren nur als Zahlen und zahlen, arbeiten und kaufen mit. Auf schwachen Geräten weniger anzeigen.
- Jeder Bewohner ist erwachsen, hat Namen und eigenes Aussehen aus dem Figurenbaukasten, erzeugt aus einem gespeicherten Startwert.
- **Arbeit:** wird automatisch verteilt und lässt sich von Hand ändern. Gebäude laufen auch ohne Arbeiter normal, volle Besetzung bringt bis zu **+50 %**.
- **Lohn** entsteht aus der Arbeit und kostet die Spielerin nichts.
- **Steuern:** Regler von 0 bis 30 % des Lohns. Über 10 % sinkt die Zufriedenheit.
- **Zufriedenheit** 0–100 aus Essensvielfalt, Deko, Steuern und Preisen. Sie wirkt auf den Arbeitsbonus und die Kauflust. Niemand zieht weg.

**Verkauf:** Man setzt den Preis jeder Ware selbst (50–200 % des Grundpreises). Ein Gesicht am Regler zeigt froh, neutral oder verärgert. Bewohner kaufen nur, wenn ihnen der Preis passt **und** sie genug Geld haben. [Vorschlag]

```
Kauflust = clamp(1.6 − 0.8 × Preis/Grundpreis + (Zufriedenheit−50)/200, 0, 1)
```

Verkaufen geht auf zwei Wegen: selbst am Marktstand oder automatisch für freigegebene Waren oberhalb der Reserve. Damit nie etwas feststeckt, nimmt ein Großhändler am Marktstand unbegrenzt zu 50 % des Grundpreises ab.

**Weitere Orte:** Rathaus (Steuern, Übersicht, Arbeit), Dekoladen, Friseur, Schneiderei, Gasthaus (Zufriedenheit).

**Wandernder Händler:** alle 60 Minuten offener Spielzeit für 10 Minuten. Drei Angebote: seltene Deko, fehlende Rohstoffe (auch Stein vor den Bergen) oder ein guter Ankaufspreis.

## 10. Charaktererstellung (wichtiges Kernstück)

Beim Start und später gegen Münzen beim Friseur im Dorf. Die Figur steht **groß, drehbar und bewegt** auf einer kleinen Bühne: 8 Blickrichtungen, Bewegungen Stehen, Gehen, Winken, Arbeiten. Links oder oben die Figur, daneben Reiter, unten immer „Zufall“, „Rückgängig“ und „Fertig“.

- Namen für **Figur, Farm und Dorf**.
- Mann oder Frau als Grundlage. **Alle Frisuren, Bärte und Kleidungsstücke sind für beide frei wählbar.**
- **Körper:** erst einen von 6 Körpertypen je Grundlage wählen (zierlich, schlank, sportlich, muskulös, kurvig, kräftig), dann feinregeln: Größe, Statur, Muskeln, Schultern, Taille, Hüfte, Arme, Beine und bei Frauen die Oberweite. Je Regler mindestens 7 sichtbare Schritte.
- Alle Figuren sind erwachsen. Unterwäsche in neutraler Form ist die unterste Ebene und nicht abwählbar.
- **Gesicht:** 8 Gesichtsformen, 12 Augenformen, 10 Brauen, 10 Nasen, 12 Münder, dazu Sommersprossen, Narben, Muttermale und Make-up.
- **Farben** als fertige Töne: 24 Haut, 36 Haar, 20 Augen, 48 Kleidung.
- **Outfit:** Oberteil, Hose oder Rock, Schuhe. Kein Schmuck, keine Hüte, keine Taschen. Einzige Ausnahme sind Helm und Krone als fester Teil der Sets unten.

**Umsetzung:** Zeichne den Körper aus Parametern als Pixelteile (Umriss je Zeile), nicht als fertige Bilder je Kombination. Kleidung nutzt dieselben Umrisse und passt sich dadurch jedem Körper an. Ebenen: Haar hinten, Körper, Unterwäsche, Hose/Rock, Schuhe, Oberteil, Kopf, Gesicht, Bart, Haar vorn. Große Figur 192×320 px, Spielfigur 48×80 px. Für die kleine Figur je Frisur eine von etwa 30 Silhouetten zuordnen. Fertige Figuren als Textur zwischenspeichern.

**Kleidung**

- Zu Beginn: 12 Oberteile, 10 Hosen und Röcke, 6 Paar Schuhe im Farm- und Landhausstil.
- Schneiderei (Münzen): weitere 30 Teile sowie Bade-, Wald-, Angler- und Minenkleidung.
- Gebietskleidung zieht man **selbst** an und aus. Das Spiel wechselt nie automatisch. Outfits lassen sich in 6 Plätzen speichern.
- Erfolge schalten besondere Kleidungsstücke frei.
- **Endbelohnung bei Vollausbau: Königskleidung** mit Krone. Keine Zwischenränge.

**Frisuren.** Die Gruppen sind nur Filter. Baue sie aus Bausteinen (Ansatz, Pony, Seiten, Länge, Struktur, Zopf), damit alle 200 machbar sind und sich sichtbar unterscheiden.

**Frauen, klassisch (50):** Klassischer Bob, Pagenkopf, Bienenkorb, Farrah-Welle, Fingerwellen, Wasserwelle, Victory Rolls, Marilyn-Locken, Audrey-Hochsteckfrisur, Französischer Dutt, Banane, Chignon, Strenger Ballettdutt, Gibson-Girl-Dutt, Haarkranz, Gretchenfrisur, Schneckenfrisur, Zwei Bauernzöpfe, Einzelner Bauernzopf, Französischer Zopf, Holländischer Zopf, Fischgrätenzopf, Seitlicher Zopf, Zwei Rattenschwänze, Hoher Pferdeschwanz, Tiefer Pferdeschwanz, Seitlicher Pferdeschwanz, Halboffen mit Schleife, Halboffen geflochten, Lang und glatt mit Mittelscheitel, Lang und glatt mit Seitenscheitel, Lang mit geradem Pony, Lange Naturwellen, Lange Korkenzieherlocken, Dauerwelle, Kringellocken mit Band, Rachel-Stufenschnitt, Klassischer Stufenschnitt, Föhnwelle, Vokuhila der 80er, Krepplook, Pixie der 60er, Twiggy-Kurzhaar, Bubikopf der 20er, Kurze Locken der 50er, Poodle-Frisur, Klassischer Afro, Afro mit Haarband, Kopftuch mit Pony, Hippie-Haar mit Stirnband.

**Frauen, modern (50):** Wolf Cut, Butterfly Cut, Moderner Shag, Curtain Bangs lang, Curtain Bangs mittellang, Bottleneck-Pony, Micro-Pony, Hime Cut, Jellyfish Cut, Octopus Cut, French Bob, Italian Bob, Micro Bob, Blunt Bob, Box Bob, Bixie, Longbob glatt, Longbob gewellt, A-Linien-Bob, Moderner Pixie, Undercut-Pixie, Pixie mit langem Pony, Undercut lang, Sidecut, Moderner Mullet, Mixie, Kurzer Buzz Cut, Glass Hair, Beach Waves, Mermaid Waves, Hollywood-Wellen modern, Blowout, Space Buns, Halboffene Space Buns, Messy Bun, Sleek Bun, Clean-Girl-Dutt, Halboffener Top Knot, Klammerfrisur, Bubble-Zopf, Doppelter Bubble-Zopf, Boxer Braids, Box Braids lang, Knotless Braids, Fulani Braids, Cornrows mit Dutt, Faux Locs, Twists mittellang, Puff mit Baby Hair, Curly Shag.

**Männer, klassisch (50):** Klassischer Seitenscheitel, Mittelscheitel der 90er, Pompadour, Elvis-Tolle, Entenschwanz, Slick Back, Bürstenschnitt, Crew Cut, Ivy League, Flat Top, Butch Cut, Caesar-Schnitt, Topfschnitt, Pilzkopf, Mod-Schnitt, Surfer-Mähne, Schulterlang der 70er, Vokuhila klassisch, Föhnfrisur der 80er, Glam-Rock-Mähne, Lange Metal-Mähne, Tiefer Pferdeschwanz, Kleiner Nackenzopf, Barocke Locken, Prinz-Eisenherz-Schnitt, Mönchskranz, Kurzer Naturhaarschnitt, Klassischer Afro, High-Top-Fade der 80er, Jheri Curls, Kurze Dreadlocks, Lange Dreadlocks, Cornrows klassisch, Irokese klassisch, Liberty Spikes, Stachelhaare der 90er, Frosted Tips, Boyband-Vorhang, Grunge-Haar, Undercut der 20er, Wet Look der 30er, Rockabilly-Tolle, Bauernschnitt, Strubbelhaar, Halbglatze, Geheimratsecken kurz, Glatze, Samuraiknoten, Wikingerzopf, Kinnlange Wellen.

**Männer, modern (50):** Low Fade, Mid Fade, High Fade, Skin Fade mit Tolle, Taper Fade, Burst Fade, Drop Fade, Textured Crop, French Crop, Crop mit Fade, Edgar Cut, Buzz Cut mit Fade, Buzz Cut mit Linien, Moderner Mullet, Burst-Fade-Mullet, Modern Quiff, Textured Quiff, Messy Fringe, Textured Fringe, Curly Fringe, Middle Part modern, Two-Block-Cut, Comma Hair, Wolf Cut, E-Boy-Schnitt, Broccoli Cut, Flow, Bro Flow lang, Undercut lang, Undercut mit Zopf, Man Bun, Top Knot, Halboffener Man Bun, Slick Back mit Fade, Side Part mit Fade, Hard Part, Moderner Pompadour, Faux Hawk, Locken mit Fade, Afro mit Fade, Sponge Curls, 360 Waves, Kurze Twists, Twists mit Fade, Dreads mit Fade, Box Braids kurz, Braids mit Fade, Zöpfe nach hinten, Spiky modern, Wellige Mittellänge.

**Bärte (20):** Dreitagebart, Stoppeln kurz, Schnurrbart klassisch, Chevron, Handlebar, Pencil-Schnurrbart, Walross, Hufeisen, Ziegenbart, Van Dyke, Kinnbart, Soul Patch, Ankerbart, Balbo, Circle Beard, Kurzer Vollbart, Gepflegter Vollbart, Langer Vollbart, Wikingerbart geflochten, Koteletten.

## 11. Spielfigur in der Welt

Sie läuft dorthin, wo man auf freien Boden tippt, mit Wegsuche um Gebäude. Sie reist beim Gebietswechsel mit. Sie gibt keinen Vorteil und darf nie nötig sein, um etwas zu bedienen.

## 12. Minispiele, Besucher und Belohnungen

**Minispiele** (jeweils 20–40 Sekunden, ein Finger, jederzeit abbrechbar):

- **Angeln** am See: Der Schwimmer zuckt, im richtigen Moment tippen. Seltene Fische nur hier. Der Steg fängt zusätzlich automatisch.
- **Holzhacken** im Wald: Ein Zeiger wandert, im grünen Bereich tippen. Fünf Schläge, Serie erhöht den Ertrag.
- **Goldwaschen und Edelsteine** in den Bergen: Sand durch Wischen aus der Pfanne schwenken, funkelnde Funde antippen. Die Mine selbst arbeitet automatisch.

Immer spielbar. Belohnung je Spiel 100, 75, 50, 30, dann 15 %. Sie erholt sich alle 10 Minuten um eine Stufe. [Vorschlag] Volle Belohnung entspricht 3 Minuten Gesamtproduktion.

**Kleine Störungen** ohne Verlust, alle 5–10 Minuten bei offenem Spiel, höchstens eine gleichzeitig, verschwinden nach 90 Sekunden:

- **Krähen auf dem Feld:** wegtippen.
- **Ausgebüxtes Tier:** antippen, dann läuft es zurück.

Belohnung zufällig: Münzen (2 Minuten Produktion), 15 % mehr Ernte für 5 Minuten oder ein Albumfund.

**Sammelalbum:** 24 wilde Tiere (Fuchs, Igel, Reh, Eule und andere), 32 Fellfarben der Hoftiere (4 je Art), 24 Fische, 20 Schmetterlinge und Käfer. Unentdecktes als Schatten mit Hinweis auf Gebiet, Tageszeit und Jahreszeit. Jahreszeit darf Funde nur häufiger machen, nie sperren.

**Erfolge:** 60 Stück in den Reihen Bauen, Ernten, Tiere, Dorf, Handel und Entdecken. Erfolge und Albumeinträge bringen Münzen und besondere Deko, manche auch Kleidung.

**Tägliches Geschenk:** beim ersten Öffnen am Tag. Verpasste Tage setzen nichts zurück. **Tagesziele:** drei kleine Ziele, passend zum Fortschritt, neu um Mitternacht.

**Deko:** etwa 40 Teile (Wege, Zäune, Blumen, Laternen, Bänke, Brunnen, Teich). Im Dorf steigt dadurch leicht die Zufriedenheit, sonst nur Optik.

## 13. Zeit, Pause und Balancing

**Geschlossenes Spiel**

- **Bauzeiten laufen mit vollem Tempo weiter** und werden fertig.
- **Produktion läuft mit 25 % Tempo**, zeitlich unbegrenzt, aber nur bis die Lager voll sind. Der Verkauf an Bewohner läuft ebenso langsam weiter.
- Kein neuer Ausbau startet von selbst.
- Beim Öffnen: Tafel „Willkommen zurück“ mit Abwesenheit, fertigen Bauten und Ertrag.
- In einem Schritt berechnen, nicht sekundenweise. Rückwärts gestellte Uhr zählt als 0 Sekunden.
- Läuft der Tab nur im Hintergrund, gelten dieselben Regeln.

**Geprüfte Startwerte.** Eine vereinfachte Simulation (alles in Münzwert, ohne Warenketten, Bewohnerbonus, Minispiele und Geschenke, perfekte Spielweise) ergab mit den Formeln oben:

| Spielweise | Farmhaus 5 | Farmhaus 10 | Farmhaus 20 | Alles fertig (offene Zeit) |
|---|---|---|---|---|
| 6 × 20 min am Tag | 1,3 h | 12 h | 74 h | 111 h |
| 1 × 2 h am Tag | 2,2 h | 16 h | 272 h | 452 h |
| 1 × 4 h am Tag | 2,5 h | 19 h | 420 h | 780 h |

Boni beschleunigen das echte Spiel. Baue deshalb `tools/sim.ts` mit den **echten Regeln aus `src/core`** und passe die Zahlen an, bis gilt:

1. Bei 6 × 20 Minuten am Tag dauert der Vollausbau mindestens **100 Stunden offene Zeit**.
2. Farmhaus-Stufe 2 nach höchstens 25 Minuten, Stufe 5 nach höchstens 2,5 Stunden.
3. In den ersten 30 Minuten gibt es spätestens alle 60 Sekunden etwas zu tun.
4. Kein Stillstand: Für jeden Ausbau reichen Lagerplatz und erreichbare Rohstoffe.
5. Bei 2 Stunden am Tag dauert der Vollausbau höchstens etwa 350 offene Stunden. Der Startwert von 452 ist zu lang, zuerst die Kosten ab Stufe 12 senken und Bedingung 1 im Blick behalten.

Wer nur ganz kurz zum Bauen hereinschaut, kommt mit weniger offener Zeit aus. Das ist bei weiterlaufenden Bauten unvermeidbar und so gewollt.

## 14. Bedienung, Ton und Einstellungen

- **Hochkant:** Rohstoffe oben, Hauptknöpfe unten. **Quer und PC:** Knöpfe am rechten Rand, Tafeln seitlich statt von unten. Sichere Ränder für Kameraausschnitt beachten.
- Hauptknöpfe: Karte, Bauen, Lager, Ziele, Mehr (Album, Erfolge, Figur, Einstellungen).
- Oben stehen Münzen, freie Bauhelfer und Bewohner. Alle übrigen Waren im Lager-Menü.
- **Ziele-Menü** zeigt immer den nächsten sinnvollen Schritt mit Knopf „Hinbringen“.
- PC: Ziehen mit der Maus, Zoom mit dem Mausrad, Esc schließt Tafeln.
- Geräte-Einstellung „Weniger Bewegung“ beachten. Informationen nie nur über Farbe zeigen.

**Geführtes Tutorial** (unter 5 Minuten, überspringbar): Figur erstellen, Gestrüpp räumen, Getreide ernten, verkaufen, Beet bauen, Farmhaus ausbauen. Dorf, Wald, See und Berge erklären sich beim ersten Betreten mit je höchstens 3 Tafeln.

**Musik:** entspannt, leichtes Klimpern mit Gitarre, Klavier, Flöte. Kandidaten mit CC0-Lizenz laut Seite, vor dem Einbau erneut prüfen und auf saubere Schleife schneiden:

- [Apple Cider](https://opengameart.org/content/apple-cider) von Zane Little Music: Farm und Dorf
- [Sunset Plains](https://opengameart.org/content/sunset-plains) von Yoiyami: Wald, See und Abend

Weitere ruhige CC0-Stücke für Berge und Nacht suchen. Titel weich überblenden, Dateien klein halten (OGG und als Ersatz MP3 oder M4A). Effekte: Ernten, Münzen, Hämmern, Tiere, Regen, Knöpfe. Ton startet erst nach der ersten Berührung und **unterbricht keine andere Wiedergabe**, soweit der Browser es zulässt. Beim ersten Start fragen, ob mit oder ohne Ton gespielt wird.

**Einstellungen:** Musik und Effekte getrennt, Energiesparmodus (20 Bilder pro Sekunde, weniger Figuren, kein Wetter), größere Schrift, Spielstand sichern und laden, neu anfangen mit doppelter Rückfrage.

## 15. Speichern

- IndexedDB, automatisch alle 10 Sekunden, nach jeder wichtigen Aktion und beim Verlassen. Die letzten 3 Stände als Reserve behalten.
- `navigator.storage.persist()` anfragen.
- Jeder Stand trägt eine Versionsnummer. Alte Stände **immer** umwandeln, nie verwerfen. Für jede Version einen Beispielstand im Test behalten.
- **Sicherungscode** als Text kopieren oder als Datei laden, geprüft mit Prüfsumme. Vor dem Laden Vorschau mit Farmname, Stufe und Spielzeit.
- Jede Person mit dem Link hat ihre eigene Farm im eigenen Browser. Alle 7 Tage freundlich ans Sichern erinnern. Keine Konten, keine Datensammlung.

## 16. Später, jetzt nicht bauen

Kampfmodus: aus Rohstoffen Ritter ausbilden und online gegen Freunde antreten. Er braucht einen Server, und lokale Spielstände lassen sich verändern. Halte nur `src/core` sauber und berechenbar, sonst keine Vorarbeit.

## 17. Reihenfolge

Nach jeder Etappe: Tests grün, veröffentlicht, Bildschirmfotos hochkant, quer und PC selbst angesehen, dann kurz zeigen und Rückmeldung abwarten.

1. **Gerüst:** Projekt, Tests, Pages, PWA, leere isometrische Karte mit Verschieben und Zoom
2. **Stilprobe:** Farmhaus in 4 Bauphasen, Getreidebeet, Huhn, Figur, eine Holztafel. **Freigabe einholen, bevor weitere Grafik entsteht.**
3. **Kern:** Räumen, Bauen, Ernten per Wischen, Lager, Speichern, Pause, Simulation
4. **Farm komplett:** alle Beete, Tiere, Futter, Herstellung
5. **Charaktererstellung**, zuerst mit 20 Frisuren, nach Freigabe alle 200 und 20 Bärte
6. **Dorf:** Karte, Bewohner, Arbeit, Preise, Steuern, Läden
7. **Wald, See, Berge** mit Minispielen
8. **Belohnungen:** Album, Erfolge, Geschenke, Tagesziele, Händler, Störungen
9. **Stimmung:** Tageszeit, Jahreszeiten, Wetter, Musik, Effekte
10. **Feinschliff:** Tutorial, Balancing, Leistung, alte Geräte

## 18. Fertig ist es, wenn

- alle fünf Bedingungen aus Abschnitt 13 in der automatischen Simulation erfüllt sind,
- 200 sichtbare Bewohner auf einem Mittelklasse-Handy mit mindestens 30 Bildern pro Sekunde laufen,
- der erste Start unter 5 MB lädt und Gebiete nachgeladen werden,
- das Spiel nach dem ersten Laden ohne Internet startet,
- nichts bei 360×640, 640×360, 820×1180 und 1440×900 abgeschnitten ist,
- Speichern, Umwandeln, Sicherungscode und lange Pausen getestet sind,
- `CREDITS.md` vollständig ist.

## 19. Arbeitsweise

- Zahlen und Texte nur in `src/data` ändern.
- Bei Fehlern erst einen Test schreiben, der ihn zeigt, dann beheben.
- Kleine, verständliche Commits. Keine neuen Abhängigkeiten ohne Grund.
- Fragen nur stellen, wenn die Antwort das Spiel spürbar verändert. Sonst sinnvoll entscheiden und in `ENTSCHEIDUNGEN.md` notieren.
- Nie behaupten, etwas sei geprüft, wenn es nicht gelaufen ist.
