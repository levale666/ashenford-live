import{restingForMana,restLabel}from'./rest-state.mjs';
import{canRest}from'./rest-policy.mjs';
import{skillMana}from'./rules.mjs';
import{eventBossOpponent}from'./safe-farm.mjs';
import{manaRestStart,manaRestGoal}from'./recovery-preferences.mjs';
function stop(a){a.manaRestGoal=null;if(restingForMana(a)){a.resting=false;a.restReason='';a.think=0;}}
function sit(a,goal,boss=false){a.manaRestGoal=goal;a.target=null;a.path=[];a.queuedSkill=null;a.moving=false;a.resting=true;a.restReason=boss?'bossMana':'mana';a.mode=restLabel(a.restReason);return true;}
const incoming=(sim,a)=>sim.allMobs.some(b=>b.alive&&b.mapId===a.mapId&&b.target===a)||sim.allActors.some(b=>b!==a&&b.alive&&b.target===a&&sim.canAttack(b,a));
export function manaRestTurn(sim,a){
 if(!a.alive||a.journey||a.returnCast||sim.terrains[a.mapId]?.city||!canRest(a,sim.time)){stop(a);return false;}
 const boss=eventBossOpponent(sim,a),bossGoal=a.restReason==='bossMana';
 if(boss?.alive&&a.type==='priestess'&&(!a.isPlayer||a.auto)&&a.clanId&&(!a.target||a.target.isMob)&&(!a.manualTarget||a.manualTarget.isMob)){
  const depleted=a.mp<skillMana('heal',a.skills.heal||1,a),ready=a.mp>=a.maxMp*.3;
  if((depleted||bossGoal)&&!ready&&boss.target!==a&&!incoming(sim,a)&&sim.allActors.some(b=>b!==a&&b.alive&&!b.journey&&b.mapId===a.mapId&&b.clanId===a.clanId&&b.target===boss&&Math.hypot(b.x-a.x,b.y-a.y)<=380))return sit(a,.3,true);
 }
 if(boss?.alive||bossGoal){stop(a);return false;}
 if(!a.isPlayer||!a.auto||!a.restoreMana||manaRestStart(sim,a)===0){stop(a);return false;}
 const goal=manaRestGoal(sim,a);
 if(a.mp>=a.maxMp*goal){stop(a);return false;}
 if(a.target?.alive&&sim.canAttack(a,a.target)||a.clash||incoming(sim,a)){stop(a);return false;}
 if(a.mp<a.maxMp*manaRestStart(sim,a)||restingForMana(a))return sit(a,goal);
 stop(a);return false;
}
