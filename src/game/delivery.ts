// Livraisons des achats (~6 s) : camion plateau pour les voitures, camion fourgon pour le reste,
// le yacht arrive par la mer, l'hélico et le jet se posent du ciel.
import { DELIVERY, TRUCK_PX } from '../data/config';
import { ITEMS, type Delivery } from '../data/items';
import type { ImageName } from '../data/sprites';
import type { Placed } from './state';
import { N } from './world';

/** Un sprite de plus à dessiner (le camion). */
export interface Extra {
  sprite: ImageName;
  x: number;
  y: number;
  px: number;
  flip: boolean;
}

/** Comment dessiner l'objet livré en ce moment. */
export type ItemView = { hidden: true } | { hidden: false; dx: number; dy: number; lift: number; alpha: number };

const TOTAL = DELIVERY.arrive + DELIVERY.unload + DELIVERY.leave;
const ease = (t: number) => 1 - (1 - t) * (1 - t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export class Deliveries {
  private list: { p: Placed; kind: Delivery; t: number }[] = [];

  start(p: Placed) {
    const kind = ITEMS[p.item].delivery ?? 'truck_cargo';
    this.list.push({ p, kind, t: 0 });
  }

  get busy() {
    return this.list.length > 0;
  }

  /** Avance le temps ; renvoie les objets qui viennent d'apparaître (pour l'effet). */
  update(dt: number): Placed[] {
    const shown: Placed[] = [];
    const at = DELIVERY.arrive + DELIVERY.unload * 0.5;
    for (const d of this.list) {
      const before = d.t;
      d.t += dt;
      if (before < at && d.t >= at) shown.push(d.p);
    }
    this.list = this.list.filter((d) => d.t < TOTAL);
    return shown;
  }

  /** Vue de l'objet `id` s'il est en cours de livraison, sinon null (dessin normal). */
  itemView(id: number): ItemView | null {
    const d = this.list.find((q) => q.p.id === id);
    if (!d) return null;
    const t = d.t;
    const A = DELIVERY.arrive;
    const U = DELIVERY.unload;
    if (d.kind === 'boat') {
      // il glisse sur l'eau jusqu'à sa place (depuis le bord de la carte s'il est dans la mer,
      // sinon depuis 4 cases plus loin, en apparaissant : il n'y a pas de chenal jusqu'au lac)
      const f = ease(Math.min(1, t / (A + U)));
      const sea = d.p.y + ITEMS[d.p.item].fh >= N - 2;
      return { hidden: false, dx: 0, dy: lerp(sea ? 8 : 4, 0, f), lift: 0, alpha: sea ? 1 : Math.min(1, t / A) };
    }
    if (d.kind === 'air') {
      const f = ease(Math.min(1, t / (A + U)));
      return { hidden: false, dx: lerp(-6, 0, f), dy: lerp(-6, 0, f), lift: lerp(260, 0, f), alpha: 1 };
    }
    if (t < A + U * 0.5) return { hidden: true };
    return { hidden: false, dx: 0, dy: 0, lift: 0, alpha: Math.min(1, (t - A - U * 0.5) / (U * 0.5)) };
  }

  /** Camions à dessiner. */
  extras(): Extra[] {
    const out: Extra[] = [];
    for (const d of this.list) {
      if (d.kind !== 'truck_car' && d.kind !== 'truck_cargo') continue;
      const it = ITEMS[d.p.item];
      const A = DELIVERY.arrive;
      const U = DELIVERY.unload;
      const L = DELIVERY.leave;
      const unloaded = d.t >= A + U * 0.5;
      if (d.kind === 'truck_car') {
        // plateau : cabine vers le bas-droite = il roule vers +x, le long de la rangée devant l'objet
        const y = d.p.y + it.fh + 0.7;
        const stop = d.p.x + it.fw / 2;
        const x = d.t < A ? lerp(-4, stop, ease(d.t / A)) : d.t < A + U ? stop : lerp(stop, N + 4, ((d.t - A - U) / L) ** 2);
        out.push({ sprite: unloaded ? 'truck_flatbed' : 'truck_flatbed_car', x, y, px: TRUCK_PX, flip: false });
      } else {
        // fourgon : cabine vers le bas-gauche = il roule vers +y, le long de la colonne à droite de l'objet
        const x = d.p.x + it.fw + 0.7;
        const stop = d.p.y + it.fh / 2;
        const y = d.t < A ? lerp(-4, stop, ease(d.t / A)) : d.t < A + U ? stop : lerp(stop, N + 4, ((d.t - A - U) / L) ** 2);
        const open = d.t >= A && d.t < A + U;
        out.push({ sprite: open ? 'truck_cargo_ramp' : 'truck_cargo', x, y, px: TRUCK_PX, flip: false });
      }
    }
    return out;
  }
}
