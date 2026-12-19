// Point d'entrée : charge les sprites, crée le monde et la partie, relie la carte, le héros et le panneau.
import { BUSINESSES, BUSINESS_IDS, OFFICE_PROPS } from './data/business';
import { ITEMS, type ItemId } from './data/items';
import { PARCELS, BLOCK } from './data/parcels';
import { SHOP } from './data/shop';
import type { AssetName, ImageName } from './data/sprites';
import { BARROW_PART, GROUNDS, SOILS, type GroundId } from './data/terrain';
import { TIERS } from './data/tiers';
import { Deliveries } from './game/delivery';
import { Hero, type Work, type WorkAnim } from './game/hero';
import { CHOP_PART, pileSpot, sliceState, tileSpot, workSpots, type Spot } from './game/site';
import { Game, isSave, KEY, type JobAction, type Placed, type Task } from './game/state';
import { CLOUD } from './data/config';
import { Cloud, within } from './net/cloud';
import { N, World, type Decor } from './game/world';
import { drawWorld, itemTop, toolPoint, type PlacedView, type Scene } from './render/draw';
import { burst, chips, sparks, updateFx } from './render/fx';
import { Ground } from './render/ground';
import { isoToArt } from './render/iso';
import { img, loadSprites, spriteUrl } from './render/sprites';
import { View } from './ui/controls';
import { fmtEur, fmtHours, Hud, type PickKind } from './ui/hud';

const $ = (id: string) => document.getElementById(id)!;

/** Heures de la partie gardée dans ce navigateur (0 s'il n'y en a pas). */
function localHours(): number {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return isSave(d) ? d.total : 0;
  } catch {
    return 0;
  }
}

async function start() {
  const missing = await loadSprites();
  if (missing.length) console.warn('Sprites introuvables :', missing);

  const canvas = document.getElementById('world') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;

  // compte en ligne : si le serveur a une partie plus avancée que ce navigateur, on la prend
  // AVANT de créer la partie (au plus 4 s d'attente, sinon on joue en local)
  const cloud = new Cloud();
  await within(cloud.init(), 3000);
  if (cloud.signedIn) {
    try {
      const remote = await within(cloud.pull(), 4000);
      if (remote && isSave(remote.data) && remote.hours > localHours()) localStorage.setItem(KEY, JSON.stringify(remote.data));
    } catch {
      // pas de réseau : on joue avec la copie du navigateur, l'envoi se fera plus tard
    }
  }

  const world = new World();
  const game = new Game(world);
  const forSale = (bx: number, by: number) => {
    const p = PARCELS.findIndex((q) => q.bx === bx && q.by === by);
    return p >= 0 && !game.parcels.includes(p);
  };
  const ground = new Ground(world, forSale);
  world.onGroundChange = (bx, by) => ground.dirty(bx, by);
  // les clôtures des parcelles déjà achetées n'existent plus
  for (const p of game.parcels) removeParcelDecor(p);
  const hero = new Hero(world.rest);
  const view = new View(canvas);
  const deliveries = new Deliveries();

  function removeParcelDecor(p: number) {
    for (let i = world.decor.length - 1; i >= 0; i--) if (world.decor[i].parcel === p) world.decor.splice(i, 1);
  }

  // ---------- bureau ----------
  const O = world.office;
  const CHOP_SPOT: Spot = { x: world.stump.x - 0.6, y: world.stump.y + 0.6, flip: false };
  const DESK_SPOT: Spot = { x: O.x, y: O.y, flip: false };
  const READ_SPOT: Spot = { x: O.x + 0.8, y: O.y + 0.35, flip: true };
  /** les meubles de la planche p7 sont dessinés aussi grands que le perso : on les réduit */
  const OFFICE_SCALE = 0.6;
  const OFFICE_SLOTS: [number, number][] = [[-1, 0], [0, -1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
  const officeDecor = (): Decor[] => {
    const out: Decor[] = [];
    if (!hero.atDesk) out.push({ sprite: 'desk_camp', x: O.x, y: O.y, scale: OFFICE_SCALE });
    let slot = 0;
    for (const b of BUSINESS_IDS) {
      const done = game.biz(b).done;
      let prop: string | null = null;
      for (let i = 0; i < done; i++) prop = OFFICE_PROPS[b][i] ?? prop;
      if (!prop || slot >= OFFICE_SLOTS.length) continue;
      const [dx, dy] = OFFICE_SLOTS[slot++];
      out.push({ sprite: prop as ImageName, x: O.x + dx, y: O.y + dy, scale: OFFICE_SCALE });
    }
    return out;
  };

  // ---------- état de l'interface ----------
  type Mode = 'idle' | 'place' | 'terrain';
  let mode: Mode = 'idle';
  let placing: { kind: PickKind; item: ItemId } | null = null;
  let ghost: Scene['ghost'] = null;
  let parcelHover: number = -1;
  const soldSigns: { decor: Decor; until: number }[] = [];

  // outil terrain : 3 travaux + 10 sols, chacun avec son icône
  const ACTIONS: { label: string; icon: AssetName; a: JobAction; works?: true }[] = [
    { label: 'Abattre / retirer', icon: 'icon_t_clear', a: { kind: 'clear' }, works: true },
    { label: 'Creuser', icon: 'icon_t_dig', a: { kind: 'dig' }, works: true },
    { label: 'Assécher', icon: 'icon_t_fill', a: { kind: 'fill' }, works: true },
    ...(Object.keys(SOILS) as GroundId[]).map((g) => ({ label: GROUNDS[g].name, icon: `icon_t_${g}` as AssetName, a: { kind: 'soil', ground: g } as JobAction })),
  ];
  const HINTS: Record<JobAction['kind'], string> = {
    clear: 'arbres et buissons 15 min, rochers et objets 30 min par case.',
    dig: 'herbe → fosse → eau peu profonde → eau profonde, 30 min par niveau.',
    fill: 'eau ou fosse → terre, 30 min par case.',
    soil: 'sur une case dégagée, hors de l’eau. Temps et prix par case.',
  };
  let action = 0;
  let shape: 'rect' | 'brush' = 'rect';
  const sel = new Set<number>();
  let rectStart: [number, number] | null = null;

  // ---------- caches par chantier ----------
  const piles = new Map<number, { x: number; y: number }>();
  const spots = new Map<number, Spot[]>();
  const rectOf = (p: Placed) => game.rectOf(p);

  const hud = new Hud(game, {
    // « Je travaille » : arrête le minuteur s'il tourne, sinon ouvre (ou ferme) les 5 cadres
    toggleWork: () => {
      if (game.running) {
        game.stop();
        return;
      }
      if (hud.workMenuOpen) hud.closeWorkMenu();
      else hud.openWorkMenu();
    },
    work: (slot) => {
      if (game.complete && slot !== 'business' && slot !== 'plaisirs') return hud.toast('Les 8 paliers sont finis : il reste le bureau et la boutique.');
      switch (slot) {
        case 'business':
          return hud.openBusiness();
        case 'plaisirs':
          return hud.openPlaisirs();
        case 'terrain':
          return setMode('terrain');
        case 'construction':
        case 'sport': {
          const p = game.placedById(game.progress[slot]);
          if (!p) return hud.openChoice(slot);
          if (p.done) return hud.toast(`${ITEMS[p.item].name} : déjà construit pour ce palier.`);
          return work({ type: 'build', id: p.id });
        }
      }
    },
    pick: (kind, item) => {
      placing = { kind, item };
      setMode('place');
    },
    setTask: (task) => {
      hud.closeModal();
      work(task);
    },
    openMilestone: (b) => {
      const msg = game.openMilestone(b);
      if (msg) hud.toast(msg);
    },
    buyParcel: (p) => {
      const msg = game.buyParcel(p);
      if (msg) return hud.toast(msg);
      removeParcelDecor(p);
      ground.dirty(PARCELS[p].bx, PARCELS[p].by);
      const s = world.signSpot(p);
      const decor: Decor = { sprite: 'sign_sold', x: s.x, y: s.y, scale: 1.2, top: true };
      soldSigns.push({ decor, until: performance.now() + 4000 });
      hud.toast(`Parcelle achetée : elle est à toi. Dégage-la avec l’outil terrain.`, 5000);
    },
    debugAdd: (sec) => {
      if (!game.task) return hud.toast("Choisis d'abord une tâche.");
      game.addWork(sec);
    },
    debugReset: async () => {
      game.reset();
      game.lock();
      if (cloud.signedIn) await within(cloud.push(game.s, 0, true).catch(() => false), 4000);
      location.reload();
    },
  });

  /** Choisit la tâche et lance le minuteur. */
  function work(task: Task) {
    game.setTask(task);
    const msg = game.start();
    if (msg) hud.toast(msg);
  }

  // ---------- modes ----------
  function setMode(m: Mode) {
    mode = m;
    view.tool = m === 'terrain';
    $('place-bar').hidden = m !== 'place';
    $('terrain-bar').hidden = m !== 'terrain';
    ghost = null;
    sel.clear();
    if (m === 'place' && placing) {
      const it = ITEMS[placing.item];
      $('place-text').textContent = `Pose « ${it.name} » (${it.fw}×${it.fh}) : clique sur la carte.`;
    }
    if (m !== 'place') placing = null;
    if (m === 'terrain') renderTerrainBar();
  }
  $('place-cancel').onclick = () => setMode('idle');
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mode !== 'idle' && $('modal').hidden) setMode('idle');
  });

  function renderTerrainBar() {
    const works = $('terrain-works');
    const soils = $('terrain-soils');
    works.innerHTML = '';
    soils.innerHTML = '';
    ACTIONS.forEach((A, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `tool${i === action ? ' on' : ''}`;
      const c = A.a.kind === 'soil' ? SOILS[A.a.ground]! : null;
      const im = document.createElement('img');
      im.src = spriteUrl(A.icon) ?? '';
      im.alt = '';
      const n = document.createElement('span');
      n.className = 'n';
      n.textContent = A.label;
      const k = document.createElement('span');
      k.className = 'c';
      const min = (h: number) => `${Math.round(h * 60)} min`;
      k.textContent = c ? `${min(c.hours)}${c.eur ? ` · ${c.eur} €` : ''}` : A.a.kind === 'clear' ? '15–30 min' : '30 min';
      b.append(im, n, k);
      b.onclick = () => {
        action = i;
        sel.clear();
        renderTerrainBar();
      };
      (A.works ? works : soils).append(b);
    });
    $('terrain-hint').textContent = `${ACTIONS[action].label} : ${HINTS[ACTIONS[action].a.kind]}`;
    $('shape-rect').classList.toggle('on', shape === 'rect');
    $('shape-brush').classList.toggle('on', shape === 'brush');
    updateCost();
  }
  $('shape-rect').onclick = () => ((shape = 'rect'), renderTerrainBar());
  $('shape-brush').onclick = () => ((shape = 'brush'), renderTerrainBar());
  $('terrain-clear').onclick = () => (sel.clear(), updateCost());
  $('terrain-close').onclick = () => setMode('idle');
  $('terrain-ok').onclick = () => {
    const tiles = [...sel].map((i) => [i % N, Math.floor(i / N)] as [number, number]);
    const msg = game.queueJobs(tiles, ACTIONS[action].a);
    if (msg) return hud.toast(msg);
    sel.clear();
    setMode('idle');
    work({ type: 'terrain' });
  };
  $('terrain-go').onclick = () => {
    setMode('idle');
    work({ type: 'terrain' });
  };

  function selCost() {
    let hours = 0;
    let eur = 0;
    let ok = 0;
    for (const i of sel) {
      const c = game.jobCost(i % N, Math.floor(i / N), ACTIONS[action].a);
      if (!c) continue;
      ok++;
      hours += c.hours;
      eur += c.eur;
    }
    return { hours, eur, ok };
  }
  function updateCost() {
    const c = selCost();
    $('terrain-cost').textContent = sel.size
      ? `${c.ok} case${c.ok > 1 ? 's' : ''} · ${fmtHours(c.hours)}${c.eur ? ` · ${fmtEur(c.eur)}` : ''}${c.eur > game.money ? ' (pas assez)' : ''}`
      : 'Glisse sur la carte pour sélectionner des cases.';
    ($('terrain-ok') as HTMLButtonElement).disabled = !c.ok || c.eur > game.money;
    const go = $('terrain-go') as HTMLButtonElement;
    go.hidden = !game.queue.length;
    go.textContent = `Travailler sur la file (${game.queue.length} case${game.queue.length > 1 ? 's' : ''})`;
  }
  const tileOf = (wx: number, wy: number): [number, number] => [Math.floor(wx), Math.floor(wy)];
  view.onToolDown = (wx, wy) => {
    const [x, y] = tileOf(wx, wy);
    if (shape === 'rect') {
      rectStart = [x, y];
      sel.clear();
    }
    view.onToolMove(wx, wy);
  };
  view.onToolMove = (wx, wy) => {
    const [x, y] = tileOf(wx, wy);
    if (shape === 'brush') {
      if (world.inside(x, y)) sel.add(world.idx(x, y));
    } else if (rectStart) {
      sel.clear();
      const [x0, x1] = [Math.min(rectStart[0], x), Math.max(rectStart[0], x)];
      const [y0, y1] = [Math.min(rectStart[1], y), Math.max(rectStart[1], y)];
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (world.inside(tx, ty)) sel.add(world.idx(tx, ty));
    }
    updateCost();
  };
  view.onToolUp = () => {
    rectStart = null;
    updateCost();
  };

  // ---------- placement et clics sur la carte ----------
  const priceOf = (kind: PickKind, id: ItemId): number => {
    if (kind === 'plaisir') return TIERS[game.tier]?.plaisirs.price ?? 0;
    if (kind === 'shop') return SHOP.find((c) => c.items.includes(id))?.price ?? 0;
    return 0;
  };
  const ghostAt = (wx: number, wy: number) => {
    if (mode === 'idle') {
      const [x, y] = tileOf(wx, wy);
      const p = world.inside(x, y) ? world.parcelAt(x, y) : -1;
      parcelHover = p >= 0 && !game.parcels.includes(p) ? p : -1;
      return;
    }
    if (mode !== 'place' || !placing) return;
    const it = ITEMS[placing.item];
    const x = Math.round(wx - it.fw / 2);
    const y = Math.round(wy - it.fh / 2);
    const v = game.canPlace(placing.item, x, y);
    const price = priceOf(placing.kind, placing.item);
    if (v.ok && price > game.money) ghost = { item: placing.item, x, y, ok: false, why: `Il manque ${fmtEur(price - game.money)}` };
    else ghost = { item: placing.item, x, y, ...v };
  };
  view.onHover = ghostAt;
  view.onTap = (wx, wy) => {
    if (mode === 'idle') {
      const [x, y] = tileOf(wx, wy);
      if (!world.inside(x, y)) return;
      const p = world.parcelAt(x, y);
      if (p >= 0 && !game.parcels.includes(p)) hud.openParcel(p);
      return;
    }
    if (mode !== 'place' || !placing) return;
    ghostAt(wx, wy);
    if (!ghost) return;
    if (!ghost.ok) return hud.toast(ghost.why, 2000);
    const { kind, item } = placing;
    if (kind === 'construction' || kind === 'sport') {
      const p = game.placeProject(kind, item, ghost.x, ghost.y);
      if (!p) return hud.toast('Impossible ici.');
      work({ type: 'build', id: p.id });
      hud.toast('Chantier posé : au travail !', 3000);
    } else {
      const r = game.buy(kind, item, ghost.x, ghost.y);
      if (typeof r === 'string') return hud.toast(r, 3000);
      deliveries.start(r);
      hud.toast(`${ITEMS[item].name} : livraison en cours…`, 3000);
    }
    setMode('idle');
  };

  // Tests : ?debug&run lance le minuteur au démarrage.
  const params = new URLSearchParams(location.search);
  if (params.has('debug')) Object.assign(window, { __img: img, __game: game, __world: world, __view: view });
  if (params.has('debug') && params.has('run')) game.start();
  if (game.notice) hud.toast(game.notice, 8000);

  // ---------- événements de la partie ----------
  const handle = (events: ReturnType<Game['update']>) => {
    let toasted = false;
    for (const e of events) {
      switch (e.type) {
        case 'built': {
          hero.reaction('cheer');
          const t = itemTop(e.placed.item, e.placed.x, e.placed.y);
          burst(t.ax, t.ay - t.h * 0.4, t.w, t.h * 0.6);
          hud.toast(`Terminé : ${ITEMS[e.placed.item].name} !`, 4000);
          piles.delete(e.placed.id);
          spots.delete(e.placed.id);
          toasted = true;
          break;
        }
        case 'milestone':
          hero.reaction('victory');
          hud.toast(`${BUSINESSES[e.biz].name} : « ${BUSINESSES[e.biz].milestones[e.m].name} » réussi !`, 4500);
          toasted = true;
          break;
        case 'opened':
          if (e.m > 0) hero.reaction('idea');
          break;
        case 'tier':
          hero.reaction('cheer');
          hud.toast(e.tier + 1 < TIERS.length ? `Palier ${e.tier + 1} terminé ! Palier ${e.tier + 2} : ${TIERS[e.tier + 1].name}` : 'Les 8 paliers sont finis. Bravo !', 6000);
          toasted = true;
          break;
        case 'stopped':
          if (e.why) hud.toast(e.why, 8000);
          else if (!toasted) hud.toast('Tâche finie : minuteur arrêté. Clique sur « Je travaille » pour la suite.', 5000);
          toasted = true;
          break;
        case 'job':
          break;
      }
    }
  };

  setInterval(() => handle(game.tick()), 1000);
  const saveNow = () => game.tick();
  document.addEventListener('visibilitychange', saveNow);
  addEventListener('pagehide', saveNow);

  // ---------- sauvegarde en ligne ----------
  let pushedAt = 0;
  let pushing = false;
  /** Envoie la partie si elle a changé. Si le serveur en a une plus avancée : on la reprend. */
  const sync = async (force = false) => {
    if (!cloud.signedIn || pushing || (!force && game.s.at === pushedAt)) return;
    pushing = true;
    game.save();
    const at = game.s.at;
    try {
      const ok = await cloud.push(game.s, game.s.total);
      if (ok) pushedAt = at;
      else await adoptRemote();
    } catch {
      // réessai au prochain tour
    } finally {
      pushing = false;
      renderCloud();
    }
  };
  /** Remplace la partie de ce navigateur par celle du serveur (plus avancée) et recharge. */
  const adoptRemote = async () => {
    const r = await cloud.pull();
    if (!r || !isSave(r.data) || r.hours <= game.s.total) return;
    game.lock();
    localStorage.setItem(KEY, JSON.stringify(r.data));
    hud.toast('Une partie plus avancée était en ligne : je la charge.', 3000);
    setTimeout(() => location.reload(), 1200);
  };
  setInterval(() => sync(), CLOUD.every * 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') sync();
  });
  cloud.onChange = () => renderCloud();

  function renderCloud() {
    const b = $('cloud');
    b.classList.toggle('on', cloud.signedIn && !cloud.error);
    b.classList.toggle('err', cloud.signedIn && !!cloud.error);
    if (!cloud.signedIn) b.textContent = '☁ Se connecter pour sauvegarder en ligne';
    else if (cloud.error) b.textContent = `☁ ${cloud.email} · hors ligne, réessai bientôt`;
    else b.textContent = `☁ ${cloud.email} · ${cloud.lastSync ? `sauvegardé à ${new Date(cloud.lastSync).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : 'connecté'}`;
  }
  renderCloud();
  if (cloud.signedIn) sync(true);

  $('cloud').onclick = () => openAccount();
  function openAccount() {
    hud.openModal('Compte et sauvegarde', (body) => {
      const box = document.createElement('div');
      box.className = 'account';
      const msg = document.createElement('div');
      msg.className = 'msg';
      const btn = (text: string, fn: () => void, primary = false) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = text;
        if (primary) b.className = 'primary';
        b.onclick = fn;
        return b;
      };
      if (cloud.signedIn) {
        const p = document.createElement('p');
        p.className = 'sub';
        p.textContent = `Connecté : ${cloud.email}. Ta partie est envoyée toutes les ${CLOUD.every} s et quand tu quittes la page. Sur un autre appareil, connecte-toi avec le même compte pour la retrouver.`;
        box.append(
          p,
          btn('Sauvegarder maintenant', async () => {
            await sync(true);
            msg.className = cloud.error ? 'msg' : 'msg ok';
            msg.textContent = cloud.error ? `Échec : ${cloud.error}` : 'Sauvegardé en ligne.';
          }, true),
          btn('Se déconnecter', async () => {
            await sync(true);
            await cloud.signOut();
            hud.closeModal();
            renderCloud();
          }),
        );
      } else {
        const p = document.createElement('p');
        p.className = 'sub';
        p.textContent = 'Avec un compte, ta partie est gardée en ligne : tu la retrouves sur n’importe quel navigateur ou appareil.';
        const email = document.createElement('input');
        email.type = 'email';
        email.placeholder = 'E-mail';
        email.autocomplete = 'email';
        const pw = document.createElement('input');
        pw.type = 'password';
        pw.placeholder = 'Mot de passe (6 caractères minimum)';
        pw.autocomplete = 'current-password';
        const after = async () => {
          // première connexion : on garde la partie la plus avancée (serveur ou navigateur)
          const r = await cloud.pull().catch(() => null);
          if (r && isSave(r.data) && r.hours > game.s.total) return adoptRemote();
          await sync(true);
          hud.closeModal();
          hud.toast('Connecté : ta partie est sauvegardée en ligne.', 3500);
        };
        const go = (signup: boolean) => async () => {
          msg.className = 'msg';
          msg.textContent = '…';
          const e = await (signup ? cloud.signUp(email.value.trim(), pw.value) : cloud.signIn(email.value.trim(), pw.value));
          if (e === 'confirm') {
            msg.className = 'msg ok';
            msg.textContent = 'Compte créé. Clique sur le lien reçu par e-mail pour le confirmer, puis reviens ici et connecte-toi.';
          } else if (e) msg.textContent = e;
          else await after();
        };
        pw.onkeydown = (ev) => {
          if (ev.key === 'Enter') go(false)();
        };
        const row = document.createElement('div');
        row.className = 'row';
        row.append(btn('Se connecter', go(false), true), btn('Créer un compte', go(true)));
        box.append(p, email, pw, row);
        setTimeout(() => email.focus(), 50);
      }
      box.append(msg);
      // copie de secours dans un fichier
      const h = document.createElement('h3');
      h.textContent = 'Fichier de sauvegarde';
      const row2 = document.createElement('div');
      row2.className = 'row';
      row2.append(
        btn('Exporter', () => {
          game.save();
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([JSON.stringify(game.s)], { type: 'application/json' }));
          a.download = `monde-de-prince-${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
        }),
        btn('Importer…', () => {
          const f = document.createElement('input');
          f.type = 'file';
          f.accept = '.json,application/json';
          f.onchange = async () => {
            try {
              const d = JSON.parse(await f.files![0].text());
              if (!isSave(d)) throw new Error();
              if (!confirm('Remplacer la partie actuelle par celle du fichier ?')) return;
              game.lock();
              localStorage.setItem(KEY, JSON.stringify(d));
              if (cloud.signedIn) await within(cloud.push(d, d.total, true).catch(() => false), 4000);
              location.reload();
            } catch {
              msg.className = 'msg';
              msg.textContent = 'Ce fichier n’est pas une sauvegarde de Monde de Prince.';
            }
          };
          f.click();
        }),
      );
      box.append(h, row2);
      body.append(box);
    }, false);
  }

  // ---------- ce que fait le héros ----------
  const SOFT: GroundId[] = ['lawn', 'sand', 'gravel', 'plowed', 'concrete'];
  function currentWork(now: number): { work: Work; tile?: [number, number] } | null {
    const t = game.task;
    if (!game.running || !t) return null;
    switch (t.type) {
      case 'terrain': {
        const j = game.queue[0];
        if (!j) return null;
        const x = j.i % N;
        const y = Math.floor(j.i / N);
        const f = j.sec / j.need;
        let anim: WorkAnim;
        if (f > 1 - BARROW_PART) anim = 'barrow';
        else if (j.action.kind === 'clear') anim = world.props[j.i]?.def.kind === 'tree' ? 'chop' : 'dig';
        else if (j.action.kind === 'soil') anim = SOFT.includes(j.action.ground) ? 'dig' : 'hammer';
        else anim = 'dig';
        return { work: { anim, spots: [tileSpot(x, y)] }, tile: [x, y] };
      }
      case 'build': {
        const p = game.placedById(t.id);
        if (!p || p.done) return null;
        const { f } = sliceState(p.item, game.buildProgress(p, now));
        if (f < CHOP_PART) return { work: { anim: 'chop', spots: [CHOP_SPOT] } };
        if (!spots.has(p.id)) spots.set(p.id, workSpots(rectOf(p), world, CHOP_SPOT));
        return { work: { anim: 'hammer', spots: spots.get(p.id)! } };
      }
      case 'learn':
        return { work: game.biz(t.biz).done === 0 ? { anim: 'read', spots: [READ_SPOT] } : { anim: 'laptop', spots: [DESK_SPOT] } };
      case 'produce':
        return { work: { anim: 'laptop', spots: [DESK_SPOT] } };
    }
  }

  // ---------- boucle d'affichage ----------
  let last = performance.now();
  const frame = (t: number) => {
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    const now = Date.now();
    handle(game.update(now));
    deliveries.update(dt).forEach((p) => {
      const top = itemTop(p.item, p.x, p.y);
      burst(top.ax, top.ay - top.h * 0.4, top.w, top.h * 0.5);
    });

    const cw = currentWork(now);
    const hit = hero.update(dt, t, cw?.work ?? null, game.currentSpeed);
    if (hit === 'chop' || hit === 'dig') {
      if (cw?.tile) {
        const [ax, ay] = isoToArt(cw.tile[0] + 0.5, cw.tile[1] + 0.5);
        chips(ax, ay - (hit === 'chop' ? 20 : 2));
      } else {
        const [ax, ay] = isoToArt(world.stump.x, world.stump.y);
        chips(ax, ay - 16);
      }
    } else if (hit === 'hammer') {
      const [ax, ay] = toolPoint(hero);
      sparks(ax, ay);
    }
    updateFx(dt);
    hud.update(now);

    // panneaux "vendu" temporaires
    for (let i = soldSigns.length - 1; i >= 0; i--) if (soldSigns[i].until < t) soldSigns.splice(i, 1);

    const placed: PlacedView[] = game.placed.map((p) => {
      if (p.done) return { item: p.item, x: p.x, y: p.y, view: deliveries.itemView(p.id) };
      if (!piles.has(p.id)) piles.set(p.id, pileSpot(rectOf(p), world));
      return { item: p.item, x: p.x, y: p.y, progress: game.buildProgress(p, now), pile: piles.get(p.id) };
    });
    const q = game.queue;
    const scene: Scene = {
      world,
      ground,
      decor: [...world.decor, ...officeDecor(), ...soldSigns.map((s) => s.decor)],
      placed,
      extras: deliveries.extras(),
      ghost: mode === 'place' ? ghost : null,
      selection:
        mode === 'terrain' && sel.size
          ? [...sel].map((i) => ({ x: i % N, y: Math.floor(i / N), ok: !!game.jobCost(i % N, Math.floor(i / N), ACTIONS[action].a) }))
          : null,
      queue: q.map((j) => ({ x: j.i % N, y: Math.floor(j.i / N), f: j.sec / j.need })),
      hero,
      parcelHover: mode === 'idle' && parcelHover >= 0 ? { x: PARCELS[parcelHover].bx * BLOCK, y: PARCELS[parcelHover].by * BLOCK, w: BLOCK, h: BLOCK } : null,
      greyAt: (x, y) => forSale(Math.floor(x / BLOCK), Math.floor(y / BLOCK)),
      night: !game.running,
    };
    drawWorld(ctx, view.cam, scene, t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

start();
