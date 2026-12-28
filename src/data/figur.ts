import type { Aussehen, Grundlage, Koerperbau, Koerpertyp } from '../core/figur.ts'

/** Jeder Ton besteht aus Grundton und Schatten, das Licht wird in src/art daraus aufgehellt. */
export const HAUTTOENE = [
  '#FCE4D2', '#F9D9C2', '#F5CDB2', '#F1C4A0', '#EDBB95', '#F2C9A8', '#E8B388', '#E2A97C',
  '#DBA074', '#D3956A', '#CB8B5F', '#C28055', '#B9764C', '#AE6C45', '#A2623E', '#965838',
  '#8A5033', '#7D472E', '#703F2A', '#643826', '#573122', '#4B2B1F', '#40251C', '#362019',
] as const

export const HAARTOENE = [
  '#1E1A1C', '#2B2321', '#3A2A22', '#4A3426', '#5B3F2B', '#6D4B31', '#80593A', '#946A45',
  '#A97D50', '#BF945F', '#D3AC72', '#E3C388', '#EFD8A3', '#F6E7C4', '#F4EFE6', '#C9C5C0',
  '#96918E', '#66625F', '#5A2A1E', '#7A3420', '#9A4425', '#B9582C', '#D07238', '#E29655',
  '#7C2230', '#A92F45', '#D65D7C', '#F0A3BA', '#5B3A7E', '#8A62B4', '#BCA0DC', '#27466E',
  '#3F79A8', '#7DB7CF', '#2F6B57', '#77B08A',
] as const

export const AUGENTOENE = [
  '#3B2418', '#55341F', '#6E4527', '#875A32', '#A07440', '#B58D4C', '#8B7A3C', '#6F7A3B', '#557A3E', '#3F7350',
  '#4C8C78', '#5AA0A0', '#6CB2C4', '#4F8FBF', '#3C6FA5', '#345488', '#6E7F93', '#8C9AA6', '#6C5A8E', '#4A4146',
] as const

export const KOERPERTYPEN: Record<Koerpertyp, string> = {
  zierlich: 'Zierlich', schlank: 'Schlank', sportlich: 'Sportlich', muskuloes: 'Muskulös', kurvig: 'Kurvig', kraeftig: 'Kräftig',
}

export const REGLER: Record<keyof Koerperbau, string> = {
  groesse: 'Größe', statur: 'Statur', muskeln: 'Muskeln', schultern: 'Schultern', taille: 'Taille', huefte: 'Hüfte', arme: 'Arme', beine: 'Beine', oberweite: 'Oberweite',
}
/** Regler von -REGLERWEITE bis +REGLERWEITE */
export const REGLERWEITE = 3

export const GESICHT = {
  form: ['Oval', 'Rund', 'Herzförmig', 'Eckig', 'Länglich', 'Rautenförmig', 'Schmal', 'Breit'],
  augen: ['Rund', 'Mandelförmig', 'Groß', 'Schmal', 'Sanft gesenkt', 'Katzenaugen', 'Verträumt', 'Wach', 'Schlupflider', 'Tief liegend', 'Fröhlich', 'Müde'],
  brauen: ['Natürlich', 'Gerade', 'Hoher Bogen', 'Sanfter Bogen', 'Buschig', 'Schmal', 'Kurz', 'Kräftig gewinkelt', 'Weich gerundet', 'Zusammengewachsen'],
  nase: ['Klein', 'Stupsnase', 'Gerade', 'Breit', 'Schmal', 'Rund', 'Hakennase', 'Lang', 'Knopfnase', 'Markant'],
  mund: ['Lächeln', 'Breites Lächeln', 'Neutral', 'Voll', 'Schmal', 'Herzmund', 'Schief lächelnd', 'Ernst', 'Freundlich offen', 'Zähne zeigen', 'Schmollmund', 'Klein'],
  sommersprossen: ['Keine', 'Zart', 'Nase', 'Viele'],
  narbe: ['Keine', 'Über der Braue', 'Auf der Wange', 'Am Kinn'],
  muttermal: ['Keins', 'Am Mund', 'Auf der Wange', 'Unter dem Auge'],
  makeup: ['Keins', 'Zarter Lidstrich', 'Lidstrich mit Schwung', 'Rosige Wangen', 'Rote Lippen', 'Beerenlippen', 'Lidschatten warm', 'Lidschatten kühl', 'Festlich'],
} as const
export const GESICHT_NAMEN: Record<keyof typeof GESICHT, string> = {
  form: 'Gesichtsform', augen: 'Augen', brauen: 'Brauen', nase: 'Nase', mund: 'Mund', sommersprossen: 'Sommersprossen', narbe: 'Narbe', muttermal: 'Muttermal', makeup: 'Make-up',
}

const NULL: Koerperbau = { groesse: 0, statur: 0, muskeln: 0, schultern: 0, taille: 0, huefte: 0, arme: 0, beine: 0, oberweite: 0 }

export const ANFANGSFIGUR: Aussehen = {
  grundlage: 'frau', typ: 'schlank', koerper: NULL,
  gesicht: { form: 0, augen: 0, brauen: 0, nase: 1, mund: 0, sommersprossen: 1, narbe: 0, muttermal: 0, makeup: 0 },
  haut: 3, haarfarbe: 7, augenfarbe: 8, frisur: 'fk17', bart: '',
  outfit: { oberteil: 'o_karohemd', oberteilFarbe: 14, hose: 'h_jeans', hoseFarbe: 36, schuhe: 's_stiefel', schuhFarbe: 4 },
}

export const GRUNDLAGEN: Record<Grundlage, string> = { frau: 'Frau', mann: 'Mann' }

export const VORNAMEN: Record<Grundlage, readonly string[]> = {
  frau: ['Anna', 'Lena', 'Marie', 'Sophie', 'Klara', 'Emma', 'Ida', 'Greta', 'Frieda', 'Hanna', 'Leni', 'Mathilda', 'Rosa', 'Johanna', 'Martha', 'Paula', 'Elise', 'Lotte', 'Nele', 'Britta', 'Annika', 'Svenja', 'Heike', 'Ute', 'Gisela', 'Ingrid', 'Renate', 'Käthe', 'Amira', 'Leyla', 'Elif', 'Zofia', 'Milena', 'Yuki', 'Ama', 'Chiara', 'Ines', 'Nora', 'Thea', 'Wilma', 'Edda', 'Merle', 'Jule', 'Swantje', 'Roswitha', 'Hedwig', 'Selma', 'Tilda', 'Vera', 'Dora'],
  mann: ['Paul', 'Jonas', 'Finn', 'Karl', 'Emil', 'Anton', 'Oskar', 'Jakob', 'Hannes', 'Theo', 'Moritz', 'Bruno', 'Fritz', 'Otto', 'Gustav', 'Heinz', 'Uwe', 'Klaus', 'Jürgen', 'Matthias', 'Lars', 'Sven', 'Tim', 'Ole', 'Hauke', 'Konrad', 'Ludwig', 'Friedrich', 'Kemal', 'Emre', 'Milan', 'Piotr', 'Kenji', 'Kofi', 'Luca', 'Mateo', 'Henri', 'Arno', 'Bernd', 'Detlef', 'Ewald', 'Frank', 'Georg', 'Hubert', 'Ingo', 'Joris', 'Korbinian', 'Lennart', 'Magnus', 'Norbert'],
}
export const NACHNAMEN = ['Ackermann', 'Bergmann', 'Birkenfeld', 'Blum', 'Brunner', 'Buchholz', 'Dorn', 'Eichner', 'Erlenbach', 'Feldhaus', 'Fischer', 'Förster', 'Gärtner', 'Grünwald', 'Haberland', 'Heidenreich', 'Hofmeister', 'Holzer', 'Imhof', 'Jäger', 'Kleinschmidt', 'Kornfeld', 'Krug', 'Lindner', 'Mühlbauer', 'Neuhaus', 'Obermeier', 'Pfeiffer', 'Quellmann', 'Rosenbaum', 'Roth', 'Sandmann', 'Schäfer', 'Schönfeld', 'Seidel', 'Sommer', 'Steinbach', 'Tannhäuser', 'Uhlig', 'Vogel', 'Wagner', 'Waldmann', 'Weber', 'Weidner', 'Wiesner', 'Winter', 'Yildirim', 'Kowalski', 'Zeller', 'Ziegler'] as const

/** Vorschläge für den Knopf „Zufall“ */
export const FARMNAMEN = ['Sonnenhof', 'Kornblumenhof', 'Lindenhof', 'Apfelgarten', 'Morgentau', 'Bärenbrink', 'Hof Wiesengrund', 'Mohnacker', 'Eulenhof', 'Brombeerhof', 'Weidenhof', 'Silberbach'] as const
export const DORFNAMEN = ['Klein Ährenfeld', 'Butterberg', 'Mühlental', 'Honigheim', 'Apfelrode', 'Sonnwiese', 'Bachlingen', 'Kirschau', 'Haferbrück', 'Moosdorf', 'Unterlinden', 'Storchenau'] as const
export const KATZENFELLE = ['Grau getigert', 'Orange', 'Schwarz', 'Weiß', 'Dreifarbig', 'Siam'] as const
export const HUNDEFELLE = ['Braun', 'Schwarz-weiß', 'Goldblond', 'Weiß', 'Grau', 'Schoko'] as const
