import{t as localize}from'./language/index.mjs';
const LEVEL_PENALTIES=[
 {gap:10,factor:.5,clanPvp:2},
 {gap:20,factor:.25,clanPvp:1},
 {gap:30,factor:.1,clanPvp:1}
];

function levelPenalty(gap){
 for(let index=LEVEL_PENALTIES.length-1;index>=0;index--){
  const penalty=LEVEL_PENALTIES[index];
  if(gap>penalty.gap)return penalty;
 }
 return null;
}

export function redEventPvp(sim,mapId){
 if(sim?.isTournamentArena)return false;
 const phase=mapId==='spiders'?sim?.spiderEvent?.phase:mapId==='crypt'?sim?.cryptEvent?.phase:mapId==='castle'?sim?.castleEvent?.phase:null;
 return phase==='wave'||phase==='boss'||mapId==='castle'&&phase==='armed';
}

export function clanPvpRate(level,map,opponentLevel,eventPvp=false){
 if(eventPvp)return 3;
 if(!map?.pvp||map.rewardsUnrestricted)return 1;
 return levelPenalty(level-opponentLevel)?.clanPvp??3;
}

export function rewardRates(actor,map,target,eventPvp=false){
 const pvp=!!map.pvp;
 if(!target?.isMob){
  const bonus=pvp&&(eventPvp||map.rewardsUnrestricted||actor.level<=map.maxLevel);
  return {xp:bonus?3:1,coins:0,drop:0,penalty:0,bonus};
 }
 const penalty=map.rewardsUnrestricted?null:levelPenalty(actor.level-target.level);
 const rate=(pvp?2:1)*(penalty?.factor??1);
 const xp=rate*(map.rewardsUnrestricted?(map.rewardFactor||1):1);
 return {xp,coins:map.goldUnrestricted&&!map.rewardsUnrestricted?2:xp,drop:rate/10,penalty:penalty?.gap??0,bonus:pvp};
}

const multiplier=value=>'×'+String(value).replace('.',',');
const levelRange=(start,end)=>start===end?String(start):start+'–'+end;

function formatLevels(levels){
 const ranges=[];
 let start=levels[0],end=start;
 for(const level of levels.slice(1)){
  if(level!==end+1){ranges.push(levelRange(start,end));start=level;}
  end=level;
 }
 ranges.push(levelRange(start,end));
 return ranges.join(', ');
}

export function rewardNotice(actor,map,getMobs){
 if(map.city)return '';
 if(map.rewardsUnrestricted){
  const rate=multiplier((map.pvp?2:1)*(map.rewardFactor||1));
  return (localize("rewards.no-level-penalties-xp") + " ")+rate+(" " + localize("rewards.gold") + " ")+rate;
 }
 if(!Number.isFinite(map.minLevel)||actor.level<=map.minLevel+LEVEL_PENALTIES[0].gap)return '';
 const levels=!getMobs?
  Array.from({length:map.maxLevel-map.minLevel+1},(_,index)=>map.minLevel+index):
  [...new Set(getMobs().map(mob=>mob.level))].sort((a,b)=>a-b);
 const parts=[];
 for(let index=0;index<LEVEL_PENALTIES.length;index++){
  const penalty=LEVEL_PENALTIES[index],next=LEVEL_PENALTIES[index+1];
  const affected=levels.filter(level=>level<actor.level-penalty.gap&&(!next||level>=actor.level-next.gap));
  if(!affected.length)continue;
  const pvp=map.pvp?' (PvP '+multiplier(penalty.factor*2)+')':'';
  parts.push(formatLevels(affected)+(" " + localize("app.lv") + " ")+multiplier(penalty.factor)+pvp);
 }
 return parts.length?(localize("rewards.monster-xp") + " ")+parts.join(', '):'';
}
