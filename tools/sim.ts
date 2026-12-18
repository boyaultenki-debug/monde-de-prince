// Simulation d'une partie "raisonnable", pour l'équilibrage.
// Lancer : node tools/sim.ts   (Node 22+ lit le TypeScript directement)
//
// Stratégie du joueur simulé :
//  - dans chaque palier il fait d'abord les slots en heures (terrain, construction, sport) :
//    le passif tombe pendant ce temps ;
//  - pour le slot Business, il fait l'étape qui l'enrichit le plus vite (voir `best`) ;
//  - il achète le Plaisir du palier dès qu'il a l'argent ; sinon il choisit entre
//    PRODUIRE (temps "bloqué par l'argent") et développer un business si ça va plus vite ;
//  - il achète les parcelles dès qu'il peut, une fois le Plaisir du palier payé.
import { BUSINESSES, BUSINESS_IDS, type BusinessId } from '../src/data/business.ts';
import { PARCELS } from '../src/data/parcels.ts';
import { TIERS } from '../src/data/tiers.ts';

const level: Record<BusinessId, number> = Object.fromEntries(BUSINESS_IDS.map((b) => [b, 0])) as Record<BusinessId, number>;
let money = 0;
let hours = 0;
let produced = 0; // heures passées à produire faute d'argent
let officeDev = 0; // heures passées à apprendre / développer
const parcelsBought = new Set<number>();
const log: string[] = [];

const rateOf = (b: BusinessId, lv = level[b]) => (lv ? BUSINESSES[b].milestones[lv - 1] : { active: 0, passive: 0 });
const active = () => Math.max(0, ...BUSINESS_IDS.map((b) => rateOf(b).active));
const passive = () => BUSINESS_IDS.reduce((a, b) => a + rateOf(b).passive, 0);

function work(h: number, producing = false) {
  money += h * (passive() + (producing ? active() : 0));
  hours += h;
}

/** Produire jusqu'à avoir `target` €. */
function produceTo(target: number) {
  if (money >= target) return;
  const r = active() + passive();
  if (r <= 0) throw new Error(`bloqué : pas de revenu et il faut ${target} €`);
  const h = (target - money) / r;
  work(h, true);
  produced += h;
}

/** Faire la prochaine étape d'un business (payer l'ouverture, faire les heures). */
function doMilestone(b: BusinessId) {
  const m = BUSINESSES[b].milestones[level[b]];
  produceTo(m.cost);
  money -= m.cost;
  work(m.hours);
  officeDev += m.hours;
  level[b]++;
}

/**
 * Temps estimé pour avoir `need` € si l'on fait d'abord `steps` étapes de `b` (0 = produire tout de suite).
 * Sert à choisir entre produire et développer.
 */
function timeTo(need: number, b: BusinessId | null, steps = 1): number {
  let m0 = money;
  let t = 0;
  let a = active();
  let p = passive();
  if (b) {
    for (let k = 0; k < steps; k++) {
      const lv = level[b] + k;
      const m = BUSINESSES[b].milestones[lv];
      if (!m) return Infinity;
      if (m0 < m.cost) {
        if (a + p <= 0) return Infinity;
        t += (m.cost - m0) / (a + p);
        m0 = m.cost;
      }
      m0 -= m.cost;
      m0 += m.hours * p;
      t += m.hours;
      const r = rateOf(b, lv + 1);
      a = Math.max(a, r.active);
      p += r.passive - rateOf(b, lv).passive;
    }
  }
  if (m0 >= need) return t;
  return a + p > 0 ? t + (need - m0) / (a + p) : Infinity;
}

const candidates = () => BUSINESS_IDS.filter((b) => level[b] < BUSINESSES[b].milestones.length);

/** Meilleure étape pour avoir `need` € au plus vite (en regardant 1 ou 2 étapes du même business). */
function best(need: number): { b: BusinessId; t: number } | null {
  let pick: { b: BusinessId; t: number } | null = null;
  for (const b of candidates())
    for (const steps of [1, 2]) {
      const t = timeTo(need, b, steps);
      if (!pick || t < pick.t) pick = { b, t };
    }
  return pick;
}

TIERS.forEach((tier, t) => {
  const h0 = hours;
  const p0 = produced;
  // 1) les heures fixes du palier
  work(tier.terrainHours + tier.construction.hours + tier.sport.hours);
  // horizon pour juger d'un investissement : ce palier + le suivant
  const horizon = tier.plaisirs.price + (TIERS[t + 1]?.plaisirs.price ?? 0);
  // 2) le slot business : au moins une étape finie pendant le palier
  const b = best(horizon)?.b;
  const did: string[] = [];
  if (b) {
    did.push(`${b} → ${BUSINESSES[b].milestones[level[b]].name}`);
    doMilestone(b);
  }
  // 3) le plaisir : développer tant que ça va plus vite que produire, sinon produire
  for (;;) {
    if (money >= tier.plaisirs.price) break;
    const c = best(horizon)?.b;
    if (c && best(horizon)!.t < timeTo(horizon, null)) {
      did.push(`${c} → ${BUSINESSES[c].milestones[level[c]].name}`);
      doMilestone(c);
    } else {
      produceTo(tier.plaisirs.price);
    }
  }
  money -= tier.plaisirs.price;
  // 4) parcelles dès que possible
  PARCELS.forEach((q, i) => {
    if (!parcelsBought.has(i) && t + 1 >= q.fromTier && money >= q.price) {
      parcelsBought.add(i);
      money -= q.price;
      did.push(`parcelle ${q.biome}`);
    }
  });
  log.push(
    `T${t + 1} ${tier.name.padEnd(22)} ${(hours - h0).toFixed(0).padStart(4)} h (dont ${(produced - p0).toFixed(0).padStart(3)} h à produire) · total ${hours.toFixed(0).padStart(4)} h · reste ${Math.round(money).toLocaleString('fr-FR').padStart(9)} € · actif ${active()} €/h, passif ${passive()} €/h · ${did.join(', ')}`,
  );
});

console.log(log.join('\n'));
console.log('');
console.log(`TOTAL : ${hours.toFixed(0)} h de minuteur (objectif 700 à 900 h)`);
console.log(`  dont ${produced.toFixed(0)} h à produire faute d'argent = ${((produced / hours) * 100).toFixed(1)} % (objectif ≤ 15 %)`);
console.log(`  dont ${officeDev.toFixed(0)} h d'apprentissage / développement`);
console.log(`  parcelles achetées : ${[...parcelsBought].map((i) => PARCELS[i].biome).join(', ') || 'aucune'}`);
console.log(`  niveaux : ${BUSINESS_IDS.map((b) => `${b} ${level[b]}`).join(', ')}`);
