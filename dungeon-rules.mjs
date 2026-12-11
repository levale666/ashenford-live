import{clanEnhancementRank}from'./clan-enhancement-rules.mjs';
export const DUNGEON_MAP = 'dungeon';
export const DUNGEON_TOWN = 'traden';
export const DUNGEON_ENTRANCE = Object.freeze({x:1536,y:225});
export const DUNGEON_ENTRANCE_RADIUS = 130;
export const DUNGEON_MENTOR = Object.freeze({shop:'dungeonUpgrades',x:1266,y:DUNGEON_ENTRANCE.y});
export const DUNGEON_MENTOR_RADIUS = 110;
export const DUNGEON_PARTY_SIZE = 10;
export const DUNGEON_HERO_MIN_SIZE = 6;
export const DUNGEON_BOT_MIN_SIZE = 7;
export const DUNGEON_MIN_LEVEL = 100;
export const DUNGEON_GATHER_SECONDS = 300;
export const DUNGEON_GATHER_MARKS = [55,45,35,25,15].map(minutes=>minutes*60);
export const DUNGEON_CLOSE_SECONDS = 10;
export const DUNGEON_EXIT_LEAD = 120;
export const DUNGEON_CLOSE_LEAD = DUNGEON_EXIT_LEAD+DUNGEON_CLOSE_SECONDS;
export const DUNGEON_ROOMS = [[5,6],[5,7],[6,8],[7,9],[8,10]];
export const DUNGEON_ROOM_TYPES = ['dungeonTank','dungeonStriker','dungeonGuard'];
export const DUNGEON_BOSS = 'dungeonKeeper';

const baseline = {
 dungeonTank:{hp:35000,defense:650,attack:600,coins:70000,xp:12000},
 dungeonStriker:{hp:12000,defense:220,attack:1500,coins:40000,xp:8000},
 dungeonGuard:{hp:20000,defense:400,attack:900,coins:55000,xp:10000},
 dungeonKeeper:{hp:130000,defense:550,attack:1600,coins:400000,xp:50000}
};
const floorRates = {hp:1.12,defense:1.03,attack:1.06,coins:1.35,xp:1.17};
export const dungeonFloorOf=actor=>Math.max(1,actor?.dungeonFloor||1);
export function dungeonMobStats(type,floor,clan){
 const weak=clanEnhancementRank(clan,'weakerEnemies'),rewards=clanEnhancementRank(clan,'dungeonRewards');
 return Object.fromEntries(Object.entries(baseline[type]).map(([key,value])=>{
  const rate=floorRates[key]**(floor-1);
  const scaled=Math.min(Number.MAX_SAFE_INTEGER,Math.round(value*rate));
  const rewardMultiplier=key==='xp'?1+.1*rewards:key==='coins'?1+.05*rewards:1;
  const reduction=key==='hp'?.04*weak:key==='attack'?.02*weak:key==='defense'?.01*weak:0;
  return [key,Math.max(1,Math.min(Number.MAX_SAFE_INTEGER,Math.round(scaled*(1-reduction)*rewardMultiplier)))];
 }));
}

export const sameDungeonInstance=(a,b)=>a.mapId!==DUNGEON_MAP||
 !!a.dungeonPartyId&&a.dungeonPartyId===b.dungeonPartyId;
