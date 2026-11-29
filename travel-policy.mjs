import{t as localize}from'./language/index.mjs';
import{lateEntryReason,lateGatherDestination}from'./late-event-policy.mjs';
import{restRemaining}from'./rest-policy.mjs';
import{spiderEntryReason,spiderRouteReason}from'./spider-event.mjs';
import{cryptEntryReason}from'./endgame-event.mjs';
import{castleEntryReason}from'./castle-event.mjs';
import{DUNGEON_MAP}from'./dungeon-rules.mjs';
export const pvpTravelReason=(sim,a,includeBot=false)=>(a.isPlayer||includeBot)&&a.alive&&restRemaining(a,sim.time)>0?(localize("travel-policy.pvp-flag-map-travel-and-return") + " ")+Math.ceil(restRemaining(a,sim.time))+(" " + localize("app.s")):'';
export const entryReason=(sim,a,to)=>to===DUNGEON_MAP?localize("travel-policy.parties-enter-the-dungeon-via-the"):lateEntryReason(sim,a,to)||castleEntryReason(sim,a,to)||(to==='ashes'&&!sim.castleEvent?.ashesUnlocked?localize("travel-policy.ashen-fields-opens-when-the-dark"):spiderEntryReason(sim,a,to)||cryptEntryReason(sim,a,to));
export function routeReason(sim,a,route){
 const destinations=route?.slice(1)||[];
 for(const to of destinations){const reason=lateEntryReason(sim,a,to);if(reason)return reason;}
 if(destinations.includes('castle')){const reason=castleEntryReason(sim,a,'castle');if(reason)return reason;}
 const shadowGather=sim.journeys&&destinations.at(-1)==='shadowApproach'&&lateGatherDestination(sim,a)==='shadowApproach';
 if(destinations.includes('ashes')&&!sim.castleEvent?.ashesUnlocked&&!shadowGather)return entryReason(sim,a,'ashes');
 return spiderRouteReason(sim,a,route)||(destinations.includes('crypt')?cryptEntryReason(sim,a,'crypt'):'');
}
