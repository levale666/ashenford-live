import{t}from'./language/index.mjs';
import{CLASSES,SKILLS,MOB_TYPES,stats,skillFactor,skillMana,skillMatches,skillCooldown,mitigated,fieldEffect}from'./rules.mjs';
import{attackPeriod,effectiveMobLevel}from'./advanced-combat.mjs';
import{hasOpeningShot,OPENING_SHOT_COOLDOWN}from'./opening-shot.mjs';
import{mobArmor,mobAttack}from'./mob-rules.mjs';
import{healPower}from'./support.mjs';
import{canRest}from'./rest-policy.mjs';
import{restingFor}from'./rest-state.mjs';
import{eventBossOpponent}from'./safe-farm.mjs';
import{strictPlayerMode}from'./player-auto.mjs';
import{MAPS}from'./world.mjs';

export const OPTIMAL_RECHECK_SECONDS=10,OPTIMAL_MAX_ATTACKS=128;
const pauses=new WeakMap();
export const optimalFarmEnabled=(sim,a)=>!!(a.isPlayer&&a.auto&&sim.recoveryPreferences?.optimal&&!a.safeFarm&&!a.restoreMana&&
 a.alive&&!a.journey&&!a.returnCast&&!a.destination&&!a.manualTarget&&!a.selfDefense&&!a.clash&&!a.leaderMode&&
 !sim.isTournamentArena&&strictPlayerMode(a)!=='pvp'&&!MAPS[a.mapId]?.city&&!MAPS[a.mapId]?.shared&&a.mapId!=='dungeon'&&
 !(a.mapId==='crypt'&&['wave','boss'].includes(sim.cryptEvent?.phase))&&
 !(a.mapId==='castle'&&['wave','armed','boss'].includes(sim.castleEvent?.phase))&&!eventBossOpponent(sim,a));

// Bounded, deterministic 1v1 estimate. No RNG, pathfinding or mutation of the world.
// Offensive skills compete for the same attack slots and use only available MP.
// Control, future buffs and other combatants are deliberately not predicted.
export function forecastFarmFight(a,m){
 const s=stats(a),spec=MOB_TYPES[m.type],c=CLASSES[a.type],period=attackPeriod(a),level=effectiveMobLevel(m);
 const defense=mobArmor(spec,level,m),critical=a.type==='greatsword'&&a.skills.mortalCritical?1.1+.01*a.skills.mortalCritical:1;
 const damage=id=>mitigated(s.attack*(SKILLS[id]?.base||1)*skillFactor(a.skills[id||'basic_'+c.family]||1)*critical,
  defense*(1-(SKILLS[id]?.pierce||0)));
 const basic=damage(null),ids=['fatalStrike','disablingShot','crush','longshot','pierce','power_'+c.family];
 const attacks=ids.filter(id=>a.skills[id]&&skillMatches(a,SKILLS[id])).map(id=>({id,damage:damage(id),
  cost:skillMana(id,a.skills[id],a),cd:skillCooldown(id,a.skills[id]),ready:a.cooldowns[id]||0}));
 const incoming=spec.passive?0:mitigated(mobAttack(spec,level,m),s.defense)*(1-(fieldEffect(a,'songStone')?.value||0));
 const drain=a.type==='necromage'?.5:0,regen=Math.min(1.5,(100+10*(a.level-1))*.0008);
 const heal=a.skills.heal&&skillMatches(a,SKILLS.heal)?{power:healPower(a,a.skills.heal),cost:skillMana('heal',a.skills.heal,a),
  cd:skillCooldown('heal',a.skills.heal),ready:a.cooldowns.heal||0}:null;
 const banish=a.skills.banish&&skillMatches(a,SKILLS.banish)&&!spec.banishImmune?
  {damage:m.maxHp*SKILLS.banish.damageFractions[a.skills.banish-1],ready:a.cooldowns.banish||0}:null;
 let hp=a.hp,mp=a.mp,mobHp=m.hp,time=Math.max(0,a.cooldown||0),mobAt=Math.max(0,m.cooldown||0),last=0;
 let opening=hasOpeningShot(a)?a.cooldowns.openingShot||0:Infinity;
 for(let count=0;count<OPTIMAL_MAX_ATTACKS;count++,time+=period){
  while(incoming&&mobAt<time){
   hp-=incoming;mobHp=Math.min(m.maxHp,mobHp+incoming*(spec.lifesteal||0));mobAt+=1.6;
   if(hp<=0)return{survives:false,seconds:mobAt-1.6,attacks:count};
  }
  mp=Math.min(s.maxMp,mp+Math.max(0,time-last)*regen);last=time;
  if(heal&&hp<s.maxHp*.8&&heal.ready<=time&&mp>=heal.cost){
   hp=Math.min(s.maxHp,hp+heal.power);mp-=heal.cost;heal.ready=time+heal.cd;
  }
  if(banish&&banish.ready<=time){
   mobHp-=banish.damage;banish.ready=time+skillCooldown('banish',a.skills.banish);
   if(mobHp<=0)return{survives:true,seconds:time,attacks:count,hp};
  }
  const attack=attacks.find(x=>x.ready<=time&&mp>=x.cost);
  let dealt=attack?.damage??basic;
  if(attack){mp-=attack.cost;attack.ready=time+attack.cd;}
  if(opening<=time){dealt*=4;opening=time+OPENING_SHOT_COOLDOWN;}
  mobHp-=dealt;
  if(drain&&(!attack||attack.id==='power_dagger'))hp=Math.min(s.maxHp,hp+Math.min(dealt,mobHp+dealt)*drain);
  if(mobHp<=0)return{survives:true,seconds:time,attacks:count+1,hp};
  if(incoming&&mobAt<=time){
   hp-=incoming;mobHp=Math.min(m.maxHp,mobHp+incoming*(spec.lifesteal||0));mobAt+=1.6;
   if(hp<=0)return{survives:false,seconds:time,attacks:count+1};
  }
 }
 return{survives:false,seconds:time,attacks:OPTIMAL_MAX_ATTACKS};
}
function release(a){a.resting=false;a.restReason='';pauses.delete(a);}
export function holdOptimalRest(sim,a){
 if(!restingFor(a,'optimal'))return false;
 if(!a.resting||!optimalFarmEnabled(sim,a)||!canRest(a,sim.time)){release(a);return false;}
 const pause=pauses.get(a);
 if(!pause||pause.mapId!==a.mapId||sim.time>=pause.until){release(a);return false;}
 a.mode=t('recovery.optimal-wait',{seconds:Math.ceil(pause.until-sim.time)});return true;
}
export function optimalFarmTurn(sim,a){
 const m=a.target;
 if(!optimalFarmEnabled(sim,a)||!canRest(a,sim.time)||!m?.isMob||!m.alive||MOB_TYPES[m.type]?.boss||
  m.target===a||!sim.canAttack(a,m))return false;
 if(sim.allMobs.some(b=>b!==m&&b.mapId===a.mapId&&b.alive&&b.target===a)||
  sim.allActors.some(b=>b!==a&&b.mapId===a.mapId&&b.alive&&b.target===a&&sim.canAttack(b,a)))return false;
 if(forecastFarmFight(a,m).survives)return false;
 a.target=null;a.path=[];a.queuedSkill=null;a.moving=false;a.resting=true;a.restReason='optimal';
 pauses.set(a,{mapId:a.mapId,until:sim.time+OPTIMAL_RECHECK_SECONDS});
 a.mode=t('recovery.optimal-wait',{seconds:OPTIMAL_RECHECK_SECONDS});return true;
}
