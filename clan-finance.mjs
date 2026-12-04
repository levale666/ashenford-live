import{masteryTax,masteryClan,masteryFollowers}from'./mastery.mjs';
import{t as localize}from'./language/index.mjs';
import{invalidateActorMaps}from'./actor-lookup.mjs';
import{clanLedger,recordClanDividend,recordClanRecruitment}from'./clan-ledger.mjs';
import{clearPuppetRole,refreshPuppetClan}from'./necromancy.mjs';
import{compareLevelRank}from'./progression-limits.mjs';
import{clanPvpRate}from'./rewards.mjs';
import{MAPS}from'./world.mjs';
import{recordClanAlert}from'./world-journal.mjs';
import{creditCoins}from'./wallet.mjs';
import{ownedEpicCount,CLAN_LOYALTY_INTERVAL,updateClanRecruitmentStage}from'./clan-policy.mjs';

import{clearOpenClash}from'./open-clan-combat.mjs';

export const CLAN_GOLD_INTERVAL=1800;
const CLAN_BANK_LEVEL=100;
const clanGoldModes=new WeakMap();
const usesWorldGoldMode=sim=>sim.worldSettings.mode==='classic'&&!sim.worldSettings.aging;

export function decayClanRating(sim,previousTime){
 const hours=Math.floor(sim.time/3600)-Math.floor(previousTime/3600);
 if(hours<=0)return;
 const divisor=1.25**hours;
 for(const clan of sim.clans)clan.points=Math.floor(clan.points/divisor);
}

function updateWorldGoldMode(sim){
 if(sim.clanGoldBankOnly||!usesWorldGoldMode(sim))return;
 const characters=sim.allActors.filter(a=>!a.isPlayer||a.level!==1);
 if(characters.length&&characters.every(a=>a.level>=CLAN_BANK_LEVEL))sim.clanGoldBankOnly=true;
}

export function restoreClanGoldRouting(sim,saved){
 clanGoldModes.delete(sim);
 sim.clanGoldBankOnly=usesWorldGoldMode(sim)&&saved===true;
 updateWorldGoldMode(sim);
}

export function invalidateClanGoldMode(sim,id){
 clanGoldModes.get(sim)?.delete(id);
}

export function updateClanGoldLevel(sim,actor,previousLevel){
 if(previousLevel>=CLAN_BANK_LEVEL||actor.level<CLAN_BANK_LEVEL)return;
 invalidateClanGoldMode(sim,actor.clanId);
 updateWorldGoldMode(sim);
}

function sendsGoldToAuction(sim,clan){
 if(sim.clanGoldBankOnly)return true;
 let modes=clanGoldModes.get(sim);
 if(!modes){modes=new Map();clanGoldModes.set(sim,modes);}
 if(!modes.has(clan.id)){
  const members=sim.members(clan);
  modes.set(clan.id,members.length>0&&members.every(a=>a.level>=CLAN_BANK_LEVEL));
 }
 return modes.get(clan.id);
}

export function recordClanPvp(sim,killer,victim,killerLevel=killer.level){
 const losing=sim.clans.find(c=>c.id===victim.clanId),winning=sim.clans.find(c=>c.id===killer.clanId);
 if(!losing||winning===losing)return{points:0,development:0,reason:losing?localize("clan-finance.same-clan"):localize("clan-finance.opponent-has-no-clan")};
 const loss=Math.floor(victim.level/2);
 losing.points=Math.max(0,losing.points-loss);
 losing.currency=Math.max(0,losing.currency-loss);
 if(!winning)return{points:0,development:0,reason:localize("clan-finance.you-have-no-clan")};
 const gain=victim.level*clanPvpRate(killerLevel,sim.terrains?.[victim.mapId]||MAPS[victim.mapId],victim.level);
 winning.points+=gain;winning.currency+=gain;
 killer.clanPvpPoints=(killer.clanPvpPoints||0)+gain;
 return{points:gain,development:gain,reason:''};
}
const CLAN_HISTORY_REASONS=new Set(['founding','join','recruitment','leave','loyalty','replaced','expelled','death','retirement']);
const membershipClan=(sim,id)=>{
 if(id==null)return null;
 const clan=sim.clans.find(candidate=>candidate.id===id);
 return {id,name:clan?.name||(localize("app.clan") + " ")+id};
};
export function validClanHistory(history){
 const clan=value=>value===null||value&&Number.isSafeInteger(value.id)&&typeof value.name==='string';
 return Array.isArray(history)&&history.every(entry=>entry&&Number.isFinite(entry.at)&&entry.at>=0&&
  CLAN_HISTORY_REASONS.has(entry.reason)&&clan(entry.from)&&clan(entry.to)&&(entry.from||entry.to)&&
   (entry.paid==null||entry.reason==='recruitment'&&Number.isFinite(entry.paid)&&entry.paid>=0)&&
   (entry.epicCount==null||Number.isSafeInteger(entry.epicCount)&&entry.epicCount>=0));
}
export function setClanMembership(actor,id,sim,reason){
 if(actor.clanId===id)return;
 if(sim)updateClanRecruitmentStage(sim,actor.clanId);
 invalidateActorMaps(sim);
 const previous=actor.clanId,from=sim?membershipClan(sim,previous):null;
 if(sim){
  const to=membershipClan(sim,id);
   if(from||to)(actor.clanHistory??=[]).push({at:sim.time,from,to,reason,epicCount:ownedEpicCount(actor)});
 }
 actor.clanGoldContributed=0;actor.clanPvpPoints=0;
 delete actor.clanCall;
 if(sim&&actor.isPlayer)for(const member of sim.allActors)delete member.clanCall;
 delete actor.clanEpicRewards;delete actor.clanDisplacedEpics;delete actor.clanTransferPending;delete actor.clanOfficerId;clearOpenClash(actor);actor.clanId=id;
 if(sim&&id!=null)actor.loyaltyAt=sim.time+CLAN_LOYALTY_INTERVAL;
 if(sim){invalidateClanGoldMode(sim,previous);invalidateClanGoldMode(sim,id);}
 if(sim){updateClanRecruitmentStage(sim,previous);updateClanRecruitmentStage(sim,id);}
 if(sim&&actor.type==='necromage'){
  clearPuppetRole(actor);
  delete actor.puppetXpRemainder;
  refreshPuppetClan(sim,previous);
  refreshPuppetClan(sim,id);
 }
 if(from&&reason!=='death'&&reason!=='retirement')recordClanAlert(sim,actor,from);
 if(sim){if(actor===sim.player)masteryClan(sim);else if(actor.clanId===sim.player.clanId)masteryFollowers(sim);}
}
export function contributeClanGold(sim,clan,actor,amount,source){
 const n=Math.max(0,Math.floor(amount)),ledger=clanLedger(clan,sim.time),bankShare=sendsGoldToAuction(sim,clan)?n:Math.floor(n/2);
 ledger[source]+=n;
 ledger.bankIncome+=bankShare;
 clan.bank=(clan.bank||0)+bankShare;
 clan.gold=(clan.gold||0)+n-bankShare;
 actor.clanGoldContributed=(actor.clanGoldContributed||0)+n;
 return {amount:n,bankShare};
}
export function payClanRecruit(clan,actor,at,replaced,recruiter,payment){
 const bank=payment?.bankContribution??(clan.bank||0),cash=payment?.playerContribution??(recruiter?.coins||0),amount=bank+cash;
 recordClanRecruitment(clan,at,actor,amount,replaced,recruiter?{
  recruiterId:recruiter.id,recruiterName:recruiter.name,bankContribution:bank,playerContribution:cash
 }:null);
 clan.bank=(clan.bank||0)-bank;
 if(recruiter)recruiter.coins-=cash;
 creditCoins(actor,amount);
 const membership=actor.clanHistory?.at(-1);
 if(membership?.reason==='recruitment'&&membership.at===at&&membership.to?.id===clan.id)membership.paid=amount;
}
export function farmCoins(sim,actor,gross){
 const clan=sim.clans.find(c=>c.id===actor.clanId),tax=clan?.level>=2?Math.floor(gross/10):0;
 if(tax){contributeClanGold(sim,clan,actor,tax,'tax');masteryTax(sim,actor,tax);}
 creditCoins(actor,gross-tax);
 return{gross,tax,net:gross-tax};
}
export function distributeClanGold(sim){
 for(const clan of sim.clans){
  clan.gold??=0;clan.goldPayAt??=sim.time+CLAN_GOLD_INTERVAL;
  if(sim.time<clan.goldPayAt)continue;
  clan.goldPayAt+=CLAN_GOLD_INTERVAL*(Math.floor((sim.time-clan.goldPayAt)/CLAN_GOLD_INTERVAL)+1);
  if(clan.level<2||clan.gold<=0)continue;
  const ranked=sim.members(clan).sort(compareLevelRank);
  const members=ranked.slice(Math.ceil(ranked.length/2));
  const share=members.length?Math.floor(clan.gold/members.length):0;
  if(!share)continue;
  clanLedger(clan,sim.time);
  for(const a of members)creditCoins(a,share);clan.gold-=share*members.length;
  clan.lastDividendShare=share;
  recordClanDividend(clan,sim.time,share,members);
  sim.emit('clanDividend',{clan:clan.id,share,members:members.map(a=>a.id)});
 }
}
