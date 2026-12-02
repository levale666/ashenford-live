import { t } from './language/index.mjs';
import { ITEMS, SHOPS, SKILLS, skillPrice } from './rules.mjs';
import { MAPS, routeMaps } from './world.mjs';
import { tutorialNeedsNext, tutorialPowerSkill, tutorialTraining, tutorialWeapon } from './tutorial.mjs';

const frontier = () => ({ action: 'frontier', label: MAPS.starter.name });
const getTown = () => ({ action: 'returnTown', label: t('app.return-to-town-2') });
const shop = kind => ({ action: kind, label: SHOPS[kind] });
const skillButton = id => '#actionbar [data-action="' + id + '"]';

export function tutorialGuide(sim) {
 const a = sim.player, state = sim.tutorial;
 const guide = { step: state.step, title: '', body: '', detail: '', actions: [], highlights: [], waypoint: null };
 const inTown = MAPS[a.mapId]?.city, inFrontier = a.mapId === 'starter';
 const route = (id, button) => { guide.actions.push(button); guide.waypoint = { mapId: id }; };
 const visit = kind => {
  guide.actions.push(shop(kind));
  if (inTown) guide.waypoint = { shop: kind };
 };
 if (state.recovering) {
  guide.step = 'recovery';
  guide.title = t('tutorial.recovery.title');
  guide.body = t('tutorial.recovery.body');
  if (inTown) guide.actions.push({ action: 'rest', label: t('app.sit') });
  route('starter', frontier());
  return guide;
 }
 const weapon = tutorialWeapon(a), power = tutorialPowerSkill(a);
 const values = {
  frontier: MAPS.starter.name, pvp: MAPS.pvp.name,
  weapon: ITEMS[weapon].name, price: ITEMS[weapon].price, power: SKILLS[power].name,
 };
 guide.title = t('tutorial.' + guide.step + '.title');
 guide.body = t('tutorial.' + guide.step + '.body', values);

 switch (guide.step) {
 case 'leaveTown': route('starter', frontier()); break;
 case 'firstKill':
  if (!inFrontier) route('starter', frontier());
  break;
 case 'autoKill':
  if (inTown) route('starter', frontier());
  else guide.highlights.push(skillButton('auto'));
  break;
 case 'rest': guide.highlights.push(skillButton('rest')); break;
 case 'safeFarm':
  guide.highlights.push('#heroAutoSettings .auto-safe');
  guide.actions.push({ action: 'safeFarm', label: t('engine.safe-farming') });
  break;
 case 'xp': guide.highlights.push('.bottom-center .xp', '#bottomXp', '#heroPanel .hero-xp'); break;
 case 'population':
  guide.highlights.push('#population');
  guide.actions.push({ action: 'map', label: t('tutorial.open-map') });
  break;
 case 'savings':
  guide.highlights.push('#coins', '#levelBadge', '#compactHeroLevel');
  guide.detail = t('tutorial.savings.progress', { level: Math.min(3, a.level), coins: Math.min(100, a.coins) });
  if (!inFrontier) route('starter', frontier());
  break;
 case 'returnTown': case 'returnTraining':
  guide.highlights.push(skillButton('returnTown'));
  guide.actions.push(getTown());
  break;
 case 'weapon':
  visit('weapons');
  guide.highlights.push('#panelBody [data-do="buy"][data-value="' + weapon + '"]');
  if (a.coins < values.price) {
   guide.detail = t('tutorial.farm-more', { frontier: values.frontier, short: values.price - a.coins });
   guide.actions.push(frontier());
  }
  break;
 case 'mentor': case 'powerAttack': {
  visit('skills');
  guide.highlights.push('#panelBody [data-do="learn"][data-value="' + power + '"]');
  const price = skillPrice(power, 1);
  if (a.coins < price) {
   guide.detail = t('tutorial.farm-more', { frontier: values.frontier, short: price - a.coins });
   guide.actions.push(frontier());
  }
  break;
 }
 case 'atlas':
  guide.highlights.push('#atlasButton', '#panelBody [data-do="atlasTravel"][data-value="starter"]');
  guide.actions.push({ action: 'atlas', label: t('app.world-atlas') });
  break;
 case 'skills': case 'slotThree':
  guide.highlights.push(skillButton('skills'));
  if (guide.step === 'slotThree') {
   guide.highlights.push('#actionbar [data-index="2"]', '#skillSlotPicker [data-do="assignToSlot"][data-value="2"]');
   guide.actions.push({ action: 'skills', label: t('app.skills') });
  }
  break;
 case 'levelFive':
  guide.highlights.push('#levelBadge', '#compactHeroLevel', '#bottomXp');
  if (!inFrontier) route('starter', frontier());
  break;
 case 'trainFive': {
  const { missing, cost } = tutorialTraining(a);
  visit('skills');
  guide.highlights.push(...missing.map(({ id }) => '#panelBody [data-do="learn"][data-value="' + id + '"]'));
  if (a.coins < cost) {
   guide.detail = t('tutorial.farm-more', { frontier: values.frontier, short: cost - a.coins });
   guide.actions.push(frontier());
  }
  break;
 }
 case 'pvp': route('pvp', { action: 'pvp', label: values.pvp }); break;
 }
 if(guide.step==='finish'){guide.body=t('mastery.tutorial-finish');guide.actions.push({action:'mastery',label:t('mastery.title')});}
 if (tutorialNeedsNext(guide.step)) guide.actions.push({
  action: 'next', label: t(guide.step === 'finish' ? 'tutorial.continue' : 'app.next'),
 });
 return guide;
}

export function tutorialGuidePoint(sim, waypoint) {
 if (!waypoint) return null;
 const map = sim.player.mapId, terrain = sim.terrains[map];
 if (waypoint.shop) return terrain.npcs.find(npc => npc.shop === waypoint.shop);
 const next = routeMaps(MAPS, map, waypoint.mapId)[1];
 return terrain.portals.find(gate => gate.to === next);
}
