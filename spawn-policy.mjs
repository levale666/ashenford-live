export const bossPoint=terrain=>terrain.nearest(terrain.width/2,terrain.height/2);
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
