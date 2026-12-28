import type { Grund } from '../core/aktionen.ts'
import type { MinispielId } from '../core/stand.ts'
import type { TAGESZIELE } from './wirtschaft.ts'

const mehr = (n: number, eins: string, viele: string) => `${n} ${n === 1 ? eins : viele}`

/** Alle Texte der Oberfläche. */
export const TEXTE = {
  karteLabel: 'Karte deiner Farm. Mit den Pfeiltasten verschieben, mit Plus und Minus zoomen.',
  zoomGruppe: 'Zoom',
  naeher: 'Näher heran',
  weiter: 'Weiter weg',
  neueVersion: 'Neue Version verfügbar',
  neuLaden: 'Neu laden',
  spaeter: 'Später',
  startFehler: 'Pixelacker konnte nicht starten. Bitte lade die Seite neu oder öffne sie in einem anderen Browser.',
  schliessen: 'Schließen',
  zurueck: 'Zurück',
  abbrechen: 'Abbrechen',
  fertig: 'Fertig',
  weiterKnopf: 'Weiter',
  gut: 'Gut',
  stufe: (n: number) => `Stufe ${n}`,
  noch: (d: string) => `noch ${d}`,
  jeMinute: 'je Minute',
  unterwegs: 'Unterwegs …',
  laedt: 'Einen Moment …',

  leiste: {
    name: 'Hauptmenü', stand: 'Übersicht', karte: 'Karte', bauen: 'Bauen', lager: 'Lager', ziele: 'Ziele', mehr: 'Mehr',
    muenzen: (n: string) => `${n} Münzen`, helfer: (frei: number, gesamt: number) => `${frei} von ${gesamt} Bauhelfern frei`, bewohner: (n: string, von: string) => `${n} von ${von} Bewohnern`,
    neu: (n: number) => mehr(n, 'Neuigkeit', 'Neuigkeiten'),
    werkzeuge: 'Werkzeuge', giessen: 'Gießen', raeumen: 'Räumen', angeln: 'Angeln', holz: 'Holzhacken', gold: 'Gold waschen',
  },
  modus: {
    giessen: 'Wisch über deine Beete. Gegossene Pflanzen wachsen 10 Minuten lang schneller.',
    raeumen: 'Tipp oder wisch über alles, was weg soll. Drei Stellen werden gleichzeitig geräumt.',
    einpacken: 'Tipp auf Deko, die du einpacken willst. Sie wartet dann im Dekolager.',
    setzen: (was: string) => `${was}: Zieh es an seinen Platz.`,
    passt: 'Passt', passtNicht: 'Passt nicht', hierBauen: 'Hier bauen', hierhin: 'Hierhin', aufstellen: 'Aufstellen',
  },

  bauen: {
    titel: 'Bauen', gebaeude: 'Gebäude', deko: 'Deko', nichts: 'Hier steht schon alles, was auf dieser Farmhaus-Stufe geht.',
    ab: (n: number) => `ab Farmhaus-Stufe ${n}`, anzahl: (n: number, von: number) => `${n} von ${von}`, bauzeit: 'Bauzeit', groesse: (b: number, t: number) => `${b} × ${t} Felder`,
    imLager: (n: number) => `${n} im Dekolager`, einpacken: 'Deko einpacken', belohnung: 'Besondere Belohnung', dekoladen: (n: number) => `Dekoladen Stufe ${n}`,
    ohneLaden: 'Deko gibt es, sobald im Dorf ein Dekoladen steht. Besondere Stücke bekommst du für Erfolge und Albumfunde.',
    knopf: 'Bauen', stellen: 'Aufstellen', andere: 'Woanders baust du nach einer Reise über den Knopf „Karte“.', farmhaus: 'Farmhaus',
  },
  gebaeude: {
    ausbauen: 'Ausbauen', aufStufe: (n: number) => `Ausbauen auf Stufe ${n}`, verschieben: 'Verschieben', abreissen: 'Abreißen', hoechste: 'Höchste Stufe erreicht',
    imBau: 'Wird gerade gebaut', imAusbau: 'Wird gerade ausgebaut und arbeitet mit halbem Tempo',
    abreissenFrage: (was: string) => `${was} wirklich abreißen? Du bekommst alles zurück, was du dafür bezahlt hast.`, abgerissen: 'Abgerissen. Alles Bezahlte ist wieder bei dir.',
    vorrat: 'Liegt bereit', holen: 'Einsammeln', leer: 'Noch nichts fertig', ertrag: 'Ertrag', wasWaechst: 'Was soll wachsen?', wasTiere: 'Was sollen die Tiere liefern?', wasFisch: 'Was soll gefangen werden?', wasSuchen: 'Was soll gesammelt werden?',
    futter: 'Futter', futterReicht: (d: string) => `reicht noch ${d}`, futterLeer: 'Trog leer, die Tiere machen Pause', fuettern: 'Füttern', frisst: (w: string) => `Frisst ${w}`,
    arbeiter: 'Arbeiter', arbeiterText: (n: number, von: number) => `${n} von ${von} Plätzen besetzt`, automatisch: 'Automatisch verteilen', arbeiterBonus: 'Voll besetzt bringt bis zu 50 % mehr.',
    rezepte: 'Herstellung', an: 'an', aus: 'aus', zutatenFehlen: 'Zutaten fehlen', ergebnis: 'wird hergestellt',
    nachStufe: 'Nach dem Ausbau', mehrErtrag: (p: string) => `${p} mehr Ertrag`, mehrPlatz: 'Mehr Platz im Lager', mehrWohnen: (n: number) => mehr(n, 'Wohnplatz mehr', 'Wohnplätze mehr'), mehrTrag: 'Trägt mehr Waren aus Wald, See und Bergen',
    gegossen: (d: string) => `Gegossen, noch ${d} schneller`,
    fortschritt: 'Bis zur nächsten Farmhaus-Stufe', fortschrittText: (ist: number, soll: number) => `${ist} von ${soll} Gebäudestufen`, fortschrittFertig: 'Dein Farmhaus kann wachsen!',
    figur: 'Figur und Kleidung', friseur: 'Neuer Look', friseurPreis: (p: string) => `Ein neuer Look kostet ${p} Münzen. Umziehen ist immer kostenlos.`, schneider: 'Kleidung kaufen', deko: 'Deko aussuchen', rathaus: 'Ins Rathaus', markt: 'Zum Verkauf', album: 'Ins Album',
    wohnt: (n: number) => `Hier ist Platz für ${n} Bewohner.`, neu: 'neu',
  },
  hindernis: { raeumen: 'Wegräumen', dauert: (d: string) => `dauert ${d}`, bringt: 'bringt', laeuft: 'Wird gerade weggeräumt', mehrere: 'Mehrere räumen' },
  dekoteil: { einpacken: 'Einpacken', verschieben: 'Verschieben', charme: (n: string) => `Charme ${n}` },

  lager: {
    titel: 'Lager', alle: 'Alle Waren', platz: (a: string, b: string) => `${a} von ${b}`, voll: 'Voll. Hier entsteht gerade nichts Neues.', leer: 'Noch leer.',
    verkaufen: 'Verkaufen', preis: 'Dein Preis', grundpreis: (p: string) => `Grundpreis ${p}`, froh: 'Die Leute freuen sich', neutral: 'In Ordnung', sauer: 'Das finden die Leute zu teuer', niemand: 'So kauft niemand',
    reserve: 'Reserve', reserveText: 'So viel bleibt immer liegen.', vonAllein: 'Von allein verkaufen', vonAlleinText: 'Was über der Reserve liegt, geht nach und nach an die Bewohner.', ohneMarkt: 'Geht, sobald im Dorf ein Marktstand steht.',
    menge: 'Menge', alles: 'Alles', anKunden: (n: string, m: string) => `${n} an Kundschaft für ${m}`, anHandel: (n: string, m: string) => `${n} an den Großhändler für ${m}`, handelText: 'Der Großhändler nimmt alles, zahlt aber nur die Hälfte vom Grundpreis.',
    fuer: (m: string) => `Verkaufen für ${m}`, nurKunden: 'Nur an Kundschaft', verkauft: (n: string, w: string, m: string) => `${n} ${w} verkauft: +${m} Münzen`, nichts: 'Davon hast du gerade nichts.',
    reist: 'Pferde und Esel holen Waren aus Wald, See und Bergen ab. Ohne sie sammelst du dort selbst ein.', gebraucht: 'Wird gebraucht für', kaufkraft: 'Die Kundschaft hat gerade', eigenbedarf: 'Futter und Zutaten für eine halbe Stunde bleiben von allein liegen.',
  },
  ziele: {
    titel: 'Ziele', naechstes: 'Als Nächstes', hin: 'Hinbringen', heute: 'Heute', abholen: 'Abholen', abgeholt: 'Abgeholt', geschenk: 'Dein Geschenk für heute', geschenkText: 'Jeden Tag wartet eins auf dich.', geschenkMorgen: 'Morgen wartet das nächste Geschenk.',
    neuUm: 'Neue Ziele gibt es um Mitternacht.',
    ausbauen: (was: string, n: number) => `${was} auf Stufe ${n} ausbauen`, bauen: (was: string) => `${was} bauen`, reparieren: (was: string, wo: string) => `${was} reparieren und ${wo} öffnen`, ernten: (was: string) => `${was}: Es gibt etwas zu holen`, fuettern: (was: string) => `${was}: Die Tiere haben Hunger`,
    verkaufen: 'Waren verkaufen', helfer: (was: string) => `${was} ausbilden`, raeumen: 'Gestrüpp wegräumen, das bringt Holz und Stein', sparen: (menge: string, was: string, wofuer: string) => `Noch ${menge} ${was} für ${wofuer}`, warten: 'Alle Helfer sind beschäftigt. Genieß die Aussicht oder schau dich um.', fertig: 'Alles ist voll ausgebaut. Was für eine Farm!',
    mit: (was: string, n: number) => `${was} Stufe ${n}`,
  },
  tagesziele: { geerntet: 'Ernte {n} Stück', verkauft: 'Verkauf {n} Waren', gebaut: 'Schließ {n} Bauten ab', geraeumt: 'Räum {n} Stellen frei', gegossen: 'Gieß {n} Beete', gefuettert: 'Füttere {n}-mal', gestreichelt: 'Streichel {n}-mal Katze oder Hund', hergestellt: 'Stell {n} Waren her', minispiel: 'Mach {n} Minispiele' } satisfies Record<keyof typeof TAGESZIELE, string> as Record<string, string>,
  mehr: { titel: 'Mehr', album: 'Album', erfolge: 'Erfolge', figur: 'Figur', einstellungen: 'Einstellungen', tiere: 'Katze und Hund' },
  haustiere: { titel: 'Katze und Hund', katze: 'Katze', hund: 'Hund', name: 'Name', fell: 'Fell', text: 'Sie begleiten dich überallhin und lassen sich gern streicheln.' },
  album: {
    titel: 'Album', stand: (n: number, von: number) => `${n} von ${von} entdeckt`, unbekannt: 'Noch nicht entdeckt', gesehen: (n: number) => (n === 1 ? 'Einmal gesehen' : `${n} Mal gesehen`),
    ort: 'Wo', zeit: 'Wann', oefter: 'Am häufigsten', immer: 'zu jeder Tageszeit', selten: ['', 'häufig', 'gelegentlich', 'selten', 'sehr selten'] as const,
    fisch: 'Beim Angeln am See', fell: 'Als Nachwuchs im Stall', neu: 'Neu im Album', wieder: 'Wieder gesehen',
  },
  erfolge: { titel: 'Erfolge', stand: (n: number, von: number) => `${n} von ${von} geschafft`, abholen: 'Abholen', geschafft: 'Geschafft', bringt: 'bringt', bereit: (name: string) => `Erfolg geschafft: ${name}` },
  lohn: { muenzen: (n: string) => `+${n} Münzen`, holz: (n: string) => `+${n} Holz`, deko: (n: string) => `Deko: ${n}`, kleidung: (n: string) => `Kleidung: ${n}`, bonus: '15 % mehr Ernte für 5 Minuten', koenig: 'Königskleidung mit Krone' },

  figur: {
    titelNeu: 'Wer bist du?', titel: 'Deine Figur', titelFriseur: 'Friseur', reiter: { namen: 'Namen', koerper: 'Körper', gesicht: 'Gesicht', haare: 'Haare', bart: 'Bart', kleidung: 'Kleidung', plaetze: 'Outfits' },
    zufall: 'Zufall', rueckgaengig: 'Rückgängig', fertig: 'Fertig', name: 'Dein Name', farm: 'Name der Farm', dorf: 'Name des Dorfs', grundlage: 'Grundlage', typ: 'Körpertyp', feinheiten: 'Feinheiten',
    haut: 'Hautton', haarfarbe: 'Haarfarbe', augenfarbe: 'Augenfarbe', ton: (n: number) => `Ton ${n}`, frisuren: 'Frisuren', ohneBart: 'Ohne Bart', farbe: 'Farbe', oberteil: 'Oberteil', hose: 'Hose und Rock', schuhe: 'Schuhe',
    drehen: { links: 'Nach links drehen', rechts: 'Nach rechts drehen' }, haltung: { steht: 'Stehen', geht: 'Gehen', winkt: 'Winken', arbeitet: 'Arbeiten' }, haltungGruppe: 'Bewegung',
    platz: (n: number) => `Outfit ${n}`, platzLeer: 'Frei', anziehen: 'Anziehen', merken: 'Hier merken', plaetzeText: 'Merk dir bis zu sechs Outfits und zieh sie jederzeit an. Umziehen ist immer kostenlos.',
    gesperrt: { schneider: 'In der Schneiderei', gebiet: 'In der Schneiderei', erfolg: 'Für einen Erfolg' }, friseurHinweis: 'Körper, Gesicht und Haare änderst du beim Friseur im Dorf. Umziehen geht hier jederzeit.', kostet: (p: string) => `Neuer Look: ${p} Münzen`,
    vorschlag: 'Vorschlag', buehne: 'Deine Figur. Zieh sie zur Seite, um sie zu drehen.', verwerfen: 'Änderungen verwerfen?', verwerfenJa: 'Verwerfen', auswahl: 'ausgewählt', namenFehlen: 'Gib allen dreien einen Namen.',
  },
  schneider: { titel: 'Schneiderei', text: 'Was du kaufst, gehört dir für immer. Angezogen wird es im Menü „Figur“.', gekauft: 'Gehört dir', kaufen: 'Kaufen', anziehen: 'Anziehen', gebiet: 'Für unterwegs', nochNicht: 'Die Schneiderei ist noch im Bau.' },

  uebersicht: {
    titel: 'Karte', hier: 'Du bist hier', reisen: 'Hinreisen', oeffnen: 'Öffnen', ab: (n: number) => `Ab Farmhaus-Stufe ${n}`, repariert: (d: string) => `Wird repariert, noch ${d}`, reparieren: 'Reparieren', dauert: 'Dauer', voll: 'Volle Lager', fertig: 'Gerade fertig geworden', stoerung: 'Hier ist etwas los', bereit: 'Etwas zum Einsammeln', haendler: 'Der Händler ist da', baut: 'Hier wird gebaut',
    offen: (name: string) => `${name}: Der Weg ist frei!`,
  },
  rathaus: {
    titel: 'Rathaus', willkommen: (name: string) => `Bürgermeisteramt ${name}`, bewohner: 'Bewohner', plaetze: 'Wohnplätze', arbeit: 'Haben Arbeit', lohn: 'Löhne je Minute', steuern: 'Steuern', steuerText: (m: string) => `bringen ${m} Münzen je Minute`, steuerHoch: 'Über 10 % sinkt die Zufriedenheit.',
    zufriedenheit: 'Zufriedenheit', teile: { grund: 'Grundstimmung', essen: 'Vielfalt beim Essen', deko: 'Schönes Dorf', gasthaus: 'Gasthaus', friseur: 'Friseur', steuern: 'Hohe Steuern', preise: 'Preise beim Essen' } as Record<string, string>,
    helfer: 'Helfer anstellen', ernte: 'Erntehelfer', tier: 'Tierpfleger', ernteText: 'sammeln auf Feldern und in Gebäuden ein', tierText: 'füttern die Tiere', alle: (d: string) => `alle ${d}`, nochKeine: 'noch niemand', ausbilden: 'Ausbilden', anstellen: 'Anstellen', abBewohner: (n: number) => `Ab ${n} Bewohnern`,
    arbeitsplaetze: 'Arbeit verteilen', arbeitText: 'Ohne Zutun verteilen sich alle selbst. Tipp auf ein Gebäude, um es zu ändern.', leute: 'Wer hier wohnt', leuteText: (n: number) => `Die ersten ${n} Nachbarn`,
  },
  person: { wohnt: (dorf: string) => `wohnt in ${dorf}`, froh: 'ist rundum glücklich hier', gut: 'fühlt sich wohl', mittel: 'findet, es könnte schöner sein', schlecht: 'ist gerade nicht so zufrieden', gruss: ['Schön, dich zu sehen!', 'Was für ein Tag!', 'Das Brot riecht bis hierher.', 'Hast du schon die Hühner gestreichelt?', 'Ich mag unser Dorf.', 'Die Mühle dreht sich wieder.', 'Heute Abend ist Musik im Gasthaus.', 'Der See ist morgens am schönsten.', 'Bist du noch auf Katzenrunde?', 'Mein Garten wächst wie verrückt.', 'Ich wollte immer schon aufs Land.', 'Grüß die Ziegen von mir!'] as const },
  haendler: { titel: 'Wandernder Händler', text: (d: string) => `Bleibt noch ${d}`, deko: 'Seltene Deko', ware: 'Ware', ankauf: 'Kauft an', kaufen: 'Kaufen', verkaufen: 'Verkaufen', weg: 'Abgemacht', da: 'Ein wandernder Händler ist im Dorf!', fort: 'Der Händler ist weitergezogen.', gerade: 'Der Händler ist gerade nicht da.' },

  meldung: {
    fertig: (was: string, n: number) => (n === 1 ? `${was} ist fertig` : `${was} ist jetzt Stufe ${n}`), geraeumt: 'Weggeräumt', kraehen: 'Krähen auf dem Feld! Tipp sie weg.', ausreisser: 'Ein Tier ist ausgebüxt! Tipp es an.', fund: 'Da raschelt etwas …', nachwuchs: 'Nachwuchs im Stall!', gestreichelt: (n: string) => `${n} freut sich`, speicherfehler: 'Speichern klappt gerade nicht. Hol dir am besten einen Sicherungscode in den Einstellungen.',
    lagervoll: 'Ein Lager ist voll', landNeu: 'Dein Land ist größer geworden!', kehrtUm: 'Das Tier läuft zurück in den Stall', verscheucht: 'Krähen verscheucht',
  },
  grund: {
    muenzen: 'Dafür fehlen Münzen', holz: 'Dafür fehlt Holz', stein: 'Dafür fehlt Stein', barren: 'Dafür fehlen Eisenbarren', helfer: 'Alle Bauhelfer sind beschäftigt', platz: 'Hier passt es nicht hin', farmhaus: 'Dafür muss das Farmhaus erst wachsen', hoechststufe: 'Mehr geht nicht', anzahl: 'Davon steht schon alles', imBau: 'Hier wird gerade gearbeitet', gebiet: 'Dieses Gebiet ist noch zu', fortschritt: 'Erst müssen die anderen Gebäude wachsen', bewohner: 'Dafür braucht es mehr Bewohner', laden: 'Dafür fehlt der passende Laden im Dorf', fest: 'Das bleibt stehen', nichts: 'Hier gibt es gerade nichts zu tun', lager: 'Das Lager ist voll. Verkauf etwas oder bau es aus.', hunger: 'Kein passendes Futter im Lager',
  } satisfies Record<Grund, string>,

  rueckkehr: { titel: 'Willkommen zurück!', weg: (d: string) => `Du warst ${d} weg.`, muenzen: 'Eingenommen', waren: 'Dazugekommen', fertig: 'Fertig geworden', voll: 'Voll', knopf: 'Los geht’s', wenig: 'Hier war alles ruhig.' },
  geschenk: { titel: 'Dein Geschenk', text: 'Schön, dass du da bist!', knopf: 'Auspacken' },
  ton: { titel: 'Mit Ton spielen?', text: 'Musik und Geräusche lassen sich jederzeit in den Einstellungen ändern. Andere Musik auf deinem Gerät läuft weiter.', ja: 'Mit Ton', nein: 'Ohne Ton' },
  feier: { titel: 'Alles ist gebaut!', text: (farm: string, dorf: string) => `${farm} und ${dorf} stehen in voller Pracht. Als Dank bekommst du Königskleidung mit Krone. Du findest sie bei deinen Erfolgen.`, knopf: 'Danke!' },
  gesperrt: { titel: 'Woanders geöffnet', text: 'Pixelacker läuft in einem anderen Fenster weiter. Damit kein Spielstand verloren geht, ruht es hier.', knopf: 'Hier weiterspielen' },

  einstellungen: {
    titel: 'Einstellungen', ton: 'Ton', musik: 'Musik', effekte: 'Geräusche', anzeige: 'Anzeige', gross: 'Größere Schrift', sparen: 'Energie sparen', sparenText: 'Weniger Bilder je Sekunde, weniger Figuren und kein Wetter. Schont den Akku.',
    sichern: 'Spielstand sichern', sichernText: 'Dein Spiel wird auf diesem Gerät von allein gespeichert. Mit einem Sicherungscode nimmst du es auf ein anderes mit.', kopieren: 'Code kopieren', kopiert: 'Code kopiert', datei: 'Als Datei speichern', zuletzt: (d: string) => `Zuletzt gesichert: ${d}`, nie: 'Noch nie gesichert',
    laden: 'Spielstand laden', ladenText: 'Füg hier deinen Sicherungscode ein oder wähl die Datei aus.', codefeld: 'Sicherungscode', pruefen: 'Code prüfen', dateiWaehlen: 'Datei auswählen', gefunden: 'Dieser Spielstand steckt im Code:', farm: 'Farm', dorf: 'Dorf', farmhaus: 'Farmhaus', spielzeit: 'Spielzeit', ersetzen: 'Dein jetziges Spiel wird dadurch ersetzt.', uebernehmen: 'Diesen Stand laden', geladen: 'Spielstand geladen',
    neu: 'Neu anfangen', neuText: 'Löscht deine Farm auf diesem Gerät.', neuFrage: 'Wirklich ganz von vorn anfangen?', neuFrage2: 'Deine Farm ist dann weg. Ganz sicher?', neuJa: 'Ja, neu anfangen', neuJa2: 'Endgültig löschen',
    tutorial: 'Einführung noch einmal zeigen', version: 'Version', ueber: 'Über Pixelacker', ueberText: 'Musik und Schriften stammen von freundlichen Menschen, die sie frei zur Verfügung stellen.',
    installieren: 'Auf den Home-Bildschirm', installText: 'Auf dem iPhone: Teilen-Knopf antippen und „Zum Home-Bildschirm“ wählen. Dann startet Pixelacker wie eine App.',
  },
  codefehler: { keinCode: 'Das ist kein Sicherungscode von Pixelacker.', beschaedigt: 'Der Code ist nicht vollständig. Kopier ihn noch einmal ganz.', zuNeu: 'Dieser Code stammt aus einer neueren Version. Lade Pixelacker neu und versuch es noch einmal.' },
  erinnerung: { text: 'Dein letzter Sicherungscode ist eine Weile her. Magst du dir einen neuen holen?', knopf: 'Jetzt sichern' },

  spiele: {
    los: 'Los!', nochmal: 'Noch einmal', aufhoeren: 'Aufhören', beenden: 'Spiel beenden', lohn: (p: string) => `Belohnung gerade: ${p}`, erholt: 'Sie erholt sich alle 10 Minuten.', ergebnis: 'Gut gemacht!', knapp: 'Beim nächsten Mal klappt es noch besser.', zeit: 'Zeit',
    namen: { angeln: 'Angeln', holz: 'Holzhacken', gold: 'Gold waschen' } satisfies Record<MinispielId, string>,
    regeln: { angeln: 'Warte, bis der Schwimmer untertaucht. Dann schnell tippen!', holz: 'Tipp, wenn der Zeiger im grünen Bereich ist. Fünf Schläge, und jede Serie bringt mehr.', gold: 'Wisch den Sand aus der Pfanne und tipp an, was funkelt.' } satisfies Record<MinispielId, string>,
    zuFrueh: 'Zu früh!', weg: 'Entwischt!', gefangen: (f: string) => `${f}!`, volltreffer: 'Volltreffer!', getroffen: 'Getroffen', daneben: 'Daneben', serie: (n: number) => `Serie ${n}`, schlag: (n: number, von: number) => `Schlag ${n} von ${von}`, funde: (n: number) => mehr(n, 'Fund', 'Funde'), wuerfe: (n: number) => (n === 1 ? 'Letzter Wurf' : `Noch ${n} Würfe`), bereit: 'Tippen!', warte: 'Ganz ruhig …',
  },

  tutorial: {
    name: 'Einführung', ueberspringen: 'Überspringen', verstanden: 'Alles klar',
    start: (name: string) => `Willkommen, ${name}! Diese Farm hat lange auf dich gewartet. Räumen wir erst einmal auf.`,
    schritte: {
      raeumen: 'Tipp auf einen Busch oder Baum und räum ihn weg. Das bringt Holz.',
      ernten: 'Dein Getreide ist reif! Wisch mit dem Finger darüber.',
      verkaufen: 'Öffne das Lager und verkauf deinen Weizen.',
      bauen: 'Öffne „Bauen“ und stell ein zweites Getreidebeet auf.',
      ausbauen: 'Bring deine Gebäude voran, bis das Farmhaus wachsen kann. Unter „Ziele“ steht immer, was als Nächstes sinnvoll ist.',
      fertig: 'Dein Farmhaus wächst! Ab hier entscheidest du. Wir sehen uns auf der Farm.',
    },
  },
  gebiete: {
    dorf: ['Willkommen im Dorf! Bau Wohnhäuser, dann ziehen nach und nach Leute ein. Sie arbeiten, zahlen Steuern und kaufen bei dir ein.', 'Mit einem Marktstand verkauft sich alles von allein. Den Preis bestimmst du im Lager.', 'Im Rathaus regelst du Steuern und stellst ab 20 Bewohnern Helfer an.'],
    wald: ['Der Wald liefert Holz, Pilze, Waldbeeren und Honig.', 'Mit der Axt kannst du selbst Holz hacken. Und halt die Augen offen: Hier leben viele Tiere fürs Album.'],
    see: ['Am See baust du Angelstege. Sie brauchen Wasser unter den Füßen.', 'Mit der Angel fängst du selbst. Seltene Fische gehen nur dir an den Haken.'],
    berge: ['In den Bergen gibt es Stein und Erz für die großen Ausbauten.', 'In der Waschpfanne findest du mit etwas Glück Gold und Edelsteine.'],
  },
} as const
