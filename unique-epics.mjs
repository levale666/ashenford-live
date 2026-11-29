import{itemFor,itemBaseId,itemStat}from'./rules.mjs';
import{changeBuffs}from'./actor-effects.mjs';
export function migrateUniqueEpics(sim){
 for(const a of sim.allActors){const seen=new Set(),slots=Object.keys(a.equipment).sort((x,y)=>itemStat(itemFor(a,a.equipment[y]))-itemStat(itemFor(a,a.equipment[x])));
  changeBuffs(a,()=>{for(const slot of slots){const id=a.equipment[slot],item=itemFor(a,id);if(!item?.epic)continue;const base=itemBaseId(a,id);if(seen.has(base))delete a.equipment[slot];else seen.add(base);}});
 }
}
