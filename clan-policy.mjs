import{t as localize}from'./language/index.mjs';
import{MAX_LEVEL,compareLevelRank}from'./progression-limits.mjs';
import{itemFor}from'./rules.mjs';

export const CLAN_JOIN_INTERVAL=900,CLAN_LOYALTY_INTERVAL=3600,BOT_SPAWN_INTERVAL=60,MAX_CLANS=10,BOT_POPULATION_LIMIT=400;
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
export function clanRecruitmentStage(clan,members){
 const saved=[1,2,3].includes(clan.recruitmentStage)?clan.recruitmentStage:1;
 if(saved===3)return saved;
 const late=members.length>=clanCapacity(clan.level)&&members.every(a=>a.level===MAX_LEVEL||a.id===clan.leader||isClanOfficer(a,clan));
 const detected=late?3:members.filter(a=>a.level===MAX_LEVEL).length>=10?2:1;
 return clan.recruitmentStage=Math.max(saved,detected);
}
export function updateClanRecruitmentStage(sim,id){
 const clan=sim.clans.find(c=>c.id===id);
 if(clan)return clanRecruitmentStage(clan,sim.members(clan));
}
export function clanAdmission(actor,clan,members,{epicPriority=false,manual=false}={}){
 const capacity=clanCapacity(clan.level),stage=clanRecruitmentStage(clan,members),candidateEpics=ownedEpicCount(actor);
 epicPriority=epicPriority||candidateEpics>0;
 if(!manual&&!epicPriority&&stage>=2&&actor.level!==MAX_LEVEL)return{reason:localize('clan-stages.level150-required'),replace:null};
 if(members.length<capacity)return{reason:'',replace:null};
 if(!manual&&!epicPriority&&stage===3)return{reason:localize('clan-stages.epic-replacement-only'),replace:null};
 const protectedIds=protectedClanMembers(clan,members);
 // Over-cap rosters keep their members. Recruitment can only replace a reserve seat.
 const seats=members.length>capacity?[...members].sort(compareLevelRank).slice(capacity):members;
 const unprotected=seats.filter(a=>!protectedIds.has(a.id));
 if(!unprotected.length)return{reason:localize("clan-policy.no-unprotected-members-can-be-replaced"),replace:null};
 const pool=unprotected.filter(member=>{
  const memberEpics=ownedEpicCount(member);
  return memberEpics===0||candidateEpics>memberEpics;
 }).sort((a,b)=>a.level-b.level||(a.level===MAX_LEVEL?compareLevelRank(b,a):
  (a.xp||0)-(b.xp||0)||a.id.localeCompare(b.id)));
 if(!pool.length)return{reason:localize("clan-policy.no-members-can-be-replaced-under"),replace:null};
 if(epicPriority)return{reason:'',replace:pool[0]};
 if(manual){
  const replace=pool.find(a=>a.level<=actor.level);
  return replace?{reason:'',replace}:{reason:localize("clan-policy.clan-full-the-candidate-is-below"),replace:null};
 }
 const replace=pool.find(a=>a.level<actor.level);
 return replace?{reason:'',replace}:{reason:localize("clan-policy.clan-full-the-candidate-must-be"),replace:null};
}
