// =============================================================
//  BUSINESS : un jalon d'apprentissage, puis 3 étapes.
//  hours  = heures de bureau (mode "Apprendre / Développer") pour finir le jalon
//  cost   = argent payé pour OUVRIR le jalon (avant de pouvoir y travailler)
//  active = € par heure en mode "Produire", une fois le jalon fini
//  passive= € par heure de minuteur actif (n'importe quelle tâche), une fois le jalon fini
//  Le niveau d'un business = son dernier jalon fini : ce sont ses revenus qui comptent
//  (ils remplacent ceux du jalon précédent, ils ne s'ajoutent pas).
//  Les revenus passifs de plusieurs business s'additionnent.
// =============================================================

export interface Milestone {
  name: string;
  hours: number;
  cost: number;
  active: number;
  passive: number;
}

export interface Business {
  name: string;
  /** jalon 0 = apprentissage, puis étapes 1 à 3 */
  milestones: Milestone[];
}

const learn = (name: string, hours: number): Milestone => ({ name, hours, cost: 0, active: 0, passive: 0 });

export const BUSINESSES = {
  vinted: {
    name: 'Achat-revente de vêtements',
    milestones: [
      learn('Apprentissage', 3),
      { name: 'Premières ventes', hours: 4, cost: 0, active: 20, passive: 0 },
      { name: 'Stock et sourcing', hours: 10, cost: 300, active: 60, passive: 0 },
      { name: 'Revendeur établi', hours: 20, cost: 2000, active: 90, passive: 40 },
    ],
  },
  web: {
    name: 'Création de sites web',
    milestones: [
      learn('Apprentissage', 8),
      { name: 'Premiers clients', hours: 5, cost: 0, active: 40, passive: 0 },
      { name: 'Offre pro', hours: 10, cost: 1500, active: 120, passive: 0 },
      { name: 'Agence', hours: 20, cost: 10000, active: 250, passive: 100 },
    ],
  },
  ecommerce: {
    name: 'Boutique en ligne',
    milestones: [
      learn('Apprentissage', 12),
      { name: 'Boutique ouverte', hours: 10, cost: 500, active: 100, passive: 0 },
      { name: 'Publicité', hours: 20, cost: 8000, active: 200, passive: 60 },
      { name: 'Marque', hours: 30, cost: 40000, active: 450, passive: 1000 },
    ],
  },
  video: {
    name: 'Chaîne vidéo',
    milestones: [
      learn('Apprentissage', 15),
      { name: 'Premières vidéos', hours: 15, cost: 200, active: 10, passive: 0 },
      { name: 'Matériel pro', hours: 30, cost: 3000, active: 30, passive: 150 },
      { name: 'Grosse chaîne', hours: 40, cost: 15000, active: 50, passive: 700 },
    ],
  },
  saas: {
    name: 'SaaS',
    milestones: [
      learn('Apprentissage', 30),
      { name: 'Premier produit', hours: 40, cost: 0, active: 0, passive: 100 },
      { name: 'Croissance', hours: 30, cost: 5000, active: 0, passive: 800 },
      { name: 'Scale', hours: 50, cost: 60000, active: 0, passive: 3500 },
    ],
  },
  trading: {
    name: 'Trading',
    milestones: [
      learn('Formation', 50),
      { name: 'Compte démo', hours: 30, cost: 1000, active: 150, passive: 0 },
      { name: 'Compte réel', hours: 40, cost: 20000, active: 900, passive: 0 },
      { name: 'Gros capital', hours: 60, cost: 150000, active: 2500, passive: 500 },
    ],
  },
} satisfies Record<string, Business>;

export type BusinessId = keyof typeof BUSINESSES;
export const BUSINESS_IDS = Object.keys(BUSINESSES) as BusinessId[];

/** Props qui apparaissent autour du bureau quand un jalon du business est fini (index = jalon). */
export const OFFICE_PROPS: Record<BusinessId, (string | null)[]> = {
  vinted: [null, 'clothes_rack', 'parcels_pile', 'boxes_pile'],
  web: ['shelf_books', 'desk_g1', 'whiteboard_stand', 'printer_office'],
  ecommerce: [null, 'cash_register', 'shop_sign', 'boxes_pile'],
  video: [null, 'ring_light', 'camera_tripod', 'desk_2screens'],
  saas: [null, 'desk_3screens', 'server_tower', 'server_tower'],
  trading: [null, 'desk_g2', 'desk_2screens', 'desk_3screens'],
};
