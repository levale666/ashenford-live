import { CLASSES, invalidateStats } from './rules.mjs';

const starterGear = {
 weapon: Object.keys(CLASSES).map(type => 'starter_' + type),
 body: ['linen'],
};

export function removeInventoryCopies(actor,id,count=1){
 const remaining=actor.inventory[id]-count;
 if(remaining>0)actor.inventory[id]=remaining;
 else{
  delete actor.inventory[id];
  if(actor.gearInstances)delete actor.gearInstances[id];
  invalidateStats(actor);
  const removed=actor.recentlyUnequippedJewelry;
  if(removed)for(const slot of Object.keys(removed))if(removed[slot]===id)delete removed[slot];
 }
}

export function removeSpareStarterGear(actor, slot) {
 const equipped = actor.equipment?.[slot];
 // Keep the original weapon available in older saves where it was already taken off.
 if (slot === 'weapon' && !equipped) return;
 for (const id of starterGear[slot] ?? []) {
  const spare = (actor.inventory[id] || 0) - Number(id === equipped);
  if (spare > 0) removeInventoryCopies(actor, id, spare);
 }
}

// Save equipped copies even if an old save recorded a stale zero count.
export function compactInventory(actor){
 const inventory={};
 for(const [id,count] of Object.entries(actor.inventory||{}))if(count>0)inventory[id]=count;
 const worn={};
 for(const id of Object.values(actor.equipment||{}))if(id)worn[id]=(worn[id]||0)+1;
 for(const [id,count] of Object.entries(worn))if(!(inventory[id]>=count))inventory[id]=count;
 const gearInstances={};
 for(const [id,record] of Object.entries(actor.gearInstances||{}))if(inventory[id]>0)gearInstances[id]=record;
 const packed = { inventory, gearInstances, equipment: actor.equipment };
 removeSpareStarterGear(packed, 'weapon');
 removeSpareStarterGear(packed, 'body');
 return {inventory,gearInstances};
}
