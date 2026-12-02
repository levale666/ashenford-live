import{masterySkills}from'./mastery.mjs';
import{t as localize}from'./language/index.mjs';
import{DUNGEON_MENTOR,DUNGEON_MENTOR_RADIUS,DUNGEON_TOWN}from'./dungeon-rules.mjs';
import{MAX_ENCHANT,MAX_LEVEL}from'./progression-limits.mjs';
import{SLOTS,itemFor}from'./rules.mjs';
import{MAPS}from'./world.mjs';

export const DUNGEON_UPGRADES={
 roomHp:{name:localize("dungeon-upgrades.health-between-rooms"),icon:'health',cap:10,step:10,unit:'% HP'},
 roomMp:{name:localize("dungeon-upgrades.mana-between-rooms"),icon:'potion',cap:10,step:10,unit:'% MP'},
 clericDuration:{name:localize("dungeon-upgrades.cleric-buff-duration"),icon:'shield',cap:15,step:1,unit:(" " + localize("dungeon-upgrades.min"))},
 mageDuration:{name:localize("dungeon-upgrades.mage-buff-duration"),icon:'mental',cap:15,step:1,unit:(" " + localize("dungeon-upgrades.min"))},
 floorHp:{name:localize("dungeon-upgrades.health-between-floors"),icon:'heal',cap:4,step:25,unit:'% HP'},
 floorMp:{name:localize("dungeon-upgrades.mana-between-floors"),icon:'power',cap:4,step:25,unit:'% MP'}
};

const firstPrice=1_000_000;
export const dungeonUpgradeRank=(a,id)=>a.dungeonUpgrades?.[id]??0;
export const dungeonUpgradeValue=(a,id)=>dungeonUpgradeRank(a,id)*DUNGEON_UPGRADES[id].step;

export function validDungeonUpgrades(upgrades){
 return !!upgrades&&typeof upgrades==='object'&&!Array.isArray(upgrades)&&Object.entries(upgrades).every(([id,rank])=>
  Object.hasOwn(DUNGEON_UPGRADES,id)&&Number.isInteger(rank)&&rank>=0&&rank<=DUNGEON_UPGRADES[id].cap);
}

function trainingUnavailable(sim,a){
 if(sim.worldSettings?.dungeons===false)return localize("dungeon-upgrades.dungeons-are-disabled-in-this-world");
 if(!a.alive||a.retiredLife||a.eliminated||a.awaitingClass)return localize("dungeon-upgrades.training-is-currently-unavailable");
 return '';
}

function trainingGearReason(a){
 if(a.level<MAX_LEVEL)return (localize("dungeon-upgrades.requires-level") + " ")+MAX_LEVEL+localize("dungeon-upgrades.or-higher");
 const equipped=Object.keys(SLOTS).every(slot=>{
  const item=itemFor(a,a.equipment[slot]);
  return item?.enchant===MAX_ENCHANT&&(item.epic||item.grade===5&&item.tier===3);
 });
 return equipped?'':localize("dungeon-upgrades.requires-10-enchantment-in-all-11");
}

export function dungeonTrainingReason(sim,a){
 const unavailable=trainingUnavailable(sim,a);
 if(unavailable)return unavailable;
 if(a.journey)return localize("dungeon-upgrades.training-is-currently-unavailable");
 if(a.isPlayer&&(a.mapId!==DUNGEON_TOWN||Math.hypot(a.x-DUNGEON_MENTOR.x,a.y-DUNGEON_MENTOR.y)>DUNGEON_MENTOR_RADIUS))
  return localize("dungeon-upgrades.approach-the-trainer-by-the-dungeon");
 if(!a.isPlayer&&!MAPS[a.mapId]?.city)return localize("dungeon-upgrades.upgrades-are-learned-in-town");
 return trainingGearReason(a);
}

export function dungeonUpgradeOffer(a,id){
 const rank=dungeonUpgradeRank(a,id);
 const cost=rank<DUNGEON_UPGRADES[id].cap?firstPrice*2**rank:null;
 return {id,rank,cost,reason:cost===null?localize("app.maximum-rank"):a.coins<cost?localize("dungeon-upgrades.insufficient-cash"):''};
}

function payForRank(a,{id,rank,cost}){
 a.coins-=cost;
 (a.dungeonUpgrades??={})[id]=rank+1;
 return {ok:true,rank:rank+1,cost};
}

export function learnDungeonUpgrade(sim,a,id){
 if(!Object.hasOwn(DUNGEON_UPGRADES,id))return {ok:false,reason:localize("dungeon-upgrades.unknown-upgrade")};
 const offer=dungeonUpgradeOffer(a,id),reason=dungeonTrainingReason(sim,a)||offer.reason;
 if(reason)return {ok:false,reason};
 const result=payForRank(a,offer);masterySkills(sim,a);return result;
}

export function trainBotDungeonUpgrades(sim,a){
 if(a.isPlayer||a.coins<firstPrice||trainingUnavailable(sim,a)||trainingGearReason(a))return;
 const ids=Object.keys(DUNGEON_UPGRADES);
 while(a.coins>=firstPrice){
  const best=ids.map(id=>dungeonUpgradeOffer(a,id)).filter(o=>!o.reason).sort((x,y)=>x.cost-y.cost)[0];
  if(!best)return;
  payForRank(a,best);
 }
}

export function restoreDungeonResources(a,nextFloor){
 const hp=dungeonUpgradeValue(a,nextFloor?'floorHp':'roomHp');
 const mp=dungeonUpgradeValue(a,nextFloor?'floorMp':'roomMp');
 if(hp)a.hp=Math.min(a.maxHp,a.hp+a.maxHp*hp/100);
 if(mp)a.mp=Math.min(a.maxMp,a.mp+a.maxMp*mp/100);
}
