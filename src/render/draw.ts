// Dessin d'une image complète du monde.
import type { SpriteRef } from '../assets';
import type { Hero, Walker } from '../game/hero';
import type { World } from '../game/world';
import { proj, type Camera } from './iso';
import { frameOf } from './sprites';

/** Quelque chose à dessiner dans la liste triée par profondeur. */
interface Drawable {
  depth: number;
  x: number;
  y: number;
  sprite: SpriteRef;
  flip?: boolean;
  t0?: number;
  shadow?: boolean;
}

/** Un animal ou un personnage à dessiner en plus des objets. */
export interface Actor {
  walker: Walker;
  sprite: SpriteRef;
  t0?: number;
}

export function drawWorld(
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  world: World,
  h: number,
  hero: Hero,
  actors: Actor[],
  timeMs: number,
  night: boolean,
) {
  const z = cam.z;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#1c2a22';
  ctx.fillRect(0, 0, cam.w, cam.h);

  // 1) Le sol, diagonale par diagonale (du fond vers l'avant).
  const { lo, hi } = world.bounds(h);
  for (let s = 2 * lo; s <= 2 * hi; s++)
    for (let y = lo; y <= hi; y++) {
      const x = s - y;
      if (x < lo || x > hi) continue;
      const tile = world.groundAt(x, y, h);
      const im = tile && frameOf(tile, timeMs);
      if (!im) continue;
      const [px, py] = proj(cam, x, y);
      ctx.drawImage(im, px - (im.width / 2) * z, py - 2 * z, im.width * z, im.height * z);
    }

  // 2) Les objets et les personnages, triés par profondeur (x + y) :
  //    ce qui est plus "loin" (en haut de l'écran) est dessiné en premier.
  const list: Drawable[] = [];
  for (const o of world.objects(h)) list.push({ depth: o.x + o.y, x: o.x, y: o.y, sprite: o.sprite });
  for (const a of actors)
    list.push({
      depth: a.walker.x + a.walker.y + 0.2,
      x: a.walker.x,
      y: a.walker.y,
      sprite: a.sprite,
      flip: a.walker.flip,
      t0: a.t0,
      shadow: true,
    });
  list.push({
    depth: hero.x + hero.y + 0.2,
    x: hero.x,
    y: hero.y,
    sprite: hero.anim(),
    flip: hero.flip,
    t0: hero.animStart,
    shadow: true,
  });
  list.sort((a, b) => a.depth - b.depth);

  for (const d of list) {
    const im = frameOf(d.sprite, timeMs, d.t0);
    if (!im) continue;
    const [px, py] = proj(cam, d.x, d.y);
    // ancrage : le bas du sprite est posé un peu sous le centre de la tuile
    const groundY = py + 16 * z + 4 * z;
    const w = im.width * z;
    const hh = im.height * z;
    if (d.shadow) {
      ctx.fillStyle = 'rgba(0,0,0,.25)';
      ctx.beginPath();
      ctx.ellipse(px, groundY - z, 10 * z, 4 * z, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // on aligne la position sur la grille des pixels du sprite pour rester net
    const left = px - Math.round(im.width / 2) * z;
    const top = groundY - hh;
    if (d.flip) {
      ctx.save();
      ctx.translate(px, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(im, -Math.round(im.width / 2) * z, top, w, hh);
      ctx.restore();
    } else {
      ctx.drawImage(im, left, top, w, hh);
    }
  }

  // 3) Nuit légère quand il ne travaille pas.
  if (night) {
    ctx.fillStyle = 'rgba(12,18,40,.28)';
    ctx.fillRect(0, 0, cam.w, cam.h);
  }
}
