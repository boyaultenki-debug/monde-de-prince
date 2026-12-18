// Minuteur de travail + sauvegarde dans le navigateur (localStorage).
//
// Le temps est compté avec l'horloge réelle (Date.now), jamais en comptant des images :
// si l'onglet est en arrière-plan, le navigateur ralentit l'affichage, mais l'heure
// réelle continue d'avancer, donc le total reste juste.

const KEY = 'monde-prince:v2';
const OLD_KEY_V1 = 'monde-prince'; // sauvegarde du prototype : { sec }

/**
 * Au-delà de cet écart sans nouvelles de la page (ordinateur en veille, onglet fermé),
 * le temps n'est pas compté et le minuteur s'arrête : on ne veut pas compter une nuit
 * de sommeil parce qu'on a oublié de cliquer sur "Je m'arrête".
 */
export const MAX_GAP_MS = 15 * 60 * 1000;

/** Ce qui est écrit dans localStorage. Changer la forme = augmenter v et ajouter une migration. */
interface SaveV2 {
  v: 2;
  /** secondes de travail cumulées (au moment `at`) */
  sec: number;
  /** le minuteur tournait-il au moment `at` ? */
  running: boolean;
  /** date (ms) de la dernière écriture */
  at: number;
  /** secondes travaillées par jour, ex : { "2026-12-18": 5400 } */
  days: Record<string, number>;
}

function today(now: number): string {
  const d = new Date(now);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Lit la sauvegarde, en convertissant les anciennes versions. */
function load(): SaveV2 {
  const fresh: SaveV2 = { v: 2, sec: 0, running: false, at: Date.now(), days: {} };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && data.v === 2 && typeof data.sec === 'number') return { ...fresh, ...data };
    }
    // Migration v1 → v2 : le prototype ne gardait que { sec }.
    const old = localStorage.getItem(OLD_KEY_V1);
    if (old) {
      const data = JSON.parse(old);
      if (data && typeof data.sec === 'number') return { ...fresh, sec: data.sec };
    }
  } catch {
    // sauvegarde illisible : on repart de zéro plutôt que de planter
  }
  return fresh;
}

export class WorkTimer {
  /** secondes cumulées au moment `since` */
  private base: number;
  /** date (ms) depuis laquelle le minuteur tourne, ou null s'il est arrêté */
  private since: number | null = null;
  /** vitesse de test (x1 normalement, x60 ou x600 en mode debug) */
  private speed = 1;
  private days: Record<string, number>;
  /** message à montrer au joueur au démarrage (ex : temps non compté) */
  notice = '';

  constructor(now = Date.now()) {
    const s = load();
    this.base = s.sec;
    this.days = s.days;
    if (s.running) {
      const gap = now - s.at;
      if (gap <= MAX_GAP_MS) {
        // simple rechargement de la page : on continue comme si de rien n'était
        this.base += gap / 1000;
        this.addToDay(s.at, gap / 1000);
        this.since = now;
      } else {
        this.notice = `Le minuteur s'est arrêté : la page était fermée depuis ${Math.round(gap / 60000)} min (non comptées).`;
      }
    }
    this.save(now);
  }

  get running(): boolean {
    return this.since !== null;
  }

  get currentSpeed(): number {
    return this.speed;
  }

  /** Secondes de travail cumulées à l'instant `now`. */
  total(now = Date.now()): number {
    if (this.since === null) return this.base;
    return this.base + ((now - this.since) / 1000) * this.speed;
  }

  start(now = Date.now()) {
    if (this.since !== null) return;
    this.since = now;
    this.save(now);
  }

  stop(now = Date.now()) {
    if (this.since === null) return;
    this.commit(now);
    this.since = null;
    this.save(now);
  }

  /**
   * À appeler régulièrement (chaque seconde). Range le temps écoulé dans `base`,
   * détecte une mise en veille de l'ordinateur, et sauvegarde.
   */
  tick(now = Date.now()) {
    if (this.since !== null && now - this.since > MAX_GAP_MS) {
      const lost = Math.round((now - this.since) / 60000);
      this.since = null;
      this.notice = `Minuteur arrêté : l'ordinateur était en veille (${lost} min non comptées).`;
    }
    this.commit(now);
    this.save(now);
  }

  /** Bouton de test : ajoute du temps sans toucher aux statistiques par jour. */
  addSeconds(sec: number, now = Date.now()) {
    this.commit(now);
    this.base += sec;
    this.save(now);
  }

  /** Test : fixe directement le total (adresse ?debug&h=120). */
  setHours(h: number, now = Date.now()) {
    this.commit(now);
    this.base = h * 3600;
    this.save(now);
  }

  setSpeed(speed: number, now = Date.now()) {
    this.commit(now);
    this.speed = speed;
  }

  reset(now = Date.now()) {
    this.base = 0;
    this.days = {};
    this.since = this.since === null ? null : now;
    this.save(now);
  }

  /** Moyenne de secondes travaillées par jour, sur les 7 derniers jours où il a travaillé. */
  dailyAverage(): number {
    const worked = Object.keys(this.days)
      .sort()
      .slice(-7)
      .map((d) => this.days[d])
      .filter((s) => s > 60);
    if (worked.length === 0) return 0;
    return worked.reduce((a, b) => a + b, 0) / worked.length;
  }

  /** Range le temps écoulé depuis `since` dans `base` (et dans les stats du jour). */
  private commit(now: number) {
    if (this.since === null) return;
    const real = (now - this.since) / 1000;
    this.base += real * this.speed;
    this.addToDay(now, real * this.speed);
    this.since = now;
  }

  private addToDay(now: number, sec: number) {
    const d = today(now);
    this.days[d] = (this.days[d] ?? 0) + sec;
  }

  save(now = Date.now()) {
    const data: SaveV2 = { v: 2, sec: this.base, running: this.since !== null, at: now, days: this.days };
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      // stockage plein ou interdit (navigation privée) : le jeu continue sans sauvegarder
    }
  }
}
