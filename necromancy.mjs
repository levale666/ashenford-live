import{MAPS}from'./world.mjs';
import{refreshEquipmentAppearance}from'./equipment-appearance.mjs';
import{tournamentActionReason}from'./tournament-rules.mjs';
import{masteryGear}from'./mastery.mjs';
import{t as localize}from'./language/index.mjs';
import{ITEMS,GRADES,QUALITIES,itemFor,itemBaseId,gradeForLevel,canEnchantItem}from'./rules.mjs';
import{MAX_ENCHANT,compareLevelRank}from'./progression-limits.mjs';
import{changeBuffs}from'./actor-effects.mjs';
import{removeInventoryCopies}from'./inventory-counts.mjs';
import{actorById}from'./actor-lookup.mjs';
import{markPvp}from'./rest-policy.mjs';
import{noteCombat}from'./safe-farm.mjs';
import{recordClanAlchemy}from'./world-journal.mjs';
import{sameDungeonInstance}from'./dungeon-rules.mjs';

function addAlchemyInstance(sim,actor,baseId,enchant,record){
 const id='gear'+(++sim.nextItem);
 (actor.gearInstances??={})[id]={...record,baseId,enchant};
 actor.inventory[id]=1;
 return id;
}

export function upgradeAlchemyGear(sim,actor,{learnedRank=false}={}){
 const rank=actor.type==='necromage'&&actor.skills.alchemy;
 if(!rank)return false;
 const tiers=QUALITIES.length-1;
 const target=Math.min(rank,(gradeForLevel(actor.level)+1)*tiers);
 const grade=Math.floor((target-1)/tiers),tier=(target-1)%tiers+1;
 const upgrades=[];
 for(const [slot,id] of Object.entries(actor.equipment)){
  const item=itemFor(actor,id);
  if(!item?.slot||item.epic||!actor.inventory[id])continue;
  const converting=item.grade*tiers+item.tier<target;
  let baseId=itemBaseId(actor,id);
  if(converting){
   const prefix=item.slot==='weapon'?`w_${actor.type}`:item.armor?`a_${item.armor}_${slot}`:`j_${item.slot}`;
   baseId=`${prefix}_${grade}_${tier}`;
  }
  const existing=item.enchant||0;
  const enchant=existing;
  if(ITEMS[baseId]&&(converting||enchant!==existing))upgrades.push({slot,id,baseId,enchant});
 }
 if(upgrades.length)changeBuffs(actor,()=>{
  for(const {slot,id,baseId,enchant} of upgrades){
   const instance=actor.gearInstances?.[id];
   if(instance&&actor.inventory[id]===1){
    actor.gearInstances[id]={...instance,baseId,enchant};
    continue;
   }
   removeInventoryCopies(actor,id);
   let replacement=baseId;
   if(instance||enchant)replacement=addAlchemyInstance(sim,actor,baseId,enchant,instance);
   else actor.inventory[replacement]=(actor.inventory[replacement]||0)+1;
   actor.equipment[slot]=replacement;
  }
 });
 if(upgrades.length){actor.farmProfile=null;refreshEquipmentAppearance(actor);masteryGear(sim,actor);}
 let enchanted=0;
 if(learnedRank&&rank>=19&&rank<=21){
  const cap=rank-16,items=Object.entries(actor.inventory).filter(([id,count])=>{const item=itemFor(actor,id);return count>0&&item?.slot&&!item.starter&&canEnchantItem(actor,item);});
  const total=items.reduce((sum,[,count])=>sum+count,0);
  if(total){
   let pick=Math.floor(sim.rng()*total),selected;
   for(const entry of items){pick-=entry[1];if(pick<0){selected=entry;break;}}
   const id=selected[0],item=itemFor(actor,id);
   if((item.enchant||0)<cap){
    changeBuffs(actor,()=>{
     if(actor.gearInstances?.[id])actor.gearInstances[id].enchant=cap;
     else enchantInventoryCopies(sim,actor,id,1,cap);
    });
    actor.farmProfile=null;masteryGear(sim,actor);enchanted=1;
   }
  }
 }else if(learnedRank&&rank>=22){
  enchanted=enchantAlchemyItems(sim,actor,rank<=25?rank-21:Math.min(5,rank-25));
 }
 return !!(upgrades.length||enchanted);
}

function enchantInventoryCopies(sim,actor,id,count,enchant){
 const partial=(actor.inventory[id]||0)>count;
 const slots=Object.keys(actor.equipment).filter(slot=>actor.equipment[slot]===id);
 const spare=[];
 for(let copy=0;copy<count;copy++){
  const instance=addAlchemyInstance(sim,actor,id,enchant);
  const slot=slots[copy];
  if(slot)actor.equipment[slot]=instance;
  else spare.push(instance);
 }
 // Preserve pending gifts, listings and the previous jewelry selection.
 for(const key of ['pendingListings','clanDisplacedEpics']){
  if(!partial&&actor[key]?.includes(id))actor[key]=actor[key].flatMap(queued=>queued===id?spare:[queued]);
 }
 let freeIndex=0;
 for(const [slot,former]of Object.entries(actor.recentlyUnequippedJewelry||{})){
  if(!partial&&former===id&&spare[freeIndex])actor.recentlyUnequippedJewelry[slot]=spare[freeIndex++];
 }
 removeInventoryCopies(actor,id,count);
}

const clanAlchemyEnchant=rank=>rank>=26?Math.min(5,rank-25):0;

export function clanAlchemyBonus(sim,actor=sim.player){
 if(sim.isTournamentArena||!actor?.clanId||!sim.clans.some(c=>c.id===actor.clanId))return null;
 let learner=null;
 for(const member of sim.allActors){
  if(member.clanId!==actor.clanId||member.type!=='necromage'||member.retiredLife||member.eliminated||member.awaitingClass)continue;
  if(clanAlchemyEnchant(member.skills?.alchemy)&&(!learner||member.skills.alchemy>learner.skills.alchemy))learner=member;
 }
 return learner?{learner,enchant:clanAlchemyEnchant(learner.skills.alchemy)}:null;
}

function alchemyItems(actor,enchant,ids){
 const entries=ids?[...new Set(ids)].map(id=>[id,actor.inventory[id]||0]):Object.entries(actor.inventory);
 return entries.filter(([id,count])=>{
  const item=itemFor(actor,id);
  return count>0&&item?.slot&&!item.starter&&canEnchantItem(actor,item)&&(item.enchant||0)<enchant;
 });
}

function enchantAlchemyItems(sim,actor,enchant,ids){
 const upgrades=alchemyItems(actor,enchant,ids);
 if(!upgrades.length)return 0;
 let count=0;
 changeBuffs(actor,()=>{
  for(const [id,copies]of upgrades){
   const record=actor.gearInstances?.[id];
   if(record)record.enchant=enchant;
   else enchantInventoryCopies(sim,actor,id,copies,enchant);
   count+=copies;
  }
 });
 actor.farmProfile=null;masteryGear(sim,actor);
 return count;
}

export function heroClanAlchemyOffer(sim){
 const actor=sim.player,bonus=clanAlchemyBonus(sim,actor);
 const reason=tournamentActionReason(sim)||(!actor.alive||actor.retiredLife||actor.eliminated||actor.awaitingClass?localize('clan-transfer.character-is-unconscious'):
  !MAPS[actor.mapId]?.city?localize('inventory.visit-a-blacksmith-in-town'):
  !actor.clanId?localize('clan-alchemy.no-clan'):!bonus?localize('clan-alchemy.no-alchemist'):
  !alchemyItems(actor,bonus.enchant).length?localize('clan-alchemy.complete'):'');
 return {...bonus,reason};
}

export function applyHeroClanAlchemy(sim){
 const offer=heroClanAlchemyOffer(sim);
 if(offer.reason)return {ok:false,reason:offer.reason};
 const count=enchantAlchemyItems(sim,sim.player,offer.enchant);
 if(count)recordClanAlchemy(sim,offer.learner,offer.enchant,count);
 return {ok:true,enchant:offer.enchant,count};
}

export function applyBotClanAlchemy(sim,actor,id){
 if(actor.isPlayer||sim.isTournamentArena)return 0;
 const item=itemFor(actor,id);
 if(!item?.slot||item.starter||(!item.epic&&(item.grade!==5||item.tier!==3))||(item.enchant||0)>=5)return 0;
 const bonus=clanAlchemyBonus(sim,actor);
 return bonus?enchantAlchemyItems(sim,actor,bonus.enchant,[id]):0;
}

export function enchantClanWithAlchemy(sim,learner,rank){
 const enchant=clanAlchemyEnchant(rank);
 if(learner.type!=='necromage'||!enchant||!learner.clanId)return;
 const clan=sim.clans.find(c=>c.id===learner.clanId);
 if(!clan)return;
 for(const actor of sim.members(clan)){
  const count=enchantAlchemyItems(sim,actor,enchant);
  if(count&&actor.isPlayer)recordClanAlchemy(sim,learner,enchant,count);
 }
}

export function restoreNecromageGear(sim){
 for(const a of sim.allActors){
  if(a.type!=='necromage')continue;
  upgradeAlchemyGear(sim,a);
  if(a.isPlayer)continue;
  a.pendingListings=[];
 }
}

const servantsByMaster=new WeakMap();
const clanSeniorsByWorld=new WeakMap();

export function clearPuppetRole(a){
 delete a.puppetMasterId;
 servantsByMaster.delete(a);
}

function assignPuppetRoles(members){
 for(const a of members)clearPuppetRole(a);
 const senior=members.sort(compareLevelRank)[0];
 if(members.length<2||senior.level<45||!senior.skills.puppets)return senior;
 for(const a of members)a.puppetMasterId=senior.id;
 servantsByMaster.set(senior,members.filter(a=>a!==senior));
 return senior;
}

export function refreshPuppetClan(sim,clanId){
 if(!clanId)return;
 const members=sim.allActors.filter(a=>a.type==='necromage'&&a.clanId===clanId&&!a.retiredLife&&!a.awaitingClass&&!a.eliminated);
 const senior=assignPuppetRoles(members);
 let clanSeniors=clanSeniorsByWorld.get(sim);
 if(!clanSeniors)clanSeniorsByWorld.set(sim,clanSeniors=new Map());
 if(senior)clanSeniors.set(clanId,senior);
 else clanSeniors.delete(clanId);
}

export function refreshPuppetSeniority(sim,actor){
 const senior=clanSeniorsByWorld.get(sim)?.get(actor.clanId);
 if(!senior||actor!==senior&&compareLevelRank(actor,senior)<0)refreshPuppetClan(sim,actor.clanId);
}

export function restorePuppetClans(sim){
 clanSeniorsByWorld.delete(sim);
 const clans=new Set();
 for(const a of sim.allActors){
  clearPuppetRole(a);
  if(a.type==='necromage'&&a.clanId)clans.add(a.clanId);
 }
 for(const clanId of clans)refreshPuppetClan(sim,clanId);
}

export function bindArenaPuppets(arena){
 const necromages=arena.allActors.filter(a=>a.type==='necromage'&&a.clanId);
 for(const clanId of new Set(necromages.map(a=>a.clanId)))assignPuppetRoles(necromages.filter(a=>a.clanId===clanId));
}

export function puppetExperienceMaster(sim,actor){
 if(actor.type!=='necromage'||!actor.puppetMasterId||actor.puppetMasterId===actor.id)return null;
 return actorById(sim,actor.puppetMasterId,a=>a.type==='necromage'&&a.clanId===actor.clanId&&a.puppetMasterId===a.id&&a.skills.puppets>0)||null;
}

export function puppetDamageTargets(master){
 if(master.type!=='necromage'||master.puppetMasterId!==master.id)return null;
 const servants=servantsByMaster.get(master);
 return servants?.filter(a=>a.alive&&!a.journey&&a.mapId===master.mapId&&sameDungeonInstance(master,a)&&a.clanId===master.clanId&&a.puppetMasterId===master.id)||null;
}

export function damagePuppets(sim,source,targets,incoming,at,meta){
 const share=incoming/targets.length;
 const defeated=[];let dealt=0;
 for(const a of targets){
  const reduction=(a.skills.puppetGuard||0)/100;
  const damage=Math.min(a.hp,share*(1-reduction));
  a.hp-=damage;
  dealt+=damage;
  a.contributors.set(source.id,(a.contributors.get(source.id)||0)+damage);
  markPvp(source,a,at);
  noteCombat(sim,a);
  a.combat=8;a.hitFlash=.17;a.resting=false;
  if(a.returnCast){a.returnCast=null;a.mode=localize("app.damage-interrupted-return-to-town");sim.emit('returnInterrupted',{actor:a});}
  sim.emit('damage',{target:a,amount:damage,critical:!!meta?.critical,opening:!!meta?.opening});
  if(a.hp<=0)defeated.push(a);
 }
 for(const a of defeated)if(a.alive&&a.hp<=0)sim.kill(a,source,at);
 return dealt;
}
