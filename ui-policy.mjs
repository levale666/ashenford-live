import{SKILLS,skillMatches,itemFor,itemStat,marketItem,bestEquipSlot,compareEquipment,compatibleItem,epicFamily}from'./rules.mjs';
export const skillTotal=a=>Object.entries(a.skills).reduce((n,[id,rank])=>n+(!SKILLS[id]?.universal&&skillMatches(a,SKILLS[id])?rank:0),0);
export const HOTBAR_KEYS='1234567890';
export function canAssignSkill(a,id){
 const skill=SKILLS[id];
 return !!(a.skills[id]&&skill&&!skill.universal&&!skill.passive&&!skill.cityOnly&&!id.startsWith('basic')&&skillMatches(a,skill));
}
export function normalizeHotbar(a){
 const saved=Array.isArray(a.hotbar)?a.hotbar:[];
 a.hotbar=Array.from(HOTBAR_KEYS,(_,i)=>i===0?'attack':SKILLS[saved[i]]&&!SKILLS[saved[i]].passive&&!SKILLS[saved[i]].cityOnly&&!SKILLS[saved[i]].universal?saved[i]:null);
}
export function assignHotbar(a,index,id){
 if(!Number.isInteger(index)||index<1||index>=HOTBAR_KEYS.length||id&&!canAssignSkill(a,id))return false;
 if(id){
  const previous=a.hotbar.indexOf(id,1);
  if(previous>0&&previous!==index)a.hotbar[previous]=null;
 }
 a.hotbar[index]=id||null;
 return true;
}
export function marketUpgrade(a,item){
 if(!compatibleItem(a,item))return false;
 const slots=item.slot==='ring'?['ring1','ring2']:item.slot==='ear'?['ear1','ear2']:[item.slot];
 const usable=Object.entries(a.inventory).filter(([,n])=>n>0).map(([id,n])=>({item:itemFor(a,id),n})).filter(x=>x.item&&x.item.slot===item.slot&&compatibleItem(a,x.item));
 if(item.epic&&usable.some(x=>epicFamily(x.item)===epicFamily(item)&&compareEquipment(x.item,item)>=0))return false;
 // Accessories need two usable copies; one strong ring must not hide a needed second one.
 const seen=new Set(),better=usable.reduce((n,x)=>{if(compareEquipment(x.item,item)<0)return n;if(x.item.epic){const family=epicFamily(x.item);if(seen.has(family))return n;seen.add(family);return n+1;}return n+x.n;},0);
 return better<slots.length;
}

export function marketUpgradeOffer(a,lot){
 if(lot.seller===a.id)return null;
 const item=marketItem(lot);
 if(!item?.slot||item.starter||item.epic)return null;
 const slot=bestEquipSlot(a,item),current=itemFor(a,a.equipment[slot]);
 if(compareEquipment(item,current)<=0||!marketUpgrade(a,item))return null;
 return {lot,item,slot,current};
}

export function marketUpgradeOffers(a,lots){
 return lots.map(lot=>marketUpgradeOffer(a,lot)).filter(Boolean).sort((x,y)=>
  itemStat(y.item)-itemStat(x.item)||x.lot.price-y.lot.price||x.lot.id-y.lot.id);
}
