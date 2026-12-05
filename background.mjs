import{t as localize}from'./language/index.mjs';
import{lateDetailedMap}from'./late-event-policy.mjs';
import{preyBand}from'./prey-policy.mjs';
import{safeFarmTurn}from'./safe-farm.mjs';
import{castleActive}from'./castle-event.mjs';
import{cryptActive}from'./endgame-event.mjs';
import{mobCanRespawn}from'./spider-event.mjs';
import{useCombatUtility,numericalAttack,attackPeriod,tickMobEffects,effectiveMobLevel,clearMobAggro}from'./advanced-combat.mjs';
import{mobHealth,mobAttack}from'./mob-rules.mjs';
import{MAPS}from'./world.mjs';
import{DUNGEON_MAP}from'./dungeon-rules.mjs';
import{CLASSES,SKILLS,MOB_TYPES,stats,skillMana}from'./rules.mjs';
import{farmProfile,attackDamage,mobDamage,attackChoice,useSupport,tickCombatResources}from'./combat-math.mjs';
// Minute batches deliberately assume an available PvE target. Scarcity is a future switch.
import{canRest}from'./rest-policy.mjs';
import{autoFieldAbility}from'./class-abilities.mjs';
import{normalizeFarmDebt}from'./farm-debt.mjs';

export const BACKGROUND_PVE={period:60,step:.25,scarcity:false,maxBatchesPerFrame:2};
// Runtime combat always uses Maps; legacy save arrays are normalized on acquisition.
function prepareContributors(mob,actor){if(mob&&!(mob.contributors instanceof Map))mob.contributors=new Map(Array.isArray(mob.contributors)?mob.contributors:[[actor.id,Math.max(0,mob.maxHp-mob.hp)]]);return mob;}
export function newFarmMob(sim,a){if(a.mapId==='phantom'||MAPS[a.mapId]?.persistentPopulation){for(const m of sim.allMobs)if(m.mapId===a.mapId&&!m.alive){const gap=Math.max(0,sim.time-(m.lastSimAt??sim.time));m.dead-=gap;m.lastSimAt=sim.time;if(m.dead<=0&&mobCanRespawn(sim,m))sim.respawnMob(m);}const band=preyBand(a,sim.allMobs.filter(m=>m.mapId===a.mapId&&m.alive));a.preySearch={tolerance:band.tolerance,at:sim.time};const pool=band.candidates;return pool.length?pool[Math.floor(sim.rng()*pool.length)]:null;}const map=MAPS[a.mapId],choices=map.mobTypes.map((type,index)=>({type,min:map.mobLevels?.[type]?.[0]??(map.tier===2?map.minLevel+index:MOB_TYPES[type].min),max:map.mobLevels?.[type]?.[1]??(map.tier===2?map.minLevel+index+3:MOB_TYPES[type].max)}));const band=preyBand(a,choices,m=>m.min);a.preySearch={tolerance:band.tolerance,at:sim.time};if(!band.candidates.length)return null;const pick=band.candidates[Math.floor(sim.rng()*band.candidates.length)],{type,min}=pick,spec=MOB_TYPES[type],max=Math.min(pick.max,a.level+band.tolerance),level=min+Math.floor(sim.rng()*(max-min+1)),hp=mobHealth(spec,level),p=sim.terrains[a.mapId].nearest(a.x,a.y);return{id:'farm_'+a.id,type,name:spec.name,isMob:true,mapId:a.mapId,x:p.x,y:p.y,hp,maxHp:hp,level,alive:true,dead:0,generation:(a.farmSerial=(a.farmSerial||0)+1),stunned:0,rooted:0,contributors:new Map()};}
export function advanceHiddenPve(sim,a,seconds){
 normalizeFarmDebt(a,MAPS[a.mapId]?.city);
 if(a.mapId===DUNGEON_MAP||a.mapId===lateDetailedMap(sim)||MAPS[a.mapId]?.shared||a.mapId==='crypt'&&cryptActive(sim)||a.mapId==='castle'&&castleActive(sim)||seconds<=0||!a.alive||a.journey||MAPS[a.mapId].city)return;
 const debt=Math.min(seconds,a.farmDebt||0);a.farmDebt=Math.max(0,(a.farmDebt||0)-debt);seconds-=debt;
 const farmMap=a.mapId,applied=seconds;let state=a.hiddenFarm||{moveLeft:0,attackLeft:0,mobAttackLeft:1.6,mob:null};
 prepareContributors(state.mob,a);
 while(seconds>1e-7&&a.alive&&a.mapId===farmMap){const dt=Math.min(BACKGROUND_PVE.step,seconds);seconds-=dt;const profile=farmProfile(a,MAPS[a.mapId],sim.time-seconds);if(state.mob&&!state.mob.alive)state.mob=null;
  if(!a.needsRecovery&&a.resting&&(!canRest(a,sim.time-seconds-dt)||a.hp/a.maxHp>=.9)){a.resting=false;a.restReason='';}
  if(!state.mob&&a.hp<a.maxHp*.25&&canRest(a,sim.time-seconds-dt)){a.resting=true;a.restReason='health';}
  tickCombatResources(a,dt,{combat:!!state.mob,resting:a.resting,at:sim.time-seconds});
  let allies;
  // Healing and buffs can share the current candidates within this substep.
  const getAllies=()=>allies??=[a,...sim.allActors.filter(b=>b!==a&&!b.journey&&sim.canSupport(a,b))];
  const heal=useSupport(a,getAllies,sim,sim.time-seconds,{healOnly:true});
  if(safeFarmTurn(sim,a,{opponent:state.mob,at:sim.time-seconds,hidden:true}))continue;
  if(a.resting){a.mode=localize("background.off-screen-area-resting");continue;}
  const fieldSupport=autoFieldAbility(sim,a,sim.time-seconds);
  if(state.moveLeft>0){state.moveLeft=Math.max(0,state.moveLeft-dt);a.mode=localize("background.off-screen-area-hunting");continue;}
  if(!state.mob){state.mob=prepareContributors(newFarmMob(sim,a),a);if(!state.mob){a.mode=(localize("background.no-monsters-in-the-level-range") + " ")+a.level;if(a.mapId==='phantom'||MAPS[a.mapId].persistentPopulation){a.mode=localize("background.no-monsters-left-alive-in-this");tickCombatResources(a,seconds,{combat:false,resting:false,at:sim.time});seconds=0;break;}continue;}state.attackLeft=0;state.mobInRange=false;state.mobAttackLeft=CLASSES[a.type].range>150&&(MOB_TYPES[state.mob.type].range||52)<CLASSES[a.type].range?3:1.6;}
  const mob=state.mob;tickMobEffects(mob,dt);const at=sim.time-seconds;a.mode=localize("background.off-screen-area-pve");const support=fieldSupport||heal||(a.stunned>0?null:useSupport(a,getAllies,sim,at));
  state.attackLeft-=dt;state.mobAttackLeft-=dt;
  if(a.stunned<=0&&!support&&state.attackLeft<=0){if(useCombatUtility(sim,a,mob,at))state.attackLeft=dt;else{numericalAttack(sim,a,mob,attackChoice(a,mob),at);state.attackLeft+=attackPeriod(a);}}
  if(a.mapId!==farmMap)break;
  if(!mob.alive){a.target=null;state.mob=mob.successor?sim.allMobs.find(m=>m.id===mob.successor&&m.alive)||null:null;state.moveLeft=state.mob?0:profile.moveSeconds;continue;}
  const held=mob.stunned>0||mob.rooted>0&&!state.mobInRange&&CLASSES[a.type].range>(MOB_TYPES[mob.type].range||52);
  if(held)state.mobAttackLeft=Math.max(dt,state.mobAttackLeft);
  if(!held&&!MOB_TYPES[mob.type].passive&&state.mobAttackLeft<=0){state.mobInRange=true;sim.hit(mob,a,mobAttack(MOB_TYPES[mob.type],effectiveMobLevel(mob)),a.generation,0,false,at);state.mobAttackLeft=1.6;}
 }
 if(state.mob)clearMobAggro(state.mob);
 if(a.mapId!==farmMap){sim.metrics.hiddenPveSeconds+=applied-seconds;return;}
 if(a.hp>=a.maxHp*.95)safeFarmTurn(sim,a,{opponent:state.mob,at:sim.time,hidden:true});
 a.cooldown=Math.max(0,state.attackLeft);a.target=null;a.path=[];a.hiddenFarm=a.alive?state:null;sim.metrics.hiddenPveSeconds+=applied-seconds; // counters, no event history
}
export function syncDetailedMap(sim,mapId){
 if(mapId===DUNGEON_MAP)return;
 if(mapId===lateDetailedMap(sim)||MAPS[mapId]?.shared||mapId==='crypt'&&cryptActive(sim)||mapId==='castle'&&castleActive(sim))return;
 for(const a of sim.allActors)if(a.mapId===mapId&&!a.isPlayer&&!a.journey){if(a.alive&&!a.returnCast&&!MAPS[mapId].city&&a.backgroundAt<sim.time)advanceHiddenPve(sim,a,Math.min(60,sim.time-a.backgroundAt));a.backgroundAt=sim.time;a.nextFarmAt=sim.time+60;if(a.alive&&!a.isPlayer&&!MAPS[mapId].city){const t=sim.terrains[mapId],p=t.nearest(1200+sim.rng()*(t.width-2400),300+sim.rng()*(t.height-600));a.x=p.x;a.y=p.y;}a.hiddenFarm=null;a.target=null;a.path=[];if(a.alive&&!a.returnCast&&!MAPS[mapId].city)a.mode=localize("background.hunting");}
 for(const m of sim.allMobs){
  if(m.mapId!==mapId)continue;
  const gap=Math.max(0,sim.time-(m.lastSimAt??sim.time));
  if(!m.alive&&m.dead<=gap&&mobCanRespawn(sim,m))sim.respawnMob(m);
  else{
   clearMobAggro(m);
   if(!m.alive)m.dead-=gap;
   else if(gap>45&&mapId!=='phantom'&&!MAPS[mapId].persistentPopulation&&!MOB_TYPES[m.type].boss)m.hp=m.maxHp;
  }
  m.lastSimAt=sim.time;
 }
 sim.detailMaps.add(mapId);
}
