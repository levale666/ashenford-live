import{masteryClan,masteryLevelRank}from'./mastery.mjs';
import{t as localize}from'./language/index.mjs';
import{claimPvpEpics}from'./epic-loot.mjs';
import{markEpicDepartures}from'./epic-history.mjs';
import{actorNameKey}from'./names.mjs';
import{compareLevelRank}from'./progression-limits.mjs';
import{setClanMembership}from'./clan-finance.mjs';

export const rebirthWorld=sim=>sim.worldSettings?.mode==='rebirth';
export const throneWorld=sim=>sim.worldSettings?.mode==='throne';
export const deathWorld=sim=>rebirthWorld(sim)||throneWorld(sim);
export const heroOutOfPlay=sim=>!!(sim.player.awaitingClass||sim.player.eliminated);
export const activeBotCount=sim=>sim.allActors.length-1;
export const populationUsed=sim=>activeBotCount(sim)+(throneWorld(sim)?sim.botDeaths:0);

export function reservedBotNames(sim){
 const names=new Set(sim.issuedBotNames);
 for(const actor of sim.allActors)names.add(actorNameKey(actor.name));
 for(const entry of sim.pendingRebirths)if(entry.identity)names.add(actorNameKey(entry.identity.name));
 return names;
}

function rebirthRecord(sim,actor){
 if(sim.worldSettings.rebirthIdentity==='new')return {formerName:actor.name};
 const {id,name,type,gender,traits,enchantAI,economyModel,generation,clanHistory,retireAt}=actor;
 return {identity:{id,name,type,gender,traits:{...traits},enchantAI,economyModel,generation,clanHistory,retireAt}};
}

function spawnRebirth(sim,record){
 const names=reservedBotNames(sim);
 if(record.formerName)names.add(actorNameKey(record.formerName));
 return sim.addBot(names,{identity:record.identity,randomClass:!record.identity});
}

export function spawnWorldBot(sim){
 if(populationUsed(sim)>=sim.worldSettings.maxPopulation)return false;
 const record=sim.pendingRebirths.shift();
 if(record)return spawnRebirth(sim,record);
 return sim.addBot(undefined,{randomClass:rebirthWorld(sim)&&sim.worldSettings.rebirthIdentity==='new'});
}

function removeClanMember(sim,actor){
 const clan=sim.clans.find(c=>c.id===actor.clanId);
 setClanMembership(actor,null,sim,'death');
 if(clan?.leader!==actor.id)return;
 const successor=sim.members(clan).sort(compareLevelRank)[0];
 if(successor){clan.leader=successor.id;masteryClan(sim);}
 else sim.clans=sim.clans.filter(c=>c!==clan);
}

export function removeLifeReferences(sim,actors){
 const departed=new Set(actors),ids=new Set(actors.map(actor=>actor.id));
 sim.market=sim.market.filter(lot=>!ids.has(lot.seller));
 sim.projectiles=sim.projectiles.filter(shot=>!departed.has(shot.source)&&!departed.has(shot.target));
 const clear=contributors=>{
  if(!(contributors instanceof Map))return;
  if(ids.size===1)contributors.delete(actors[0].id);
  else for(const id of contributors.keys())if(ids.has(id))contributors.delete(id);
 };
 for(const mob of sim.allMobs)clear(mob.contributors);
 for(const other of sim.allActors){
  clear(other.contributors);
  clear(other.hiddenFarm?.mob?.contributors);
 }
}

export function switchThroneSpectator(sim){
 if(!sim.player.eliminated||sim.isTournamentArena)return false;
 const candidates=sim.allActors.filter(a=>!a.isPlayer&&a.alive&&!a.journey);
 const alternatives=candidates.filter(a=>a.id!==sim.observedId);
 const pool=alternatives.length?alternatives:candidates;
 sim.observedId=pool.length?pool[Math.floor(Math.random()*pool.length)].id:null;
 return !!sim.observedId;
}

export function finishWorldDeath(sim,actor,killer){
 const rebirth=rebirthWorld(sim);
 if(!killer||killer.isMob||killer===actor||!rebirth&&!throneWorld(sim))return;
 actor.retiredLife=true;
 markEpicDepartures(sim,[actor],'pvp');
 if(killer.inventory)claimPvpEpics(sim,killer,actor);
 removeLifeReferences(sim,[actor]);
 removeClanMember(sim,actor);
 const record=rebirth&&!actor.isPlayer?rebirthRecord(sim,actor):null;
 if(rebirth){
  Object.assign(actor,{inventory:{},equipment:{},gearInstances:{},pendingListings:[],coins:0,auctionBank:0,appearanceTier:0});
 }
 if(actor.isPlayer){
  actor.autonomous=false;actor.autonomyReviveAt=null;actor.dead=0;
  if(rebirth){sim.queueHeroClass();sim.emit('heroRebirth');}
  else{actor.eliminated=true;actor.mode=localize("world-survival.eliminated-from-throne-battle");switchThroneSpectator(sim);sim.emit('heroEliminated');}
  return;
 }
 sim.botDeaths++;
 // Keep the old object dead for the rest of any fight or projectile batch.
 sim.allActors=sim.allActors.filter(a=>a!==actor);masteryLevelRank(sim);
 if(record){
  if(sim.worldSettings.rebirthTiming==='instant')spawnRebirth(sim,record);
  else sim.pendingRebirths.push(record);
 }
 if(sim.observedId===actor.id){
  if(sim.player.eliminated)switchThroneSpectator(sim);
  else sim.observedId=null;
 }
}
