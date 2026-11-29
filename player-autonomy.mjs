import{restLabel}from'./rest-state.mjs';
import{t as localize}from'./language/index.mjs';
import{MAPS,closestTown}from'./world.mjs';
import{entryReason,routeReason}from'./travel-policy.mjs';
import{botFarmAvailable}from'./bot-destination.mjs';
import{botJourneyPlan}from'./bot-travel.mjs';
import{canRest}from'./rest-policy.mjs';
import{stats}from'./rules.mjs';
export function autonomousFarmMap(sim,a){
 const preferred=a.autonomyMap,allowed=id=>MAPS[id]&&!MAPS[id].city&&botFarmAvailable(sim,id)&&!entryReason(sim,a,id)&&!routeReason(sim,a,botJourneyPlan(a,id,sim).route);
 if(allowed(preferred))return preferred;
 const candidates=Object.keys(MAPS).filter(id=>allowed(id)&&MAPS[id].minLevel<=a.level&&(a.autoTargetMode!=='pvp'||(sim.terrains?.[id]||MAPS[id]).pvp));
 if(!candidates.length)return null;
 candidates.sort((x,y)=>MAPS[y].minLevel-MAPS[x].minLevel);return candidates[0];
}
export function autonomousTurn(sim,a){
 if(!a.isPlayer||!a.autonomous)return false;
 if(!a.alive){a.auto=false;a.mode=(localize("app.autonomous-play-reviving-in") + " ")+Math.max(0,Math.ceil((a.autonomyReviveAt||sim.time)-sim.time))+(" " + localize("app.s"));if(sim.time>=(a.autonomyReviveAt??Infinity))sim.reviveActor(a);return true;}
 if(MAPS[a.mapId]?.city){
  a.auto=true;a.target=null;a.queuedSkill=null;const st=stats(a);
  if(a.hp<st.maxHp-.01||a.mp<st.maxMp-.01){a.path=[];a.resting=canRest(a,sim.time);a.restReason='autonomy';a.mode=a.resting?restLabel(a.restReason):localize("player-autonomy.autonomous-play-waiting-to-rest");return true;}
  a.resting=false;a.restReason='';const to=autonomousFarmMap(sim,a);
  if(!to){a.mode=localize("player-autonomy.autonomous-play-waiting-for-an-available");return true;}
  // The player physically walks from the nearest city, using the same free
  // inter-city network as the city-flight NPC; purchases remain entirely manual.
  const town=closestTown(MAPS,to);if(a.mapId!==town){sim.travel(a,town);return true;}
  if(a.destination!==to||!a.path.length){if(!sim.routeTo(a,to)){a.mode=(localize("player-autonomy.autonomous-play") + " ")+(a.actionError||localize("player-autonomy.waiting-to-travel"));return true;}}a.mode=(localize("player-autonomy.autonomous-play-returning-to") + " ")+MAPS[to].name;return false;
 }
 a.auto=true;return false;
}
