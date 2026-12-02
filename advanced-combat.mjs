import{bindDoppelganger}from'./final-mobs.mjs';
import{CLASSES,SKILLS,MOB_TYPES,stats,skillFactor,skillMana,skillMatches,skillCooldown,disablingShotDuration}from'./rules.mjs';
import{mobHealth}from'./mob-rules.mjs';
import{markPvp}from'./rest-policy.mjs';
import{changeBuffs}from'./actor-effects.mjs';
import{hasOpeningShot,openingShotState,OPENING_SHOT_COOLDOWN}from'./opening-shot.mjs';
import{noteIncomingAttack}from'./combat-intent.mjs';
import{reactOpenClanHit}from'./open-clan-combat.mjs';
import{DEBUFF_IDS,rollDebuff,tickControlTimers}from'./debuffs.mjs';
import{actorById}from'./actor-lookup.mjs';

// Both on-screen projectiles and numerical battles use these effects and rolls.
export const controlImmune=b=>!!(b?.isMob&&MOB_TYPES[b.type]?.boss);
export const effectiveMobLevel=m=>Math.max(1,m.level-(m.weaken?.left>0?m.weaken.rank:0));
export function attackPeriod(a){
 const rank=a.type==='necromage'?a.skills?.fastAttacks||0:0;
 return (CLASSES[a.type].period-.01*rank)/((1+stats(a).attackSpeed)*(a.buffs.rapidFire?.left>0?1.5:1));
}
export const hostileSkill=id=>id==='banish'||DEBUFF_IDS.includes(id)||!!SKILLS[id]?.attack;
export const attackIds=a=>hasOpeningShot(a)&&openingShotState(a).ready?['pierce','power_bow','disablingShot']:['fatalStrike','disablingShot','crush','longshot','pierce','power_'+CLASSES[a.type].family];
export const canUse=(a,id)=>!!a.skills[id]&&skillMatches(a,SKILLS[id])&&!a.stunned&&!(a.silenced>0)&&!(a.cooldowns[id]>0)&&a.mp>=skillMana(id,a.skills[id],a);

export function absoluteDefenseDamage(target,damage){
 if(SKILLS.absoluteDefense.disabled)return damage;
 const rank=target.type==='warrior'&&target.skills?.absoluteDefense;
 if(!rank||damage<=0)return damage;
 if(target.buffs.absoluteDefense?.left>0)return damage/2;
 if(target.cooldowns.absoluteDefense>0)return damage;
 target.buffs.absoluteDefense={rank,left:rank};
 target.cooldowns.absoluteDefense=SKILLS.absoluteDefense.cd;
 return damage/2;
}

export const banishTarget=target=>!!target?.isMob&&!MOB_TYPES[target.type]?.banishImmune&&!controlImmune(target);
export function castBanish(sim,a,target,at=sim.time){
 if(!banishTarget(target)||!canUse(a,'banish')||!sim.canAttack(a,target))return false;
 bindDoppelganger(target,a);
 const damage=target.maxHp*SKILLS.banish.damageFractions[a.skills.banish-1];
 if(!(damage>0)||sim.hit(a,target,damage,target.generation,0,true,at)===false)return false;
 a.cooldowns.banish=SKILLS.banish.cd;
 a.resting=false;
 return true;
}
export function rollAttack(sim,a,b,id=null,at=sim.time){
 const s=SKILLS[id],rank=a.skills[id||'basic_'+CLASSES[a.type].family]||1;
 let damage=stats(a,at).attack*(s?.base||1)*skillFactor(rank),critical=false,opening=false;
 if(a.type==='greatsword'&&a.skills.mortalCritical&&sim.rng()<.1){damage*=2+.1*a.skills.mortalCritical;critical=true;}
 if(hasOpeningShot(a)&&openingShotState(a).ready){
  damage*=4;opening=true;(a.cooldowns??={}).openingShot=OPENING_SHOT_COOLDOWN;
 }
 markPvp(a,b,at);a.combat=8;
 return{damage,pierce:s?.pierce||0,skillId:id,critical,opening,...(a.type==='necromage'&&(!id||id==='power_dagger')?{lifeDrain:.5}:{})};
}
export function applyControl(sim,a,b,id,at=sim.time){
 if(!b?.alive||controlImmune(b)||!DEBUFF_IDS.includes(id)||id==='silence'&&b.isMob)return false;
 bindDoppelganger(b,a);
 const rank=a.skills?.[id]||MOB_TYPES[a.type]?.controlRank||1;
 const managed=reactOpenClanHit(sim,a,b,at);
 markPvp(a,b,at);noteIncomingAttack(sim,a,b,at,managed);a.combat=8;b.combat=8;
 // A resisted or absorbed cast still counts as a valid, paid use.
 if(!rollDebuff(sim,a,b,id,rank,at))return true;
 if(id==='disablingShot'){
  b.stunned=disablingShotDuration(rank);b.path=[];b.moving=false;b.returnCast=null;b.queuedSkill=null;
 }else if(id==='root'){
  b.rootDuration=SKILLS.root.base*skillFactor(rank);b.rootRank=rank;b.rooted=Math.max(b.rootDuration,b.cocooned||0);
 }else if(id==='cocoon'){
  b.rootDuration??=b.cocooned>0?0:b.rooted||0;b.cocooned=30;b.rooted=Math.max(b.rootDuration,30);b.path=[];b.resting=false;b.restReason='';b.moving=false;
 }else if(id==='wound'){
  b.wounded=SKILLS.wound.duration+rank;b.woundRank=rank;
 }else if(id==='silence'){
  if(b.isMob)return false;
  b.silenced=Math.max(b.silenced||0,SKILLS.silence.duration+rank);b.silenceRank=rank;b.returnCast=null;b.queuedSkill=null;
 }else if(id==='dispel'){
  if(b.isMob){const fraction=b.hp/b.maxHp;b.weaken={rank,left:SKILLS.dispel.duration};b.maxHp=mobHealth(MOB_TYPES[b.type],effectiveMobLevel(b),0,b);b.hp=Math.max(1,b.maxHp*fraction);}
  else changeBuffs(b,()=>{b.buffs={};});
 }else return false;
 if(!managed){
  markPvp(a,b,at);noteIncomingAttack(sim,a,b,at);a.combat=8;b.combat=8;
 }
 return true;
}
export function tickMobEffects(m,dt){
 m.stunned=Math.max(0,(m.stunned||0)-dt);tickControlTimers(m,dt);m.wounded=Math.max(0,(m.wounded||0)-dt);
 if(m.weaken){m.weaken.left-=dt;if(m.weaken.left<=0){const fraction=m.hp/m.maxHp;delete m.weaken;m.maxHp=mobHealth(MOB_TYPES[m.type],m.level,0,m);m.hp=m.alive?Math.max(1,m.maxHp*fraction):0;}}
}
export const MOB_LEASH=650;

export function clearMobAggro(mob){
 mob.target=null;
 mob.taunt=null;
 mob.path=[];
 mob.moving=false;
}

export function withinMobLeash(from,to){
 const dx=from.x-to.x,dy=from.y-to.y;
 return dx*dx+dy*dy<=MOB_LEASH*MOB_LEASH;
}

export function aggroTarget(sim,mob,source){
 const spec=MOB_TYPES[mob.type];
 if(spec.passive||mob.type==='ellieSue')return null;
 const noLeash=spec.boss||!!mob.dungeonStats;
 if(mob.returningHome&&!withinMobLeash(mob,mob.spawn))return null;
 if(mob.returningHome){mob.returningHome=false;mob.path=[];}
 if(source.type==='warrior'&&source.skills.provoke&&(noLeash||withinMobLeash(mob,source))){
  mob.taunt={id:source.id,generation:source.generation};
  return source;
 }
 const mark=mob.taunt;
 const tank=mark&&actorById(sim,mark.id,actor=>
  actor.generation===mark.generation&&(noLeash||withinMobLeash(mob,actor))&&sim.canAttack(mob,actor));
 if(tank)return tank;
 mob.taunt=null;
 return source;
}
export function useCombatUtility(sim,a,b,at=sim.time){
 if(!b?.alive||a.stunned>0||a.silenced>0)return null;
 if(a.skills.banish&&b.isMob&&castBanish(sim,a,b,at))return'banish';
 for(const id of ['shieldBlock','rapidFire','wound','silence','dispel','root','fortress']){
  if(!canUse(a,id))continue;
  if(id==='shieldBlock'&&a.buffs.shieldBlock||id==='rapidFire'&&a.buffs.rapidFire)continue;
  if(id==='fortress'&&(a.hp>=a.maxHp*.65||a.buffs.fortress))continue;
  if(['root','dispel','silence','wound'].includes(id)){
   if(id==='wound'&&(b.wounded>0||b.isMob&&!MOB_TYPES[b.type].lifesteal))continue;
   if(id==='silence'&&(b.isMob||b.silenced>0))continue;
   if(controlImmune(b)||id==='root'&&(b.rootDuration??(b.cocooned>0?0:b.rooted))>0||id==='dispel'&&(b.isMob?b.weaken?.rank>=a.skills[id]:!Object.keys(b.buffs).length))continue;
   applyControl(sim,a,b,id,at);
  }else if(id==='shieldBlock')a.buffs.shieldBlock={rank:a.skills[id],value:1,left:8*skillFactor(a.skills[id])};
  else if(id==='rapidFire')a.buffs.rapidFire={rank:a.skills[id],value:.5,left:5+a.skills[id]};
  else a.buffs.fortress={rank:a.skills[id],value:skillFactor(a.skills[id]),left:SKILLS.fortress.duration};
  a.mp-=skillMana(id,a.skills[id],a);a.cooldowns[id]=SKILLS[id].cd;a.resting=false;
  return id;
 }
 return null;
}
export function resetOnKill(a){if(a?.type==='archer'&&a.skills?.killReset)for(const id of Object.keys(a.cooldowns))if(SKILLS[id]&&!SKILLS[id].passive)a.cooldowns[id]=0;}
export function numericalAttack(sim,a,b,id=null,at=sim.time){
 if(a.stunned>0||id&&!canUse(a,id))return 0;
 const roll=rollAttack(sim,a,b,id,at);
 if(id){a.mp-=skillMana(id,a.skills[id],a);a.cooldowns[id]=skillCooldown(id,a.skills[id]);}
 a.attackSerial++;a.cooldown=attackPeriod(a);
 return sim.hit(a,b,roll.damage,b.generation,roll.pierce,false,at,roll);
}
