import{t as localize}from'./language/index.mjs';
import{distance}from'./world.mjs';
import{canRest}from'./rest-policy.mjs';
import{leaderControls}from'./leader-mode.mjs';
export const TOWN_ROAMER_MIN=5,TOWN_ROAMERS=20;
export const townRoamerLimit=value=>Number.isFinite(value)?Math.min(TOWN_ROAMERS,Math.max(TOWN_ROAMER_MIN,Math.round(value))):TOWN_ROAMERS;
export function townArrivalByLevel(sim,actor,index){
 const mapId=actor.level>=100?'traden':actor.level>=50?'wilten':actor.level>=16?'mored':'town';
 const col=index%20,row=Math.floor(index/20)%20;
 return {mapId,...sim.terrains[mapId].nearest(485+col*110,510+row*65)};
}
const seatCache=new WeakMap();
function seatsFor(t,needed){
 const cached=seatCache.get(t);if(cached?.length>=needed)return cached;
 const points=[],seen=new Set();
 // The coarse grid keeps people apart; the fine grid supports growing populations.
 for(const step of [100,50,25]){
  for(let y=420;y<t.height-220;y+=step)for(let x=420;x<t.width-420;x+=step){
   const key=x+':'+y;
   if(seen.has(key)||!t.walkable(x,y)||t.npcs.some(n=>distance(n,{x,y})<125)||t.portals.some(g=>distance(g,{x,y})<180)||t.buildings.some(b=>distance(b,{x,y})<(b.kind===5?260:90)))continue;
   points.push({x,y});seen.add(key);
  }
  if(points.length>=needed)break;
 }
 seatCache.set(t,points);return points;
}
export function updateTownCrowds(sim){
 if(sim.time<(sim.townCrowdsAt||0))return;
 sim.townCrowdsAt=sim.time+1;sim.townCrowds=new Set();
 const groups=new Map();
 for(const a of sim.allActors){if(a.isPlayer||!a.alive||a.journey||a.dungeonPartyId||!sim.terrains[a.mapId]?.city||leaderControls(sim,a))continue;const list=groups.get(a.mapId)||[];list.push(a);groups.set(a.mapId,list);}
 const limit=townRoamerLimit(sim.townRoamerLimit);
 for(const[mapId,actors]of groups){
  const overflow=actors.slice(limit),t=sim.terrains[mapId],points=overflow.length?seatsFor(t,overflow.length):[],used=new Set();
  for(const a of actors.slice(0,limit))if(a.townSeat){a.townSeat=null;a.resting=false;a.restReason='';a.path=[];a.think=0;}
  for(const a of overflow)if(a.townSeat?.mapId===mapId)used.add(a.townSeat.key);
  for(const a of overflow){
   sim.townCrowds.add(a.id);
   if(a.townSeat?.mapId!==mapId){
    let index=[...a.id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0)%Math.max(1,points.length),tries=0;
    while(used.has(index)&&tries++<points.length)index=(index+1)%points.length;
    const p=points[index]||t.nearest(a.x,a.y);
    a.townSeat={mapId,key:index,...p};used.add(index);a.think=0;
   }
   if(!a.destination)townIdle(sim,a);
  }
 }
}
export function townIdle(sim,a){
 if(!sim.townCrowds?.has(a.id)){a.resting=false;a.restReason='';return false;}
 const seat=a.townSeat;if(!seat||seat.mapId!==a.mapId)return false;
 a.path=[];a.moving=false;
 if(!canRest(a,sim.time)){a.resting=false;a.restReason='';a.mode=localize("town-idle.town-resting-is-temporarily-unavailable");return true;}
 // Place seated bots directly so a crowded arrival cannot start dozens of walks.
 a.x=seat.x;a.y=seat.y;
 a.resting=true;a.restReason='town';a.mode=localize("town-idle.town-resting-until-departure");return true;
}
