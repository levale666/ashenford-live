import{t as localize}from'./language/index.mjs';
import{leaderControls}from'./leader-mode.mjs';
import{participationChance}from'./event-participation.mjs';
import{eventClanApplications}from'./clan-recruitment.mjs';
import{MAX_LEVEL}from'./progression-limits.mjs';
import{tournamentPreparationDestination}from'./tournament-rules.mjs';
import{lateDestination}from'./late-events.mjs';
import{lateEntryReason}from'./late-event-policy.mjs';
import{giveEpic}from'./epic-loot.mjs';
import{bossRewardClan,recordAllianceWin}from'./alliances.mjs';
import{eventParticipant,spiderEntryReason}from'./spider-event.mjs';
import{MAPS}from'./world.mjs';
import{castleActive,castleDestination,onLichDeath,finalHuntMap}from'./castle-event.mjs';
import{botFarmAvailable,emptyBotDestination}from'./bot-destination.mjs';
import{MOB_TYPES}from'./rules.mjs';
import{mobHealth}from'./mob-rules.mjs';
import{bossPoint}from'./spawn-policy.mjs';

export const CRYPT_EVENT={map:'crypt',level:60,reentry:300,bossReentry:600,participationInterval:300,announcement:120};
export const newCryptEvent=()=>({cycle:0,phase:'waiting',startedAt:null,nextParticipationAt:null,bossLockedUntil:0,damage:{},result:null});
export const newGhostHunt=()=>({cycle:0,active:false,spawnedAt:null});
export const cryptActive=sim=>['wave','boss'].includes(sim.cryptEvent?.phase);
export const cryptParticipant=(sim,a)=>!a.isPlayer&&cryptActive(sim)&&a.cryptParticipation?.cycle===sim.cryptEvent.cycle&&a.cryptParticipation.accepted;
export const cryptLockRemaining=(sim,a)=>cryptActive(sim)?Math.max(0,Math.max(a.cryptLockUntil||0,sim.cryptEvent.phase==='boss'&&(a.mapId!=='crypt'||a.journey)?sim.cryptEvent.bossLockedUntil||0:0)-sim.time):0;
export function clearCryptLocks(sim){for(const a of sim.allActors){if(a.cryptLockUntil&&!a.isPlayer)a.think=0;a.cryptLockUntil=0;}}
export function cryptEntryReason(sim,a,to){if(to!=='crypt')return'';const left=cryptLockRemaining(sim,a);if(left)return(localize("endgame-event.crypt-entry-opens-in") + " ")+Math.ceil(left)+(" " + localize("app.s"));return!a.isPlayer&&cryptActive(sim)&&!cryptParticipant(sim,a)?localize("endgame-event.crypt-participation-not-yet-confirmed"):'';}
function resetIntent(a){a.destination=null;a.journey=null;a.returnCast=null;a.target=null;a.path=[];a.hiddenFarm=null;a.resting=false;a.townSeat=null;a.think=0;}
export function checkCryptParticipation(sim,a,reason='retry'){
 if(a.isPlayer||!cryptActive(sim))return false;if(cryptParticipant(sim,a))return true;
 const chance=participationChance('crypt',a);
 a.cryptParticipation={cycle:sim.cryptEvent.cycle,chance,accepted:chance>0&&sim.rng()<chance,checkedAt:sim.time,reason};
 if(leaderControls(sim,a))return a.cryptParticipation.accepted;
 const leavingReleasedBot=a.leaderRelease&&a.mapId==='crypt'&&!a.cryptParticipation.accepted;
 if(chance>0&&!leavingReleasedBot){resetIntent(a);if(sim.terrains[a.mapId].city)a.townUntil=Math.min(a.townUntil,sim.time);}
 if(!a.cryptParticipation.accepted&&a.mapId==='crypt'&&a.alive)sim.returnTown(a);
 return a.cryptParticipation.accepted;
}
export function spawnEndgameMob(sim,type,mapId,index,cycle){const t=sim.terrains[mapId],p=type==='lichKing'?bossPoint(t):t.nearest(1500+sim.rng()*(t.width-2200),350+sim.rng()*(t.height-700)),m=sim.createMapMob(mapId+'_'+cycle+'_'+type+'_'+index,type,mapId,p);m.eventCycle=cycle;sim.allMobs.push(m);return m;}
export function clearReflections(sim){sim.ghostHunt.active=false;sim.allMobs=sim.allMobs.filter(m=>m.mapId!=='phantom');for(const a of sim.allActors)if(a.mapId==='phantom'||a.journey?.to==='phantom'||a.destination==='phantom'){a.hiddenFarm=null;a.target=null;a.path=[];a.think=0;if(a.journey?.to==='phantom'||a.destination==='phantom'){a.journey=null;a.destination=null;}}}
export function onSpiderStart(sim){clearReflections(sim);}
export function onSpiderDeath(sim){
 clearReflections(sim);const e=sim.ghostHunt;e.cycle++;e.active=true;e.spawnedAt=sim.time;
 for(let i=0;i<200;i++)spawnEndgameMob(sim,'reflection','phantom',i,e.cycle);
 for(const a of sim.allActors)if(!a.isPlayer&&a.level>=61){resetIntent(a);if(sim.terrains[a.mapId].city)a.townUntil=Math.min(a.townUntil,sim.time);}
 sim.emit('ghostHuntStart',{cycle:e.cycle});
}
export function startCryptEvent(sim){
 const e=sim.cryptEvent;if(cryptActive(sim))return false;clearReflections(sim);clearCryptLocks(sim);e.cycle++;e.phase='wave';e.startedAt=sim.time;e.nextParticipationAt=sim.time+300;e.bossLockedUntil=0;e.damage={};
 sim.spiderEvent.pausedRemaining=Math.max(0,(sim.spiderEvent.nextAt??sim.time)-sim.time);sim.spiderEvent.suspended=true;
 sim.allMobs=sim.allMobs.filter(m=>m.mapId!=='crypt');for(const type of ['deadSoul','risen','kingServant'])for(let i=0;i<(type==='kingServant'?20:50);i++)spawnEndgameMob(sim,type,'crypt',i,e.cycle);
 eventClanApplications(sim,'crypt');
 for(const a of sim.allActors)checkCryptParticipation(sim,a,'start');sim.emit('cryptEventStart',{cycle:e.cycle});return true;
}
export function recordCryptDamage(sim,source,target,amount){if(target.type!=='lichKing'||source.isMob||!source.clanId||!cryptActive(sim))return;const id=String(source.clanId);sim.cryptEvent.damage[id]=(sim.cryptEvent.damage[id]||0)+amount;}
// Apply the smaller wave to existing saves too, retaining deaths and HP fractions.
export function migrateCryptWave(sim){
 const servants=sim.allMobs.filter(m=>m.mapId==='crypt'&&m.type==='kingServant');
 const removed=new Set(sim.cryptEvent.phase==='wave'?servants.slice(20).map(m=>m.id):[]);
 sim.allMobs=sim.allMobs.filter(m=>!removed.has(m.id));
 for(const m of servants)if(!removed.has(m.id)){const hp=mobHealth(MOB_TYPES[m.type],m.level);m.hp=m.alive?hp*Math.max(0,Math.min(1,m.hp/m.maxHp)):0;m.maxHp=hp;}
 for(const a of sim.allActors)if(removed.has(a.hiddenFarm?.mob?.id)){a.hiddenFarm=null;a.think=0;}
}
export function finishCryptEvent(sim,bossMaxHp){
 const e=sim.cryptEvent;if(e.phase!=='boss')return false;
 const {clan,winner,groups}=bossRewardClan(sim,e.damage);
 const allianceId=winner?.faction??null;
 const {recipient,selection}=giveEpic(sim,clan,'deadAmulet',{allianceId});
 recordAllianceWin(sim,'crypt',allianceId);
 e.result={selection,bossMaxHp,at:sim.time,until:sim.time+120,clanId:clan?.id||null,clanName:clan?.name||null,actorId:recipient?.id||null,actorName:recipient?.name||null,allianceId,damageByAlliance:groups,damage:winner?.damage||0,item:recipient?'deadAmulet':null};
 e.phase='waiting';e.nextParticipationAt=null;e.bossLockedUntil=0;clearCryptLocks(sim);sim.spiderEvent.suspended=false;sim.spiderEvent.pausedRemaining=null;sim.spiderEvent.nextAt=sim.time+3600;
 sim.allMobs=sim.allMobs.filter(m=>m.mapId!=='crypt');for(let i=0;i<50;i++)spawnEndgameMob(sim,'deadSoul','crypt',i,'normal'+e.cycle);
 for(const a of sim.allActors)if(a.cryptParticipation?.cycle===e.cycle&&!leaderControls(sim,a)){a.target=null;a.path=[];a.think=0;if(a.destination==='crypt'){a.destination=null;a.journey=null;}}
 onLichDeath(sim);sim.emit('cryptEventEnd',{result:e.result});return true;
}
export function tickEndgame(sim){
 if(castleActive(sim))return;
 if(sim.ghostHunt.active&&!sim.allMobs.some(m=>m.mapId==='phantom'&&m.alive)&&sim.spiderEvent.phase==='waiting'&&!sim.spiderEvent.suspended)startCryptEvent(sim);
 const e=sim.cryptEvent;if(!cryptActive(sim))return;
 if(sim.time>=e.nextParticipationAt){e.nextParticipationAt=sim.time+300;for(const a of sim.allActors)if(!a.isPlayer&&!cryptParticipant(sim,a))checkCryptParticipation(sim,a,'retry');}
 if(e.phase==='wave'&&!sim.allMobs.some(m=>m.mapId==='crypt'&&m.alive)){
  e.phase='boss';e.bossLockedUntil=sim.time+600;for(const a of sim.allActors)if(a.mapId!=='crypt'||a.journey||cryptLockRemaining(sim,a)>0){a.cryptLockUntil=e.bossLockedUntil;a.think=0;}
  const mob=spawnEndgameMob(sim,'lichKing','crypt',0,e.cycle);sim.emit('cryptBossSpawn',{mob});
 }
}
export const finiteMap=sim=>sim.ghostHunt.active;
export const endgameRespawn=(sim,m)=>m.temporary||m.chainPending||m.mapId==='castle'?false:m.mapId==='phantom'||m.type==='darkFaun'?false:m.mapId==='crypt'?( !cryptActive(sim)&&m.type==='deadSoul'):true;
// A locked participant stages on the PvP lake until entry is available.
export function eventBotDestination(sim,a){
 if(a.isPlayer)return null;
 const preparation=tournamentPreparationDestination(sim,a);if(preparation)return preparation;
 const late=lateDestination(sim,a);if(late)return late;
 const final=castleDestination(sim,a);if(final&&botFarmAvailable(sim,final))return final;
 if(cryptActive(sim)&&(cryptParticipant(sim,a)||a.level>=60))return cryptParticipant(sim,a)&&!cryptEntryReason(sim,a,'crypt')?'crypt':'lakes';
 if(a.level>=61&&botFarmAvailable(sim,'phantom'))return'phantom';
 if(eventParticipant(sim,a)&&!spiderEntryReason(sim,a,'spiders'))return'spiders';
 if(a.level>=91&&sim.castleEvent.phase==='wave'&&botFarmAvailable(sim,'castle'))return'castle';
 return null;
}
export function endgameDestination(sim,a){
 if(a.isPlayer)return null;
 const event=eventBotDestination(sim,a);if(event)return event;
 if(a.level>=MAX_LEVEL||lateEntryReason(sim,a,'exiles'))return 'mines';
 if(emptyBotDestination(sim,a))return finalHuntMap(sim,a)||(a.level>=71?'crypt':a.level>=61?'lakes':'stones');
 const to=a.journey?.to||a.destination||a.mapId;
 if(!a.returnCast&&!MAPS[to]?.city&&(a.level>100&&!['mines','exiles','ashes'].includes(to)||a.level>=80&&a.level<=100&&['mines','exiles','ashes'].includes(to)))return finalHuntMap(sim,a);
 return null;
}
export function routeEndgameBot(sim,a){
 const decision=a.mapDecision;
 if(decision?.puppetMasterId){
  // Older saves can carry a journey chosen by the master's farming map.
  const destination=a.journey?.to||a.destination;
  if(!a.returnCast&&destination===decision.mapId&&endgameDestination(sim,a)!==destination)resetIntent(a);
  a.mapDecision=null;
 }
 if(!a.isPlayer&&a.journey&&!botFarmAvailable(sim,a.journey.to)){resetIntent(a);}
 if(a.leaderRelease&&a.returnCast)return false;
 const to=endgameDestination(sim,a);
 if(a.leaderRelease?.returnRequested){
  if(to!==a.mapId)return true;
  a.leaderRelease.returnRequested=false;
 }
 if(!to||a.mapId===to||sim.terrains[a.mapId].city&&sim.time<a.townUntil)return false;
 if(a.journey?.to===to)return false;
 if(a.destination!==to){if(!a.leaderRelease)resetIntent(a);sim.routeTo(a,to);}return true;
}
