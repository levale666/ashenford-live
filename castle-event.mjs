import{t as localize}from'./language/index.mjs';
import{leaderControls}from'./leader-mode.mjs';
import{participationChance}from'./event-participation.mjs';
import{eventClanApplications}from'./clan-recruitment.mjs';
import{MAX_LEVEL}from'./progression-limits.mjs';
import{prepareTournament}from'./tournament-event.mjs';
import{giveEpic}from'./epic-loot.mjs';
import{bossRewardClan,recordAllianceWin}from'./alliances.mjs';
import{stats}from'./rules.mjs';
import{botFarmAvailable}from'./bot-destination.mjs';
import{bossPoint}from'./spawn-policy.mjs';
import{resetExileLevels}from'./final-mobs.mjs';
export const CASTLE_EVENT={count:211,participationInterval:300,chance:.7,breathInterval:60,breathFraction:.25,announcement:120,reentry:600};
export const newCastleEvent=()=>({cycle:0,phase:'empty',waveAt:null,clearedAt:null,startedAt:null,nextParticipationAt:null,nextBreathAt:null,ashesUnlocked:false,damage:{},result:null});
export const castleActive=sim=>sim.castleEvent?.phase==='boss';
export const castleLockRemaining=(sim,a)=>castleActive(sim)?Math.max(0,(a.castleLockUntil||0)-sim.time):0;
export function castleEntryReason(sim,a,to){
 if(to!=='castle')return'';
 const left=castleLockRemaining(sim,a);
 return left>0?(localize("castle-event.bride-s-castle-re-entry-in") + " ")+Math.ceil(left)+(" " + localize("app.s")):'';
}
export function clearCastleLocks(sim){for(const a of sim.allActors)delete a.castleLockUntil;}
export const castleParticipant=(sim,a)=>!a.isPlayer&&castleActive(sim)&&a.castleParticipation?.cycle===sim.castleEvent.cycle&&a.castleParticipation.accepted;
const resetIntent=a=>{a.destination=null;a.journey=null;a.returnCast=null;a.target=null;a.path=[];a.hiddenFarm=null;a.resting=false;a.townSeat=null;a.think=0;};
function spawn(sim,type,index){const t=sim.terrains.castle,p=type==='darkQueen'?bossPoint(t):t.nearest(1600+sim.rng()*(t.width-2200),350+sim.rng()*(t.height-700)),m=sim.createMapMob('castle_'+sim.castleEvent.cycle+'_'+type+'_'+index,type,'castle',p);sim.allMobs.push(m);return m;}
export function checkCastleParticipation(sim,a,reason='retry'){
 if(a.isPlayer||!castleActive(sim))return false;if(castleParticipant(sim,a))return true;
 const chance=participationChance('castle',a);
 a.castleParticipation={cycle:sim.castleEvent.cycle,chance,accepted:chance>0&&sim.rng()<chance,checkedAt:sim.time,reason};
 if(a.castleParticipation.accepted&&!leaderControls(sim,a)){resetIntent(a);if(sim.terrains[a.mapId].city)a.townUntil=Math.min(a.townUntil,sim.time);}
 return a.castleParticipation.accepted;
}
export function onLichDeath(sim){
 const e=sim.castleEvent;
 if(e.phase==='armed'){
  clearCastleLocks(sim);
  e.phase='boss';e.startedAt=sim.time;e.damage={};e.nextParticipationAt=sim.time+300;e.nextBreathAt=sim.time+60;
  sim.spiderEvent.suspended=true;sim.spiderEvent.pausedRemaining=3600;
  sim.allMobs=sim.allMobs.filter(m=>m.mapId!=='castle');const boss=spawn(sim,'darkQueen',0);
  eventClanApplications(sim,'castle');
  for(const a of sim.allActors)checkCastleParticipation(sim,a,'start');sim.emit('castleBossSpawn',{mob:boss});return;
 }
 if(castleActive(sim))return;
 e.cycle++;e.phase='wave';e.waveAt=sim.time;e.clearedAt=null;
 sim.allMobs=sim.allMobs.filter(m=>m.mapId!=='castle');
 for(const[type,count]of[['succubus',100],['darkNun',50],['darkAttendant',50],['hornedDemon',10],['dragonRider',1]])for(let i=0;i<count;i++)spawn(sim,type,i);
 for(const a of sim.allActors)if(a.mapId==='castle'){a.target=null;a.path=[];a.hiddenFarm=null;a.think=0;}
 sim.emit('castleWaveSpawn',{count:211});
}
export function recordCastleDamage(sim,source,target,amount){if(target.type!=='darkQueen'||source.isMob||!source.clanId||!castleActive(sim))return;const id=String(source.clanId);sim.castleEvent.damage[id]=(sim.castleEvent.damage[id]||0)+amount;}
export function finishCastleEvent(sim,bossMaxHp){
 const e=sim.castleEvent;if(!castleActive(sim))return false;
 const {clan,winner,groups}=bossRewardClan(sim,e.damage);
 const allianceId=winner?.faction??null;
 const {recipient,selection}=giveEpic(sim,clan,'villainEarring',{allianceId});
 recordAllianceWin(sim,'castle',allianceId);
 e.result={selection,bossMaxHp,at:sim.time,until:sim.time+120,clanId:clan?.id||null,clanName:clan?.name||null,actorId:recipient?.id||null,actorName:recipient?.name||null,allianceId,damageByAlliance:groups,damage:winner?.damage||0,item:recipient?'villainEarring':null};
 e.phase='empty';e.ashesUnlocked=true;e.nextParticipationAt=null;e.nextBreathAt=null;clearCastleLocks(sim);
 sim.spiderEvent.suspended=false;sim.spiderEvent.pausedRemaining=null;sim.spiderEvent.nextAt=sim.time+3600;
 sim.allMobs=sim.allMobs.filter(m=>m.mapId!=='castle');resetExileLevels(sim);
 for(const a of sim.allActors)if(a.mapId==='castle'||a.destination==='castle'){resetIntent(a);}
 prepareTournament(sim);sim.emit('castleEventEnd',{result:e.result});return true;
}
export function tickCastleEvent(sim){
 const e=sim.castleEvent;
 if(e.phase==='wave'&&!sim.allMobs.some(m=>m.mapId==='castle'&&m.alive)){e.phase='armed';e.clearedAt=sim.time;for(const a of sim.allActors)if(a.mapId==='castle'){a.hiddenFarm=null;a.target=null;a.path=[];a.think=0;}sim.emit('castleArmed',{});}
 if(!castleActive(sim))return;
 if(sim.time>=e.nextParticipationAt){e.nextParticipationAt=sim.time+300;for(const a of sim.allActors)if(!a.isPlayer&&!castleParticipant(sim,a))checkCastleParticipation(sim,a);}
 if(sim.time>=e.nextBreathAt){e.nextBreathAt=sim.time+60;const boss=sim.allMobs.find(m=>m.type==='darkQueen'&&m.alive);if(boss){for(const a of sim.allActors)if(a.alive&&!a.journey&&a.mapId==='castle')sim.hit(boss,a,stats(a).maxHp*.25,a.generation,1,true,sim.time,{darkBreath:true});sim.emit('darkBreath',{mob:boss});}}
}
export const castleDestination=(sim,a)=>castleParticipant(sim,a)&&!castleLockRemaining(sim,a)?'castle':null;
export function finalHuntMap(sim,a){
 if(a.level>=91&&sim.castleEvent.phase==='wave'&&botFarmAvailable(sim,'castle'))return'castle';
 if(a.level>=MAX_LEVEL)return a.finalFarmChoice='mines';
 if(a.level>100){
  const choices=['mines','exiles',...(sim.castleEvent.ashesUnlocked&&!castleLockRemaining(sim,a)?['ashes']:[])];
  const chosen=[a.journey?.to,a.destination,a.mapId,a.finalFarmChoice].find(id=>choices.includes(id));
  return a.finalFarmChoice=chosen||choices[Math.min(choices.length-1,Math.floor(sim.rng()*choices.length))];
 }
 return a.level>=80?'demons':null;
}
