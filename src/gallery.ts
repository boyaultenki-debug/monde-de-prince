// Page de contrôle (dev) : tous les objets à leur taille réglée, à côté du perso et d'un baril.
// Ouvrir /gallery.html avec le serveur de dev. Rien ici n'est utilisé par le jeu.
import { ITEMS, type ItemId } from './data/items';
import { BIOMES, FOREST_PROPS, MEADOW_PROPS, type PropDef } from './data/parcels';
import { ANIMS, type AnimName, type ImageName } from './data/sprites';
import { GROUNDS } from './data/terrain';
import { TIERS } from './data/tiers';
import { footOf, frameOf, img, loadSprites } from './render/sprites';

const Z = 2; // zoom d'affichage
const out = document.getElementById('out')!;

function section(title: string, h: number): CanvasRenderingContext2D {
  const t = document.createElement('h2');
  t.textContent = title;
  const c = document.createElement('canvas');
  c.width = 1500 * Z;
  c.height = h * Z;
  c.style.width = '1500px';
  out.append(t, c);
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.scale(Z, Z);
  g.font = '7px monospace';
  return g;
}

/** Dessine `name` posé sur la ligne de sol `base`, centré en x, à la largeur `px`. Renvoie la largeur. */
function put(g: CanvasRenderingContext2D, name: ImageName, x: number, base: number, px: number): number {
  const im = img(name);
  if (!im) {
    g.fillStyle = '#f44';
    g.fillText(`?${name}`, x, base);
    return 40;
  }
  const s = px / im.width;
  g.drawImage(im, x, base - im.height * s, px, im.height * s);
  return px;
}

/** Une rangée d'objets avec le perso et un baril au début pour l'échelle. */
function row(g: CanvasRenderingContext2D, y: number, entries: { name: ImageName; px: number; label: string }[]) {
  let x = 6;
  x += put(g, 'hero_idle_front_1', x, y, img('hero_idle_front_1')?.width ?? 32) + 4;
  x += put(g, 'barrel', x, y, img('barrel')?.width ?? 27) + 10;
  for (const e of entries) {
    if (x + e.px > 1490) return;
    const w = put(g, e.name, x, y, e.px);
    g.fillStyle = '#ccc';
    g.fillText(e.label, x, y + 9);
    x += Math.max(w, g.measureText(e.label).width) + 8;
  }
}

async function main() {
  await loadSprites();

  // 1) objets des paliers, rangée par palier
  const g1 = section('Objets des paliers (taille réglée dans src/data/items.ts) — perso + baril pour l’échelle', TIERS.length * 3 * 150 + 20);
  let y = 140;
  TIERS.forEach((t, i) => {
    for (const ids of [t.construction.options, t.plaisirs.options, t.sport.options]) {
      row(g1, y, ids.map((id: ItemId) => ({ name: ITEMS[id].sprite, px: ITEMS[id].px, label: `T${i + 1} ${ITEMS[id].name} ${ITEMS[id].fw}×${ITEMS[id].fh}` })));
      y += 150;
    }
  });

  // 2) sols, tous ramenés à 64 px de large
  const g2 = section('Sols (ramenés à 64 px de large)', 120);
  let x = 6;
  let yy = 40;
  for (const [id, gr] of Object.entries(GROUNDS)) {
    const name = gr.sprites[0] as ImageName;
    const im = img(name);
    if (x > 1430) {
      x = 6;
      yy += 60;
    }
    if (im) g2.drawImage(im, x, yy - im.height * (64 / im.width), 64, im.height * (64 / im.width));
    g2.fillStyle = '#ccc';
    g2.fillText(id, x, yy + 9);
    x += 72;
  }

  // 3) props de biomes
  const groups: [string, PropDef[]][] = [['forêt', FOREST_PROPS], ['prairie', MEADOW_PROPS], ...Object.entries(BIOMES).map(([k, b]) => [k, b.props] as [string, PropDef[]])];
  const g3 = section('Props (avec leur agrandissement)', groups.length * 120);
  groups.forEach(([n, props], i) => {
    row(g3, 100 + i * 120, props.map((p) => ({ name: p.sprite, px: (img(p.sprite)?.width ?? 20) * p.scale, label: `${n}:${p.sprite}` })));
  });

  // 4) animations du perso, ancre des pieds en rouge
  const anims: AnimName[] = ['hero_dig', 'hero_barrow', 'hero_read', 'hero_laptop', 'hero_victory', 'hero_idea', 'hero_chop', 'hero_hammer', 'hero_walk_front', 'hero_walk_back'];
  const g4 = section('Animations (point rouge = ancre des pieds, ligne = sol)', 110);
  const draw = (t: number) => {
    g4.clearRect(0, 0, 1500, 110);
    anims.forEach((a, i) => {
      const im = frameOf(a, t);
      const cx = 40 + i * 140;
      g4.fillStyle = '#556';
      g4.fillRect(cx - 50, 90, 100, 1);
      if (!im) return;
      const f = footOf(im);
      g4.drawImage(im, Math.round(cx - f.x), Math.round(90 - f.y));
      g4.fillStyle = '#f33';
      g4.fillRect(cx - 1, 89, 2, 2);
      g4.fillStyle = '#ccc';
      g4.fillText(`${a} (${ANIMS[a].frames.length})`, cx - 45, 102);
    });
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

main();
