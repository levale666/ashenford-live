import{CLASSES,ITEMS}from'./rules.mjs';
import{ownedEpicCount}from'./clan-policy.mjs';

export const WORLD_MILESTONES=[20,40,60,80,100,140,150];
export const WORLD_LEADER_INTERVAL=1800;
export const WORLD_PVE_DELAY=10;

const number=value=>Number.isFinite(value)&&value>=0;
const text=value=>typeof value==='string';
const knownLoyalty=value=>Number.isSafeInteger(value)&&value>=1&&value<=10;
const loyaltyOf=actor=>knownLoyalty(actor?.traits?.loyalty)?actor.traits.loyalty:null;
const levels=values=>Array.isArray(values)&&values.every(value=>WORLD_MILESTONES.includes(value));
const actorRecord=actor=>actor&&text(actor.id)&&text(actor.name)&&Object.hasOwn(CLASSES,actor.type)&&Number.isSafeInteger(actor.level)&&actor.level>0&&
 (actor.clanName==null||text(actor.clanName))&&
 (actor.epicCount==null||Number.isSafeInteger(actor.epicCount)&&actor.epicCount>=0);

export function validWorldJournal(journal){
 if(!journal||!levels(journal.firstLevels)||!journal.firstClasses||typeof journal.firstClasses!=='object'||Array.isArray(journal.firstClasses)||!number(journal.nextLeadersAt)||
  !(journal.nextPveAt==null||number(journal.nextPveAt))||!Array.isArray(journal.entries))return false;
 if(!Object.entries(journal.firstClasses).every(([type,values])=>Object.hasOwn(CLASSES,type)&&levels(values)))return false;
 return journal.entries.every(entry=>{
  if(!entry||!number(entry.at))return false;
  if(entry.kind==='level')return (entry.scope==='world'||entry.scope==='class')&&actorRecord(entry.actor);
  if(entry.kind==='leader')return (entry.ranking==='pvp'||entry.ranking==='pve')&&number(entry.score)&&actorRecord(entry.actor);
  if(entry.kind==='clanAlchemy')return actorRecord(entry.actor)&&(Number.isInteger(entry.enchant)&&entry.enchant>=1&&entry.enchant<=5)&&Number.isSafeInteger(entry.count)&&entry.count>0;
  if(entry.kind==='dungeonGather')return text(entry.clanName)&&Number.isSafeInteger(entry.count)&&entry.count>0;
  if(entry.kind==='clanAlert')return actorRecord(entry.actor)&&(entry.leftClan===null||text(entry.leftClan))&&
   [entry.epicDeparture,entry.keyDeparture].every(value=>value==null||typeof value==='boolean')&&
   (entry.loyalty==null||knownLoyalty(entry.loyalty))&&
   typeof entry.free==='boolean'&&(entry.free||text(entry.leftClan))&&(entry.top===null||
    entry.free&&Number.isSafeInteger(entry.top?.rank)&&Number.isSafeInteger(entry.top.limit)&&entry.top.rank>0&&entry.top.rank<=entry.top.limit);
  return entry.kind==='epics'&&Array.isArray(entry.awards)&&entry.awards.length>0&&entry.awards.every(award=>
   award&&ITEMS[award.item]?.epic&&text(award.clanName)&&(award.actor==null||actorRecord(award.actor)));
 });
}

export function newWorldJournal(time=0){
 return {firstLevels:[],firstClasses:{},entries:[],nextLeadersAt:(Math.floor(time/WORLD_LEADER_INTERVAL)+1)*WORLD_LEADER_INTERVAL,nextPveAt:null};
}

export function restoreWorldJournal(saved,actors,time){
 if(validWorldJournal(saved)){
  const journal=structuredClone(saved);
  const oldAlerts=journal.entries.filter(entry=>entry.kind==='clanAlert'&&entry.loyalty===undefined);
  if(oldAlerts.length){
   const byId=new Map(actors.map(actor=>[actor.id,actor]));
   for(const entry of oldAlerts)entry.loyalty=loyaltyOf(byId.get(entry.actor.id));
  }
  return journal;
 }
 const journal=newWorldJournal(time);
 // Existing saves can identify which milestones were reached, but not the first character to reach them.
 for(const actor of actors){
  if(!CLASSES[actor.type])continue;
  const profession=journal.firstClasses[actor.type]??=[];
  for(const level of WORLD_MILESTONES){
   if(level>actor.level)break;
   if(!journal.firstLevels.includes(level))journal.firstLevels.push(level);
   if(!profession.includes(level))profession.push(level);
  }
 }
 return journal;
}

export function journalActor(sim,actor){
 if(!actor)return null;
 const clan=sim.clans.find(c=>c.id===actor.clanId);
 return {id:actor.id,name:actor.name,type:actor.type,gender:actor.gender,level:actor.level,clanName:clan?.name??null,epicCount:ownedEpicCount(actor)};
}

export function recordClanAlert(sim,actor,from=null){
 const alerts=sim.journalAlerts;
 if(!alerts||actor.isPlayer||actor.retiredLife||actor.eliminated)return;
 const ownDeparture=!!from&&from.id===sim.player.clanId;
 const epicDeparture=!!(ownDeparture&&alerts.epicDeparture&&ownedEpicCount(actor)>0);
 const keySetting={mage:'keyDepartureMage',bard:'keyDepartureBard',priestess:'keyDepartureCleric'}[actor.type];
 const keyDeparture=!!(ownDeparture&&alerts.keyDeparture&&keySetting&&alerts[keySetting]!==false);
 const byDepartureLevel=alerts.clanDeparture&&actor.level>alerts.clanDepartureLevel;
 const leftClan=ownDeparture&&(byDepartureLevel||epicDeparture||keyDeparture)?from.name:null;
 const available=actor.alive&&!actor.clanId;
 const byLevel=available&&alerts.freeRecruit&&actor.level>=(alerts.freeRecruitLevel??sim.player.level);
 const rank=available&&alerts.topRecruit?sim.playerRank('level').indexOf(actor)+1:0;
 const top=rank>0&&rank<=alerts.topRecruitLimit?{rank,limit:alerts.topRecruitLimit}:null;
 if(!leftClan&&!byLevel&&!top)return;
 sim.worldJournal.entries.push({kind:'clanAlert',at:sim.time,actor:journalActor(sim,actor),loyalty:loyaltyOf(actor),leftClan,free:!!(byLevel||top),top,
  ...(epicDeparture&&{epicDeparture:true}),...(keyDeparture&&{keyDeparture:true})});
 if(alerts.pauseOnTrigger)sim.paused=true;
}

export function recordLevelMilestone(sim,actor){
 const journal=sim.worldJournal;
 if(!journal||!WORLD_MILESTONES.includes(actor.level))return;
 const profession=journal.firstClasses[actor.type]??=[];
 const firstWorld=!journal.firstLevels.includes(actor.level),firstClass=!profession.includes(actor.level);
 if(!firstWorld&&!firstClass)return;
 const entry={kind:'level',at:sim.time,actor:journalActor(sim,actor)};
 if(firstWorld){journal.firstLevels.push(actor.level);journal.entries.push({...entry,scope:'world'});}
 if(firstClass){profession.push(actor.level);journal.entries.push({...entry,scope:'class'});}
}

export function recordJournalEpics(sim,awards,tournament=false){
 if(awards.length&&sim.worldJournal)sim.worldJournal.entries.push({kind:'epics',at:sim.time,tournament,awards});
}

export function recordClanAlchemy(sim,learner,enchant,count){
 sim.worldJournal.entries.push({kind:'clanAlchemy',at:sim.time,actor:journalActor(sim,learner),enchant,count});
}

export function recordDungeonGathering(sim,clan,count){
 sim.worldJournal.entries.push({kind:'dungeonGather',at:sim.time,clanName:clan.name,count});
}

function recordLeader(sim,ranking){
 const key=ranking==='pvp'?'pvpPoints':'mobKills';
 let best=null,score=0;
 for(const actor of sim.allActors){
  const value=actor[key]||0;
  if(!best||value>score||value===score&&actor.id.localeCompare(best.id)<0){best=actor;score=value;}
 }
 if(best)sim.worldJournal.entries.push({kind:'leader',at:sim.time,ranking,score,actor:journalActor(sim,best)});
}

export function tickWorldJournal(sim){
 const journal=sim.worldJournal;
 if(journal.nextPveAt!=null&&sim.time>=journal.nextPveAt){
  recordLeader(sim,'pve');journal.nextPveAt=null;
 }
 if(sim.time>=journal.nextLeadersAt){
  recordLeader(sim,'pvp');
  journal.nextLeadersAt+=WORLD_LEADER_INTERVAL*(Math.floor((sim.time-journal.nextLeadersAt)/WORLD_LEADER_INTERVAL)+1);
  journal.nextPveAt=sim.time+WORLD_PVE_DELAY;
 }
}
