import{lateEvent,lateEventMap}from'./late-event-policy.mjs';
import{t as localize}from'./language/index.mjs';
const eventKeys={special:'interface.event.special',clearing:'interface.event.clearing',boss:'interface.event.boss'};
export const worldLocationEventLabel=kind=>kind?localize(eventKeys[kind]):'';

export function worldLocationEvent(sim,mapId,dungeonsOpen=false){
 const late=lateEvent(sim);
 if(late&&lateEventMap(late)===mapId)return ['goldStag','shadowKing','ellie'].includes(late.phase)?'boss':late.phase==='eggs'||late.phase==='giantEgg'?'special':'clearing';
 const event=mapId==='spiders'?sim.spiderEvent:mapId==='crypt'?sim.cryptEvent:mapId==='castle'?sim.castleEvent:null;
 if(event?.phase==='boss')return'boss';
 if(event?.phase==='wave'||mapId==='castle'&&event?.phase==='armed')return'clearing';
 if(mapId==='phantom'&&sim.ghostHunt?.active)return'special';
 if(mapId==='dungeon'&&(dungeonsOpen||Object.values(sim.dungeons?.parties||{}).some(p=>p.phase==='active')))return'special';
 return null;
}
