import{t as localize}from'./language/index.mjs';
import{ITEMS,GRADES,QUALITIES,itemFor,itemBaseId,gradeForLevel}from'./rules.mjs';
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
 const tiers=QUALITIES.length-1,lastTier=GRADES.length*tiers;
 const target=Math.min(rank,(gradeForLevel(actor.level)+1)*tiers);
 const grade=Math.floor((target-1)/tiers),tier=(target-1)%tiers+1;
 const alchemyEnchant=target===lastTier?Math.min(MAX_ENCHANT,rank-lastTier):0;
 const advance=learnedRank&&alchemyEnchant>0?1:0;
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
  const enchant=converting?Math.max(existing,alchemyEnchant):Math.max(existing,alchemyEnchant,Math.min(MAX_ENCHANT,existing+advance));
  if(ITEMS[baseId]&&(converting||enchant!==existing))upgrades.push({slot,id,baseId,enchant});
 }
 if(!upgrades.length)return false;
 changeBuffs(actor,()=>{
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
 actor.farmProfile=null;
 return true;
}

function enchantInventoryCopies(sim,actor,id,count,enchant){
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
  if(actor[key]?.includes(id))actor[key]=actor[key].flatMap(queued=>queued===id?spare:[queued]);
 }
 let freeIndex=0;
 for(const [slot,former]of Object.entries(actor.recentlyUnequippedJewelry||{})){
  if(former===id&&spare[freeIndex])actor.recentlyUnequippedJewelry[slot]=spare[freeIndex++];
 }
 removeInventoryCopies(actor,id,count);
}

export function enchantClanWithAlchemy(sim,learner,rank){
 const enchant=rank===29?3:rank===30?5:0;
 if(learner.type!=='necromage'||!enchant||!learner.clanId)return;
 const clan=sim.clans.find(c=>c.id===learner.clanId);
 if(!clan)return;
 for(const actor of sim.members(clan)){
  const upgrades=Object.entries(actor.inventory).filter(([id,count])=>{
   const item=itemFor(actor,id);
   return count>0&&item?.slot&&!item.starter&&(item.enchant||0)<enchant;
  });
  if(!upgrades.length)continue;
  let count=0;
  changeBuffs(actor,()=>{
   for(const [id,copies]of upgrades){
    const record=actor.gearInstances?.[id];
    if(record)record.enchant=enchant;
    else enchantInventoryCopies(sim,actor,id,copies,enchant);
    count+=copies;
   }
  });
  actor.farmProfile=null;
  if(actor.isPlayer)recordClanAlchemy(sim,learner,enchant,count);
 }
}

export function restoreNecromageGear(sim){
 for(const a of sim.allActors){
  if(a.type!=='necromage')continue;
  upgradeAlchemyGear(sim,a);
  if(a.isPlayer)continue;
  a.enchantJob=null;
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
