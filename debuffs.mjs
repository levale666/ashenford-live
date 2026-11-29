import{ghostFormActive}from'./rules.mjs';

// No character-level modifiers: only the attacking skill and learned mastery.
export const DEBUFF_IDS=['root','dispel','silence','disablingShot','wound','cocoon'];
export const debuffChance=(rank,guard=0)=>Math.max(.05,Math.min(.95,(70+10*(rank-guard))/100));
export const mentalCharges=a=>a.buffs?.mentalProtection?.left>0?Math.max(0,a.buffs.mentalProtection.charges??a.buffs.mentalProtection.rank):0;
export const healingMultiplier=a=>a.wounded>0?.5:1;
export function tickControlTimers(a,seconds){
 if(a.rootDuration!==undefined){a.rootDuration=Math.max(0,a.rootDuration-seconds);a.cocooned=Math.max(0,(a.cocooned||0)-seconds);a.rooted=Math.max(a.rootDuration,a.cocooned);}
 else{a.rooted=Math.max(0,(a.rooted||0)-seconds);a.cocooned=Math.max(0,(a.cocooned||0)-seconds);}
}
export function rollDebuff(sim,source,target,id,rank,at=sim.time){
 const immune=ghostFormActive(target,at);
 const chance=immune?0:debuffChance(rank,target.skills?.debuffGuard||0),charges=immune||id==='dispel'?0:mentalCharges(target);let outcome;
 if(immune)outcome='immune';
 else if(charges>0){const shield=target.buffs.mentalProtection;shield.charges=charges-1;if(!shield.charges)delete target.buffs.mentalProtection;outcome='absorbed';}
 else outcome=sim.rng()<chance?'applied':'resisted';
 target.lastDebuff={at,id,rank,chance,outcome,sourceId:source.id,charges:mentalCharges(target)};
 if(!immune)sim.emit('debuffResult',{actor:source,target,skillId:id,...target.lastDebuff});
 return outcome==='applied';
}
