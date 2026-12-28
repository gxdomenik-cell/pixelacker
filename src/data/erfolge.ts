import type { DekoId } from './deko.ts'

export type Erfolgsreihe = 'bauen' | 'ernten' | 'tiere' | 'dorf' | 'handel' | 'entdecken'
export const REIHEN: Record<Erfolgsreihe, string> = { bauen: 'Bauen', ernten: 'Ernten', tiere: 'Tiere', dorf: 'Dorf', handel: 'Handel', entdecken: 'Entdecken' }

export interface Erfolg {
  id: string
  reihe: Erfolgsreihe
  name: string
  text: string
  /** Welcher Messwert zählt, siehe messwert() in src/core/belohnung.ts */
  mass: string
  ziel: number
  /** Belohnung in Minuten Gesamtproduktion */
  minuten: number
  deko?: DekoId
  kleidung?: string
}

const e = (reihe: Erfolgsreihe, id: string, name: string, text: string, mass: string, ziel: number, minuten: number, extra: { deko?: DekoId; kleidung?: string } = {}): Erfolg => ({ id, reihe, name, text, mass, ziel, minuten, ...extra })

export const ERFOLGE: readonly Erfolg[] = [
  e('bauen', 'b1', 'Aufgeräumt', 'Räum 10 Stellen frei', 'geraeumt', 10, 5),
  e('bauen', 'b2', 'Landschaftspflege', 'Räum 100 Stellen frei', 'geraeumt', 100, 10, { deko: 'busch_form' }),
  e('bauen', 'b3', 'Kein Kraut mehr', 'Räum 300 Stellen frei', 'geraeumt', 300, 20),
  e('bauen', 'b4', 'Erster Hammerschlag', 'Schließ 5 Bauten ab', 'gebaut', 5, 5),
  e('bauen', 'b5', 'Fleißige Helfer', 'Schließ 100 Bauten ab', 'gebaut', 100, 15, { kleidung: 'o_zimmermann' }),
  e('bauen', 'b6', 'Baumeister', 'Schließ 600 Bauten ab', 'gebaut', 600, 30),
  e('bauen', 'b7', 'Solides Zuhause', 'Farmhaus auf Stufe 5', 'farmhaus', 5, 10),
  e('bauen', 'b8', 'Stattliches Zuhause', 'Farmhaus auf Stufe 10', 'farmhaus', 10, 20, { deko: 'weg_mosaik' }),
  e('bauen', 'b9', 'Prachtvolles Zuhause', 'Farmhaus auf Stufe 20', 'farmhaus', 20, 40, { deko: 'laterne_gold' }),
  e('bauen', 'b10', 'Vollendet', 'Bau alles voll aus', 'vollausbau', 1, 60, { kleidung: 'set_koenig' }),

  e('ernten', 'e1', 'Erste Ernte', 'Ernte 50 Stück', 'geerntet', 50, 5),
  e('ernten', 'e2', 'Volle Körbe', 'Ernte 5.000 Stück', 'geerntet', 5000, 10),
  e('ernten', 'e3', 'Erntedank', 'Ernte 250.000 Stück', 'geerntet', 250000, 20, { deko: 'statue_huhn' }),
  e('ernten', 'e4', 'Kornkammer', 'Ernte 10 Millionen Stück', 'geerntet', 10000000, 30),
  e('ernten', 'e5', 'Bunte Beete', 'Ernte jede Pflanzenart einmal', 'pflanzenarten', 15, 15, { kleidung: 'o_erntefest' }),
  e('ernten', 'e6', 'Gießkanne', 'Gieß 25 Beete', 'gegossen', 25, 8),
  e('ernten', 'e7', 'Grüner Daumen', 'Gieß 250 Beete', 'gegossen', 250, 20),
  e('ernten', 'e8', 'Handarbeit', 'Stell 100 Waren her', 'hergestellt', 100, 10),
  e('ernten', 'e9', 'Manufaktur', 'Stell 100.000 Waren her', 'hergestellt', 100000, 25),
  e('ernten', 'e10', 'Meisterhände', 'Stell jede Ware einmal her', 'warenarten', 16, 30, { kleidung: 'o_meister' }),

  e('tiere', 't1', 'Tierfreund', 'Füttere 10 Mal', 'gefuettert', 10, 5),
  e('tiere', 't2', 'Volle Tröge', 'Füttere 200 Mal', 'gefuettert', 200, 15),
  e('tiere', 't3', 'Schnurr', 'Streichle Katze oder Hund 10 Mal', 'gestreichelt', 10, 5),
  e('tiere', 't4', 'Beste Freunde', 'Streichle Katze oder Hund 100 Mal', 'gestreichelt', 100, 15, { kleidung: 'o_pfoten' }),
  e('tiere', 't5', 'Nachwuchs', 'Freu dich über 1 Jungtier', 'nachwuchs', 1, 8),
  e('tiere', 't6', 'Kinderstube', 'Freu dich über 25 Jungtiere', 'nachwuchs', 25, 20),
  e('tiere', 't7', 'Bunter Hof', 'Finde 8 Fellfarben', 'album_fell', 8, 10),
  e('tiere', 't8', 'Farbenpracht', 'Finde 20 Fellfarben', 'album_fell', 20, 20),
  e('tiere', 't9', 'Alle Farben', 'Finde alle 32 Fellfarben', 'album_fell', 32, 40, { deko: 'statue_kuh' }),
  e('tiere', 't10', 'Eingefangen', 'Bring 20 Ausreißer zurück', 'ausreisser', 20, 15),

  e('dorf', 'd1', 'Willkommen', '5 Bewohner sind eingezogen', 'bewohner', 5, 5),
  e('dorf', 'd2', 'Kleines Dorf', '50 Bewohner', 'bewohner', 50, 10),
  e('dorf', 'd3', 'Großes Dorf', '250 Bewohner', 'bewohner', 250, 20),
  e('dorf', 'd4', 'Tausend Nachbarn', '1.000 Bewohner', 'bewohner', 1000, 40, { kleidung: 'o_buergermeister' }),
  e('dorf', 'd5', 'Gute Laune', 'Zufriedenheit von 70', 'zufriedenheit', 70, 10),
  e('dorf', 'd6', 'Glückliches Dorf', 'Zufriedenheit von 90', 'zufriedenheit', 90, 25),
  e('dorf', 'd7', 'Hübsch hier', 'Stell 10 Schmuckstücke auf', 'deko', 10, 8),
  e('dorf', 'd8', 'Schönstes Dorf', 'Stell 100 Schmuckstücke auf', 'deko', 100, 25),
  e('dorf', 'd9', 'Helfende Hände', 'Stell Erntehelfer und Tierpfleger an', 'helferarten', 2, 15),
  e('dorf', 'd10', 'Eingespieltes Team', 'Bilde beide Helfergruppen voll aus', 'helferstufen', 20, 40),

  e('handel', 'h1', 'Erster Verkauf', 'Verkauf 10 Waren', 'verkauft', 10, 5),
  e('handel', 'h2', 'Gute Geschäfte', 'Verkauf 10.000 Waren', 'verkauft', 10000, 10),
  e('handel', 'h3', 'Großhandel', 'Verkauf 1 Million Waren', 'verkauft', 1000000, 25),
  e('handel', 'h4', 'Sparstrumpf', 'Nimm 10.000 Münzen ein', 'eingenommen', 10000, 5),
  e('handel', 'h5', 'Wohlhabend', 'Nimm 1 Million Münzen ein', 'eingenommen', 1000000, 15),
  e('handel', 'h6', 'Steinreich', 'Nimm 1 Milliarde Münzen ein', 'eingenommen', 1000000000, 40, { kleidung: 'o_samt' }),
  e('handel', 'h7', 'Reisender Besuch', 'Handle mit dem wandernden Händler', 'haendler', 1, 8),
  e('handel', 'h8', 'Stammkunde', 'Handle 25 Mal mit dem Händler', 'haendler', 25, 20),
  e('handel', 'h9', 'Treuer Besuch', 'Öffne 7 Tagesgeschenke', 'geschenke', 7, 10),
  e('handel', 'h10', 'Jeden Tag ein bisschen', 'Schaff 50 Tagesziele', 'tagesziele', 50, 25),

  e('entdecken', 'n1', 'Neue Wege', 'Öffne das Dorf', 'gebiete', 2, 8),
  e('entdecken', 'n2', 'Weite Welt', 'Öffne alle Gebiete', 'gebiete', 5, 25),
  e('entdecken', 'n3', 'Naturfreund', 'Finde 10 Albumeinträge', 'album', 10, 8),
  e('entdecken', 'n4', 'Forscherin', 'Finde 40 Albumeinträge', 'album', 40, 20, { kleidung: 'o_forscher' }),
  e('entdecken', 'n5', 'Volles Album', 'Finde alle 100 Einträge', 'album', 100, 60, { kleidung: 'o_sterne' }),
  e('entdecken', 'n6', 'Petri Heil', 'Fang 10 Fische selbst', 'geangelt', 10, 8),
  e('entdecken', 'n7', 'Meisterangler', 'Finde alle 24 Fische', 'album_fisch', 24, 40),
  e('entdecken', 'n8', 'Holzfällerarm', 'Hack 10 Mal Holz', 'gehackt', 10, 10),
  e('entdecken', 'n9', 'Goldrausch', 'Wasch 10 Mal Gold', 'gewaschen', 10, 12),
  e('entdecken', 'n10', 'Krähenschreck', 'Verscheuch 20 Mal Krähen', 'kraehen', 20, 15),
]
