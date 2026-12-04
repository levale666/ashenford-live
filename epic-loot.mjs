import{applyBotClanAlchemy}from'./necromancy.mjs';
import{masteryClan}from'./mastery.mjs';
import{updateClanRecruitmentStage}from'./clan-policy.mjs';
import{removeInventoryCopies}from'./inventory-counts.mjs';
import{recordEpicAward}from'./epic-history.mjs';
import{ITEMS,itemFor,itemStat,compareEquipment,itemBaseId,compatibleItem,freeCount,bestEquipSlot,epicFamily,gearPower}from'./rules.mjs';
import{auctionFunds}from'./wallet.mjs';
import{contributeClanGold}from'./clan-finance.mjs';
import{auctionWinner}from'./clan-auction.mjs';
import{recordClanAuction,recordClanDeposit}from'./clan-ledger.mjs';
import{journalActor,recordJournalEpics}from'./world-journal.mjs';

const improvedEpics=new Map(Object.entries(ITEMS).filter(([,item])=>item.upgrades).map(([id,item])=>[item.upgrades,id]));

export const epicCopies=(a,baseId)=>Object.entries(a.inventory).reduce((n,[id,count])=>n+(count>0&&(id===baseId||a.gearInstances?.[id]?.baseId===baseId)?count:0),0);
export function epicRecipient(sim,clan,baseId){
 const byRank=(a,b)=>b.level-a.level||(b.xp||0)-(a.xp||0)||a.id.localeCompare(b.id);
 const owns=(a,id)=>epicCopies(a,id)>0||sim.market.some(l=>l.seller===a.id&&(l.instance?.baseId||l.item)===id);
 const improved=improvedEpics.get(baseId);
 const toppedOut=a=>baseId==='painRing'?(owns(a,'beetleKingRing')||owns(a,'goldStagRing'))&&owns(a,'lightRing'):
  baseId==='painEarring'?(owns(a,'villainEarring')||owns(a,'ellieEarring'))&&owns(a,'lightEarring'):false;
 const pool=clan?sim.members(clan).filter(a=>!owns(a,baseId)&&!(improved&&owns(a,improved))&&!toppedOut(a)).sort(byRank):[];
 if(!pool.length)return{recipient:null,selection:{scheme:'clanAuction53',eligible:[],pending:!!clan}};
 const moneyLeader=[...pool].sort((a,b)=>auctionFunds(b)-auctionFunds(a)||byRank(a,b))[0],pvpLeader=[...pool].sort((a,b)=>(b.clanPvpPoints||0)-(a.clanPvpPoints||0)||byRank(a,b))[0];
 const votes=a=>Number(a===moneyLeader)+Number(a===pvpLeader),{recipient,tieBreak}=auctionWinner(sim,moneyLeader,pvpLeader);
 const candidates=pool.map(a=>({id:a.id,name:a.name,level:a.level,funds:auctionFunds(a),
  clanPvpPoints:a.clanPvpPoints||0,pvpPoints:a.pvpPoints||0,gearPower:gearPower(a),votes:votes(a)}));
 return{recipient,selection:{scheme:'clanAuction53',eligible:pool.map(a=>a.id),candidates,moneyLeader:moneyLeader.id,pvpLeader:pvpLeader.id,
  votes:votes(recipient),tieBreak,paid:auctionFunds(recipient),pvpSpent:recipient.clanPvpPoints||0,copiesBefore:0}};
}
export function equipOwnedEpics(sim,a){
 if(a.isPlayer)return;
 const owned=Object.keys(a.inventory).filter(id=>a.inventory[id]>0&&itemFor(a,id)?.epic&&compatibleItem(a,itemFor(a,id))).sort((x,y)=>compareEquipment(itemFor(a,y),itemFor(a,x)));
 const seen=new Set();
 for(const id of owned){
  const i=itemFor(a,id),family=epicFamily(i);
  if(seen.has(family))continue;
  seen.add(family);
  const slot=bestEquipSlot(a,i),old=itemFor(a,a.equipment[slot]);
  if(a.equipment[slot]!==id&&freeCount(a,id)>0&&compareEquipment(i,old)>0)sim.equip(a,id,slot);
 }
}
export function claimPvpEpics(sim,killer,victim){
 const received=[];
 for(const [id,count] of Object.entries(victim.inventory)){
  if(count<=0)continue;
  const item=itemFor(victim,id);
  if(!item?.epic)continue;
  const instance=victim.gearInstances?.[id];
  let receivedId=id;
  if(instance){
   // Live instances normally have globally unique IDs. Preserve both in older saves
   // if the same instance ID already exists in the killer's inventory.
   while(killer.gearInstances?.[receivedId]||killer.inventory[receivedId]>0)receivedId='gear'+(++sim.nextItem);
   (killer.gearInstances??={})[receivedId]={...instance};
  }
  killer.inventory[receivedId]=(killer.inventory[receivedId]||0)+count;
  for(const [slot,worn] of Object.entries(victim.equipment))if(worn===id)delete victim.equipment[slot];
  removeInventoryCopies(victim,id,count);
  received.push({item:receivedId,name:item.name,count});
 }
 if(received.length){
  equipOwnedEpics(sim,killer);
  for(const entry of received)applyBotClanAlchemy(sim,killer,entry.item);
  sim.emit('pvpEpicLoot',{actor:killer,victimId:victim.id,victimName:victim.name,items:received});
 }
 return received;
}

export function giveEpic(sim,clan,baseId,{store=true,journalAwards=null,tournamentFormat,tournamentCycle,allianceId}={}){
 const result=epicRecipient(sim,clan,baseId),a=result.recipient;
 const record=store||a?recordEpicAward(sim,clan,baseId,result,{fromVault:!store,tournamentFormat,tournamentCycle,allianceId}):null;
 const tournament=record?.tournamentFormat?{tournamentFormat:record.tournamentFormat,tournamentCycle:record.tournamentCycle}:{};
 if(a){
  contributeClanGold(sim,clan,a,result.selection.paid,'auction');
  a.coins=0;if(!a.isPlayer)a.auctionBank=0;a.clanPvpPoints=0;
  a.inventory[baseId]=(a.inventory[baseId]||0)+1;
  a.clanOfficerId=clan.id;updateClanRecruitmentStage(sim,clan.id);if(a===sim.player)masteryClan(sim);
  (a.clanEpicRewards??={})[baseId]=clan.id;
  clan.lastAuction={at:sim.time,item:baseId,actorId:a.id,actorName:a.name,...result.selection,...tournament};
  recordClanAuction(clan,clan.lastAuction,{fromVault:!store});
  equipOwnedEpics(sim,a);applyBotClanAlchemy(sim,a,baseId);a.clanTransferPending=true;
  sim.emit('epicAuction',{actor:a,clan:clan.id,item:baseId,paid:result.selection.paid});
 }else if(clan&&store){
  clan.epicVault??={};clan.epicVault[baseId]=(clan.epicVault[baseId]||0)+1;
  recordClanDeposit(clan,{at:sim.time,item:baseId,...tournament});
 }
 if(record){
  const award={item:baseId,clanName:clan.name,actor:journalActor(sim,a),selection:result.selection,fromVault:!store,...tournament};
  if(journalAwards)journalAwards.push(award);
  else recordJournalEpics(sim,[award]);
 }
 return result;
}
export function settleClanVault(sim,clan){if(!clan?.epicVault)return;for(const baseId of Object.keys(clan.epicVault))while(clan.epicVault[baseId]>0){const result=giveEpic(sim,clan,baseId,{store:false});if(!result.recipient)break;if(--clan.epicVault[baseId]===0)delete clan.epicVault[baseId];}}
export function tickClanVaults(sim){if(sim.time<(sim.vaultCheckAt||0))return;sim.vaultCheckAt=sim.time+5;for(const c of sim.clans)settleClanVault(sim,c);}
export function redistributeSurplus(sim){
 for(const a of sim.allActors)if(!a.isPlayer&&a.clanId){const clan=sim.clans.find(c=>c.id===a.clanId);if(!clan)continue;equipOwnedEpics(sim,a);
  for(const baseId of ['beetleKingRing','deadAmulet','villainEarring']){const capacity=ITEMS[baseId].slot==='amulet'?1:2;let surplus=epicCopies(a,baseId)-capacity;
   while(surplus>0){const id=Object.keys(a.inventory).filter(id=>freeCount(a,id)>0&&(id===baseId||a.gearInstances?.[id]?.baseId===baseId)).sort((x,y)=>itemStat(itemFor(a,x))-itemStat(itemFor(a,y)))[0];if(!id)break;
    const {recipient}=epicRecipient(sim,clan,baseId);if(!recipient||recipient===a||epicCopies(recipient,baseId)>=epicCopies(a,baseId))break;
    const instance=a.gearInstances?.[id];removeInventoryCopies(a,id);recipient.inventory[id]=(recipient.inventory[id]||0)+1;if(instance)recipient.gearInstances[id]={...instance};equipOwnedEpics(sim,recipient);surplus--;
   }
  }
 }
}
