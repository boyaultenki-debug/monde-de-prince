// =============================================================
//  CATALOGUE DES OBJETS À POSER (constructions, plaisirs, sport, déco)
//  C'est ici qu'on règle la TAILLE de chaque objet :
//   - fw × fh = empreinte au sol en tuiles (x × y)
//   - px = largeur du sprite à l'écran, en pixels pixel-art (avant zoom)
//  Repères : une tuile = 64 px de large, le perso = 64 px de haut, un baril ≈ 27 px.
//  Règle des bâtiments : px = k × 64 × 0.92 avec k = taille de l'empreinte (helper K).
//  Véhicules : largeur cible en px (pas d'empreinte k×k), empreinte ~1×2 tuiles.
// =============================================================
import type { ImageName } from './sprites.ts';

export type Delivery = 'truck_car' | 'truck_cargo' | 'boat' | 'air';

export interface Item {
  name: string;
  sprite: ImageName;
  fw: number;
  fh: number;
  px: number;
  desc: string;
  /** se pose uniquement sur l'eau (yachts, ponton) */
  water?: boolean;
  /** comment l'objet arrive quand on l'achète */
  delivery?: Delivery;
}

/** Largeur d'un bâtiment carré de k × k tuiles. */
export const FILL = 0.92;
const K = (k: number) => ({ fw: k, fh: k, px: Math.round(k * 64 * FILL) });
/** Empreinte rectangulaire + largeur en px. */
const R = (fw: number, fh: number, px: number) => ({ fw, fh, px });

const RAW = {
  // ---------------- T1 · Un toit ----------------
  shelter_wood: { name: 'Abri de bois', sprite: 'workshop', ...K(2), desc: 'Quatre poteaux et un toit.' },
  shed_planks: { name: 'Cabanon', sprite: 'house_cabin_small', ...K(2), desc: 'Une petite cabane de planches.' },
  chalet_blue: { name: 'Chalet bleu', sprite: 'bungalow', ...K(3), desc: 'Murs clairs, toit bleu.' },
  log_cabin: { name: 'Cabane en rondins', sprite: 'house_log_cabin', ...K(3), desc: 'Des rondins empilés à la main.' },
  cottage: { name: 'Maisonnette', sprite: 'house_cottage', ...K(3), desc: 'Toit rouge et perron.' },
  hammock: { name: 'Hamac', sprite: 'hammock_posts', ...R(2, 1, 84), desc: 'Pour la sieste.', delivery: 'truck_cargo' },
  bbq: { name: 'Barbecue', sprite: 'bbq_kettle', ...R(1, 1, 34), desc: 'Grillades du dimanche.', delivery: 'truck_cargo' },
  picnic: { name: 'Table de pique-nique', sprite: 'picnic_table', ...R(2, 1, 74), desc: 'Six places au soleil.', delivery: 'truck_cargo' },
  parallettes: { name: 'Parallettes', sprite: 'parallettes', ...R(1, 1, 58), desc: 'Dips et pompes.' },
  pullup_outdoor: { name: 'Barre de traction', sprite: 'pullup_bar_outdoor', ...R(2, 1, 64), desc: 'Le dos et les bras.' },
  rings: { name: 'Anneaux', sprite: 'gym_rings', ...R(2, 1, 64), desc: 'Gainage et force.' },

  // ---------------- T2 · Premières roues ----------------
  garage_white: { name: 'Garage blanc', sprite: 'garage_1', ...K(2), desc: 'Une porte, une voiture.' },
  garage_double: { name: 'Garage double', sprite: 'garage_2', ...K(3), desc: 'Deux portes et un atelier.' },
  garage_wood: { name: 'Garage en bois', sprite: 'garage_3', ...K(2), desc: 'Bardage clair, toit sombre.' },
  garage_brick: { name: 'Garage en brique', sprite: 'garage_4', ...K(2), desc: 'Solide et classique.' },
  garage_modern: { name: 'Garage moderne', sprite: 'garage_5', ...K(2), desc: 'Toit plat, baie vitrée.' },
  scooter: { name: 'Scooter', sprite: 'scooter_white', ...R(1, 1, 40), desc: 'Pour aller en ville.', delivery: 'truck_car' },
  van: { name: 'Fourgon', sprite: 'van_orange', ...R(1, 2, 112), desc: 'Il transporte tout.', delivery: 'truck_car' },
  city_car: { name: 'Citadine', sprite: 'car_small_green', ...R(1, 2, 92), desc: 'Facile à garer.', delivery: 'truck_car' },
  sedan: { name: 'Berline blanche', sprite: 'sedan_white', ...R(1, 2, 100), desc: 'Pour les longs trajets.', delivery: 'truck_car' },
  suv: { name: 'SUV', sprite: 'car_suv', ...R(1, 2, 108), desc: 'Il passe partout.', delivery: 'truck_car' },
  bench: { name: 'Banc de musculation', sprite: 'bench_press', ...R(2, 1, 80), desc: 'Développé couché.' },
  squat_rack: { name: 'Rack à squat', sprite: 'squat_rack', ...R(2, 2, 80), desc: 'Les jambes.' },
  treadmill: { name: 'Tapis roulant', sprite: 'treadmill', ...R(1, 2, 70), desc: 'Courir sous la pluie.' },

  // ---------------- T3 ----------------
  workshop_wood: { name: 'Atelier en bois', sprite: 'workshop_5', ...R(3, 3, 160), desc: 'Établi et fenêtres de toit.' },
  workshop_big: { name: 'Grand atelier', sprite: 'workshop_2', ...R(3, 3, 172), desc: 'Deux travées ouvertes.' },
  greenhouse_round: { name: 'Serre tunnel', sprite: 'greenhouse_2', ...R(3, 3, 150), desc: 'Tomates toute l’année.' },
  greenhouse_brick: { name: 'Serre sur muret', sprite: 'greenhouse_5', ...R(3, 3, 150), desc: 'Verre et brique.' },
  shed_green: { name: 'Abri de jardin vert', sprite: 'garden_shed_3', ...R(2, 2, 90), desc: 'Pour les outils.' },
  statue_marble: { name: 'Statue de marbre', sprite: 'statue_marble', ...R(1, 1, 38), desc: 'Classique.', delivery: 'truck_cargo' },
  statue_thinker: { name: 'Penseur vert', sprite: 'statue_thinker', ...R(1, 1, 44), desc: 'Il réfléchit pour toi.', delivery: 'truck_cargo' },
  statue_horse: { name: 'Cheval cabré', sprite: 'statue_horse', ...R(1, 1, 48), desc: 'Fier et blanc.', delivery: 'truck_cargo' },
  basketball: { name: 'Panier de basket', sprite: 'basketball_half', ...R(3, 3, 150), desc: 'Demi-terrain.' },
  boxing_ring: { name: 'Ring de boxe', sprite: 'boxing_ring', ...R(3, 3, 150), desc: 'Gants et cordes.' },
  ping_pong: { name: 'Ping-pong', sprite: 'ping_pong', ...R(2, 2, 92), desc: 'Table d’extérieur.' },

  // ---------------- T4 · Premier business ----------------
  market_stall: { name: 'Stand de marché', sprite: 'market_stall', ...R(2, 2, 110), desc: 'Un stand sous un auvent.' },
  shop: { name: 'Boutique', sprite: 'shop_small', ...K(3), desc: 'Petite boutique de quartier.' },
  shop_sign: { name: 'Boutique à enseigne', sprite: 'shop_bakery', ...K(3), desc: 'Vitrine et enseigne.' },
  web_agency: { name: 'Agence web', sprite: 'office_small', ...K(3), desc: 'Bureaux pour une équipe.' },
  office_building: { name: 'Immeuble de bureaux', sprite: 'office_building', ...K(4), desc: 'Trois étages à ton nom.' },
  fountain_round: { name: 'Fontaine ronde', sprite: 'fountain_round', ...R(2, 2, 96), desc: 'Un jet d’eau.', delivery: 'truck_cargo' },
  fountain_tiered: { name: 'Fontaine à étages', sprite: 'fountain_tiered', ...R(2, 2, 88), desc: 'Trois vasques.', delivery: 'truck_cargo' },
  koi_pond: { name: 'Bassin koï', sprite: 'koi_pond', ...R(3, 2, 130), desc: 'Carpes et nénuphars.', delivery: 'truck_cargo' },
  tennis: { name: 'Court de tennis', sprite: 'tennis_court', ...R(4, 4, 220), desc: 'Terre battue.' },
  padel: { name: 'Padel', sprite: 'padel_court', ...R(4, 3, 200), desc: 'Court vitré.' },
  climbing: { name: 'Mur d’escalade', sprite: 'climbing_wall', ...R(2, 1, 88), desc: 'Prises et tapis.' },

  // ---------------- T5 · Chez soi ----------------
  pavilion: { name: 'Pavillon', sprite: 'house_pavilion', ...K(3), desc: 'Simple et bien à toi.' },
  family_house: { name: 'Maison familiale', sprite: 'house_large', ...K(4), desc: 'Grande maison avec véranda.' },
  modern_house: { name: 'Maison moderne', sprite: 'house_modern', ...K(4), desc: 'Grandes baies vitrées.' },
  manor: { name: 'Manoir', sprite: 'house_manor', ...K(5), desc: 'Tourelles et perron.' },
  villa: { name: 'Villa', sprite: 'villa_luxury', ...K(6), desc: 'Terrasses et piscine.' },
  pergola: { name: 'Pergola', sprite: 'pergola', ...R(3, 3, 140), desc: 'Vigne vierge et ombre.', delivery: 'truck_cargo' },
  zen_garden: { name: 'Jardin zen', sprite: 'zen_garden', ...R(3, 3, 140), desc: 'Sable ratissé.', delivery: 'truck_cargo' },
  kiosk: { name: 'Kiosque', sprite: 'kiosk', ...R(3, 3, 130), desc: 'Pour lire au calme.', delivery: 'truck_cargo' },
  home_gym: { name: 'Salle de sport', sprite: 'cable_machine', ...K(3), desc: 'Poulies, poids, tout.' },
  running_track: { name: 'Piste de running', sprite: 'poker_table', ...R(5, 3, 230), desc: 'Un anneau pour courir.' },
  glass_gym: { name: 'Salle vitrée de luxe', sprite: 'glass_gym', ...R(4, 4, 230), desc: 'Vue sur le jardin.' },

  // ---------------- T6 · Loisirs ----------------
  pool: { name: 'Piscine', sprite: 'pool_small', ...R(3, 2, 140), desc: 'Pour se rafraîchir.' },
  pool_big: { name: 'Grande piscine', sprite: 'pool_large', ...R(4, 3, 200), desc: 'Pour faire des longueurs.' },
  pool_infinity: { name: 'Piscine à débordement', sprite: 'pool_glass', ...K(3), desc: 'Parois de verre.' },
  spa: { name: 'Espace détente', sprite: 'loungers_jacuzzi', ...R(4, 2, 170), desc: 'Transats et jacuzzi.' },
  summer_kitchen: { name: 'Cuisine d’été', sprite: 'bbq_outdoor_kitchen', ...R(3, 2, 140), desc: 'Barbecue et plan de travail.' },
  home_cinema: { name: 'Home cinéma', sprite: 'home_cinema_outdoor', ...R(3, 3, 140), desc: 'Écran géant en plein air.', delivery: 'truck_cargo' },
  tiki_bar: { name: 'Bar tiki', sprite: 'tiki_bar', ...R(2, 2, 110), desc: 'Cocktails sous la paille.', delivery: 'truck_cargo' },
  mini_golf: { name: 'Mini-golf', sprite: 'mini_golf', ...R(3, 2, 130), desc: 'Un trou en un.', delivery: 'truck_cargo' },
  kart_track: { name: 'Piste de karting', sprite: 'kart_track', ...R(5, 4, 260), desc: 'Pneus et chicanes.' },
  mini_circuit: { name: 'Mini circuit', sprite: 'mini_circuit', ...R(5, 4, 260), desc: 'Un circuit sinueux.' },
  mini_football: { name: 'Mini terrain de foot', sprite: 'mini_football', ...R(5, 5, 280), desc: 'Cinq contre cinq.' },

  // ---------------- T7 · Supercars ----------------
  lux_garage_green: { name: 'Garage à toit vert', sprite: 'lux_garage_1', ...K(3), desc: 'Toit végétalisé.' },
  lux_garage_dark: { name: 'Garage noir', sprite: 'lux_garage_2', ...K(3), desc: 'Portes vitrées.' },
  lux_garage_glass: { name: 'Garage vitrine', sprite: 'lux_garage_3', ...K(3), desc: 'La voiture en vitrine.' },
  lux_garage_loft: { name: 'Garage loft', sprite: 'lux_garage_4', ...K(3), desc: 'Bureau à l’étage.' },
  lux_garage_cypress: { name: 'Garage aux cyprès', sprite: 'lux_garage_5', ...K(3), desc: 'Béton et cyprès.' },
  coupe_orange: { name: 'Coupé orange', sprite: 'car_sport_orange', ...R(1, 2, 100), desc: 'Basse et bruyante.', delivery: 'truck_car' },
  coupe_blue: { name: 'Coupé bleu', sprite: 'car_sport_blue', ...R(1, 2, 100), desc: 'Élégante et rapide.', delivery: 'truck_car' },
  supercar_yellow: { name: 'Supercar jaune', sprite: 'supercar_yellow', ...R(1, 2, 100), desc: 'Impossible à rater.', delivery: 'truck_car' },
  supercar_purple: { name: 'Supercar violette', sprite: 'supercar_purple', ...R(1, 2, 100), desc: 'Un aileron immense.', delivery: 'truck_car' },
  hypercar: { name: 'Hypercar noire', sprite: 'supercar_black', ...R(1, 2, 104), desc: 'Plus de 400 km/h.', delivery: 'truck_car' },
  fight_cage: { name: 'Cage de combat', sprite: 'fight_cage', ...R(4, 4, 200), desc: 'Octogone grillagé.' },
  punching_bag: { name: 'Sac de frappe', sprite: 'punching_bag', ...R(1, 1, 40), desc: 'Pour se défouler.' },
  pullup_frame: { name: 'Cadre de traction', sprite: 'pullup_frame', ...R(2, 1, 70), desc: 'Double barre.' },

  // ---------------- T8 · Le grand rêve ----------------
  hangar_blue: { name: 'Hangar bleu', sprite: 'hangar_2', ...R(4, 4, 200), desc: 'Pour l’hélicoptère.' },
  hangar_canvas: { name: 'Hangar en toile', sprite: 'hangar_5', ...R(4, 4, 200), desc: 'Léger et vaste.' },
  pontoon_cabin: { name: 'Ponton avec cabane', sprite: 'pontoon_cabin_2', ...R(3, 3, 160), desc: 'Sur l’eau.', water: true },
  beach_pavilion: { name: 'Pavillon de plage', sprite: 'beach_pavilion_1', ...R(3, 3, 150), desc: 'Toit de paille.' },
  beach_pavilion_white: { name: 'Pavillon blanc', sprite: 'beach_pavilion_5', ...R(3, 3, 150), desc: 'Pergola et lits de jour.' },
  helicopter: { name: 'Hélicoptère', sprite: 'helicopter', ...R(2, 2, 130), desc: 'Décoller de chez soi.', delivery: 'air' },
  jet: { name: 'Jet privé', sprite: 'jet', ...R(3, 4, 220), desc: 'Le monde entier.', delivery: 'air' },
  yacht_cruiser: { name: 'Yacht de croisière', sprite: 'boat', ...R(3, 5, 260), desc: 'Se pose sur l’eau.', water: true, delivery: 'boat' },
  yacht: { name: 'Yacht', sprite: 'yacht_small', ...R(4, 6, 320), desc: 'Deux ponts.', water: true, delivery: 'boat' },
  megayacht: { name: 'Méga-yacht', sprite: 'yacht', ...R(4, 8, 400), desc: 'Trois ponts.', water: true, delivery: 'boat' },
  yoga_mat: { name: 'Tatami de yoga', sprite: 'yoga_mat', ...R(1, 1, 50), desc: 'Souplesse et respiration.' },

  // ---------------- Boutique déco seulement ----------------
  firepit: { name: 'Coin feu', sprite: 'firepit_ring', ...R(1, 1, 52), desc: 'Pierres et flammes.', delivery: 'truck_cargo' },
  foosball: { name: 'Baby-foot', sprite: 'foosball', ...R(1, 1, 56), desc: 'Pour les revanches.', delivery: 'truck_cargo' },
  arcade: { name: 'Borne d’arcade', sprite: 'arcade', ...R(1, 1, 38), desc: 'Les jeux d’avant.', delivery: 'truck_cargo' },
  billiards: { name: 'Billard', sprite: 'billiards', ...R(2, 1, 72), desc: 'Tapis vert.', delivery: 'truck_cargo' },
  lantern: { name: 'Lanterne', sprite: 'lantern', ...R(1, 1, 30), desc: 'Lumière douce.', delivery: 'truck_cargo' },
  arch: { name: 'Arche dorée', sprite: 'arch_gold', ...R(2, 1, 60), desc: 'Une entrée chic.', delivery: 'truck_cargo' },
  globe_lamp: { name: 'Lampe boule', sprite: 'globe_lamp', ...R(1, 1, 30), desc: 'Comme un hôtel.', delivery: 'truck_cargo' },
} satisfies Record<string, Item>;

export type ItemId = keyof typeof RAW;
export const ITEMS: Record<ItemId, Item> = RAW;

export function item(id: ItemId): Item {
  return ITEMS[id];
}
