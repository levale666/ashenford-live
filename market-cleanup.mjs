import{rebirthWorld}from'./world-survival.mjs';
import{GRADES,SLOTS,gradeForLevel,itemFor,marketItem}from'./rules.mjs';

const MARKET_CLEANUP_INTERVAL=1800;
export const nextMarketCleanupAt=time=>(Math.floor(time/MARKET_CLEANUP_INTERVAL)+1)*MARKET_CLEANUP_INTERVAL;

const MAX_GRADE=GRADES.length-1;
const slots=Object.keys(SLOTS);
function lowestBotGrade(actors){
 let grade=null;
 for(const actor of actors){
  if(actor.isPlayer)continue;
  grade=Math.min(grade??MAX_GRADE,gradeForLevel(actor.level));
  for(const slot of slots){
   const item=itemFor(actor,actor.equipment[slot]);
   grade=Math.min(grade,item?.epic?MAX_GRADE:item?.grade??0);
   if(grade===0)return 0;
  }
 }
 return grade;
}

const persistentMarket=sim=>rebirthWorld(sim)||sim.worldSettings?.aging;
export const commonMarketClosed=sim=>sim.marketCleanupAt===null&&!persistentMarket(sim);

export function restoreMarketCleanup(sim,saved){
 // Transient renderer hint, recomputed on load and at the existing market sweep.
 sim.marketMinimumGrade=persistentMarket(sim)?0:(lowestBotGrade(sim.allActors)??0);
 if(persistentMarket(sim))return null;
 const deadline=saved.marketCleanupAt;
 if(deadline===null&&(saved.rulesPatch>=79||lowestBotGrade(sim.allActors)===MAX_GRADE)){
  sim.market=[];
  return null;
 }
 return Number.isFinite(deadline)&&deadline>=0?deadline:nextMarketCleanupAt(sim.time);
}

export function tickClassicMarket(sim){
 if(persistentMarket(sim)||sim.marketCleanupAt===null||sim.time<sim.marketCleanupAt)return;
 sim.marketCleanupAt=nextMarketCleanupAt(sim.time);
 const grade=lowestBotGrade(sim.allActors);
 sim.marketMinimumGrade=grade??0;
 if(grade===MAX_GRADE){
  sim.market=[];
  sim.marketCleanupAt=null;
 }else if(grade>0&&sim.market.length){
  sim.market=sim.market.filter(lot=>(marketItem(lot)?.grade??0)>=grade);
 }
}
