// =============================================================
//  PROGRESSION DU MONDE : c'est le fichier à modifier pour
//  changer ce qui apparaît, où, et après combien d'heures.
//
//  Coordonnées : (x, y) en tuiles. x va vers le bas-droite de
//  l'écran, y vers le bas-gauche. La parcelle de départ va de
//  0 à 13 dans les deux sens.
// =============================================================
import type { AssetName, SpriteRef } from '../assets';

// ---------- Niveaux de richesse ----------
export interface Tier {
  name: string;
  icon: AssetName;
}

export const TIERS: Tier[] = [
  { name: 'T0 · Terrain sauvage', icon: 'icon_tier_0' },
  { name: 'T1 · Camp', icon: 'icon_tier_1' },
  { name: 'T2 · Cabane', icon: 'icon_tier_2' },
  { name: 'T3 · Maison confortable', icon: 'icon_tier_3' },
  { name: 'T4 · Entrepreneur', icon: 'icon_tier_4' },
  { name: 'T5 · Réussite', icon: 'icon_tier_5' },
  { name: 'T6 · Villa de luxe', icon: 'icon_tier_6' },
];

// ---------- Emplacements ----------
// Chaque objet a une place fixe. Une chaîne d'upgrade = la même place
// qui change de sprite (ex : chantier → cabane → maison → villa).
// `clear` = rayon (en tuiles) où les arbres et buissons sont enlevés.
export interface Slot {
  x: number;
  y: number;
  clear?: number;
}

export const SLOTS = {
  // camp
  tent: { x: 3, y: 7.5 },
  bag: { x: 2.8, y: 8.9 },
  fire: { x: 5, y: 8.3 },
  crate_1: { x: 6.2, y: 7.4 },
  crate_2: { x: 6.9, y: 7.9 },
  barrel: { x: 3.8, y: 6.3 },
  cooler: { x: 5.9, y: 9.3 },
  axe: { x: 7, y: 9.2 },
  backpack: { x: 1.9, y: 8.1 },
  chair: { x: 4.4, y: 9.6 },
  // maison (le chantier, puis la cabane, puis la maison... même emprise)
  home: { x: 8, y: 5, clear: 2.6 },
  planks: { x: 5.8, y: 6.6 },
  sand: { x: 10.1, y: 6.7 },
  wheelbarrow: { x: 10.4, y: 4.2 },
  toolbox: { x: 5.7, y: 4.1 },
  ladder: { x: 7.8, y: 7 },
} satisfies Record<string, Slot>;

export type SlotId = keyof typeof SLOTS;

// ---------- Paliers ----------
export interface Stage {
  /** heures de travail cumulées */
  h: number;
  /** phrase affichée dans le panneau */
  text: string;
  /** nom d'un grand palier (affiché dans l'écran de statut) */
  major?: string;
  /** nouveau niveau de richesse (index dans TIERS) */
  tier?: number;
  /** emplacements qui changent : un sprite, ou null pour enlever l'objet */
  set?: Partial<Record<SlotId, SpriteRef | null>>;
}

export const STAGES: Stage[] = [
  {
    h: 0,
    tier: 0,
    text: "Il n'a rien. Une tente, un sac de couchage.",
    set: { tent: 'tent', bag: 'sleeping_bag', fire: 'campfire_unlit' },
  },
  { h: 0.25, text: 'Premier feu de camp.', set: { fire: 'campfire_lit' } },
  {
    h: 1,
    text: 'Il rassemble des caisses, un baril, une glacière.',
    set: { crate_1: 'crate_1', crate_2: 'crate_2', barrel: 'barrel', cooler: 'cooler', backpack: 'backpack' },
  },
  {
    h: 2,
    text: 'Il marque le terrain de la future maison.',
    set: { home: 'site_stakes', axe: 'axe_in_stump', chair: 'camp_chair' },
  },
  { h: 4, text: 'Fondations coulées.', set: { home: 'site_slab', planks: 'planks', sand: 'sand_pile' } },
  {
    h: 6,
    text: 'La charpente commence.',
    set: { home: 'cabin_frame_1', wheelbarrow: 'wheelbarrow', toolbox: 'toolbox' },
  },
  { h: 7, text: 'La charpente monte.', set: { home: 'cabin_frame_2' } },
  { h: 8, text: 'La charpente est finie.', set: { home: 'cabin_frame_3', ladder: 'ladder' } },
  { h: 9, text: 'Les murs sont posés.', set: { home: 'cabin_walls' } },
  { h: 9.5, text: 'Le toit se pose.', set: { home: 'cabin_roof' } },
  {
    h: 10,
    major: 'Maison',
    tier: 2,
    text: 'La cabane est finie !',
    set: {
      home: 'cabin_finished',
      tent: null,
      bag: null,
      planks: null,
      sand: null,
      wheelbarrow: null,
      toolbox: null,
      ladder: null,
    },
  },
];

// ---------- Agrandissement de la parcelle ----------
// [heures, nombre de tuiles ajoutées de chaque côté]
export const PLOT_GROWTH: [number, number][] = [[0, 0]];

// ---------- Sols posés par-dessus l'herbe ----------
export interface GroundPatch {
  h: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  tile: AssetName;
}
export const GROUND_PATCHES: GroundPatch[] = [];

// ---------- Points d'intérêt du héros ----------
// Quand le minuteur tourne, le héros va de l'un à l'autre et y fait une action.
export type Action = 'idle' | 'chop' | 'hammer' | 'dumbbell' | 'laptop' | 'coffee';

export interface Poi {
  x: number;
  y: number;
  from: number;
  until?: number;
  action: Action;
}

export const POIS: Poi[] = [
  { x: 6.5, y: 6.7, from: 0, action: 'idle' },
  { x: 9.8, y: 6.4, from: 0, action: 'idle' },
  { x: 7.5, y: 7.2, from: 0, action: 'idle' },
  { x: 4.6, y: 9.8, from: 0, action: 'idle' },
  { x: 3, y: 5, from: 0, action: 'idle' },
];

/** Où le héros va se reposer quand le minuteur est arrêté. */
export const REST_SPOT = { x: 4.9, y: 9.7 };
