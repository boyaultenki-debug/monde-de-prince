// Projection isométrique et caméra.
//
// Le monde est une grille de tuiles (x, y). Une tuile fait 64x32 pixels "pixel art"
// (le losange). On affiche le pixel art avec un zoom ENTIER (x1, x2, x3...) pour
// que chaque pixel du sprite devienne un carré net de pixels de l'écran.

export const TW = 64; // largeur du losange d'une tuile
export const TH = 32; // hauteur du losange d'une tuile

/** Position en "pixels pixel-art" (avant zoom) du coin du haut de la tuile (x, y). */
export function isoToArt(x: number, y: number): [number, number] {
  return [((x - y) * TW) / 2, ((x + y) * TH) / 2];
}

export interface Camera {
  /** zoom entier : 1 pixel de sprite = z pixels physiques de l'écran */
  z: number;
  /** point du monde (en pixels pixel-art) placé au centre de l'écran */
  cx: number;
  cy: number;
  /** taille du canvas en pixels physiques */
  w: number;
  h: number;
}

/** Coin du haut de la tuile (x, y), en pixels physiques de l'écran. */
export function proj(cam: Camera, x: number, y: number): [number, number] {
  const [ax, ay] = isoToArt(x, y);
  const ox = Math.round(cam.w / 2 - cam.cx * cam.z);
  const oy = Math.round(cam.h / 2 - cam.cy * cam.z);
  return [ox + Math.round(ax * cam.z), oy + Math.round(ay * cam.z)];
}
