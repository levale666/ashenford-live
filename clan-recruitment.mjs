import{t as localize}from'./language/index.mjs';
import{MAX_LEVEL}from'./progression-limits.mjs';
import{itemFor}from'./rules.mjs';
import{bestClanSupport,isClanOfficer,protectedClanMembers}from'./clan-policy.mjs';
import{tournamentActionReason}from'./tournament-rules.mjs';

export const EVENT_CLAN_BONUS={spider:.1,crypt:.2,castle:.3,tournament:.4};
export const clanJoinChance=(actor,count,bonus=0)=>Math.min(1,(Number(actor.traits?.clanship)||0)/10+count*.03+bonus);
const hasEpic=actor=>Object.entries(actor.inventory).some(([id,count])=>count>0&&itemFor(actor,id)?.epic);
const MAX_LEVEL_RECRUITMENT_THRESHOLD=10;

function qualifiesByRank(actor,members,replaced){
 const cappedMembers=members.filter(member=>member.level===MAX_LEVEL).length;
 if(cappedMembers>=MAX_LEVEL_RECRUITMENT_THRESHOLD)return actor.level===MAX_LEVEL&&!replaced;
 const size=members.length+(replaced?0:1);
 const higher=members.filter(member=>member!==replaced&&member.level>actor.level).length;
 return higher<Math.ceil(size/4);
}

function paidAdmission(sim,actor,clan,amount,epicPriority,{manual=false}={}){
 if(clan.level<2)return {reason:localize("clan-recruitment.recruitment-is-available-from-clan-level"),replace:null};
 if(amount<actor.level*1000)return {reason:localize("clan-recruitment.bid-is-below-1-000-coins"),replace:null};
 const plan=sim.clanJoinPlan(actor,clan.id,{epicPriority,manual});
 if(plan.reason||manual||epicPriority||qualifiesByRank(actor,sim.members(clan),plan.replace))return plan;
 return {...plan,reason:localize("clan-recruitment.the-candidate-falls-below-the-level")};
}

export function canHireForClan(hero,clan,members){
 return !!(hero.alive&&clan&&hero.clanId===clan.id&&(hero.id===clan.leader||isClanOfficer(hero,clan)||
  bestClanSupport(members,'mage')===hero||bestClanSupport(members,'priestess')===hero));
}

export function clanKickReason(sim,member){
 const hero=sim.player;
 const stopped=tournamentActionReason(sim);
 if(stopped)return stopped;
 if(!hero.alive||!member||member===hero||!hero.clanId||member.clanId!==hero.clanId)return localize("clan-recruitment.you-can-only-remove-other-members");
 const clan=sim.clans.find(c=>c.id===hero.clanId);
 if(!clan)return localize("clan-recruitment.clan-not-found");
 if(clan.leader===hero.id)return '';
 if(!isClanOfficer(hero,clan))return localize("clan-recruitment.only-clan-leaders-and-officers-can");
 if(protectedClanMembers(clan,sim.members(clan)).has(member.id))return localize("clan-recruitment.only-the-leader-can-remove-this");
 return '';
}

export function playerRecruitmentPlan(sim,actor,mode='full'){
 mode=mode==='minimum'?'minimum':'full';
 const hero=sim.player,clan=sim.clans.find(c=>c.id===hero.clanId);
 const bank=clan?.bank||0,cash=hero.coins,available=bank+cash,minimum=(actor?.level||0)*1000;
 const draft={actor,clan,bank,cash,available,minimum,mode,total:mode==='minimum'?minimum+1:available,minimumBid:minimum+1,replace:null,rivals:[],epicPriority:false};
 const blocked=tournamentActionReason(sim);
 if(blocked)return {...draft,reason:blocked};
 if(!canHireForClan(hero,clan,clan?sim.members(clan):[]))return {...draft,reason:localize("clan-recruitment.only-the-leader-officers-and-lead")};
 if(!actor||actor.isPlayer||actor.clanId||!actor.alive||actor.retiredLife||actor.eliminated)return {...draft,reason:localize("clan-recruitment.you-can-only-recruit-a-living")};
 const epicPriority=hasEpic(actor),plan=paidAdmission(sim,actor,clan,available,epicPriority,{manual:true});
 const offers=sim.clanRank().filter(other=>other!==clan).map(other=>{
  const bank=other.bank||0,reason=paidAdmission(sim,actor,other,bank,epicPriority,{manual:true}).reason;
  return {clan:other,bank,reason};
 });
 const highest=offers.reduce((bid,offer)=>offer.reason?bid:Math.max(bid,offer.bank),0);
 const minimumBid=Math.floor(Math.max(minimum,highest))+1,total=mode==='minimum'?minimumBid:available;
 const rivals=offers.map(offer=>({...offer,outbids:!offer.reason&&offer.bank>Math.min(total,available)}));
 let reason=plan.reason;
 if(!reason&&mode==='minimum'&&total>available)reason=localize("clan-recruitment.insufficient-coins-for-the-minimum-winning");
 if(!reason&&highest>total)reason=localize("clan-recruitment.another-clan-has-a-higher-valid");
 const bankContribution=Math.min(bank,total),payment={bankContribution,playerContribution:total-bankContribution};
 return {...draft,...plan,epicPriority,rivals,reason,minimumBid,total,payment};
}

function recruitmentOffer(sim,actor){
 const minimum=actor.level*1000;
 const funded=sim.clans.filter(clan=>clan.level>=2&&clan.bank>=minimum);
 if(!funded.length)return null;
 const epicPriority=hasEpic(actor);
 let best=0,offers=[];
 for(const clan of funded){
  if(clan.bank<best)continue;
  if(!epicPriority&&sim.members(clan).filter(member=>member.level===MAX_LEVEL).length>=MAX_LEVEL_RECRUITMENT_THRESHOLD)continue;
  if(paidAdmission(sim,actor,clan,clan.bank,epicPriority).reason)continue;
  if(clan.bank>best){best=clan.bank;offers=[];}
  offers.push(clan);
 }
 if(!offers.length)return null;
 const clan=offers.length===1?offers[0]:offers[Math.floor(sim.rng()*offers.length)];
 return {clan,epicPriority};
}

export function attemptClanApplication(sim,actor,bonus=0){
 if(actor.isPlayer||actor.clanId||!sim.clans.length)return false;
 if(sim.rng()>=clanJoinChance(actor,sim.clans.length,bonus))return false;
 const offer=recruitmentOffer(sim,actor);
 if(offer)return sim.joinClan(actor,offer.clan.id,{recruitment:true,epicPriority:offer.epicPriority});
 const clan=sim.clans[Math.floor(sim.rng()*sim.clans.length)];
 return sim.joinClan(actor,clan.id);
}
export function eventClanApplications(sim,kind){
 // Freeze the applicants before admissions: a kicked member does not get a
 // second, order-dependent event application in this same pass.
 const applicants=sim.allActors.filter(a=>!a.isPlayer&&!a.clanId);
 for(const actor of applicants)attemptClanApplication(sim,actor,EVENT_CLAN_BONUS[kind]);
}
