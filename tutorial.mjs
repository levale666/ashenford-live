import { CLASSES, SKILLS, itemFor, skillLevel, skillMatches, skillPrice } from './rules.mjs';
import { canAssignSkill } from './ui-policy.mjs';
import { MAPS } from './world.mjs';

export const TUTORIAL_STEPS = Object.freeze([
 'welcome', 'leaveTown', 'frontier', 'firstKill', 'autoKill', 'rest', 'safeFarm', 'xp', 'population',
 'savings', 'returnTown', 'weapon', 'grades', 'mentor', 'powerAttack', 'atlas', 'skills', 'slotThree',
 'levelFive', 'returnTraining', 'trainFive', 'pvp', 'finish',
]);
const readingSteps = new Set(['welcome', 'frontier', 'xp', 'population', 'grades', 'skills', 'finish']);
const goalSteps = new Set(TUTORIAL_STEPS.filter(step => !readingSteps.has(step)));
export const tutorialNeedsNext = step => readingSteps.has(step);

export function validTutorial(state) {
 return !!state && typeof state.enabled === 'boolean' && typeof state.recovering === 'boolean' &&
  (state.step === 'done' || TUTORIAL_STEPS.includes(state.step)) &&
  !!state.marks && typeof state.marks === 'object' && !Array.isArray(state.marks) &&
  Object.entries(state.marks).every(([key, value]) => goalSteps.has(key) && value === true);
}

export function restoreTutorial(saved) {
 return validTutorial(saved) ? { ...saved, marks: { ...saved.marks } } :
  { enabled: true, step: 'welcome', marks: {}, recovering: false };
}

const unfinished = sim => sim.tutorial && sim.tutorial.step !== 'done';
export const tutorialPowerSkill = a => 'power_' + CLASSES[a.type].family;
export const tutorialWeapon = a => 'w_' + a.type + '_0_2';

export function tutorialTraining(a) {
 const missing = [];
 let cost = 0;
 for (const [id, skill] of Object.entries(SKILLS)) {
  if (skill.universal || skill.disabled || !skillMatches(a, skill)) continue;
  const current = a.skills[id] || 0;
  let needed = current;
  while (needed < (skill.maxRank || 30) && skillLevel(id, needed + 1) <= 5) {
   needed++;
   cost += skillPrice(id, needed);
  }
  if (needed > current) missing.push({ id, needed });
 }
 return { missing, cost };
}

export function markTutorial(sim, step) {
 if (!unfinished(sim) || !goalSteps.has(step) || sim.tutorial.marks[step]) return false;
 sim.tutorial.marks[step] = true;
 return true;
}

export function tutorialMobKilled(sim, killer) {
 if (killer !== sim.player || !unfinished(sim)) return;
 if (killer.auto && (sim.tutorial.marks.firstKill || killer.mobKills > 0)) markTutorial(sim, 'autoKill');
 markTutorial(sim, 'firstKill');
}

export function tutorialTravel(sim, actor, from, to, eventTransfer) {
 if (actor !== sim.player || !actor.alive || !unfinished(sim)) return;
 if (to === 'starter') {
  markTutorial(sim, 'leaveTown');
  if (from !== to && MAPS[from]?.city && actor.skills[tutorialPowerSkill(actor)]) markTutorial(sim, 'atlas');
  sim.tutorial.recovering = false;
 }
 if (!eventTransfer && MAPS[to]?.pvp) markTutorial(sim, 'pvp');
}

export function tutorialDeath(sim, actor, map) {
 if (actor === sim.player && map === 'starter' && unfinished(sim)) sim.tutorial.recovering = true;
}

export function tutorialWeaponAcquired(sim, actor, id) {
 if (actor !== sim.player || !unfinished(sim)) return;
 const item = itemFor(actor, id);
 if (item?.slot === 'weapon' && (item.grade > 0 || item.tier >= 2)) markTutorial(sim, 'weapon');
}

export function updateTutorial(sim) {
 if (!unfinished(sim)) return false;
 const a = sim.player, state = sim.tutorial, marks = state.marks;
 if (a.awaitingClass || a.eliminated) return false;
 let changed = false;
 const reach = (step, condition) => {
  if (condition && markTutorial(sim, step)) changed = true;
 };
 const city = !!MAPS[a.mapId]?.city, frontier = a.mapId === 'starter';
 reach('leaveTown', frontier || a.lastFarmMap === 'starter' || a.mobKills > 0);
 reach('firstKill', a.mobKills > 0);
 reach('rest', a.resting);
 reach('safeFarm', a.safeFarm);
 reach('savings', a.level >= 3 && a.coins >= 100);
 reach('returnTown', city && marks.savings);
 if (!marks.weapon) {
  reach('weapon', Object.keys(a.inventory).some(id => {
   const item = itemFor(a, id);
   return a.inventory[id] > 0 && item?.slot === 'weapon' && (item.grade > 0 || item.tier >= 2);
  }));
 }
 reach('powerAttack', a.skills[tutorialPowerSkill(a)] > 0);
 reach('mentor', marks.powerAttack);
 reach('atlas', frontier && marks.powerAttack && marks.returnTown);
 reach('slotThree', canAssignSkill(a, a.hotbar[2]));
 reach('levelFive', a.level >= 5);
 reach('returnTraining', city && marks.levelFive);
 if (!marks.trainFive && a.level >= 5) reach('trainFive', !tutorialTraining(a).missing.length);
 reach('pvp', a.alive && (!!MAPS[a.mapId]?.pvp || a.pvpKills > 0));
 const recovering = !a.alive;
 if (frontier && state.recovering !== recovering) {
  state.recovering = recovering;
  changed = true;
 }
 if (!state.enabled || !a.alive || state.recovering) return changed;
 while (marks[state.step]) {
  state.step = TUTORIAL_STEPS[TUTORIAL_STEPS.indexOf(state.step) + 1];
  changed = true;
 }
 return changed;
}

export function advanceTutorial(sim) {
 const state = sim.tutorial;
 if (!state?.enabled || state.recovering || !sim.player.alive || !tutorialNeedsNext(state.step)) return false;
 state.step = TUTORIAL_STEPS[TUTORIAL_STEPS.indexOf(state.step) + 1] ?? 'done';
 updateTutorial(sim);
 return true;
}
