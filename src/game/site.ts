// Géométrie des objets posés : échelle du sprite, tranches de chantier, places de travail.
import { FILL, ITEMS, type ItemId } from '../data/items';
import { img } from '../render/sprites';
import { perimeter, type Rect, type World } from './world';

export { FILL };

/** Agrandissement du sprite d'un objet (largeur cible en px / largeur du PNG). */
export function spriteScale(id: ItemId): number {
  const it = ITEMS[id];
  const im = img(it.sprite);
  return im ? it.px / im.width : 1;
}

/** Nombre de tranches ("planches") selon la hauteur affichée du sprite : de 14 à 48. */
export function sliceCount(id: ItemId): number {
  const im = img(ITEMS[id].sprite);
  if (!im) return 14;
  const h = im.height * spriteScale(id);
  return Math.max(14, Math.min(48, Math.round(h / 5)));
}

/** Part de chaque tranche passée à couper du bois (le reste : marteler). */
export const CHOP_PART = 0.2;

/** done = tranches finies, f = avancement de la tranche en cours (0 à 1). */
export function sliceState(id: ItemId, progress: number): { n: number; done: number; f: number } {
  const n = sliceCount(id);
  const t = Math.min(n, progress * n);
  const done = Math.min(n, Math.floor(t));
  return { n, done, f: done >= n ? 0 : t - done };
}

/** Un endroit où le héros se tient. flip = il regarde vers la gauche de l'écran. */
export interface Spot {
  x: number;
  y: number;
  flip: boolean;
}

/** Devant une case (côté écran, en bas à gauche), tourné vers elle. */
export function tileSpot(x: number, y: number): Spot {
  return { x: x + 0.5, y: y + 1.3, flip: false };
}

/** Places de travail autour d'un chantier : sur la terre ferme, côté écran, tourné vers lui. */
export function workSpots(r: Rect, world: World, fallback: Spot): Spot[] {
  const spots: Spot[] = [];
  const ok = (tx: number, ty: number) => world.inside(tx, ty) && world.water(tx, ty) === 0;
  for (let i = 0; i < r.w; i++) if (ok(r.x + i, r.y + r.h)) spots.push({ x: r.x + i + 0.5, y: r.y + r.h + 0.3, flip: false });
  for (let i = 0; i < r.h; i++) if (ok(r.x + r.w, r.y + i)) spots.push({ x: r.x + r.w + 0.3, y: r.y + i + 0.5, flip: true });
  if (spots.length) return spots;
  for (const [tx, ty] of perimeter(r)) {
    if (!ok(tx, ty)) continue;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    spots.push({ x: tx + 0.5, y: ty + 0.5, flip: cx - cy - (tx + 0.5 - (ty + 0.5)) < 0 });
  }
  return spots.length ? spots : [fallback];
}

/** Où poser le tas de rondins : sur la terre, au coin avant du chantier si possible. */
export function pileSpot(r: Rect, world: World): { x: number; y: number } {
  const ok = (tx: number, ty: number) => world.inside(tx, ty) && world.water(tx, ty) === 0 && !world.reserved(tx, ty) && !world.props[world.idx(tx, ty)];
  const tries: [number, number][] = [[r.x - 1, r.y + r.h], [r.x + r.w, r.y - 1], [r.x + r.w, r.y + r.h], ...perimeter(r)];
  for (const [tx, ty] of tries) if (ok(tx, ty)) return { x: tx + 0.5, y: ty + 0.5 };
  return { x: r.x - 0.5, y: r.y + r.h + 0.5 };
}
