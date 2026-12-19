// État de la partie et sauvegarde (localStorage, clé monde-prince-v3).
//
// Un seul minuteur. Il n'avance que sur UNE tâche choisie (terrain, chantier,
// apprendre / développer, produire). Le temps est compté avec l'horloge réelle :
// si l'onglet est en arrière-plan, le total reste juste.
// Les revenus passifs tombent pendant toute heure de minuteur actif ; les revenus
// actifs seulement en mode "Produire".
import { BUSINESSES, BUSINESS_IDS, type BusinessId } from '../data/business';
import { ITEMS, type ItemId } from '../data/items';
import { PARCELS } from '../data/parcels';
import { SHOP } from '../data/shop';
import { CLEAR_HOURS, DIG_HOURS, FILL_HOURS, FILLED_GROUND, GROUNDS, MIN_WATER_FOR_BOATS, SOILS, type GroundId } from '../data/terrain';
import { SLOT_KEYS, TIERS, type SlotKey } from '../data/tiers';
import { overlaps, rectsOverlap, type Rect, type World } from './world';

export const KEY = 'monde-prince-v3';
/** Au-delà de cet écart sans nouvelles de la page, le minuteur s'arrête (veille, onglet fermé). */
export const MAX_GAP_MS = 15 * 60 * 1000;

export type PlacedKind = 'construction' | 'sport' | 'plaisir' | 'shop';

/** Un objet posé sur la carte (chantier en cours ou fini, achat livré). */
export interface Placed {
  id: number;
  item: ItemId;
  kind: PlacedKind;
  x: number;
  y: number;
  /** palier (0 à 7) où il a été choisi */
  tier: number;
  /** secondes de chantier faites (constructions et sport) */
  sec: number;
  done: boolean;
}

export type JobAction = { kind: 'clear' } | { kind: 'soil'; ground: GroundId } | { kind: 'dig' } | { kind: 'fill' };

/** Une case à aménager dans la file de travaux. */
export interface Job {
  i: number;
  action: JobAction;
  /** secondes nécessaires, secondes faites */
  need: number;
  sec: number;
}

export type Task =
  | { type: 'terrain' }
  | { type: 'build'; id: number }
  | { type: 'learn'; biz: BusinessId }
  | { type: 'produce'; biz: BusinessId };

export interface BizState {
  /** jalons finis (0 = rien, 1 = apprentissage fini, 4 = tout fini) */
  done: number;
  /** le jalon en cours (index = done) a-t-il été ouvert (payé) ? */
  open: boolean;
  /** heures faites sur le jalon en cours (en secondes) */
  sec: number;
}

/** Ce qui a été fait dans un palier (pour les slots et pour les consulter après). */
export interface TierProgress {
  terrainSec: number;
  construction: number | null;
  plaisirs: number | null;
  sport: number | null;
  business: { biz: BusinessId; m: number } | null;
}

interface Save {
  v: 1;
  money: number;
  total: number;
  days: Record<string, number>;
  tier: number;
  tiers: TierProgress[];
  placed: Placed[];
  nextId: number;
  ground: Record<number, GroundId>;
  removed: number[];
  queue: Job[];
  parcels: number[];
  biz: Record<BusinessId, BizState>;
  task: Task | null;
  running: boolean;
  at: number;
}

/** Ce qui vient de se passer (pour les animations, les toasts...). */
export type GameEvent =
  | { type: 'job'; job: Job }
  | { type: 'built'; placed: Placed }
  | { type: 'milestone'; biz: BusinessId; m: number }
  | { type: 'opened'; biz: BusinessId; m: number }
  | { type: 'tier'; tier: number }
  | { type: 'stopped'; why: string };

function today(now: number): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function newTier(): TierProgress {
  return { terrainSec: 0, construction: null, plaisirs: null, sport: null, business: null };
}

function fresh(now: number): Save {
  const biz = {} as Record<BusinessId, BizState>;
  for (const b of BUSINESS_IDS) biz[b] = { done: 0, open: true, sec: 0 };
  return {
    v: 1,
    money: 0,
    total: 0,
    days: {},
    tier: 0,
    tiers: [newTier()],
    placed: [],
    nextId: 1,
    ground: {},
    removed: [],
    queue: [],
    parcels: [],
    biz,
    task: null,
    running: false,
    at: now,
  };
}

/** Une sauvegarde lue ailleurs (serveur, fichier) a-t-elle la bonne forme ? */
export function isSave(d: unknown): boolean {
  const x = d as Save | null;
  return !!x && x.v === 1 && typeof x.money === 'number' && typeof x.total === 'number' && Array.isArray(x.tiers);
}

/** Lit la sauvegarde. Si elle est absente, abîmée ou d'une autre version : partie neuve (sans planter). */
function load(now: number): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh(now);
    const d = JSON.parse(raw);
    if (!d || d.v !== 1 || typeof d.money !== 'number' || !Array.isArray(d.tiers)) return fresh(now);
    const s = { ...fresh(now), ...d } as Save;
    for (const b of BUSINESS_IDS) if (!s.biz[b]) s.biz[b] = { done: 0, open: true, sec: 0 };
    s.placed = s.placed.filter((p) => p && p.item in ITEMS);
    return s;
  } catch {
    return fresh(now);
  }
}

export class Game {
  s: Save;
  private since: number | null = null;
  private speed = 1;
  notice = '';
  private events: GameEvent[] = [];

  constructor(
    readonly world: World,
    now = Date.now(),
  ) {
    this.s = load(now);
    world.applyEdits(this.s.ground, this.s.removed);
    // la file garde les durées du moment où on l'a remplie : on la remet aux durées actuelles
    for (const j of this.s.queue) j.need = Math.min(j.need, this.jobHours(j) * 3600);
    if (this.s.running && this.s.task) {
      const gap = now - this.s.at;
      if (gap <= MAX_GAP_MS) {
        this.since = this.s.at;
        this.commit(now);
      } else this.notice = `Le minuteur s'est arrêté : la page était fermée depuis ${Math.round(gap / 60000)} min (non comptées).`;
    }
    this.save(now);
  }

  // =========================================================
  //  Lecture
  // =========================================================
  get running() {
    return this.since !== null;
  }
  get currentSpeed() {
    return this.speed;
  }
  get tier() {
    return this.s.tier;
  }
  get complete() {
    return this.s.tier >= TIERS.length;
  }
  get money() {
    return this.s.money;
  }
  get task() {
    return this.s.task;
  }
  get queue(): readonly Job[] {
    return this.s.queue;
  }
  get placed(): readonly Placed[] {
    return this.s.placed;
  }
  get parcels(): readonly number[] {
    return this.s.parcels;
  }
  /** progression du palier en cours (ou du dernier si tout est fini) */
  get progress(): TierProgress {
    return this.s.tiers[Math.min(this.s.tier, this.s.tiers.length - 1)];
  }
  tierProgress(t: number): TierProgress | undefined {
    return this.s.tiers[t];
  }
  biz(b: BusinessId): Readonly<BizState> {
    return this.s.biz[b];
  }
  placedById(id: number | null): Placed | undefined {
    return id === null ? undefined : this.s.placed.find((p) => p.id === id);
  }

  /** Secondes de minuteur en tout (avec le temps pas encore rangé). */
  total(now = Date.now()): number {
    return this.s.total + this.pending(now);
  }

  /** € par heure : actif (au bureau, mode Produire) et passif (somme des business). */
  rates(): { active: number; passive: number } {
    let passive = 0;
    for (const b of BUSINESS_IDS) passive += this.bizRate(b).passive;
    const t = this.s.task;
    const active = t && t.type === 'produce' ? this.bizRate(t.biz).active : 0;
    return { active, passive };
  }

  /** Revenus d'un business à son niveau actuel (dernier jalon fini). */
  bizRate(b: BusinessId): { active: number; passive: number } {
    const st = this.s.biz[b];
    if (st.done === 0) return { active: 0, passive: 0 };
    const m = BUSINESSES[b].milestones[st.done - 1];
    return { active: m.active, passive: m.passive };
  }

  /** Meilleur revenu actif possible (pour l'affichage "+X €/h au bureau"). */
  bestActive(): number {
    return Math.max(0, ...BUSINESS_IDS.map((b) => this.bizRate(b).active));
  }

  /** Heures nécessaires pour un chantier (selon son slot et son palier). */
  buildNeed(p: Placed): number {
    const t = TIERS[p.tier];
    return (p.kind === 'construction' ? t.construction.hours : t.sport.hours) * 3600;
  }

  /** Avancement (0 à 1) d'un chantier, avec le temps pas encore rangé. */
  buildProgress(p: Placed, now = Date.now()): number {
    const t = this.s.task;
    const extra = t && t.type === 'build' && t.id === p.id ? this.pending(now) : 0;
    return Math.min(1, (p.sec + extra) / this.buildNeed(p));
  }

  /** Combien de secondes la tâche peut encore absorber. */
  private capacity(task: Task | null): number {
    if (!task) return 0;
    switch (task.type) {
      case 'terrain':
        return this.s.queue.reduce((a, j) => a + (j.need - j.sec), 0);
      case 'build': {
        const p = this.placedById(task.id);
        return p && !p.done ? this.buildNeed(p) - p.sec : 0;
      }
      case 'learn': {
        const st = this.s.biz[task.biz];
        const m = BUSINESSES[task.biz].milestones[st.done];
        return m && st.open ? m.hours * 3600 - st.sec : 0;
      }
      case 'produce':
        return this.bizRate(task.biz).active > 0 ? Infinity : 0;
    }
  }

  /** Avancement (0 à 1) et libellé de la tâche en cours. */
  taskProgress(): { label: string; done: number; need: number } | null {
    const t = this.s.task;
    if (!t) return null;
    switch (t.type) {
      case 'terrain': {
        const need = this.s.queue.reduce((a, j) => a + j.need, 0);
        const done = this.s.queue.reduce((a, j) => a + j.sec, 0);
        return { label: `Terrain : ${this.s.queue.length} case${this.s.queue.length > 1 ? 's' : ''}`, done, need };
      }
      case 'build': {
        const p = this.placedById(t.id);
        if (!p) return null;
        return { label: `Chantier : ${ITEMS[p.item].name}`, done: p.sec, need: this.buildNeed(p) };
      }
      case 'learn': {
        const st = this.s.biz[t.biz];
        const m = BUSINESSES[t.biz].milestones[st.done];
        if (!m) return null;
        return { label: `${st.done === 0 ? 'Apprendre' : 'Développer'} : ${BUSINESSES[t.biz].name} · ${m.name}`, done: st.sec, need: m.hours * 3600 };
      }
      case 'produce':
        return { label: `Produire : ${BUSINESSES[t.biz].name}`, done: 0, need: 0 };
    }
  }

  // =========================================================
  //  Minuteur
  // =========================================================
  private pending(now: number): number {
    if (this.since === null) return 0;
    const raw = (Math.max(0, now - this.since) / 1000) * this.speed;
    return Math.min(raw, this.capacity(this.s.task));
  }

  /** Lance le minuteur. Renvoie un message si c'est impossible. */
  start(now = Date.now()): string {
    if (this.since !== null) return '';
    if (!this.s.task) return 'Choisis d’abord ce que tu fais.';
    if (this.capacity(this.s.task) <= 0) return 'Cette tâche est terminée : choisis-en une autre.';
    this.since = now;
    this.save(now);
    return '';
  }

  stop(now = Date.now()) {
    if (this.since === null) return;
    this.commit(now);
    this.since = null;
    this.save(now);
  }

  setTask(task: Task | null, now = Date.now()) {
    this.commit(now);
    this.s.task = task;
    if (this.since !== null && this.capacity(task) <= 0) this.since = null;
    this.save(now);
  }

  setSpeed(speed: number, now = Date.now()) {
    this.commit(now);
    this.speed = speed;
  }

  /** À chaque image : range le temps, renvoie ce qui s'est passé. */
  update(now = Date.now()): GameEvent[] {
    if (this.since !== null && now - this.since > MAX_GAP_MS) {
      const lost = Math.round((now - this.since) / 60000);
      this.since = null;
      this.notice = `Minuteur arrêté : l'ordinateur était en veille (${lost} min non comptées).`;
      this.events.push({ type: 'stopped', why: this.notice });
    }
    this.commit(now);
    const ev = this.events;
    this.events = [];
    return ev;
  }

  /** Chaque seconde : update + sauvegarde. */
  tick(now = Date.now()): GameEvent[] {
    const ev = this.update(now);
    this.save(now);
    return ev;
  }

  /** Bouton de test : ajoute du travail à la tâche en cours (comme si le minuteur avait tourné). */
  addWork(sec: number, now = Date.now()) {
    this.commit(now);
    this.apply(Math.min(sec, this.capacity(this.s.task)), now);
    this.save(now);
  }

  /** Bouton de test : de l'argent. */
  addMoney(eur: number) {
    this.s.money += eur;
  }

  private commit(now: number) {
    if (this.since === null) return;
    const add = this.pending(now);
    this.since = now;
    this.apply(add, now);
    // tâche finie : arrêt automatique
    if (this.since !== null && this.capacity(this.s.task) <= 0) {
      this.since = null;
      this.events.push({ type: 'stopped', why: '' });
    }
  }

  /** Répartit `add` secondes de travail sur la tâche, l'argent, le total et les jours. */
  private apply(add: number, now: number) {
    if (add <= 0) return;
    const task = this.s.task;
    const r = this.rates();
    this.s.money += (add / 3600) * (r.passive + r.active);
    this.s.total += add;
    const d = today(now);
    this.s.days[d] = (this.s.days[d] ?? 0) + add;
    if (!task) return;
    switch (task.type) {
      case 'terrain':
        this.progressTerrain(add);
        break;
      case 'build': {
        const p = this.placedById(task.id);
        if (!p || p.done) break;
        p.sec = Math.min(this.buildNeed(p), p.sec + add);
        if (p.sec >= this.buildNeed(p)) {
          p.done = true;
          this.events.push({ type: 'built', placed: p });
          this.checkTier();
        }
        break;
      }
      case 'learn':
        this.progressBiz(task.biz, add);
        break;
      case 'produce':
        break;
    }
  }

  // =========================================================
  //  Terrain
  // =========================================================
  /** Durée actuelle (heures) d'une case de la file. */
  private jobHours(j: Job): number {
    switch (j.action.kind) {
      case 'clear': {
        const prop = this.world.props[j.i];
        return prop ? CLEAR_HOURS[prop.def.kind] : CLEAR_HOURS.tree;
      }
      case 'soil':
        return SOILS[j.action.ground]?.hours ?? 0.1;
      case 'dig':
        return DIG_HOURS;
      case 'fill':
        return FILL_HOURS;
    }
  }

  /** Heures + € pour une action sur une case. null = pas possible ici. */
  jobCost(x: number, y: number, a: JobAction): { hours: number; eur: number } | null {
    const w = this.world;
    if (!w.owned(x, y, this.s.parcels) || w.reserved(x, y)) return null;
    const i = w.idx(x, y);
    if (this.s.placed.some((p) => overlaps(this.rectOf(p), x, y))) return null;
    if (this.s.queue.some((j) => j.i === i)) return null;
    const prop = w.props[i];
    const water = w.water(x, y);
    switch (a.kind) {
      case 'clear':
        return prop ? { hours: CLEAR_HOURS[prop.def.kind], eur: 0 } : null;
      case 'soil': {
        const c = SOILS[a.ground];
        if (!c || prop || water > 0 || w.ground[i] === a.ground) return null;
        return { hours: c.hours, eur: c.eur };
      }
      case 'dig':
        return prop || water >= 3 ? null : { hours: DIG_HOURS, eur: 0 };
      case 'fill':
        return water === 0 || w.ground[i] === 'sea' ? null : { hours: FILL_HOURS, eur: 0 };
    }
  }

  /** Ajoute des cases à la file de travaux. L'argent des matériaux est payé tout de suite. */
  queueJobs(tiles: [number, number][], a: JobAction): string {
    let hours = 0;
    let eur = 0;
    const jobs: Job[] = [];
    for (const [x, y] of tiles) {
      const c = this.jobCost(x, y, a);
      if (!c) continue;
      hours += c.hours;
      eur += c.eur;
      jobs.push({ i: this.world.idx(x, y), action: a, need: c.hours * 3600, sec: 0 });
    }
    if (!jobs.length) return 'Aucune case valable dans la sélection.';
    if (eur > this.s.money) return `Pas assez d'argent : il faut ${Math.ceil(eur)} € de matériaux.`;
    this.s.money -= eur;
    this.s.queue.push(...jobs);
    this.save();
    return '';
  }

  cancelQueue() {
    // les matériaux déjà payés des cases pas commencées sont remboursés
    for (const j of this.s.queue) if (j.sec === 0 && j.action.kind === 'soil') this.s.money += SOILS[j.action.ground]?.eur ?? 0;
    this.s.queue = this.s.queue.filter((j) => j.sec > 0).slice(0, 1);
    this.save();
  }

  private progressTerrain(add: number) {
    const tp = this.progress;
    while (add > 0 && this.s.queue.length) {
      const j = this.s.queue[0];
      const take = Math.min(add, j.need - j.sec);
      j.sec += take;
      add -= take;
      if (this.s.tier < TIERS.length) tp.terrainSec += take;
      if (j.sec >= j.need - 1e-6) {
        this.finishJob(j);
        this.s.queue.shift();
        this.events.push({ type: 'job', job: j });
      }
    }
    this.checkTier();
  }

  private finishJob(j: Job) {
    const w = this.world;
    const set = (g: GroundId) => {
      w.setGround(j.i, g);
      this.s.ground[j.i] = g;
    };
    switch (j.action.kind) {
      case 'clear':
        w.removeProp(j.i);
        if (!this.s.removed.includes(j.i)) this.s.removed.push(j.i);
        break;
      case 'soil':
        set(j.action.ground);
        break;
      case 'dig': {
        const lvl = GROUNDS[w.ground[j.i]].water;
        set(lvl === 0 ? 'mud' : lvl === 1 ? 'shallow' : 'deep');
        break;
      }
      case 'fill':
        set(FILLED_GROUND);
        break;
    }
  }

  // =========================================================
  //  Business
  // =========================================================
  /** Ouvre (paie) le jalon suivant d'un business. */
  openMilestone(b: BusinessId): string {
    const st = this.s.biz[b];
    const m = BUSINESSES[b].milestones[st.done];
    if (!m || st.open) return '';
    if (this.s.money < m.cost) return `Il faut ${m.cost} € pour ouvrir cette étape.`;
    this.s.money -= m.cost;
    st.open = true;
    st.sec = 0;
    this.events.push({ type: 'opened', biz: b, m: st.done });
    this.save();
    return '';
  }

  private progressBiz(b: BusinessId, add: number) {
    const st = this.s.biz[b];
    const ms = BUSINESSES[b].milestones;
    const m = ms[st.done];
    if (!m || !st.open) return;
    st.sec = Math.min(m.hours * 3600, st.sec + add);
    if (st.sec < m.hours * 3600) return;
    st.done++;
    st.sec = 0;
    this.events.push({ type: 'milestone', biz: b, m: st.done - 1 });
    if (this.s.tier < TIERS.length && !this.progress.business) this.progress.business = { biz: b, m: st.done - 1 };
    // l'étape suivante s'ouvre toute seule si elle est gratuite
    const next = ms[st.done];
    st.open = !!next && next.cost === 0;
    if (next && st.open) this.events.push({ type: 'opened', biz: b, m: st.done });
    this.checkTier();
  }

  // =========================================================
  //  Objets posés
  // =========================================================
  rectOf(p: { item: ItemId; x: number; y: number }): Rect {
    const it = ITEMS[p.item];
    return { x: p.x, y: p.y, w: it.fw, h: it.fh };
  }

  /** Peut-on poser cet objet ici ? Sinon, pourquoi (pour la bulle du fantôme). */
  canPlace(id: ItemId, x: number, y: number): { ok: boolean; why: string } {
    const it = ITEMS[id];
    const w = this.world;
    const r: Rect = { x, y, w: it.fw, h: it.fh };
    for (let ty = y; ty < y + r.h; ty++)
      for (let tx = x; tx < x + r.w; tx++) {
        if (!w.inside(tx, ty)) return { ok: false, why: 'Hors de la carte' };
        if (!w.owned(tx, ty, this.s.parcels)) return { ok: false, why: w.parcelAt(tx, ty) >= 0 ? 'Terrain voisin : parcelle à acheter' : 'Forêt protégée' };
        if (w.reserved(tx, ty)) return { ok: false, why: 'Zone du camp' };
        const prop = w.props[w.idx(tx, ty)];
        if (prop) return { ok: false, why: prop.def.kind === 'tree' ? 'Arbre à abattre' : 'Obstacle à retirer' };
        if (this.s.queue.some((j) => j.i === w.idx(tx, ty))) return { ok: false, why: 'Travaux en cours ici' };
        const water = w.water(tx, ty);
        if (it.water && water < MIN_WATER_FOR_BOATS) return { ok: false, why: 'Pas assez d’eau (il faut de l’eau peu profonde ou profonde)' };
        if (!it.water && water > 0) return { ok: false, why: water === 1 ? 'Fosse boueuse : à assécher' : 'Pas sur l’eau' };
      }
    if (this.s.placed.some((p) => rectsOverlap(this.rectOf(p), r))) return { ok: false, why: 'Déjà occupé' };
    return { ok: true, why: '' };
  }

  /** Pose un chantier (construction ou sport) du palier en cours. */
  placeProject(kind: 'construction' | 'sport', id: ItemId, x: number, y: number): Placed | null {
    if (this.complete || this.progress[kind] !== null || !this.canPlace(id, x, y).ok) return null;
    const p: Placed = { id: this.s.nextId++, item: id, kind, x, y, tier: this.s.tier, sec: 0, done: false };
    this.s.placed.push(p);
    this.progress[kind] = p.id;
    this.save();
    return p;
  }

  /** Achète et pose un objet (Plaisirs du palier ou boutique déco). Renvoie un message d'erreur ou l'objet. */
  buy(kind: 'plaisir' | 'shop', id: ItemId, x: number, y: number): Placed | string {
    const price = kind === 'plaisir' ? TIERS[this.s.tier]?.plaisirs.price : SHOP.find((c) => c.items.includes(id))?.price;
    if (price === undefined) return 'Introuvable.';
    if (kind === 'plaisir' && (this.complete || this.progress.plaisirs !== null)) return 'Déjà acheté pour ce palier.';
    const v = this.canPlace(id, x, y);
    if (!v.ok) return v.why;
    if (this.s.money < price) return `Il manque ${Math.ceil(price - this.s.money)} €.`;
    this.s.money -= price;
    const p: Placed = { id: this.s.nextId++, item: id, kind, x, y, tier: Math.min(this.s.tier, TIERS.length - 1), sec: 0, done: true };
    this.s.placed.push(p);
    if (kind === 'plaisir') this.progress.plaisirs = p.id;
    this.checkTier();
    this.save();
    return p;
  }

  /** Objets de la boutique déco en vente maintenant. */
  shopCategories() {
    return SHOP.filter((c) => this.s.tier + 1 >= c.fromTier);
  }

  // =========================================================
  //  Parcelles
  // =========================================================
  buyParcel(p: number): string {
    const q = PARCELS[p];
    if (!q || this.s.parcels.includes(p)) return '';
    if (this.s.tier + 1 < q.fromTier) return `Disponible à partir du palier ${q.fromTier}.`;
    if (this.s.money < q.price) return `Il manque ${Math.ceil(q.price - this.s.money)} €.`;
    this.s.money -= q.price;
    this.s.parcels.push(p);
    this.save();
    return '';
  }

  // =========================================================
  //  Paliers
  // =========================================================
  slotDone(t: number, slot: SlotKey): boolean {
    const tp = this.s.tiers[t];
    if (!tp) return false;
    switch (slot) {
      case 'terrain':
        return tp.terrainSec >= TIERS[t].terrainHours * 3600 - 1e-6;
      case 'business':
        return tp.business !== null;
      case 'plaisirs':
        return tp.plaisirs !== null;
      default:
        return !!this.placedById(tp[slot])?.done;
    }
  }

  private checkTier() {
    const t = this.s.tier;
    if (t >= TIERS.length) return;
    const all = SLOT_KEYS.every((k) => this.slotDone(t, k));
    if (!all) return;
    this.s.tier++;
    if (this.s.tier < TIERS.length) this.s.tiers.push(newTier());
    this.events.push({ type: 'tier', tier: t });
  }

  // =========================================================
  //  Divers
  // =========================================================
  reset(now = Date.now()) {
    localStorage.removeItem(KEY);
    this.since = null;
    this.s = fresh(now);
    this.save(now);
  }

  dailyAverage(): number {
    const worked = Object.keys(this.s.days)
      .sort()
      .slice(-7)
      .map((d) => this.s.days[d])
      .filter((s) => s > 60);
    return worked.length ? worked.reduce((a, b) => a + b, 0) / worked.length : 0;
  }

  /** Plus aucune écriture locale (on va recharger la page avec une autre sauvegarde). */
  lock() {
    this.locked = true;
  }
  private locked = false;

  save(now = Date.now()) {
    if (this.locked) return;
    this.s.running = this.since !== null;
    this.s.at = now;
    try {
      localStorage.setItem(KEY, JSON.stringify(this.s));
    } catch {
      // stockage plein ou interdit : le jeu continue sans sauvegarder
    }
  }
}
