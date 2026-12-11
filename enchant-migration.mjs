import{ITEMS,enchantChance,legacyEnchantCost,usesSEnchantScale}from'./rules.mjs';
import{MAX_ENCHANT}from'./progression-limits.mjs';

// Temporary migration for saves made before the 0.93 smith rebalance.
export function migrateOldSEnchants(sim){
 const actors=new Map(sim.allActors.map(actor=>[actor.id,actor]));
 const clanCaps=new Map();
 for(const actor of sim.allActors){
  const bonus=Math.min(5,(actor.skills?.alchemy||0)-25);
  if(actor.type==='necromage'&&bonus>0&&actor.clanId&&!actor.retiredLife&&!actor.awaitingClass&&!actor.eliminated)
   clanCaps.set(actor.clanId,Math.max(clanCaps.get(actor.clanId)||3,bonus));
 }
 const refunds=new Map();

 function reset(actor,record,compensate){
  const rank=record?.enchant,base=ITEMS[record?.baseId];
  const cap=clanCaps.get(actor?.clanId)||3;
  if(!actor||actor.type==='necromage'||!Number.isSafeInteger(rank)||rank<=cap||!usesSEnchantScale(base))return record;
  if(compensate){
   let singleAttempts=refunds.get(actor)||0;
   for(let target=cap+1;target<=Math.min(rank,MAX_ENCHANT);target++)singleAttempts+=legacyEnchantCost(base,target);
   refunds.set(actor,singleAttempts);
  }
  return {...record,enchant:cap};
 }

 for(const actor of sim.allActors){
  for(const [id,record] of Object.entries(actor.gearInstances||{})){
   const next=reset(actor,record,true);
   if(next!==record){actor.gearInstances[id]=next;actor.farmProfile=null;}
  }
 }
 sim.market=sim.market.map(lot=>{
  const instance=reset(actors.get(lot.seller),lot.instance,true);
  return instance===lot.instance?lot:{...lot,instance};
 });
 // A fight in progress has its own copies of the equipment.
 for(const fighter of sim.tournamentArena?.allActors||[]){
  for(const [id,record] of Object.entries(fighter.gearInstances||{}))fighter.gearInstances[id]=reset(fighter,record,false);
 }
 const successRate=enchantChance({enchant:3});
 for(const [actor,amount] of refunds)actor.coins+=Math.round(amount/successRate);
}
