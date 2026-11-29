import{restingFor,restLabel}from'./rest-state.mjs';
import{t as localize}from'./language/index.mjs';
import{MAPS,distance}from'./world.mjs';
import{canRest,restBlockReason,restRemaining}from'./rest-policy.mjs';
import{autoHeal,autoClanBuff}from'./support.mjs';
import{SKILLS}from'./rules.mjs';
import{DUNGEON_MAP,sameDungeonInstance}from'./dungeon-rules.mjs';

const SCREEN_RADIUS=1100,REPEAT_RADIUS=55,RALLY_RADIUS=90;
const REST_REASON='leader';
const offsets=new WeakMap();
const sameMapAlly=(leader,actor,mapId=leader.mapId)=>!!leader.clanId&&actor.alive&&!actor.journey&&
 (actor.isPlayer||!actor.dungeonPartyId)&&actor.clanId===leader.clanId&&actor.mapId===mapId;
const leaderGroupMember=(leader,actor)=>leader.mapId===DUNGEON_MAP?
 actor.alive&&!actor.journey&&actor.mapId===DUNGEON_MAP&&sameDungeonInstance(leader,actor):
 sameMapAlly(leader,actor);
export function leaderAvailable(sim){
 const leader=sim.player;
 if(!leader?.alive||sim.isTournamentArena)return false;
 return leader.mapId===DUNGEON_MAP?
  sim.dungeons?.parties?.[leader.dungeonPartyId]?.phase==='active':!!leader.clanId;
}
export const leaderControls=(sim,actor)=>!!(sim.player?.leaderMode&&leaderAvailable(sim)&&leaderGroupMember(sim.player,actor));

export function leaderCityTravelFlags(sim){
 const leader=sim.player;
 if(!leader?.leaderMode||!leaderAvailable(sim)||!MAPS[leader.mapId]?.city)return {count:0,seconds:0};
 let count=0,seconds=0;
 for(const actor of sim.allActors){
  if(actor.isPlayer||!sameMapAlly(leader,actor))continue;
  const remaining=restRemaining(actor,sim.time);
  if(remaining>0){count++;seconds=Math.max(seconds,remaining);}
 }
 return {count,seconds:Math.ceil(seconds)};
}

function clearControl(actor){
 actor.target=null;actor.manualTarget=null;actor.path=[];actor.queuedSkill=null;
}

export function setLeaderControl(sim,enabled){
 const leader=sim.player;
 if(enabled&&!leaderAvailable(sim))return false;
 const wasLeading=leader.leaderMode;
 sim.leaderOrder=null;leader.leaderMode=!!enabled;
 sim.townCrowdsAt=0;
 if(enabled){
  leader.clash=null;
  if(restingFor(leader,'clanMana')){leader.resting=false;leader.restReason='';}
  for(const actor of sim.allActors){
   if(actor.isPlayer||!leaderControls(sim,actor))continue;
   delete actor.leaderRelease;
   actor.clash=null;actor.returnCast=null;actor.destination=null;
   if(actor.townSeat){actor.townSeat=null;actor.resting=false;actor.restReason='';}
   if(!actor.target)actor.path=[];
  }
 }else{
  for(const actor of sim.allActors){
   if(actor.isPlayer||!leaderGroupMember(leader,actor))continue;
   if(wasLeading&&actor.mapId!==DUNGEON_MAP&&!MAPS[actor.mapId]?.city)actor.leaderRelease={mapId:actor.mapId,returnRequested:false};
   if(actor.returnCast?.followLeader)actor.returnCast=null;
   if(restingFor(actor,REST_REASON)){actor.resting=false;actor.restReason='';}
   actor.think=0;
  }
 }
 return leader.leaderMode;
}

export function issueLeaderOrder(sim,x,y){
 const leader=sim.player;
 if(!leaderControls(sim,leader))return false;
 const goal=sim.terrains[leader.mapId].nearest(x,y),previous=sim.leaderOrder;
 const force=previous?.mapId===leader.mapId&&distance(previous,goal)<=REPEAT_RADIUS;
 sim.leaderOrder={...goal,mapId:leader.mapId,force,reached:new WeakSet()};
 return true;
}

const canFollowReturn=(sim,leader,actor)=>!actor.isPlayer&&sameMapAlly(leader,actor)&&!restRemaining(actor,sim.time);

export function returnCastDuration(sim,caster,withFollowers){
 let seconds=SKILLS.returnTown.cast;
 if(!sim.isVisibleMap(caster.mapId))return seconds;
 for(const actor of sim.allActors){
  if(actor===caster||!actor.alive||actor.journey||actor.mapId!==caster.mapId||!sameDungeonInstance(caster,actor))continue;
  if(!actor.returnCast&&!(withFollowers&&canFollowReturn(sim,caster,actor)))continue;
  if((actor.x-caster.x)**2+(actor.y-caster.y)**2>SCREEN_RADIUS**2)continue;
  if(--seconds===1)break;
 }
 return seconds;
}

export function beginLeaderReturn(sim){
 if(!leaderControls(sim,sim.player))return;
 for(const actor of sim.allActors){
  if(!canFollowReturn(sim,sim.player,actor))continue;
  clearControl(actor);
  actor.resting=false;actor.restReason='';actor.moving=false;
  actor.returnCast={...sim.player.returnCast,followLeader:true};
  actor.mode=localize("leader-mode.returning-with-leader");
 }
}
export function tickLeaderReturn(sim,actor){
 if(sim.player.returnCast&&leaderControls(sim,actor)&&!restRemaining(actor,sim.time)){
  actor.returnCast.left=sim.player.returnCast.left;
  return true;
 }
 actor.returnCast=null;
 return false;
}

export function followLeaderTravel(sim,from,to,kind){
 const leader=sim.player;
 if(from===DUNGEON_MAP||!leader.leaderMode||!leader.alive||!leader.clanId)return;
 sim.leaderOrder=null;
 const checksFlag=kind!=='portal'||(MAPS[from]?.city&&!MAPS[to]?.city);
 for(const actor of sim.allActors){
  if(actor.isPlayer||!sameMapAlly(leader,actor,from))continue;
  if(checksFlag&&restRemaining(actor,sim.time)>0)continue;
  const offset=formationOffset(actor);
  if(sim.travel(actor,to,{x:leader.x+offset.x*.5,y:leader.y+offset.y*.5},{deferShop:true,leaderFollower:true})){
   actor.destination=null;actor.think=0;
  }else if(restingFor(actor,REST_REASON)){actor.resting=false;actor.restReason='';actor.think=0;}
 }
}

function onLeaderScreen(sim,actor){
 const view=sim.leaderViewport;
 return view?.mapId===actor.mapId?
  actor.x>=view.left&&actor.x<=view.right&&actor.y>=view.top&&actor.y<=view.bottom:
  distance(actor,sim.player)<=SCREEN_RADIUS;
}

function formationOffset(actor){
 let offset=offsets.get(actor);
 if(!offset){
  let hash=0;
  for(const char of actor.id)hash=(Math.imul(31,hash)+char.charCodeAt(0))>>>0;
  const angle=hash*Math.PI/180,radius=135+(hash%75);
  offset={x:Math.cos(angle)*radius,y:Math.sin(angle)*radius};
  offsets.set(actor,offset);
 }
 return offset;
}

function moveWithLeader(sim,actor,goal,mode,near){
 if(actor.target||actor.queuedSkill)clearControl(actor);
 actor.resting=false;actor.restReason='';actor.mode=mode;
 if(distance(actor,goal)<=near){actor.path=[];return true;}
 const point=sim.terrains[actor.mapId].nearest(goal.x,goal.y);
 const last=actor.path.at(-1);
 if(!last||distance(last,point)>32)actor.path=[point];
 return true;
}

export function leaderBotTurn(sim,actor){
 const leader=sim.player,order=sim.leaderOrder?.mapId===actor.mapId?sim.leaderOrder:null;
 const inDungeon=actor.mapId===DUNGEON_MAP;
 const offset=formationOffset(actor),goal={x:leader.x+offset.x,y:leader.y+offset.y};
 actor.clash=null;actor.returnCast=null;actor.destination=null;
 if(leader.resting){
  if(!onLeaderScreen(sim,actor))return moveWithLeader(sim,actor,leader,localize("leader-mode.following-a-resting-leader"),0);
  clearControl(actor);
  actor.resting=canRest(actor,sim.time);
  actor.restReason=actor.resting?REST_REASON:'';
  actor.mode=actor.resting?restLabel(REST_REASON):restBlockReason(actor,sim.time);
  return true;
 }
 if(leader.returnCast)return moveWithLeader(sim,actor,goal,localize("leader-mode.following-leader"),95);
 if(restingFor(actor,REST_REASON)){actor.resting=false;actor.restReason='';}
 let rally=order&&!order.reached.has(actor);
 if(rally&&distance(actor,order)<=RALLY_RADIUS){
  order.reached.add(actor);rally=false;
  if(order.force){clearControl(actor);actor.mode=localize("leader-mode.gathering-complete");return true;}
 }
 if(rally&&order.force)return moveWithLeader(sim,actor,order,localize("leader-mode.leader-order-rally"),RALLY_RADIUS);

 const assist=(leader.auto||inDungeon&&leader.manualTarget)&&sim.canAttack(actor,leader.target);
 const fighting=sim.canAttack(actor,actor.target)&&(actor.combat>0||actor.attackTime>0)&&onLeaderScreen(sim,actor);
 if(assist||fighting){
  if(assist&&actor.target!==leader.target)sim.targetMob(actor,leader.target);
  if(!inDungeon&&autoHeal(sim,actor))return true;
  if(!inDungeon&&actor.think<=0&&['mage','priestess'].includes(actor.type)){
   autoClanBuff(sim,actor,sim.allActors.filter(other=>leaderControls(sim,other)));
   actor.think=.8;
  }
  actor.mode=assist?localize("leader-mode.assisting-leader"):localize("leader-mode.fighting-near-leader");
  return false;
 }
 if(rally)return moveWithLeader(sim,actor,order,localize("leader-mode.gathering-at-leader-s-marker"),RALLY_RADIUS);
 return moveWithLeader(sim,actor,goal,localize("leader-mode.following-leader"),95);
}

export function leaderStatus(sim,actor){
 if(!actor?.isPlayer||!leaderControls(sim,actor))return '';
 const count=sim.allActors.filter(a=>!a.isPlayer&&leaderControls(sim,a)).length;
 return (localize("leader-mode.leader-mode") + " ")+count+(actor.mapId===DUNGEON_MAP?(" " + localize("leader-mode.fighters-in-room")):(" " + localize("leader-mode.clanmates-on-map")));
}
