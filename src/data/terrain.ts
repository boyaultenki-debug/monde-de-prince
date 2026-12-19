// =============================================================
//  TERRAIN : sols, eau, props, et coût des aménagements.
// =============================================================
import type { AssetName } from './sprites.ts';

/** Niveau d'eau d'un sol : 0 terre ferme, 1 fosse boueuse, 2 eau peu profonde, 3 eau profonde. */
export type WaterLevel = 0 | 1 | 2 | 3;

export interface Ground {
  name: string;
  /** variantes (choisies selon la case, toujours la même pour une case donnée) */
  sprites: AssetName[];
  water: WaterLevel;
}

export const GROUNDS = {
  // --- zone de départ ---
  grass: { name: 'Herbe', sprites: ['grass_1', 'grass_2', 'grass_1', 'grass_dry'], water: 0 },
  dirt: { name: 'Terre', sprites: ['dirt'], water: 0 },
  // --- sols posés par le joueur (p6) ---
  soil: { name: 'Terre', sprites: ['ground_soil'], water: 0 },
  concrete: { name: 'Béton', sprites: ['ground_concrete'], water: 0 },
  concrete_cracked: { name: 'Béton fissuré', sprites: ['ground_concrete_cracked'], water: 0 },
  parquet: { name: 'Parquet', sprites: ['ground_parquet'], water: 0 },
  pavers_grey: { name: 'Pavés gris', sprites: ['ground_pavers_grey'], water: 0 },
  pavers_red: { name: 'Pavés rouges', sprites: ['ground_pavers_red'], water: 0 },
  gravel: { name: 'Gravier', sprites: ['ground_gravel'], water: 0 },
  tile_white: { name: 'Carrelage blanc', sprites: ['ground_tile_white'], water: 0 },
  tile_black: { name: 'Carrelage noir', sprites: ['ground_tile_black'], water: 0 },
  lawn: { name: 'Pelouse', sprites: ['ground_lawn'], water: 0 },
  sand: { name: 'Sable', sprites: ['ground_sand'], water: 0 },
  plowed: { name: 'Terre labourée', sprites: ['ground_plowed'], water: 0 },
  // --- eau (creuser : terre → fosse → peu profonde → profonde) ---
  mud: { name: 'Fosse boueuse', sprites: ['ground_mud'], water: 1 },
  shallow: { name: 'Eau peu profonde', sprites: ['water_shallow'], water: 2 },
  deep: { name: 'Eau profonde', sprites: ['water_deep'], water: 3 },
  sea: { name: 'Mer', sprites: ['water_deep'], water: 3 },
  // --- biomes des parcelles ---
  farm_grass: { name: 'Pré', sprites: ['farm_grass'], water: 0 },
  farm_crops: { name: 'Potager', sprites: ['farm_crops'], water: 0 },
  farm_wheat: { name: 'Blé', sprites: ['farm_wheat'], water: 0 },
  vine_soil: { name: 'Terre de vigne', sprites: ['vine_soil'], water: 0 },
  vine_rows: { name: 'Rangs de vigne', sprites: ['vine_rows'], water: 0 },
  vine_sand: { name: 'Sol sableux', sprites: ['vine_sand'], water: 0 },
  vine_cobble: { name: 'Sol caillouteux', sprites: ['vine_cobble'], water: 0 },
  mountain_stone: { name: 'Roche moussue', sprites: ['stone_mossy'], water: 0 },
  mountain_gravel: { name: 'Éboulis', sprites: ['stone_gravel'], water: 0 },
  mountain_grass: { name: 'Herbe d’altitude', sprites: ['grass_dry'], water: 0 },
  asphalt: { name: 'Bitume', sprites: ['asphalt'], water: 0 },
  concrete_slabs: { name: 'Dalles', sprites: ['concrete_slabs'], water: 0 },
  concrete_weeds: { name: 'Dalles envahies', sprites: ['concrete_weeds'], water: 0 },
  asphalt_puddle: { name: 'Bitume mouillé', sprites: ['asphalt_puddle'], water: 0 },
  desert_sand: { name: 'Sable du désert', sprites: ['desert_sand'], water: 0 },
  desert_red: { name: 'Terre rouge', sprites: ['desert_red'], water: 0 },
  desert_cracked: { name: 'Sol craquelé', sprites: ['desert_cracked'], water: 0 },
  desert_red_slabs: { name: 'Dalles rouges', sprites: ['desert_red_slabs'], water: 0 },
  beach_sand: { name: 'Sable fin', sprites: ['beach_sand'], water: 0 },
  beach_wet: { name: 'Sable mouillé', sprites: ['beach_wet'], water: 0 },
  beach_grass: { name: 'Dune', sprites: ['beach_grass'], water: 0 },
  beach_pebbles: { name: 'Galets', sprites: ['beach_pebbles'], water: 0 },
} satisfies Record<string, Ground>;

export type GroundId = keyof typeof GROUNDS;

/** Sprites de rive (une seule orientation : le miroir donne la deuxième). */
export const SHORES = { grass: 'shore_grass', dirt: 'shore_dirt' } as const;

// ---------------- coûts ----------------

/** Abattre / retirer un prop (heures) : arbre / buisson 15 min, rocher / objet 30 min. */
export const CLEAR_HOURS = { tree: 0.25, rock: 0.5 };

/** Sols que le joueur peut poser : heures de travail + matériaux (€, payés à la validation). */
export const SOILS: Partial<Record<GroundId, { hours: number; eur: number }>> = {
  concrete: { hours: 0.1, eur: 15 },
  parquet: { hours: 0.2, eur: 40 },
  pavers_grey: { hours: 0.2, eur: 30 },
  pavers_red: { hours: 0.2, eur: 35 },
  gravel: { hours: 0.1, eur: 10 },
  tile_white: { hours: 0.25, eur: 50 },
  tile_black: { hours: 0.25, eur: 50 },
  lawn: { hours: 0.1, eur: 8 },
  sand: { hours: 0.1, eur: 12 },
  plowed: { hours: 0.1, eur: 0 },
};

/** Creuser d'un niveau (terre → fosse → peu profonde → profonde). */
export const DIG_HOURS = 0.5;
/** Assécher (eau ou fosse → terre). */
export const FILL_HOURS = 0.5;
/** Ce que devient une case asséchée. */
export const FILLED_GROUND: GroundId = 'soil';
/** Niveau d'eau minimum pour poser un objet "sur l'eau" (yacht, ponton). */
export const MIN_WATER_FOR_BOATS: WaterLevel = 2;

/** Part du temps d'une case passée à évacuer (brouette), le reste à couper / creuser. */
export const BARROW_PART = 0.25;
