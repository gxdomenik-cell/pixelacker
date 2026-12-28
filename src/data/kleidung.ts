export type Teil = 'oberteil' | 'hose' | 'schuhe'
export type Muster = 'uni' | 'karo' | 'streifen' | 'ringel' | 'punkte' | 'blumen' | 'sterne' | 'pfoten'
export type Kragen = 'rund' | 'v' | 'hemd' | 'rolli' | 'weit' | 'traeger'
export type Extra = 'knoepfe' | 'latz' | 'schuerze' | 'weste' | 'jacke' | 'schnuerung' | 'kapuze' | 'guertel' | 'reflex' | 'taschen' | 'gold' | 'mantel' | 'schaerpe' | 'besatz' | 'umschlag' | 'kappe'

export type Quelle = 'start' | 'schneider' | 'gebiet' | 'erfolg'

export interface Kleidungsstueck {
  name: string
  teil: Teil
  quelle: Quelle
  /** Preis in der Schneiderei */
  muenzen: number
  muster: Muster
  /** Oberteile: 0 ohne Ärmel bis 3 lang. Hosen: 0 sehr kurz bis 4 knöchellang. Schuhe: 0 flach bis 4 kniehoch */
  laenge: number
  kragen?: Kragen
  /** Oberteile: wie weit es nach unten reicht, 1 Taille, 2 Hüfte, 3 Oberschenkel, 4 Knie, 5 bodenlang */
  saum?: number
  /** 0 eng, 1 gerade, 2 weit */
  weite?: number
  rock?: boolean
  offen?: boolean
  extra?: readonly Extra[]
}

type Mehr = Partial<Pick<Kleidungsstueck, 'muster' | 'kragen' | 'saum' | 'weite' | 'rock' | 'offen' | 'extra'>>
const o = (name: string, quelle: Quelle, muenzen: number, laenge: number, mehr: Mehr = {}): Kleidungsstueck => ({ name, teil: 'oberteil', quelle, muenzen, laenge, muster: 'uni', kragen: 'rund', saum: 2, weite: 1, ...mehr })
const h = (name: string, quelle: Quelle, muenzen: number, laenge: number, mehr: Mehr = {}): Kleidungsstueck => ({ name, teil: 'hose', quelle, muenzen, laenge, muster: 'uni', weite: 1, ...mehr })
const s = (name: string, quelle: Quelle, muenzen: number, laenge: number, mehr: Mehr = {}): Kleidungsstueck => ({ name, teil: 'schuhe', quelle, muenzen, laenge, muster: 'uni', ...mehr })

export const KLEIDUNG: Record<string, Kleidungsstueck> = {
  o_karohemd: o('Karohemd', 'start', 0, 3, { muster: 'karo', kragen: 'hemd', extra: ['knoepfe'] }),
  o_leinen: o('Leinenhemd', 'start', 0, 2, { kragen: 'v', weite: 2 }),
  o_shirt: o('Einfaches Shirt', 'start', 0, 1),
  o_ringel: o('Ringelshirt', 'start', 0, 3, { muster: 'ringel' }),
  o_latz: o('Shirt mit Latz', 'start', 0, 1, { extra: ['latz'] }),
  o_bluse: o('Landhausbluse', 'start', 0, 2, { kragen: 'weit', weite: 2 }),
  o_strick: o('Strickpullover', 'start', 0, 3, { kragen: 'rolli', weite: 2 }),
  o_weste: o('Hemd mit Weste', 'start', 0, 3, { kragen: 'hemd', extra: ['weste', 'knoepfe'] }),
  o_schuerze: o('Shirt mit Schürze', 'start', 0, 1, { extra: ['schuerze'] }),
  o_blumen: o('Blümchenbluse', 'start', 0, 1, { muster: 'blumen', kragen: 'hemd', extra: ['knoepfe'] }),
  o_traeger: o('Trägertop', 'start', 0, 0, { kragen: 'traeger', weite: 0 }),
  o_kleid: o('Sommerkleid', 'start', 0, 0, { kragen: 'weit', saum: 4, weite: 2 }),

  h_jeans: h('Robuste Jeans', 'start', 0, 4),
  h_eng: h('Schmale Hose', 'start', 0, 4, { weite: 0 }),
  h_weit: h('Weite Leinenhose', 'start', 0, 4, { weite: 2 }),
  h_kurz: h('Kurze Hose', 'start', 0, 1),
  h_knie: h('Kniebundhose', 'start', 0, 2, { weite: 2 }),
  h_karo: h('Karierte Hose', 'start', 0, 4, { muster: 'karo' }),
  h_rock: h('Wollrock', 'start', 0, 2, { rock: true, weite: 1 }),
  h_faltenrock: h('Faltenrock', 'start', 0, 2, { rock: true, weite: 2, muster: 'streifen' }),
  h_langrock: h('Langer Bauernrock', 'start', 0, 4, { rock: true, weite: 2 }),
  h_punktrock: h('Pünktchenrock', 'start', 0, 1, { rock: true, weite: 2, muster: 'punkte' }),

  s_schuhe: s('Lederschuhe', 'start', 0, 0),
  s_stiefel: s('Arbeitsstiefel', 'start', 0, 2, { extra: ['schnuerung'] }),
  s_gummi: s('Gummistiefel', 'start', 0, 3),
  s_sandalen: s('Sandalen', 'start', 0, 0, { offen: true }),
  s_holz: s('Holzschuhe', 'start', 0, 0, { extra: ['guertel'] }),
  s_turnschuhe: s('Turnschuhe', 'start', 0, 1, { extra: ['schnuerung'] }),

  o_flanell: o('Flanelljacke', 'schneider', 800, 3, { muster: 'karo', extra: ['jacke'] }),
  o_jeansjacke: o('Jeansjacke', 'schneider', 1200, 3, { extra: ['jacke', 'taschen'] }),
  o_kapuze: o('Kapuzenpullover', 'schneider', 900, 3, { weite: 2, extra: ['kapuze', 'taschen'] }),
  o_punkte: o('Pünktchenbluse', 'schneider', 700, 2, { muster: 'punkte', kragen: 'hemd', extra: ['knoepfe'] }),
  o_dirndl: o('Trachtenkleid', 'schneider', 3500, 1, { kragen: 'weit', saum: 4, weite: 2, extra: ['schnuerung', 'schuerze'] }),
  o_trachten: o('Trachtenhemd', 'schneider', 2200, 3, { muster: 'karo', kragen: 'hemd', extra: ['weste'] }),
  o_samtweste: o('Samtweste', 'schneider', 4000, 3, { kragen: 'hemd', extra: ['weste', 'knoepfe', 'guertel', 'gold'] }),
  o_wickel: o('Wickelbluse', 'schneider', 1600, 2, { kragen: 'v', extra: ['guertel'] }),
  o_tunika: o('Tunika', 'schneider', 1800, 2, { saum: 3, weite: 2, extra: ['guertel'] }),
  o_norweger: o('Norwegerpullover', 'schneider', 2600, 3, { muster: 'sterne', kragen: 'rolli', weite: 2 }),
  o_streifenhemd: o('Streifenhemd', 'schneider', 1000, 3, { muster: 'streifen', kragen: 'hemd', extra: ['knoepfe'] }),
  o_mantel: o('Wollmantel', 'schneider', 6000, 3, { saum: 4, kragen: 'hemd', extra: ['jacke', 'mantel'] }),
  o_abendkleid: o('Festkleid', 'schneider', 9000, 0, { kragen: 'v', saum: 5, weite: 1, extra: ['guertel'] }),
  o_blumenkleid: o('Blumenkleid', 'schneider', 3000, 1, { muster: 'blumen', saum: 4, weite: 2, extra: ['guertel'] }),
  o_poncho: o('Poncho', 'schneider', 2800, 2, { muster: 'ringel', saum: 3, weite: 2 }),

  h_cord: h('Cordhose', 'schneider', 900, 4, { muster: 'streifen' }),
  h_leder: h('Kniebund aus Leder', 'schneider', 2400, 2, { weite: 1, extra: ['schnuerung', 'umschlag'] }),
  h_reit: h('Reithose', 'schneider', 1500, 4, { weite: 0, extra: ['guertel', 'besatz'] }),
  h_marlene: h('Marlenehose', 'schneider', 1300, 4, { weite: 2, extra: ['umschlag'] }),
  h_cargo: h('Hose mit Taschen', 'schneider', 1100, 4, { extra: ['taschen'] }),
  h_karorock: h('Karorock', 'schneider', 1000, 1, { rock: true, muster: 'karo' }),
  h_blumenrock: h('Blumenrock', 'schneider', 1400, 3, { rock: true, muster: 'blumen', weite: 2 }),
  h_bleistift: h('Schmaler Rock', 'schneider', 1700, 2, { rock: true, weite: 0 }),
  h_festrock: h('Langer Festrock', 'schneider', 5000, 4, { rock: true, weite: 2, extra: ['gold'] }),

  s_schnuer: s('Schnürstiefel', 'schneider', 1400, 3, { extra: ['schnuerung'] }),
  s_reit: s('Reitstiefel', 'schneider', 2600, 4),
  s_riemchen: s('Riemchenschuhe', 'schneider', 1000, 1, { offen: true, extra: ['schnuerung'] }),
  s_fell: s('Fellstiefel', 'schneider', 2000, 2, { extra: ['guertel'] }),
  s_ballerina: s('Ballerinas', 'schneider', 800, 0, { extra: ['umschlag'] }),
  s_fest: s('Schnallenschuhe', 'schneider', 3200, 1, { extra: ['gold'] }),

  o_bade: o('Badeoberteil', 'gebiet', 1500, 0, { kragen: 'traeger', saum: 2, weite: 0, muster: 'ringel' }),
  h_bade: h('Badehose', 'gebiet', 1200, 1, { muster: 'streifen' }),
  s_bade: s('Badeschlappen', 'gebiet', 500, 0, { offen: true, extra: ['kappe'] }),
  o_wald: o('Waldjacke', 'gebiet', 2400, 3, { kragen: 'hemd', extra: ['jacke', 'taschen'] }),
  h_wald: h('Waldhose', 'gebiet', 1600, 4, { extra: ['taschen', 'besatz'] }),
  s_wald: s('Waldstiefel', 'gebiet', 1500, 2, { extra: ['schnuerung', 'umschlag'] }),
  o_angler: o('Anglerweste', 'gebiet', 4000, 1, { extra: ['weste', 'taschen'] }),
  h_angler: h('Wathose', 'gebiet', 3500, 4, { weite: 2, extra: ['guertel', 'besatz'] }),
  s_angler: s('Watstiefel', 'gebiet', 2500, 4, { extra: ['umschlag'] }),
  o_mine: o('Minenjacke', 'gebiet', 9000, 3, { extra: ['jacke', 'reflex'] }),
  h_mine: h('Minenhose', 'gebiet', 6000, 4, { extra: ['reflex'] }),
  s_mine: s('Sicherheitsstiefel', 'gebiet', 4500, 2, { extra: ['kappe'] }),

  o_zimmermann: o('Zimmermannsweste', 'erfolg', 0, 3, { kragen: 'hemd', extra: ['weste', 'knoepfe', 'taschen'] }),
  o_erntefest: o('Erntefestkleid', 'erfolg', 0, 2, { muster: 'blumen', saum: 4, weite: 2, kragen: 'weit', extra: ['schuerze'] }),
  o_meister: o('Meisterkittel', 'erfolg', 0, 2, { saum: 3, kragen: 'hemd', extra: ['guertel', 'taschen'] }),
  o_pfoten: o('Pfotenpullover', 'erfolg', 0, 3, { muster: 'pfoten', weite: 2 }),
  o_buergermeister: o('Amtsjacke mit Schärpe', 'erfolg', 0, 3, { kragen: 'hemd', extra: ['jacke', 'schaerpe', 'gold'] }),
  o_samt: o('Samtjacke mit Goldknöpfen', 'erfolg', 0, 3, { kragen: 'hemd', extra: ['jacke', 'gold', 'knoepfe'] }),
  o_forscher: o('Forscherhemd', 'erfolg', 0, 2, { kragen: 'hemd', extra: ['taschen', 'guertel', 'knoepfe'] }),
  o_sterne: o('Sternenpullover', 'erfolg', 0, 3, { muster: 'sterne', weite: 2 }),
  o_koenig: o('Königsmantel mit Krone', 'erfolg', 0, 3, { saum: 5, weite: 2, extra: ['mantel', 'gold', 'schaerpe'] }),
  h_koenig: h('Königliche Hose', 'erfolg', 0, 4, { extra: ['gold'] }),
  s_koenig: s('Königliche Stiefel', 'erfolg', 0, 3, { extra: ['gold'] }),
}

/** Helm und Krone gibt es nur als festen Teil dieser Oberteile. */
export const KOPFTEIL: Record<string, 'helm' | 'krone'> = { o_mine: 'helm', o_koenig: 'krone' }

/** Eine Belohnung kann aus mehreren Teilen bestehen. */
export const SETS: Record<string, readonly string[]> = { set_koenig: ['o_koenig', 'h_koenig', 's_koenig'] }

export const KLEIDUNG_IDS = Object.keys(KLEIDUNG)
export const teile = (teil: Teil) => KLEIDUNG_IDS.filter((i) => KLEIDUNG[i]!.teil === teil)

/** 48 Stofftöne: Grundton, der Schatten wird daraus berechnet. */
export const STOFFFARBEN = [
  '#F4EFE2', '#E3D5B8', '#C9B08A', '#A78358', '#7E5A3A', '#573B28',
  '#D9D6CF', '#ABA69D', '#77736C', '#4F4B48', '#35312F', '#8D7F70',
  '#F2B8A8', '#E58A78', '#CF5B4C', '#A93C36', '#7A2A2B', '#B8503A',
  '#F6D37A', '#E9B044', '#C98A2B', '#97631F', '#F3C58E', '#D98848',
  '#CBD88F', '#9DB658', '#6F8B3A', '#4C672E', '#35492A', '#7C8A5A',
  '#B9DDD0', '#7FBDAA', '#4B9080', '#2F655C', '#A9CDE0', '#6FA6C6',
  '#4478A1', '#2F5478', '#27395A', '#8C9FBE', '#CDB9E0', '#A183C1',
  '#75569A', '#4E3869', '#F0B7CF', '#D77FA4', '#AC4F7B', '#74314F',
] as const
