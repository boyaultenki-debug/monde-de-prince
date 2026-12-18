// Projection isométrique et caméra.
//
// Le monde est une grille de tuiles (x, y). Une tuile fait 64x32 pixels "pixel art"
// (le losange). Le zoom peut être fractionnaire (0.5 à 3) : on dessine toujours
// sans lissage (plus proche voisin).

export const TW = 64; // largeur du losange d'une tuile
export const TH = 32; // hauteur du losange d'une tuile

/** Position en "pixels pixel-art" (avant zoom) du point (x, y) du sol. */
export function isoToArt(x: number, y: number): [number, number] {
  return [((x - y) * TW) / 2, ((x + y) * TH) / 2];
}

/** Inverse : point du sol (en tuiles, fractionnaire) sous un point pixel-art. */
export function artToIso(ax: number, ay: number): [number, number] {
  const a = ax / (TW / 2); // x - y
  const b = ay / (TH / 2); // x + y
  return [(a + b) / 2, (b - a) / 2];
}

export interface Camera {
  /** pixels physiques de l'écran par pixel de sprite */
  z: number;
  /** point du monde (en pixels pixel-art) placé au centre de l'écran */
  cx: number;
  cy: number;
  /** taille du canvas en pixels physiques */
  w: number;
  h: number;
}

/** Point pixel-art → pixels physiques de l'écran. */
export function artToScreen(cam: Camera, ax: number, ay: number): [number, number] {
  return [cam.w / 2 + (ax - cam.cx) * cam.z, cam.h / 2 + (ay - cam.cy) * cam.z];
}

/** Point (x, y) du sol → pixels physiques de l'écran. */
export function proj(cam: Camera, x: number, y: number): [number, number] {
  const [ax, ay] = isoToArt(x, y);
  return artToScreen(cam, ax, ay);
}
