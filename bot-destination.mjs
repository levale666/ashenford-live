import{lateMapActive}from'./late-event-policy.mjs';
import{MAPS,routeMaps}from'./world.mjs';
import{DUNGEON_MAP}from'./dungeon-rules.mjs';

// Only finite event populations are unavailable when empty. Ordinary maps may
// legitimately have all monsters awaiting respawn; empty maps may be transit.
export function botFarmAvailable(sim,mapId){
 if(mapId===DUNGEON_MAP)return false;
 if(mapId==='beetlePit'||mapId==='shadowApproach'||mapId==='shadowArena')return lateMapActive(sim,mapId);
 if(mapId!=='castle'&&mapId!=='phantom')return true;
 if(mapId==='castle'&&!['wave','boss'].includes(sim.castleEvent.phase))return false;
 if(mapId==='phantom'&&!sim.ghostHunt.active)return false;
 return sim.botFarmMaps?sim.botFarmMaps.has(mapId):sim.allMobs.some(m=>m.mapId===mapId&&m.alive);
}
export function emptyBotDestination(sim,a){
 if(a.journey&&botFarmAvailable(sim,a.journey.to)||a.destination&&botFarmAvailable(sim,a.destination))return false;
 return !a.isPlayer&&[a.journey?.to,a.destination,a.mapId].some(id=>id&&!botFarmAvailable(sim,id));
}
export function botPortalAllowed(sim,a,gate){
 if(a.isPlayer)return true;
 if(MAPS[a.mapId]?.city&&!a.destination)return false;
 if(botFarmAvailable(sim,gate.to))return true;
 const to=a.destination;
 return !!(to&&to!==gate.to&&botFarmAvailable(sim,to)&&routeMaps(MAPS,a.mapId,to)[1]===gate.to);
}
