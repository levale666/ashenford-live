import{actorClanEnhancement}from'./clan-enhancement-rules.mjs';
import{clanActorsOnMap}from'./actor-lookup.mjs';
export const bossPoint=terrain=>terrain.nearest(terrain.width/2,terrain.height/2);
export function clanDeploymentPoint(sim,actor,terrain){
 const slots=actorClanEnhancement(sim,actor,'deployment');
 if(!slots)return null;
 const present=clanActorsOnMap(sim,terrain.mapId,actor.clanId).filter(a=>a!==actor&&a.clanId===actor.clanId&&a.mapId===terrain.mapId&&a.alive&&!a.journey).length;
 if(present>=slots)return null;
 const position=sim.clanRank().findIndex(c=>c.id===actor.clanId);
 if(position<0||position>7)return null;
 const inset=400,w=terrain.width,h=terrain.height;
 const anchors=[[inset,inset],[w-inset,inset],[inset,h-inset],[w-inset,h-inset],[w/2,inset],[inset,h/2],[w-inset,h/2],[w/2,h-inset]];
 const [x,y]=anchors[position];
 return terrain.nearest(x+(sim.rng()-.5)*240,y+(sim.rng()-.5)*240);
}
// Higher-tier fields are entered through the actual final gate, including restored journeys.
export function journeyArrival(maps,journey){
 const route=journey.route;if(!route?.length)return undefined;
 const p=maps[route.at(-2)]?.portals.find(g=>g.to===journey.to)?.arrival;return p?{...p,edgeEntry:true}:undefined;
}
// Gates stay fixed; only arrival is spread over the destination edge.
export function entryPoint(terrain,anchor,rng){
 const edge=anchor.entryEdge??(anchor.x<terrain.width/2?'west':'east');
 const horizontal=edge==='north'||edge==='south';
 const length=horizontal?terrain.width:terrain.height;
 const depth=horizontal?terrain.height:terrain.width;
 const inset=400,margin=160;
 const fixed=edge==='west'||edge==='north'?inset:depth-inset;
 const sample=()=>{
  const along=margin+rng()*(length-2*margin);
  return horizontal?{x:along,y:fixed}:{x:fixed,y:along};
 };
 for(let i=0;i<64;i++){
  const point=sample();
  if(terrain.walkable(point.x,point.y))return point;
 }
 const point=sample();
 return terrain.nearest(point.x,point.y);
}
const EVENT_EDGES=['west','east','north','south'];
export const eventEntryPoint=(terrain,rng)=>entryPoint(terrain,{entryEdge:EVENT_EDGES[Math.floor(rng()*EVENT_EDGES.length)]},rng);
