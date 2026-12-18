// Panneau d'informations, écran de statut, boutons de test.
import { STAGES, TIERS } from '../data/stages';
import type { WorkTimer } from '../game/state';
import type { World } from '../game/world';
import { spriteUrl } from '../render/sprites';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

/** 3725 s → "1h02" */
export function fmtClock(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${h}h${String(m).padStart(2, '0')}`;
}

/** Durée lisible : "45 min", "3 h 20 min", "120 h". */
export function fmtDuration(sec: number): string {
  const min = Math.max(0, Math.ceil(sec / 60));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h >= 20 || m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

/** Nombre de jours pour faire `sec` secondes de travail au rythme moyen. */
function fmtDays(sec: number, perDay: number): string {
  if (perDay <= 0) return '';
  const days = Math.ceil(sec / perDay);
  if (days <= 1) return "aujourd'hui ou demain";
  if (days < 60) return `${days} jours`;
  return `${Math.round(days / 30)} mois`;
}

const MAJORS = STAGES.filter((s) => s.major);
const GOAL_H = STAGES[STAGES.length - 1].h;

export interface HudActions {
  toggleWork: () => void;
}

export class Hud {
  private lastStage = -1;
  private toastTimer = 0;
  private lastStatusRender = 0;

  constructor(
    private timer: WorkTimer,
    private world: World,
    actions: HudActions,
  ) {
    $('go').onclick = actions.toggleWork;
    $('status-btn').onclick = () => this.openStatus();
    $('status-close').onclick = () => ($('status').hidden = true);
    $('status').onclick = (e) => {
      if (e.target === $('status')) $('status').hidden = true;
    };
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape') $('status').hidden = true;
    });
    if (new URLSearchParams(location.search).has('debug')) this.setupDebug();
  }

  /** Met à jour le panneau. Renvoie le palier atteint s'il vient de changer. */
  update(now: number): number | null {
    const sec = this.timer.total(now);
    const h = sec / 3600;
    const i = this.world.stageIndex(h);
    const stage = STAGES[i];
    const tier = TIERS[this.world.tier(h)];

    $('time').textContent = fmtClock(sec);
    $('stage').textContent = stage.text;
    $('tier-name').textContent = tier.name;
    const icon = spriteUrl(tier.icon);
    const img = $<HTMLImageElement>('tier-icon');
    if (icon && img.getAttribute('src') !== icon) img.src = icon;

    const next = STAGES[i + 1];
    if (next) {
      const pct = ((h - stage.h) / (next.h - stage.h)) * 100;
      $('fill').style.width = `${Math.min(100, pct)}%`;
      $('next').textContent = `Prochain palier dans ${fmtDuration((next.h - h) * 3600)} : ${next.text}`;
    } else {
      $('fill').style.width = '100%';
      $('next').textContent = 'Tout est débloqué. Bravo !';
    }

    const go = $('go');
    go.classList.toggle('on', this.timer.running);
    go.textContent = this.timer.running ? "■ Je m'arrête" : '▶ Je travaille';

    if (!$('status').hidden && now - this.lastStatusRender > 1000) this.renderStatus(now);

    const changed = this.lastStage !== -1 && i > this.lastStage ? i : null;
    if (changed !== null) this.toast(`Nouveau : ${stage.text}`);
    this.lastStage = i;
    return changed;
  }

  toast(text: string, ms = 4000) {
    const t = $('toast');
    t.textContent = text;
    t.hidden = false;
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => (t.hidden = true), ms);
  }

  // ---------------------------------------------------------
  //  Écran de statut
  // ---------------------------------------------------------
  private openStatus() {
    $('status').hidden = false;
    this.renderStatus(Date.now());
    $('status-close').focus();
  }

  private renderStatus(now: number) {
    this.lastStatusRender = now;
    const sec = this.timer.total(now);
    const h = sec / 3600;
    const perDay = this.timer.dailyAverage();
    const tier = TIERS[this.world.tier(h)];
    const stage = this.world.stage(h);
    const nextMajor = MAJORS.find((m) => m.h > h);
    const prevMajorH = [...MAJORS].reverse().find((m) => m.h <= h)?.h ?? 0;

    let html = '<dl class="stat-grid">';
    html += `<dt>Temps total</dt><dd><b>${fmtClock(sec)}</b></dd>`;
    html += `<dt>Niveau</dt><dd>${tier.name}</dd>`;
    html += `<dt>Palier actuel</dt><dd>${stage.text}</dd>`;
    html += `<dt>Rythme</dt><dd>${perDay > 0 ? `${fmtClock(perDay)} par jour (7 derniers jours travaillés)` : 'pas encore mesuré'}</dd>`;
    html += '</dl>';

    if (nextMajor) {
      const pct = Math.min(100, ((h - prevMajorH) / (nextMajor.h - prevMajorH)) * 100);
      const left = (nextMajor.h - h) * 3600;
      const days = fmtDays(left, perDay);
      html += `<div>Prochain grand palier : <b>${nextMajor.major}</b> (${nextMajor.h} h)</div>`;
      html += `<div class="bar"><div style="width:${pct}%"></div></div>`;
      html += `<div style="font-size:12px;color:var(--mut)">Encore ${fmtDuration(left)} de travail${days ? `, soit environ ${days} à ton rythme` : ''}.</div>`;
    }
    const leftGoal = Math.max(0, (GOAL_H - h) * 3600);
    const goalDays = fmtDays(leftGoal, perDay);
    html += `<div style="font-size:12px;color:var(--mut);margin-top:6px">Objectif final (${GOAL_H} h) : ${Math.min(100, (h / GOAL_H) * 100).toFixed(1)} %${leftGoal > 0 && goalDays ? `, environ ${goalDays} à ton rythme` : ''}.</div>`;

    html += '<ul class="milestones">';
    for (const m of MAJORS) {
      const tierOf = TIERS[STAGES.filter((s) => s.h <= m.h && s.tier !== undefined).pop()?.tier ?? 0];
      const icon = spriteUrl(tierOf.icon) ?? '';
      const cls = h >= m.h ? 'done' : m === nextMajor ? 'current' : '';
      html += `<li class="${cls}"><img src="${icon}" alt="">${h >= m.h ? '✓ ' : ''}${m.major}<span class="h">${m.h} h</span></li>`;
    }
    html += '</ul>';

    const upcoming = STAGES.filter((s) => s.h > h).slice(0, 3);
    if (upcoming.length) {
      html += '<div style="margin-top:10px;font-size:12px">Bientôt :</div><ul class="upcoming">';
      for (const u of upcoming) html += `<li>${u.text} <i>(dans ${fmtDuration((u.h - h) * 3600)})</i></li>`;
      html += '</ul>';
    }
    $('status-body').innerHTML = html;
  }

  // ---------------------------------------------------------
  //  Boutons de test (adresse avec ?debug)
  // ---------------------------------------------------------
  private setupDebug() {
    $('debug').hidden = false;
    $('dbg-plus').onclick = () => this.timer.addSeconds(3600);
    $('dbg-plus10').onclick = () => this.timer.addSeconds(36000);
    const speedBtn = $('dbg-speed');
    speedBtn.onclick = () => {
      const s = this.timer.currentSpeed === 1 ? 60 : this.timer.currentSpeed === 60 ? 600 : 1;
      this.timer.setSpeed(s);
      speedBtn.textContent = `Vitesse x${s}`;
    };
    const reset = $('dbg-reset');
    let armed = 0;
    reset.onclick = () => {
      if (armed) {
        clearTimeout(armed);
        armed = 0;
        this.timer.reset();
        this.lastStage = -1;
        reset.textContent = 'Reset';
      } else {
        reset.textContent = 'Sûr ? Re-clique';
        armed = window.setTimeout(() => {
          armed = 0;
          reset.textContent = 'Reset';
        }, 2500);
      }
    };
  }
}
