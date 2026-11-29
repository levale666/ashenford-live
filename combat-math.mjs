import{effectiveMobLevel,attackIds,attackPeriod,controlImmune}from'./advanced-combat.mjs';
import{mobArmor,mobAttack}from'./mob-rules.mjs';
import{CLASSES,SKILLS,MOB_TYPES,stats,skillFactor,skillMana,mitigated,skillMatches,fieldEffect}from'./rules.mjs';
import{buffEffect,healEffect,healPower,healTarget}from'./support.mjs';
import{recoverResources}from'./rest-policy.mjs';
import{tickControlTimers}from'./debuffs.mjs';
import{tickBuffs}from'./actor-effects.mjs';
export const attackDamage=(a,b,id=null)=>mitigated(stats(a).attack*(SKILLS[id]?.base||1)*skillFactor(a.skills[id||'basic_'+CLASSES[a.type].family]||1),(b.isMob?mobArmor(MOB_TYPES[b.type],effectiveMobLevel(b)):stats(b).defense)*(1-(SKILLS[id]?.pierce||0)));
export const mobDamage=(m,a)=>mitigated(mobAttack(MOB_TYPES[m.type],effectiveMobLevel(m)),stats(a).defense);
export function attackChoice(a,b=null){if(a.stunned>0||a.silenced>0)return null;for(const id of attackIds(a))if(!(id==='disablingShot'&&controlImmune(b))&&a.skills[id]&&skillMatches(a,SKILLS[id])&&!(a.cooldowns[id]>0)&&a.mp>=skillMana(id,a.skills[id],a))return id;return null;}
export function useSupport(a,allies,sim=null,at=sim?.time||0,{healOnly=false}={}){
 if(a.stunned>0||a.silenced>0)return null;
 const heal=SKILLS.heal,rank=a.skills.heal;
 if(rank&&skillMatches(a,heal)&&!(a.cooldowns.heal>0)&&a.mp>=skillMana('heal',rank,a)){
  const candidates=typeof allies==='function'?allies():allies;
  const target=sim?healTarget(sim,a,candidates):candidates
   .filter(b=>b.alive&&(b===a||a.clanId&&b.clanId===a.clanId))
   .sort((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp)[0];
  if(target&&target.hp<target.maxHp*.8){
   healEffect(sim,a,target,healPower(a,rank),{at});
   a.mp-=skillMana('heal',rank,a);
   a.cooldowns.heal=heal.cd;
   return 'heal';
  }
 }
 if(healOnly)return null;
 for(const id of ['might','shield','windwalk','health']){
  const skill=SKILLS[id],buffRank=a.skills[id];
  if(!buffRank||!skillMatches(a,skill)||a.cooldowns[id]>0||a.mp<skillMana(id,buffRank,a))continue;
  const candidates=typeof allies==='function'?allies():allies;
  const target=candidates.find(b=>b.alive&&(!b.buffs[id]||b.buffs[id].rank<buffRank));
  if(!target)continue;
  buffEffect(sim,a,target,id,{at});
  a.mp-=skillMana(id,buffRank,a);
  a.cooldowns[id]=skill.cd;
  return id;
 }
 return null;
}
export function tickCombatResources(a,seconds,{combat=false,resting=false,at=0}={}){for(const key of ['cooldown','attackTime','hitFlash','combat','stunned','silenced'])a[key]=Math.max(0,(a[key]||0)-seconds);for(const id in a.cooldowns)a.cooldowns[id]=Math.max(0,a.cooldowns[id]-seconds);tickControlTimers(a,seconds);tickBuffs(a,seconds,at);recoverResources(a,seconds,{combat:combat||a.combat>0,resting,at});}
const farmProfileInputs=new WeakMap();

function sameEntries(values,entries){
 let index=0;
 for(const key in values){
  if(!Object.hasOwn(values,key))continue;
  const previous=entries[index++];
  if(!previous||previous[0]!==key||previous[1]!==values[key])return false;
 }
 return index===entries.length;
}

export function farmProfile(a,map,at){
 const profile=a.farmProfile,inputs=farmProfileInputs.get(profile);
 const windwalk=(a.buffs.windwalk?.value||0)+(fieldEffect(a,'songWind',at)?.value||0),rapidFire=a.buffs.rapidFire?.left>0;
 // Map definitions are static. Equipment and skill ranks can change in place.
 if(inputs&&inputs.map===map&&inputs.type===a.type&&inputs.actorLevel===a.level&&
  inputs.windwalk===windwalk&&inputs.rapidFire===rapidFire&&
  sameEntries(a.equipment,inputs.equipment)&&sameEntries(a.skills,inputs.skills))return profile;

 const level=map.mobTypes.reduce((sum,type,index)=>{
  const mob=MOB_TYPES[type],range=map.mobLevels?.[type];
  const min=range?.[0]??(map.tier===2?map.minLevel+index:mob.min);
  const max=range?.[1]??(map.tier===2?map.minLevel+index+3:mob.max);
  return sum+(min+max)/2;
 },0)/map.mobTypes.length;
 const nextProfile={
  level,
  moveSeconds:Math.max(1.5,600/stats(a,at).speed),
  mobHp:25+level*25,
  mobDefense:level*2,
  attackPeriod:attackPeriod(a)
 };
 farmProfileInputs.set(nextProfile,{
  map,type:a.type,actorLevel:a.level,windwalk,rapidFire,
  equipment:Object.entries(a.equipment),skills:Object.entries(a.skills)
 });
 return a.farmProfile=nextProfile;
}
