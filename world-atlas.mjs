import{t as localize}from'./language/index.mjs';
import{MAPS,routeMaps}from'./world.mjs';
import{pvpTravelReason,entryReason,routeReason}from'./travel-policy.mjs';
import{cityFlightReason,flyToCity}from'./city-flight.mjs';
import{tournamentActionReason}from'./tournament-rules.mjs';
export function atlasTravelReason(sim,to){
 const a=sim.player;if(tournamentActionReason(sim))return tournamentActionReason(sim);if(!MAPS[to])return localize("world-atlas.area-not-found");if(!a.alive)return localize("world-atlas.resurrect-in-town-first");
 if(a.mapId===to)return localize("world-atlas.you-are-already-in-this-area");
 if(MAPS[a.mapId]?.city&&MAPS[to].city)return cityFlightReason(sim,a,to,{remote:true});
 const route=routeMaps(MAPS,a.mapId,to);
 return pvpTravelReason(sim,a)||entryReason(sim,a,to)||routeReason(sim,a,route)||(!route.length?localize("world-atlas.no-available-route"):'');
}
export function travelFromAtlas(sim,to){
 const a=sim.player,reason=atlasTravelReason(sim,to);a.actionError=reason;if(reason)return false;
 sim.skill('stop');
 if(MAPS[a.mapId]?.city&&MAPS[to].city)return flyToCity(sim,a,to,{remote:true});
 return sim.routeTo(a,to,{retryPortal:true});
}
export function bossGateStatus(sim,kind){
 const e=kind==='crypt'?sim.cryptEvent:sim.spiderEvent;
 if(e?.phase!=='boss')return null;
 const seconds=Math.max(0,Math.ceil((e.bossLockedUntil||0)-sim.time));
 return{seconds,text:seconds?(localize("world-atlas.public-entry-opens-in") + " ")+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):localize("world-atlas.public-entry-is-open")};
}
