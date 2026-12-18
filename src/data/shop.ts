// =============================================================
//  BOUTIQUE DÉCO : objets de Plaisirs (hors véhicules) à acheter à tout
//  moment, en plusieurs exemplaires, une fois débloqués.
//  fromTier = palier (1 à 8) à partir duquel la catégorie est en vente.
// =============================================================
import type { ItemId } from './items.ts';

export interface ShopCategory {
  name: string;
  price: number;
  fromTier: number;
  items: ItemId[];
}

export const SHOP: ShopCategory[] = [
  { name: 'Coin feu', price: 300, fromTier: 1, items: ['firepit', 'hammock', 'bbq', 'picnic'] },
  { name: 'Luxe', price: 1500, fromTier: 1, items: ['lantern', 'arch', 'globe_lamp'] },
  { name: 'Jeux', price: 2500, fromTier: 2, items: ['foosball', 'arcade', 'billiards'] },
  { name: 'Statues', price: 3000, fromTier: 3, items: ['statue_marble', 'statue_thinker', 'statue_horse'] },
  { name: 'Fontaines', price: 9000, fromTier: 4, items: ['fountain_round', 'fountain_tiered', 'koi_pond'] },
  { name: 'Jardin', price: 18000, fromTier: 5, items: ['pergola', 'zen_garden', 'kiosk'] },
  { name: 'Détente', price: 40000, fromTier: 6, items: ['home_cinema', 'tiki_bar', 'mini_golf'] },
];
