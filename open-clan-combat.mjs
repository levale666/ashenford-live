import{restingFor,restLabel}from'./rest-state.mjs';
import{t as localize}from'./language/index.mjs';
import{leaderControls}from'./leader-mode.mjs';
import{actorById,actorLookupScope}from'./actor-lookup.mjs';
import{manualPvpTarget}from'./combat-intent.mjs';
import{clashSummary}from'./map-presentation.mjs';
import{canRest,restBlockReason,PVP_REST_DELAY}from'./rest-policy.mjs';
import{autoHeal,autoClanBuff}from'./support.mjs';
import{MAPS}from'./world.mjs';

const SCREEN=1100,CLUSTER=380,REFRESH=.5;
const REST_REASON='clanMana';
const cache=new WeakMap(),opponentCache=new WeakMap();
const distanceSquared=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const nearby=(a,b,radius=SCREEN)=>distanceSquared(a,b)<=radius**2;

export const openClanMap=(sim,mapId)=>!sim.isTournamentArena&&!!(sim.terrains?.[mapId]||MAPS[mapId])?.pvp&&sim.isVisibleMap(mapId);
export const managesOpenClash=(sim,a)=>!!a.clash?.field&&!leaderControls(sim,a)&&a.clash.clanId===a.clanId&&openClanMap(sim,a.mapId)&&
 (!a.isPlayer||a.auto&&a.joinClanEvents!==false&&!manualPvpTarget(sim,a));

export function newOpenClash(group){
 return {...group,field:true,originalEnemies:[...group.enemies],resting:false,threats:new Map(),duels:new Map()};
}
export const isOpenClanRest=a=>restingFor(a,REST_REASON);
export function clearOpenClash(a){
 a.clash=null;
 if(isOpenClanRest(a)){a.resting=false;a.restReason='';}
}
export function invalidateOpenClash(group){cache.delete(group);}

export function openClanCenter(members,preferredId){
 let center=null,bestCount=-1;
 for(const member of members){
  let count=0;
  for(const ally of members)if(nearby(member,ally,CLUSTER))count++;
  if(count>bestCount||count===bestCount&&member.id===preferredId){center=member;bestCount=count;}
 }
 return center;
}
function present(sim,id,mapId){
 return actorById(sim,id,a=>a.alive&&!a.journey&&a.mapId===mapId);
}
function groupState(sim,a,group){
 const old=cache.get(group),anchor=old?.anchor;
 if(old&&old.until>sim.time&&anchor?.alive&&!anchor.journey&&anchor.clash===group&&anchor.mapId===a.mapId&&anchor.clanId===group.clanId)return old;
 const members=group.allies.map(id=>present(sim,id,a.mapId)).filter(b=>b?.clash===group&&b.clanId===group.clanId);
 const member=openClanCenter(members,anchor?.id||group.leader);
 const center=member&&{x:member.x,y:member.y};
 const state={until:sim.time+REFRESH,members,center,anchor:member,checked:false};
 cache.set(group,state);
 return state;
}
// Share roster lookups within an update; deaths, travel and clan changes
// still affect eligibility immediately.
function opponentRoster(sim,ids){
 const scope=actorLookupScope(sim),actors=sim.allActors;
 const cached=scope&&opponentCache.get(ids);
 if(cached&&cached.scope===scope&&cached.actors===actors&&cached.length===actors.length&&cached.count===ids.length)return cached;
 const roster={scope,actors,length:actors.length,count:ids.length,opponents:ids.map(id=>actorById(sim,id)),witness:null};
 if(scope)opponentCache.set(ids,roster);
 return roster;
}
export function firstOpenEnemy(sim,actor,ids){
 const roster=opponentRoster(sim,ids);
 if(roster.witness&&sim.canAttack(actor,roster.witness))return roster.witness;
 return roster.witness=roster.opponents.find(enemy=>enemy&&sim.canAttack(actor,enemy))||null;
}
function nearestOpponent(sim,actor,ids,origin=actor){
 let result=null,best=Infinity;
 for(const enemy of opponentRoster(sim,ids).opponents){
  if(!enemy)continue;
  const d=distanceSquared(origin,enemy);
  if(d<best&&sim.canAttack(actor,enemy)){best=d;result=enemy;}
 }
 return result;
}
function nearest(origin,actors){
 let closest=null,best=Infinity;
 for(const actor of actors){
  const d=distanceSquared(origin,actor);
  if(d<best){best=d;closest=actor;}
 }
 return closest;
}
function stopRest(group,members){
 if(!group.resting)return;
 group.resting=false;
 for(const member of members)if(restingFor(member,REST_REASON)){member.resting=false;member.restReason='';}
}
function selectOpponents(group,enemies,leader,state){
 stopRest(group,state.members);
 group.enemies=enemies.map(enemy=>enemy.id);
 group.enemyLeader=leader.id;
 state.summary=undefined;
 state.checked=false;
}

// Returns true when the group owns the recipient's target selection.
export function reactOpenClanHit(sim,source,target,at){
 if(!managesOpenClash(sim,target))return false;
 const group=target.clash,state=groupState(sim,target,group),{center,members,anchor}=state;
 if(!center)return false;
 if(!nearby(center,target)){
  if(!source.isMob&&target.level>source.level)group.duels.set(target.id,{id:source.id,until:at+PVP_REST_DELAY});
  return true;
 }
 group.duels.delete(target.id);
 group.lastLocalHit=at;
 stopRest(group,members);
 if(source.isMob||group.enemies.includes(source.id))return true;
 const enemy=nearestOpponent(sim,anchor,group.enemies,center);
 const enemyDistance=enemy?distanceSquared(center,enemy):Infinity;
 if(distanceSquared(center,source)>=enemyDistance)return true;

 group.threats.set(source.id,at+PVP_REST_DELAY);
 const closer=[];
 for(const [id,until] of group.threats){
  const attacker=actorById(sim,id);
  if(until<=at||!sim.canAttack(anchor,attacker)){group.threats.delete(id);continue;}
  if(!group.enemies.includes(id)&&distanceSquared(center,attacker)<enemyDistance)closer.push(attacker);
 }
 const initialOpponents=members.filter(member=>member.alive&&!member.journey&&member.mapId===target.mapId&&member.clash===group&&member.clanId===group.clanId).length>5&&firstOpenEnemy(sim,anchor,group.originalEnemies);
 if(!closer.length||initialOpponents&&closer.length<2)return true;
 selectOpponents(group,closer,nearest(center,closer),state);
 return true;
}

export function reconsiderOpenClanKill(sim,killer,victim){
 if(killer.isMob||victim.isMob||!managesOpenClash(sim,killer))return;
 const group=killer.clash;
 if(!group.enemies.includes(victim.id))return;
 const state=groupState(sim,killer,group),{center,anchor}=state;
 if(!center)return;
 const remaining=nearestOpponent(sim,anchor,group.enemies,center);
 if(!remaining||nearby(center,remaining))return;
 const limit=Math.sqrt(distanceSquared(center,remaining))-SCREEN;
 const alternatives=sim.allActors.filter(a=>!group.enemies.includes(a.id)&&sim.canAttack(anchor,a)&&nearby(center,a,limit));
 const closest=nearest(center,alternatives);
 if(!closest)return;
 const cohort=alternatives.filter(a=>a===closest||closest.clanId&&a.clanId===closest.clanId&&nearby(a,closest));
 selectOpponents(group,cohort,closest,state);
}

function checkGroupRest(sim,group,state){
 if(state.checked)return;
 state.checked=true;
 const {center,members,anchor}=state;
 const mana=members.reduce((total,a)=>total+Math.min(1,a.mp/Math.max(1,a.maxMp)),0)/members.length;
 if(group.resting){if(mana>=.8)stopRest(group,members);return;}
 if(mana>=.5||sim.time-(group.lastLocalHit??-Infinity)<PVP_REST_DELAY)return;
 if(!sim.allActors.some(enemy=>nearby(center,enemy)&&sim.canAttack(anchor,enemy)))group.resting=true;
}
function regroup(sim,a,center){
 if(a.target){a.target=null;a.path=[];a.queuedSkill=null;}
 a.resting=false;a.restReason='';
 if(a.think<=0&&(!a.path.length||!nearby(a.path.at(-1),center,200))){
  a.path=sim.terrains[a.mapId].path(a,center);
  a.repath=0;a.think=.65;
 }
 a.mode=localize("open-clan-combat.clan-regrouping");return true;
}

export function openClanTurn(sim,a){
 const group=a.clash,state=groupState(sim,a,group),{center,members}=state;
 if(!center){clearOpenClash(a);return false;}
 const duel=group.duels.get(a.id),opponent=duel&&actorById(sim,duel.id);
 if(duel){
  if(!nearby(center,a)&&duel.until>sim.time&&sim.canAttack(a,opponent)){
   if(autoHeal(sim,a))return true;
   if(a.target!==opponent)sim.targetMob(a,opponent);
   a.mode=localize("open-clan-combat.clan-solo-combat");return false;
  }
  group.duels.delete(a.id);
 }
 const current=a.target;
 const sameOpponent=current&&group.enemies.includes(current.id)&&sim.canAttack(a,current);
 if(!sameOpponent&&!firstOpenEnemy(sim,a,group.enemies)){
  stopRest(group,members);clearOpenClash(a);return false;
 }
 checkGroupRest(sim,group,state);
 if(!group.resting&&autoHeal(sim,a))return true;
 if(!nearby(center,a,group.resting?CLUSTER:SCREEN))return regroup(sim,a,center);
 if(group.resting){
  a.target=null;a.path=[];a.queuedSkill=null;a.moving=false;
  a.resting=canRest(a,sim.time);a.restReason=REST_REASON;
  a.mode=a.resting?restLabel(REST_REASON):(localize("leader-mode.clan") + " ")+restBlockReason(a,sim.time);
  return true;
 }
 if(a.think<=0&&!a.queuedSkill){
  autoClanBuff(sim,a,members);
  a.think=.8;
 }
 if(!sameOpponent){
  const enemy=nearestOpponent(sim,a,group.enemies);
  if(enemy)sim.targetMob(a,enemy);
 }
 a.mode=state.summary??=clashSummary(sim,a);return false;
}
