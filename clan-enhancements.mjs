import{t}from'./language/index.mjs';
import{canHireForClan}from'./clan-recruitment.mjs';
import{clanLedger}from'./clan-ledger.mjs';
import{dungeonFloorOf}from'./dungeon-rules.mjs';
import{CLAN_ENHANCEMENTS,clanEnhancementRank,clanEnhancementsUnlocked,clanEnhancementCost,automaticClanEnhancements,validClanEnhancements}from'./clan-enhancement-rules.mjs';
export * from './clan-enhancement-rules.mjs';

function state(clan){return clan.enhancements??={unlocked:false,automatic:true,ranks:{}};}
export function unlockClanEnhancements(sim,clanId){
 const clan=sim.clans.find(c=>c.id===clanId);
 if(clan)state(clan).unlocked=true;
}
export function restoreClanEnhancements(sim){
 for(const clan of sim.clans){
  if(!validClanEnhancements(clan.enhancements))delete clan.enhancements;
  state(clan);
 }
 // Installing the patch in the middle of a cycle must not spend the bank immediately.
 const e=sim.spiderEvent;
 if(e&&e.enhancementPurchaseFor==null&&sim.time>=e.nextAt-3000)e.enhancementPurchaseFor=e.nextAt;
}
export const canManageClanEnhancements=(sim,clan)=>!!clan&&canHireForClan(sim.player,clan,sim.members(clan));
export function setAutomaticClanEnhancements(sim,clan,enabled){
 if(!clanEnhancementsUnlocked(clan)||!canManageClanEnhancements(sim,clan))return false;
 state(clan).automatic=!!enabled;return true;
}
export function automaticClanEnhancementCap(sim,clan,id){
 if(id!=='skipRoom')return CLAN_ENHANCEMENTS[id]?.cap??0;
 return sim.members(clan).reduce((floor,a)=>a.retiredLife||a.eliminated?floor:Math.max(floor,dungeonFloorOf(a)),1)+2;
}
export function clanEnhancementOffer(sim,clan,id,{automatic=false,source='bank'}={}){
 const spec=CLAN_ENHANCEMENTS[id],rank=clanEnhancementRank(clan,id),cost=spec?clanEnhancementCost(clan,id):0;
 const personal=!automatic&&source==='player';
 const reason=!spec||!['bank','player'].includes(source)?t('clan-enhancements.unknown'):!clanEnhancementsUnlocked(clan)?t('clan-enhancements.locked'):
  !automatic&&!canManageClanEnhancements(sim,clan)?t('clan-enhancements.read-only'):
  !automatic&&automaticClanEnhancements(clan)?t('clan-enhancements.disable-auto'):
  rank>=(automatic?automaticClanEnhancementCap(sim,clan,id):spec.cap)?t('app.maximum-rank'):
  !Number.isSafeInteger(cost)||(personal?sim.player.coins:clan.bank||0)<cost?t(personal?'clan-enhancements.insufficient-player':'clan-enhancements.insufficient-bank'):'';
 return {id,rank,cost,reason};
}
export function buyClanEnhancement(sim,clan,id,{automatic=false,source='bank'}={}){
 const offer=clanEnhancementOffer(sim,clan,id,{automatic,source});
 if(offer.reason)return {ok:false,...offer};
 const ledger=clanLedger(clan,sim.time);
 const personal=!automatic&&source==='player';
 if(personal)sim.player.coins-=offer.cost;
 else clan.bank-=offer.cost;
 state(clan).ranks[id]=offer.rank+1;
 const total=personal?'enhancementsPersonalPaid':'enhancementsPaid';
 ledger[total]=(ledger[total]||0)+offer.cost;
 ledger.entries.push({kind:'enhancement',at:sim.time,id,rank:offer.rank+1,cost:offer.cost,automatic,
  paymentSource:personal?'player':'bank',...(personal&&{payerId:sim.player.id,payerName:sim.player.name})});
 return {ok:true,...offer,rank:offer.rank+1};
}
export function buyAutomaticClanEnhancements(sim){
 for(const clan of sim.clans){
  if(!clanEnhancementsUnlocked(clan)||!automaticClanEnhancements(clan))continue;
  const caps=Object.fromEntries(Object.keys(CLAN_ENHANCEMENTS).map(id=>[id,automaticClanEnhancementCap(sim,clan,id)]));
  for(;;){
   const choices=Object.keys(CLAN_ENHANCEMENTS).filter(id=>clanEnhancementRank(clan,id)<caps[id]);
   if(!choices.length)break;
   const id=choices[Math.min(choices.length-1,Math.floor(sim.rng()*choices.length))];
   // Keep buying the selected enhancement. Only reaching its cap permits a new roll.
   while(clanEnhancementRank(clan,id)<caps[id]){
    if(!buyClanEnhancement(sim,clan,id,{automatic:true}).ok)break;
   }
   // An unaffordable next rank ends this clan's cycle, even if others are cheaper.
   if(clanEnhancementRank(clan,id)<caps[id])break;
  }
 }
}
export function tickClanEnhancementPurchases(sim){
 const e=sim.spiderEvent;
 if(!e||e.phase!=='waiting'||e.suspended||sim.time<e.nextAt-3000||e.enhancementPurchaseFor===e.nextAt)return;
 e.enhancementPurchaseFor=e.nextAt;
 buyAutomaticClanEnhancements(sim);
}
