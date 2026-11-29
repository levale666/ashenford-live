export const SPECIAL_SKILLS=['mentalProtection','immortalWarrior'];
export const specialSkillCap=level=>Math.max(0,Math.min(3,Math.floor((level+5)/50)));
// Only legacy saves are adjusted; normal learning uses the same 45/95/145 gates.
export function migrateSpecialSkills(sim){
 for(const a of sim.allActors){for(const id of SPECIAL_SKILLS)if(a.skills[id]){const rank=Math.min(a.skills[id],specialSkillCap(a.level));if(rank)a.skills[id]=rank;else delete a.skills[id];}}
 for(const a of sim.allActors){const buff=a.buffs.mentalProtection;if(!buff)continue;
  const sources=a.clanId?sim.allActors.filter(b=>b.clanId===a.clanId&&b.type==='priestess'):[a];
  const rank=Math.max(0,...sources.map(b=>b.type==='priestess'?b.skills.mentalProtection||0:0));
  if(!rank)delete a.buffs.mentalProtection;
  else if(buff.rank>rank){buff.rank=rank;buff.charges=Math.min(buff.charges??rank,rank);buff.value=1+.1*(rank-1);}
 }
}
