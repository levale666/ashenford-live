export const EVENT_PARTICIPATION={spider:{level:20,base:.7,clanBase:.7},crypt:{level:60,base:.7,clanBase:.6},castle:{level:70,base:.7,clanBase:.7},shadow:{level:100,base:.7,clanBase:.7},ellie:{level:150,base:.7,clanBase:.7}};
export function participationChance(kind,actor){
 const rule=EVENT_PARTICIPATION[kind];
 if(!rule||actor.isPlayer)return 0;
 if(actor.level>=rule.level)return rule.base;
 return actor.clanId?Math.max(0,rule.clanBase*100-(rule.level-actor.level))/100:0;
}
