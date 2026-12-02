import{itemFor}from'./rules.mjs';
import{heroAsset,LEGACY_REST_CLASSES,HERO_VARIANTS,NEW_HERO_ASSETS}from'./hero-appearance.mjs';

export const APPEARANCE_SLOTS=Object.freeze(['weapon','head','body','legs','gloves','boots']);
const characters=[...LEGACY_REST_CLASSES,...LEGACY_REST_CLASSES.map(type=>HERO_VARIANTS[type]),...NEW_HERO_ASSETS];
export const EQUIPMENT_ASSETS=Object.freeze(characters.flatMap(key=>[0,1,2,3].map(tier=>key+'_gear'+tier)));

// Equipment mutations and save restoration only. Rendering reads the cached tier.
export function refreshEquipmentAppearance(actor){
 const counts=[0,0,0,0,0,0];
 for(const slot of APPEARANCE_SLOTS){
  const item=itemFor(actor,actor.equipment?.[slot]);
  const grade=item&&!item.starter?item.grade:0;
  counts[Number.isInteger(grade)&&grade>=0&&grade<=5?grade:0]++;
 }
 let total=0,grade=0;
 for(let value=5;value>=0;value--)if((total+=counts[value])>=4){grade=value;break;}
 actor.appearanceTier=grade===5?3:grade>=3?2:grade>=1?1:0;
 return actor.appearanceTier;
}

export function equipmentAsset(actor){
 const tier=Number.isInteger(actor.appearanceTier)&&actor.appearanceTier>=0&&actor.appearanceTier<=3?actor.appearanceTier:0;
 return heroAsset(actor)+'_gear'+tier;
}
