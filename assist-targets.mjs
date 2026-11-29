import{sameDungeonInstance}from'./dungeon-rules.mjs';
import{distance}from'./world.mjs';

export const ASSIST_RANGE=600;

export function assistDistance(sim,target){
 const hero=sim.player;
 if(!hero.alive||hero.journey||!target?.alive||target===hero||target.journey||
    target.mapId!==hero.mapId||!sameDungeonInstance(hero,target))return Infinity;
 const range=distance(hero,target);
 return range<=ASSIST_RANGE&&(target.isMob||sim.canAttack(hero,target))?range:Infinity;
}

export function nearbyAssistTargets(sim,candidates,sort){
 const byId=(a,b)=>a.target.id.localeCompare(b.target.id);
 const rows=[],activeTarget=sim.player.target;
 let focus;
 for(const target of candidates){
  const range=assistDistance(sim,target);
  if(range>ASSIST_RANGE)continue;
  const row={target,distance:range};
  if(target===activeTarget)focus=row;
  else rows.push(row);
 }
 rows.sort(sort==='level'?(a,b)=>b.target.level-a.target.level||byId(a,b):
  (a,b)=>a.distance-b.distance||byId(a,b));
 if(focus)rows.unshift(focus);
 return rows;
}
