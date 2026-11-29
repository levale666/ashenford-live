import{MOB_TYPES}from'./rules.mjs';
import{mobHealth}from'./mob-rules.mjs';
export function setMobLevel(m,level){m.level=level;const effective=Math.max(1,level-(m.weaken?.left>0?m.weaken.rank:0));m.hp=m.maxHp=mobHealth(MOB_TYPES[m.type],effective);return m;}
export function bindDoppelganger(m,source){if(MOB_TYPES[m.type]?.bindLevel&&!m.boundLevel&&!source.isMob){m.boundLevel=true;m.firstAttackerId=source.id;setMobLevel(m,source.level);}}
const anywhere=(sim,map)=>{const t=sim.terrains[map];return t.nearest(300+sim.rng()*(t.width-600),300+sim.rng()*(t.height-600));};
function replaceGrowingMob(sim,old,level,randomPlace){
 const p=randomPlace?anywhere(sim,old.mapId):{x:old.x,y:old.y},next=sim.createMapMob(old.id,old.type,old.mapId,p);
 setMobLevel(next,level);next.generation=old.generation+1;
 const index=sim.allMobs.indexOf(old);if(index>=0)sim.allMobs[index]=next;else sim.allMobs.push(next);
 return next;
}
export function onFinalMobDeath(sim,target,killer){
 const spec=MOB_TYPES[target.type];
 if(spec.successor){
  const m=sim.createMapMob('successor_'+target.id+'_'+target.generation,spec.successor,target.mapId,{x:target.x,y:target.y});
  if(spec.preserveSuccessorLevel)setMobLevel(m,target.level);
  const root=sim.allMobs.find(x=>x.id===(target.chainRootId||target.id));if(root){root.chainPending=true;m.chainRootId=root.id;}
  m.temporary=true;m.target=sim.canAttack(m,killer)?killer:null;sim.allMobs.push(m);target.successor=m.id;return;
 }
 if(spec.growingExile){replaceGrowingMob(sim,target,target.level+1,true);return;}
 if(spec.growingShadow&&sim.rng()<.5){const next=replaceGrowingMob(sim,target,target.level+5,false);target.successor=next.id;return;}
 if(target.chainRootId){const root=sim.allMobs.find(x=>x.id===target.chainRootId);if(root){root.chainPending=false;root.dead=45+sim.rng()*30;root.lastSimAt=sim.time;}}
}
export function resetExileLevels(sim){
 for(const m of [...sim.allMobs])if(m.mapId==='exiles'){m.alive=false;replaceGrowingMob(sim,m,110,true);}
 for(const a of sim.allActors)if(a.mapId==='exiles'){a.target=null;a.path=[];a.hiddenFarm=null;a.think=0;}
}
export function mobGoldReward(m,rng){const s=MOB_TYPES[m.type],factor=s.goldJackpot?(rng()<.1?20:1):s.goldFactor||1;return m.level*4*factor;}
