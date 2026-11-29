import{t as localize}from'./language/index.mjs';
export function bossHealthView(m){
 const maxHp=Math.max(0,m?.maxHp||0),hp=Math.min(maxHp,Math.max(0,m?.hp||0));
 const percent=maxHp?100*hp/maxHp:0;
 return{name:m?.name||localize("event-presentation.boss"),hp:Math.ceil(hp),maxHp,percent,value:Math.round(percent*10)/10};
}
export const localMobCount=(sim,mapId=sim.viewMapId)=>sim.allMobs.filter(m=>m.mapId===mapId&&m.alive).length;
