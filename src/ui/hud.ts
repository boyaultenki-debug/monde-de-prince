// Panneau de gauche, feuille de route, modales (tâches, choix, parcelle, boutique, palier), toast.
import { BUSINESSES, BUSINESS_IDS, type BusinessId } from '../data/business';
import { ITEMS, type ItemId } from '../data/items';
import { BIOMES, PARCELS } from '../data/parcels';
import { SLOT_KEYS, SLOT_NAMES, TIERS, type SlotKey } from '../data/tiers';
import type { Game, Task } from '../game/state';
import type { AssetName } from '../data/sprites';
import { drawPreview, spriteUrl } from '../render/sprites';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

/** Change le texte seulement s'il a changé (sinon le navigateur perd des clics). */
function setText(el: HTMLElement, text: string) {
  if (el.textContent !== text) el.textContent = text;
}

/** 3725 s → "1h02" */
export function fmtClock(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${h}h${String(m).padStart(2, '0')}`;
}

/** Heures : "0,4 h", "15 h". */
export function fmtHours(h: number): string {
  const r = Math.round(h * 10) / 10;
  return `${Number.isInteger(r) ? r : r.toFixed(1).replace('.', ',')} h`;
}

export function fmtEur(n: number): string {
  return `${Math.floor(n).toLocaleString('fr-FR')} €`;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

function button(text: string, onClick: () => void, opts: { disabled?: boolean; cur?: boolean; title?: string } = {}): HTMLButtonElement {
  const b = el('button', opts.cur ? 'cur' : '', text);
  b.type = 'button';
  b.disabled = !!opts.disabled;
  if (opts.title) b.title = opts.title;
  b.onclick = onClick;
  return b;
}

export type PickKind = 'construction' | 'sport' | 'plaisir' | 'shop';

export interface HudActions {
  toggleWork: () => void;
  /** clic sur un des 5 cadres */
  work: (slot: SlotKey) => void;
  pick: (kind: PickKind, item: ItemId) => void;
  setTask: (task: Task) => void;
  openMilestone: (biz: BusinessId) => void;
  buyParcel: (p: number) => void;
  debugAdd: (sec: number) => void;
  debugReset: () => void;
}

const sameTask = (a: Task | null, b: Task) => !!a && JSON.stringify(a) === JSON.stringify(b);

export class Hud {
  private toastTimer = 0;
  private roadmapKey = '';
  /** fonction qui redessine la modale ouverte (quand l'état change) */
  private modalRender: (() => void) | null = null;
  private modalKey = '';

  constructor(
    private game: Game,
    private actions: HudActions,
  ) {
    $('go').onclick = actions.toggleWork;
    // clic en dehors des 5 cadres : on les referme
    addEventListener('pointerdown', (e) => {
      const t = e.target as Node;
      if (!$('work-menu').hidden && !$('work-menu').contains(t) && !$('go').contains(t)) this.closeWorkMenu();
    });
    $('modal-close').onclick = () => this.closeModal();
    $('modal').onclick = (e) => {
      if (e.target === $('modal')) this.closeModal();
    };
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('modal').hidden) this.closeModal();
      else if (e.key === 'Escape') this.closeWorkMenu();
    });
    if (new URLSearchParams(location.search).has('debug')) this.setupDebug();
  }

  // ---------------------------------------------------------
  //  Panneau (chaque image : on n'écrit que ce qui change)
  // ---------------------------------------------------------
  update(now: number) {
    const g = this.game;
    setText($('tier-label'), g.complete ? 'Les 8 paliers sont finis. Bravo !' : `Palier ${g.tier + 1}/8 · ${TIERS[g.tier].name}`);
    setText($('time'), fmtClock(g.total(now)));
    setText($('money'), fmtEur(g.money));
    const r = g.rates();
    setText($('rates'), `+${fmtEur(g.bestActive())}/h au bureau · +${fmtEur(r.passive)}/h passif`);

    const tp = g.taskProgress();
    setText($('task-label'), tp ? tp.label : 'Aucune tâche : clique sur « Je travaille ».');
    if (tp && tp.need > 0) {
      $('fill').style.width = `${Math.min(100, (tp.done / tp.need) * 100)}%`;
      setText($('task-detail'), `${fmtHours(tp.done / 3600)} / ${fmtHours(tp.need / 3600)}${g.running ? '' : ' · en pause'}`);
    } else {
      $('fill').style.width = tp && g.running ? '100%' : '0%';
      setText($('task-detail'), tp && g.task?.type === 'produce' ? `+${fmtEur(r.active)}/h tant que tu produis` : '');
    }

    const go = $<HTMLButtonElement>('go');
    go.disabled = false;
    go.classList.toggle('on', g.running);
    setText(go, g.running ? "■ Je m'arrête" : '▶ Je travaille');

    const key = `${g.tier}|${SLOT_KEYS.map((k) => g.slotDone(g.tier, k)).join()}|${g.tier < TIERS.length ? Math.floor(g.progress.terrainSec / 600) : ''}`;
    if (key !== this.roadmapKey) {
      this.roadmapKey = key;
      this.renderRoadmap();
    }

    // modale ouverte : on la redessine si l'état a changé (pas à chaque image)
    if (this.modalRender) {
      const mk = `${key}|${Math.floor(g.money)}|${JSON.stringify(g.task)}|${g.running}|${BUSINESS_IDS.map((b) => `${g.biz(b).done}${g.biz(b).open}${Math.floor(g.biz(b).sec / 360)}`).join()}`;
      if (mk !== this.modalKey) {
        this.modalKey = mk;
        this.modalRender();
      }
    }
  }

  private renderRoadmap() {
    const g = this.game;
    const ol = $('roadmap');
    ol.innerHTML = '';
    TIERS.forEach((t, i) => {
      const li = el('li', i < g.tier ? 'done' : i === g.tier ? 'current' : 'locked');
      li.append(`${i < g.tier ? '✓' : i === g.tier ? '▶' : '·'} ${i + 1}. ${t.name}`);
      if (i <= g.tier && i < TIERS.length) {
        const s = el('span', 'slots', SLOT_KEYS.map((k) => (g.slotDone(i, k) ? '■' : '□')).join(' '));
        s.title = SLOT_KEYS.map((k) => SLOT_NAMES[k]).join(' · ');
        li.append(s);
        li.onclick = () => this.openTier(i);
      }
      ol.appendChild(li);
    });
  }

  // ---------------------------------------------------------
  //  Modale générique
  // ---------------------------------------------------------
  /** live = la modale se redessine quand la partie change (pas pour un formulaire). */
  openModal(title: string, render: (body: HTMLElement) => void, live = true) {
    setText($('modal-title'), title);
    const draw = () => {
      const body = $('modal-body');
      body.innerHTML = '';
      render(body);
    };
    this.modalRender = live ? draw : null;
    this.modalKey = '';
    draw();
    $('modal').hidden = false;
  }

  closeModal() {
    $('modal').hidden = true;
    this.modalRender = null;
  }

  // ---------------------------------------------------------
  //  « Je travaille » : les 5 cadres alignés
  // ---------------------------------------------------------
  private static readonly ICONS: { slot: SlotKey; icon: AssetName }[] = [
    { slot: 'business', icon: 'icon_money' },
    { slot: 'plaisirs', icon: 'icon_heart' },
    { slot: 'sport', icon: 'icon_dumbbell' },
    { slot: 'construction', icon: 'icon_hammer' },
    { slot: 'terrain', icon: 'icon_shovel' },
  ];

  get workMenuOpen() {
    return !$('work-menu').hidden;
  }

  openWorkMenu() {
    const g = this.game;
    const box = $('work-icons');
    box.innerHTML = '';
    for (const { slot, icon } of Hud.ICONS) {
      const done = !g.complete && g.slotDone(g.tier, slot);
      const cur = this.isCurrent(slot);
      const b = el('button', `work-icon${done ? ' done' : ''}${cur ? ' cur' : ''}`);
      b.type = 'button';
      const im = el('img');
      im.src = spriteUrl(icon) ?? '';
      im.alt = '';
      b.append(im, el('span', 'lab', SLOT_NAMES[slot]), el('span', 'st', this.slotStatus(slot)));
      b.onclick = () => {
        this.closeWorkMenu();
        this.actions.work(slot);
      };
      box.append(b);
    }
    $('work-menu').hidden = false;
  }

  closeWorkMenu() {
    $('work-menu').hidden = true;
  }

  private isCurrent(slot: SlotKey): boolean {
    const t = this.game.task;
    if (!t) return false;
    if (slot === 'terrain') return t.type === 'terrain';
    if (slot === 'business') return t.type === 'learn' || t.type === 'produce';
    if (t.type !== 'build') return false;
    return !this.game.complete && this.game.progress[slot as 'construction' | 'sport'] === t.id;
  }

  /** Petit texte sous chaque cadre. */
  private slotStatus(slot: SlotKey): string {
    const g = this.game;
    if (g.complete) return '';
    const tier = TIERS[g.tier];
    const tp = g.progress;
    if (g.slotDone(g.tier, slot)) return '✓ fait';
    switch (slot) {
      case 'terrain':
        return `${fmtHours(tp.terrainSec / 3600)} / ${fmtHours(tier.terrainHours)}`;
      case 'construction':
      case 'sport': {
        const p = g.placedById(tp[slot]);
        const h = slot === 'construction' ? tier.construction.hours : tier.sport.hours;
        return p ? `${fmtHours(p.sec / 3600)} / ${fmtHours(h)}` : `à choisir · ${fmtHours(h)}`;
      }
      case 'plaisirs':
        return fmtEur(tier.plaisirs.price);
      case 'business':
        return '1 étape à finir';
    }
  }

  /** Billet : les business (apprendre, développer, produire). */
  openBusiness() {
    this.openModal('Business', (b) => {
      b.append(el('p', 'sub', 'Choisis ce que tu fais au bureau : le minuteur démarre tout de suite. Pour le palier, il faut finir une étape de n’importe quel business.'));
      this.renderBusiness(b);
    });
  }

  /** Cœur : le plaisir du palier + la boutique déco. */
  openPlaisirs() {
    const g = this.game;
    this.openModal('Plaisirs', (b) => {
      if (!g.complete && g.progress.plaisirs === null) {
        const tier = TIERS[g.tier];
        const price = tier.plaisirs.price;
        b.append(el('h3', '', `Plaisir du palier ${g.tier + 1} · ${fmtEur(price)}`));
        b.append(el('p', 'sub', `Tu as ${fmtEur(g.money)}${g.money < price ? ` : il manque ${fmtEur(price - g.money)}` : ''}. Choisis, pose sur la carte : c’est payé et livré.`));
        b.append(this.cards(tier.plaisirs.options, (id) => `${fmtEur(price)} · ${ITEMS[id].fw}×${ITEMS[id].fh}${ITEMS[id].water ? ' · sur l’eau' : ''}`, (id) => (this.closeModal(), this.actions.pick('plaisir', id))));
      } else if (!g.complete) {
        const p = g.placedById(g.progress.plaisirs);
        b.append(el('p', 'sub', `Plaisir du palier : ${p ? ITEMS[p.item].name : ''} ✓`));
      }
      const cats = g.shopCategories();
      b.append(el('h3', '', 'Boutique déco'));
      b.append(el('p', 'sub', `Autant d’exemplaires que tu veux. Tu as ${fmtEur(g.money)}.`));
      for (const c of cats) {
        b.append(el('h3', '', `${c.name} · ${fmtEur(c.price)}`));
        b.append(this.cards(c.items, () => fmtEur(c.price), (id) => (this.closeModal(), this.actions.pick('shop', id))));
      }
    });
  }

  private renderBusiness(b: HTMLElement) {
    const g = this.game;
    for (const id of BUSINESS_IDS) {
      const biz = BUSINESSES[id];
      const st = g.biz(id);
      const ms = biz.milestones;
      const next = ms[st.done];
      const row = el('div', `slot${st.done >= ms.length ? ' done' : ''}`);
      row.append(el('div', 'name', biz.name));
      const info = el('div', 'info');
      const acts = el('div', 'acts');
      const rate = g.bizRate(id);
      const level = st.done ? `Niveau : ${ms[st.done - 1].name} (+${fmtEur(rate.active)}/h actif, +${fmtEur(rate.passive)}/h passif)` : 'Pas commencé';
      info.append(level);
      if (next) {
        const nextLine = el('div');
        nextLine.textContent = `Ensuite : ${next.name} · ${fmtHours(st.sec / 3600)} / ${fmtHours(next.hours)}${next.cost && !st.open ? ` · ouverture ${fmtEur(next.cost)}` : ''} → +${fmtEur(next.active)}/h actif, +${fmtEur(next.passive)}/h passif`;
        info.append(nextLine);
        if (st.sec > 0) {
          const m = el('div', 'mini');
          const d = el('div');
          d.style.width = `${(st.sec / (next.hours * 3600)) * 100}%`;
          m.append(d);
          info.append(m);
        }
        if (!st.open) acts.append(button(`Ouvrir (${fmtEur(next.cost)})`, () => this.actions.openMilestone(id), { disabled: g.money < next.cost }));
        else {
          const task: Task = { type: 'learn', biz: id };
          acts.append(button(st.done === 0 ? 'Apprendre' : 'Développer', () => this.actions.setTask(task), { cur: sameTask(g.task, task) }));
        }
      }
      if (st.done > 0 && rate.active > 0) {
        const task: Task = { type: 'produce', biz: id };
        acts.append(button(`Produire`, () => this.actions.setTask(task), { cur: sameTask(g.task, task) }));
      }
      row.append(info, acts);
      b.append(row);
    }
  }

  // ---------------------------------------------------------
  //  Cartes de choix
  // ---------------------------------------------------------
  private cards(ids: ItemId[], cost: (id: ItemId) => string, onPick: (id: ItemId) => void): HTMLElement {
    const cards = el('div', 'cards');
    for (const id of ids) {
      const it = ITEMS[id];
      const card = el('button', 'card');
      card.type = 'button';
      const cv = el('canvas');
      cv.width = 150;
      cv.height = 110;
      drawPreview(cv, it.sprite);
      card.append(cv, el('div', 'card-name', it.name), el('div', 'card-cost', cost(id)), el('div', 'card-desc', it.desc));
      card.onclick = () => onPick(id);
      cards.append(card);
    }
    return cards;
  }

  openChoice(slot: 'construction' | 'sport') {
    const g = this.game;
    const tier = TIERS[g.tier];
    const fp = (id: ItemId) => `${ITEMS[id].fw}×${ITEMS[id].fh}${ITEMS[id].water ? ' · sur l’eau' : ''}`;
    const s = slot === 'construction' ? tier.construction : tier.sport;
    this.openModal(`${SLOT_NAMES[slot]} · Palier ${g.tier + 1}`, (b) => {
      b.append(el('p', 'sub', `Tout demande ${fmtHours(s.hours)} de chantier. Choisis, puis pose-le sur la carte.`));
      b.append(this.cards(s.options, (id) => `${fmtHours(s.hours)} · ${fp(id)}`, (id) => (this.closeModal(), this.actions.pick(slot, id))));
    });
  }

  openParcel(p: number) {
    const g = this.game;
    const q = PARCELS[p];
    this.openModal(`${BIOMES[q.biome].name} · à vendre`, (b) => {
      b.append(el('p', 'sub', `Un bloc de 12 × 12 cases, avec son décor. Une fois achetée, la parcelle devient constructible (il faudra la dégager).`));
      const row = el('div', 'slot');
      row.append(el('div', 'name', fmtEur(q.price)));
      const locked = g.tier + 1 < q.fromTier;
      row.append(el('div', 'info', locked ? `Disponible à partir du palier ${q.fromTier}.` : g.money < q.price ? `Il manque ${fmtEur(q.price - g.money)}.` : 'Tu peux l’acheter.'));
      const acts = el('div', 'acts');
      acts.append(button('Acheter', () => (this.closeModal(), this.actions.buyParcel(p)), { disabled: locked || g.money < q.price }));
      row.append(acts);
      b.append(row);
    });
  }

  /** Ce qui a été choisi dans un palier passé. */
  openTier(t: number) {
    const g = this.game;
    const tp = g.tierProgress(t);
    this.openModal(`Palier ${t + 1} · ${TIERS[t].name}`, (b) => {
      if (!tp) return;
      for (const k of SLOT_KEYS) {
        const row = el('div', `slot${g.slotDone(t, k) ? ' done' : ''}`);
        row.append(el('div', 'name', SLOT_NAMES[k]));
        let what = '';
        if (k === 'terrain') what = `${fmtHours(tp.terrainSec / 3600)} d’aménagement`;
        else if (k === 'business') what = tp.business ? `${BUSINESSES[tp.business.biz].name} · ${BUSINESSES[tp.business.biz].milestones[tp.business.m].name}` : '';
        else {
          const p = g.placedById(tp[k]);
          what = p ? ITEMS[p.item].name : '';
        }
        row.append(el('div', 'info', what || '—'));
        b.append(row);
      }
    });
  }

  toast(text: string, ms = 4000) {
    const t = $('toast');
    t.textContent = text;
    t.hidden = false;
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => (t.hidden = true), ms);
  }

  // ---------------------------------------------------------
  //  Boutons de test (adresse avec ?debug)
  // ---------------------------------------------------------
  private setupDebug() {
    $('debug').hidden = false;
    $('dbg-plus').onclick = () => this.actions.debugAdd(3600);
    const speedBtn = $('dbg-speed');
    speedBtn.onclick = () => {
      const s = this.game.currentSpeed === 1 ? 60 : this.game.currentSpeed === 60 ? 600 : 1;
      this.game.setSpeed(s);
      speedBtn.textContent = `Vitesse x${s}`;
    };
    const reset = $('dbg-reset');
    let step = 0;
    let timer = 0;
    reset.onclick = () => {
      clearTimeout(timer);
      step++;
      if (step === 3) {
        step = 0;
        reset.textContent = 'Reset';
        this.actions.debugReset();
        return;
      }
      reset.textContent = step === 1 ? 'Sûr ?' : 'Vraiment ? Tout effacer';
      timer = window.setTimeout(() => {
        step = 0;
        reset.textContent = 'Reset';
      }, 3000);
    };
  }
}
