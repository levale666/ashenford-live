import{t as localize}from'./language/index.mjs';
import{strictPlayerMode}from'./player-auto.mjs';
// Preferred searches never prohibit defending against an actual attacker.
export const clanTargetAllowed=(a,b)=>!!(a.auto&&a.joinClanEvents!==false&&b&&!b.isMob&&(a.clash?.enemies.includes(b.id)||a.clash?.duels?.get(a.id)?.id===b.id));
const same=(intent,b)=>!!(intent&&b&&intent.id===b.id&&intent.generation===b.generation&&intent.mapId===b.mapId);
export const defenseTargetAllowed=(a,b)=>!!(a.auto&&same(a.selfDefense?.focus,b));
export const autoTargetAllowed=(a,b)=>!a.isPlayer||!strictPlayerMode(a)||defenseTargetAllowed(a,b)||clanTargetAllowed(a,b)||same(a.manualTarget,b)||(a.autoTargetMode==='pvp'?!b?.isMob:!!b?.isMob);
export function endSelfDefense(a,{resume=true}={}){
 const state=a.selfDefense;if(!state)return;
 if(same(state.focus,a.target)){a.target=null;a.path=[];a.queuedSkill=null;}
 a.selfDefense=null;if(resume&&state.resumeManual)a.manualTarget=state.resumeManual;
}
export function selfDefenseTarget(sim,a){
 const state=a.selfDefense;if(!state)return null;
 if(!a.isPlayer||!a.auto||!a.alive){endSelfDefense(a,{resume:false});return null;}
 if(a.manualTarget){state.resumeManual={...a.manualTarget};a.manualTarget=null;}
 const live=state.threats.map(t=>({t,b:sim.allActors.find(b=>same(t,b))})).filter(({t,b})=>t.until>sim.time&&b&&sim.canAttack(a,b));
 const pick=live.find(({b})=>same(state.focus,b))||live[0];
 state.threats=live.map(({t})=>t);
 if(!pick){endSelfDefense(a);return null;}state.focus={id:pick.b.id,generation:pick.b.generation,mapId:pick.b.mapId};return pick.b;
}
export function noteIncomingAttack(sim,source,target,at=sim.time,groupManaged=false){
 // Outgoing damage extends an existing defensive engagement, but cannot create one.
 if(source?.isPlayer&&source.auto){const t=source.selfDefense?.threats.find(t=>same(t,target));if(t)t.until=at+30;}
 if(groupManaged||!target?.isPlayer||!target.auto||source?.isMob||!source||!sim.canAttack(target,source))return false;
 const state=target.selfDefense??={focus:null,threats:[],resumeManual:target.manualTarget?{...target.manualTarget}:null};
 target.manualTarget=null;
 let threat=state.threats.find(t=>same(t,source));if(!threat){threat={id:source.id,generation:source.generation,mapId:source.mapId};state.threats.push(threat);}threat.until=at+30;
 const enemy=selfDefenseTarget(sim,target);if(!enemy)return false;
 if(target.target!==enemy){target.path=[];target.queuedSkill=null;}
 target.target=enemy;target.destination=null;target.returnCast=null;target.resting=false;target.restReason='';target.think=0;target.mode=(localize("app.self-defense") + " ")+enemy.name;return true;
}
export function manualCombatTarget(sim,actor){
 const intent=actor.manualTarget;if(!actor.isPlayer||!intent)return null;
 const target=(intent.isMob?sim.allMobs:sim.allActors).find(a=>a.id===intent.id);
 if(!target||target.generation!==intent.generation||target.mapId!==intent.mapId||!sim.canAttack(actor,target)){
  actor.manualTarget=null;return null;
 }
 return target;
}
export function manualPvpTarget(sim,actor){const target=manualCombatTarget(sim,actor);return target&&!target.isMob?target:null;}
export const preferredCombatTarget=(sim,a)=>selfDefenseTarget(sim,a)||manualCombatTarget(sim,a);
