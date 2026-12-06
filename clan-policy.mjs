import{t as localize}from'./language/index.mjs';
import{MAX_LEVEL}from'./progression-limits.mjs';
import{itemFor,gearRatingPower}from'./rules.mjs';

export const CLAN_JOIN_INTERVAL=900,CLAN_LOYALTY_INTERVAL=3600,BOT_SPAWN_INTERVAL=60,MAX_CLANS=10,BOT_POPULATION_LIMIT=400;
export const CLAN_PAID_LOYALTY_INTERVAL=3*CLAN_LOYALTY_INTERVAL;
export const clanCapacity=level=>Math.min(40,9+Math.max(1,Math.floor(Number(level)||1)));
export const nextClanPopulation=(count,limit=MAX_CLANS)=>count>=limit?null:(count+1)*10;
export function loyaltyStayChance(loyalty,count,position){
 const bonus=Math.max(0,count-position)*.08;
 return Math.min(.95,(Number(loyalty)||1)/10+bonus);
}
const bardSongs=['songStone','songWind','songRecovery','songHeroes','songLife'];
export const clanBuffPower=a=>a.type==='mage'?(a.skills?.might||0):a.type==='priestess'?(a.skills?.shield||0)+(a.skills?.windwalk||0)+(a.skills?.health||0)+(a.skills?.mentalProtection||0):
 a.type==='bard'?bardSongs.reduce((sum,id)=>sum+(a.skills?.[id]||0),0):0;
export const isClanOfficer=(actor,clan)=>!!clan&&actor.clanId===clan.id&&actor.clanOfficerId===clan.id;
export const isJuniorOfficer=(actor,clan)=>!!clan&&actor.clanId===clan.id&&actor.clanJuniorOfficerId===clan.id&&actor.id!==clan.leader&&!isClanOfficer(actor,clan);
export function bestClanSupport(members,type){
 return members.filter(a=>a.type===type).sort((a,b)=>clanBuffPower(b)-clanBuffPower(a)||b.level-a.level||(b.xp||0)-(a.xp||0)||a.id.localeCompare(b.id))[0];
}
export function protectedClanMembers(clan,members){
 const ids=new Set([clan.leader]);
 for(const member of members)if(isClanOfficer(member,clan))ids.add(member.id);
 for(const type of ['priestess','mage','bard']){
  const best=bestClanSupport(members,type);
  if(best)ids.add(best.id);
 }
 return ids;
}
export function ownedEpicCount(actor){
 let total=0;
 for(const [id,count] of Object.entries(actor.inventory||{})){
  if(count>0&&itemFor(actor,id)?.epic)total+=Number(count);
 }
 return total;
}
// Admission and payment use current level/gear, never saved recruitment stages
// or the order in which a character reached level 150.
export const compareClanStrength=(a,b)=>b.level-a.level||
 (a.level===MAX_LEVEL?ownedEpicCount(b)-ownedEpicCount(a):0)||gearRatingPower(b)-gearRatingPower(a);
export function clanHiringReason(actor,clan,members,replaced){
 const epics=ownedEpicCount(actor);
 if(epics){
  const minimum=members.length?Math.min(...members.map(ownedEpicCount)):0;
  return epics>minimum?'':localize('clan-hiring.more-epics-required');
 }
 const better=members.filter(member=>member!==replaced&&compareClanStrength(member,actor)<0).length;
 return better<Math.ceil(clanCapacity(clan.level)/2)?'':localize('clan-hiring.outside-top-half');
}
export function clanAdmission(actor,clan,members){
 const capacity=clanCapacity(clan.level),candidateEpics=ownedEpicCount(actor);
 if(members.length<capacity)return{reason:'',replace:null};
 const protectedIds=protectedClanMembers(clan,members);
 // Over-cap rosters keep their members. Recruitment can only replace a reserve seat.
 const seats=members.length>capacity?[...members].sort(compareClanStrength).slice(capacity):members;
 const unprotected=seats.filter(a=>!protectedIds.has(a.id));
 if(!unprotected.length)return{reason:localize("clan-policy.no-unprotected-members-can-be-replaced"),replace:null};
 const pool=unprotected.filter(member=>{
  const memberEpics=ownedEpicCount(member);
  return memberEpics===0||candidateEpics>memberEpics;
 }).sort((a,b)=>compareClanStrength(b,a)||a.id.localeCompare(b.id));
 if(!pool.length)return{reason:localize("clan-policy.no-members-can-be-replaced-under"),replace:null};
 if(candidateEpics)return{reason:'',replace:pool[0]};
 const replace=pool.find(a=>a.level<actor.level||actor.level===MAX_LEVEL&&a.level===MAX_LEVEL&&gearRatingPower(actor)>gearRatingPower(a));
 return replace?{reason:'',replace}:{reason:localize('clan-hiring.no-stronger-candidate'),replace:null};
}
