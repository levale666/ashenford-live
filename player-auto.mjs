// Filters constrain proactive searches only; clan participation and defence
// are independent. Neither checked keeps the original mixed bot policy.
export const strictPlayerMode=a=>a.isPlayer&&['pve','pvp'].includes(a.autoTargetMode)?a.autoTargetMode:null;
export function normalizePlayerAuto(a){
 if(!a.isPlayer)return a;
 if(!['pve','pvp','both','mixed'].includes(a.autoTargetMode))a.autoTargetMode='mixed';
 a.safeFarm=!!a.safeFarm;
 a.restoreMana=!!a.restoreMana;
 return a;
}
// Both filters mean proactive PvP across this map, with PvE as a fallback.
// Explicit orders, defensive focus and clan rallies keep their own priority.
export function priorityPlayerEnemy(sim,a){
 if(!a.isPlayer||!a.auto||a.autoTargetMode!=='both'||a.manualTarget||a.selfDefense||a.clash||a.destination||a.journey||a.returnCast||!sim.terrains[a.mapId]?.pvp)return null;
 const eligible=b=>b!==a&&!b.isMob&&sim.canAttack(a,b);
 if(a.target&&!a.target.isMob&&eligible(a.target))return a.target;
 let best=null,bestDistance=Infinity;for(const b of sim.allActors)if(eligible(b)){const d=(b.x-a.x)**2+(b.y-a.y)**2;if(d<bestDistance){best=b;bestDistance=d;}}return best;
}
