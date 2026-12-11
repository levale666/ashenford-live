import{t as localize}from'./language/index.mjs';
import{leaderControls}from'./leader-mode.mjs';
import{ITEMS,SLOTS,gradeForLevel,compatibleItem,itemFor,itemStat,instanceItem,enchantCost,enchantChance,canEnchantItem,freeCount,marketItem}from'./rules.mjs';
import{MAX_ENCHANT,MAX_LEVEL}from'./progression-limits.mjs';
import{auctionFunds}from'./wallet.mjs';
import{MAPS}from'./world.mjs';
export const ENCHANT_AI={1:localize("bot-enchant.random-item"),2:localize("bot-enchant.even-rotation"),3:localize("bot-enchant.prioritize-up-to-3")};
const group=i=>i.epic?0:['ring','ear','amulet'].includes(i.slot)?1:i.slot==='weapon'?2:3;
const botEnchantCap=item=>!item.epic&&item.grade===5&&item.tier<3?3:MAX_ENCHANT;
export function bestGradeItem(a,slot){const key=slot.replace(/[12]$/,'');return Object.values(ITEMS).find(i=>!i.dropOnly&&!i.starter&&i.grade===gradeForLevel(a.level)&&i.tier===3&&i.slot===key&&compatibleItem(a,i));}
export function enchantReadiness(a){
 if(a.type==='necromage'){
  const ready=Object.values(a.equipment).some(id=>{const item=itemFor(a,id);return item?.slot&&!item.starter&&canEnchantItem(a,item)&&(item.enchant||0)<MAX_ENCHANT;});
  return{ready,endgame:ready&&a.level>=100};
 }
 if(a.level>=MAX_LEVEL)return{ready:true,endgame:true};
 const slots=Object.keys(SLOTS),ready=slots.every(slot=>{const i=itemFor(a,a.equipment[slot]),best=bestGradeItem(a,slot);return !!(i&&!i.starter&&(i.epic||best&&compatibleItem(a,i)&&itemStat(i)>=itemStat(best)));});
 const endgame=ready&&a.level>=100&&slots.every(slot=>{const i=itemFor(a,a.equipment[slot]);return i.epic||i.grade===5&&i.tier===3;});return{ready,endgame};
}
const enchantQuotes=new Map();
function quotesFor(baseId){
 if(enchantQuotes.has(baseId))return enchantQuotes.get(baseId);
 const base=ITEMS[baseId];
 const quote={...base,enchant:0},levels=[{stat:itemStat(base),cost:0}];
 for(let rank=1;rank<=MAX_ENCHANT;rank++){
  const cost=levels[rank-1].cost+enchantCost(quote)/enchantChance(quote);
  quote.enchant=rank;
  const next=instanceItem({baseId,enchant:rank});
  levels.push({stat:itemStat(next),cost});
 }
 enchantQuotes.set(baseId,levels);
 return levels;
}

export function projectedEnchantStat(item,id,coins){
 const rank=item.enchant||0,cap=botEnchantCap(item);
 if(coins<0||rank>=cap)return itemStat(item);
 const levels=quotesFor(item.baseId||id),current=levels[rank];
 // Round the summed expected cost once, with a tolerance for whole-coin floating point noise.
 return levels.findLast((level,index)=>index<=cap&&Math.ceil(level.cost-current.cost-1e-7)<=coins)?.stat??itemStat(item);
}

function usefulSpare(a,i){
 if(!i?.slot||!compatibleItem(a,i))return false;
 const slots=i.slot==='ring'?['ring1','ring2']:i.slot==='ear'?['ear1','ear2']:[i.slot];
 return slots.some(slot=>{
  const worn=itemFor(a,a.equipment[slot]);
  return !worn||!worn.epic&&itemStat(i)>itemStat(worn);
 });
}
export function cleanBotInventory(sim,a){
 if(a.isPlayer)return{count:0,coins:0};let count=0,coins=0;
 for(const lot of [...sim.market])if(lot.seller===a.id&&marketItem(lot)?.epic)sim.cancelListing(a,lot.id);
 for(const id of Object.keys(a.inventory)){
  const i=itemFor(a,id);let n=freeCount(a,id);if(!i||!n)continue;
  if(i.material){const before=auctionFunds(a);if(sim.sell(a,id,true)){count+=n;coins+=auctionFunds(a)-before;}continue;}
  if(i.starter){while(n-->0)sim.discard(a,id);continue;}
  if(!i.slot||i.epic||usefulSpare(a,i))continue;
  // Ordinary equipment goes to the market, never to the NPC shop.
  while(freeCount(a,id)>0)if(!sim.listItem(a,id))break;
 }
 a.pendingListings=[];a.lastJunkSale={at:sim.time,count,coins};return{count,coins};
}
export function nextEnchantSlot(sim,a){
 const job=a.enchantJob;if(!job)return null;
 let picks=Object.keys(SLOTS).map(slot=>({slot,i:itemFor(a,a.equipment[slot])})).filter(p=>p.i&&!p.i.starter&&(p.i.enchant||0)<(job.overcap?botEnchantCap(p.i):3)&&!sim.enchantReason(a,p.slot));
 if(!picks.length)return null;
 const rank=p=>p.i.enchant||0,priority=p=>group(p.i),byRound=(x,y)=>rank(x)-rank(y)||priority(x)-priority(y)||x.slot.localeCompare(y.slot);
 if(job.algorithm===1)return picks[Math.min(picks.length-1,Math.floor(sim.rng()*picks.length))].slot;
 if(job.algorithm===3){const stage=p=>priority(p)===0&&rank(p)<1?0:priority(p)===1&&rank(p)<1?1:priority(p)===2&&rank(p)<1?2:priority(p)===0&&rank(p)<3?3:priority(p)===1&&rank(p)<3?4:priority(p)===2&&rank(p)<3?5:priority(p)===3&&rank(p)<3?6:7;picks.sort((x,y)=>stage(x)-stage(y)||byRound(x,y));}
 else picks.sort(byRound);
 return picks[0].slot;
}
export function processEnchantJob(sim,a,budget=16){
 if(a.enchantJob&&a.level>=MAX_LEVEL)a.enchantJob.remaining=null;
 let spent=0;while(a.enchantJob&&spent<budget){const slot=nextEnchantSlot(sim,a);if(!slot){a.enchantJob=null;break;}
  const result=sim.enchant(a,slot);if(!result.ok){a.enchantJob=null;break;}spent++;const log=a.enchantLedger;log.attempts++;log.spent+=result.cost;log.successes+=Number(result.success);log.lastSlot=slot;
  a.economyDecision={model:a.economyModel,kind:'enchant',id:slot,success:result.success,at:sim.time};
  if(a.enchantJob.remaining!==null&&--a.enchantJob.remaining<=0)a.enchantJob=null;
 }
 return spent;
}
export function prepareBotEnchant(sim,a){
 const visit=a.townVisit||0;
 if(sim.dungeonShopActor!==a){
  if(a.enchantPreparedVisit===visit)return;
  a.enchantPreparedVisit=visit;
 }
 const readiness=enchantReadiness(a);
 a.enchantLedger={visit,at:sim.time,attempts:0,successes:0,spent:0,ready:readiness.ready,endgame:readiness.endgame,algorithm:a.enchantAI};
 if(!readiness.ready){a.enchantJob=null;return;}
 const overcap=a.level>=100||sim.rng()<(a.traits.enchanter||1)/10;
 a.enchantJob={algorithm:a.enchantAI||2,overcap,remaining:readiness.endgame?null:1};processEnchantJob(sim,a,16);
}
// Spread mass city arrivals over frames; each visit still spends its entire
// available endgame budget without a busy loop.
export function tickEnchantJobs(sim,budget=64){
 const actors=sim.allActors,n=actors.length;if(!n)return;let checked=0,index=(sim.enchantCursor||0)%n;
 while(checked<n&&budget>0){
  const a=actors[index];
  if(!a.isPlayer&&!a.tournamentTownVisit&&a.alive&&!a.journey&&MAPS[a.mapId]?.city&&a.enchantJob&&!leaderControls(sim,a)){
   budget-=processEnchantJob(sim,a,Math.min(16,budget));
  }
  index=(index+1)%n;checked++;
 }
 sim.enchantCursor=index;
}
