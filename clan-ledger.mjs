import{marketItem}from'./rules.mjs';

export function clanLedger(clan,at){
 const ledger=clan.ledger??={startedAt:at,openingGold:clan.gold||0,tax:0,auction:0,paid:0,entries:[]};
 ledger.event??=0;
 ledger.openingBank??=clan.bank||0;
 ledger.bankIncome??=0;
 ledger.recruitmentPaid??=0;
 ledger.enhancementsPaid??=0;
 ledger.juniorOfficerUpkeep??=0;
 ledger.inheritance??=0;
 return ledger;
}

export function recordClanAuction(clan,entry,{fromVault=false}={}){
 const {at,item,baseId,name,enchant,fromActorId,fromActorName,automatic,actorId,actorName,paid,pvpSpent,votes,tieBreak,moneyLeader,pvpLeader,candidates,tournamentFormat,tournamentCycle}=entry;
 clanLedger(clan,at).entries.push({kind:'auction',at,item,baseId,name,enchant,fromActorId,fromActorName,automatic,actorId,actorName,paid,pvpSpent,votes,tieBreak,moneyLeader,pvpLeader,candidates,tournamentFormat,tournamentCycle,fromVault});
}

export function recordClanDeposit(clan,record){
 const {at,item,fromActorId,fromActorName,automatic,tournamentFormat,tournamentCycle}=record,gear=marketItem(record);
 clanLedger(clan,at).entries.push({kind:'deposit',at,item,baseId:gear?.baseId||item,name:gear?.name,fromActorId,fromActorName,automatic,tournamentFormat,tournamentCycle});
}

export function recordClanGiftChain(clan,entry){
 clanLedger(clan,entry.at).entries.push({kind:'giftChain',...entry});
}

export function recordClanInheritance(clan,entry){
 if(entry.amount||entry.transfers.length)clanLedger(clan,entry.at).entries.push({kind:'inheritance',...entry});
}

export function recordClanDividend(clan,at,share,members){
 const ledger=clanLedger(clan,at),amount=share*members.length;
 ledger.paid+=amount;
 ledger.entries.push({kind:'dividend',at,share,amount,members:members.map(({id,name})=>({id,name})),balance:clan.gold});
}

export function recordClanRecruitment(clan,at,actor,amount,replaced,contributions=null){
 const ledger=clanLedger(clan,at);
 ledger.recruitmentPaid+=contributions?.bankContribution??amount;
 ledger.entries.push({kind:'recruitment',at,amount,actorId:actor.id,actorName:actor.name,level:actor.level,
  replacedId:replaced?.id??null,replacedName:replaced?.name??null,...contributions});
}

export function restoreClanLedgers(sim){
 const legacy=sim.clans.filter(clan=>!clan.ledger);
 if(!legacy.length)return;
 const byClan=new Map();
 for(const entry of sim.epicHistory){
  if(!byClan.has(entry.clanId))byClan.set(entry.clanId,[]);
  byClan.get(entry.clanId).push(entry);
 }
 for(const clan of legacy){
  const ledger=clanLedger(clan,sim.time);
  ledger.partialHistory=true;
  for(const entry of clan.transferHistory||[])recordClanAuction(clan,entry);
  for(const entry of clan.itemVault||[])recordClanDeposit(clan,entry);
  const last=clan.lastAuction;
  for(const award of byClan.get(clan.id)||[]){
   const {item,actorId,awardedAt,at}=award;
   if(award.status==='vault'||award.fromVault||awardedAt>at)recordClanDeposit(clan,{at,item});
   if(award.status==='awarded'){
    const match=last&&!last.transfer&&last.item===item&&last.actorId===actorId&&last.at===(awardedAt??at);
    recordClanAuction(clan,match?last:{...award,at:awardedAt??at},{fromVault:!!award.fromVault||awardedAt>at});
   }
  }
  if(last?.actorId&&last.item&&Number.isFinite(last.at)&&!ledger.entries.some(e=>e.kind==='auction'&&e.item===last.item&&e.actorId===last.actorId&&e.at===last.at)){
   recordClanAuction(clan,last);
  }
  for(const entry of ledger.entries)entry.recovered=true;
  ledger.entries.sort((a,b)=>a.at-b.at);
 }
}
