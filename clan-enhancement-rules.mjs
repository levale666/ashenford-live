export const CLAN_ENHANCEMENTS=Object.freeze({
 heroSong:{cap:10,icon:'songHeroes'},
 supportSongs:{cap:6,icon:'songWind'},
 fewerEnemies:{cap:20,icon:'attack'},
 dungeonRewards:{cap:Infinity,icon:'coins'},
 weakerEnemies:{cap:10,icon:'shield'},
 clericDuration:{cap:15,icon:'health'},
 mageDuration:{cap:15,icon:'might'},
 deployment:{cap:40,icon:'leader'},
 skipRoom:{cap:Infinity,icon:'portal'}
});
export const clanEnhancementRank=(clan,id)=>clan?.enhancements?.ranks?.[id]??0;
export const enhancementClan=(sim,actor)=>sim?.clans?.find(c=>c.id===actor?.clanId);
export const actorClanEnhancement=(sim,actor,id)=>clanEnhancementRank(enhancementClan(sim,actor),id);
export const clanEnhancementsUnlocked=clan=>clan?.enhancements?.unlocked===true;
export const automaticClanEnhancements=clan=>clan?.enhancements?.automatic!==false;
export const clanEnhancementCost=(clan,id)=>(id==='deployment'||id==='skipRoom'?1_000_000:10_000_000)*(clanEnhancementRank(clan,id)+1);
export const dungeonEnemyReduction=(clan,room)=>Math.floor((clanEnhancementRank(clan,'fewerEnemies')+5-room)/5);
export const dungeonFirstRoom=(clan,floor)=>clanEnhancementRank(clan,'skipRoom')>=floor?2:1;
export function validClanEnhancements(state){
 return state==null||!!state&&typeof state==='object'&&!Array.isArray(state)&&
  typeof state.unlocked==='boolean'&&typeof state.automatic==='boolean'&&
  state.ranks&&typeof state.ranks==='object'&&!Array.isArray(state.ranks)&&
  Object.entries(state.ranks).every(([id,rank])=>Object.hasOwn(CLAN_ENHANCEMENTS,id)&&
   Number.isSafeInteger(rank)&&rank>=0&&rank<=CLAN_ENHANCEMENTS[id].cap);
}
