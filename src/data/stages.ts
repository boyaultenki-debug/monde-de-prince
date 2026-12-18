// =============================================================
//  PROGRESSION DU MONDE : c'est le fichier à modifier pour
//  changer ce qui apparaît, où, et après combien d'heures.
//
//  Coordonnées : (x, y) en tuiles. x augmente vers le bas-droite
//  de l'écran, y vers le bas-gauche. La parcelle de départ va de
//  0 à 13 ; elle s'agrandit de chaque côté (voir PLOT_GROWTH),
//  jusqu'à -9 … 22 à la fin.
//
//  Astuce : ouvre le jeu avec ?debug&h=120 pour voir le monde à 120 h.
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
// `clear` = rayon (en tuiles) où les arbres et buissons sont enlevés
// (0.9 par défaut).
export interface Slot {
  x: number;
  y: number;
  clear?: number;
}

export const SLOTS = {
  // --- camp ---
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
  bucket: { x: 6.1, y: 10.3 },
  firewood: { x: 2.4, y: 10.4 },
  clothesline: { x: 7.3, y: 10.9 },
  // --- maison : chantier → cabane → maison → villa (même emprise) ---
  home: { x: 8, y: 5, clear: 2.6 },
  planks: { x: 5.8, y: 6.6 },
  sand: { x: 10.1, y: 6.7 },
  wheelbarrow: { x: 10.4, y: 4.2 },
  toolbox: { x: 5.7, y: 4.1 },
  ladder: { x: 7.8, y: 7 },
  mixer: { x: 11.1, y: 5.6 },
  workbench: { x: 5.4, y: 5.4 },
  // --- jardin et terrasse ---
  mailbox: { x: 10.3, y: 7.9 },
  garden_bed: { x: 11.8, y: 2.4, clear: 1.3 },
  woodpile: { x: 5.2, y: 3.2 },
  lamp_1: { x: 9.3, y: 8.8 },
  hammock: { x: 2.3, y: 4.2, clear: 1.2 },
  patio: { x: 11.4, y: 4.9, clear: 1.2 },
  parasol: { x: 12.6, y: 5.8 },
  oven: { x: 13.2, y: 3.6 },
  flowers_front: { x: 9.6, y: 6.9 },
  solar: { x: 12.9, y: 1.2, clear: 1.3 },
  shed: { x: 3, y: 1.6, clear: 1.8 },
  orchard_1: { x: 12.9, y: 7.5 },
  orchard_2: { x: 13.8, y: 6.7 },
  // --- salle de sport en plein air ---
  gym_pullup: { x: 0.2, y: 5.2, clear: 1.3 },
  gym_bench: { x: 0.5, y: 7.2, clear: 1.3 },
  gym_bag: { x: -0.4, y: 3.7 },
  gym_rack: { x: -1, y: 6.4, clear: 1.2 },
  // --- business : stand → boutique → tour ---
  biz: { x: 8, y: -1, clear: 2.2 },
  biz_sign: { x: 10.2, y: 0.3 },
  biz_2: { x: 14, y: -3, clear: 2.4 },
  // --- parking : une voiture environ toutes les 50 h ---
  bike: { x: 10.7, y: 6.5 },
  car_a: { x: 10.5, y: 9.5, clear: 1.2 },
  car_b: { x: 12.5, y: 9.5, clear: 1.2 },
  car_c: { x: 10.5, y: 11.5, clear: 1.2 },
  car_e: { x: 12.5, y: 11.5, clear: 1.2 },
  car_f: { x: 14.5, y: 9.5, clear: 1.2 },
  car_g: { x: 14.5, y: 11.5, clear: 1.2 },
  car_h: { x: 10.5, y: 13.5, clear: 1.2 },
  car_i: { x: 12.5, y: 13.5, clear: 1.2 },
  car_j: { x: 16.5, y: 9.5, clear: 1.2 },
  car_k: { x: 14.5, y: 13.5, clear: 1.2 },
  car_l: { x: 16.5, y: 11.5, clear: 1.2 },
  car_m: { x: 16.5, y: 13.5, clear: 1.2 },
  car_n: { x: 18.2, y: 10.6, clear: 1.2 },
  helicopter: { x: -4.5, y: 15, clear: 2 },
  jet: { x: 17.5, y: -4.5, clear: 2.2 },
  // --- loisirs et luxe ---
  lamp_2: { x: 9.3, y: 12.6 },
  lamp_3: { x: 9.6, y: -2 },
  basket: { x: -1, y: 11.5, clear: 1.8 },
  fountain: { x: 5.6, y: 12.4 },
  statue: { x: 3.2, y: 13.6 },
  tennis: { x: -4, y: 1, clear: 2.2 },
  jacuzzi: { x: 15, y: 3.4, clear: 1.6 },
  flowers_round: { x: 7.3, y: 13.4 },
  palm_1: { x: 6.2, y: 9.9 },
  palm_2: { x: 3.4, y: 3.4 },
  topiary_1: { x: 11.4, y: 7.2 },
  topiary_2: { x: 6.6, y: 3 },
  pool: { x: 16.6, y: 5.4, clear: 1.6 },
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
  // ===== T0 · Terrain sauvage =====
  {
    h: 0,
    tier: 0,
    text: "Il n'a rien. Une tente, un sac de couchage.",
    set: { tent: 'tent', bag: 'sleeping_bag', fire: 'campfire_unlit' },
  },
  { h: 0.2, text: 'Premier feu de camp.', set: { fire: 'campfire_lit' } }, // 12 minutes
  { h: 0.5, text: 'Il retrouve son vieux sac à dos.', set: { backpack: 'backpack' } },

  // ===== T1 · Camp =====
  {
    h: 1,
    tier: 1,
    text: 'Il rassemble des caisses, un baril, une glacière.',
    set: { crate_1: 'crate_1', crate_2: 'crate_2', barrel: 'barrel', cooler: 'cooler' },
  },
  { h: 1.5, text: "Un seau pour aller chercher de l'eau.", set: { bucket: 'bucket' } },
  {
    h: 2,
    text: 'Il marque le terrain de la future maison.',
    set: { home: 'site_stakes', axe: 'axe_in_stump', chair: 'camp_chair' },
  },
  { h: 3, text: 'Il coupe du bois pour le feu.', set: { firewood: 'firewood_bundle' } },
  { h: 4, text: 'Fondations coulées.', set: { home: 'site_slab', planks: 'planks', sand: 'sand_pile' } },
  { h: 5, text: 'La bétonnière tourne.', set: { mixer: 'cement_mixer' } },
  {
    h: 6,
    text: 'La charpente commence.',
    set: { home: 'cabin_frame_1', wheelbarrow: 'wheelbarrow', toolbox: 'toolbox' },
  },
  { h: 7, text: 'La charpente monte. Un établi pour scier.', set: { home: 'cabin_frame_2', workbench: 'workbench' } },
  { h: 8, text: 'La charpente est finie.', set: { home: 'cabin_frame_3', ladder: 'ladder' } },
  { h: 9, text: 'Les murs sont posés.', set: { home: 'cabin_walls' } },
  { h: 9.5, text: 'Le toit se pose.', set: { home: 'cabin_roof' } },

  // ===== T2 · Cabane =====
  {
    h: 10,
    major: 'Maison',
    tier: 2,
    text: 'La cabane est finie ! Le terrain s’agrandit.',
    set: {
      home: 'cabin_finished',
      tent: null,
      bag: null,
      planks: null,
      sand: null,
      wheelbarrow: null,
      toolbox: null,
      ladder: null,
      mixer: null,
      workbench: null,
    },
  },
  { h: 12, text: 'Une corde à linge.', set: { clothesline: 'clothesline' } },
  { h: 15, text: 'Une boîte aux lettres : il a une adresse !', set: { mailbox: 'mailbox_wood' } },
  { h: 18, text: "Du bois rangé pour l'hiver.", set: { woodpile: 'firewood_stack' } },
  { h: 20, text: 'Un potager.', set: { garden_bed: 'raised_garden_bed' } },
  { h: 25, text: 'Un vélo !', set: { bike: 'bike_blue' } },
  { h: 30, text: 'Un lampadaire pour les soirées.', set: { lamp_1: 'lamp_post' } },
  { h: 35, text: 'Un hamac pour les pauses.', set: { hammock: 'hammock' } },

  // ===== T3 · Maison confortable =====
  {
    h: 40,
    major: 'Meubles',
    tier: 3,
    text: 'Une vraie maison, meublée, avec une terrasse.',
    set: { home: 'house_cottage', patio: 'patio_table_white', fire: 'firepit_lit', crate_1: null, crate_2: null },
  },
  { h: 45, text: 'Un parasol sur la terrasse.', set: { parasol: 'parasol' } },
  { h: 50, text: 'Une vieille voiture à retaper.', set: { car_a: 'car_wreck_green' } },
  { h: 55, text: 'Un chien le rejoint !' }, // voir PETS plus bas
  { h: 60, text: 'Un four à bois pour les pizzas.', set: { oven: 'stone_oven' } },
  { h: 65, text: 'Des fleurs devant la maison.', set: { flowers_front: 'flowerbed' } },
  { h: 70, text: 'Des panneaux solaires.', set: { solar: 'solar_panels' } },
  { h: 75, text: 'Un scooter.', set: { car_b: 'scooter_orange', bike: null } },
  { h: 80, text: 'Une serre et un abri de jardin.', set: { shed: 'shed_greenhouse' } },
  { h: 90, text: 'Il plante un petit verger.', set: { orchard_1: 'tree_apple', orchard_2: 'tree_apple' } },

  // ===== Entraînement =====
  {
    h: 100,
    major: 'Entraînement',
    text: "La voiture roule enfin ! Il s'entraîne tous les jours.",
    set: { car_a: 'car_small_green', gym_pullup: 'pullup_frame' },
  },
  { h: 110, text: 'Un banc de musculation.', set: { gym_bench: 'bench_press' } },
  { h: 120, text: "Un chat s'installe." },
  { h: 130, text: 'Un sac de frappe.', set: { gym_bag: 'punching_bag' } },
  { h: 150, text: 'Un stand au marché : ses premiers clients !', set: { biz: 'market_stall' } },
  { h: 160, text: 'Une cage à squat.', set: { gym_rack: 'squat_rack' } },
  { h: 175, text: 'Une moto.', set: { car_c: 'motorbike_red' } },
  { h: 190, text: 'Une enseigne pour attirer les clients.', set: { biz_sign: 'sign_board' } },

  // ===== T4 · Entrepreneur =====
  {
    h: 200,
    major: 'Premier business',
    tier: 4,
    text: 'Il ouvre sa boutique ! Grande maison et camionnette.',
    set: { biz: 'shop_small', home: 'house_large', car_e: 'van_white' },
  },
  { h: 225, text: "Des lampadaires dans l'allée.", set: { lamp_2: 'lamp_post' } },
  { h: 250, text: 'Un SUV.', set: { car_f: 'car_suv' } },
  { h: 275, text: 'Un terrain de basket.', set: { basket: 'basketball_court' } },
  { h: 300, text: 'La boutique s’agrandit. Une voiture de sport !', set: { biz: 'shop_bakery', car_g: 'car_sport_red' } },
  { h: 325, text: 'Il creuse une mare.' }, // voir GROUND_PATCHES
  { h: 350, text: 'Une sportive bleue.', set: { car_h: 'car_sport_blue' } },
  { h: 400, text: 'Une fontaine et une sportive noire.', set: { fountain: 'fountain', car_i: 'car_sport_black' } },
  { h: 425, text: 'Une statue dans le jardin.', set: { statue: 'statue' } },

  // ===== T5 · Réussite =====
  {
    h: 450,
    major: 'Expansion',
    tier: 5,
    text: 'Il achète le terrain voisin et ouvre des bureaux.',
    set: { biz_2: 'office_small', home: 'house_modern', car_j: 'supercar_yellow' },
  },
  { h: 475, text: 'Des palmiers.', set: { palm_1: 'tree_palm', palm_2: 'tree_palm_2' } },
  { h: 500, text: 'Un court de tennis et une supercar violette.', set: { tennis: 'water_tower_court', car_k: 'supercar_purple' } },
  { h: 525, text: 'Des massifs de fleurs.', set: { flowers_round: 'flowerbed_round' } },
  { h: 550, text: 'Un jacuzzi et une sportive orange.', set: { jacuzzi: 'loungers_jacuzzi', car_l: 'car_sport_orange' } },
  { h: 575, text: 'Des arbustes taillés.', set: { topiary_1: 'topiary', topiary_2: 'topiary' } },
  {
    h: 600,
    text: 'Les bureaux deviennent un immeuble. Une supercar noire.',
    set: { biz_2: 'office_building', car_m: 'supercar_black' },
  },
  { h: 625, text: 'Un lampadaire devant la boutique.', set: { lamp_3: 'lamp_post' } },
  { h: 650, text: 'Une grosse moto.', set: { car_n: 'motorbike_dark' } },
  { h: 700, text: 'Un hélicoptère !', set: { helicopter: 'helicopter' } },
  { h: 725, text: 'Une piscine de verre.', set: { pool: 'pool_glass' } },
  { h: 750, text: 'La boutique devient une tour de bureaux.', set: { biz: 'office_tower', biz_sign: null } },
  { h: 780, text: 'Un jet privé.', set: { jet: 'jet' } },

  // ===== T6 · Villa de luxe =====
  {
    h: 800,
    major: 'Villa de luxe',
    tier: 6,
    text: 'La villa de luxe est finie. Il a réussi !',
    set: { home: 'villa_luxury' },
  },
];

// ---------- Agrandissement de la parcelle ----------
// [heures, nombre de tuiles ajoutées de chaque côté]
export const PLOT_GROWTH: [number, number][] = [
  [0, 0], // 14 x 14
  [10, 1], // 16 x 16
  [40, 2],
  [100, 3],
  [200, 5],
  [450, 7],
  [800, 9], // 32 x 32
];

// ---------- Sols posés par-dessus l'herbe ----------
// Un rectangle de tuiles (x0..x1, y0..y1 inclus) qui change de sol à partir de h heures.
export interface GroundPatch {
  h: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  tile: AssetName;
}
export const GROUND_PATCHES: GroundPatch[] = [
  { h: 40, x0: 11, y0: 4, x1: 12, y1: 5, tile: 'wood_deck' }, // terrasse
  { h: 50, x0: 10, y0: 9, x1: 11, y1: 10, tile: 'dirt_pebbles' }, // allée en gravier
  { h: 200, x0: 10, y0: 9, x1: 15, y1: 14, tile: 'paving' }, // parking
  { h: 325, x0: 1, y0: 12, x1: 1, y1: 12, tile: 'pond_2' }, // mare
  { h: 450, x0: 10, y0: 9, x1: 17, y1: 14, tile: 'paving' }, // grand parking
];

// ---------- Animaux ----------
export const PETS: { kind: 'dog' | 'cat'; from: number }[] = [
  { kind: 'dog', from: 55 },
  { kind: 'cat', from: 120 },
];

// ---------- Points d'intérêt du héros ----------
// Quand le minuteur tourne, le héros va de l'un à l'autre et y fait une action.
// `face` : de quel côté il regarde en arrivant (par défaut : celui de sa marche).
export type Action = 'idle' | 'chop' | 'hammer' | 'dumbbell' | 'laptop' | 'coffee';

export interface Poi {
  x: number;
  y: number;
  from: number;
  until?: number;
  action: Action;
  face?: 'left' | 'right';
}

export const POIS: Poi[] = [
  // chantier de la cabane
  { x: 6.5, y: 6.7, from: 2, until: 10, action: 'hammer', face: 'right' },
  { x: 9.8, y: 6.4, from: 2, until: 10, action: 'hammer', face: 'left' },
  { x: 7.5, y: 7.2, from: 2, until: 10, action: 'hammer', face: 'right' },
  // pause café au camp
  { x: 4.6, y: 9.8, from: 0, action: 'coffee' },
  // petits travaux à la maison
  { x: 9.6, y: 7.2, from: 10, action: 'hammer', face: 'left' },
  // il retape la vieille voiture
  { x: 11.2, y: 10.6, from: 50, until: 100, action: 'hammer', face: 'left' },
  // salle de sport
  { x: 1.3, y: 6.2, from: 100, action: 'dumbbell' },
  // business
  { x: 9.4, y: 0.8, from: 150, action: 'laptop' },
  { x: 15.4, y: -1.2, from: 450, action: 'laptop' },
];
// En plus : il va couper du bois à la lisière de la forêt (calculé dans hero.ts).

/** Où le héros va se reposer quand le minuteur est arrêté. */
export const REST_SPOT = { x: 4.9, y: 9.7 };
