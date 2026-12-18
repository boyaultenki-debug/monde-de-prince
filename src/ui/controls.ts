// Caméra : taille du canvas (écran Retina), zoom 0.5 à 3, déplacement souris / doigt,
// et clic sur la carte (pour placer une construction).
import { N } from '../game/world';
import { artToIso, isoToArt, type Camera } from '../render/iso';

const Z_MIN = 0.35;
const Z_MAX = 3;
const STEP = 1.25;
/** au-delà de ce déplacement (px), un appui est un glisser, pas un clic */
const TAP_SLOP = 6;

export class View {
  cam: Camera = { z: 1, cx: 0, cy: 0, w: 1, h: 1 };
  /** zoom en pixels CSS par pixel de sprite */
  private zoom = 1;
  private dpr = 1;

  private pointers = new Map<number, { x: number; y: number }>();
  private pinch: { dist: number; zoom: number } | null = null;
  private down: { x: number; y: number; moved: number } | null = null;

  /** souris au-dessus de la carte (point du sol, en tuiles) */
  onHover: (x: number, y: number) => void = () => {};
  /** clic / tap sans glisser */
  onTap: (x: number, y: number) => void = () => {};
  /** outil actif (terrain) : un glisser sélectionne au lieu de déplacer la vue */
  tool = false;
  onToolDown: (x: number, y: number) => void = () => {};
  onToolMove: (x: number, y: number) => void = () => {};
  onToolUp: () => void = () => {};
  private toolDrag = false;

  constructor(private canvas: HTMLCanvasElement) {
    addEventListener('resize', () => this.resize());
    this.resize();
    this.recenter();
    this.listen();
    document.getElementById('zoom-in')!.onclick = () => this.zoomAt(this.zoom * STEP);
    document.getElementById('zoom-out')!.onclick = () => this.zoomAt(this.zoom / STEP);
    document.getElementById('zoom-fit')!.onclick = () => this.recenter();
  }

  /** Adapte le canvas à la taille de la fenêtre, en pixels PHYSIQUES (net sur Retina). */
  resize() {
    this.dpr = window.devicePixelRatio || 1;
    const w = Math.round(this.canvas.clientWidth * this.dpr);
    const h = Math.round(this.canvas.clientHeight * this.dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.cam.w = w;
    this.cam.h = h;
    this.cam.z = this.zoom * this.dpr;
  }

  /** Zoom qui fait tenir la zone de départ (le bloc central), centrée. */
  recenter() {
    const cssW = this.cam.w / this.dpr;
    const cssH = this.cam.h / this.dpr;
    const span = N / 3 + 2;
    this.zoom = clamp(Math.min(cssW / (span * 64), cssH / (span * 32 + 120)));
    this.cam.z = this.zoom * this.dpr;
    const [cx, cy] = isoToArt(N / 2, N / 2);
    this.cam.cx = cx;
    this.cam.cy = cy - 30;
  }

  /** Point du sol (en tuiles) sous un point de la fenêtre (pixels CSS). */
  toWorld(clientX: number, clientY: number): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    const sx = (clientX - r.left) * this.dpr;
    const sy = (clientY - r.top) * this.dpr;
    const ax = this.cam.cx + (sx - this.cam.w / 2) / this.cam.z;
    const ay = this.cam.cy + (sy - this.cam.h / 2) / this.cam.z;
    return artToIso(ax, ay);
  }

  /** Change le zoom en gardant fixe le point (sx, sy) de l'écran (pixels physiques). */
  private zoomAt(zoom: number, sx = this.cam.w / 2, sy = this.cam.h / 2) {
    const nz = clamp(zoom);
    const cam = this.cam;
    const wx = cam.cx + (sx - cam.w / 2) / cam.z;
    const wy = cam.cy + (sy - cam.h / 2) / cam.z;
    this.zoom = nz;
    cam.z = nz * this.dpr;
    cam.cx = wx - (sx - cam.w / 2) / cam.z;
    cam.cy = wy - (sy - cam.h / 2) / cam.z;
  }

  private listen() {
    const c = this.canvas;
    c.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const f = Math.exp(-e.deltaY * 0.0015);
        this.zoomAt(this.zoom * Math.min(STEP, Math.max(1 / STEP, f)), e.offsetX * this.dpr, e.offsetY * this.dpr);
      },
      { passive: false },
    );

    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1) this.down = { x: e.clientX, y: e.clientY, moved: 0 };
      else this.down = null;
      if (this.tool && this.pointers.size === 1) {
        this.toolDrag = true;
        this.onToolDown(...this.toWorld(e.clientX, e.clientY));
        return;
      }
      if (this.toolDrag) {
        this.toolDrag = false;
        this.onToolUp();
      }
      if (this.pointers.size === 2) this.pinch = { dist: this.pinchDist(), zoom: this.zoom };
      // sur un écran tactile il n'y a pas de survol : on montre le fantôme sous le doigt
      if (e.pointerType !== 'mouse') this.onHover(...this.toWorld(e.clientX, e.clientY));
    });

    c.addEventListener('pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) {
        if (e.pointerType === 'mouse') this.onHover(...this.toWorld(e.clientX, e.clientY));
        return;
      }
      if (this.toolDrag) {
        this.onToolMove(...this.toWorld(e.clientX, e.clientY));
        return;
      }
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (this.down) {
        this.down.moved = Math.max(this.down.moved, Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y));
        if (this.down.moved <= TAP_SLOP) return;
        c.classList.add('dragging');
      }
      if (this.pointers.size === 1) {
        // glisser = déplacer la vue
        this.cam.cx -= (dx * this.dpr) / this.cam.z;
        this.cam.cy -= (dy * this.dpr) / this.cam.z;
      } else if (this.pointers.size === 2 && this.pinch) {
        const ratio = this.pinchDist() / this.pinch.dist;
        const [mx, my] = this.pinchMid();
        this.zoomAt(this.pinch.zoom * ratio, mx * this.dpr, my * this.dpr);
      }
    });

    const end = (e: PointerEvent) => {
      if (this.toolDrag) {
        this.pointers.delete(e.pointerId);
        this.toolDrag = false;
        this.down = null;
        this.onToolUp();
        return;
      }
      const wasTap = e.type === 'pointerup' && this.down && this.down.moved <= TAP_SLOP && this.pointers.size === 1;
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.pinch = null;
      if (this.pointers.size === 0) {
        c.classList.remove('dragging');
        this.down = null;
      }
      if (wasTap) this.onTap(...this.toWorld(e.clientX, e.clientY));
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
  }

  private pinchDist(): number {
    const [a, b] = [...this.pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y) || 1;
  }

  private pinchMid(): [number, number] {
    const [a, b] = [...this.pointers.values()];
    return [(a.x + b.x) / 2, (a.y + b.y) / 2];
  }
}

function clamp(z: number): number {
  return Math.max(Z_MIN, Math.min(Z_MAX, z));
}
