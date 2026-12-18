// Dessin d'une image du monde : sol (pré-rendu), objets triés par profondeur, héros, effets, aides.
import { ITEMS, type ItemId } from '../data/items';
import type { ImageName, SpriteRef } from '../data/sprites';
import type { Extra, ItemView } from '../game/delivery';
import type { Hero } from '../game/hero';
import { CHOP_PART, FILL, sliceState, spriteScale } from '../game/site';
import { N, type Decor, type Rect, type World } from '../game/world';
import { drawFx } from './fx';
import type { Ground } from './ground';
import { artToScreen, isoToArt, proj, type Camera } from './iso';
import { footOf, frameOf, grey, img, type Img } from './sprites';

/** Un objet posé, tel qu'il faut le dessiner. */
export interface PlacedView {
  item: ItemId;
  x: number;
  y: number;
  /** avancement du chantier (0 à 1), undefined = fini */
  progress?: number;
  pile?: { x: number; y: number };
  /** en cours de livraison */
  view?: ItemView | null;
}

export interface Scene {
  world: World;
  ground: Ground;
  decor: Decor[];
  placed: PlacedView[];
  extras: Extra[];
  ghost: { item: ItemId; x: number; y: number; ok: boolean; why: string } | null;
  /** sélection de l'outil terrain : cases valables (vert) ou non (rouge) */
  selection: { x: number; y: number; ok: boolean }[] | null;
  /** cases en attente de travaux ; la première avec son avancement */
  queue: { x: number; y: number; f: number }[];
  hero: Hero;
  /** surbrillance d'une parcelle à vendre sous la souris */
  parcelHover: Rect | null;
  /** case dans une parcelle pas encore achetée (dessinée en gris) */
  greyAt: (x: number, y: number) => boolean;
  night: boolean;
}

interface Drawable {
  depth: number;
  draw: () => void;
}

export function drawWorld(ctx: CanvasRenderingContext2D, cam: Camera, sc: Scene, timeMs: number) {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#16241c';
  ctx.fillRect(0, 0, cam.w, cam.h);

  sc.ground.draw(ctx, cam);

  // aides au sol (sous les objets)
  if (sc.parcelHover) diamond(ctx, cam, sc.parcelHover, 'rgba(255,220,120,.16)');
  for (const q of sc.queue) diamond(ctx, cam, { x: q.x, y: q.y, w: 1, h: 1 }, 'rgba(255,190,60,.28)');
  if (sc.selection) for (const s of sc.selection) diamond(ctx, cam, { x: s.x, y: s.y, w: 1, h: 1 }, s.ok ? 'rgba(80,220,120,.4)' : 'rgba(230,70,60,.4)');
  if (sc.ghost) {
    const it = ITEMS[sc.ghost.item];
    diamond(ctx, cam, { x: sc.ghost.x, y: sc.ghost.y, w: it.fw, h: it.fh }, sc.ghost.ok ? 'rgba(80,220,120,.38)' : 'rgba(230,70,60,.42)');
  }

  // objets triés par profondeur (x + y) : le fond d'abord
  const list: Drawable[] = [];
  const visible = (x: number, y: number, up = 260) => {
    const [sx, sy] = proj(cam, x, y);
    const m = 200 * cam.z;
    return sx > -m && sx < cam.w + m && sy > -40 * cam.z && sy < cam.h + up * cam.z;
  };

  const w = sc.world;
  for (let i = 0; i < N * N; i++) {
    const p = w.props[i];
    if (!p || !visible(p.x, p.y)) continue;
    list.push({ depth: p.x + p.y, draw: () => drawSprite(ctx, cam, p.def.sprite, p.x, p.y, p.def.scale, timeMs, false, sc.greyAt(p.x, p.y)) });
  }
  for (const d of sc.decor) {
    if (!visible(d.x, d.y)) continue;
    list.push({ depth: d.top ? 1e6 : d.x + d.y, draw: () => drawSprite(ctx, cam, d.sprite, d.x, d.y, d.scale, timeMs, d.flip, d.parcel !== undefined && !d.top) });
  }
  for (const p of sc.placed) {
    const it = ITEMS[p.item];
    const depth = p.x + p.y + (it.fw + it.fh) / 2;
    if (p.view && p.view.hidden) continue;
    if (p.progress !== undefined) {
      const r = { x: p.x, y: p.y, w: it.fw, h: it.fh };
      const corners: [number, number][] = [
        [r.x + 0.12, r.y + 0.12],
        [r.x + r.w - 0.12, r.y + 0.12],
        [r.x + 0.12, r.y + r.h - 0.12],
        [r.x + r.w - 0.12, r.y + r.h - 0.12],
      ];
      for (const [x, y] of corners) list.push({ depth: x + y, draw: () => drawSprite(ctx, cam, 'post', x, y, 1, timeMs) });
      if (p.pile) {
        const pile = p.pile;
        list.push({ depth: pile.x + pile.y, draw: () => drawLogPile(ctx, cam, pile.x, pile.y, p.progress!) });
      }
      list.push({ depth, draw: () => drawConstruction(ctx, cam, p.item, p.x, p.y, p.progress!) });
    } else {
      const v = p.view && !p.view.hidden ? p.view : null;
      list.push({
        depth: depth + (v ? v.dx + v.dy : 0),
        draw: () => {
          if (v && v.lift > 0) shadow(ctx, cam, p.x + it.fw / 2, p.y + it.fh / 2, it.px / 3);
          drawItem(ctx, cam, p.item, p.x + (v?.dx ?? 0), p.y + (v?.dy ?? 0), v?.alpha ?? 1, v?.lift ?? 0);
        },
      });
    }
  }
  for (const e of sc.extras) {
    list.push({ depth: e.x + e.y, draw: () => drawWide(ctx, cam, e.sprite, e.x, e.y, e.px, e.flip) });
  }
  const hero = sc.hero;
  list.push({ depth: hero.x + hero.y + 0.01, draw: () => drawHero(ctx, cam, hero, timeMs) });

  list.sort((a, b) => a.depth - b.depth);
  for (const d of list) d.draw();

  // fantôme du placement, par-dessus tout, avec la raison s'il est rouge
  if (sc.ghost) {
    ctx.globalAlpha = 0.6;
    drawItem(ctx, cam, sc.ghost.item, sc.ghost.x, sc.ghost.y, 1, 0);
    ctx.globalAlpha = 1;
    if (!sc.ghost.ok && sc.ghost.why) {
      const it = ITEMS[sc.ghost.item];
      const [sx, sy] = proj(cam, sc.ghost.x + it.fw / 2, sc.ghost.y + it.fh / 2);
      bubble(ctx, sx, sy - 30 * cam.z, sc.ghost.why, cam.z);
    }
  }

  drawFx(ctx, cam);

  if (sc.night) {
    ctx.fillStyle = 'rgba(12,18,40,.2)';
    ctx.fillRect(0, 0, cam.w, cam.h);
  }
}

function diamond(ctx: CanvasRenderingContext2D, cam: Camera, r: Rect, color: string) {
  const pts = [proj(cam, r.x, r.y), proj(cam, r.x + r.w, r.y), proj(cam, r.x + r.w, r.y + r.h), proj(cam, r.x, r.y + r.h)];
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = color.replace(/[\d.]+\)$/, '0.9)');
  ctx.lineWidth = Math.max(1, cam.z * 0.75);
  ctx.stroke();
}

function shadow(ctx: CanvasRenderingContext2D, cam: Camera, x: number, y: number, r: number) {
  const [sx, sy] = proj(cam, x, y);
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath();
  ctx.ellipse(sx, sy, r * cam.z, (r / 2.5) * cam.z, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Bulle de texte (raison du refus). */
function bubble(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, z: number) {
  const fs = Math.max(12, Math.round(6 * z));
  ctx.font = `600 ${fs}px system-ui, sans-serif`;
  const tw = ctx.measureText(text).width;
  const pw = tw + fs;
  const ph = fs * 1.7;
  const left = Math.round(x - pw / 2);
  const top = Math.round(y - ph);
  ctx.fillStyle = 'rgba(30,20,20,.9)';
  ctx.beginPath();
  ctx.roundRect(left, top, pw, ph, fs / 2);
  ctx.moveTo(x - fs / 2, top + ph);
  ctx.lineTo(x, top + ph + fs / 2);
  ctx.lineTo(x + fs / 2, top + ph);
  ctx.fill();
  ctx.fillStyle = '#ffd5cc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, top + ph / 2);
  ctx.textAlign = 'start';
  ctx.textBaseline = 'alphabetic';
}

/** Image à la position pixel-art (ax, ay) = milieu du bas, agrandie de `scale`. */
function blit(ctx: CanvasRenderingContext2D, cam: Camera, im: Img, ax: number, ay: number, scale: number, flip = false) {
  const z = cam.z * scale;
  const w = Math.round(im.width * z);
  const h = Math.round(im.height * z);
  const [sx, sy] = artToScreen(cam, ax, ay);
  const left = Math.round(sx - w / 2);
  const top = Math.round(sy) - h;
  if (flip) {
    ctx.save();
    ctx.translate(left + w, top);
    ctx.scale(-1, 1);
    ctx.drawImage(im, 0, 0, w, h);
    ctx.restore();
  } else ctx.drawImage(im, left, top, w, h);
}

/** Décor posé au sol au point (x, y). */
function drawSprite(ctx: CanvasRenderingContext2D, cam: Camera, ref: SpriteRef, x: number, y: number, scale: number, timeMs: number, flip = false, gray = false) {
  const im0 = frameOf(ref, timeMs);
  if (!im0) return;
  const im = gray ? grey(im0) : im0;
  const [ax, ay] = isoToArt(x, y);
  blit(ctx, cam, im, ax, ay + 3 * scale, scale, flip);
}

/** Sprite à une largeur donnée (camions). */
function drawWide(ctx: CanvasRenderingContext2D, cam: Camera, name: ImageName, x: number, y: number, px: number, flip: boolean) {
  const im = img(name);
  if (!im) return;
  const [ax, ay] = isoToArt(x, y);
  blit(ctx, cam, im, ax, ay + 10, px / im.width, flip);
}

/** Position pixel-art (milieu du bas) et échelle d'un objet posé en (x, y). */
function itemBox(id: ItemId, x: number, y: number) {
  const it = ITEMS[id];
  const im = img(it.sprite);
  const s = spriteScale(id);
  const [cx, cy] = isoToArt(x + it.fw / 2, y + it.fh / 2);
  // le bas du sprite = la pointe avant de l'empreinte (réduite comme le sprite)
  return { im, s, ax: cx, ay: cy + (it.fw + it.fh) * 8 * FILL };
}

function drawItem(ctx: CanvasRenderingContext2D, cam: Camera, id: ItemId, x: number, y: number, alpha: number, lift: number) {
  const { im, s, ax, ay } = itemBox(id, x, y);
  if (!im) return;
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * alpha;
  blit(ctx, cam, im, ax, ay - lift, s);
  ctx.globalAlpha = a;
}

/**
 * Chantier : silhouette à 13 %, puis les tranches finies (de bas en haut), puis la tranche
 * en cours qui se dessine de gauche à droite avec une petite planche au bord.
 */
function drawConstruction(ctx: CanvasRenderingContext2D, cam: Camera, id: ItemId, x: number, y: number, progress: number) {
  const { im, s, ax, ay } = itemBox(id, x, y);
  if (!im) return;
  drawItem(ctx, cam, id, x, y, 0.13, 0);
  const z = cam.z * s;
  const W = Math.round(im.width * z);
  const H = Math.round(im.height * z);
  const [sx, sy] = artToScreen(cam, ax, ay);
  const left = Math.round(sx - W / 2);
  const bottom = Math.round(sy);
  const { n, done, f } = sliceState(id, progress);
  const srcSlice = im.height / n;
  const dstSlice = H / n;
  if (done > 0) {
    const srcY = im.height - done * srcSlice;
    const dstTop = Math.round(bottom - done * dstSlice);
    ctx.drawImage(im, 0, srcY, im.width, done * srcSlice, left, dstTop, W, bottom - dstTop);
  }
  if (done < n && f > CHOP_PART) {
    const part = (f - CHOP_PART) / (1 - CHOP_PART);
    const srcY = im.height - (done + 1) * srcSlice;
    const dstTop = Math.round(bottom - (done + 1) * dstSlice);
    const dstBot = Math.round(bottom - done * dstSlice);
    const dstW = Math.max(1, Math.round(W * part));
    ctx.drawImage(im, 0, srcY, im.width * part, srcSlice, left, dstTop, dstW, dstBot - dstTop);
    const pz = cam.z;
    const ph = Math.max(Math.round(2 * pz), dstBot - dstTop);
    const pw = Math.round(8 * pz);
    const px = left + dstW - Math.round(pw / 2);
    ctx.fillStyle = '#5a3a1e';
    ctx.fillRect(px - Math.round(pz), dstTop - Math.round(pz), pw + 2 * Math.round(pz), ph + 2 * Math.round(pz));
    ctx.fillStyle = '#c8914a';
    ctx.fillRect(px, dstTop, pw, ph);
  }
}

/** Tas de rondins : de 1 à 10 bûches empilées selon l'avancement. */
function drawLogPile(ctx: CanvasRenderingContext2D, cam: Camera, x: number, y: number, progress: number) {
  const im = img('log');
  if (!im) return;
  const count = 1 + Math.floor(progress * 9.99);
  const [ax, ay] = isoToArt(x, y);
  const rows = [4, 3, 2, 1];
  let i = 0;
  const scale = 0.6;
  const lw = im.width * scale;
  const lh = im.height * scale;
  for (let row = 0; row < rows.length && i < count; row++)
    for (let c = 0; c < rows[row] && i < count; c++, i++) {
      const ox = (c - (rows[row] - 1) / 2) * lw * 0.42;
      const oy = -row * lh * 0.42 + c * 1.5 - (rows[row] - 1) * 0.75;
      blit(ctx, cam, im, ax + ox, ay + 4 + oy, scale);
    }
}

/** Le héros : ses pieds (calculés sur les pixels) sont posés exactement sur son point au sol. */
function drawHero(ctx: CanvasRenderingContext2D, cam: Camera, hero: Hero, timeMs: number) {
  const im = frameOf(hero.anim(), timeMs, hero.animStart);
  if (!im) return;
  const [sx, sy] = proj(cam, hero.x, hero.y);
  const z = cam.z;
  if (!hero.atDesk) {
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 11 * z, 4 * z, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const foot = footOf(im);
  const w = Math.round(im.width * z);
  const h = Math.round(im.height * z);
  const fx = hero.flip ? im.width - foot.x : foot.x;
  const left = Math.round(sx - fx * z);
  const top = Math.round(sy - foot.y * z);
  if (hero.flip) {
    ctx.save();
    ctx.translate(left + w, top);
    ctx.scale(-1, 1);
    ctx.drawImage(im, 0, 0, w, h);
    ctx.restore();
  } else ctx.drawImage(im, left, top, w, h);
}

/** Point pixel-art où l'outil du héros touche (pour les effets). */
export function toolPoint(hero: Hero): [number, number] {
  const [ax, ay] = isoToArt(hero.x, hero.y);
  const dir = hero.flip ? -1 : 1;
  return hero.mode === 'chop' ? [ax + dir * 26, ay - 14] : [ax + dir * 20, ay - 12];
}

/** Haut d'un objet posé (pour la gerbe de fin). */
export function itemTop(id: ItemId, x: number, y: number): { ax: number; ay: number; w: number; h: number } {
  const { im, s, ax, ay } = itemBox(id, x, y);
  return { ax, ay, w: (im?.width ?? 64) * s, h: (im?.height ?? 64) * s };
}
