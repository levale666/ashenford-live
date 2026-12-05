import{masteryEpic,masteryClan}from'./mastery.mjs';
import{tournamentFormatName}from'./tournament-rules.mjs';
import{ITEMS}from'./rules.mjs';
export const EPIC_ORIGINS={goldStagRing:{boss:'goldStag',mapId:'beetlePit'},betrayedAmulet:{boss:'shadowKing',mapId:'shadowArena'},ellieEarring:{boss:'ellieSue',mapId:'exiles'},beetleKingRing:{boss:'spiderKing',mapId:'spiders'},deadAmulet:{boss:'lichKing',mapId:'crypt'},villainEarring:{boss:'darkQueen',mapId:'castle'},painRing:{boss:'tournament',mapId:'tournamentArena',place:2},lightRing:{boss:'tournament',mapId:'tournamentArena',place:1},painEarring:{boss:'tournament',mapId:'tournamentArena',place:2},lightEarring:{boss:'tournament',mapId:'tournamentArena',place:1}};
const key=e=>[e.item,e.clanId,e.actorId,e.at].join('|');
const departureReasons=new Set(['oldAge','pvp']);
const revisions=new WeakMap();
export const epicHistoryRevision=sim=>revisions.get(sim)||0;
function historyChanged(sim){revisions.set(sim,epicHistoryRevision(sim)+1);}
const isEpic=baseId=>Object.hasOwn(EPIC_ORIGINS,baseId);
const validInheritanceEntry=entry=>!!entry&&Number.isFinite(entry.at)&&entry.at>=0&&isEpic(entry.baseId)&&
 typeof entry.item==='string'&&typeof entry.name==='string'&&Number.isSafeInteger(entry.enchant)&&entry.enchant>=0&&
 Number.isSafeInteger(entry.count)&&entry.count>0&&typeof entry.fromActorId==='string'&&typeof entry.fromActorName==='string'&&
 (entry.clanId===null||Number.isSafeInteger(entry.clanId)&&typeof entry.clanName==='string')&&
 (entry.actorId===null||typeof entry.actorId==='string'&&typeof entry.actorName==='string')&&
 (entry.actorDeparture==null||departureReasons.has(entry.actorDeparture));
export const validEpicInheritance=entries=>Array.isArray(entries)&&entries.every(validInheritanceEntry);

function markDeparture(history,births,reason){
 let changed=false;
 for(const record of history){
  const born=births.get(record.actorId);
  if(!record.actorDeparture&&born!==undefined&&(record.awardedAt??record.at)>=born){record.actorDeparture=reason;changed=true;}
 }
 return changed;
}

export function markEpicDepartures(sim,actors,reason){
 if(!sim.epicHistory.length&&!sim.epicInheritance.length)return;
 const births=new Map(actors.map(actor=>[actor.id,actor.createdAt??0]));
 const awardsChanged=markDeparture(sim.epicHistory,births,reason);
 const inheritanceChanged=markDeparture(sim.epicInheritance,births,reason);
 if(awardsChanged||inheritanceChanged)historyChanged(sim);
}

export function recordEpicInheritance(sim,clan,item,recipient,count,officerPromoted=false){
 if(recipient===sim.player){masteryEpic(sim,recipient,item.baseId||item.item);if(officerPromoted)masteryClan(sim);}
 historyChanged(sim);
 sim.epicInheritance.push({...item,count,clanId:clan?.id??null,clanName:clan?.name??null,
  actorId:recipient?.id??null,actorName:recipient?.name??null,officerPromoted});
}

export function restoreEpicInheritance(sim,saved){
 historyChanged(sim);
 if(Array.isArray(saved.epicInheritance)){
  sim.epicInheritance=saved.epicInheritance.filter(validInheritanceEntry).map(record=>({...record}));
  return;
 }
 sim.epicInheritance=[];
 const retired=new Map();
 // 0.82 did not record which life a reused actor ID belonged to.
 const uniqueLifetimes=sim.worldSettings.mode!=='rebirth'||sim.worldSettings.rebirthIdentity==='new';
 for(const clan of sim.clans)for(const entry of clan.ledger?.entries||[]){
  if(entry.kind!=='inheritance')continue;
  if(uniqueLifetimes)retired.set(entry.actorId,0);
  for(const transfer of entry.transfers||[]){
   const record={...transfer,clanId:clan.id,clanName:clan.name,count:1};
   if(validInheritanceEntry(record))sim.epicInheritance.push(record);
  }
 }
 markDeparture(sim.epicHistory,retired,'oldAge');
 markDeparture(sim.epicInheritance,retired,'oldAge');
}

function append(sim,entry){sim.epicHistory??=[];sim.nextEpicRecord=(sim.nextEpicRecord||0)+1;const record={id:sim.nextEpicRecord,...entry};sim.epicHistory.push(record);return record;}
export function recordEpicAward(sim,clan,item,result,{fromVault=false,tournamentFormat,tournamentCycle,allianceId}={}){
 if(!clan||!EPIC_ORIGINS[item])return null;
 const a=result.recipient;masteryEpic(sim,a,item);
 const pending=fromVault&&sim.epicHistory?.find(e=>e.item===item&&e.clanId===clan.id&&e.status==='vault');
 const tournament=tournamentFormatName(tournamentFormat)?{tournamentFormat,tournamentCycle}:{};
 const record=pending||append(sim,{at:sim.time,item,...EPIC_ORIGINS[item],...tournament,...(allianceId?{allianceId}:{}),clanId:clan.id,clanName:clan.name,fromVault,legacy:false});
 Object.assign(record,{status:a?'awarded':'vault',actorId:a?.id||null,actorName:a?.name||null,awardedAt:a?sim.time:null,paid:result.selection.paid||0,pvpSpent:result.selection.pvpSpent||0,votes:result.selection.votes||0});historyChanged(sim);return record;
}
export function restoreEpicHistory(sim,saved){
 historyChanged(sim);
 sim.epicHistory=[];sim.nextEpicRecord=0;sim.epicHistoryStartedAt=Number.isFinite(saved.epicHistoryStartedAt)?saved.epicHistoryStartedAt:sim.time;
 const tournamentAwards=new Map();
 for(const result of saved.tournament?.history||[]){
  if(!tournamentFormatName(result.format))continue;
  for(const reward of result.rewards||[]){
   tournamentAwards.set([result.at,reward.clanId,reward.item].join('|'),{tournamentFormat:result.format,tournamentCycle:result.cycle});
  }
 }
 if(Array.isArray(saved.epicHistory)){
  for(const e of saved.epicHistory)if(EPIC_ORIGINS[e.item]&&Number.isFinite(e.at)&&e.at>=0)sim.epicHistory.push({...tournamentAwards.get([e.at,e.clanId,e.item].join('|')),...e});
  sim.nextEpicRecord=Number(saved.nextEpicRecord)||0;
  for(const entry of sim.epicHistory)sim.nextEpicRecord=Math.max(sim.nextEpicRecord,Number(entry.id)||0);
  return;
 }
 // Older worlds retained only the last award per clan and latest event results.
 // Recover those facts, never infer recipients from present ownership.
 const seen=new Set(),add=(e,clan)=>{if(!e?.actorId||!ITEMS[e.item]?.epic||!Number.isFinite(e.at)||seen.has(key({...e,clanId:clan.id})))return;seen.add(key({...e,clanId:clan.id}));append(sim,{at:e.at,item:e.item,...EPIC_ORIGINS[e.item],...tournamentAwards.get([e.at,clan.id,e.item].join('|')),clanId:clan.id,clanName:clan.name,actorId:e.actorId,actorName:e.actorName||sim.allActors.find(a=>a.id===e.actorId)?.name||e.actorId,status:'awarded',awardedAt:e.at,paid:e.paid||e.selection?.paid||0,pvpSpent:e.pvpSpent||e.selection?.pvpSpent||0,votes:e.votes||e.selection?.votes||0,legacy:true});};
 for(const c of sim.clans)add(c.lastAuction,c);
 for(const event of [sim.spiderEvent,sim.cryptEvent,sim.castleEvent]){const e=event?.result,c=e&&sim.clans.find(c=>c.id===e.clanId);if(c)add(e,c);}
 sim.epicHistory.sort((a,b)=>a.at-b.at||a.id-b.id);
}
