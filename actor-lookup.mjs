// Entity indexes preserve array order. All live eligibility checks still run.
// A scope lasts one synchronous world update; UI/external calls use Array.find.
const scopes=new WeakMap();
export const actorLookupScope=sim=>scopes.get(sim);
export function beginActorLookups(sim){
 const previous=scopes.get(sim);
 scopes.set(sim,{actors:null,length:-1,byId:null,duplicates:null});
 return previous;
}
export function endActorLookups(sim,previous){
 if(previous)scopes.set(sim,previous);else scopes.delete(sim);
}
// Only membership is indexed. Health, journey, clan and eligibility stay live.
export function invalidateActorMaps(sim){
 const scope=scopes.get(sim);
 if(scope)scope.maps=null;
}
export function actorsOnMap(sim,mapId){
 const actors=sim.allActors,scope=scopes.get(sim);
 if(!scope)return actors;
 if(!scope.maps||scope.mapActors!==actors||scope.mapLength!==actors.length){
  const maps=new Map(),mapClans=new Map();
  for(const actor of actors){
   let members=maps.get(actor.mapId);
   if(!members){members=[];maps.set(actor.mapId,members);}
   members.push(actor);
   let clans=mapClans.get(actor.mapId);
   if(!clans){clans=new Map();mapClans.set(actor.mapId,clans);}
   let clanMembers=clans.get(actor.clanId);
   if(!clanMembers){clanMembers=[];clans.set(actor.clanId,clanMembers);}
   clanMembers.push(actor);
  }
  Object.assign(scope,{maps,mapClans,mapActors:actors,mapLength:actors.length});
 }
 return scope.maps.get(mapId)||[];
}
export function clanActorsOnMap(sim,mapId,clanId){
 const members=actorsOnMap(sim,mapId),scope=scopes.get(sim);
 return scope?scope.mapClans.get(mapId)?.get(clanId)||[]:members;
}
export function actorById(sim,id,accept){
 const actors=sim.allActors,scope=scopes.get(sim);
 // Map uses SameValueZero; Array.find uses === for IDs, including NaN.
 if(!scope||id!==id)return actors.find(a=>a.id===id&&(!accept||accept(a)));
 if(scope.actors!==actors||scope.length!==actors.length){
  const byId=new Map(),duplicates=new Set();
  for(const a of actors){if(byId.has(a.id))duplicates.add(a.id);else byId.set(a.id,a);}
  Object.assign(scope,{actors,length:actors.length,byId,duplicates});
 }
 // Preserve the original first eligible match even in a legacy duplicate-ID save.
 if(scope.duplicates.has(id))return actors.find(a=>a.id===id&&(!accept||accept(a)));
 const a=scope.byId.get(id);
 return a&&(!accept||accept(a))?a:undefined;
}
