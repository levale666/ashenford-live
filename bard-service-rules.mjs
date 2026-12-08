export const BARD_NPC=Object.freeze({shop:'bardServices',x:2460,y:1730});
export const BARD_SERVICE_SKILLS=Object.freeze({wind:'songWind',comfort:'songStone',revival:'songLife',travel:'songWind'});
export const BARD_SERVICE_DURATION=20;
export const validBardServices=value=>value==null||!!value&&typeof value==='object'&&!Array.isArray(value)&&
 Object.entries(value).every(([key,rank])=>Object.hasOwn(BARD_SERVICE_SKILLS,key)&&Number.isInteger(rank)&&rank>=0&&rank<=30);
export const bardTownSeconds=(actor,seconds,service='comfort')=>seconds/(1+(actor.clanId?actor.bardServices?.[service]||0:0)/15);
