// Chargement des images du dossier "pack pixel", retouches au chargement
// (découpe, nettoyage des frames de travail, ancre des pieds) et choix de la frame.
import {
  ANIMS,
  SPRITES,
  MIRRORED_FRAMES,
  PARTS,
  PROP_FRAMES,
  type AnimName,
  type AssetName,
  type ImageName,
  type PartName,
  type SpriteRef,
} from '../data/sprites';

// Vite liste tous les PNG du pack (sauf les catalogues) et donne leur adresse finale.
const URLS = import.meta.glob<string>(['../../pack pixel/*/*.png', '!**/catalogue.png'], {
  eager: true,
  query: '?url',
  import: 'default',
});

export type Img = HTMLImageElement | HTMLCanvasElement;

/** Images prêtes à dessiner, rangées par nom lisible. */
const IMG: Partial<Record<ImageName, Img>> = {};
/** Point de contact des pieds avec le sol (en pixels du sprite), pour les frames du héros. */
const FOOT = new Map<Img, { x: number; y: number }>();

/** Adresse du fichier PNG d'un sprite (utile aussi pour les <img> du panneau). */
export function spriteUrl(name: AssetName): string | undefined {
  return URLS[`../../pack pixel/${SPRITES[name]}.png`];
}

/** Charge tous les sprites nommés dans data/sprites.ts, puis les retouche. Renvoie les noms introuvables. */
export async function loadSprites(): Promise<string[]> {
  const missing: string[] = [];
  const names = Object.keys(SPRITES) as AssetName[];
  await Promise.all(
    names.map(
      (name) =>
        new Promise<void>((resolve) => {
          const url = spriteUrl(name);
          if (!url) {
            missing.push(`${name} → ${SPRITES[name]}.png`);
            resolve();
            return;
          }
          const img = new Image();
          img.onload = () => {
            IMG[name] = img;
            resolve();
          };
          img.onerror = () => {
            missing.push(`${name} → ${SPRITES[name]}.png`);
            resolve();
          };
          img.src = url;
        }),
    ),
  );

  // 1) frames de travail : on efface la caisse / la souche collée au héros
  for (const n of PROP_FRAMES) {
    const im = IMG[n];
    if (im) IMG[n] = removeProps(im);
  }
  for (const n of MIRRORED_FRAMES) {
    const im = IMG[n];
    if (im) IMG[n] = mirror(im);
  }
  // 2) images qui contiennent deux objets : on les sépare
  const splitCache = new Map<AssetName, HTMLCanvasElement[]>();
  for (const [part, [src, idx]] of Object.entries(PARTS) as [PartName, readonly [AssetName, number]][]) {
    const im = IMG[src];
    if (!im) continue;
    if (!splitCache.has(src)) splitCache.set(src, splitParts(im));
    const pieces = splitCache.get(src)!;
    IMG[part] = pieces[Math.min(idx, pieces.length - 1)];
  }
  // 3) ancre des pieds pour toutes les frames du héros
  for (const n of names) {
    const im = IMG[n];
    if (im && n.startsWith('hero_')) FOOT.set(im, footAnchor(im));
  }
  return missing;
}

export function isAnim(ref: SpriteRef): ref is AnimName {
  return ref in ANIMS;
}

/** Vrai si toutes les frames de cette animation (ou cette image) sont chargées. */
export function hasSprite(ref: SpriteRef): boolean {
  if (isAnim(ref)) return ANIMS[ref].frames.every((f) => IMG[f]);
  return !!IMG[ref];
}

export function img(name: ImageName): Img | undefined {
  return IMG[name];
}

/** Index de frame d'une animation à l'instant `timeMs` (démarrée à `t0`). */
export function frameIndex(ref: AnimName, timeMs: number, t0 = 0): number {
  const anim = ANIMS[ref];
  return Math.max(0, Math.floor((timeMs - t0) / anim.ms)) % anim.frames.length;
}

/** Image à afficher pour un sprite à l'instant `timeMs`. */
export function frameOf(ref: SpriteRef, timeMs: number, t0 = 0): Img | undefined {
  if (!isAnim(ref)) return IMG[ref];
  const frames = ANIMS[ref].frames as readonly ImageName[];
  return IMG[frames[frameIndex(ref, timeMs, t0)]];
}

const GREY = new Map<Img, HTMLCanvasElement>();
/** Version grisée (et un peu assombrie) d'une image, calculée une fois. Pour les parcelles à vendre. */
export function grey(im: Img): HTMLCanvasElement {
  let c = GREY.get(im);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = im.width;
  c.height = im.height;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(im, 0, 0);
  const data = g.getImageData(0, 0, c.width, c.height);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    const l = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) * 0.82 + 12;
    d[i] = d[i + 1] = l;
    d[i + 2] = l + 6;
  }
  g.putImageData(data, 0, 0);
  GREY.set(im, c);
  return c;
}

/** Pieds du personnage (pixels du sprite). Par défaut : milieu du bas de l'image. */
export function footOf(im: Img): { x: number; y: number } {
  return FOOT.get(im) ?? { x: im.width / 2, y: im.height };
}

// =============================================================
//  Retouches de pixels
// =============================================================

function pixels(im: Img): ImageData {
  const c = document.createElement('canvas');
  c.width = im.width;
  c.height = im.height;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(im, 0, 0);
  return g.getImageData(0, 0, c.width, c.height);
}

function toCanvas(data: ImageData): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = data.width;
  c.height = data.height;
  c.getContext('2d')!.putImageData(data, 0, 0);
  return c;
}

function mirror(im: Img): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = im.width;
  c.height = im.height;
  const g = c.getContext('2d')!;
  g.translate(im.width, 0);
  g.scale(-1, 1);
  g.drawImage(im, 0, 0);
  return c;
}

/** Composantes connexes (8 voisins) des pixels où `mask` vaut 1. Renvoie l'étiquette de chaque pixel (0 = rien). */
function components(mask: Uint8Array, w: number, h: number): { label: Int32Array; sizes: number[] } {
  const label = new Int32Array(w * h);
  const sizes = [0];
  const stack: number[] = [];
  for (let i = 0; i < w * h; i++) {
    if (!mask[i] || label[i]) continue;
    const id = sizes.length;
    let n = 0;
    label[i] = id;
    stack.push(i);
    while (stack.length) {
      const p = stack.pop()!;
      n++;
      const px = p % w;
      const py = (p - px) / w;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const x = px + dx;
          const y = py + dy;
          if (x < 0 || y < 0 || x >= w || y >= h) continue;
          const q = y * w + x;
          if (mask[q] && !label[q]) {
            label[q] = id;
            stack.push(q);
          }
        }
    }
    sizes.push(n);
  }
  return { label, sizes };
}

/** Couleur "bois" (caisse, souche, bûche) : orangé, saturé, ni trop sombre ni trop clair. */
function isWood(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max < 70 || max > 250) return false;
  const sat = (max - min) / max;
  if (sat < 0.42) return false;
  if (max !== r) return false;
  const hue = (60 * (g - b)) / (max - min); // rouge = 0°, jaune = 60°
  return hue >= 12 && hue <= 48;
}

/**
 * Efface la caisse / la souche d'une frame de travail :
 * 1) pixels couleur bois, 2) on ne garde que les zones épaisses (≥ 3 px : pas le manche de l'outil)
 *    dans la moitié basse,
 * 3) on les agrandit de 2 px pour prendre le contour, on les efface,
 * 4) on garde la plus grande composante connexe (le héros) et ce qui est accroché à lui.
 */
function removeProps(im: Img): HTMLCanvasElement {
  const data = pixels(im);
  const { width: w, height: h, data: d } = data;
  const wood = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (d[i * 4 + 3] > 20 && isWood(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])) wood[i] = 1;
  }
  // érosion en croix (ce qui fait moins de 3 px d'épaisseur disparaît).
  // Seulement dans la moitié basse : la caisse et la souche sont aux pieds (et la peau du visage
  // a une couleur proche du bois).
  const core = new Uint8Array(w * h);
  for (let y = Math.max(1, Math.floor(h * 0.5)); y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (wood[i] && wood[i - 1] && wood[i + 1] && wood[i - w] && wood[i + w]) core[i] = 1;
    }
  // on ne garde que les gros morceaux de bois (le manche d'un outil n'a pas de cœur, ou un tout petit)
  const cc = components(core, w, h);
  const big = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (cc.label[i] && cc.sizes[cc.label[i]] >= 6) big[i] = 1;
  // on les regrandit : d'abord sur le bois (la forme entière), puis 2 px pour le contour
  let grow: Uint8Array = big;
  for (let k = 0; k < 4; k++) grow = dilate(grow, w, h, k < 2 ? wood : null);
  for (let i = 0; i < w * h; i++) if (grow[i]) d[i * 4 + 3] = 0;

  // le héros = la plus grande composante restante
  const opaque = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 20) opaque[i] = 1;
  const cs = components(opaque, w, h);
  let best = 1;
  for (let k = 2; k < cs.sizes.length; k++) if (cs.sizes[k] > cs.sizes[best]) best = k;
  for (let i = 0; i < w * h; i++) if (cs.label[i] !== best) d[i * 4 + 3] = 0;
  return toCanvas(data);
}

/** Agrandit un masque d'un pixel (8 voisins), éventuellement seulement là où `within` vaut 1. */
function dilate(m: Uint8Array, w: number, h: number, within: Uint8Array | null): Uint8Array {
  const out = new Uint8Array(m);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (m[i] || (within && !within[i])) continue;
      let hit = false;
      for (let dy = -1; dy <= 1 && !hit; dy++)
        for (let dx = -1; dx <= 1 && !hit; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < w && yy < h && m[yy * w + xx]) hit = true;
        }
      if (hit) out[i] = 1;
    }
  return out;
}

/**
 * Sépare une image qui contient plusieurs objets. Les grosses composantes connexes
 * de l'alpha sont les objets ; les petits morceaux (ombres, pixels isolés) vont à l'objet le plus proche.
 * Renvoie les objets de gauche à droite, chacun recadré.
 */
function splitParts(im: Img): HTMLCanvasElement[] {
  const data = pixels(im);
  const { width: w, height: h, data: d } = data;
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 20) mask[i] = 1;
  const { label, sizes } = components(mask, w, h);
  const maxSize = Math.max(...sizes);
  const info = sizes.map(() => ({ x0: w, y0: h, x1: -1, y1: -1, sx: 0, n: 0 }));
  for (let i = 0; i < w * h; i++) {
    const l = label[i];
    if (!l) continue;
    const x = i % w;
    const y = (i - x) / w;
    const b = info[l];
    b.x0 = Math.min(b.x0, x);
    b.x1 = Math.max(b.x1, x);
    b.y0 = Math.min(b.y0, y);
    b.y1 = Math.max(b.y1, y);
    b.sx += x;
    b.n++;
  }
  const mains = sizes.map((_, l) => l).filter((l) => l > 0 && sizes[l] >= maxSize * 0.15);
  mains.sort((a, b) => info[a].x0 - info[b].x0);
  // chaque étiquette → index de l'objet principal
  const owner = new Map<number, number>();
  for (let l = 1; l < sizes.length; l++) {
    const cx = info[l].sx / info[l].n;
    let bestK = 0;
    let bestD = Infinity;
    mains.forEach((m, k) => {
      const b = info[m];
      const dist = cx < b.x0 ? b.x0 - cx : cx > b.x1 ? cx - b.x1 : 0;
      if (dist < bestD) {
        bestD = dist;
        bestK = k;
      }
    });
    owner.set(l, bestK);
  }
  return mains.map((m, k) => {
    const b = info[m];
    const out = new ImageData(b.x1 - b.x0 + 1, b.y1 - b.y0 + 1);
    for (let i = 0; i < w * h; i++) {
      const l = label[i];
      if (!l || owner.get(l) !== k) continue;
      const x = i % w;
      const y = (i - x) / w;
      if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) continue;
      const o = ((y - b.y0) * out.width + (x - b.x0)) * 4;
      out.data.set(d.subarray(i * 4, i * 4 + 4), o);
    }
    return toCanvas(out);
  });
}

/** Ancre des pieds : dernière ligne opaque, et milieu des pixels opaques des 5 dernières lignes. */
function footAnchor(im: Img): { x: number; y: number } {
  const { width: w, height: h, data: d } = pixels(im);
  let last = -1;
  for (let y = h - 1; y >= 0 && last < 0; y--)
    for (let x = 0; x < w; x++)
      if (d[(y * w + x) * 4 + 3] > 20) {
        last = y;
        break;
      }
  if (last < 0) return { x: w / 2, y: h };
  let sum = 0;
  let n = 0;
  for (let y = Math.max(0, last - 4); y <= last; y++)
    for (let x = 0; x < w; x++)
      if (d[(y * w + x) * 4 + 3] > 20) {
        sum += x;
        n++;
      }
  return { x: sum / n, y: last + 1 };
}

/** Dessine un sprite centré dans un petit canvas (aperçu des cartes de choix). */
export function drawPreview(canvas: HTMLCanvasElement, name: ImageName) {
  const im = IMG[name];
  const g = canvas.getContext('2d')!;
  g.clearRect(0, 0, canvas.width, canvas.height);
  if (!im) return;
  g.imageSmoothingEnabled = false;
  const s = Math.min(canvas.width / im.width, canvas.height / im.height);
  const w = Math.round(im.width * s);
  const hh = Math.round(im.height * s);
  g.drawImage(im, Math.round((canvas.width - w) / 2), Math.round((canvas.height - hh) / 2), w, hh);
}
