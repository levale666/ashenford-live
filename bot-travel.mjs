import{MAPS,routeMaps}from'./world.mjs';
import{routeReason}from'./travel-policy.mjs';

// Cities are a free network for bots. Only the final trip from the destination's
// nearest town is charged; an already shorter direct field route stays direct.
export function botJourneyPlan(a,to,sim){
 const candidates=[routeMaps(MAPS,a.mapId,to),...Object.keys(MAPS).filter(id=>MAPS[id].city).map(id=>routeMaps(MAPS,id,to))].filter(r=>r.length).sort((a,b)=>a.length-b.length);
 const route=candidates.find(r=>!sim||!routeReason(sim,a,r))||candidates[0]||[];
 return{route,departureTown:MAPS[route[0]]?.city?route[0]:null,cityTeleport:route[0]!==a.mapId,crossings:Math.max(0,route.length-1)};
}
export function retimeBotJourneys(sim,secondsPerCrossing){
 for(const a of sim.allActors){const old=a.journey;if(a.isPlayer||!old)continue;
  const plan=old.travelModel>=52&&old.route?.length?{crossings:old.route.length-1}:botJourneyPlan(a,old.to,sim),duration=plan.crossings*secondsPerCrossing(a.traits.travel)/(1+(old.bardTravelRank||0)/6);
  const progress=Math.max(0,Math.min(1,(sim.time-old.start)/Math.max(.001,old.until-old.start)));
  a.journey={...old,...plan,start:sim.time-duration*progress,until:sim.time+duration*(1-progress),travelModel:64};
 }
}
