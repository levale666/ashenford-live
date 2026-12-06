import{applyBotClanAlchemy}from'./necromancy.mjs';
import{t as localize}from'./language/index.mjs';
import{transferBotSurplus}from'./clan-transfer.mjs';
import{armImmortal}from'./immortal-warrior.mjs';
import{shoppingFunds}from'./wallet.mjs';
import{cleanBotInventory,prepareBotEnchant,projectedEnchantStat}from'./bot-enchant.mjs';
import{botJourneyPlan}from'./bot-travel.mjs';
import{equipOwnedEpics}from'./epic-loot.mjs';
import{finalHuntMap}from'./castle-event.mjs';
import{botFarmAvailable}from'./bot-destination.mjs';
import{endgameDestination,cryptActive}from'./endgame-event.mjs';
import{entryReason,routeReason}from'./travel-policy.mjs';
import{eventParticipant,spiderEntryReason}from'./spider-event.mjs';
import{MAPS,clamp,routeMaps}from'./world.mjs';
import{grantClanBuffs}from'./support.mjs';
import{DUNGEON_MAP}from'./dungeon-rules.mjs';
import{consumeBardTravel}from'./bard-services.mjs';
import{CLASSES,ITEMS,SKILLS,SLOTS,GRADE_LEVELS,skillMatches,skillPrice,maxSkillRank,gradeForLevel,freeCount,itemFor,marketItem,itemStat,compareEquipment,equipmentPriority,uniqueEquipReason,compatibleItem,stats}from'./rules.mjs';
export const ECONOMY_MODELS={balanced:localize("bot-policy.weakest-item"),hunter:localize("bot-policy.weapon-and-damage"),guardian:localize("bot-policy.defense-and-survival"),scholar:localize("bot-policy.skills-and-magic")};
export const travelSeconds=trait=>Math.max(10,Math.min(100,(Number(trait)||1)*10));
const compareShopGrade=(a,b)=>a.grade-b.grade||(a.grade===5?a.tier-b.tier:0);
function equipmentGain(a,current,pick,slot){
 if(current?.epic||pick.i.epic){if(equipmentPriority(current)>equipmentPriority(pick.i))return 0;
 if(equipmentPriority(pick.i)>equipmentPriority(current))return 2;}
 if(!current?.attackBonus&&!current?.defenseBonus&&!pick.i.attackBonus&&!pick.i.defenseBonus)return itemStat(pick.i)>itemStat(current)?(itemStat(pick.i)-itemStat(current))/itemStat(pick.i):0;
 // Percentage jewelry is valued by the resulting character stats, not just its printed armor.
 const preview={...a,equipment:{...a.equipment,[slot]:'__shop_preview'},gearInstances:{...a.gearInstances,__shop_preview:{baseId:pick.i.baseId||pick.id,enchant:pick.i.enchant||0}}},before=stats(a),after=stats(preview),base=before.attack+before.defense,next=after.attack+after.defense;
 return next>base?(next-base)/Math.max(1,next):0;
}
export function pvpChance(sim,a,mapId){let allies=0;for(const b of sim.allActors){if(b===a||!b.alive||b.journey||b.mapId!==mapId)continue;if(a.clanId&&b.clanId===a.clanId)allies++;}return clamp((a.traits.pvp||1)/10+allies*.05,0,1);}
export function chooseHuntMap(sim,a){
 const preferred=endgameDestination(sim,a);
 if(preferred)return preferred;
 if(eventParticipant(sim,a)&&!spiderEntryReason(sim,a,'spiders'))return'spiders';
 const final=finalHuntMap(sim,a);if(final)return final;
 if(a.level>=61)return cryptActive(sim)&&a.level>=71?'lakes':a.level>=71?'crypt':'lakes';
 if(a.level>=51){
  const chance=pvpChance(sim,a,'fallenStars'),chosen=sim.rng()<chance?'fallenStars':'stones';
  a.mapDecision={mapId:chosen,courage:1,pvpChance:chance,at:sim.time};return chosen;
 }
 if(a.level>=31){
  const chosen=a.level>=41?'shadows':'fallen';
  if(!routeReason(sim,a,botJourneyPlan(a,chosen,sim).route)){
   a.mapDecision={mapId:chosen,courage:1,pvpChance:1,at:sim.time};return chosen;
  }
 }
 const fields=Object.entries(MAPS).filter(([id,m])=>id!==DUNGEON_MAP&&!m.city&&!m.pvp&&m.minLevel<=a.level).sort((x,y)=>x[1].minLevel-y[1].minLevel);
 let index=fields.length-1;
 const [,top]=fields[index],courage=index?clamp(((a.traits.courage||1)+a.level-top.minLevel+1)/10,0,1):1;
 if(index&&sim.rng()>=courage)index--;
 const [normal,m]=fields[index],pvp=Object.keys(MAPS).find(k=>MAPS[k].pvp&&MAPS[k].minLevel===m.minLevel);
 const chance=pvp&&!spiderEntryReason(sim,a,pvp)?pvpChance(sim,a,pvp):0,chosen=pvp&&sim.rng()<chance?pvp:normal;
 a.mapDecision={mapId:chosen,courage,pvpChance:chance,at:sim.time};return chosen;
}
export function startJourney(sim,a,to){
 if(!a.isPlayer&&a.enchantJob&&MAPS[a.mapId]?.city)return false;
 if(!a.isPlayer&&!botFarmAvailable(sim,to)||entryReason(sim,a,to)||a.mapId===to)return false;
 const plan=botJourneyPlan(a,to,sim);
 if(!plan.route.length||routeReason(sim,a,plan.route))return false;
 if(a.leaderRelease){a.leaderRelease.returnRequested=true;return true;}
 const bardTravelRank=consumeBardTravel(a),duration=plan.crossings*travelSeconds(a.traits.travel)/(1+bardTravelRank/6);
 if(MAPS[a.mapId].city&&!a.isPlayer){grantClanBuffs(sim,a);armImmortal(a);sim.townCrowdsAt=0;}
 a.journey={from:a.mapId,to,...plan,start:sim.time,until:sim.time+duration,travelModel:64,...(bardTravelRank&&{bardTravelRank})};
 a.townSeat=null;a.resting=false;a.restReason='';a.target=null;a.path=[];a.queuedSkill=null;a.destination=to;a.moving=false;a.mode=(localize("app.traveling") + " ")+MAPS[to].name;return true;
}
const necromageKit={
 head:'a_cloth_head_0_1',legs:'a_cloth_legs_0_1',gloves:'a_cloth_gloves_0_1',boots:'a_cloth_boots_0_1',
 ring1:'j_ring_0_1',ring2:'j_ring_0_1',ear1:'j_ear_0_1',ear2:'j_ear_0_1',amulet:'j_amulet_0_1'
};
function addNecromageKitChoices(sim,a,choices,score){
 for(const [slot,baseId] of Object.entries(necromageKit)){
  if(a.equipment[slot])continue;
  const spare=freeCount(a,baseId)>0?baseId:Object.keys(a.gearInstances||{}).find(id=>
   a.gearInstances[id].baseId===baseId&&freeCount(a,id)>0);
  if(spare)choices.push({score,cost:0,kind:'item',id:spare,slot});
  else if(!sim.purchaseReason(a,baseId))choices.push({score,cost:ITEMS[baseId].price,kind:'item',id:baseId,slot});
 }
}
export function shopPriorities(sim,a){
 equipOwnedEpics(sim,a);
 const necromageBot=!a.isPlayer&&a.type==='necromage';
 const materials=sim.sellJunk(a);
 const weights={balanced:{weapon:1,armor:1,skill:1},hunter:{weapon:1.7,armor:.8,skill:1.2},guardian:{weapon:.8,armor:1.7,skill:1},scholar:{weapon:1,armor:1,skill:1.8}}[a.economyModel]||{weapon:1,armor:1,skill:1};
 const catalog=necromageBot?[]:Object.entries(ITEMS).filter(([,i])=>i.slot&&!i.starter&&!i.dropOnly&&compatibleItem(a,i)).map(([id,i])=>({id,i,price:i.price}));
 for(let round=0;round<256;round++){
  const choices=[];
  for(const[id,s]of Object.entries(SKILLS)){if(s.universal||!skillMatches(a,s)||sim.learnReason(a,id))continue;const rank=a.skills[id]||0;choices.push({score:weights.skill*(1-rank/maxSkillRank(a.level))*(id.startsWith('basic')?.9:1.1),kind:'skill',id,cost:skillPrice(id,rank+1)});}
  if(necromageBot)addNecromageKitChoices(sim,a,choices,weights.armor);
  else{
   const candidates=[...Object.entries(a.inventory).filter(([id])=>freeCount(a,id)>0).map(([id])=>({id,i:itemFor(a,id),price:0})),...catalog,...sim.market.filter(l=>l.seller!==a.id).map(l=>({id:l.item,i:marketItem(l),price:l.price,offer:l.id}))];
   const grouped=new Map();for(const pick of candidates){if(!pick.i)continue;const key=pick.i.slot;if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(pick);}
   for(const slot of ['weapon','body','legs','head','gloves','boots','ring1','ring2','ear1','ear2','amulet']){
    const current=itemFor(a,a.equipment[slot]),kind=slot==='weapon'?'weapon':'armor',key=slot.replace(/[12]$/,'');
    const gradeOffers=[];
    let directItem=null;
    for(const pick of grouped.get(key)||[]){
     const {id,i,price,offer}=pick;
     const ordinaryPair=current&&!current.epic&&!i.epic;
     const gradeChange=ordinaryPair?compareShopGrade(i,current):0;
     // Replaced gear is still in the bag during the next shopping round.
     if(i.starter||gradeChange<0||uniqueEquipReason(a,id,slot,i)||!compatibleItem(a,i)||
        price>shoppingFunds(a)||price>0&&sim.purchaseReason(a,id,price,i))continue;
     const gain=equipmentGain(a,current,pick,slot);
     if(gain>0){
      if(!i.epic&&(!directItem||compareShopGrade(i,directItem)>0))directItem=i;
      choices.push({score:weights[kind]*gain,cost:price,kind:'item',id,slot,offer});
     }else if(gradeChange>0){
      gradeOffers.push(pick);
     }
    }
    for(const {id,i,price,offer} of gradeOffers){
     if(directItem&&compareShopGrade(i,directItem)<=0)continue;
     const wornStat=itemStat(current),projected=projectedEnchantStat(i,id,a.coins-price);
     if(projected>wornStat){
      const gain=(projected-wornStat)/projected;
      choices.push({score:weights[kind]*gain,cost:price,kind:'item',id,slot,offer});
     }
    }
   }
  }
  choices.sort((x,y)=>y.score-x.score||x.cost-y.cost);const pick=choices[0];if(!pick||pick.score<=0)break;let done=false;
  if(pick.kind==='skill')done=sim.learn(a,pick.id);
  else{
   const old=a.equipment[pick.slot],owned=freeCount(a,pick.id)>0;
   done=owned||!!(pick.offer?sim.buyListing(a,pick.offer):sim.buy(a,pick.id));
   if(done)done=sim.equip(a,pick.id,pick.slot);
   if(done&&!owned)applyBotClanAlchemy(sim,a,a.equipment[pick.slot]);
   if(done&&old&&!itemFor(a,old)?.starter&&!a.pendingListings.includes(old))a.pendingListings.push(old);
  }
  if(!done)break;a.economyDecision={model:a.economyModel,kind:pick.kind,id:pick.id,at:sim.time};
 }
 transferBotSurplus(sim,a);
 if(necromageBot){
  a.pendingListings=[];
  a.lastJunkSale={at:sim.time,...materials};
 }else{
  cleanBotInventory(sim,a);
  a.lastJunkSale.count+=materials.count;
  a.lastJunkSale.coins+=materials.coins;
 }
 prepareBotEnchant(sim,a);
}
