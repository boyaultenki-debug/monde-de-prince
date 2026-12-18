// La carte : 36 × 36 cases en 3 × 3 blocs de 12. Générée une fois (graine fixe),
// puis modifiée par le joueur (sols, props retirés) : ces modifications sont gardées
// dans la sauvegarde et réappliquées au chargement.
//
// Coordonnées : la case (x, y) couvre [x, x+1) × [y, y+1). x augmente vers le
// bas-droite de l'écran, y vers le bas-gauche.
import { START } from '../data/config';
import {
  BEACH_SEA_FROM_Y,
  BIOMES,
  BLOCK,
  FOREST_BLOCKS,
  FOREST_PROPS,
  MAP,
  MEADOW_PROPS,
  PARCELS,
  START_BLOCK,
  type Parcel,
  type PropDef,
} from '../data/parcels';
import type { AssetName, SpriteRef } from '../data/sprites';
import { GROUNDS, type GroundId, type WaterLevel } from '../data/terrain';

export const N = MAP;
const S0 = { x: START_BLOCK.bx * BLOCK, y: START_BLOCK.by * BLOCK };

/** Une empreinte au sol : w × h cases à partir de (x, y). */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Un prop posé sur une case (arbre, rocher, objet de biome). */
export interface Prop {
  def: PropDef;
  /** position au sol (centre de la case + petit décalage) */
  x: number;
  y: number;
}

/** Décor fixe (camp, clôtures, panneaux) : ne se retire pas avec les outils de terrain. */
export interface Decor {
  sprite: SpriteRef;
  x: number;
  y: number;
  scale: number;
  /** la tente disparaît après la première construction */
  tent?: boolean;
  /** clôture / panneau d'une parcelle (disparaît à l'achat) */
  parcel?: number;
  /** sprite retourné (clôtures le long de l'axe y) */
  flip?: boolean;
  /** toujours dessiné par-dessus (panneaux à vendre / vendu, pour qu'aucun arbre ne les cache) */
  top?: boolean;
}

/** Générateur pseudo-aléatoire : la même graine donne toujours le même monde. */
function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

function pick<T>(R: () => number, list: T[], weight: (t: T) => number): T {
  const total = list.reduce((a, t) => a + weight(t), 0);
  let r = R() * total;
  for (const t of list) {
    r -= weight(t);
    if (r <= 0) return t;
  }
  return list[list.length - 1];
}

export class World {
  /** sol actuel de chaque case */
  readonly ground: GroundId[] = [];
  /** prop actuel de chaque case (null = rien) */
  readonly props: (Prop | null)[] = [];
  /** cases où l'on ne peut rien faire (camp, poste de travail, souche) */
  private reservedSet = new Set<number>();
  readonly decor: Decor[] = [];
  /** à chaque modification du sol : numéro du bloc à redessiner */
  onGroundChange: (bx: number, by: number) => void = () => {};

  /** points remarquables de la zone de départ (cases globales) */
  readonly office = { x: S0.x + START.office.x + 0.5, y: S0.y + START.office.y + 0.5 };
  readonly stump = { x: S0.x + START.stump.x + 0.5, y: S0.y + START.stump.y + 0.5 };
  readonly rest = { x: S0.x + START.camp.x1 + 0.7, y: S0.y + START.camp.y1 + 0.9 };

  constructor() {
    this.generate();
  }

  // ---------------------------------------------------------
  //  Génération
  // ---------------------------------------------------------
  private generate() {
    const R = rng(7);
    for (let i = 0; i < N * N; i++) {
      this.ground.push('grass');
      this.props.push(null);
    }
    for (let by = 0; by < 3; by++)
      for (let bx = 0; bx < 3; bx++) {
        if (bx === START_BLOCK.bx && by === START_BLOCK.by) this.genStart(R);
        else if (FOREST_BLOCKS.some((f) => f.bx === bx && f.by === by)) this.genForest(R, bx, by);
        else {
          const p = PARCELS.findIndex((q) => q.bx === bx && q.by === by);
          if (p >= 0) this.genParcel(R, p);
        }
      }
  }

  private setProp(R: () => number, x: number, y: number, def: PropDef) {
    const j = () => (R() - 0.5) * 0.3;
    this.props[this.idx(x, y)] = { def, x: x + 0.5 + j(), y: y + 0.5 + j() };
  }

  private genStart(R: () => number) {
    const L = START.lake;
    const C = START.camp;
    for (let ly = 0; ly < BLOCK; ly++)
      for (let lx = 0; lx < BLOCK; lx++) {
        const x = S0.x + lx;
        const y = S0.y + ly;
        const i = this.idx(x, y);
        const inLake = lx >= L.x0 && lx <= L.x1 && ly >= L.y0 && ly <= L.y1;
        const lakeCore = lx > L.x0 && lx < L.x1 && ly > L.y0 && ly < L.y1;
        if (inLake) this.ground[i] = lakeCore ? 'deep' : 'shallow';
        else if (Math.hypot(lx - (C.x0 + C.x1) / 2, ly - (C.y0 + C.y1) / 2) < 2.2) this.ground[i] = 'dirt';
        const inCamp = lx >= C.x0 - 1 && lx <= C.x1 + 1 && ly >= C.y0 - 1 && ly <= C.y1 + 1;
        const nearOffice = Math.abs(lx - START.office.x) <= 1 && Math.abs(ly - START.office.y) <= 1;
        const nearStump = Math.abs(lx - START.stump.x) <= 1 && Math.abs(ly - START.stump.y) <= 1;
        if ((lx >= C.x0 && lx <= C.x1 && ly >= C.y0 && ly <= C.y1) || (lx === START.stump.x && ly === START.stump.y))
          this.reservedSet.add(i);
        if (nearOffice) this.reservedSet.add(i);
        const r = R();
        if (inLake || inCamp || nearOffice || nearStump) continue;
        const edge = Math.min(lx, ly, BLOCK - 1 - lx, BLOCK - 1 - ly);
        if (edge < START.forestBand && r < START.forestDensity) this.setProp(R, x, y, pick(R, FOREST_PROPS, (p) => p.weight));
        else if (edge >= START.forestBand && r < START.meadowDensity) this.setProp(R, x, y, pick(R, MEADOW_PROPS, (p) => p.weight));
      }
    // le camp
    const cx = S0.x + C.x0;
    const cy = S0.y + C.y0;
    this.decor.push(
      { sprite: 'tent', x: cx + 1.2, y: cy + 0.9, scale: 2, tent: true },
      { sprite: 'campfire_lit', x: cx + 2.4, y: cy + 2.3, scale: 1.2 },
      { sprite: 'sleeping_bag', x: cx + 0.6, y: cy + 2.4, scale: 1.2 },
      { sprite: 'backpack', x: cx + 0.3, y: cy + 1.4, scale: 1 },
      { sprite: 'barrel', x: cx + 2.8, y: cy + 0.5, scale: 1 },
      { sprite: 'crate_1', x: cx + 2.9, y: cy + 1.3, scale: 1 },
      { sprite: 'cooler', x: cx + 1.6, y: cy + 2.8, scale: 1 },
      { sprite: 'camp_chair', x: cx + 2.9, y: cy + 2.8, scale: 1 },
      { sprite: 'stump', x: this.stump.x, y: this.stump.y, scale: 1.5 },
      { sprite: 'firewood_stack', x: this.stump.x - 0.7, y: this.stump.y + 0.6, scale: 1.1 },
    );
  }

  private genForest(R: () => number, bx: number, by: number) {
    for (let ly = 0; ly < BLOCK; ly++)
      for (let lx = 0; lx < BLOCK; lx++) {
        const x = bx * BLOCK + lx;
        const y = by * BLOCK + ly;
        if (R() < 0.92) this.setProp(R, x, y, pick(R, FOREST_PROPS, (p) => p.weight));
      }
  }

  private genParcel(R: () => number, p: number) {
    const parcel = PARCELS[p];
    const biome = BIOMES[parcel.biome];
    const x0 = parcel.bx * BLOCK;
    const y0 = parcel.by * BLOCK;
    for (let ly = 0; ly < BLOCK; ly++)
      for (let lx = 0; lx < BLOCK; lx++) {
        const x = x0 + lx;
        const y = y0 + ly;
        const i = this.idx(x, y);
        const g = pick(R, biome.grounds as [GroundId, number][], (gw) => gw[1])[0];
        this.ground[i] = g;
        // la plage : la mer au bord de la carte
        if (parcel.biome === 'beach' && ly >= BEACH_SEA_FROM_Y) {
          this.ground[i] = 'sea';
          continue;
        }
        if (R() < biome.density) this.setProp(R, x, y, pick(R, biome.props as PropDef[], (q) => q.weight));
      }
    this.addFences(p);
  }

  /** Clôture tout autour de la parcelle, avec le panneau "à vendre" côté zone de départ. */
  private addFences(p: number) {
    const q = PARCELS[p];
    const x0 = q.bx * BLOCK;
    const y0 = q.by * BLOCK;
    const x1 = x0 + BLOCK;
    const y1 = y0 + BLOCK;
    // pas de clôture dans la mer
    const land = (x: number, y: number) => this.ground[this.idx(Math.min(N - 1, x), Math.min(N - 1, y))] !== 'sea';
    for (let i = 0; i < BLOCK; i++) {
      // bords le long de x (y constant) et le long de y (x constant)
      if (land(x0 + i, y0)) this.decor.push({ sprite: 'fence_x', x: x0 + i + 0.5, y: y0 + 0.02, scale: 0.75, parcel: p });
      if (land(x0 + i, y1 - 1)) this.decor.push({ sprite: 'fence_x', x: x0 + i + 0.5, y: y1 - 0.02, scale: 0.75, parcel: p });
      if (land(x0, y0 + i)) this.decor.push({ sprite: 'fence_x', x: x0 + 0.02, y: y0 + i + 0.5, scale: 0.75, parcel: p, flip: true });
      if (land(x1 - 1, y0 + i)) this.decor.push({ sprite: 'fence_x', x: x1 - 0.02, y: y0 + i + 0.5, scale: 0.75, parcel: p, flip: true });
    }
    const s = this.signSpot(p);
    this.decor.push({ sprite: 'sign_for_sale', x: s.x, y: s.y, scale: 1.2, parcel: p, top: true });
  }

  /** Où est planté le panneau d'une parcelle : au milieu du bord tourné vers la zone de départ. */
  signSpot(p: number): { x: number; y: number } {
    const q = PARCELS[p];
    const cx = q.bx * BLOCK + BLOCK / 2;
    const cy = q.by * BLOCK + BLOCK / 2;
    const dx = Math.sign(START_BLOCK.bx - q.bx);
    const dy = Math.sign(START_BLOCK.by - q.by);
    return { x: cx + dx * (BLOCK / 2 - 0.7), y: cy + dy * (BLOCK / 2 - 0.7) };
  }

  // ---------------------------------------------------------
  //  Modifications (sauvegardées comme différences)
  // ---------------------------------------------------------
  /** Réapplique les modifications d'une sauvegarde. */
  applyEdits(ground: Record<number, GroundId>, removed: number[]) {
    for (const [k, g] of Object.entries(ground)) if (g in GROUNDS) this.ground[+k] = g;
    for (const i of removed) this.props[i] = null;
  }

  setGround(i: number, g: GroundId) {
    this.ground[i] = g;
    const x = i % N;
    const y = (i - x) / N;
    this.onGroundChange(Math.floor(x / BLOCK), Math.floor(y / BLOCK));
    // la case et ses voisines peuvent changer de rive : on redessine aussi les blocs voisins
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (this.inside(nx, ny) && (Math.floor(nx / BLOCK) !== Math.floor(x / BLOCK) || Math.floor(ny / BLOCK) !== Math.floor(y / BLOCK)))
        this.onGroundChange(Math.floor(nx / BLOCK), Math.floor(ny / BLOCK));
    }
  }

  removeProp(i: number) {
    this.props[i] = null;
  }

  // ---------------------------------------------------------
  //  Questions
  // ---------------------------------------------------------
  idx(x: number, y: number) {
    return y * N + x;
  }

  inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < N && y < N;
  }

  water(x: number, y: number): WaterLevel {
    return this.inside(x, y) ? GROUNDS[this.ground[this.idx(x, y)]].water : 0;
  }

  reserved(x: number, y: number): boolean {
    return this.reservedSet.has(this.idx(x, y));
  }

  /** Parcelle (index dans PARCELS) qui contient la case, ou -1 (départ, forêt). */
  parcelAt(x: number, y: number): number {
    const bx = Math.floor(x / BLOCK);
    const by = Math.floor(y / BLOCK);
    return PARCELS.findIndex((q) => q.bx === bx && q.by === by);
  }

  parcel(p: number): Parcel {
    return PARCELS[p];
  }

  /** La case est-elle au joueur ? (zone de départ + parcelles achetées) */
  owned(x: number, y: number, bought: readonly number[]): boolean {
    if (!this.inside(x, y)) return false;
    const bx = Math.floor(x / BLOCK);
    const by = Math.floor(y / BLOCK);
    if (bx === START_BLOCK.bx && by === START_BLOCK.by) return true;
    const p = this.parcelAt(x, y);
    return p >= 0 && bought.includes(p);
  }

  /** Sprite de sol à dessiner (variante stable par case). */
  groundSprite(x: number, y: number): AssetName {
    const sprites = GROUNDS[this.ground[this.idx(x, y)]].sprites as AssetName[];
    return sprites[((x * 7 + y * 13) >>> 0) % sprites.length];
  }
}

export function overlaps(r: Rect, tx: number, ty: number): boolean {
  return tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h;
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** Cases qui bordent une empreinte (sans les coins). */
export function perimeter(r: Rect): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < r.w; i++) out.push([r.x + i, r.y + r.h], [r.x + i, r.y - 1]);
  for (let i = 0; i < r.h; i++) out.push([r.x + r.w, r.y + i], [r.x - 1, r.y + i]);
  return out;
}
