// =============================================================
//  CARTE : 36 × 36 cases, 3 × 3 blocs de 12 × 12.
//  Bloc central = zone de départ. Autour : 6 parcelles à acheter
//  et 2 blocs de forêt dense (décor, jamais accessibles).
//  Chaque biome : ses sols (avec un poids) et ses props (avec un poids).
// =============================================================
import type { AssetName } from './sprites.ts';
import type { GroundId } from './terrain.ts';

export const MAP = 36;
export const BLOCK = 12;
/** Bloc de départ (en blocs). */
export const START_BLOCK = { bx: 1, by: 1 };

/** tree = abattre (0.4 h) ; rock = gros objet à retirer (0.8 h). */
export type PropKind = 'tree' | 'rock';

export interface PropDef {
  sprite: AssetName;
  kind: PropKind;
  /** agrandissement (arbres ×1.5–2, gros rochers ×1.5, petits objets ×1) */
  scale: number;
  weight: number;
}

export interface Biome {
  name: string;
  grounds: [GroundId, number][];
  props: PropDef[];
  /** part des cases qui portent un prop */
  density: number;
}

const P = (sprite: AssetName, kind: PropKind, scale: number, weight = 1): PropDef => ({ sprite, kind, scale, weight });

/** Arbres de la forêt de départ (pack p1). */
export const FOREST_PROPS: PropDef[] = [
  P('tree_pine', 'tree', 1.7, 3),
  P('tree_pine_tall', 'tree', 1.7, 2),
  P('tree_pine_small', 'tree', 1.6, 1),
  P('tree_oak', 'tree', 1.8, 2),
  P('tree_birch', 'tree', 1.7, 1),
  P('tree_apple', 'tree', 1.7, 1),
];
/** Petits props de l'intérieur de la zone de départ. */
export const MEADOW_PROPS: PropDef[] = [
  P('bush_1', 'tree', 1, 2),
  P('bush_2', 'tree', 1, 2),
  P('flowers_white', 'tree', 1),
  P('flowers_yellow', 'tree', 1),
  P('flowers_red', 'tree', 1),
  P('fern', 'tree', 1),
  P('rock_1', 'rock', 1),
  P('rock_2', 'rock', 1),
  P('rock_big', 'rock', 1.6),
  P('boulder', 'rock', 1.5),
];

export const BIOMES = {
  farm: {
    name: 'Parcelle agricole',
    grounds: [['farm_grass', 5], ['farm_crops', 2], ['farm_wheat', 2], ['plowed', 1]],
    density: 0.55,
    props: [
      P('haystack', 'rock', 1, 3), P('hay_bale', 'rock', 1, 3), P('barn', 'rock', 1, 1), P('silo', 'rock', 1, 1),
      P('tractor', 'rock', 1, 1), P('trough', 'rock', 1, 1), P('scarecrow', 'tree', 1, 2), P('fence_farm', 'tree', 1, 2),
      P('tree_oak', 'tree', 1.8, 3), P('tree_apple', 'tree', 1.7, 3), P('bush_1', 'tree', 1, 2),
    ],
  },
  vineyard: {
    name: 'Vignoble',
    grounds: [['vine_rows', 4], ['vine_soil', 3], ['vine_sand', 2], ['vine_cobble', 1]],
    density: 0.55,
    props: [
      P('vine_trellis', 'tree', 1, 6), P('wine_barrel', 'rock', 1, 2), P('cypress', 'tree', 1.5, 3), P('olive_tree', 'tree', 1.2, 3),
      P('vine_cottage_small', 'rock', 1, 1), P('vine_cottage', 'rock', 1, 1), P('stone_wall_low', 'rock', 1, 2),
      P('stone_wall_vine', 'rock', 1, 1), P('wine_press', 'rock', 1, 1), P('grape_crate', 'tree', 1, 2), P('well_roofed', 'rock', 1, 1),
    ],
  },
  mountain: {
    name: 'Montagne',
    grounds: [['mountain_grass', 4], ['mountain_stone', 3], ['mountain_gravel', 3]],
    density: 0.6,
    props: [
      P('pine_snow', 'tree', 1.4, 4), P('pine_snow_small', 'tree', 1.4, 3), P('pine_mountain', 'tree', 1.4, 4),
      P('mountain_block', 'rock', 1, 2), P('mountain_block_snow', 'rock', 1, 2), P('mountain_block_snowy', 'rock', 1, 1),
      P('mountain_scree', 'rock', 1, 2), P('boulder_mountain', 'rock', 1.2, 2), P('boulder_snow', 'rock', 1.2, 2),
      P('cairn', 'rock', 1, 1), P('log_snow', 'tree', 1, 1), P('log_big', 'tree', 1, 1), P('cliff_snow', 'rock', 1, 1),
      P('chalet_snow', 'rock', 1, 1), P('hut_mountain', 'rock', 1, 1), P('signpost', 'tree', 1, 1), P('fence_mountain', 'tree', 1, 1),
    ],
  },
  urban: {
    name: 'Friche urbaine',
    grounds: [['asphalt', 3], ['concrete_slabs', 3], ['concrete_weeds', 3], ['asphalt_puddle', 1]],
    density: 0.5,
    props: [
      P('containers', 'rock', 1, 2), P('squat_house', 'rock', 1, 1), P('pallets', 'tree', 1, 3), P('graffiti_wall', 'rock', 1, 2),
      P('street_lamp', 'tree', 1, 2), P('rusty_car', 'rock', 1, 2), P('tires', 'rock', 1, 3), P('chain_fence', 'tree', 1, 2),
      P('jersey_barrier', 'rock', 1, 2), P('dumpster_green', 'rock', 1, 2), P('oil_drum', 'rock', 1, 3), P('road_barrier', 'rock', 1, 2),
      P('bush_2', 'tree', 1, 2),
    ],
  },
  desert: {
    name: 'Désert',
    grounds: [['desert_sand', 4], ['desert_red', 2], ['desert_cracked', 3], ['desert_red_slabs', 1]],
    density: 0.45,
    props: [
      P('cactus_big', 'tree', 1, 3), P('cactus_mid', 'tree', 1, 3), P('cactus_small', 'tree', 1, 3), P('dry_bush', 'tree', 1, 3),
      P('desert_rock', 'rock', 1.2, 3), P('rock_arch', 'rock', 1, 1), P('skeleton', 'tree', 1, 1), P('desert_well', 'rock', 1, 1),
      P('ruins', 'rock', 1, 1), P('eagle_rock', 'rock', 1, 1), P('adobe_house', 'rock', 1, 1),
    ],
  },
  beach: {
    name: 'Plage',
    grounds: [['beach_sand', 5], ['beach_wet', 2], ['beach_grass', 2], ['beach_pebbles', 1]],
    density: 0.45,
    props: [
      P('palm_straight', 'tree', 1.3, 4), P('palm_bent', 'tree', 1.3, 4), P('beach_umbrella', 'tree', 1, 2), P('deck_chair', 'tree', 1, 2),
      P('beach_rocks', 'rock', 1, 2), P('rock_mossy_big', 'rock', 1, 1), P('rock_grey_big', 'rock', 1, 1), P('shell', 'tree', 1, 1),
      P('conch', 'tree', 1, 1), P('fishing_net', 'tree', 1, 1), P('boat_beached', 'rock', 1, 1), P('rowboat', 'rock', 1, 1),
      P('lighthouse', 'rock', 1, 1),
    ],
  },
} satisfies Record<string, Biome>;

export type BiomeId = keyof typeof BIOMES;

export interface Parcel {
  biome: BiomeId;
  bx: number;
  by: number;
  price: number;
  /** palier (1 à 8) à partir duquel on peut l'acheter */
  fromTier: number;
}

export const PARCELS: Parcel[] = [
  { biome: 'farm', bx: 1, by: 0, price: 3000, fromTier: 3 },
  { biome: 'vineyard', bx: 0, by: 1, price: 8000, fromTier: 4 },
  { biome: 'mountain', bx: 2, by: 1, price: 20000, fromTier: 5 },
  { biome: 'urban', bx: 1, by: 2, price: 45000, fromTier: 6 },
  { biome: 'desert', bx: 0, by: 2, price: 100000, fromTier: 7 },
  { biome: 'beach', bx: 2, by: 2, price: 250000, fromTier: 8 },
];

/** Blocs de forêt dense, décoratifs, jamais accessibles. */
export const FOREST_BLOCKS = [
  { bx: 0, by: 0 },
  { bx: 2, by: 0 },
];

/** Plage : rangées (en cases locales du bloc, axe y) qui sont de la mer, au bord de la carte. */
export const BEACH_SEA_FROM_Y = 4;
