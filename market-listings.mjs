import{marketItem}from'./rules.mjs';

const HOUR=3600;
export const MARKET_LISTING_LIFETIME=4*HOUR;
export const MARKET_LISTING_LIMIT=2;
export const nextMarketExpiryCheck=time=>(Math.floor(time/HOUR)+1)*HOUR;
export const marketListingReviewAt=(sim,lot)=>Math.max(sim.marketExpiryCheckAt,Math.ceil(lot.expiresAt/HOUR)*HOUR);
export const usedMarketListings=(actor,id)=>actor.gearInstances?.[id]?.marketListingsUsed??0;

export function validListingTiming(lot){
 if(lot.attempt==null&&lot.listedAt==null&&lot.expiresAt==null)return true;
 return Number.isFinite(lot.listedAt)&&lot.listedAt>=0&&lot.expiresAt===lot.listedAt+MARKET_LISTING_LIFETIME&&
  Number.isSafeInteger(lot.attempt)&&lot.attempt>=1&&lot.attempt<=MARKET_LISTING_LIMIT;
}

function listingTiming(time,attempt){
 return {listedAt:time,expiresAt:time+MARKET_LISTING_LIFETIME,attempt};
}

export function restoreMarketListings(sim,saved){
 sim.marketExpiryCheckAt=Number.isFinite(saved.marketExpiryCheckAt)&&saved.marketExpiryCheckAt>=0?
  saved.marketExpiryCheckAt:nextMarketExpiryCheck(sim.time);
 sim.market=sim.market.map(lot=>lot.attempt!=null&&validListingTiming(lot)?lot:{...lot,...listingTiming(sim.time,1)});
}

export function transferableInstance(instance){
 if(!instance)return undefined;
 const {marketListingsUsed,...record}=instance;
 return record;
}

export function postMarketListing(sim,seller,item,price,instance,attempt){
 const record=transferableInstance(instance);
 sim.market.push({id:++sim.nextListing,item,price,seller,...listingTiming(sim.time,attempt),...(record?{instance:record}:{})});
}

export function returnMarketListing(sim,actor,lot){
 const spent=marketItem(lot)?.epic?0:lot.attempt||0;
 let id=lot.item,instance=lot.instance&&{...lot.instance};
 if(spent&&!instance){
  id='gear'+(++sim.nextItem);
  instance={baseId:lot.item,enchant:0};
 }
 if(instance){
  if(spent)instance.marketListingsUsed=spent;
  (actor.gearInstances??={})[id]=instance;
 }
 actor.inventory[id]=(actor.inventory[id]||0)+1;
}

export function tickMarketListings(sim){
 if(sim.time<sim.marketExpiryCheckAt)return;
 sim.marketExpiryCheckAt=nextMarketExpiryCheck(sim.time);
 if(!sim.market.length)return;
 const renew=[];
 sim.market=sim.market.filter(lot=>{
  if(!(lot.expiresAt<=sim.time))return true;
  if(lot.attempt<MARKET_LISTING_LIMIT)renew.push(lot);
  return false;
 });
 if(!renew.length)return;
 const sellers=new Set(sim.allActors.filter(actor=>!actor.retiredLife&&!actor.eliminated&&!actor.awaitingClass).map(actor=>actor.id));
 // Renewal is an atomic return and relist of the same copy, including any enchant.
 for(const lot of renew)if(sellers.has(lot.seller)){
  const price=Math.max(1,Math.floor(lot.price)-1);
  postMarketListing(sim,lot.seller,lot.item,price,lot.instance,lot.attempt+1);
 }
}
