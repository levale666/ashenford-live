import{t as localize}from'./language/index.mjs';
const CLOSED_MAP='beetlePit';

// Only old saves can contain occupants or routes to the closed map.
export function restoreClosedBeetlePit(sim){
 sim.allMobs=sim.allMobs.filter(m=>m.mapId!==CLOSED_MAP);
 sim.projectiles=sim.projectiles.filter(p=>p.mapId!==CLOSED_MAP);
 for(const actor of sim.allActors){
  const inside=actor.mapId===CLOSED_MAP;
  if(actor.lastFarmMap===CLOSED_MAP)actor.lastFarmMap=null;
  if(actor.autonomyMap===CLOSED_MAP)actor.autonomyMap=null;
  if(actor.finalFarmChoice===CLOSED_MAP)actor.finalFarmChoice=null;
  if(!inside&&actor.destination!==CLOSED_MAP&&actor.journey?.to!==CLOSED_MAP)continue;
  Object.assign(actor,{target:null,manualTarget:null,path:[],hiddenFarm:null,destination:null,journey:null,returnCast:null,clash:null,queuedSkill:null,think:0});
  if(inside)sim.travel(actor,'mored',undefined,{revival:true,deferShop:true});
  else actor.mode=sim.terrains[actor.mapId].city?localize("beetle-pit.town"):localize("background.hunting");
 }
}
