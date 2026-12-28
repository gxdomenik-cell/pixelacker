# Entscheidungen

Was der Bauplan (`CLAUDE.md`) offen lässt und wie es gelöst ist. Neueste Etappe unten.

## Etappe 1: Gerüst

- **Eigenes Repository** `pixelacker`, mit Zustimmung der Auftraggeberin. Begonnen wurde das Spiel in einem Ordner des Kalorientrackers.
- **Phaser 4.3.0**, die aktuelle stabile Version vom 10.12.2026, exakt festgeschrieben wie alle anderen Pakete.
- **Zoomstufen zählen in CSS-Pixeln**, gezeichnet wird in echten Gerätepunkten. Auf Handys mit feinem Bildschirm ist dadurch auch 0,5× ganzzahlig und scharf. Krumme Auflösungen werden auf die nächste ganze Stufe gerundet.
- **Zoomen mit zwei Fingern** ist während der Geste stufenlos und rastet beim Loslassen auf der nächsten Stufe ein.
- **Die Bildmitte bleibt immer über dem eigenen Land**, damit man die Farm nicht verlieren kann.
- **Plus- und Minus-Knöpfe, Pfeiltasten** zusätzlich zu Fingern und Mausrad, für alle, die nicht mit zwei Fingern zoomen können oder wollen.
- **Das Raster ist als Schachbrett aus zwei Grüntönen sichtbar**, ohne Linien. Außen liegt dunklere Wildwiese.
- **Kein fertiger Baustein für neue Versionen:** Die Hilfe aus `vite-plugin-pwa` meldete im Test keine neue Version, und laut Quelltext lädt sie nach einem langen ersten Besuch trotz Tippen nicht neu. `src/version.ts` übernimmt das selbst.

## Etappen 2 bis 10

Die Auftraggeberin wollte den Rest ohne weitere Zwischenfreigaben. Stilprobe und Rückmeldungen je Etappe sind deshalb entfallen, alles lässt sich nachträglich ändern.

### Zahlen

Geändert, damit alle fünf Bedingungen aus Abschnitt 13 in der Simulation mit den echten Regeln gelten:

- **Bauzeit** wächst je Stufe mit 1,6 statt 1,7 und endet bei 1,5 statt 4 Stunden.
- **Holz** wächst langsamer (1,45, ab Stufe 12 dann 1,52), und das Farmhaus kostet doppelt statt dreifach Holz. Sonst stand der Bau um Stufe 4 lange still. Aus demselben Grund gibt es auf den ersten sechs Stufen einen größeren Rabatt auf Holz als auf Münzen.
- **Das Farmhaus kostet Stein erst ab Stufe 12.** Stein kommt aus den Bergen, und die öffnen erst mit Farmhaus 11.
- **Ein kleiner Teil jedes Lagers bleibt für jede Ware frei**, die gerade entsteht. So verstopft keine Ware das ganze Lager.
- **Waren verkaufen sich erst mit einem Marktstand von allein.** Vorher verkauft man von Hand, das ist auch Teil der Einführung.
- **Holzhacken bringt zur Hälfte Holz und zur Hälfte Münzen**, zusammen so viel wert wie die anderen Minispiele.
- **Drei Hindernisse gleichzeitig** lassen sich wegräumen, ohne einen Bauhelfer zu belegen.
- **Bewohner ohne Arbeitsplatz** verdienen mit Gelegenheitsarbeit ein wenig, damit niemand ganz ohne Kaufkraft ist.

### Aussehen

- **48 Farben gelten für die Spielwelt.** Haut, Haare, Augen und Stoffe der Figuren haben eigene Töne, weil der Bauplan dafür allein 128 verlangt.
- **Figuren sind Maßkörper**, die aus jeder Richtung neu gezeichnet werden. Der Kopf ist etwas größer als in echt, damit Gesicht und Frisur erkennbar bleiben.
- **Bewohner im Dorf** laufen in zwei gezeichneten Richtungen, die anderen beiden sind gespiegelt.
- **Pixelschrift nur für Überschriften**, Nunito für alles andere.
- **Fünf Frisuren heißen bei Frauen und Männern gleich**, so wie im Bauplan. Die Gruppe steht im Editor immer daneben.

### Bedienung

- **Tafeln stehen hochkant über dem Hauptmenü**, damit man jederzeit wechseln kann. Noch einmal auf denselben Knopf tippen schließt die Tafel.
- **Große Schrift, Ton und Energiesparen gehören zum Gerät**, nicht zum Spielstand. Wer den Stand vom Handy auf den PC holt, behält dort seine Einstellungen.
- **Wer ein Minispiel abbricht**, bekommt, was bis dahin erreicht ist. Wer noch nichts getroffen hat, verbraucht auch keine Belohnung.
- **Reife Beete und Ställe gehen Haustieren vor.** Wer dort tippt, erntet, auch wenn die Katze davor sitzt. In der Einführung gilt das für alles, worauf der Pfeil zeigen kann.
- **Ist das Spiel zweimal offen**, übernimmt das neue Fenster und das alte ruht. Sonst würden sich beide überschreiben.
- **Der Verkaufsregler steht zu Beginn auf allem**, was da ist.

### Welt

- **Das Wetter ergibt sich aus der Uhrzeit** und wird nicht gespeichert.
- **Wer nur kurz weg war** (unter einer Minute), sieht keine Tafel „Willkommen zurück“.

### Geprüft und nicht geprüft

- **200 Bewohner bei Nacht und Regen** brauchen 2,4 ms Rechenzeit je Bild, mit vierfach gebremstem Prozessor etwa 11 ms. Für 30 Bilder je Sekunde sind 33 ms erlaubt. Gemessen wurde ohne echte Grafikkarte, die Zeichenleistung eines Handys ist damit nicht belegt.
- **Safari** wird bei jeder Veröffentlichung mit WebKit in iPhone-Größe geprüft. Ein echtes iPhone ersetzt das nicht. Fingerbewegungen lassen sich dort nicht nachstellen, sie laufen nur in Chromium.
- **Der Bauplan selbst wird geprüft:** `tests/bauplan.test.ts` liest seine Tabellen und Namenslisten und vergleicht sie mit den Zahlen im Spiel.
- **Der Klang der Musik** ist vermessen (Lautstärke, Nahtstellen), aber nicht angehört.
