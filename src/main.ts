// Point d'entrée : charge les sprites, crée le monde, lance la boucle.
import { BASE, World } from './game/world';
import { Hero } from './game/hero';
import { WorkTimer } from './game/state';
import { drawWorld } from './render/draw';
import { loadSprites } from './render/sprites';
import { View } from './ui/controls';
import { Hud } from './ui/hud';

async function start() {
  const missing = await loadSprites();
  if (missing.length) console.warn('Sprites introuvables :', missing);

  const canvas = document.getElementById('world') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const hudEl = document.getElementById('hud')!;

  const timer = new WorkTimer();
  const world = new World();
  const hero = new Hero();
  // sur téléphone le panneau est en bas : on centre le monde au-dessus de lui
  const view = new View(canvas, () => (innerWidth <= 600 ? hudEl.offsetHeight + 10 : 0));

  const toggleWork = () => {
    if (timer.running) timer.stop();
    else timer.start();
    hero.replan();
    hud.update(Date.now());
  };
  const hud = new Hud(timer, world, { toggleWork });

  // Tests : ?debug&h=120 place le compteur à 120 h, ?debug&run lance le minuteur.
  const params = new URLSearchParams(location.search);
  if (params.has('debug')) {
    const hParam = params.get('h');
    if (hParam !== null && !Number.isNaN(Number(hParam))) timer.setHours(Number(hParam));
    if (params.has('run')) timer.start();
  }
  if (timer.notice) hud.toast(timer.notice, 8000);

  // Le temps de travail est rangé et sauvegardé chaque seconde avec l'horloge réelle.
  // Même si l'onglet est en arrière-plan (et que l'affichage est en pause), le total reste juste.
  setInterval(() => {
    const wasRunning = timer.running;
    timer.tick();
    if (wasRunning && !timer.running) {
      hud.toast(timer.notice, 8000);
      hero.replan();
    }
  }, 1000);
  const saveNow = () => timer.tick();
  document.addEventListener('visibilitychange', saveNow);
  addEventListener('pagehide', saveNow);

  // Boucle d'affichage (environ 60 fois par seconde quand l'onglet est visible).
  let last = performance.now();
  const frame = (t: number) => {
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    const now = Date.now();
    const h = timer.total(now) / 3600;

    if (hud.update(now) !== null) hero.cheer();
    hero.update(dt, t, timer.running, h, world);

    view.setPlotTiles(BASE + 2 * world.ext(h));
    drawWorld(ctx, view.cam, world, h, hero, [], t, !timer.running);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

start();
