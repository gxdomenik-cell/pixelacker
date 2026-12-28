import type { AlbumId } from '../data/album.ts'
import type { DekoId } from '../data/deko.ts'
import type { GebaeudeId } from '../data/gebaeude.ts'
import type { GebietId, HindernisId } from '../data/gebiete.ts'
import { GEBIET_IDS } from '../data/gebiete.ts'
import type { WareId } from '../data/waren.ts'
import { WIRTSCHAFT } from '../data/wirtschaft.ts'
import type { Aussehen, Outfit } from './figur.ts'
import { ANFANGSFIGUR } from '../data/figur.ts'
import { zuwuchern } from './land.ts'

export const STAND_VERSION = 1

export type Kosten = { muenzen: number; holz: number; stein: number; barren: number }
export type Warenmenge = Partial<Record<WareId, number>>

export interface Gebaeude {
  id: number
  typ: GebaeudeId
  gebiet: GebietId
  x: number
  y: number
  /** 0, solange der erste Bau läuft */
  stufe: number
  /** Laufender Bau oder Ausbau in Sekunden */
  bau: { rest: number; dauer: number } | null
  /** Was im Gebäude liegt und eingesammelt werden kann */
  vorrat: Warenmenge
  /** Gewählte Pflanze, gewähltes Tier oder gewählter Fisch */
  wahl: WareId | null
  /** Ausgeschaltete Rezepte */
  aus: WareId[]
  futter: number
  gegossen: number
  /** Von Hand festgelegte Zahl der Arbeiter, null heißt automatisch */
  arbeiter: number | null
  bezahlt: Kosten
}

export interface Hindernis { art: HindernisId; x: number; y: number; rest: number | null }
export interface Dekostueck { id: number; art: DekoId; gebiet: GebietId; x: number; y: number }

export interface Angebot {
  art: 'deko' | 'rohstoff' | 'ankauf'
  deko?: DekoId
  ware?: WareId
  menge: number
  muenzen: number
  weg: boolean
}

export type MinispielId = 'angeln' | 'holz' | 'gold'
export type StoerungArt = 'kraehen' | 'ausreisser'

export interface Tagesziel { art: string; ziel: number; stand: number; belohnt: boolean }

export interface Haustier { name: string; farbe: number }

/** Stand der Einführung, wenn sie fertig oder übersprungen ist */
export const EINFUEHRUNG_FERTIG = 99

export interface Spielstand {
  version: number
  startwert: number
  /** Zeitpunkt der letzten Berechnung in Millisekunden */
  zeit: number
  begonnen: number
  /** Offene Spielzeit in Sekunden */
  spielzeit: number
  namen: { figur: string; farm: string; dorf: string }
  figur: Aussehen
  outfits: (Outfit | null)[]
  kleidung: string[]
  katze: Haustier
  hund: Haustier

  muenzen: number
  waren: Warenmenge
  preise: Partial<Record<WareId, number>>
  reserve: Warenmenge
  /** Von Hand geänderter automatischer Verkauf, sonst gilt die Voreinstellung */
  verkauf: Partial<Record<WareId, boolean>>
  steuer: number
  kaufkraft: number
  zuletztVerkauft: Warenmenge

  naechsteId: number
  gebaeude: Gebaeude[]
  hindernisse: Record<GebietId, Hindernis[]>
  /** Bis zu welcher Rastergröße schon zugewuchert wurde */
  raster: Record<GebietId, number>
  offen: Record<GebietId, boolean>
  reparatur: Partial<Record<GebietId, { rest: number; dauer: number }>>
  deko: Dekostueck[]
  dekoLager: Partial<Record<DekoId, number>>

  bewohner: number
  einzug: number
  helfer: { ernte: { stufe: number; uhr: number }; tier: { stufe: number; uhr: number } }

  ernteBonus: number
  stoerung: { art: StoerungArt; gebaeude: number; rest: number } | null
  naechsteStoerung: number
  fund: { eintrag: AlbumId; gebiet: GebietId; rest: number } | null
  naechsterFund: number
  haendler: { rest: number; angebote: Angebot[] } | null
  naechsterHaendler: number
  nachwuchs: { gebaeude: number; farbe: number; alter: number }[]
  naechsterNachwuchs: number
  minispiele: Record<MinispielId, { ermuedung: number; uhr: number }>

  album: Partial<Record<AlbumId, number>>
  erfolge: string[]
  zaehler: Record<string, number>
  geschenkTag: string
  geschenke: number
  tagesziele: { tag: string; ziele: Tagesziel[] }

  tutorial: number
  gesehen: string[]
  fertigGefeiert: boolean
  letzteSicherung: number
  /** Laufende Nummer für den Zufall, damit jede Rechnung wiederholbar bleibt */
  wurf: number
}

/** Echte Kopie von reinen Daten */
export const kopie = <T>(d: T): T => JSON.parse(JSON.stringify(d)) as T

export const jeGebiet = <T>(f: (g: GebietId) => T) => Object.fromEntries(GEBIET_IDS.map((g) => [g, f(g)])) as Record<GebietId, T>

export function neuesGebaeude(id: number, typ: GebaeudeId, gebiet: GebietId, x: number, y: number): Gebaeude {
  return {
    id, typ, gebiet, x, y, stufe: 0, bau: null, vorrat: {}, wahl: null, aus: [], futter: 0, gegossen: 0, arbeiter: null,
    bezahlt: { muenzen: 0, holz: 0, stein: 0, barren: 0 },
  }
}

export function neuerStand(startwert: number, jetzt: number): Spielstand {
  const farmhaus = { ...neuesGebaeude(1, 'farmhaus', 'farm', 9, 9), stufe: 1 }
  const beet: Gebaeude = { ...neuesGebaeude(2, 'getreide', 'farm', 14, 10), stufe: 1, wahl: 'weizen', vorrat: { weizen: 12 } }
  const s: Spielstand = {
    version: STAND_VERSION, startwert, zeit: jetzt, begonnen: jetzt, spielzeit: 0,
    namen: { figur: '', farm: '', dorf: '' }, figur: kopie(ANFANGSFIGUR), outfits: [null, null, null, null, null, null], kleidung: [],
    katze: { name: 'Mimi', farbe: 0 }, hund: { name: 'Bello', farbe: 0 },
    muenzen: WIRTSCHAFT.startMuenzen, waren: { ...WIRTSCHAFT.startWaren }, preise: {}, reserve: {}, verkauf: {}, steuer: 0.1, kaufkraft: 200, zuletztVerkauft: {},
    naechsteId: 3, gebaeude: [farmhaus, beet],
    hindernisse: jeGebiet(() => []), raster: jeGebiet(() => 0), offen: jeGebiet((g) => g === 'farm'), reparatur: {}, deko: [], dekoLager: {},
    bewohner: 0, einzug: 0, helfer: { ernte: { stufe: 0, uhr: 0 }, tier: { stufe: 0, uhr: 0 } },
    ernteBonus: 0, stoerung: null, naechsteStoerung: 420, fund: null, naechsterFund: 150, haendler: null, naechsterHaendler: 3600,
    nachwuchs: [], naechsterNachwuchs: 1500,
    minispiele: { angeln: { ermuedung: 0, uhr: 0 }, holz: { ermuedung: 0, uhr: 0 }, gold: { ermuedung: 0, uhr: 0 } },
    album: {}, erfolge: [], zaehler: {}, geschenkTag: '', geschenke: 0, tagesziele: { tag: '', ziele: [] },
    tutorial: 0, gesehen: [], fertigGefeiert: false, letzteSicherung: jetzt, wurf: 0,
  }
  zuwuchern(s, 'farm')
  return s
}

export const zaehle = (s: Spielstand, was: string, um = 1) => { s.zaehler[was] = (s.zaehler[was] ?? 0) + um }
