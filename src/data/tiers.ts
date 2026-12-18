// =============================================================
//  LES 8 PALIERS × 5 SLOTS
//  Terrain       : heures d'aménagement à faire pendant le palier
//  Constructions : un bâtiment à choisir, poser, construire (heures)
//  Plaisirs      : un objet à ACHETER (€), livré par camion / bateau / air
//  Business      : un jalon de business terminé pendant le palier (voir business.ts)
//  Sport         : un équipement à construire (heures)
//  Dans un slot, toutes les options coûtent la même chose.
// =============================================================
import type { ItemId } from './items.ts';

export interface Tier {
  name: string;
  terrainHours: number;
  construction: { hours: number; options: ItemId[] };
  plaisirs: { price: number; options: ItemId[] };
  sport: { hours: number; options: ItemId[] };
}

export const SLOT_KEYS = ['terrain', 'construction', 'plaisirs', 'business', 'sport'] as const;
export type SlotKey = (typeof SLOT_KEYS)[number];

export const SLOT_NAMES: Record<SlotKey, string> = {
  terrain: 'Terrain',
  construction: 'Constructions',
  plaisirs: 'Plaisirs',
  business: 'Business',
  sport: 'Sport',
};

export const TIERS: Tier[] = [
  {
    name: 'Un toit',
    terrainHours: 6,
    construction: { hours: 8, options: ['shelter_wood', 'shed_planks', 'chalet_blue', 'log_cabin', 'cottage'] },
    plaisirs: { price: 400, options: ['hammock', 'bbq', 'picnic'] },
    sport: { hours: 4, options: ['parallettes', 'pullup_outdoor', 'rings'] },
  },
  {
    name: 'Premières roues',
    terrainHours: 6,
    construction: { hours: 6, options: ['garage_white', 'garage_double', 'garage_wood', 'garage_brick', 'garage_modern'] },
    plaisirs: { price: 8000, options: ['scooter', 'van', 'city_car', 'sedan', 'suv'] },
    sport: { hours: 5, options: ['bench', 'squat_rack', 'treadmill'] },
  },
  {
    name: 'Ateliers et jardins',
    terrainHours: 8,
    construction: { hours: 12, options: ['workshop_wood', 'workshop_big', 'greenhouse_round', 'greenhouse_brick', 'shed_green'] },
    plaisirs: { price: 4000, options: ['statue_marble', 'statue_thinker', 'statue_horse'] },
    sport: { hours: 8, options: ['basketball', 'boxing_ring', 'ping_pong'] },
  },
  {
    name: 'Premier business',
    terrainHours: 10,
    construction: { hours: 30, options: ['market_stall', 'shop', 'shop_sign', 'web_agency', 'office_building'] },
    plaisirs: { price: 12000, options: ['fountain_round', 'fountain_tiered', 'koi_pond'] },
    sport: { hours: 12, options: ['tennis', 'padel', 'climbing'] },
  },
  {
    name: 'Chez soi',
    terrainHours: 15,
    construction: { hours: 60, options: ['pavilion', 'family_house', 'modern_house', 'manor', 'villa'] },
    plaisirs: { price: 25000, options: ['pergola', 'zen_garden', 'kiosk'] },
    sport: { hours: 18, options: ['home_gym', 'running_track', 'glass_gym'] },
  },
  {
    name: 'Loisirs',
    terrainHours: 20,
    construction: { hours: 70, options: ['pool', 'pool_big', 'pool_infinity', 'spa', 'summer_kitchen'] },
    plaisirs: { price: 60000, options: ['home_cinema', 'tiki_bar', 'mini_golf'] },
    sport: { hours: 25, options: ['kart_track', 'mini_circuit', 'mini_football'] },
  },
  {
    name: 'Supercars',
    terrainHours: 15,
    construction: { hours: 35, options: ['lux_garage_green', 'lux_garage_dark', 'lux_garage_glass', 'lux_garage_loft', 'lux_garage_cypress'] },
    plaisirs: { price: 150000, options: ['coupe_orange', 'coupe_blue', 'supercar_yellow', 'supercar_purple', 'hypercar'] },
    sport: { hours: 25, options: ['fight_cage', 'punching_bag', 'pullup_frame'] },
  },
  {
    name: 'Le grand rêve',
    terrainHours: 15,
    construction: { hours: 25, options: ['hangar_blue', 'hangar_canvas', 'pontoon_cabin', 'beach_pavilion', 'beach_pavilion_white'] },
    plaisirs: { price: 600000, options: ['helicopter', 'jet', 'yacht_cruiser', 'yacht', 'megayacht'] },
    sport: { hours: 25, options: ['yoga_mat', 'pullup_frame'] },
  },
];
