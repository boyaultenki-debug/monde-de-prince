// Sol pré-rendu par blocs de 12 × 12 cases (un canvas hors écran par bloc, à l'échelle 1).
// On ne redessine un bloc que quand une de ses cases change. À l'écran : 9 drawImage.
//
// Toutes les tuiles sont ramenées à 64 px de large (les planches n'ont pas la même taille)
// et alignées sur leur rangée la plus large (= le milieu du losange).
// L'eau est dessinée un peu plus bas que la terre : le flanc de la case voisine fait la berge.
import { BLOCK } from '../data/parcels';
import type { ImageName } from '../data/sprites';
import { GROUNDS } from '../data/terrain';
import { N, type World } from '../game/world';
import { artToScreen, isoToArt, type Camera } from './iso';
import { grey, img, type Img } from './sprites';

const BLOCKS = N / BLOCK;
const PAD_TOP = 8;
const PAD_BOTTOM = 48;
/** Enfoncement (px) de l'eau selon sa profondeur. */
const SINK = [0, 1, 3, 5];

interface Metrics {
  left: number;
  width: number;
  mid: number;
}
const METRICS = new Map<Img, Metrics>();

/** Bord gauche, largeur et rangée la plus large des pixels opaques d'une tuile. */
function metrics(im: Img): Metrics {
  let m = METRICS.get(im);
  if (m) return m;
  const c = document.createElement('canvas');
  c.width = im.width;
  c.height = im.height;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, im.width, im.height).data;
  let minX = im.width;
  let maxX = 0;
  let best = 0;
  let mid = 0;
  for (let y = 0; y < im.height; y++) {
    let a = -1;
    let b = -1;
    for (let x = 0; x < im.width; x++)
      if (d[(y * im.width + x) * 4 + 3] > 40) {
        if (a < 0) a = x;
        b = x;
      }
    if (a < 0) continue;
    minX = Math.min(minX, a);
    maxX = Math.max(maxX, b);
    if (b - a > best) {
      best = b - a;
      mid = y;
    }
  }
  m = { left: minX, width: Math.max(1, maxX - minX + 1), mid };
  METRICS.set(im, m);
  return m;
}

/** Dessine une tuile de sol dont le losange a son sommet haut en (ax, ay). */
export function drawTileAt(g: CanvasRenderingContext2D, im: Img, ax: number, ay: number, sink = 0) {
  const m = metrics(im);
  const s = 64 / m.width;
  const x = ax - 32 - m.left * s;
  const y = ay + 16 - m.mid * s + sink;
  g.drawImage(im, Math.round(x), Math.round(y), Math.ceil(im.width * s) + 1, Math.ceil(im.height * s) + 1);
}

export class Ground {
  private chunks: (HTMLCanvasElement | null)[] = new Array(BLOCKS * BLOCKS).fill(null);

  /** isGrey(bx, by) : bloc à vendre, dessiné en gris */
  constructor(
    private world: World,
    private isGrey: (bx: number, by: number) => boolean = () => false,
  ) {}

  dirty(bx: number, by: number) {
    if (bx >= 0 && by >= 0 && bx < BLOCKS && by < BLOCKS) this.chunks[by * BLOCKS + bx] = null;
  }

  private origin(bx: number, by: number): [number, number] {
    const x0 = bx * BLOCK;
    const y0 = by * BLOCK;
    return [(x0 - y0 - BLOCK) * 32, (x0 + y0) * 16 - PAD_TOP];
  }

  private build(bx: number, by: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = BLOCK * 64;
    c.height = BLOCK * 32 + PAD_TOP + PAD_BOTTOM;
    const g = c.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    const [ox, oy] = this.origin(bx, by);
    const w = this.world;
    const gr = this.isGrey(bx, by);
    for (let s = 0; s <= 2 * (BLOCK - 1); s++)
      for (let ly = 0; ly < BLOCK; ly++) {
        const lx = s - ly;
        if (lx < 0 || lx >= BLOCK) continue;
        const x = bx * BLOCK + lx;
        const y = by * BLOCK + ly;
        const im0 = img(w.groundSprite(x, y) as ImageName);
        if (!im0) continue;
        const im = gr ? grey(im0) : im0;
        const [ax, ay] = isoToArt(x, y);
        const water = GROUNDS[w.ground[w.idx(x, y)]].water;
        drawTileAt(g, im, ax - ox, ay - oy, SINK[water]);
      }
    return c;
  }

  draw(ctx: CanvasRenderingContext2D, cam: Camera) {
    for (let s = 0; s <= 2 * (BLOCKS - 1); s++)
      for (let by = 0; by < BLOCKS; by++) {
        const bx = s - by;
        if (bx < 0 || bx >= BLOCKS) continue;
        const i = by * BLOCKS + bx;
        const c = (this.chunks[i] ??= this.build(bx, by));
        const [ox, oy] = this.origin(bx, by);
        const [sx, sy] = artToScreen(cam, ox, oy);
        const w = c.width * cam.z;
        const h = c.height * cam.z;
        if (sx > cam.w || sy > cam.h || sx + w < 0 || sy + h < 0) continue;
        ctx.drawImage(c, Math.round(sx), Math.round(sy), Math.round(w), Math.round(h));
      }
  }
}
