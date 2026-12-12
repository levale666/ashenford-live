import{t as localize}from'./language/index.mjs';
import{actorClanEnhancement}from'./clan-enhancement-rules.mjs';
import{SKILLS,SONG_RANGE,MANA_TRANSFER_RANGE,skillCooldown,skillMana,stats,fieldEffect}from'./rules.mjs';
import{canUse}from'./advanced-combat.mjs';
import{alliedClans}from'./alliances.mjs';
import{healEffect,supportCandidates}from'./support.mjs';
import{DUNGEON_MAP}from'./dungeon-rules.mjs';
import{actorsOnMap}from'./actor-lookup.mjs';

export {SONG_RANGE};
const bardSongs=['songLife','songHeroes','songStone','songWind','songRecovery'];
const closeEnough=(a,b,range)=>(a.x-b.x)**2+(a.y-b.y)**2<=range**2;
const nearby=(sim,a,b,range)=>a.mapId===b.mapId&&!b.journey&&closeEnough(a,b,range)&&alliedClans(sim,a,b);
const activeRank=(a,id,at)=>fieldEffect(a,id,at)?.rank||0;
const ghostCost=a=>Math.ceil(stats(a).maxHp*.15);
const manaTransferAmount=rank=>10*rank;

export function fieldAbilityReason(sim,a,id,at=sim.time){
 if(id==='manaTransfer'){
  if(a.journey)return localize("class-abilities.character-is-traveling");
  if(a.hp<=a.maxHp*.6)return localize("class-abilities.mana-transfer-requires-more-than-60");
  if(a.hp<=manaTransferAmount(a.skills[id]))return localize("class-abilities.not-enough-hp-for-mana-transfer");
  return'';
 }
 if(a.journey||sim.terrains[a.mapId]?.city)return localize("class-abilities.this-skill-is-available-in-combat");
 if(id==='songLife'&&a.songLifeSpent)return localize("class-abilities.song-of-resurrection-recharges-in-town");
 if(id==='ghostForm'){
  if(activeRank(a,id,at))return localize("class-abilities.ghost-form-is-already-active");
  if(a.hp<=ghostCost(a))return localize("class-abilities.not-enough-hp-for-ghost-form");
 }
 return'';
}

function setSong(a,id,rank,at,extend=false,extra=0){
 const {basePercent=0,duration}=SKILLS[id];
 const previous=extend?fieldEffect(a,id,at):null;
 const added=(id==='songLife'?rank:duration)+extra;
 const remaining=previous?(Number.isFinite(previous.endsAt)?previous.endsAt-at:previous.left):0;
 rank=Math.max(rank,previous?.rank||0);
 const value=(id==='songHeroes'?rank*20:basePercent+rank)/100;
 const left=added+remaining;
 a.buffs[id]={rank,value,left,startsAt:previous?.startsAt??at,endsAt:at+left};
}

function nearbyLiving(sim,a,candidates,range){
 return candidates.filter(b=>b!==a&&b.alive&&nearby(sim,a,b,range)&&sim.canSupport(a,b));
}

function manaRecipient(sim,a,candidates){
 let priority=2;
 const matches=[];
 for(const b of candidates){
  if(b===a||b.isMob||!b.alive||b.journey||b.mapId!==a.mapId||b.mp>=b.maxMp*.2||!closeEnough(a,b,MANA_TRANSFER_RANGE)||!sim.canSupport(a,b))continue;
  const tier=b.type==='priestess'?0:b.type==='bard'?1:2;
  if(tier>priority)continue;
  if(tier<priority){priority=tier;matches.length=0;}
  matches.push(b);
 }
 return matches.length>1?matches[Math.floor(sim.rng()*matches.length)]:matches[0];
}

export function castFieldAbility(sim,a,id,at=sim.time,candidates=sim.allActors){
 if(!SKILLS[id]?.fieldAbility||!a.alive||!a.equipment.weapon||a.returnCast||!canUse(a,id)||fieldAbilityReason(sim,a,id,at))return false;
 const rank=a.skills[id],cost=skillMana(id,rank,a);
 if(candidates===sim.allActors)candidates=id==='manaTransfer'?actorsOnMap(sim,a.mapId):supportCandidates(sim,a);
 if(id==='ghostForm'){
  a.hp-=ghostCost(a);
  const left=rank/2;
  a.buffs.ghostForm={rank,left,startsAt:at,endsAt:at+left};
 }else if(id==='manaTransfer'){
  const target=manaRecipient(sim,a,candidates);
  if(!target)return false;
  const amount=manaTransferAmount(rank);
  a.hp-=amount;
  target.mp=Math.min(target.maxMp,target.mp+amount);
 }else{
  const allies=nearbyLiving(sim,a,candidates,SONG_RANGE);
  if(id==='songLife'){
   if(activeRank(a,id,at)||allies.some(b=>b.type==='bard'&&activeRank(b,id,at)>=rank))return false;
   setSong(a,id,rank,at,false,5*actorClanEnhancement(sim,a,'supportSongs'));
  }else if(id==='songRecovery'){
   const listeners=[a,...allies];
   if(sim.isTournamentArena&&!listeners.some(b=>b.hp<=b.maxHp*.3))return false;
   const {basePercent,perRankPercent}=SKILLS[id],fraction=(basePercent+perRankPercent*rank)/100;
   for(const b of listeners){
    const healed=healEffect(null,a,b,b.maxHp*fraction,{at});
     sim.trackHealing?.(a,healed,b);
    if(b!==a)b.mp=Math.min(b.maxMp,b.mp+b.maxMp*fraction);
   }
  }else{
   // Cast whenever ready. Recipients are checked only here, when the song is sung.
   const extra=5*actorClanEnhancement(sim,a,id==='songHeroes'?'heroSong':'supportSongs');
   for(const listener of [a,...allies])setSong(listener,id,rank,at,true,extra);
  }
 }
 a.mp-=cost;
 a.cooldowns[id]=skillCooldown(id,rank);
 a.resting=false;
 if(sim.isDetailed(a.mapId)){
  a.attackDuration=.75;
  a.attackTime=a.attackDuration;
  a.attackSerial++;
  sim.emit('attack',{actor:a,style:a.type==='bard'?'lute':'rune',skillId:id});
 }
 if(a.type==='bard')sim.awardXp(a,rank*(id==='songHeroes'?50:5));
 return true;
}

export function autoFieldAbility(sim,a,at=sim.time,{candidates=sim.allActors,saveDungeonSongs=false,saveDungeonHeroes=false}={}){
 if(a.type!=='bard'&&a.type!=='necromage')return false;
 if(a.resting||a.stunned>0||a.silenced>0||a.returnCast)return false;
 if(a.type==='bard'){
  if(sim.terrains[a.mapId]?.city||at<(a.nextSongCheckAt??-Infinity))return false;
  // Bound automatic decisions; an existing stronger song never blocks these casts.
  a.nextSongCheckAt=at+.5;
   for(const id of bardSongs){
    if(saveDungeonSongs&&(id==='songStone'||id==='songHeroes')||saveDungeonHeroes&&id==='songHeroes')continue;
    if(castFieldAbility(sim,a,id,at,candidates))return true;
   }
  return false;
 }
 if(a.combat>0&&a.hp<=a.maxHp*.6&&castFieldAbility(sim,a,'ghostForm',at,candidates))return true;
 if(!a.skills.manaTransfer||a.cooldowns.manaTransfer>0||at<(a.nextManaTransferCheckAt??-Infinity))return false;
 a.nextManaTransferCheckAt=at+.5;
 return castFieldAbility(sim,a,'manaTransfer',at,candidates);
}

export function availableLifeSong(sim,target,at=sim.time){
 if(target.isMob||(!target.clanId&&target.mapId!==DUNGEON_MAP)||target.retiredLife||target.journey)return null;
 let best=null;
 for(const bard of supportCandidates(sim,target)){
  if(bard.type!=='bard'||bard===target||!bard.alive||bard.songLifeSpent||!activeRank(bard,'songLife',at)||!nearby(sim,bard,target,SONG_RANGE))continue;
  if(!best||bard.buffs.songLife.rank>best.buffs.songLife.rank)best=bard;
 }
 return best;
}

export function reviveBySong(sim,target,bard){
 const fraction=bard.buffs.songLife.rank*2/100,current=stats(target);
 delete bard.buffs.songLife;
 bard.songLifeSpent=true;
 delete target.pendingSongDeath;
 target.contributors.clear();
 Object.assign(target,{alive:true,dead:0,hp:current.maxHp*fraction,mp:current.maxMp*fraction,maxHp:current.maxHp,maxMp:current.maxMp,
  autonomyReviveAt:null,hitFlash:0,resting:false,rooted:0,rootDuration:0,cocooned:0,stunned:0,silenced:0,wounded:0,woundRank:null,
  generation:target.generation+1,think:0,mode:SKILLS.songLife.name});
 sim.emit('songRevive',{actor:target,bard});
 return true;
}

export function rearmLifeSong(a){
 if(a.type!=='bard'&&!a.songLifeSpent&&!a.buffs.songLife)return;
 delete a.buffs.songLife;
 if(a.songLifeSpent){a.songLifeSpent=false;a.cooldowns.songLife=0;}
}
