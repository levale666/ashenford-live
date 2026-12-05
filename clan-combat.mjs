import{t as localize}from'./language/index.mjs';
import{leaderControls}from'./leader-mode.mjs';
import{actorById,actorLookupScope,clanActorsOnMap}from'./actor-lookup.mjs';
import{useCombatUtility,numericalAttack,attackPeriod}from'./advanced-combat.mjs';
import{manualPvpTarget,selfDefenseTarget,endSelfDefense}from'./combat-intent.mjs';
import{clashSummary}from'./map-presentation.mjs';
import{MAPS,distance}from'./world.mjs';
import{CLASSES,SKILLS,skillMana,skillFactor,stats}from'./rules.mjs';
import{attackChoice,attackDamage,useSupport,tickCombatResources}from'./combat-math.mjs';
import{advanceHiddenPve}from'./background.mjs';
import{autoFieldAbility}from'./class-abilities.mjs';
import{cappedFarmDebt,normalizeFarmDebt}from'./farm-debt.mjs';
import{openClanMap,newOpenClash,clearOpenClash,invalidateOpenClash,managesOpenClash,openClanTurn,firstOpenEnemy}from'./open-clan-combat.mjs';
export function clanTeam(sim,leader,group){if(!group||!leader.clanId)return[leader];return clanActorsOnMap(sim,leader.mapId,leader.clanId).filter(a=>a.alive&&!a.journey&&a.mapId===leader.mapId&&a.clanId===leader.clanId&&(!a.isPlayer||a.joinClanEvents!==false||a===leader));}
function interruptFarm(a){a.manualTarget=null;a.target=null;a.path=[];a.queuedSkill=null;a.resting=false;a.restReason='';a.think=0;}
const liveEnemies=(sim,a,group)=>group.enemies.map(id=>actorById(sim,id)).filter(b=>sim.canAttack(a,b));
// Each visible map has one active field roster per clan. Battles and
// reinforcements use the same roster and share its targets and rest state.
const fieldClans=new WeakMap(),fieldWitnesses=new WeakMap();
const fieldKey=(a)=>a.mapId+':'+a.clanId;
function registerFieldClash(sim,a,group){
 let clans=fieldClans.get(sim);
 if(!clans){clans=new Map();fieldClans.set(sim,clans);}
 clans.set(fieldKey(a),group);
}
export function restoreFieldClashes(sim){
 fieldClans.delete(sim);
 for(const actor of sim.allActors)if(actor.clash?.field)registerFieldClash(sim,actor,actor.clash);
}
const isFieldMember=(member,a,group)=>member?.clash===group&&member.alive&&!member.journey&&member.mapId===a.mapId&&member.clanId===a.clanId;
function fieldMembers(sim,a,group){
 return group.allies.map(id=>actorById(sim,id)).filter(b=>isFieldMember(b,a,group));
}
function activeFieldClash(sim,a){
 const group=fieldClans.get(sim)?.get(fieldKey(a));
 if(!group||!firstOpenEnemy(sim,a,group.enemies))return null;
 const scope=actorLookupScope(sim),cached=scope&&fieldWitnesses.get(group);
 if(cached&&cached.scope===scope&&cached.actors===sim.allActors&&cached.allies===group.allies&&isFieldMember(cached.member,a,group))return group;
 for(const id of group.allies){
  const member=actorById(sim,id);
  if(isFieldMember(member,a,group)){
   if(scope)fieldWitnesses.set(group,{scope,actors:sim.allActors,allies:group.allies,member});
   return group;
  }
 }
 return null;
}
function canJoinField(sim,a){
 if(!a.clanId||!a.alive||a.journey||a.returnCast)return false;
 return !a.isPlayer||a.auto&&a.joinClanEvents!==false&&!manualPvpTarget(sim,a);
}
export function syncOpenClanMember(sim,a){
 if(!a.clanId||leaderControls(sim,a)||!openClanMap(sim,a.mapId)||!canJoinField(sim,a))return false;
 const registered=fieldClans.get(sim)?.get(fieldKey(a));
 if(!registered||a.clash===registered){
  if(registered&&a.manualTarget?.isMob)interruptFarm(a);
  return false;
 }
 const group=activeFieldClash(sim,a);
 if(!group)return false;
 const previous=a.clash;
 if(previous?.field){
  previous.allies=previous.allies.filter(id=>id!==a.id);
  previous.duels.delete(a.id);
  invalidateOpenClash(previous);
 }
 a.clash=group;
 if(!group.allies.includes(a.id))group.allies.push(a.id);
 invalidateOpenClash(group);
 endSelfDefense(a,{resume:false});
 interruptFarm(a);a.destination=null;
 return true;
}

export function syncPlayerClanClash(sim,a){
 if(openClanMap(sim,a.mapId))return syncOpenClanMember(sim,a);
 if(!a.isPlayer||!a.auto||a.joinClanEvents===false||!a.clanId||!a.alive||a.journey||a.returnCast||!(sim.terrains?.[a.mapId]||MAPS[a.mapId])?.pvp||manualPvpTarget(sim,a))return false;
 if(a.clash){if(liveEnemies(sim,a,a.clash).length){if(a.manualTarget?.isMob)interruptFarm(a);return false;}clearOpenClash(a);}
 const ally=sim.allActors.filter(b=>b!==a&&b.alive&&!b.journey&&b.clanId===a.clanId&&b.mapId===a.mapId&&b.clash&&liveEnemies(sim,a,b.clash).length).sort((x,y)=>distance(a,x)-distance(a,y)||x.id.localeCompare(y.id))[0];
 if(!ally)return false;
 const group=ally.clash,allies=[...new Set([...group.allies,a.id])];
 for(const member of sim.allActors)if(member.clash?.id===group.id&&member.clash.side===group.side)member.clash.allies=allies;
 a.clash={...group,allies,enemies:[...group.enemies]};
 a.clanAssistAt=sim.time+30;interruptFarm(a);a.mode=clashSummary(sim,a);return true;
}

function prepareOpenClanClash(sim,a,b){
 if(!sim.canAttack(a,b))return false;
 const sides=[a,b].map(leader=>{
  const commanded=leaderControls(sim,leader);
  const participates=!!leader.clanId&&(commanded||leader.joinClanEvents!==false);
  return {leader,participates,commanded,group:participates&&!commanded?activeFieldClash(sim,leader):null};
 });
 for(const {leader,group} of sides)if(group&&leader.clash!==group)syncOpenClanMember(sim,leader);
 if(!sides.some(({participates,group,commanded})=>participates&&!commanded&&!group))return false;
 for(const side of sides){
  const {leader,participates,group,commanded}=side;
  side.members=group?fieldMembers(sim,leader,group):
   commanded?sim.allActors.filter(member=>leaderControls(sim,member)):
   participates?clanTeam(sim,leader,true).filter(member=>!member.returnCast):[];
 }
 if(!sides.some(({group,members,commanded})=>!group&&!commanded&&members.length))return false;
 const id=++sim.nextClash;
 for(let i=0;i<sides.length;i++){
  const {leader,group,members,commanded}=sides[i];
  if(group||commanded||!members.length)continue;
  const other=sides[1-i],enemies=other.members.includes(other.leader)?other.members:[other.leader,...other.members];
  const field=newOpenClash({id,side:i?'defend':'attack',clanId:leader.clanId,leader:leader.id,
   enemyLeader:other.leader.id,allies:members.map(member=>member.id),enemies:enemies.map(enemy=>enemy.id),rallyUntil:sim.time});
  registerFieldClash(sim,leader,field);
  for(const member of members){
   member.clash=field;
   if(canJoinField(sim,member)){
    const target=member.target;
    endSelfDefense(member,{resume:false});
    interruptFarm(member);member.destination=null;
    if(target&&field.enemies.includes(target.id)&&sim.canAttack(member,target))member.target=target;
   }
  }
  const summary=clashSummary(sim,members[0]);
  for(const member of members)member.mode=summary;
 }
 sim.metrics.visibleClashes++;
 sim.emit('clanRally',{actor:a,attack:sides[0].members.length||1,defend:sides[1].members.length||1});
 return true;
}

export function rollTeams(sim,a,b){const attack=clanTeam(sim,a,!!a.clanId&&a.joinClanEvents!==false&&sim.rng()<a.traits.leadership/10),defend=clanTeam(sim,b,!!b.clanId&&b.joinClanEvents!==false&&sim.rng()<b.traits.leadership/10);return{attack,defend};}
export function prepareVisibleClash(sim,a,b){
 if(!(sim.terrains?.[a.mapId]||MAPS[a.mapId])?.pvp||a.isMob||b.isMob||!sim.isDetailed(a.mapId))return false;
 if(openClanMap(sim,a.mapId))return prepareOpenClanClash(sim,a,b);
 if(sim.time<(a.clanAssistAt||0))return false;
 const teams=rollTeams(sim,a,b);for(const actor of [...teams.attack,...teams.defend])actor.clanAssistAt=sim.time+30;
 if(teams.attack.length+teams.defend.length<3)return false;
 const id=++sim.nextClash;for(const [side,allies,enemies,leader]of [['attack',teams.attack,teams.defend,a],['defend',teams.defend,teams.attack,b]])for(const actor of allies){if(actor.isPlayer&&actor.joinClanEvents===false)continue;actor.clash={id,side,leader:leader.id,enemyLeader:(side==='attack'?b:a).id,allies:allies.map(x=>x.id),enemies:enemies.map(x=>x.id),rallyUntil:sim.time+6};if((!actor.isPlayer||actor.auto)&&!manualPvpTarget(sim,actor))interruptFarm(actor);actor.mode=clashSummary(sim,actor);}
 sim.metrics.visibleClashes++;sim.emit('clanRally',{actor:a,attack:teams.attack.length,defend:teams.defend.length});return a.joinClanEvents!==false&&!manualPvpTarget(sim,a)&&!selfDefenseTarget(sim,a);
}
export function interruptRally(sim,source,target){
 const group=target.clash;if(!group||group.field||sim.time>=group.rallyUntil)return;
 // Any landed hit starts the engagement. Outsiders become enemies of the attacked side.
 for(const actor of sim.allActors)if(actor.clash?.id===group.id){actor.clash.rallyUntil=sim.time;if(actor.clash.side===group.side&&source&&!source.isMob&&!actor.clash.enemies.includes(source.id))actor.clash.enemies.push(source.id);actor.mode=localize("app.clan-clash");actor.think=0;}
 if(source&&!source.isMob)source.clanAssistAt=sim.time+30;
}
export function syncClashVisibility(sim,a){
 const group=a.clash;if(!group)return;
 const open=openClanMap(sim,a.mapId);
 if(group.field&&a.clanId!==group.clanId){clearOpenClash(a);return;}
 if(group.field&&!open){
  clearOpenClash(a);
  if(sim.isDetailed(a.mapId)){
   const {id,side,leader,enemyLeader,allies,enemies,rallyUntil}=group;
   a.clash={id,side,leader,enemyLeader,allies:[...allies],enemies:[...enemies],rallyUntil};
  }
 }else if(!group.field&&open){
  if(!a.clanId||a.journey){clearOpenClash(a);return;}
  if(activeFieldClash(sim,a)){clearOpenClash(a);syncOpenClanMember(sim,a);return;}
  const shared=newOpenClash({...group,clanId:a.clanId,rallyUntil:sim.time});
  registerFieldClash(sim,a,shared);
  for(const id of group.allies){
   const member=actorById(sim,id);
   if(member?.mapId===a.mapId&&member.clash?.id===group.id&&member.clash.side===group.side)member.clash=shared;
  }
 }
}
export function visibleClanTurn(sim,a){const group=a.clash;if(!group)return false;if(group.field)return managesOpenClash(sim,a)&&openClanTurn(sim,a);const allies=group.allies.map(id=>actorById(sim,id)).filter(b=>b?.alive&&b.mapId===a.mapId),enemies=group.enemies.map(id=>actorById(sim,id)).filter(b=>sim.canAttack(a,b));if(!enemies.length){a.clash=null;return false;}
 if(a.isPlayer&&(!a.auto||a.joinClanEvents===false||selfDefenseTarget(sim,a)||manualPvpTarget(sim,a)))return false;
 if(a.isPlayer&&a.manualTarget?.isMob)interruptFarm(a);
 const leader=actorById(sim,group.leader,b=>b.alive)||a;
 if(sim.time<group.rallyUntil){a.target=null;if(distance(a,leader)>180&&!a.path.length)sim.moveTo(a,leader.x+(sim.rng()-.5)*200,leader.y+(sim.rng()-.5)*200);for(const b of allies.filter(b=>distance(a,b)<380)){if(sim.skill('might',a,b)||sim.skill('shield',a,b)||sim.skill('windwalk',a,b)||sim.skill('health',a,b)||b.hp<b.maxHp*.8&&sim.skill('heal',a,b))break;}a.mode=clashSummary(sim,a);return true;}
 const hurt=allies.filter(b=>distance(a,b)<380&&b.hp<b.maxHp*.8).sort((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp)[0];if(hurt&&sim.skill('heal',a,hurt)){a.mode=localize("clan-combat.clan-healing");return true;}
 if(!a.target||!enemies.includes(a.target)){const enemy=enemies.sort((x,y)=>distance(a,x)-distance(a,y))[0];sim.targetMob(a,enemy);}
 a.mode=clashSummary(sim,a);return false;
}
export function hiddenClanBattle(sim,initiator,victim){
 const{attack,defend}=rollTeams(sim,initiator,victim),actors=[...attack,...defend];let elapsed=0;
 for(const a of actors)if(!sim.isDetailed(a.mapId)&&a.backgroundAt<sim.time){advanceHiddenPve(sim,a,Math.min(60,sim.time-a.backgroundAt));a.backgroundAt=sim.time;a.nextFarmAt=sim.time+60;}
 if(!initiator.alive||!victim.alive)return null;
 const ready=new Map(actors.map(a=>[a.id,CLASSES[a.type].range<150?1.5:0])),attackLeft=new Map(actors.map(a=>[a.id,a.cooldown||0]));
 while(elapsed<90&&attack.some(a=>a.alive)&&defend.some(a=>a.alive)){
  const dt=.25;elapsed+=dt;
  for(const a of actors)if(a.alive)tickCombatResources(a,dt,{combat:true,at:sim.time+elapsed});
  for(const [team,enemy]of [[attack,defend],[defend,attack]])for(const a of team){
   if(!a.alive)continue;attackLeft.set(a.id,(attackLeft.get(a.id)||0)-dt);if(a.stunned>0){attackLeft.set(a.id,Math.max(0,attackLeft.get(a.id)));continue;}
   if(autoFieldAbility(sim,a,sim.time+elapsed,{candidates:team}))continue;
   const approach=ready.get(a.id)||0;if(approach>0){if(!a.rooted)ready.set(a.id,Math.max(0,approach-dt));continue;}
   const b=enemy.filter(b=>b.alive).sort((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp)[0];if(!b)continue;
   if(useSupport(a,team,sim,sim.time+elapsed))continue;
   if(attackLeft.get(a.id)>0)continue;
   if(useCombatUtility(sim,a,b,sim.time+elapsed))continue;
   numericalAttack(sim,a,b,attackChoice(a,b),sim.time+elapsed);attackLeft.set(a.id,attackLeft.get(a.id)+attackPeriod(a));
  }
 }
 for(const a of actors){a.target=null;a.clash=null;normalizeFarmDebt(a,MAPS[a.mapId]?.city);if(a.alive&&!MAPS[a.mapId]?.city)a.farmDebt=cappedFarmDebt(a.farmDebt+elapsed);a.pvpBusyUntil=sim.time+elapsed;a.nextPvpAt=sim.time+elapsed+30;a.hiddenFarm=null;}
 sim.metrics.hiddenClashes++;sim.metrics.hiddenBattleSeconds+=elapsed;return{elapsed,attack:attack.map(a=>a.id),defend:defend.map(a=>a.id),survivors:actors.filter(a=>a.alive).map(a=>a.id)};
}
export function maybeHiddenPvp(sim,a){if(!(sim.terrains?.[a.mapId]||MAPS[a.mapId])?.pvp||!a.alive||a.journey||sim.time<(a.nextPvpAt||0)||sim.time<(a.pvpBusyUntil||0))return false;a.nextPvpAt=sim.time+30;if(sim.rng()>=a.traits.aggression/10)return false;const enemies=sim.allActors.filter(b=>!b.isPlayer&&sim.canAttack(a,b)&&sim.time>=(b.pvpBusyUntil||0));if(!enemies.length)return false;return hiddenClanBattle(sim,a,enemies[Math.floor(sim.rng()*enemies.length)]);}
