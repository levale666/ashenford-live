import{t as localize}from'./language/index.mjs';
import{MAPS,distance}from'./world.mjs';
import{pvpTravelReason}from'./travel-policy.mjs';

export const CITY_DESTINATIONS=Object.keys(MAPS).filter(id=>MAPS[id].city);
export function cityFlightReason(sim,a,to,{remote=false}={}){
 if(a!==sim.player||!a.isPlayer)return localize("city-flight.flights-are-only-available-to-the");
 if(!a.alive)return localize("city-flight.return-to-town-after-defeat-first");
 if(!MAPS[a.mapId]?.city)return localize("city-flight.talk-to-the-travel-guide-in");
 if(!MAPS[to]?.city)return localize("city-flight.choose-a-destination-town");
 if(to===a.mapId)return localize("city-flight.you-are-already-in-this-town");
 const npc=sim.terrains[a.mapId].npcs.find(n=>n.shop==='flight');
 if(!remote&&(!npc||distance(a,npc)>110))return localize("city-flight.approach-the-travel-guide");
 if(a.rooted>0||a.stunned>0)return localize("city-flight.travel-is-locked-under-crowd-control");
 return pvpTravelReason(sim,a);
}
export function flyToCity(sim,a,to,{remote=false}={}){
 const reason=cityFlightReason(sim,a,to,{remote});a.actionError=reason;if(reason)return false;
 if(!sim.travel(a,to,undefined,{leaderTravel:'flight'}))return false;
 a.auto=false;a.destination=null;a.journey=null;a.think=0;a.moving=false;a.actionError='';
 return true;
}
