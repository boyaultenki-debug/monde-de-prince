// Le monde : sol, arbres et décor, objets des paliers.
// Tout est calculé à partir du nombre d'heures : pas d'état caché.
import type { AssetName, SpriteRef } from '../assets';
import {
  GROUND_PATCHES,
  PLOT_GROWTH,
  SLOTS,
  STAGES,
  type Slot,
  type SlotId,
  type Stage,
} from '../data/stages';

/** Taille de la parcelle de départ (tuiles 0 à 13). */
export const BASE = 14;
/** Agrandissement maximum prévu de chaque côté (en tuiles). */
const MAX_EXT = 12;
const MIN = -MAX_EXT;
const MAX = BASE - 1 + MAX_EXT;

/** Un objet à dessiner, posé au sol au point (x, y). */
export interface WorldObject {
  sprite: SpriteRef;
  x: number;
  y: number;
}

interface Decor extends WorldObject {
  sprite: AssetName;
  /** arbre de lisière : visible seulement au bord de la parcelle */
  edge: boolean;
}

export interface Bounds {
  lo: number;
  hi: number;
}

/** Générateur pseudo-aléatoire : la même graine donne toujours le même monde. */
function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

const TREES: AssetName[] = [
  'tree_pine', 'tree_pine_small', 'tree_pine_tall', 'tree_oak', 'tree_birch',
  'tree_apple', 'tree_pine', 'tree_pine', 'tree_oak',
];
const SMALL_DECOR: AssetName[] = [
  'bush_1', 'bush_2', 'flowers_white', 'flowers_yellow', 'flowers_red',
  'rock_1', 'rock_2', 'fern', 'mushroom', 'stump',
];

export class World {
  private ground: AssetName[][] = []; // ground[y - MIN][x - MIN]
  private decor: Decor[] = [];
  private cache = { key: '', objects: [] as WorldObject[], farTrees: [] as WorldObject[] };

  constructor() {
    this.generate();
  }

  // ---------------------------------------------------------
  //  Génération (une seule fois au démarrage)
  // ---------------------------------------------------------
  private generate() {
    for (let y = MIN; y <= MAX; y++) this.ground.push(new Array<AssetName>(MAX - MIN + 1).fill('grass_1'));

    // 1) La parcelle de départ : exactement le même tirage que le prototype.
    const R = rng(7);
    const N = BASE;
    const CAMP = { x: 4, y: 8 };
    const SITE = { x: 8, y: 5 };
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const r = R();
        this.setGround(x, y, r < 0.55 ? 'grass_1' : r < 0.85 ? 'grass_2' : 'grass_dry');
      }
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        if (Math.hypot(x - CAMP.x, y - CAMP.y) < 1.6) this.setGround(x, y, 'dirt');
        if (Math.abs(x - SITE.x) <= 1.5 && Math.abs(y - SITE.y) <= 1.5) this.setGround(x, y, 'dirt');
      }
    const near = (x: number, y: number, p: { x: number; y: number }, r: number) => Math.hypot(x - p.x, y - p.y) < r;
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const edge = x < 2 || y < 2 || x > N - 3 || y > N - 3;
        if (near(x, y, CAMP, 2.6) || near(x, y, SITE, 2.6)) continue;
        const r = R();
        if (edge && r < 0.55) this.decor.push({ sprite: TREES[Math.floor(R() * TREES.length)], x, y, edge: true });
        else if (!edge && r < 0.12)
          this.decor.push({ sprite: SMALL_DECOR[Math.floor(R() * 10)], x: x + 0.3, y: y + 0.3, edge: false });
      }
    this.decor.push(
      { sprite: 'rock_big', x: 11, y: 9, edge: false },
      { sprite: 'tree_dead', x: 2.5, y: 6.5, edge: false },
      { sprite: 'firewood_stack', x: 3, y: 10, edge: false },
    );

    // 2) Les terres autour, révélées quand la parcelle s'agrandit.
    //    Chaque tuile a un arbre possible (s'il est en lisière) et un petit décor possible (s'il est à l'intérieur).
    const R2 = rng(2024);
    for (let y = MIN; y <= MAX; y++)
      for (let x = MIN; x <= MAX; x++) {
        if (x >= 0 && x < N && y >= 0 && y < N) continue;
        const r = R2();
        this.setGround(x, y, r < 0.55 ? 'grass_1' : r < 0.85 ? 'grass_2' : 'grass_dry');
        if (R2() < 0.55) this.decor.push({ sprite: TREES[Math.floor(R2() * TREES.length)], x, y, edge: true });
        if (R2() < 0.1)
          this.decor.push({ sprite: SMALL_DECOR[Math.floor(R2() * 10)], x: x + 0.3, y: y + 0.3, edge: false });
      }
  }

  private setGround(x: number, y: number, t: AssetName) {
    this.ground[y - MIN][x - MIN] = t;
  }

  // ---------------------------------------------------------
  //  Questions sur le monde à un instant donné (h = heures)
  // ---------------------------------------------------------

  /** Tuiles ajoutées de chaque côté de la parcelle de départ. */
  ext(h: number): number {
    let e = 0;
    for (const [hh, v] of PLOT_GROWTH) if (h >= hh) e = v;
    return Math.min(e, MAX_EXT);
  }

  /** Première et dernière tuile de la parcelle (identiques en x et en y). */
  bounds(h: number): Bounds {
    const e = this.ext(h);
    return { lo: -e, hi: BASE - 1 + e };
  }

  /** Index du dernier palier atteint. */
  stageIndex(h: number): number {
    let i = 0;
    for (let k = 0; k < STAGES.length; k++) if (h >= STAGES[k].h) i = k;
    return i;
  }

  stage(h: number): Stage {
    return STAGES[this.stageIndex(h)];
  }

  /** Niveau de richesse actuel (index dans TIERS). */
  tier(h: number): number {
    let t = 0;
    for (const s of STAGES) if (h >= s.h && s.tier !== undefined) t = s.tier;
    return t;
  }

  /** Sprite de chaque emplacement après tous les paliers atteints. */
  slots(h: number): Map<SlotId, SpriteRef> {
    const out = new Map<SlotId, SpriteRef>();
    for (const s of STAGES) {
      if (h < s.h) break;
      if (!s.set) continue;
      for (const [id, sprite] of Object.entries(s.set) as [SlotId, SpriteRef | null][]) {
        if (sprite) out.set(id, sprite);
        else out.delete(id);
      }
    }
    return out;
  }

  /** Sol de la tuile (x, y), ou null si elle est hors de la parcelle. */
  groundAt(x: number, y: number, h: number): AssetName | null {
    const { lo, hi } = this.bounds(h);
    if (x < lo || x > hi || y < lo || y > hi) return null;
    return this.patchAt(x, y, h) ?? this.ground[y - MIN][x - MIN];
  }

  private patchAt(x: number, y: number, h: number): AssetName | null {
    let t: AssetName | null = null;
    for (const p of GROUND_PATCHES)
      if (h >= p.h && x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1) t = p.tile;
    return t;
  }

  /** Tous les objets visibles (décor + objets des paliers), pas encore triés. */
  objects(h: number): WorldObject[] {
    const { lo, hi } = this.bounds(h);
    const key = `${this.stageIndex(h)}|${lo}`;
    if (this.cache.key === key) return this.cache.objects;

    const slots = this.slots(h);
    const placed: WorldObject[] = [];
    const clearZones: { x: number; y: number; r: number }[] = [];
    for (const [id, sprite] of slots) {
      const s: Slot = SLOTS[id];
      placed.push({ sprite, x: s.x, y: s.y });
      clearZones.push({ x: s.x, y: s.y, r: s.clear ?? 0.9 });
    }

    const visible: WorldObject[] = [];
    const farTrees: WorldObject[] = [];
    for (const d of this.decor) {
      const tx = Math.floor(d.x);
      const ty = Math.floor(d.y);
      if (tx < lo || tx > hi || ty < lo || ty > hi) continue;
      const distToEdge = Math.min(tx - lo, hi - tx, ty - lo, hi - ty);
      // arbres : seulement en lisière ; petit décor : seulement à l'intérieur
      if (d.edge !== distToEdge < 2) continue;
      if (this.patchAt(tx, ty, h)) continue;
      if (clearZones.some((z) => Math.hypot(d.x - z.x, d.y - z.y) < z.r)) continue;
      visible.push(d);
      // arbres du fond (en haut de l'écran) : le héros peut aller les couper en restant de dos
      if (d.edge && (tx - lo < 2 || ty - lo < 2)) farTrees.push(d);
    }

    this.cache = { key, objects: [...visible, ...placed], farTrees };
    return this.cache.objects;
  }

  /** Arbres de lisière au fond de la parcelle (où le héros va couper du bois). */
  farTrees(h: number): WorldObject[] {
    this.objects(h);
    return this.cache.farTrees;
  }
}
