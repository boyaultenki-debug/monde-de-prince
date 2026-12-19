// =============================================================
//  RÉGLAGES DIVERS (zone de départ, animations, livraisons)
// =============================================================

/** Zone de départ, en cases LOCALES du bloc central (0 à 11). */
export const START = {
  /** camp (tente, feu...) : cases réservées */
  camp: { x0: 4, y0: 3, x1: 6, y1: 5 },
  /** poste de travail (table de camp + laptop) */
  office: { x: 3, y: 7 },
  /** souche où il coupe le bois des chantiers */
  stump: { x: 7, y: 5 },
  /** lac de départ (rectangle local) : eau profonde au centre, peu profonde autour */
  lake: { x0: 6, y0: 7, x1: 9, y1: 9 },
  /** bande de forêt sur les bords (en cases) */
  forestBand: 2,
  /** densité des arbres dans la bande, et des petits props à l'intérieur */
  forestDensity: 0.75,
  meadowDensity: 0.1,
};

/** Durées (secondes réelles) des livraisons. */
export const DELIVERY = { arrive: 2.6, unload: 1.2, leave: 2.2 };
/** Largeur des camions à l'écran (px pixel-art). */
export const TRUCK_PX = 112;

/** Durée (s) de l'animation victoire / idée. */
export const REACTION_SECONDS = 2.2;

/**
 * Comptes et sauvegarde en ligne (Supabase, projet « prospecteur », table monde_prince_saves).
 * La clé « publishable » est faite pour être dans le navigateur : chaque compte ne peut lire
 * et écrire que sa propre partie (règles RLS côté serveur).
 */
export const CLOUD = {
  url: 'https://rfkwheanpdmftsvditbi.supabase.co',
  key: 'sb_publishable_nM7LtjIboM71F6cmxsZUyg_tLwgX7V4',
  /** envoi automatique toutes les N secondes (si la partie a changé) */
  every: 30,
};
