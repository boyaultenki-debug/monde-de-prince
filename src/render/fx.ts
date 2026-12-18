// Petites particules : copeaux de bois, étincelles du marteau, gerbe de fin de palier.
// Positions en pixels "pixel art" du monde (avant zoom), dessinées en petits carrés nets.
import { artToScreen, type Camera } from './iso';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** gravité (px/s²) */
  g: number;
  life: number;
  max: number;
  color: string;
  size: number;
}

const list: Particle[] = [];

function spawn(x: number, y: number, n: number, opts: { speed: number; up: number; g: number; life: number; colors: string[]; size: number }) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = opts.speed * (0.4 + Math.random() * 0.6);
    const life = opts.life * (0.6 + Math.random() * 0.4);
    list.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp * 0.6 - opts.up * (0.5 + Math.random() * 0.5),
      g: opts.g,
      life,
      max: life,
      color: opts.colors[Math.floor(Math.random() * opts.colors.length)],
      size: opts.size,
    });
  }
}

/** Copeaux quand la hache frappe la souche. */
export function chips(x: number, y: number) {
  spawn(x, y, 7, { speed: 45, up: 55, g: 260, life: 0.6, colors: ['#c8914a', '#e0b06a', '#8a5a2b'], size: 2 });
}

/** Étincelles quand le marteau frappe. */
export function sparks(x: number, y: number) {
  spawn(x, y, 6, { speed: 60, up: 40, g: 180, life: 0.35, colors: ['#fff6c2', '#ffd65a', '#ff9d2e'], size: 1.5 });
}

/** Gerbe dorée à la fin d'un palier. */
export function burst(x: number, y: number, w: number, h: number) {
  for (let i = 0; i < 6; i++) {
    const px = x + (Math.random() - 0.5) * w;
    const py = y - Math.random() * h;
    spawn(px, py, 10, { speed: 70, up: 50, g: 60, life: 1.4, colors: ['#fff6c2', '#ffd65a', '#f2c14e', '#ffffff'], size: 2 });
  }
}

export function updateFx(dt: number) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.life -= dt;
    if (p.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    p.vy += p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

export function drawFx(ctx: CanvasRenderingContext2D, cam: Camera) {
  for (const p of list) {
    const [sx, sy] = artToScreen(cam, p.x, p.y);
    const s = Math.max(1, Math.round(p.size * cam.z));
    ctx.globalAlpha = Math.min(1, (p.life / p.max) * 1.5);
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(sx), Math.round(sy), s, s);
  }
  ctx.globalAlpha = 1;
}
