import { compactInventory } from './inventory-counts.mjs';
import { restoreFieldClashes } from './clan-combat.mjs';
import { tournamentLocked } from './tournament-rules.mjs';
import { MAPS } from './world.mjs';
import { compactLastHelp } from './support.mjs';

export function snapshotWorldRuntime(sim) {
 const groups = new Map();
 const packEntity = entity => {
  const { navigation, unreachableTargets, farmProfile, contributors, target, targetId, clash, clashIndex, hiddenFarm, ...state } = entity;
  state.contributors = [...(contributors ?? [])];
  if (entity.isMob) state.taunt = entity.taunt ?? null;
  if (target) state.targetId = target.id;
  if (clash) {
   if (!groups.has(clash)) groups.set(clash, groups.size);
   state.clashIndex = groups.get(clash);
  }
  if (hiddenFarm !== undefined) state.hiddenFarm = hiddenFarm && {
   ...hiddenFarm, mob: hiddenFarm.mob ? packEntity(hiddenFarm.mob) : null,
  };
  return state;
 };
 const actors = sim.allActors.map(actor => { compactLastHelp(actor, sim.time); return { ...packEntity(actor), ...compactInventory(actor) }; });
 const mobs = sim.allMobs.map(packEntity);
 const order = sim.leaderOrder;
 return {
  actors, mobs,
  runtime: {
   background: sim.background,
   journeys: sim.journeys,
   observedId: sim.observedId,
   detailMaps: [...sim.detailMaps],
   sharedClock: sim.sharedClock,
   nextShot: sim.nextShot,
   nextClash: sim.nextClash,
   enchantCursor: sim.enchantCursor ?? 0,
   transferCheckAt: sim.transferCheckAt ?? 0,
   vaultCheckAt: sim.vaultCheckAt ?? 0,
   townCrowdsAt: sim.townCrowdsAt ?? 0,
   townCrowds: [...(sim.townCrowds ?? [])],
   leaderOrder: order && {
    x: order.x, y: order.y, mapId: order.mapId, force: order.force,
    reached: sim.allActors.filter(actor => order.reached.has(actor)).map(actor => actor.id),
   },
   clashes: [...groups.keys()].map(group => group.field ? {
    ...group, threats: [...group.threats], duels: [...group.duels],
   } : { ...group }),
   projectiles: sim.projectiles.map(({ source, target, ...projectile }) => ({
    ...projectile, sourceId: source.id, targetId: target.id,
   })),
  },
 };
}

export function restoreWorldRuntime(sim, saved) {
 const runtime = saved.runtime;
 sim.events = [];
 if (!tournamentLocked(sim)) sim.observedId = null;
 sim.detailMaps = new Set([sim.player.mapId]);
 sim.projectiles = [];
 sim.nextShot = sim.nextClash = 0;
 if (runtime) {
  const actors = new Map(sim.allActors.map(actor => [actor.id, actor]));
  const entities = new Map([...actors, ...sim.allMobs.map(mob => [mob.id, mob])]);
  const groups = runtime.clashes.map(group => group.field ? {
   ...group, threats: new Map(group.threats), duels: new Map(group.duels),
  } : group);
  const restoreEntity = (entity, state) => {
   entity.target = entities.get(state.targetId) ?? null;
   entity.path = state.path ?? [];
   if (entity.isMob) entity.taunt = state.taunt ?? null;
  };
  for (const state of saved.actors) {
   const actor = actors.get(state.id);
   if (!actor || actor.mapId !== state.mapId || actor.generation !== state.generation) continue;
   restoreEntity(actor, state);
   actor.manualTarget = state.manualTarget ?? null;
   actor.selfDefense = state.selfDefense ?? null;
   actor.queuedSkill = state.queuedSkill ?? null;
   actor.returnCast = state.returnCast ?? null;
   actor.clash = groups[state.clashIndex] ?? null;
   const mob = actor.hiddenFarm?.mob, mobState = state.hiddenFarm?.mob;
   if (mob && mobState && !entities.has(mob.id)) {
    mob.contributors = new Map(mobState.contributors ?? []);
    restoreEntity(mob, mobState);
   }
  }
  for (const state of saved.mobs) {
   const mob = entities.get(state.id);
   if (mob?.isMob) restoreEntity(mob, state);
  }
  sim.projectiles = runtime.projectiles.map(({ sourceId, targetId, ...projectile }) => ({
   ...projectile, source: entities.get(sourceId), target: entities.get(targetId),
  })).filter(projectile => projectile.source && projectile.target);
  sim.nextShot = runtime.nextShot;
  sim.nextClash = runtime.nextClash;
  sim.enchantCursor = runtime.enchantCursor ?? 0;
  sim.transferCheckAt = runtime.transferCheckAt ?? 0;
  sim.vaultCheckAt = runtime.vaultCheckAt ?? 0;
  sim.townCrowdsAt = runtime.townCrowdsAt ?? 0;
  sim.townCrowds = new Set(runtime.townCrowds);
  sim.sharedClock = runtime.sharedClock;
  sim.background = runtime.background;
  sim.journeys = runtime.journeys;
  sim.detailMaps = new Set(runtime.detailMaps.filter(id => Object.hasOwn(MAPS, id)));
  if (!tournamentLocked(sim) && actors.has(runtime.observedId)) sim.observedId = runtime.observedId;
  const order = runtime.leaderOrder;
  if (order?.mapId === sim.player.mapId && sim.player.leaderMode) {
   sim.leaderOrder = { ...order, reached: new WeakSet(order.reached.map(id => actors.get(id)).filter(Boolean)) };
  }
 }
 restoreFieldClashes(sim);
}
