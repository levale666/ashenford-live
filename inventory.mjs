import{t as localize}from'./language/index.mjs';
import{APPEARANCE_SLOTS,refreshEquipmentAppearance}from'./equipment-appearance.mjs';
import{farmCoins}from'./clan-finance.mjs';
import{commonMarketClosed}from'./market-cleanup.mjs';
import{MARKET_LISTING_LIMIT,usedMarketListings,postMarketListing,returnMarketListing,transferableInstance}from'./market-listings.mjs';
import{removeInventoryCopies,removeSpareStarterGear}from'./inventory-counts.mjs';
import{tutorialWeaponAcquired}from'./tutorial.mjs';
import{MAX_ENCHANT}from'./progression-limits.mjs';
import{changeBuffs}from'./actor-effects.mjs';
import{creditCoins,shoppingFunds,payForShopping}from'./wallet.mjs';
import{ITEMS,CLASSES,GRADE_LEVELS,stats,invalidateStats,freeCount,purchaseLimit,itemFor,marketItem,enchantCost,enchantChance,canEnchantItem,marketGuidePrice,bestEquipSlot,uniqueEquipReason}from'./rules.mjs';
import{MAPS}from'./world.mjs';
export const inventoryMethods={
 purchaseReason(a,id,price,offered){const i=offered||itemFor(a,id);price??=i?.price;if(!i||i.starter||i.material)return localize("inventory.this-item-is-not-for-sale");if(i.slot&&a.level<GRADE_LEVELS[i.grade])return(localize("engine.requires-level") + " ")+GRADE_LEVELS[i.grade];if(!i.instanceId&&(a.inventory[id]||0)>=purchaseLimit(i))return localize("app.already-purchased");if(!Number.isFinite(price)||price<0)return localize("inventory.invalid-price");return shoppingFunds(a)<price?(localize("inventory.insufficient-coins") + " ")+shoppingFunds(a)+' / '+price:'';},
 equip(a,id,slot){const i=itemFor(a,id);if(!i?.slot||!a.inventory[id]||a.level<GRADE_LEVELS[i.grade])return false;slot??=bestEquipSlot(a,i);if(i.slot==='ring'&&!['ring1','ring2'].includes(slot)||i.slot==='ear'&&!['ear1','ear2'].includes(slot)||!['ring','ear'].includes(i.slot)&&slot!==i.slot)return false;const unique=uniqueEquipReason(a,id,slot);if(unique){a.actionError=unique;return false;}if(a.equipment[slot]!==id&&Object.values(a.equipment).filter(v=>v===id).length>=a.inventory[id])return false;changeBuffs(a,()=>{a.equipment[slot]=id;if(slot==='weapon'||slot==='body')removeSpareStarterGear(a,slot);if(a.recentlyUnequippedJewelry)delete a.recentlyUnequippedJewelry[slot];if(slot==='weapon'){const previous=CLASSES[a.type].family,next=CLASSES[i.type].family;a.type=i.type;if(previous!==next){const index=a.hotbar.indexOf('power_'+previous);if(index>0)a.hotbar[index]='power_'+next;}}});a.farmProfile=null;if(APPEARANCE_SLOTS.includes(slot))refreshEquipmentAppearance(a);return true;},
 buy(a,id){if(ITEMS[id]?.dropOnly)return false;if(this.purchaseReason(a,id))return false;const i=ITEMS[id];if(!i)return false;payForShopping(a,i.price);a.inventory[id]=(a.inventory[id]||0)+1;if(a.isPlayer&&i.slot){this.equip(a,id);tutorialWeaponAcquired(this,a,id);}return true;},
 sell(a,id,all=false){const i=itemFor(a,id),n=freeCount(a,id);if(!i||!n||!i.material)return false;const count=all?n:1;removeInventoryCopies(a,id,count);farmCoins(this,a,marketGuidePrice(i)*count);return true;},
 listItem(a,id,price){
  a.actionError='';
  if(commonMarketClosed(this)){a.actionError=localize("inventory.the-global-market-closed-after-every");return false;}
  const i=itemFor(a,id);
  if(!i?.slot||i.starter||i.epic||freeCount(a,id)<1){if(i?.epic)a.actionError=localize("inventory.epic-jewelry-can-only-be-transferred");return false;}
  const attempt=usedMarketListings(a,id)+1;
  if(attempt>MARKET_LISTING_LIMIT){a.actionError=localize("inventory.both-listing-attempts-have-been-used");return false;}
  const baseId=i.baseId||id,rank=i.enchant||0,peers=this.market.filter(l=>{const item=marketItem(l);return(item.baseId||l.item)===baseId&&(item.enchant||0)===rank;});
  const min=peers.length?Math.min(...peers.map(l=>l.price)):marketGuidePrice(i);
  const amount=price===undefined?Math.max(1,min-(!peers.length||this.rng()<a.traits.trader/10?1:0)):Math.floor(Number(price));
  if(!Number.isFinite(amount)||amount<1)return false;
  const record=a.gearInstances?.[id];
  removeInventoryCopies(a,id);
  postMarketListing(this,a.id,id,amount,record,attempt);
  return true;
 },
 buyListing(a,id){const index=this.market.findIndex(l=>l.id===id),l=this.market[index],i=l&&marketItem(l);if(!l||i?.epic||l.seller===a.id||this.purchaseReason(a,l.item,l.price,i))return false;const seller=this.allActors.find(b=>b.id===l.seller);if(!seller)return false;payForShopping(a,l.price);creditCoins(seller,l.price);a.inventory[l.item]=(a.inventory[l.item]||0)+1;if(l.instance){a.gearInstances??={};a.gearInstances[l.item]=transferableInstance(l.instance);}this.market.splice(index,1);if(a.isPlayer){this.equip(a,l.item);tutorialWeaponAcquired(this,a,l.item);}return true;},
 cancelListing(a,id){const index=this.market.findIndex(l=>l.id===id&&l.seller===a.id);if(index<0)return false;const[lot]=this.market.splice(index,1);returnMarketListing(this,a,lot);return true;},
 enchantReason(a,slot){const i=itemFor(a,a.equipment[slot]);if(!a.alive)return localize("clan-transfer.character-is-unconscious");if(!MAPS[a.mapId]?.city&&(a.isPlayer||this.dungeonShopActor!==a))return localize("inventory.visit-a-blacksmith-in-town");if(!i?.slot||i.starter)return localize("inventory.equip-purchased-gear");if(!canEnchantItem(a,i))return localize('inventory.necromage-s3-only');if((i.enchant||0)>=MAX_ENCHANT)return localize("inventory.maximum-enchant")+MAX_ENCHANT;const cost=enchantCost(i);if(!Number.isFinite(cost)||cost<=0)return localize("inventory.price-unavailable");return a.coins<cost?(localize("engine.requires") + " ")+cost+(" " + localize("app.coins")):'';},
 enchant(a,slot){const reason=this.enchantReason(a,slot);if(reason)return{ok:false,reason};let id=a.equipment[slot],i=itemFor(a,id);const cost=enchantCost(i),chance=enchantChance(i);a.coins-=cost;const success=chance===1||this.rng()<chance;
  if(success){a.gearInstances??={};if(!a.gearInstances[id]){removeInventoryCopies(a,id);const baseId=id;id='gear'+(++this.nextItem);a.inventory[id]=1;a.gearInstances[id]={baseId,enchant:0};a.equipment[slot]=id;}a.gearInstances[id].enchant++;invalidateStats(a);a.farmProfile=null;}
  return{ok:true,success,cost,chance,id,rank:itemFor(a,id).enchant||0};
 }
};
