// Caméra : taille du canvas (écran Retina), zoom entier, déplacement souris / doigt.
import { TH, TW, type Camera } from '../render/iso';

const Z_MIN = 1;
const Z_MAX = 12;

export class View {
  cam: Camera = { z: 2, cx: 0, cy: 0, w: 1, h: 1 };
  /** zoom choisi par le joueur (null = zoom automatique) */
  private userZ: number | null = null;
  /** décalage choisi par le joueur, en pixels pixel-art */
  private panX = 0;
  private panY = 0;
  private dpr = 1;
  /** taille de la parcelle (en tuiles) utilisée pour le zoom automatique */
  private plotTiles = 14;
  /** pixels (physiques) cachés en bas par le panneau sur téléphone */
  private bottomInset = 0;

  private pointers = new Map<number, { x: number; y: number }>();
  private pinch: { dist: number; z: number } | null = null;

  constructor(
    private canvas: HTMLCanvasElement,
    private getBottomInset: () => number,
  ) {
    addEventListener('resize', () => this.resize());
    this.resize();
    this.listen();
    document.getElementById('zoom-in')!.onclick = () => this.zoomBy(1);
    document.getElementById('zoom-out')!.onclick = () => this.zoomBy(-1);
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
    this.bottomInset = this.getBottomInset() * this.dpr;
    this.apply();
  }

  /** À appeler à chaque image avec la taille actuelle de la parcelle. */
  setPlotTiles(n: number) {
    if (n !== this.plotTiles) {
      this.plotTiles = n;
      this.apply();
    }
  }

  recenter() {
    this.userZ = null;
    this.panX = 0;
    this.panY = 0;
    this.apply();
  }

  /** Zoom qui fait tenir la parcelle à l'écran (comme le prototype), toujours entier. */
  private fitZoom(): number {
    const n = this.plotTiles;
    const usableH = this.cam.h - this.bottomInset;
    const z = Math.floor(Math.min(this.cam.w / (n * TW * 0.62), usableH / (n * TH * 1.15)));
    return Math.max(Z_MIN, Math.min(Math.round(3 * this.dpr), z));
  }

  private apply() {
    const cam = this.cam;
    cam.z = this.userZ ?? this.fitZoom();
    // centre de la parcelle : x - y = 0 et x + y = 14 → (0, 224) en pixels pixel-art.
    // Comme dans le prototype, on décale de 40 px pour laisser la place aux arbres en haut.
    cam.cx = this.panX;
    cam.cy = 224 - 40 + this.panY + this.bottomInset / 2 / cam.z;
  }

  /** Zoom d'un cran en gardant fixe le point (sx, sy) de l'écran (en pixels physiques). */
  private zoomBy(step: number, sx = this.cam.w / 2, sy = this.cam.h / 2) {
    this.setZoom(this.cam.z + step, sx, sy);
  }

  private setZoom(z: number, sx: number, sy: number) {
    const cam = this.cam;
    const nz = Math.max(Z_MIN, Math.min(Z_MAX, Math.round(z)));
    if (nz === cam.z) return;
    // point du monde sous le doigt, avant et après le zoom
    const wx = cam.cx + (sx - cam.w / 2) / cam.z;
    const wy = cam.cy + (sy - cam.h / 2) / cam.z;
    this.userZ = nz;
    this.apply();
    this.panX += wx - (cam.cx + (sx - cam.w / 2) / nz);
    this.panY += wy - (cam.cy + (sy - cam.h / 2) / nz);
    this.apply();
  }

  private listen() {
    const c = this.canvas;
    c.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.zoomBy(e.deltaY < 0 ? 1 : -1, e.offsetX * this.dpr, e.offsetY * this.dpr);
      },
      { passive: false },
    );

    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      c.classList.add('dragging');
      if (this.pointers.size === 2) this.pinch = { dist: this.pinchDist(), z: this.cam.z };
    });

    c.addEventListener('pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (this.pointers.size === 1) {
        // glisser = déplacer la vue
        this.panX -= (dx * this.dpr) / this.cam.z;
        this.panY -= (dy * this.dpr) / this.cam.z;
        this.apply();
      } else if (this.pointers.size === 2 && this.pinch) {
        // pincer = zoomer (par crans entiers)
        const ratio = this.pinchDist() / this.pinch.dist;
        const [mx, my] = this.pinchMid();
        this.setZoom(this.pinch.z * ratio, mx * this.dpr, my * this.dpr);
      }
    });

    const end = (e: PointerEvent) => {
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.pinch = null;
      if (this.pointers.size === 0) c.classList.remove('dragging');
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
