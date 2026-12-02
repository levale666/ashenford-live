import{masteryBoss}from'./mastery.mjs';
import{closestTown,MAPS,distance}from'./world.mjs';
import{bossPoint}from'./spawn-policy.mjs';
import{participationChance}from'./event-participation.mjs';
import{actorById}from'./actor-lookup.mjs';
import{giveEpic}from'./epic-loot.mjs';
import{bossRewardClan,settlePendingAllianceCycle}from'./alliances.mjs';
import{contributeClanGold}from'./clan-finance.mjs';
import{mobAttack}from'./mob-rules.mjs';
import{MOB_TYPES,ghostFormActive}from'./rules.mjs';
import{setMobLevel}from'./final-mobs.mjs';
import{changeBuffs}from'./actor-effects.mjs';
import{rollDebuff}from'./debuffs.mjs';
import{LATE_EVENTS,ELLIE_WOUND,isEllieMap,lateEvent,lateEventMap,lateGatherDestination}from'./late-event-policy.mjs';
import{townArrivalByLevel}from'./town-idle.mjs';
import{leaderControls}from'./leader-mode.mjs';

export const GOLD_EGG_DURATION = 600;
export const LATE_RETRY = 180;
export const SHADOW_DEPLOYMENT = [
 [.5,.5],[.25,.25],[.75,.25],[.25,.75],[.75,.75],
 [.06,.08],[.94,.08],[.06,.92],[.94,.92]
];

export const newLateEvents = () => ({completedTournaments:0,lastTournament:null,nextEvent:0,run:0,event:null,lastResult:null});
const actorPresent=a=>a.alive&&!a.retiredLife&&!a.awaitingClass&&!a.eliminated;
const onMap=(a,map)=>actorPresent(a)&&a.mapId===map&&!a.journey;
const clearIntent=a=>Object.assign(a,{target:null,manualTarget:null,destination:null,path:[],clash:null,returnCast:null,journey:null,hiddenFarm:null,selfDefense:null,queuedSkill:null,think:0});

export function lateEventsProgress(sim){
 const {completedTournaments,lastTournament,nextEvent,run,lastResult}=sim.lateEvents;
 return {completedTournaments,lastTournament,nextEvent,run,lastResult};
}

export function restoreLateEvents(sim,saved,{keepIntent=false}={}){
 sim.lateEvents={...newLateEvents(),...structuredClone(saved||{})};
 const event=lateEvent(sim),active=isEllieMap(sim,'exiles');
 setExilesPvP(sim,active);
 for(const a of sim.allActors){
  if(!active){delete a.ellieLockUntil;delete a.ellieWoundUntil;}
  if(!event)delete a.lateParticipation;
  else if(!keepIntent)prioritizeLateGather(sim,a);
 }
 if(event?.phase==='giantEgg'){
  const spider=sim.spiderEvent;
  if(!spider.suspended&&spider.phase==='waiting'&&sim.time>=spider.nextAt)finishLateEvent(sim,'timeout');
  else startGoldBoss(sim);
 }
}

function setExilesPvP(sim,active){
 Object.assign(sim.terrains.exiles,{pvp:active,range:active?'110+ · PvP':MAPS.exiles.range});
}

function addMob(sim,type,map,point,level){
 const e=lateEvent(sim);
 const m=sim.createMapMob('late_'+e.run+'_'+type+'_'+(++e.spawned),type,map,point);
 if(level!==undefined)setMobLevel(m,level);
 m.lateRun=e.run;
 sim.allMobs.push(m);
 return m;
}

function placeWave(sim,type,map,count,level){
 const t=sim.terrains[map],columns=count===10?5:10,rows=count/columns;
 for(let i=0;i<count;i++){
  const x=(i%columns+.2+sim.rng()*.6)*t.width/columns;
  const y=(Math.floor(i/columns)+.2+sim.rng()*.6)*t.height/rows;
  addMob(sim,type,map,t.nearest(x,y),level);
 }
}

function removeEventMobs(sim,map){
 sim.allMobs=sim.allMobs.filter(m=>m.mapId!==map);
 sim.projectiles=sim.projectiles.filter(p=>p.mapId!==map);
}

function resetMapActors(sim,map,{evacuate=false,departImmediately=false}={}){
 const town=evacuate&&closestTown(MAPS,map);
 let arrivalIndex=0;
 for(const a of sim.allActors){
  const inside=a.mapId===map;
  if(!inside&&a.destination!==map&&!a.journey?.route?.includes(map)&&a.journey?.to!==map)continue;
  clearIntent(a);
  a.contributors.clear();
  a.generation++;
  if(inside&&evacuate){
   if(departImmediately&&!a.isPlayer&&actorPresent(a)){
    const {mapId,...point}=townArrivalByLevel(sim,a,arrivalIndex++);
    if(sim.travel(a,mapId,point,{eventTransfer:true,deferShop:true}))a.townUntil=sim.time;
   }else sim.travel(a,town,undefined,{eventTransfer:true,deferShop:true});
  }
  if(evacuate){
   for(const key of ['lastFarmMap','autonomyMap','finalFarmChoice'])if(a[key]===map)a[key]=null;
  }
 }
}

function captureExiles(sim){
 // Recreate the normal population from its last committed state when the event ends.
 return sim.allMobs.filter(m=>m.mapId==='exiles').map(({navigation,unreachableTargets,...m})=>({
  ...m,target:null,taunt:null,path:[],contributors:[],lastSimAt:sim.time
 }));
}

function prioritizeLateGather(sim,a){
 const map=lateGatherDestination(sim,a);
 if(!map||leaderControls(sim,a)||a.journey?.to===map)return;
 if(a.mapId===map&&!a.journey&&!a.destination&&!a.returnCast)return;
 clearIntent(a);
 a.resting=false;a.restReason='';a.townSeat=null;
 if(MAPS[a.mapId]?.city)a.townUntil=Math.min(a.townUntil??sim.time,sim.time);
}

export function checkLateParticipation(sim,a,e=lateEvent(sim)){
 if(!e||!['shadowWave','ellie'].includes(e.phase)||!actorPresent(a)||a.isPlayer||
    a.lateParticipation?.run===e.run&&a.lateParticipation.accepted)return;
 const chance=participationChance(e.kind,a);
 const accepted=chance>0&&sim.rng()<chance;
 a.lateParticipation={run:e.run,accepted};
 if(accepted)prioritizeLateGather(sim,a);
}

export function onCompletedLateTournament(sim,cycle,winner,runnerUp){
 const state=sim.lateEvents;
 if(winner==null||runnerUp==null||state.lastTournament!==null&&cycle<=state.lastTournament)return;
 state.lastTournament=cycle;
 if(++state.completedTournaments%2!==0)return;
 const spec=LATE_EVENTS[state.nextEvent];
 state.nextEvent=(state.nextEvent+1)%LATE_EVENTS.length;
 if(spec.id==='ellie')settlePendingAllianceCycle(sim);
 const event=state.event={
  kind:spec.id,run:++state.run,phase:spec.id==='gold'?'eggs':spec.id==='shadow'?'shadowWave':'ellie',
  startedAt:sim.time,eggEndsAt:spec.id==='gold'?sim.time+GOLD_EGG_DURATION:null,
  nextParticipationAt:sim.time+LATE_RETRY,spawned:0,kills:0,remaining:spec.id==='shadow'?100:0,damage:{}
 };
 if(spec.id==='gold')placeWave(sim,'goldEgg',spec.map,100);
 if(spec.id==='shadow')placeWave(sim,'shadowGuard',spec.map,100);
 if(spec.id==='ellie'){
  event.exileReserve=captureExiles(sim);
  removeEventMobs(sim,spec.map);
  resetMapActors(sim,spec.map);
  setExilesPvP(sim,true);
  placeWave(sim,'exileMan',spec.map,10,150);
  placeWave(sim,'exileWoman',spec.map,10,150);
  spawnBoss(sim,'ellieSue',spec.map);
 }
 for(const actor of sim.allActors)checkLateParticipation(sim,actor,event);
 sim.emit('lateEventStart',{event});
}

export function lateDestination(sim,a){
 const e=lateEvent(sim);
 if(!e||a.isPlayer)return null;
 if(e.phase==='eggs')return a.level>=150?'beetlePit':null;
 if(e.phase==='goldStag')return a.clanId&&(a.level>=150||a.mapId==='beetlePit')?'beetlePit':null;
 const gather=lateGatherDestination(sim,a);
 if(gather)return gather;
 if(a.mapId==='shadowArena'&&(e.phase==='lastClan'||e.phase==='shadowKing'))return a.mapId;
 return null;
}

function spawnBoss(sim,type,map){
 const e=lateEvent(sim),mob=addMob(sim,type,map,bossPoint(sim.terrains[map]));
 e.bossMaxHp=mob.maxHp;
 sim.emit('lateBossSpawn',{event:e,mob});
 return mob;
}

function moveParticipant(sim,a,map,point){
 const pendingShop=a.tournamentTownVisit;
 if(sim.travel(a,map,point,{eventTransfer:true})){
  a.destination=null;a.think=0;a.tournamentTownVisit=false;
  if(pendingShop)a.enchantJob=null;
 }
}

function startGoldBoss(sim){
 const map='beetlePit',center=bossPoint(sim.terrains[map]);
 removeEventMobs(sim,map);
 resetMapActors(sim,map);
 const e=lateEvent(sim);
 e.phase='goldStag';
 spawnBoss(sim,'goldStag',map);
 const clans=new Set(sim.clans.map(clan=>clan.id));
 for(const a of sim.allActors)if(actorPresent(a)&&clans.has(a.clanId)){
  const angle=sim.rng()*Math.PI*2,r=100+sim.rng()*330;
  moveParticipant(sim,a,map,{x:center.x+Math.cos(angle)*r,y:center.y+Math.sin(angle)*r});
 }
}

function deployShadowClans(sim){
 const e=lateEvent(sim),t=sim.terrains.shadowArena;
 e.phase='lastClan';
 const ranks=sim.clanRank().slice(0,9);
 e.roster=ranks.map((clan,index)=>({clanId:clan.id,name:clan.name,rank:index+1}));
 const positions=new Map(ranks.map((clan,index)=>[clan.id,SHADOW_DEPLOYMENT[index]]));
 for(const a of sim.allActors){
  const group=positions.get(a.clanId);
  if(!group||!actorPresent(a))continue;
  const [x,y]=group;
  moveParticipant(sim,a,'shadowArena',{x:x*t.width+(sim.rng()-.5)*250,y:y*t.height+(sim.rng()-.5)*250});
 }
 removeEventMobs(sim,'shadowApproach');
 resetMapActors(sim,'shadowApproach',{evacuate:true});
 sim.emit('lateShadowBattle',{event:e});
}

function aliveShadowClans(sim){
 return new Set(sim.allActors.filter(a=>onMap(a,'shadowArena')&&a.clanId).map(a=>a.clanId));
}

export function tickLateEvents(sim){
 const e=lateEvent(sim);
 if(!e)return;
 if(e.phase==='eggs'&&sim.time>=e.eggEndsAt){startGoldBoss(sim);return;}
 if(e.phase==='shadowWave'&&e.remaining===0)deployShadowClans(sim);
 if(e.phase==='lastClan'||e.phase==='shadowKing'){
  const survivors=aliveShadowClans(sim);
  if(!survivors.size){finishLateEvent(sim,'eliminated');return;}
  if(e.phase==='lastClan'&&survivors.size===1){
   [e.winnerClanId]=survivors;
   e.phase='shadowKing';
   spawnBoss(sim,'shadowKing','shadowArena');
  }
 }
 if((e.phase==='shadowWave'||e.phase==='ellie')&&sim.time>=e.nextParticipationAt){
  e.nextParticipationAt=sim.time+LATE_RETRY;
  for(const a of sim.allActors)checkLateParticipation(sim,a,e);
 }
}

export function lateArenaEnemy(sim,a){
 let best=null,closest=Infinity;
 for(const b of sim.allActors){
  if(!sim.canAttack(a,b))continue;
  const d=(a.x-b.x)**2+(a.y-b.y)**2;
  if(d<closest){best=b;closest=d;}
 }
 return best;
}

export function recordLateDamage(sim,source,target,amount){
 const e=lateEvent(sim);
 if(!e||source.isMob||amount<=0||target.lateRun!==e.run)return;
 if(target.type==='ellieSue'&&!e.ellieEngaged){
  e.ellieEngaged=true;
  for(const m of sim.allMobs)if(m.mapId==='exiles'&&m.type!=='ellieSue'){m.target=null;m.path=[];}
 }
 if(source.clanId&&['goldStag','shadowKing','ellieSue'].includes(target.type)){
  e.damage[source.clanId]=(e.damage[source.clanId]||0)+amount;
 }
}

export function awardEggCoins(sim,actor,amount){
 const clan=sim.clans.find(c=>c.id===actor.clanId);
 if(clan&&amount>0)contributeClanGold(sim,clan,actor,amount,'event');
}

export function onLateMobDeath(sim,m){
 const e=lateEvent(sim);
 if(!e||m.lateRun!==e.run)return;
 switch(m.type){
  case 'goldEgg':
   {
    const beetle=addMob(sim,'goldHatchling',m.mapId,{x:m.x,y:m.y});
    beetle.temporary=true;
    m.successor=beetle.id;
   }
   break;
  case 'goldHatchling':
   e.kills++;
   break;
  case 'shadowGuard':
   e.remaining=Math.max(0,e.remaining-1);
   break;
  case 'goldStag':
  case 'shadowKing':
  case 'ellieSue':
   finishLateEvent(sim,'defeated');
   break;
 }
}

export function onLateActorDeath(sim,a){
 if(isEllieMap(sim,a.mapId))a.ellieLockUntil=sim.time+300;
}

function scoresByClan(sim,damage){
 return sim.clans.filter(c=>damage[c.id]>0).map(c=>({clanId:c.id,name:c.name,damage:damage[c.id]}))
  .sort((a,b)=>b.damage-a.damage||a.clanId-b.clanId);
}

export function finishLateEvent(sim,reason){
 const e=lateEvent(sim);
 if(!e)return;
 if(e.kind==='shadow'&&reason==='defeated'&&!aliveShadowClans(sim).has(e.winnerClanId))reason='eliminated';
 const map=lateEventMap(e),spec=LATE_EVENTS.find(s=>s.id===e.kind);
 const factionResult=e.kind==='ellie'&&reason==='defeated'?bossRewardClan(sim,e.damage):null;
 const scores=factionResult?.groups??scoresByClan(sim,e.damage);
 const winnerId=e.kind==='shadow'?e.winnerClanId:scores[0]?.clanId;
 const clan=reason==='defeated'&&(factionResult?factionResult.clan:sim.clans.find(c=>c.id===winnerId));
 // A second lethal projectile may still be in flight. Only this call can award the epic.
 sim.lateEvents.event=null;
 const result={kind:e.kind,run:e.run,reason,at:sim.time,bossMaxHp:e.bossMaxHp??null,kills:e.kills,
  scores,clanId:clan?.id??null,clanName:clan?.name??null,recipientId:null,recipientName:null,reward:clan?spec.reward:null};
 if(clan){
  const {recipient}=giveEpic(sim,clan,spec.reward,{allianceId:factionResult?.winner?.faction});
  result.recipientId=recipient?.id??null;result.recipientName=recipient?.name??null;
 }
 if(clan)masteryBoss(sim,{gold:'goldStag',shadow:'shadowKing',ellie:'ellieSue'}[e.kind],map,clan.id,factionResult?.winner?.faction);
 sim.lateEvents.lastResult=result;
 removeEventMobs(sim,map);
 if(e.kind==='ellie'){
  setExilesPvP(sim,false);
  for(const m of e.exileReserve||[])sim.allMobs.push({...m,lastSimAt:sim.time,contributors:new Map()});
  resetMapActors(sim,map);
 }else{
  const departImmediately=e.kind==='gold'&&reason==='defeated';
  if(departImmediately&&sim.player.mapId===map){
   sim.player.auto=false;
   sim.setAutonomy(false);
   sim.player.lastGoldReturnRun=e.run;
  }
  resetMapActors(sim,map,{evacuate:true,departImmediately});
 }
 for(const a of sim.allActors){
  if(a.lateParticipation?.run===e.run)delete a.lateParticipation;
  if(e.kind==='ellie'){delete a.ellieLockUntil;delete a.ellieWoundUntil;}
 }
 sim.emit('lateEventEnd',{result});
}

function hitFromMob(sim,m,target,period){
 m.cooldown=period;
 m.attackTime=m.attackDuration;
 m.dir=(target.y>=m.y?0:2)+(target.x<m.x?1:0);
 return sim.hit(m,target,mobAttack(MOB_TYPES[m.type],m.level),target.generation);
}

const ELLIE_RANGE=720;
export function lateMobTurn(sim,m,dt){
 if(MOB_TYPES[m.type].passive){
  m.target=null;m.path=[];m.moving=false;
  return true;
 }
 if(m.mapId!=='exiles')return false;
 const e=lateEvent(sim);
 if(e?.phase!=='ellie')return false;
 if(m.type==='ellieSue'){
  m.target=null;m.taunt=null;m.path=[];m.moving=false;
  if(m.cooldown>0)return true;
  const nearby=sim.allActors.filter(a=>onMap(a,m.mapId)&&distance(a,m)<=ELLIE_RANGE);
  if(!nearby.length){m.cooldown=.5;return true;}
  const target=nearby[Math.floor(sim.rng()*nearby.length)],step=(e.ellieStep??0)%3;
  e.ellieStep=(step+1)%3;
  hitFromMob(sim,m,target,5);
  if(!target.alive||ghostFormActive(target,sim.time))return true;
  if(step===0)changeBuffs(target,()=>{target.buffs={};});
  if(step===1&&rollDebuff(sim,m,target,ELLIE_WOUND,30))target.ellieWoundUntil=sim.time+60;
  if(step===2){
   e.ellieMark={id:target.id,generation:target.generation};
   e.ellieEngaged=true;
  }
  return true;
 }
 if(!e.ellieEngaged)return false;
 const mark=e.ellieMark,marked=mark&&actorById(sim,mark.id,a=>a.generation===mark.generation&&onMap(a,'exiles'));
 if(marked)m.target=marked;
 else if(!sim.canAttack(m,m.target)){
  const targets=sim.allActors.filter(a=>onMap(a,'exiles'));
  m.target=targets.length?targets[Math.floor(sim.rng()*targets.length)]:null;
 }
 m.returningHome=false;m.taunt=null;
 if(m.stunned>0||!m.target){m.moving=false;return true;}
 if(sim.chase(m,m.target,52)){if(m.cooldown<=0)hitFromMob(sim,m,m.target,1.6);}
 else sim.move(m,dt,30);
 return true;
}
