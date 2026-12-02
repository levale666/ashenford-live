import{t as localize}from'./language/index.mjs';
import{leaderControls}from'./leader-mode.mjs';
import{finishLateEvent}from'./late-events.mjs';
import{lateMobRespawn}from'./late-event-policy.mjs';
import{participationChance}from'./event-participation.mjs';
import{eventClanApplications}from'./clan-recruitment.mjs';
import{giveEpic}from'./epic-loot.mjs';
import{bossRewardClan,recordAllianceWin,settlePendingAllianceCycle}from'./alliances.mjs';
import{onSpiderStart,onSpiderDeath,endgameRespawn}from'./endgame-event.mjs';
import{ITEMS,itemFor,itemStat}from'./rules.mjs';
import{bossPoint}from'./spawn-policy.mjs';

export const SPIDER_EVENT={map:'spiders',interval:3600,reentry:300,bossReentry:600,participationInterval:300,announcement:120,baseCount:100,jumpers:50,weavers:50};
export const newSpiderEvent=()=>({cycle:0,phase:'waiting',nextAt:3600,startedAt:null,nextParticipationAt:null,bossLockedUntil:0,damage:{},result:null});
export const eventActive=sim=>sim.spiderEvent?.phase==='wave'||sim.spiderEvent?.phase==='boss';
export const spiderLockRemaining=(sim,a)=>eventActive(sim)?Math.max(0,Math.max(a.spiderLockUntil||0,sim.spiderEvent.phase==='boss'&&(a.mapId!=='spiders'||a.journey)?sim.spiderEvent.bossLockedUntil||0:0)-sim.time):0;
export function clearSpiderLocks(sim){for(const a of sim.allActors){if(a.spiderLockUntil&&!a.isPlayer)a.think=0;a.spiderLockUntil=0;}}
export function sealSpiderBoss(sim){const e=sim.spiderEvent;e.bossLockedUntil=sim.time+SPIDER_EVENT.bossReentry;for(const a of sim.allActors)if(a.mapId!=='spiders'||a.journey||spiderLockRemaining(sim,a)>0){a.spiderLockUntil=e.bossLockedUntil;a.think=0;}}
export function spiderEntryReason(sim,a,to){
 if(to!=='spiders')return'';
 const left=spiderLockRemaining(sim,a);
 if(left)return(localize("spider-event.spider-lair-re-entry-in") + " ")+Math.ceil(left)+(" " + localize("app.s"));
 if(!a.isPlayer&&eventActive(sim)&&!eventParticipant(sim,a))return localize("spider-event.spider-event-participation-not-yet-confirmed");
 return'';
}
export const spiderRouteReason=(sim,a,route)=>route?.slice(1).includes('spiders')?spiderEntryReason(sim,a,'spiders'):'';
export function eventParticipant(sim,a){return!a.isPlayer&&eventActive(sim)&&a.spiderParticipation?.cycle===sim.spiderEvent.cycle&&a.spiderParticipation.accepted;}
export function checkSpiderParticipation(sim,a,reason='retry'){
 if(a.isPlayer||!eventActive(sim))return false;
 // Joining is sticky for this event; retries only give declined bots another chance.
 if(eventParticipant(sim,a))return true;
 const chance=participationChance('spider',a);
 a.spiderParticipation={cycle:sim.spiderEvent.cycle,chance,accepted:chance>0&&sim.rng()<chance,checkedAt:sim.time,reason};
 if(leaderControls(sim,a))return a.spiderParticipation.accepted;
 a.think=0;
 if(a.spiderParticipation.accepted&&a.alive&&!spiderEntryReason(sim,a,'spiders')){
  a.destination=null;a.journey=null;a.returnCast=null;a.target=null;a.path=[];a.hiddenFarm=null;a.resting=false;a.townSeat=null;
  if(sim.terrains[a.mapId].city)a.townUntil=Math.min(a.townUntil,sim.time);
 }else if(!a.spiderParticipation.accepted){
  if(a.mapId==='spiders'&&a.alive){a.journey=null;a.destination=null;sim.returnTown(a);}
  else if(a.journey?.route?.slice(1).includes('spiders')||a.destination==='spiders'){a.journey=null;a.destination=null;a.path=[];a.target=null;a.hiddenFarm=null;}
 }
 return a.spiderParticipation.accepted;
}
export function spawnEventMob(sim,type,index){
 const t=sim.terrains.spiders,p=type==='spiderKing'?bossPoint(t):t.nearest(1800+sim.rng()*(t.width-2400),300+sim.rng()*(t.height-600));
 const mob=sim.createMapMob('event_'+sim.spiderEvent.cycle+'_'+type+'_'+index,type,'spiders',p);
 mob.eventCycle=sim.spiderEvent.cycle;sim.allMobs.push(mob);return mob;
}
export function startSpiderEvent(sim){
 finishLateEvent(sim,'timeout');
 settlePendingAllianceCycle(sim);
 onSpiderStart(sim);clearSpiderLocks(sim);
 const e=sim.spiderEvent;e.cycle++;e.phase='wave';e.startedAt=sim.time;e.nextParticipationAt=sim.time+SPIDER_EVENT.participationInterval;e.bossLockedUntil=0;e.damage={};
 eventClanApplications(sim,'spider');
 for(const a of sim.allActors)checkSpiderParticipation(sim,a,'start');
 for(let i=0;i<SPIDER_EVENT.jumpers;i++)spawnEventMob(sim,'jumper',i);
 for(let i=0;i<SPIDER_EVENT.weavers;i++)spawnEventMob(sim,'weaver',i);
 sim.emit('spiderEventStart',{cycle:e.cycle});
}
export function recordBossDamage(sim,source,target,amount){
 if(target.type!=='spiderKing'||source.isMob||!source.clanId||!eventActive(sim))return;
 const id=String(source.clanId);sim.spiderEvent.damage[id]=(sim.spiderEvent.damage[id]||0)+amount;
}
export function finishSpiderEvent(sim,bossMaxHp){
 const e=sim.spiderEvent;if(e.phase!=='boss')return false;
 const {clan,winner,groups}=bossRewardClan(sim,e.damage);
 const allianceId=winner?.faction??null;
 const {recipient,selection}=giveEpic(sim,clan,'beetleKingRing',{allianceId});
 recordAllianceWin(sim,'spider',allianceId);
 e.result={selection,bossMaxHp,at:sim.time,until:sim.time+SPIDER_EVENT.announcement,clanId:clan?.id||null,clanName:clan?.name||null,actorId:recipient?.id||null,actorName:recipient?.name||null,allianceId,damageByAlliance:groups,damage:winner?.damage||0,item:recipient?'beetleKingRing':null};
 e.phase='waiting';e.bossLockedUntil=0;e.nextParticipationAt=null;e.nextAt=sim.time+SPIDER_EVENT.interval;
 clearSpiderLocks(sim);
 sim.allMobs=sim.allMobs.filter(m=>m.mapId!=='spiders'||m.type==='spider');
 for(const m of sim.allMobs.filter(m=>m.mapId==='spiders'))sim.respawnMob(m);
 for(const a of sim.allActors)if(a.spiderParticipation?.cycle===e.cycle&&!leaderControls(sim,a)){a.target=null;a.path=[];if(a.destination==='spiders'){a.destination=null;a.journey=null;}a.think=0;}
 onSpiderDeath(sim);sim.emit('spiderEventEnd',{result:e.result});return true;
}
export function tickSpiderEvent(sim){
 const e=sim.spiderEvent;
 if(e.phase==='waiting'&&!e.suspended){
  if(sim.time>=e.nextAt)startSpiderEvent(sim);
  else if(sim.pauseBeforeEvent&&e.pausedBeforeCycle!==e.cycle+1&&
          !(e.cycle===0&&e.pausedBeforeStart)&&e.nextAt-sim.time<=60){
   e.pausedBeforeCycle=e.cycle+1;
   sim.paused=true;
  }
 }
 if(eventActive(sim)&&sim.time>=(e.nextParticipationAt??(e.startedAt??sim.time)+SPIDER_EVENT.participationInterval)){
  e.nextParticipationAt=sim.time+SPIDER_EVENT.participationInterval;
  for(const a of sim.allActors)if(!a.isPlayer&&!eventParticipant(sim,a))checkSpiderParticipation(sim,a,'retry');
 }
 if(e.phase==='wave'&&!sim.allMobs.some(m=>m.mapId==='spiders'&&m.alive)){
  e.phase='boss';sealSpiderBoss(sim);const boss=spawnEventMob(sim,'spiderKing',0);boss.hp=boss.maxHp;sim.emit('spiderBossSpawn',{mob:boss});
 }
}
export function mobCanRespawn(sim,m){return lateMobRespawn(m)??(endgameRespawn(sim,m)&&(m.mapId!=='spiders'||sim.spiderEvent.phase==='waiting'&&m.type==='spider'));}
