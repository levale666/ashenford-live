import{applyBotClanAlchemy}from'./necromancy.mjs';
import{masteryClan,masteryGear}from'./mastery.mjs';
import{t as localize}from'./language/index.mjs';
import{commonMarketClosed}from'./market-cleanup.mjs';
import{MAPS}from'./world.mjs';
import{deathWorld}from'./world-survival.mjs';
import{removeInventoryCopies}from'./inventory-counts.mjs';
import{itemFor,itemBaseId,marketItem,freeCount,compareEquipment,bestEquipSlot,uniqueEquipReason,compatibleItem}from'./rules.mjs';
import{epicRecipient,equipOwnedEpics,epicCopies}from'./epic-loot.mjs';
import{marketUpgrade}from'./ui-policy.mjs';
import{compareLevelRank}from'./progression-limits.mjs';
import{actorById}from'./actor-lookup.mjs';
import{contributeClanGold}from'./clan-finance.mjs';
import{recordClanAuction,recordClanDeposit,recordClanGiftChain}from'./clan-ledger.mjs';
import{isClanOfficer}from'./clan-policy.mjs';
import{recordEpicInheritance}from'./epic-history.mjs';
import{journalActor,recordJournalEpics}from'./world-journal.mjs';
import{transferableInstance}from'./market-listings.mjs';

const clanEquipment=item=>!!item?.slot&&!item.starter;
const jewelry=item=>clanEquipment(item)&&['ring','ear','amulet'].includes(item.slot);
export const transferableJewelry=item=>jewelry(item)&&!!item.epic;

export function clanTransferReason(sim,a,id){
 if(!a.alive)return localize("clan-transfer.character-is-unconscious");
 if(!sim.clans.some(c=>c.id===a.clanId))return localize("app.requires-clan-membership");
 const item=itemFor(a,id);
 if(!clanEquipment(item)||!a.isPlayer&&!transferableJewelry(item))return localize("clan-transfer.this-item-cannot-be-transferred-to");
 if(a.type==='necromage'&&!item.epic)return localize("clan-transfer.necromages-cannot-transfer-regular-gear-to");
 return freeCount(a,id)<1?localize("clan-transfer.unequip-the-item-first"):'';
}

function transferRecord(actor,id,at,automatic=!actor.isPlayer){
 const instance=actor.gearInstances?.[id];
 return {item:id,fromActorId:actor.id,fromActorName:actor.name,automatic,at,
  ...(instance?{instance:{...instance}}:{})};
}
function removeCopy(actor,id){
 removeInventoryCopies(actor,id);
 if(actor.inventory[id]>0)return;
 if(actor.pendingListings?.includes(id))actor.pendingListings=actor.pendingListings.filter(item=>item!==id);
}
function addCopy(actor,record){
 actor.inventory[record.item]=(actor.inventory[record.item]||0)+1;
 if(record.instance){
  actor.gearInstances??={};
  actor.gearInstances[record.item]=actor.id===record.fromActorId?{...record.instance}:transferableInstance(record.instance);
 }
}
function itemEntry(sim,record,item){
 return {at:sim.time,item:record.item,baseId:item.baseId||record.item,name:item.name,enchant:item.enchant||0,
  fromActorId:record.fromActorId,fromActorName:record.fromActorName,automatic:record.automatic};
}

function auctionCandidates(sim,clan,record){
 const base=record.instance?.baseId||record.item;
 return epicRecipient({...sim,members:c=>sim.members(c).filter(a=>a.id!==record.fromActorId)},clan,base);
}
function deliverEpic(sim,clan,record,result,fromVault=false){
 const a=result.recipient,i=marketItem(record);
 contributeClanGold(sim,clan,a,result.selection.paid,'auction');
 a.coins=0;if(!a.isPlayer)a.auctionBank=0;a.clanPvpPoints=0;
 addCopy(a,record);
 a.clanOfficerId=clan.id;delete a.clanJuniorOfficerId;if(a===sim.player)masteryClan(sim);
 const entry={...itemEntry(sim,record,i),actorId:a.id,actorName:a.name,...result.selection};
 recordClanAuction(clan,entry,{fromVault});
 clan.lastAuction={...entry,transfer:true};
 recordJournalEpics(sim,[{item:entry.baseId,itemName:entry.name,clanName:clan.name,actor:journalActor(sim,a),
  fromActorName:entry.fromActorName,fromVault,selection:result.selection}]);
 if(record.cascade)(a.clanEpicRewards??={})[itemBaseId(a,record.item)]=clan.id;
 if(!a.isPlayer){
  const slot=bestEquipSlot(a,i);
  if(compareEquipment(i,itemFor(a,a.equipment[slot]))>0)sim.equip(a,record.item,slot);
  equipOwnedEpics(sim,a);applyBotClanAlchemy(sim,a,record.item);a.clanTransferPending=true;
 }
 if(a===sim.player)masteryGear(sim,a);
 sim.emit('clanTransfer',{actor:a,donor:record.fromActorId,clan:clan.id,item:record.item,paid:result.selection.paid});
}

function marketHoldings(actor,listings){
 if(!listings?.length)return actor;
 const owned={...actor,inventory:{...actor.inventory},gearInstances:{...actor.gearInstances}};
 for(const lot of listings){
  owned.inventory[lot.item]=(owned.inventory[lot.item]||0)+1;
  if(lot.instance)owned.gearInstances[lot.item]=lot.instance;
 }
 return owned;
}

function giftSlot(actor,record,item,listings){
 if(actor.type==='necromage'||!compatibleItem(actor,item)||record.instance&&actor.inventory[record.item]>0)return null;
 const slot=bestEquipSlot(actor,item);
 if(compareEquipment(item,itemFor(actor,actor.equipment[slot]))<=0)return null;
 return marketUpgrade(marketHoldings(actor,listings.get(actor.id)),item)?slot:null;
}

export function displacedJewelry(a,slot){
 const worn=a.equipment[slot];
 if(worn||!a.isPlayer)return worn;
 const former=a.recentlyUnequippedJewelry?.[slot];
 const item=itemFor(a,former);
 return jewelry(item)&&!item.epic&&item.slot===slot.replace(/[12]$/,'')&&freeCount(a,former)>0?former:null;
}

function cascadeEquipment(sim,clan,owner,oldId,{sourceEpic,manual=false,classChange=false}={}){
 const firstRecord=transferRecord(owner,oldId,sim.time);
 const members=sim.members(clan).sort(compareLevelRank);
 const listings=new Map();
 for(const lot of sim.market){
  const offers=listings.get(lot.seller)||[];
  offers.push(lot);
  listings.set(lot.seller,offers);
 }
 const transfers=[];
 let record=firstRecord,lastOwner=owner,listing=null;
 for(const recipient of members){
  if(!record)break;
  if(recipient.id===owner.id)continue;
  const item=marketItem(record),slot=giftSlot(recipient,record,item,listings);
  if(!slot)continue;
  const previousId=displacedJewelry(recipient,slot),previousItem=itemFor(recipient,previousId);

  addCopy(recipient,record);
  if(!sim.equip(recipient,record.item,slot)){
   removeCopy(recipient,record.item);
   continue;
  }
  removeCopy(lastOwner,record.item);
  transfers.push({...itemEntry(sim,record,item),actorId:recipient.id,actorName:recipient.name});

  lastOwner=recipient;
  record=clanEquipment(previousItem)&&!previousItem.epic&&freeCount(recipient,previousId)>0?
   transferRecord(recipient,previousId,sim.time,true):null;
 }
 if(manual&&!transfers.length)return {ok:false,reason:localize("clan-transfer.no-eligible-recipient-in-the-clan")};
 if(record){
  const item=marketItem(record);
  const lastStep={...itemEntry(sim,record,item),actorId:lastOwner.id,actorName:lastOwner.name};
  const discarded=classChange&&commonMarketClosed(sim);
  listing={...lastStep,offered:!discarded&&sim.listItem(lastOwner,record.item),discarded};
  if(discarded)removeCopy(lastOwner,record.item);
 }
 recordClanGiftChain(clan,{
  ...itemEntry(sim,firstRecord,marketItem(firstRecord)),sourceEpic,manual,classChange,transfers,listing
 });
 return {ok:true,cascade:true,count:transfers.length,recipient:transfers[0]?.actorId,recipientName:transfers[0]?.actorName};
}

export function redistributeClassGear(sim,clan,owner,id){
 const item=itemFor(owner,id);
 if(!clanEquipment(item)||item.epic||freeCount(owner,id)<1)return;
 return cascadeEquipment(sim,clan,owner,id,{classChange:true});
}

export function cascadeEpicReplacement(sim,clan,owner,oldId,sourceEpic){
 const oldItem=itemFor(owner,oldId);
 if(!jewelry(oldItem)||freeCount(owner,oldId)<1)return;
 if(!oldItem.epic){
  if(owner.type!=='necromage')cascadeEquipment(sim,clan,owner,oldId,{sourceEpic});
 }else if(!owner.isPlayer){
  const displaced=owner.clanDisplacedEpics??=[];
  if(!displaced.includes(oldId))displaced.push(oldId);
  owner.clanTransferPending=true;
 }
}

export function inheritEquipment(sim,clan,owner,members,listings){
 const items=[...Object.entries(owner.inventory).filter(([,count])=>count>0)
  .map(([id,count])=>({record:transferRecord(owner,id,sim.time,true),count})),
  ...listings.map(lot=>({record:{...lot,fromActorId:owner.id,fromActorName:owner.name,automatic:true},count:1}))];
 const usable=items.map(entry=>({...entry,item:marketItem(entry.record)}))
  .filter(({item})=>item?.slot&&!item.starter&&(members.length||item.epic)).sort((a,b)=>compareEquipment(b.item,a.item));
 const transfers=[];
 for(const {record,item,count} of usable){
  const order=item.epic?[...members.filter(actor=>isClanOfficer(actor,clan)),...members.filter(actor=>!isClanOfficer(actor,clan))]:members;
  const entry=itemEntry(sim,record,item);
  for(let copy=0;copy<count;copy++){
   let transferred=false;
   for(const actor of order){
    const base=record.instance?.baseId||record.item;
    if(item.epic&&epicCopies(actor,base)>0)continue;
    if(!compatibleItem(actor,item)||record.instance&&actor.inventory[record.item]>0)continue;
    const slot=bestEquipSlot(actor,item),replaced=actor.equipment[slot];
    if(compareEquipment(item,itemFor(actor,replaced))<=0||!marketUpgrade(actor,item))continue;
    addCopy(actor,record);
    if(!sim.equip(actor,record.item,slot)){removeCopy(actor,record.item);continue;}
    transfers.push({...entry,actorId:actor.id,actorName:actor.name});
    if(item.epic){
     const promoted=!isClanOfficer(actor,clan);
     actor.clanOfficerId=clan.id;delete actor.clanJuniorOfficerId;if(actor===sim.player)masteryClan(sim);
     recordEpicInheritance(sim,clan,entry,actor,1,promoted);
     if(!actor.isPlayer){applyBotClanAlchemy(sim,actor,record.item);actor.clanTransferPending=true;}
     cascadeEpicReplacement(sim,clan,actor,replaced,base);
    }
    transferred=true;break;
   }
   if(!transferred){
    if(item.epic)recordEpicInheritance(sim,clan,entry,null,count-copy);
    break;
   }
  }
 }
 return transfers;
}

export function transferToClan(sim,a,id,{automatic=!a.isPlayer,cascade=false}={}){
 const reason=clanTransferReason(sim,a,id);
 if(reason){a.actionError=reason;return{ok:false,reason};}
 const clan=sim.clans.find(c=>c.id===a.clanId),item=itemFor(a,id);
 a.actionError='';
 if(!item.epic){
  const result=cascadeEquipment(sim,clan,a,id,{manual:true});
  if(!result.ok)a.actionError=result.reason;
  return result;
 }
 const record=transferRecord(a,id,sim.time,automatic),baseId=itemBaseId(a,id);
 if(cascade||a.isPlayer&&!automatic)record.cascade=true;

 const result=auctionCandidates(sim,clan,record);
 removeCopy(a,id);
 if(a.clanEpicRewards?.[baseId]&&!epicCopies(a,baseId))delete a.clanEpicRewards[baseId];
 if(result.recipient)deliverEpic(sim,clan,record,result);
 else{
  clan.itemVault??=[];
  clan.itemVault.push(record);
  recordClanDeposit(clan,record);
  sim.emit('clanTransferStored',{actor:a,clan:clan.id,item:id});
 }
 return {ok:true,recipient:result.recipient?.id||null,recipientName:result.recipient?.name||null,
  stored:!result.recipient,...result.selection};
}

export function transferCityEpicDuplicates(sim,a){
 if(!deathWorld(sim)||!a.alive||a.journey||!a.clanId||!MAPS[a.mapId]?.city)return 0;
 const groups=new Map();
 for(const [id,count] of Object.entries(a.inventory)){
  if(count<=0)continue;
  const item=itemFor(a,id);
  if(!transferableJewelry(item))continue;
  const base=itemBaseId(a,id),group=groups.get(base)||{total:0,free:[]};
  group.total+=count;
  if(freeCount(a,id)>0)group.free.push({id,enchant:item.enchant||0});
  groups.set(base,group);
 }
 let transferred=0;
 for(const {total,free} of groups.values()){
  let surplus=total-1;
  if(surplus<=0)continue;
  free.sort((a,b)=>a.enchant-b.enchant||a.id.localeCompare(b.id));
  for(const {id} of free)while(surplus>0&&freeCount(a,id)>0){
   if(!transferToClan(sim,a,id,{automatic:true}).ok)break;
   surplus--;transferred++;
  }
 }
 return transferred;
}

function isSurplusEpic(a,id){
 const item=itemFor(a,id);
 if(!transferableJewelry(item)||freeCount(a,id)<1)return false;
 const slot=bestEquipSlot(a,item);
 return !!uniqueEquipReason(a,id,slot)||compareEquipment(item,itemFor(a,a.equipment[slot]))<=0;
}

export function transferBotSurplus(sim,a){
 if(a.isPlayer||!a.alive||!a.clanId)return 0;
 const displaced=new Set(a.clanDisplacedEpics);
 delete a.clanDisplacedEpics;
 a.clanTransferPending=false;
 const deathMode=deathWorld(sim),inCity=MAPS[a.mapId]?.city&&!a.journey;
 if(deathMode&&!inCity&&!displaced.size)return 0;
 equipOwnedEpics(sim,a);
 let count=0;
 // In death modes only clan replacements are forwarded outside the existing city duplicate check.
 const items=deathMode?displaced:Object.keys(a.inventory);
 for(const id of items){
  if(!isSurplusEpic(a,id))continue;
  const cascade=displaced.has(id);
  while(freeCount(a,id)>0){
   if(!transferToClan(sim,a,id,{cascade}).ok)break;
   count++;
   if(deathMode)break;
  }
 }
 return count+(deathMode&&inCity?transferCityEpicDuplicates(sim,a):0);
}

export function restoreClanTransfers(sim,saved){
 if(saved.rulesPatch>=85||deathWorld(sim))return;
 for(const actor of sim.allActors){
  if(actor.isPlayer||!actor.clanId)continue;
  if(Object.keys(actor.inventory).some(id=>isSurplusEpic(actor,id)))actor.clanTransferPending=true;
 }
}

export function tickClanTransfers(sim){
 if(sim.time<(sim.transferCheckAt||0))return;
 sim.transferCheckAt=sim.time+5;
 for(const clan of sim.clans){
  for(const record of [...(clan.itemVault||[])]){
   const item=marketItem(record);
   if(!item)continue;
   if(item.epic){
    const result=auctionCandidates(sim,clan,record);
    if(!result.recipient)continue;
    deliverEpic(sim,clan,record,result,true);
   }else{
    // Older saves can still contain an ordinary donation waiting in storage.
    const owner=actorById(sim,record.fromActorId);
    if(!owner)continue;
    addCopy(owner,record);
    sim.listItem(owner,record.item);
   }
   clan.itemVault.splice(clan.itemVault.indexOf(record),1);
  }
 }
 for(const a of sim.allActors)if(!a.isPlayer&&a.clanTransferPending)transferBotSurplus(sim,a);
}
