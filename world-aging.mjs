import{masteryClan,masteryLevelRank}from'./mastery.mjs';
import{removeLifeReferences,switchThroneSpectator}from'./world-survival.mjs';
import{inheritEquipment}from'./clan-transfer.mjs';
import{isClanOfficer}from'./clan-policy.mjs';
import{compareLevelRank,MAX_LEVEL}from'./progression-limits.mjs';
import{contributeClanGold,invalidateClanGoldMode,setClanMembership}from'./clan-finance.mjs';
import{recordClanInheritance}from'./clan-ledger.mjs';
import{auctionFunds}from'./wallet.mjs';
import{markEpicDepartures}from'./epic-history.mjs';

const CHECK_INTERVAL=1800;
const nextAgingCheck=time=>(Math.floor(time/CHECK_INTERVAL)+1)*CHECK_INTERVAL;

export function agingDeadline(sim,birth){
 const {aging,agingMinHours,agingMaxHours}=sim.worldSettings;
 if(!aging)return null;
 const min=agingMinHours*60,max=agingMaxHours*60;
 return birth+60*(min+Math.floor(sim.rng()*(max-min+1)));
}

export function restoreAging(sim,saved){
 sim.retiredBots=Number.isSafeInteger(saved.retiredBots)&&saved.retiredBots>=0?saved.retiredBots:0;
 sim.agingCheckAt=sim.worldSettings.aging?(Number.isFinite(saved.agingCheckAt)?saved.agingCheckAt:nextAgingCheck(sim.time)):null;
 if(!sim.worldSettings.aging)return;
 for(const actor of sim.allActors){
  if(!actor.isPlayer&&!Number.isFinite(actor.retireAt))actor.retireAt=agingDeadline(sim,actor.createdAt??sim.time);
 }
}

function seniority(a,b){
 return b.level-a.level||
  (a.level===MAX_LEVEL?0:(a.levelReachedAt??Infinity)-(b.levelReachedAt??Infinity))||
  compareLevelRank(a,b);
}

export function tickAging(sim){
 if(!sim.worldSettings.aging||sim.time<sim.agingCheckAt)return;
 sim.agingCheckAt=nextAgingCheck(sim.time);
 const due=actor=>Number.isFinite(actor?.retireAt)&&actor.retireAt<=sim.time;
 const retire=sim.allActors.filter(actor=>!actor.isPlayer&&due(actor));
 const waiting=sim.pendingRebirths.filter(record=>!due(record.identity));
 sim.retiredBots+=sim.pendingRebirths.length-waiting.length+retire.length;
 sim.pendingRebirths=waiting;
 if(!retire.length)return;

 const departing=new Set(retire),offers=new Map(),heirs=new Map(),clans=new Map(sim.clans.map(clan=>[clan.id,clan]));
 for(const actor of retire)offers.set(actor.id,[]);
 for(const listing of sim.market)offers.get(listing.seller)?.push(listing);
 sim.allActors=sim.allActors.filter(actor=>!departing.has(actor));masteryLevelRank(sim);
 removeLifeReferences(sim,retire);
 markEpicDepartures(sim,retire,'oldAge');
 for(const actor of retire){
  actor.retiredLife=true;actor.alive=false;
  const clan=clans.get(actor.clanId);
  let members=[];
  if(clan){
   if(!heirs.has(clan.id)){
    invalidateClanGoldMode(sim,clan.id);
    heirs.set(clan.id,sim.members(clan).sort(seniority));
   }
   members=heirs.get(clan.id);
   if(clan.leader===actor.id){
    const successor=members.find(member=>isClanOfficer(member,clan))||members[0];
    if(successor){clan.leader=successor.id;masteryClan(sim);}
    else sim.clans=sim.clans.filter(current=>current!==clan);
   }
  }
  const income=members.length?contributeClanGold(sim,clan,actor,auctionFunds(actor),'inheritance'):null;
  const transfers=inheritEquipment(sim,clan,actor,members,offers.get(actor.id));
  if(income){
   recordClanInheritance(clan,{at:sim.time,actorId:actor.id,actorName:actor.name,...income,transfers});
  }
  setClanMembership(actor,null,sim,'retirement');
 }
 if(retire.some(actor=>actor.id===sim.observedId)){
  sim.observedId=null;
  if(sim.player.eliminated)switchThroneSpectator(sim);
 }
}
