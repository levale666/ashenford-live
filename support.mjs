import{t as localize}from'./language/index.mjs';
import{SKILLS,itemFor,skillFactor,skillMatches,skillMana}from'./rules.mjs';
import{healingMultiplier}from'./debuffs.mjs';
import{changeBuffs}from'./actor-effects.mjs';
import{alliedClans,allianceEventMap,fieldAllianceMap}from'./alliances.mjs';
import{DUNGEON_MAP,sameDungeonInstance}from'./dungeon-rules.mjs';
import{dungeonUpgradeValue}from'./dungeon-upgrades.mjs';
import{actorClanEnhancement}from'./clan-enhancement-rules.mjs';
import{actorsOnMap,clanActorsOnMap}from'./actor-lookup.mjs';
export const supportCandidates=(sim,actor)=>actor.mapId===DUNGEON_MAP||allianceEventMap(sim,actor.mapId)||fieldAllianceMap(sim,actor.mapId)
 ?actorsOnMap(sim,actor.mapId):clanActorsOnMap(sim,actor.mapId,actor.clanId);

export const HEAL_XP_WINDOW=10;
const helpCleanupAt=new WeakMap();
export function compactLastHelp(actor,at){
 const history=actor.lastHelp&&typeof actor.lastHelp==='object'&&!Array.isArray(actor.lastHelp)?actor.lastHelp:(actor.lastHelp={});
 for(const key of Object.keys(history))if(!key.endsWith('_heal')||!Number.isFinite(history[key])||at-history[key]>=HEAL_XP_WINDOW)delete history[key];
 return history;
}
function healingHistory(actor,at){
 if(at>=(helpCleanupAt.get(actor)??-Infinity)){
  compactLastHelp(actor,at);helpCleanupAt.set(actor,at+HEAL_XP_WINDOW);
 }
 return actor.lastHelp??(actor.lastHelp={});
}

const fieldClanBuffs=['might','shield','windwalk','health'];
const clanBuffs=[...fieldClanBuffs,'mentalProtection'];
const dungeonBuffSeconds=(target,id)=>60*dungeonUpgradeValue(target,SKILLS[id].class==='mage'?'mageDuration':'clericDuration');

export function extendCarriedDungeonBuffs(target){
 for(const id of clanBuffs){
  const buff=target.buffs[SKILLS[id].buff],seconds=dungeonBuffSeconds(target,id);
  if(seconds&&buff?.left>0&&!buff.dungeonExtraSeconds){
   buff.left+=seconds;
   buff.dungeonExtraSeconds=seconds;
  }
 }
}

export function clearDungeonBuffTime(target){
 // The additional time starts after the original timer and only lasts in the dungeon.
 for(const id of clanBuffs){
  const key=SKILLS[id].buff,buff=target.buffs[key];
  if(!buff?.dungeonExtraSeconds)continue;
  if(buff.left>buff.dungeonExtraSeconds){
   buff.left-=buff.dungeonExtraSeconds;
   delete buff.dungeonExtraSeconds;
  }else if(id==='health'){
   changeBuffs(target,()=>{delete target.buffs[key];});
  }else delete target.buffs[key];
 }
}

export const healPower=(a,rank=a.skills.heal||1)=>35+16*(Math.max(1,rank)-1)+3*(itemFor(a,a.equipment.weapon)?.attack||0);
export function healTarget(sim,a,allies=sim.allActors){
 if(!a.skills.heal||!skillMatches(a,SKILLS.heal)||a.stunned>0||a.silenced>0||a.cooldowns.heal>0||a.mp<skillMana('heal',a.skills.heal,a))return null;
 if(allies===sim.allActors)allies=supportCandidates(sim,a);
 let target=null;
 for(const b of allies){
  if(!b.alive||b.journey||b.mapId!==a.mapId||!(b.hp<b.maxHp*.8)||
     !(b===a||alliedClans(sim,a,b))||!(Math.hypot(a.x-b.x,a.y-b.y)<=380)||!sim.canSupport(a,b))continue;
  if(!target||(b.hp/b.maxHp-target.hp/target.maxHp||b.id.localeCompare(target.id))<0)target=b;
 }
 return target;
}
export function autoHeal(sim,a,allies){const b=healTarget(sim,a,allies);if(!b)return false;const healed=sim.skill('heal',a,b);if(healed)a.mode=(localize("support.healing") + " ")+b.name;return healed;}

// Cast useful support while fighting, without using the attack turn.
export function autoClanBuff(sim,a,allies){
 if(a.stunned>0||a.silenced>0||!a.equipment.weapon)return false;
 for(const id of fieldClanBuffs){
  const rank=a.skills[id],spec=SKILLS[id];
  if(!rank||!skillMatches(a,spec)||a.cooldowns[id]>0||a.mp<skillMana(id,rank,a))continue;
  for(const ally of allies){
   const buff=ally.buffs[spec.buff];
   const sameGroup=a.mapId===DUNGEON_MAP?ally.mapId===DUNGEON_MAP&&sameDungeonInstance(a,ally):ally.clanId===a.clanId||alliedClans(sim,a,ally);
   if(!ally.alive||!sameGroup||ally.journey||buff?.left>0&&buff.rank>=rank||Math.hypot(a.x-ally.x,a.y-ally.y)>380)continue;
   if(sim.skill(id,a,ally))return true;
  }
 }
 return false;
}

// The same effects and support XP rules are used by visible and batched combat.
export function buffEffect(sim,source,target,id,{refresh=false,cityGrant=false,at=sim?.time||0}={}){
 const spec=SKILLS[id],rank=source.skills[id]||0;if(!spec?.buff||!rank||spec.cityOnly&&!cityGrant)return false;
 const old=target.buffs[spec.buff],previous=old?.left>0?old.rank:0;
 if(previous>rank||previous===rank&&!refresh)return false;
 const seconds=target.mapId===DUNGEON_MAP&&clanBuffs.includes(id)?dungeonBuffSeconds(target,id):0;
 const clanSeconds=60*actorClanEnhancement(sim,source,spec.class==='mage'?'mageDuration':'clericDuration');
 const duration=900+seconds+clanSeconds,added=previous===rank?Math.max(0,duration-old.left):duration;
 const buff={rank,...(id==='mentalProtection'?{charges:rank}:{}),value:id==='health'?.1+.02*rank:spec.base*skillFactor(rank),left:duration};
 if(seconds)buff.dungeonExtraSeconds=seconds;
 if(id==='health')changeBuffs(target,()=>{target.buffs.health=buff;});else target.buffs[spec.buff]=buff;
 if(sim&&source!==target){const xp=Math.round(10*rank*added/duration);if(xp)sim.awardXp(source,xp);}
 return true;
}
export function healEffect(sim,source,target,amount,{at=sim?.time||0}={}){
 const healed=Math.max(0,Math.min(target.maxHp-target.hp,amount*healingMultiplier(target)));if(healed<1)return 0;
 target.hp+=healed;
 sim?.trackHealing?.(source,healed,target);
 if(sim&&source!==target&&target.combat>0){const history=healingHistory(source,at),key=target.id+'_heal';if(at-(history[key]??-Infinity)>=HEAL_XP_WINDOW){sim.awardXp(source,Math.max(1,Math.floor(healed/15)));history[key]=at;}}
 return healed;
}
export function grantClanBuffs(sim,target){
 if(!target.clanId||!target.alive)return[];
 const members=sim.allActors.filter(a=>a.clanId===target.clanId),applied=[];
 for(const id of clanBuffs){
  const source=members.filter(a=>a.skills[id]>0&&skillMatches(a,SKILLS[id])).sort((a,b)=>b.skills[id]-a.skills[id]||b.level-a.level||a.id.localeCompare(b.id))[0];
  if(source&&buffEffect(sim,source,target,id,{refresh:true,cityGrant:true}))applied.push({id,source:source.id,rank:source.skills[id]});
 }
 return applied;
}
