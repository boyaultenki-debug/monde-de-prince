// =============================================================
//  NOMS LISIBLES DES SPRITES
//  Chaque nom pointe vers un fichier du dossier "pack pixel"
//  (chemin relatif, sans ".png"). Pour ajouter un sprite :
//  1. regarde le catalogue.png du dossier, 2. ajoute une ligne ici.
//  Les planches p6 à p12 ont été traitées par outils/traiter_planche.py ;
//  les sprites collés sur la planche ont été coupés par outils/separer_bande.py.
// =============================================================

const pad2 = (n: number) => String(n).padStart(2, '0');
const pad3 = (n: number) => String(n).padStart(3, '0');

/** p1 : terrain, nature, camp, chantier (noms rLIGNE_cCOLONNE) */
const p1 = (r: number, c: number) => `p1_terrain_nature_camp/r${pad2(r)}_c${pad2(c)}`;
/** p2 : bâtiments, clôtures, extérieur, véhicules */
const p2 = (n: number) => `p2_batiments_vehicules/s${pad3(n)}`;
/** p3 : intérieur, sport, business */
const p3 = (n: number) => `p3_interieur_business/s${pad3(n)}`;
/** p4 : héros (face), tenues, PNJ, animaux, icônes */
const p4 = (n: number) => `p4_persos_animations/s${pad3(n)}`;
/** p5 : héros vue de dos + animations (déjà nommés) */
const p5 = (name: string) => `p5_vue_de_dos_animations/${name}`;
/** p6 : sols, eau, livraison, clôtures. sXXX_NN = morceau découpé par outils/separer_bande.py */
const p6 = (n: string) => `p6_sols_eau_livraison/s${n}`;
/** p7 : héros en action (creuser, brouette, lire, laptop, victoire, idée), bureaux, props de business */
const p7 = (n: number) => `p7_perso_bureaux/s${pad3(n)}`;
/** p8 : biomes plage, montagne, agricole */
const p8 = (n: string) => `p8_biomes_plage_montagne_agricole/s${n}`;
/** p9 : constructions (9 familles × 5 variantes) */
const p9 = (n: number) => `p9_constructions/s${pad3(n)}`;
/** p10 : biomes vignoble, désert, friche urbaine */
const p10 = (n: string) => `p10_biomes_vignoble_desert_friche/s${n}`;
/** p11 : plaisirs (coin feu, statues, fontaines, jardin, détente, jeux, luxe) */
const p11 = (n: string) => `p11_plaisirs/s${n}`;
/** p12 : sport */
const p12 = (n: number) => `p12_sport/s${pad3(n)}`;

export const SPRITES = {
  // ---------- p1 ligne 1 : sols naturels ----------
  grass_1: p1(1, 1),
  grass_2: p1(1, 2),
  grass_dry: p1(1, 3),
  dirt: p1(1, 4),
  dirt_spotted: p1(1, 5),
  dirt_pebbles: p1(1, 6),
  dirt_cobble: p1(1, 7),
  mud: p1(1, 8),
  stone_mossy: p1(1, 9),
  stone_gravel: p1(1, 10),
  // ---------- p1 ligne 2 : sols construits, eau ----------
  paving: p1(2, 1),
  paving_corner: p1(2, 2),
  stone_tiles: p1(2, 3),
  wood_deck: p1(2, 4),
  tile_white: p1(2, 5),
  road_straight: p1(2, 6),
  road_curve_1: p1(2, 7),
  road_curve_2: p1(2, 8),
  marble: p1(2, 9),
  pool_water: p1(2, 10),
  pond_1: p1(2, 11),
  pond_2: p1(2, 12),
  pond_3: p1(2, 13),
  pond_4: p1(2, 14),
  // ---------- p1 ligne 3 : bords de falaise, blocs de pierre ----------
  cliff_1: p1(3, 1),
  cliff_2: p1(3, 2),
  cliff_3: p1(3, 3),
  cliff_4: p1(3, 4),
  cliff_5: p1(3, 5),
  cliff_6: p1(3, 6),
  cliff_7: p1(3, 7),
  cliff_8: p1(3, 8),
  cliff_9: p1(3, 9),
  cliff_10: p1(3, 10),
  cliff_11: p1(3, 11),
  stone_block_1: p1(3, 12),
  stone_block_2: p1(3, 13),
  stone_block_3: p1(3, 14),
  stone_block_4: p1(3, 15),
  stone_block_5: p1(3, 16),
  stone_wall_corner: p1(3, 17),
  // ---------- p1 ligne 4 : arbres, buissons, fleurs, rochers ----------
  tree_pine: p1(4, 1),
  tree_pine_small: p1(4, 2),
  tree_pine_tall: p1(4, 3),
  tree_oak: p1(4, 4),
  tree_birch: p1(4, 5),
  tree_apple: p1(4, 6),
  tree_dead: p1(4, 7),
  bush_1: p1(4, 8),
  bush_2: p1(4, 9),
  flowers_white: p1(4, 10),
  flowers_white_2: p1(4, 11),
  flowers_yellow: p1(4, 12),
  flowers_pink: p1(4, 13),
  flowers_red: p1(4, 14),
  flowers_blue: p1(4, 15),
  tall_grass_1: p1(4, 16),
  tall_grass_2: p1(4, 17),
  rock_1: p1(4, 18),
  rock_2: p1(4, 19),
  rock_small: p1(4, 20),
  rock_big: p1(4, 21),
  // ---------- p1 ligne 5 : nature (suite), jardin ----------
  tree_palm: p1(5, 1),
  tree_palm_2: p1(5, 2),
  stump: p1(5, 3),
  log: p1(5, 4),
  firewood_stack: p1(5, 5),
  fern: p1(5, 6),
  mushroom: p1(5, 7),
  mushroom_small: p1(5, 8),
  boulder: p1(5, 9),
  reeds: p1(5, 10),
  lily_pads: p1(5, 11),
  lily_pads_2: p1(5, 12),
  hedge: p1(5, 13),
  hedge_corner: p1(5, 14),
  topiary: p1(5, 15),
  flowerbed: p1(5, 16),
  flowerbed_round: p1(5, 17),
  bush_blue: p1(5, 18),
  // ---------- p1 ligne 6 : camp ----------
  tent: p1(6, 1),
  sleeping_bag: p1(6, 2),
  campfire_unlit: p1(6, 3),
  campfire_lit_1: p1(6, 4),
  campfire_lit_2: p1(6, 5),
  campfire_lit_3: p1(6, 6),
  cooler: p1(6, 7),
  barrel: p1(6, 8),
  crate_1: p1(6, 9),
  crate_2: p1(6, 10),
  tarp: p1(6, 11),
  backpack: p1(6, 12),
  axe_in_stump: p1(6, 13),
  firewood_bundle: p1(6, 14),
  camp_chair: p1(6, 15),
  post: p1(6, 16),
  clothesline: p1(6, 17),
  bucket: p1(6, 18),
  // ---------- p1 ligne 7 : chantier de la cabane (même emprise) ----------
  site_stakes: p1(7, 1),
  site_slab: p1(7, 2),
  cabin_frame_1: p1(7, 3),
  cabin_frame_2: p1(7, 4),
  cabin_frame_3: p1(7, 5),
  cabin_walls: p1(7, 6),
  cabin_roof: p1(7, 7),
  cabin_finished: p1(7, 8),
  scaffold: p1(7, 9),
  lift: p1(7, 10),
  dumpster: p1(7, 11),
  // ---------- p1 ligne 8 : matériel de chantier ----------
  wheelbarrow: p1(8, 1),
  cement_mixer: p1(8, 2),
  planks: p1(8, 3),
  bricks: p1(8, 4),
  sand_pile: p1(8, 5),
  toolbox: p1(8, 6),
  ladder: p1(8, 7),
  workbench: p1(8, 8),
  small_crane: p1(8, 9),
  // (p1 lignes 9 et 10 = petits effets : fumée, étincelles, pluie, nuages,
  //  feuilles... découpés en morceaux, pas encore nommés)

  // ---------- p2 : maisons (du plus pauvre au plus riche) ----------
  house_cabin_small: p2(1),
  house_log_cabin: p2(2),
  house_cottage: p2(3),
  house_large: p2(4),
  houses_pair: p2(5), // 2 maisons dans la même image
  house_modern: p2(6),
  house_manor: p2(7),
  villa_luxury: p2(8),
  shed_greenhouse: p2(9),
  garage: p2(10),
  bungalow: p2(11),
  workshop: p2(12),
  // ---------- p2 : clôtures, murets, portails ----------
  fence_white: p2(13),
  fence_posts: p2(14),
  fence_picket: p2(15),
  fence_wood: p2(16),
  fence_gate_wood: p2(17),
  fence_wood_2: p2(18),
  fence_picket_2: p2(19),
  fence_wood_3: p2(20),
  fence_wood_long: p2(21),
  fence_plank: p2(22),
  fence_gate_plank: p2(23),
  gate_metal_small: p2(24),
  stone_wall: p2(25),
  iron_fence: p2(26),
  iron_fence_2: p2(27),
  stone_wall_curved: p2(28),
  stone_wall_2: p2(29),
  stone_wall_long: p2(30),
  stone_wall_small: p2(31),
  stone_wall_small_2: p2(32),
  iron_gate: p2(33),
  // ---------- p2 : boîtes aux lettres, éclairage ----------
  mailbox_wood: p2(34),
  mailbox_white: p2(35),
  mailbox_blue: p2(36),
  mailbox_modern: p2(37),
  gate_modern: p2(38),
  torch: p2(39),
  lamp_post_small: p2(40),
  lamp_post: p2(41),
  lamps_set: p2(42),
  house_number: p2(43),
  // ---------- p2 : éléments de maison (sols, murs, portes, fenêtres) ----------
  floor_tiles_set: p2(44), // 6 sols dans la même image
  wall_wood: p2(45),
  wall_brick: p2(46),
  wall_brick_2: p2(47),
  wall_plaster: p2(48),
  wall_plaster_2: p2(49),
  wall_concrete: p2(50),
  wall_concrete_2: p2(51),
  wall_glass: p2(52),
  door_wood: p2(53),
  door_wood_2: p2(54),
  door_white: p2(55),
  door_glass: p2(56),
  door_double: p2(57),
  window_small: p2(58),
  window: p2(59),
  window_large: p2(60),
  window_bay: p2(61),
  stairs_wood: p2(62),
  stairs_stone: p2(63),
  stairs_modern: p2(64),
  skylight: p2(65),
  // ---------- p2 : extérieur, loisirs ----------
  stone_well: p2(66),
  fireplace_brick: p2(67),
  fireplace_dark: p2(68),
  fireplace_white: p2(69),
  stone_oven: p2(70),
  bbq_outdoor_kitchen: p2(71),
  hammock: p2(72),
  patio_table_white: p2(73),
  patio_tables_wood: p2(74), // 2 tables
  pools_pair: p2(75), // 2 piscines
  pool_glass: p2(76),
  loungers_jacuzzi: p2(77),
  statue: p2(78),
  solar_panels: p2(79),
  water_tower_court: p2(80),
  basketball_court: p2(81),
  parasol: p2(82),
  firepit_stones: p2(83),
  firepit_lit: p2(84),
  raised_garden_bed: p2(85),
  // ---------- p2 : véhicules (du plus pauvre au plus riche) ----------
  bike_blue: p2(86),
  bike_purple: p2(87),
  bike_red: p2(88),
  scooter_white: p2(89),
  scooter_blue: p2(90),
  scooter_orange: p2(91),
  vans_pair: p2(92), // 2 vans
  car_small_green: p2(93),
  cars_sedan_pair: p2(94), // 2 voitures
  car_suv: p2(95),
  car_sport_red: p2(96),
  car_sport_orange: p2(97),
  car_sport_blue: p2(98),
  car_sport_black: p2(99),
  supercar_yellow: p2(100),
  supercar_purple: p2(101),
  supercar_black: p2(102),
  motorbike_red: p2(103),
  motorbike_dark: p2(104),
  jetski: p2(105),
  boat_small: p2(106),
  boat: p2(107),
  yacht_small: p2(108),
  yacht: p2(109),
  helicopter: p2(110),
  jet: p2(111),
  jet_2: p2(112),
  car_wreck_green: p2(113),
  car_wreck_red: p2(114),

  // ---------- p3 : lits (du plus pauvre au plus riche) ----------
  sleeping_mat: p3(1),
  mattress: p3(2),
  bed_single: p3(3),
  bed_simple: p3(4),
  bed_double: p3(5),
  bed_large: p3(6),
  bed_canopy: p3(7),
  hero_style_shades: p3(8),
  // ---------- p3 : bureaux et chaises ----------
  desk_crate: p3(9),
  desk_simple: p3(10),
  desk_pc: p3(11),
  desk_dual: p3(12),
  desk_triple: p3(13),
  desk_corner: p3(14),
  desk_pro: p3(15),
  hero_style_suit: p3(16),
  stool: p3(17),
  chair_white: p3(18),
  chair_wood: p3(19),
  office_chair: p3(20),
  office_chair_2: p3(21),
  gaming_chair_red: p3(22),
  gaming_chair_orange: p3(23),
  // ---------- p3 : lumières ----------
  candle: p3(24),
  bulb: p3(25),
  desk_lamp: p3(26),
  floor_lamp: p3(27),
  table_lamp: p3(28),
  chandelier: p3(29),
  // ---------- p3 : cuisines ----------
  camp_stove: p3(30),
  sink_crate: p3(31),
  kitchen_basic: p3(32),
  kitchen_white: p3(33),
  kitchen_wood: p3(34),
  kitchen_island: p3(35),
  // ---------- p3 : canapés, TV, rangements ----------
  sofa_patched: p3(36),
  sofa_red: p3(37),
  sofa_grey: p3(38),
  sofa_leather: p3(39),
  sofa_white: p3(40),
  tv_crt: p3(42),
  tv_flat: p3(43),
  tv_big: p3(44),
  projector_screen: p3(45),
  home_cinema: p3(46),
  crate_shelf: p3(47),
  shelf_small: p3(48),
  bookcase: p3(49),
  wardrobe: p3(50),
  wardrobe_walkin: p3(51),
  // ---------- p3 : tables ----------
  table_small: p3(52),
  table_long: p3(53),
  dining_4: p3(54),
  dining_6: p3(55),
  dining_8: p3(56),
  dining_marble: p3(57),
  // ---------- p3 : salle de bain ----------
  bucket_toilet: p3(58),
  toilet: p3(59), // toilettes + lavabo
  shower: p3(60),
  bathtub: p3(61),
  bath_luxury: p3(62),
  // ---------- p3 : café ----------
  coffee_jar: p3(63),
  kettle: p3(64),
  coffee_machine: p3(65),
  coffee_grinder: p3(66),
  espresso_machine: p3(67),
  coffee_bar: p3(68),
  // ---------- p3 : tapis, tableaux, plantes, déco ----------
  doormat: p3(69),
  rug_small: p3(70),
  rug_pattern: p3(71),
  rug_red: p3(72),
  rug_fur: p3(73),
  plant_tiny: p3(85),
  plant_small: p3(86),
  plant_pot: p3(87),
  plant_palm_small: p3(88),
  plant_palm: p3(89),
  plant_big: p3(90),
  books: p3(91),
  book_open: p3(92),
  trophy_gold: p3(93),
  trophy_silver: p3(94),
  trophy_bronze: p3(95),
  aquarium: p3(96),
  piano: p3(97),
  guitar: p3(98),
  keyboard: p3(99),
  speakers: p3(100),
  mirror: p3(101),
  clock_stand: p3(102),
  grandfather_clock: p3(103),
  bust: p3(108),
  statue_small: p3(109),
  gold_bars: p3(110),
  cash_stack: p3(111),
  cash_stacks: p3(112),
  safe: p3(113),
  // ---------- p3 : salle de sport ----------
  yoga_mat: p3(114),
  pullup_bar: p3(115),
  pullup_frame: p3(116),
  gym_post: p3(117),
  bench_press: p3(118),
  squat_rack: p3(119),
  cable_machine: p3(120),
  punching_bag: p3(121),
  // ---------- p3 : business ----------
  kiosk_plants: p3(122),
  poker_table: p3(123),
  market_stall: p3(124),
  shop_small: p3(125),
  shop_bakery: p3(126),
  office_small: p3(127),
  office_cutaway: p3(128),
  office_building: p3(129),
  office_tower: p3(130),
  hero_at_desk: p3(131),
  npc_at_desk: p3(132),
  meeting_table: p3(133),
  server_rack: p3(134),
  plant_office: p3(135),
  reception_desk: p3(136),
  sign_board: p3(137),
  van_white: p3(144),
  van_white_2: p3(145),
  fountain: p3(159),
  printer: p3(160),
  whiteboard: p3(161),
  corkboard: p3(162),
  filing_cabinet: p3(163),
  water_cooler: p3(164),
  vending_machine: p3(165),
  coat_rack: p3(171),
  bonsai: p3(172),

  // ---------- p4 : héros vue de face ----------
  hero_idle_front_1: p4(1),
  hero_idle_front_2: p4(2),
  hero_walk_front_1: p4(3),
  hero_walk_front_2: p4(4),
  hero_walk_front_3: p4(5),
  hero_walk_front_4: p4(6),
  hero_hammer_crate_1: p4(7), // avec caisse
  hero_hammer_up: p4(8),
  hero_hammer_crate_2: p4(9), // avec caisse
  hero_chop_stump_1: p4(10), // avec souche
  hero_chop_swing: p4(11),
  hero_axe_rest: p4(12),
  hero_chop_stump_2: p4(13), // avec souche
  hero_pullup: p4(14), // avec barre
  hero_dumbbell_1: p4(15),
  hero_dumbbell_2: p4(16),
  hero_dumbbell_3: p4(17),
  hero_laptop_1: p4(18), // assis, avec chaise
  hero_laptop_2: p4(19),
  hero_coffee_front: p4(20),
  hero_eat_1: p4(21),
  hero_eat_2: p4(22),
  hero_eat_3: p4(23),
  hero_armchair_1: p4(24),
  hero_armchair_2: p4(25),
  hero_pose_1: p4(26),
  hero_pose_2: p4(27),
  hero_cheer_1: p4(28),
  hero_cheer_2: p4(29),
  hero_jump: p4(30),
  hero_phone_1: p4(31),
  hero_phone_2: p4(32),
  hero_sleep_bed_1: p4(33),
  hero_sleep_bed_2: p4(34),
  // ---------- p4 : animaux ----------
  dog_stand: p4(99),
  dog_sit_back: p4(100),
  dog_walk_1: p4(101),
  dog_walk_2: p4(102),
  dog_walk_3: p4(103),
  dog_walk_4: p4(104),
  dog_sleep: p4(105),
  dog_run: p4(106),
  dog_bark: p4(107),
  dog_play: p4(108),
  cat_sit_1: p4(109),
  cat_sit_2: p4(110),
  cat_walk_1: p4(111),
  cat_walk_2: p4(112),
  cat_walk_3: p4(113),
  cat_walk_4: p4(114),
  cat_sleep: p4(115),
  // ---------- p4 : icônes ----------
  icon_coin: p4(141),
  icon_coins: p4(142),
  icon_gold: p4(143),
  icon_cash: p4(144),
  icon_briefcase: p4(145),
  icon_trophy: p4(146),
  icon_medal: p4(147),
  icon_star: p4(148),
  icon_arrow_up: p4(149),
  icon_lock: p4(150),
  icon_stopwatch: p4(151),
  icon_hourglass: p4(152),
  icon_tier_0: p4(153), // terrain sauvage
  icon_tier_1: p4(154), // camp
  icon_tier_2: p4(155), // cabane
  icon_tier_3: p4(156), // maison confortable
  icon_tier_4: p4(157), // entrepreneur
  icon_tier_5: p4(158), // réussite
  icon_tier_6: p4(159), // villa de luxe

  // ---------- p5 : héros vue de dos (back-right, miroir pour back-left) ----------
  hero_idle_back_1: p5('hero_idle_back_1'),
  hero_idle_back_2: p5('hero_idle_back_2'),
  hero_walk_back_1: p5('hero_walk_back_1'),
  hero_walk_back_2: p5('hero_walk_back_2'),
  hero_walk_back_3: p5('hero_walk_back_3'),
  hero_walk_back_4: p5('hero_walk_back_4'),
  hero_walk_back_5: p5('hero_walk_back_5'),
  hero_hammer_back_1: p5('hero_hammer_back_1'),
  hero_hammer_back_2: p5('hero_hammer_back_2'),
  hero_hammer_back_3: p5('hero_hammer_back_3'),
  hero_chop_back_1: p5('hero_chop_back_1'),
  hero_chop_back_2: p5('hero_chop_back_2'),
  hero_chop_back_3: p5('hero_chop_back_3'),
  hero_type_back_1: p5('hero_type_back_1'),
  hero_type_back_2: p5('hero_type_back_2'),
  hero_sleep_1: p5('hero_sleep_1'),
  hero_sleep_2: p5('hero_sleep_2'),
  hero_coffee_1: p5('hero_coffee_1'),
  hero_coffee_2: p5('hero_coffee_2'),
  hero_carry_planks_1: p5('hero_carry_planks_1'),
  hero_carry_planks_2: p5('hero_carry_planks_2'),
  hero_carry_planks_3: p5('hero_carry_planks_3'),
  hero_carry_planks_4: p5('hero_carry_planks_4'),
  hero_carry_bucket_1: p5('hero_carry_bucket_1'),
  hero_carry_bucket_2: p5('hero_carry_bucket_2'),
  hero_carry_bucket_3: p5('hero_carry_bucket_3'),
  hero_carry_bucket_4: p5('hero_carry_bucket_4'),
  hero_carry_bucket_5: p5('hero_carry_bucket_5'),

  // ---------- dossier "tuiles" (premier lot de sols) ----------
  tile_grass: 'tuiles/ground_grass',
  tile_dry_grass: 'tuiles/ground_dry_grass',
  tile_dirt: 'tuiles/ground_dirt',
  tile_cracked_dirt: 'tuiles/ground_cracked_dirt',
  tile_mud: 'tuiles/ground_mud',
  tile_sand: 'tuiles/ground_sand',
  tile_gravel: 'tuiles/ground_gravel',
  tile_paving: 'tuiles/ground_paving',

  // =============================================================
  //  p6 : sols (bande de 13 tuiles découpée), eau, livraison, clôtures
  // =============================================================
  ground_concrete: p6('001_01'),
  ground_concrete_cracked: p6('001_02'),
  ground_parquet: p6('001_03'),
  ground_pavers_grey: p6('001_04'),
  ground_pavers_red: p6('001_05'),
  ground_gravel: p6('001_06'),
  ground_tile_white: p6('001_07'),
  ground_tile_black: p6('001_08'),
  ground_grass_short: p6('001_09'), // étiquette "carrelno" sur la planche, mais c'est une herbe rase
  ground_lawn: p6('001_10'),
  ground_sand: p6('001_11'),
  ground_soil: p6('001_12'),
  ground_mud: p6('001_13'),
  water_deep: p6('002'),
  water_shallow: p6('003'),
  shore_grass: p6('004'),
  shore_dirt: p6('005'),
  truck_flatbed: p6('006'),
  truck_flatbed_car: p6('007'),
  truck_flatbed_car_2: p6('008'), // même orientation que le 007 sur la planche
  truck_cargo: p6('009'),
  truck_cargo_ramp: p6('010'),
  boat_trailer: p6('011'),
  helipad: p6('012'),
  pontoon_1: p6('013_01'),
  pontoon_2: p6('013_02'),
  pontoon_3: p6('013_03'),
  buoy: p6('014'),
  fence_x: p6('015'), // clôture le long de x (descend vers la droite de l'écran)
  fence_y: p6('016'), // clôture le long de y (monte vers la droite de l'écran)
  fence_corner: p6('017'),
  gate_closed: p6('018'),
  gate_open: p6('019'),
  fence_post: p6('020'),
  sign_for_sale: p6('021'),
  sign_sold: p6('022'),
  mailbox_red: p6('023'),

  // =============================================================
  //  p7 : héros en action (s001 = perso de référence, pas utilisé), bureaux, business
  // =============================================================
  hero_dig_1: p7(2),
  hero_dig_2: p7(3),
  hero_dig_3: p7(4),
  hero_dig_4: p7(5),
  hero_barrow_1: p7(6),
  hero_barrow_2: p7(7),
  hero_barrow_3: p7(8),
  hero_barrow_4: p7(9),
  hero_read_1: p7(10), // assis sur sa chaise, livre ouvert
  hero_read_2: p7(11),
  hero_laptop_desk_1: p7(12), // assis à son petit bureau (le bureau est dans l'image)
  hero_laptop_desk_2: p7(13),
  hero_laptop_desk_3: p7(14),
  hero_victory_1: p7(15),
  hero_victory_2: p7(16),
  hero_idea_1: p7(17),
  hero_idea_2: p7(18),
  desk_camp: p7(19), // table de camping pliante + laptop
  desk_g1: p7(20),
  desk_g2: p7(21),
  desk_2screens: p7(22),
  desk_3screens: p7(23),
  shelf_books: p7(24),
  whiteboard_stand: p7(25),
  printer_office: p7(26),
  clothes_rack: p7(27),
  parcels_pile: p7(28),
  boxes_pile: p7(29),
  camera_tripod: p7(30),
  ring_light: p7(31),
  server_tower: p7(32),
  cash_register: p7(33),
  shop_sign: p7(34),

  // ---------- icônes de l'interface (planche "Icônes pixel art en cadres") ----------
  icon_money: 'ui_icones/billet',
  icon_heart: 'ui_icones/coeur',
  icon_dumbbell: 'ui_icones/haltere',
  icon_hammer: 'ui_icones/marteau',
  icon_shovel: 'ui_icones/pelle',
  icon_t_clear: 'ui_icones/terrain_clear',
  icon_t_dig: 'ui_icones/terrain_dig',
  icon_t_fill: 'ui_icones/terrain_fill',
  icon_t_concrete: 'ui_icones/terrain_concrete',
  icon_t_parquet: 'ui_icones/terrain_parquet',
  icon_t_pavers_grey: 'ui_icones/terrain_pavers_grey',
  icon_t_pavers_red: 'ui_icones/terrain_pavers_red',
  icon_t_gravel: 'ui_icones/terrain_gravel',
  icon_t_tile_white: 'ui_icones/terrain_tile_white',
  icon_t_tile_black: 'ui_icones/terrain_tile_black',
  icon_t_lawn: 'ui_icones/terrain_lawn',
  icon_t_sand: 'ui_icones/terrain_sand',
  icon_t_plowed: 'ui_icones/terrain_plowed',

  // =============================================================
  //  p8 : plage (s001, s017, s035 = étiquettes de texte, pas utilisées)
  // =============================================================
  beach_sand: p8('002_01'),
  beach_wet: p8('002_02'),
  beach_grass: p8('002_03'),
  beach_pebbles: p8('002_04'),
  palm_straight: p8('003'),
  palm_bent: p8('004'),
  beach_umbrella: p8('005'),
  deck_chair: p8('006'),
  beach_rocks: p8('007'),
  shell: p8('008'),
  conch: p8('009'),
  fishing_net: p8('010'),
  boat_beached: p8('011'),
  rock_mossy_big: p8('012'),
  rock_grey_big: p8('013'),
  lighthouse: p8('014'),
  jetty: p8('015'),
  rowboat: p8('016'),
  // montagne : 4 blocs de roche (pas des sols plats : utilisés comme gros rochers)
  mountain_block: p8('018'),
  mountain_block_snow: p8('019'),
  mountain_block_snowy: p8('020'),
  mountain_scree: p8('021'),
  pine_snow_small: p8('022'),
  pine_snow: p8('023'),
  pine_mountain: p8('024'),
  boulder_mountain: p8('025'),
  boulder_snow: p8('026'),
  cairn: p8('027'),
  log_snow: p8('028'),
  log_big: p8('029'),
  chalet_snow: p8('030'),
  signpost: p8('031'),
  cliff_snow: p8('032'),
  fence_mountain: p8('033'),
  hut_mountain: p8('034'),
  // agricole
  ground_plowed: p8('036_01'),
  farm_crops: p8('036_02'),
  farm_wheat: p8('036_03'),
  farm_grass: p8('036_04'),
  haystack: p8('037'),
  hay_bale: p8('038'),
  barn: p8('039'),
  silo: p8('040'),
  tractor: p8('041'),
  trough: p8('042'),
  scarecrow: p8('043'),
  fence_farm: p8('044'),

  // =============================================================
  //  p9 : constructions (s021, s032, s038, s044, s045 = étiquettes)
  // =============================================================
  garage_1: p9(1),
  garage_2: p9(2),
  garage_3: p9(3),
  garage_4: p9(4),
  garage_5: p9(5),
  carport_1: p9(6),
  carport_2: p9(7),
  carport_3: p9(8),
  carport_4: p9(9),
  carport_5: p9(10),
  workshop_1: p9(11),
  workshop_2: p9(12),
  workshop_3: p9(13),
  workshop_4: p9(14),
  workshop_5: p9(15),
  greenhouse_1: p9(16),
  greenhouse_2: p9(17),
  greenhouse_3: p9(18),
  greenhouse_4: p9(19),
  greenhouse_5: p9(20),
  garden_shed_1: p9(22),
  garden_shed_2: p9(23),
  garden_shed_3: p9(24),
  garden_shed_4: p9(25),
  garden_shed_5: p9(26),
  lux_garage_1: p9(27),
  lux_garage_2: p9(28),
  lux_garage_3: p9(29),
  lux_garage_4: p9(30),
  lux_garage_5: p9(31),
  hangar_1: p9(33),
  hangar_2: p9(34),
  hangar_3: p9(35),
  hangar_4: p9(36),
  hangar_5: p9(37),
  pontoon_cabin_1: p9(39),
  pontoon_cabin_2: p9(40),
  pontoon_cabin_3: p9(41),
  pontoon_cabin_4: p9(42),
  pontoon_cabin_5: p9(43),
  beach_pavilion_1: p9(46),
  beach_pavilion_2: p9(47),
  beach_pavilion_3: p9(48),
  beach_pavilion_4: p9(49),
  beach_pavilion_5: p9(50),

  // =============================================================
  //  p10 : vignoble (s001 = étiquette)
  // =============================================================
  vine_soil: p10('002_01'),
  vine_rows: p10('002_02'),
  vine_sand: p10('002_03'),
  vine_cobble: p10('002_04'),
  vine_trellis: p10('003'),
  wine_barrel: p10('004'),
  cypress: p10('005'),
  vine_cottage_small: p10('006'),
  stone_wall_low: p10('007'),
  wine_press: p10('008'),
  grape_crate: p10('009'),
  olive_tree: p10('010'),
  stone_wall_vine: p10('011'),
  vine_cottage: p10('012'),
  well_roofed: p10('013'),
  // désert
  desert_sand: p10('014'),
  desert_red: p10('015'),
  desert_cracked: p10('016'),
  desert_red_slabs: p10('017'),
  cactus_big: p10('018'),
  cactus_mid: p10('019'),
  cactus_small: p10('020'),
  desert_rock: p10('021'),
  rock_arch: p10('022'),
  skeleton: p10('023'),
  dry_bush: p10('024'),
  desert_well: p10('025'),
  ruins: p10('026'),
  eagle_rock: p10('027'),
  adobe_house: p10('028'),
  // friche urbaine
  asphalt: p10('029_01'),
  concrete_slabs: p10('029_02'),
  concrete_weeds: p10('029_03'),
  asphalt_puddle: p10('029_04'),
  containers: p10('030'),
  squat_house: p10('031'),
  pallets: p10('032'),
  graffiti_wall: p10('033'),
  street_lamp: p10('034'),
  rusty_car: p10('035'),
  tires: p10('036'),
  chain_fence: p10('037'),
  jersey_barrier: p10('038'),
  dumpster_green: p10('039'),
  oil_drum: p10('040'),
  road_barrier: p10('041'),

  // =============================================================
  //  p11 : plaisirs (s011 et s013 étaient collés : découpés)
  // =============================================================
  firepit_ring: p11('001'),
  hammock_posts: p11('002'),
  bbq_kettle: p11('003'),
  picnic_table: p11('004'),
  statue_marble: p11('005'),
  statue_thinker: p11('006'),
  statue_horse: p11('007'),
  fountain_round: p11('008'),
  fountain_tiered: p11('009'),
  koi_pond: p11('010'),
  pergola: p11('011_01'),
  zen_garden: p11('011_02'),
  kiosk: p11('012'),
  home_cinema_outdoor: p11('013_01'),
  tiki_bar: p11('013_02'),
  mini_golf: p11('013_03'),
  foosball: p11('014'),
  arcade: p11('015'),
  billiards: p11('016'),
  lantern: p11('017'),
  arch_gold: p11('018'),
  globe_lamp: p11('019'),

  // =============================================================
  //  p12 : sport (s007 = étiquette)
  // =============================================================
  parallettes: p12(1),
  pullup_bar_outdoor: p12(2),
  gym_rings: p12(3),
  basketball_half: p12(4),
  boxing_ring: p12(5),
  ping_pong: p12(6),
  tennis_court: p12(8),
  padel_court: p12(9),
  climbing_wall: p12(10),
  kart_track: p12(11),
  mini_circuit: p12(12),
  treadmill: p12(13),
  mini_football: p12(14),
  fight_cage: p12(15),
  glass_gym: p12(16),
} satisfies Record<string, string>;

export type AssetName = keyof typeof SPRITES;

// =============================================================
//  MORCEAUX : certaines images du pack contiennent 2 objets.
//  On les sépare au chargement (composantes connexes de l'alpha),
//  de gauche à droite : 0 = celui de gauche, 1 = celui de droite.
// =============================================================
export const PARTS = {
  house_pavilion: ['houses_pair', 0],
  house_modern_2: ['houses_pair', 1],
  pool_small: ['pools_pair', 0],
  pool_large: ['pools_pair', 1],
  van_orange: ['vans_pair', 0],
  van_grey: ['vans_pair', 1],
  sedan_green: ['cars_sedan_pair', 0],
  sedan_white: ['cars_sedan_pair', 1],
} as const satisfies Record<string, readonly [AssetName, number]>;

export type PartName = keyof typeof PARTS;

/** Image fixe : un fichier du pack ou un morceau découpé. */
export type ImageName = AssetName | PartName;

/**
 * Frames de travail du héros (de face) : la caisse, la souche ou la bûche
 * dessinées avec lui sont effacées au chargement.
 */
export const PROP_FRAMES: AssetName[] = [
  'hero_hammer_crate_1',
  'hero_hammer_up',
  'hero_hammer_crate_2',
  'hero_chop_stump_1',
  'hero_chop_swing',
  'hero_axe_rest',
  'hero_chop_stump_2',
];

/** Frames retournées au chargement (s009 frappe vers la gauche, les autres vers la droite). */
export const MIRRORED_FRAMES: AssetName[] = ['hero_hammer_crate_2'];

// =============================================================
//  ANIMATIONS : une liste de frames + la durée d'une frame (ms)
// =============================================================
export interface Anim {
  frames: ImageName[];
  ms: number;
  /** index de la frame où l'outil touche (étincelles, copeaux) */
  hit?: number;
}

export const ANIMS = {
  campfire_lit: { frames: ['campfire_lit_1', 'campfire_lit_2', 'campfire_lit_3'], ms: 140 },

  // Héros. Les sprites "front" regardent vers la droite de l'écran,
  // les "back" vers le haut-droite : on fait un miroir pour aller à gauche.
  hero_idle_front: { frames: ['hero_idle_front_1', 'hero_idle_front_2'], ms: 600 },
  hero_walk_front: {
    frames: ['hero_walk_front_1', 'hero_walk_front_2', 'hero_walk_front_3', 'hero_walk_front_4'],
    ms: 130,
  },
  hero_walk_back: {
    frames: ['hero_walk_back_1', 'hero_walk_back_2', 'hero_walk_back_3', 'hero_walk_back_4', 'hero_walk_back_5'],
    ms: 130,
  },
  // martelage (p4 s007–s009) : lever, avancer, frapper
  hero_hammer: { frames: ['hero_hammer_up', 'hero_hammer_crate_1', 'hero_hammer_crate_2'], ms: 190, hit: 2 },
  // coupe (p4 s010–s013) : élan en bas, hache levée, frappe, retour
  hero_chop: { frames: ['hero_chop_swing', 'hero_chop_stump_1', 'hero_chop_stump_2', 'hero_axe_rest'], ms: 210, hit: 2 },
  hero_cheer: { frames: ['hero_cheer_1', 'hero_cheer_2'], ms: 250 },
  // p7 : terrain, bureau, réactions
  hero_dig: { frames: ['hero_dig_1', 'hero_dig_2', 'hero_dig_3', 'hero_dig_4'], ms: 220, hit: 2 },
  hero_barrow: { frames: ['hero_barrow_1', 'hero_barrow_2', 'hero_barrow_3', 'hero_barrow_4'], ms: 160 },
  hero_read: { frames: ['hero_read_1', 'hero_read_2'], ms: 900 },
  hero_laptop: { frames: ['hero_laptop_desk_1', 'hero_laptop_desk_2', 'hero_laptop_desk_3'], ms: 260 },
  hero_victory: { frames: ['hero_victory_1', 'hero_victory_2'], ms: 260 },
  hero_idea: { frames: ['hero_idea_1', 'hero_idea_2'], ms: 400 },
} satisfies Record<string, Anim>;

export type AnimName = keyof typeof ANIMS;

/** Un objet du monde affiche soit une image fixe, soit une animation. */
export type SpriteRef = ImageName | AnimName;
