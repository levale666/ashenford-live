import{restingForMana,restLabel}from'./rest-state.mjs';
import{canRest}from'./rest-policy.mjs';
import{skillMana}from'./rules.mjs';
import{eventBossOpponent}from'./safe-farm.mjs';
function stop(a){a.manaRestGoal=null;if(restingForMana(a)){a.resting=false;a.restReason='';a.think=0;}}
function sit(a,goal){a.manaRestGoal=goal;a.target=null;a.path=[];a.queuedSkill=null;a.moving=false;a.resting=true;a.restReason=goal===.3?'bossMana':'mana';a.mode=restLabel(a.restReason);return true;}
const incoming=(sim,a)=>sim.allMobs.some(b=>b.alive&&b.mapId===a.mapId&&b.target===a)||sim.allActors.some(b=>b!==a&&b.alive&&b.target===a&&sim.canAttack(b,a));
export function manaRestTurn(sim,a){
 if(!a.alive||a.journey||a.returnCast||sim.terrains[a.mapId]?.city||!canRest(a,sim.time)){stop(a);return false;}
 const boss=eventBossOpponent(sim,a),bossGoal=a.manaRestGoal===.3;
 if(boss?.alive&&a.type==='priestess'&&(!a.isPlayer||a.auto)&&a.clanId&&(!a.target||a.target.isMob)&&(!a.manualTarget||a.manualTarget.isMob)){
  const depleted=a.mp<skillMana('heal',a.skills.heal||1,a),ready=a.mp>=a.maxMp*.3;
  if((depleted||bossGoal)&&!ready&&boss.target!==a&&!incoming(sim,a)&&sim.allActors.some(b=>b!==a&&b.alive&&!b.journey&&b.mapId===a.mapId&&b.clanId===a.clanId&&b.target===boss&&Math.hypot(b.x-a.x,b.y-a.y)<=380))return sit(a,.3);
 }
 if(boss?.alive||bossGoal){stop(a);return false;}
 if(!a.isPlayer||!a.auto||!a.restoreMana){stop(a);return false;}
 if(a.mp>=a.maxMp*.8){stop(a);return false;}
 if(a.target?.alive&&sim.canAttack(a,a.target)||a.clash||incoming(sim,a)){stop(a);return false;}
 if(a.mp<a.maxMp*.25||a.manaRestGoal===.8)return sit(a,.8);
 stop(a);return false;
}
