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
- **Schriften und Holztafeln** kommen erst mit der Stilprobe in Etappe 2, weil sie dort freigegeben werden.
