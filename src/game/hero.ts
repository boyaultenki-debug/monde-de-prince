// Le héros et les animaux : ils marchent tout seuls d'un point à un autre.
import type { AnimName } from '../assets';
import { POIS, REST_SPOT, type Action } from '../data/stages';
import { hasSprite } from '../render/sprites';
import type { World } from './world';

/** Quelqu'un qui se déplace sur la grille (héros ou animal). */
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
  /** secondes avant de choisir une nouvelle destination */
  wait = 0;

  constructor(x: number, y: number, public speed: number) {
    this.x = this.tx = x;
    this.y = this.ty = y;
  }

  goTo(x: number, y: number) {
    this.tx = x;
    this.ty = y;
  }

  /** Avance vers la destination. Renvoie vrai à l'instant où il arrive. */
  step(dt: number): boolean {
    const dx = this.tx - this.x;
    const dy = this.ty - this.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.08) {
      const sp = Math.min(this.speed * dt, d);
      this.x += (dx / d) * sp;
      this.y += (dy / d) * sp;
      // à l'écran, gauche/droite dépend de (dx - dy), haut/bas de (dx + dy)
      this.flip = dx - dy < 0;
      this.back = dx + dy < 0;
      this.moving = true;
      return false;
    }
    const arrived = this.moving;
    this.moving = false;
    return arrived;
  }
}

type Mode = 'walk' | 'idle' | 'act' | 'rest' | 'cheer';

/** Un endroit où aller, et ce qu'il y fait. */
interface Target {
  x: number;
  y: number;
  action: Action;
  face?: 'left' | 'right';
}

/** Animation jouée pour chaque action. */
const ACTION_ANIM: Record<Action, AnimName> = {
  idle: 'hero_idle_front',
  chop: 'hero_chop',
  hammer: 'hero_hammer',
  dumbbell: 'hero_dumbbell',
  laptop: 'hero_laptop',
  coffee: 'hero_coffee',
};

export class Hero extends Walker {
  mode: Mode = 'idle';
  action: Action = 'idle';
  /** heure (ms) de début de l'animation en cours, pour la démarrer à la frame 1 */
  animStart = 0;
  private cheerLeft = 0;
  private current: Target | null = null;

  constructor() {
    super(REST_SPOT.x - 0.1, REST_SPOT.y - 0.4, 1.5);
  }

  /** Le héros fête un nouveau palier pendant quelques secondes. */
  cheer(seconds = 2.5) {
    this.cheerLeft = seconds;
  }

  /** À appeler quand on lance ou arrête le minuteur : il change tout de suite de but. */
  replan() {
    this.wait = 0;
  }

  update(dt: number, nowMs: number, running: boolean, h: number, world: World) {
    if (this.cheerLeft > 0) {
      this.cheerLeft -= dt;
      this.setMode('cheer', nowMs);
      return;
    }
    if (this.step(dt)) {
      // il vient d'arriver
      this.wait = running ? 2.5 + Math.random() * 4 : 6;
      if (this.current?.face) this.flip = this.current.face === 'left';
    }
    if (this.moving) {
      this.setMode('walk', nowMs);
      return;
    }
    if (!running) this.setMode('rest', nowMs);
    else this.setMode(this.current && this.current.action !== 'idle' ? 'act' : 'idle', nowMs);
    this.action = this.current?.action ?? 'idle';

    this.wait -= dt;
    if (this.wait <= 0) {
      this.wait = running ? 2.5 + Math.random() * 4 : 6;
      this.pickTarget(running, h, world);
    }
  }

  private setMode(m: Mode, nowMs: number) {
    if (m !== this.mode) this.animStart = nowMs;
    this.mode = m;
  }

  private pickTarget(running: boolean, h: number, world: World) {
    if (!running) {
      this.current = { x: REST_SPOT.x, y: REST_SPOT.y, action: 'coffee' };
    } else {
      const options = this.targets(h, world).filter((p) => p !== this.current);
      this.current = options[Math.floor(Math.random() * options.length)] ?? this.current;
    }
    if (this.current) this.goTo(this.current.x, this.current.y);
  }

  /** Les endroits où il peut aller travailler à ce moment de la partie. */
  private targets(h: number, world: World): Target[] {
    const list: Target[] = POIS.filter((p) => h >= p.from && (p.until === undefined || h < p.until));
    // Couper du bois : un arbre au hasard au fond de la parcelle. Il se place juste devant
    // (vers le centre de la parcelle), et regarde l'arbre, donc on le voit de dos.
    const trees = world.farTrees(h);
    if (trees.length) {
      const t = trees[Math.floor(Math.random() * trees.length)];
      const { lo, hi } = world.bounds(h);
      const c = (lo + hi) / 2;
      const d = Math.hypot(c - t.x, c - t.y) || 1;
      const x = t.x + ((c - t.x) / d) * 0.9;
      const y = t.y + ((c - t.y) / d) * 0.9;
      const face = t.x - x - (t.y - y) < 0 ? 'left' : 'right';
      list.push({ x, y, action: 'chop', face });
    }
    return list;
  }

  /** Animation à afficher maintenant (avec repli sur la vue de face si un sprite manque). */
  anim(): AnimName {
    let a: AnimName;
    switch (this.mode) {
      case 'walk':
        a = this.back ? 'hero_walk_back' : 'hero_walk_front';
        break;
      case 'idle':
        a = this.back ? 'hero_idle_back' : 'hero_idle_front';
        break;
      case 'act':
        a = ACTION_ANIM[this.action];
        break;
      case 'rest':
        a = 'hero_coffee';
        break;
      case 'cheer':
        a = 'hero_cheer';
        break;
    }
    if (hasSprite(a)) return a;
    if (this.mode === 'walk' && hasSprite('hero_walk_front')) return 'hero_walk_front';
    return 'hero_idle_front';
  }
}

/** Un animal de compagnie : le chien suit le héros, le chat traîne près de la maison. */
export class Pet extends Walker {
  constructor(
    public kind: 'dog' | 'cat',
    x: number,
    y: number,
  ) {
    super(x, y, kind === 'dog' ? 1.9 : 1.2);
  }

  update(dt: number, running: boolean, hero: Hero) {
    this.step(dt);
    if (this.moving) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 2 + Math.random() * 4;
    const r = () => Math.random() * 2 - 1;
    if (!running) {
      // il va dormir : le chien près du feu, le chat devant la maison
      if (this.kind === 'dog') this.goTo(REST_SPOT.x + 1, REST_SPOT.y - 0.5);
      else this.goTo(9.4, 7.6);
    } else if (this.kind === 'dog') {
      this.goTo(hero.tx + r() * 1.2, hero.ty + 0.6 + Math.random() * 0.8);
    } else {
      this.goTo(9.5 + r() * 1.5, 7.5 + r() * 1.5);
    }
  }

  anim(running: boolean): AnimName {
    if (this.moving) return this.kind === 'dog' ? 'dog_walk' : 'cat_walk';
    if (!running) return this.kind === 'dog' ? 'dog_sleep' : 'cat_sleep';
    return this.kind === 'dog' ? 'dog_idle' : 'cat_idle';
  }
}
