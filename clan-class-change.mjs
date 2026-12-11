import{t}from'./language/index.mjs';
import{CLASSES,ITEMS,SKILLS,skillMatches,skillLevel,skillPrice,itemFor,enchantCost,canEnchantItem,stats}from'./rules.mjs';
import{MAX_ENCHANT}from'./progression-limits.mjs';
import{bestGradeItem}from'./bot-enchant.mjs';
import{isClanOfficer}from'./clan-policy.mjs';
import{tournamentActionReason}from'./tournament-rules.mjs';
import{clanLedger}from'./clan-ledger.mjs';
import{redistributeClassGear}from'./clan-transfer.mjs';
import{creditCoins}from'./wallet.mjs';
import{changeBuffs}from'./actor-effects.mjs';
import{refreshPuppetClan}from'./necromancy.mjs';
import{armImmortal}from'./immortal-warrior.mjs';
import{MAPS}from'./world.mjs';

const gearSlots=['weapon','head','body','legs','gloves','boots'];
export function classEnchantBudget(item,limit){
 let total=0;
 for(let rank=0;rank<limit;rank++)total+=enchantCost({...item,enchant:rank})/(rank<3?1:.2);
 return Math.ceil(total);
}
export function clanClassManager(sim,actor){
 const hero=sim.player,clan=sim.clans.find(c=>c.id===hero.clanId);
 return !!(clan&&hero.alive&&!hero.eliminated&&!hero.awaitingClass&&
  (clan.leader===hero.id||isClanOfficer(hero,clan))&&actor&&!actor.isPlayer&&
  sim.allActors.includes(actor)&&actor.clanId===clan.id&&!actor.retiredLife&&!actor.eliminated);
}
export function clanClassChangePlan(sim,actor,type){
 const hero=sim.player,clan=sim.clans.find(c=>c.id===hero.clanId),valid=Object.hasOwn(CLASSES,type);
 const projected={...actor,type:valid?type:actor?.type},gear=[],training=[];
 if(valid&&actor){
  for(const slot of gearSlots){
   const oldId=actor.equipment[slot],old=itemFor(actor,oldId);
   if(slot!=='weapon'&&old?.armor===CLASSES[type].armor)continue;
   const item=bestGradeItem(projected,slot);
   if(!item)continue;
   const id=Object.keys(ITEMS).find(id=>ITEMS[id]===item),limit=canEnchantItem(projected,item)?Math.min(MAX_ENCHANT,old?.enchant||0):0;
   gear.push({slot,id,oldId,limit,price:item.price,enchant:classEnchantBudget(item,limit)});
  }
  for(const[id,skill]of Object.entries(SKILLS)){
   if(skill.universal||skill.disabled||!skillMatches(projected,skill))continue;
   // Equipping the new weapon grants its basic attack rank for free.
   const known=Math.max(actor.skills[id]||0,id==='basic_'+CLASSES[type].family?1:0);
   let rank=known,cost=0;
   while(rank<(skill.maxRank||30)&&skillLevel(id,rank+1)<=actor.level)cost+=skillPrice(id,++rank);
   if(rank>known)training.push({id,rank,cost});
  }
 }
 const gearCost=gear.reduce((n,g)=>n+g.price,0),skillCost=training.reduce((n,s)=>n+s.cost,0),
  enchantBudget=gear.reduce((n,g)=>n+g.enchant,0),cost=gearCost+skillCost+enchantBudget,
  bank=Math.max(0,clan?.bank||0),cash=Math.max(0,hero.coins||0),
  bankContribution=Math.min(bank,cost),playerContribution=cost-bankContribution;
 const reason=!clanClassManager(sim,actor)?t('class-change.managers-only'):
  !actor.alive?t('class-change.unconscious'):tournamentActionReason(sim)||
  (!valid?t('class-change.choose-class'):actor.type===type?t('class-change.same-class'):
   cost>bank+cash?t('class-change.insufficient'): '');
 const signature=JSON.stringify([actor?.id,actor?.type,actor?.level,actor?.equipment,actor?.gearInstances,actor?.skills,
  clan?.id,clan?.leader,hero.clanOfficerId,bankContribution,playerContribution,type,gear,training]);
 return{actor,clan,type,gear,training,gearCost,skillCost,enchantBudget,cost,bank,cash,
  bankContribution,playerContribution,signature,reason};
}

export function changeClanClass(sim,actor,type,quote){
 const plan=clanClassChangePlan(sim,actor,type),reason=plan.reason||
  (!quote||quote.signature!==plan.signature?t('class-change.changed'):'');
 if(reason){sim.player.actionError=reason;return false;}
 const ledger=clanLedger(plan.clan,sim.time),from=actor.type,
  cash=actor.coins,reserve=actor.auctionBank||0,shopActor=sim.dungeonShopActor;
 plan.clan.bank=(plan.clan.bank||0)-plan.bankContribution;
 sim.player.coins-=plan.playerContribution;
 // Keep the character's existing savings separate from this one funded request.
 actor.coins=plan.cost;actor.auctionBank=0;actor.enchantJob=null;
 let attempts=0,successes=0,enchantSpent=0;
 try{
  for(const gear of plan.gear){
   const id='gear'+(++sim.nextItem);
   actor.inventory[id]=1;(actor.gearInstances??={})[id]={baseId:gear.id,enchant:0};
   actor.coins-=gear.price;
   sim.equip(actor,id,gear.slot,{classChange:true});
  }
  actor.coins-=plan.skillCost;
  changeBuffs(actor,()=>{for(const skill of plan.training)actor.skills[skill.id]=skill.rank;});
  // The existing enchant roll/cost stays unchanged; 20% is used only in the quote.
  sim.dungeonShopActor=actor;
  const slots=plan.gear.map(g=>({...g}));
  let progressed=true;
  while(progressed){
   progressed=false;
   for(const gear of slots){
    if((itemFor(actor,actor.equipment[gear.slot])?.enchant||0)>=gear.limit)continue;
    const result=sim.enchant(actor,gear.slot);
    if(!result.ok)continue;
    progressed=true;attempts++;successes+=Number(result.success);enchantSpent+=result.cost;
   }
  }
 }finally{
  sim.dungeonShopActor=shopActor;
  const remainder=Math.max(0,actor.coins);
  actor.coins=cash;actor.auctionBank=reserve;
  creditCoins(actor,remainder);
 }
 actor.farmProfile=null;actor.queuedSkill=null;
 const current=stats(actor);actor.maxHp=current.maxHp;actor.maxMp=current.maxMp;
 if(MAPS[actor.mapId]?.city)armImmortal(actor);
 refreshPuppetClan(sim,actor.clanId);
 const remainder=plan.enchantBudget-enchantSpent;
 ledger.classChangePaid=(ledger.classChangePaid||0)+plan.bankContribution;
 ledger.entries.push({kind:'classChange',at:sim.time,actorId:actor.id,actorName:actor.name,
  payerId:sim.player.id,payerName:sim.player.name,from,to:type,cost:plan.cost,
  bankContribution:plan.bankContribution,playerContribution:plan.playerContribution,
  gearCost:plan.gearCost,skillCost:plan.skillCost,enchantSpent,attempts,successes,remainder});
 for(const gear of plan.gear)if(gear.oldId)redistributeClassGear(sim,plan.clan,actor,gear.oldId);
 return true;
}
