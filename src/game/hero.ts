// Le héros : il marche jusqu'à l'endroit de sa tâche et joue l'animation qui va avec.
// Quand le minuteur est arrêté, il retourne au camp.
import { REACTION_SECONDS } from '../data/config';
import { ANIMS, type AnimName, type SpriteRef } from '../data/sprites';
import { frameIndex, hasSprite } from '../render/sprites';
import type { Spot } from './site';

/** Quelqu'un qui se déplace sur la grille. */
export class Walker {
  x: number;
  y: number;
  tx: number;
  ty: number;
  /** vrai si le sprite doit être retourné (il va vers la gauche de l'écran) */
  flip = false;
  /** vrai s'il va vers le haut de l'écran (on le voit de dos) */
  back = false;
  moving = false;

  constructor(x: number, y: number, public speed: number) {
    this.x = this.tx = x;
    this.y = this.ty = y;
  }

  goTo(x: number, y: number) {
    this.tx = x;
    this.ty = y;
  }

  /** Avance vers la destination. Renvoie vrai s'il est arrivé. */
  step(dt: number, mul = 1): boolean {
    const dx = this.tx - this.x;
    const dy = this.ty - this.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.04) {
      const sp = Math.min(this.speed * mul * dt, d);
      this.x += (dx / d) * sp;
      this.y += (dy / d) * sp;
      this.flip = dx - dy < 0;
      this.back = dx + dy < 0;
      this.moving = true;
      return false;
    }
    this.x = this.tx;
    this.y = this.ty;
    this.moving = false;
    return true;
  }
}

/** Animations de travail. */
export type WorkAnim = 'chop' | 'hammer' | 'dig' | 'barrow' | 'read' | 'laptop';

/** Ce que le héros doit faire maintenant : une animation, à une des places proposées. */
export interface Work {
  anim: WorkAnim;
  spots: Spot[];
}

type Mode = 'rest' | 'walk' | WorkAnim | 'victory' | 'idea' | 'cheer';

const ANIM_OF: Record<WorkAnim, AnimName> = {
  chop: 'hero_chop',
  hammer: 'hero_hammer',
  dig: 'hero_dig',
  barrow: 'hero_barrow',
  read: 'hero_read',
  laptop: 'hero_laptop',
};

export class Hero extends Walker {
  mode: Mode = 'rest';
  /** heure (ms) de début de l'animation en cours, pour la démarrer à la frame 1 */
  animStart = 0;
  private reacts: { mode: 'victory' | 'idea' | 'cheer'; left: number }[] = [];
  private spot: Spot | null = null;
  private lastFrame = -1;

  constructor(private rest: { x: number; y: number }) {
    super(rest.x, rest.y, 1.8);
  }

  /** Petite réaction sur place (victoire, idée, fête de fin de palier). */
  reaction(mode: 'victory' | 'idea' | 'cheer', seconds = REACTION_SECONDS) {
    if (this.reacts.length < 3) this.reacts.push({ mode, left: seconds });
  }

  get place(): Spot | null {
    return this.spot;
  }

  /**
   * Avance d'une image. `speedMul` = accélération du mode test (il marche plus vite).
   * Renvoie l'animation de travail à l'image où l'outil touche (pour les effets).
   */
  update(dt: number, nowMs: number, work: Work | null, speedMul = 1): WorkAnim | null {
    const r = this.reacts[0];
    if (r) {
      r.left -= dt;
      this.setMode(r.mode, nowMs);
      if (r.left <= 0) this.reacts.shift();
      return null;
    }

    let target: Spot;
    if (!work || !work.spots.length) {
      this.spot = null;
      target = { x: this.rest.x, y: this.rest.y, flip: false };
    } else {
      // on garde la même place tant qu'elle reste proposée
      if (!this.spot || !work.spots.some((s) => s.x === this.spot!.x && s.y === this.spot!.y))
        this.spot = work.spots[Math.floor(Math.random() * work.spots.length)];
      target = this.spot;
    }
    this.goTo(target.x, target.y);

    const arrived = this.step(dt, Math.min(12, Math.sqrt(speedMul)));
    if (!arrived) {
      this.setMode('walk', nowMs);
      return null;
    }
    this.flip = target.flip;
    this.back = false;
    this.setMode(work ? work.anim : 'rest', nowMs);

    if (!work) return null;
    const anim = ANIM_OF[work.anim];
    const hit = (ANIMS[anim] as { hit?: number }).hit;
    if (hit === undefined) return null;
    const i = frameIndex(anim, nowMs, this.animStart);
    const touched = i !== this.lastFrame && i === hit;
    this.lastFrame = i;
    return touched ? work.anim : null;
  }

  private setMode(m: Mode, nowMs: number) {
    if (m !== this.mode) {
      this.animStart = nowMs;
      this.lastFrame = -1;
    }
    this.mode = m;
  }

  /** Assis au bureau (le sprite contient la table) ? */
  get atDesk(): boolean {
    return this.mode === 'laptop';
  }

  /** Animation à afficher maintenant. Jamais de vue de dos pour travailler. */
  anim(): SpriteRef {
    let a: AnimName;
    switch (this.mode) {
      case 'walk':
        a = this.back ? 'hero_walk_back' : 'hero_walk_front';
        break;
      case 'rest':
        a = 'hero_idle_front';
        break;
      case 'victory':
        a = 'hero_victory';
        break;
      case 'idea':
        a = 'hero_idea';
        break;
      case 'cheer':
        a = 'hero_cheer';
        break;
      default:
        a = ANIM_OF[this.mode];
    }
    return hasSprite(a) ? a : 'hero_idle_front';
  }
}
