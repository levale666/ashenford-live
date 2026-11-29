export const MAX_LEVEL=150;
export const MAX_ENCHANT=10;

const curvedXpRequired=[0];
for(let level=1;level<=MAX_LEVEL;level++){
 const increase=100*Math.min(7,Math.ceil(level/20));
 curvedXpRequired.push(curvedXpRequired[level-1]+increase);
}
export const XP_REQUIRED=(level,curve=false)=>curve?curvedXpRequired[level]:100*level;

export function compareLevelRank(a,b){
 return b.level-a.level||
  (a.level===MAX_LEVEL?(a.maxLevelOrder??Infinity)-(b.maxLevelOrder??Infinity):0)||
  (b.xp||0)-(a.xp||0)||a.id.localeCompare(b.id);
}
