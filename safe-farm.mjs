import{restingFor,restLabel}from'./rest-state.mjs';
import{t as localize}from'./language/index.mjs';
import{strictPlayerMode}from'./player-auto.mjs';
import{MAPS}from'./world.mjs';
import{lateEvent,lateEventMap}from'./late-event-policy.mjs';
import{MOB_TYPES}from'./rules.mjs';
import{canRest,restBlockReason}from'./rest-policy.mjs';
import{safeRecoveryNeeded}from'./recovery-preferences.mjs';

export function eventBossOpponent(sim,a){
 if(a.isPlayer&&(strictPlayerMode(a)==='pvp'&&!a.manualTarget?.isMob||a.manualTarget&&!a.manualTarget.isMob))return null;
 const type=a.mapId==='spiders'&&sim.spiderEvent.phase==='boss'?'spiderKing':a.mapId==='crypt'&&sim.cryptEvent.phase==='boss'?'lichKing':a.mapId==='castle'&&sim.castleEvent.phase==='boss'?'darkQueen':null;
 const late=lateEvent(sim);
 if(!type&&(!late||lateEventMap(late)!==a.mapId))return null;
 const cached=sim.eventBosses?.get(a.mapId);
 return cached?.alive?cached:sim.allMobs.find(m=>m.mapId===a.mapId&&m.alive&&(type?m.type===type:MOB_TYPES[m.type].boss))||null;
}

export function safeFarmEnabled(sim,a){
 if(a.isPlayer)return !!a.safeFarm&&a.auto;
 return MAPS[a.mapId]?.mobTypes?.some(type=>(MOB_TYPES[type].hpFactor||1)>=2)||a.mapId==='crypt'&&['wave','boss'].includes(sim.cryptEvent.phase)||a.mapId==='spiders'&&sim.spiderEvent.phase==='boss';
}
export function noteCombat(sim,a){if(a&&!a.isMob&&safeFarmEnabled(sim,a))a.needsRecovery=true;}
export function safeFarmTurn(sim,a,{opponent=null,at=sim.time,hidden=false}={}){
 if(!safeFarmEnabled(sim,a)){a.needsRecovery=false;return false;}
 // A live event boss is one continuous encounter, even before target acquisition.
 // Recovery must not deadlock its participants between PvP flag and low health.
 if(eventBossOpponent(sim,a)?.alive){a.resting=false;a.restReason='';return false;}
 if(!a.needsRecovery||!a.alive||MAPS[a.mapId]?.city||a.journey||a.returnCast)return false;
 const fighting=opponent?.alive||a.target?.alive&&sim.canAttack(a,a.target)||a.clash?.enemies.some(id=>sim.allActors.some(b=>b.id===id&&sim.canAttack(a,b)))||!hidden&&(sim.allMobs.some(m=>m.alive&&m.target===a)||sim.allActors.some(b=>b!==a&&b.alive&&b.target===a&&sim.canAttack(b,a)));
 if(fighting){if(restingFor(a,'safeFarm')){a.resting=false;a.restReason='';}return false;}
 if(!safeRecoveryNeeded(sim,a,restingFor(a,'safeFarm'))){a.needsRecovery=false;if(restingFor(a,'safeFarm')){a.resting=false;a.restReason='';}return false;}
 a.target=null;a.path=[];a.queuedSkill=null;a.moving=false;
 a.resting=canRest(a,at);a.restReason='safeFarm';a.mode=a.resting?restLabel(a.restReason):(localize("safe-farm.safe-farming") + " ")+restBlockReason(a,at);return true;
}
