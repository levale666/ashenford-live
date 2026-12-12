import{clanEnhancementRank,dungeonEnemyReduction,dungeonFirstRoom}from'./clan-enhancement-rules.mjs';
import{unlockClanEnhancements}from'./clan-enhancements.mjs';
import{masteryProgress,masteryMonster}from'./mastery.mjs';
import{jointDungeonAllies}from'./alliances.mjs';
import{t as localize}from'./language/index.mjs';
import{actorById}from'./actor-lookup.mjs';
import{processEnchantJob}from'./bot-enchant.mjs';
import{castleActive}from'./castle-event.mjs';
import{bestClanSupport,isClanOfficer}from'./clan-policy.mjs';
import{farmCoins}from'./clan-finance.mjs';
import{flyToCity}from'./city-flight.mjs';
import{autoFieldAbility}from'./class-abilities.mjs';
import{startDungeonFloorMeter,restoreDungeonFloorMeter}from'./dungeon-meter.mjs';
import{cryptActive}from'./endgame-event.mjs';
import{canonicalHeroName}from'./hero-appearance.mjs';
import{lateEvent}from'./late-event-policy.mjs';
import{leaderControls}from'./leader-mode.mjs';
import{MAX_LEVEL}from'./progression-limits.mjs';
import{gearRatingPower,stats}from'./rules.mjs';
import{SPIDER_EVENT}from'./spider-event.mjs';
import{autoClanBuff,autoHeal}from'./support.mjs';
import{tournamentLocked}from'./tournament-rules.mjs';
import{MAPS,distance}from'./world.mjs';
import{recordDungeonGathering}from'./world-journal.mjs';
import{restoreDungeonResources,trainBotDungeonUpgrades,validDungeonUpgrades}from'./dungeon-upgrades.mjs';
import{
 DUNGEON_MAP,DUNGEON_TOWN,DUNGEON_ENTRANCE,DUNGEON_ENTRANCE_RADIUS,DUNGEON_PARTY_SIZE,DUNGEON_HERO_MIN_SIZE,DUNGEON_BOT_MIN_SIZE,
 DUNGEON_MIN_LEVEL,DUNGEON_GATHER_SECONDS,DUNGEON_GATHER_MARKS,DUNGEON_CLOSE_LEAD,DUNGEON_CLOSE_SECONDS,DUNGEON_EXIT_LEAD,
 DUNGEON_ROOMS,DUNGEON_ROOM_TYPES,DUNGEON_BOSS,dungeonFloorOf,dungeonMobStats
}from'./dungeon-rules.mjs';

export const newDungeons=()=>({nextId:1,windowAt:null,check:-1,parties:{},notice:null,record:null,firstClears:{}});
export const dungeonsEnabled=sim=>sim.worldSettings?.dungeons!==false;
const roomMobs=new WeakMap();
const present=a=>!!a&&!a.retiredLife&&!a.eliminated&&!a.awaitingClass;
const available=a=>present(a)&&a.alive&&!a.dungeonPartyId;
export const atDungeonEntrance=a=>present(a)&&a.alive&&!a.journey&&a.mapId===DUNGEON_TOWN&&
 distance(a,DUNGEON_ENTRANCE)<=DUNGEON_ENTRANCE_RADIUS&&!a.enchantJob;
const inRoom=(a,party)=>present(a)&&a.alive&&a.mapId===DUNGEON_MAP&&a.dungeonPartyId===party.id;
export const dungeonParties=sim=>Object.values(sim.dungeons?.parties||{});
export const dungeonPartyOf=(sim,a)=>sim.dungeons?.parties[a.dungeonPartyId];
export const dungeonRoomChoice=sim=>dungeonPartyOf(sim,sim.player)?.roomChoice??null;
export const dungeonMembers=(sim,party)=>party.members.map(id=>actorById(sim,id)).filter(Boolean);
export const dungeonRoomMobs=party=>roomMobs.get(party)||[];
const positiveInteger=value=>Number.isSafeInteger(value)&&value>=1;
const dungeonClan=(sim,party)=>sim.clans.find(c=>c.id===party.clanId);
const nextRoom=(sim,party)=>party.room===DUNGEON_ROOMS.length?dungeonFirstRoom(dungeonClan(sim,party),party.floor+1):party.room+1;
const validTimestamp=at=>at==null||Number.isFinite(at)&&at>=0;

export function validDungeonAttempts(attempts){
 return !!attempts&&typeof attempts==='object'&&!Array.isArray(attempts)&&Object.entries(attempts).every(([floor,count])=>
  String(Number(floor))===floor&&positiveInteger(Number(floor))&&positiveInteger(count));
}

function countDungeonAttempt(organizer,floor){
 if(!organizer)return 1;
 const attempts=organizer.dungeonAttempts??={};
 return attempts[floor]=Math.min(Number.MAX_SAFE_INTEGER,(attempts[floor]??0)+1);
}

export function validDungeonRecord(record){
 return !!record&&positiveInteger(record.floor)&&positiveInteger(record.room)&&record.room<=DUNGEON_ROOMS.length&&
  (record.attempt==null||positiveInteger(record.attempt))&&
  validTimestamp(record.at)&&
  typeof record.leaderId==='string'&&typeof record.leaderName==='string'&&typeof record.clanName==='string'&&
  validTimestamp(record.leaderCreatedAt)&&
  Array.isArray(record.roster)&&record.roster.length>0&&record.roster.length<=DUNGEON_PARTY_SIZE&&
  record.roster.every(a=>a&&typeof a.name==='string'&&typeof a.className==='string'&&
   (a.actorId==null||typeof a.actorId==='string')&&validTimestamp(a.createdAt)&&
   Number.isSafeInteger(a.level)&&a.level>=1&&a.level<=MAX_LEVEL&&Number.isFinite(a.gear)&&a.gear>=0&&
   (a.dungeonUpgrades==null||validDungeonUpgrades(a.dungeonUpgrades)));
}

export function validDungeonFirstClears(records){
 return !!records&&typeof records==='object'&&!Array.isArray(records)&&Object.entries(records).every(([floor,record])=>
  validDungeonRecord(record)&&floor===String(record.floor)&&record.room===DUNGEON_ROOMS.length);
}

function captureDungeonRecord(sim,party,members){
 const {floor,room,attempt,leaderId,leaderName,leaderCreatedAt,clanName}=party;
 const roster=members.map(a=>({actorId:a.id,createdAt:a.createdAt??0,name:a.name,classId:a.type,gender:a.gender,className:canonicalHeroName(a),level:a.level,gear:gearRatingPower(a),
  ...(a.dungeonUpgrades&&{dungeonUpgrades:{...a.dungeonUpgrades}})}));
 return {floor,room,attempt,at:sim.time,leaderId,leaderName,clanName,roster,...(leaderCreatedAt!=null&&{leaderCreatedAt})};
}

function secondsUntilSpider(sim){
 const event=sim.spiderEvent;
 if(event?.phase!=='waiting'||event.suspended||!sim.cryptEvent?.cycle)return null;
 if(sim.ghostHunt?.active||cryptActive(sim)||sim.castleEvent?.phase==='wave'||castleActive(sim))return null;
 if(sim.tournament?.phase==='preparation'||tournamentLocked(sim)||lateEvent(sim))return null;
 const seconds=event.nextAt-sim.time;
 return Number.isFinite(seconds)&&seconds>0&&seconds<=SPIDER_EVENT.interval?seconds:null;
}

export function dungeonWindow(sim){
 const remaining=dungeonsEnabled(sim)?secondsUntilSpider(sim):null;
 const open=remaining!==null&&remaining>DUNGEON_CLOSE_LEAD;
 const closing=remaining!==null&&remaining<=DUNGEON_CLOSE_LEAD&&remaining>DUNGEON_CLOSE_LEAD-DUNGEON_CLOSE_SECONDS;
 return {open,closing,remaining:open?remaining-DUNGEON_CLOSE_LEAD:closing?remaining-DUNGEON_CLOSE_LEAD+DUNGEON_CLOSE_SECONDS:0,
  exitRemaining:remaining===null?0:Math.max(0,remaining-DUNGEON_EXIT_LEAD)};
}

function shuffle(sim,actors){
 const result=[...actors];
 for(let index=result.length-1;index>0;index--){
  const other=Math.floor(sim.rng()*(index+1));
  [result[index],result[other]]=[result[other],result[index]];
 }
 return result;
}

function freeBots(sim,clan,{automatic=false}={}){
 return sim.members(clan).filter(a=>!a.isPlayer&&available(a)&&a.level>=DUNGEON_MIN_LEVEL&&
  (!automatic||!leaderControls(sim,a)));
}

function organizerOrder(sim,clan,bots){
 const cleric=bestClanSupport(sim.members(clan),'priestess');
 const priority=a=>a.id===clan.leader?0:isClanOfficer(a,clan)?1:a===cleric?2:3;
 return shuffle(sim,bots).sort((a,b)=>priority(a)-priority(b)||dungeonFloorOf(b)-dungeonFloorOf(a));
}

function takeRole(pool,members,type){
 if(members.some(a=>a.type===type))return;
 const index=pool.findIndex(a=>a.type===type);
 if(index>=0)members.push(pool.splice(index,1)[0]);
}

function reserve(sim,party,a,alreadyQueued=false){
 party.members.push(a.id);
 a.dungeonPartyId=party.id;
 if(a.townSeat){a.townSeat=null;a.resting=false;a.restReason='';}
 if(!alreadyQueued)trainBotDungeonUpgrades(sim,a);
}

function unreserve(party,a){
 party.members=party.members.filter(id=>id!==a.id);
 if(a.dungeonPartyId===party.id)delete a.dungeonPartyId;
 if(a.isPlayer)delete a.dungeonAutoTravel;
 if(!a.journey&&a.mapId===DUNGEON_TOWN){a.path=[];a.think=0;}
}

function createParty(sim,clan,leader,members,manual){
 const id=sim.dungeons.nextId++;
 const party=sim.dungeons.parties[id]={id,clanId:clan.id,clanName:clan.name,leaderId:leader.id,
  leaderName:leader.name,leaderCreatedAt:leader.createdAt??0,manual,phase:'gathering',
  startsAt:manual?null:sim.time+DUNGEON_GATHER_SECONDS,members:[]};
 for(const a of members)reserve(sim,party,a);
 return party;
}

function formClanParties(sim,clan){
 const bots=freeBots(sim,clan,{automatic:true}),count=Math.floor(bots.length/DUNGEON_PARTY_SIZE);
 if(!count&&bots.length<DUNGEON_BOT_MIN_SIZE)return 0;
 const organizers=organizerOrder(sim,clan,bots).slice(0,count);
 const selected=new Set(organizers),pool=shuffle(sim,bots.filter(a=>!selected.has(a)));
 const groups=organizers.map(organizer=>[organizer]);
 for(const members of groups)takeRole(pool,members,'priestess');
 for(const members of groups){
  members.push(...pool.splice(0,DUNGEON_PARTY_SIZE-members.length));
  createParty(sim,clan,members[0],members,false);
 }
 if(pool.length>=DUNGEON_BOT_MIN_SIZE){
  const leader=organizerOrder(sim,clan,pool)[0];
  createParty(sim,clan,leader,[leader,...pool.filter(a=>a!==leader)],false);
  return count+1;
 }
 return count;
}

function dropRoom(sim,party){
 roomMobs.delete(party);
 sim.allMobs=sim.allMobs.filter(m=>m.dungeonPartyId!==party.id);
 sim.projectiles=sim.projectiles.filter(p=>p.mapId!==DUNGEON_MAP||p.source.dungeonPartyId!==party.id);
}

function closeParty(sim,party,arrival){
 if(party.phase==='active')dropRoom(sim,party);
 delete sim.dungeons.parties[party.id];
 for(const a of dungeonMembers(sim,party)){
  if(a.mapId===DUNGEON_MAP){
   if(a.pendingSongDeath)sim.resolveSongDeath(a);
   if(a.mapId===DUNGEON_MAP&&present(a))sim.travel(a,DUNGEON_TOWN,arrival,{eventTransfer:true,deferShop:true});
  }
  unreserve(party,a);
 }
}

function currentClan(sim,party){return sim.clans.find(clan=>clan.id===party.clanId);}
function setOrganizer(party,actor){
 party.leaderId=actor.id;party.leaderName=actor.name;party.leaderCreatedAt=actor.createdAt??0;
 delete party.manualRecruitment;
}

function keepOrganizer(sim,party,clan){
 if(party.members.includes(party.leaderId))return true;
 const members=dungeonMembers(sim,party).filter(a=>present(a)&&a.clanId===party.clanId);
 const successor=!party.manual&&organizerOrder(sim,clan,members)[0];
 if(!successor){closeParty(sim,party);return false;}
 setOrganizer(party,successor);
 return true;
}

function fillAutomaticParty(sim,party,clan){
 const members=dungeonMembers(sim,party),pool=shuffle(sim,freeBots(sim,clan,{automatic:true}));
 const missing=DUNGEON_PARTY_SIZE-members.length;
 if(!missing)return;
 const picked=[];
 if(!members.some(a=>a.type==='priestess'))takeRole(pool,picked,'priestess');
 picked.push(...pool.slice(0,missing-picked.length));
 for(const a of picked)reserve(sim,party,a);
}

export function createHeroDungeon(sim,automaticSelection=false){
 const hero=sim.player,clan=sim.clans.find(c=>c.id===hero.clanId);
 if(!dungeonWindow(sim).open||!clan||!available(hero))return false;
 const bots=automaticSelection?shuffle(sim,freeBots(sim,clan)).slice(0,DUNGEON_PARTY_SIZE-1):[];
 createParty(sim,clan,hero,[hero,...bots],true);
 return true;
}

export function canReplaceInDungeon(sim,party,actor){
 const hero=sim.player;
 return !!(party?.phase==='gathering'&&!party.manual&&party.clanId===hero.clanId&&available(hero)&&
  actor&&!actor.isPlayer&&actor.dungeonPartyId===party.id&&actor.level<=hero.level);
}

export function joinHeroDungeon(sim,party,actor){
 if(!dungeonWindow(sim).open||!canReplaceInDungeon(sim,party,actor))return false;
 const hero=sim.player;
 unreserve(party,actor);
 reserve(sim,party,hero);
 if(party.leaderId===actor.id)setOrganizer(party,hero);
 return true;
}

function isHeroGathering(sim,party){
 const hero=sim.player;
 return !!(party?.phase==='gathering'&&party.id===hero.dungeonPartyId&&party.members.includes(hero.id)&&
  party.clanId===hero.clanId&&present(hero)&&hero.alive);
}

export function canManageHeroDungeon(sim,party){
 return isHeroGathering(sim,party)&&party.leaderId===sim.player.id;
}

export function canTakeDungeonLeadership(sim,party){
 return isHeroGathering(sim,party)&&!party.manual&&!party.roomChoice&&dungeonWindow(sim).open;
}

export function takeDungeonLeadership(sim){
 const party=dungeonPartyOf(sim,sim.player);
 if(!canTakeDungeonLeadership(sim,party))return false;
 setOrganizer(party,sim.player);
 party.manual=true;
 party.startsAt=null;
 return true;
}

function partyClanMember(sim,party,actor){
 return actor.clanId===party.clanId||party.leaderId===sim.player.id&&party.clanId===sim.player.clanId&&
  jointDungeonAllies(sim,party.clanId,actor.clanId);
}

function canRecruit(sim,party,actor){
 if(!present(actor)||actor.isPlayer||!actor.alive||!partyClanMember(sim,party,actor)||actor.mapId===DUNGEON_MAP)return false;
 if(!actor.dungeonPartyId)return true;
 const source=dungeonPartyOf(sim,actor);
 return source?.phase==='gathering'&&source!==party&&source.clanId===actor.clanId&&source.members.includes(actor.id);
}

export function dungeonRecruitPool(sim,party,{alliance=false}={}){
 const clan=currentClan(sim,party);
 if(!clan)return [];
 const pool=alliance?sim.allActors:sim.members(clan);
 return pool.filter(actor=>(alliance?actor.clanId!==clan.id:true)&&canRecruit(sim,party,actor));
}

export function editHeroDungeon(sim,actor,add){
 const hero=sim.player,party=dungeonPartyOf(sim,hero);
 if(!dungeonWindow(sim).open||!canManageHeroDungeon(sim,party)||
    !actor||actor.isPlayer)return false;
 if(add){
  const clan=currentClan(sim,party);
  if(!clan||party.members.length>=DUNGEON_PARTY_SIZE||!canRecruit(sim,party,actor))return false;
  const source=dungeonPartyOf(sim,actor);
  if(source){
   unreserve(source,actor);
   const sourceClan=currentClan(sim,source);
   if(sourceClan)keepOrganizer(sim,source,sourceClan);else closeParty(sim,source);
  }
  reserve(sim,party,actor,!!source);
 }else{
  if(actor.dungeonPartyId!==party.id)return false;
  unreserve(party,actor);
 }
 if(!party.manual)party.manualRecruitment=true;
 return true;
}

export function leaveHeroDungeon(sim){
 const hero=sim.player,party=dungeonPartyOf(sim,hero);
 if(party?.phase!=='gathering')return false;
 if(party.manual){closeParty(sim,party);return true;}
 unreserve(party,hero);
 const clan=currentClan(sim,party);
 if(!clan){closeParty(sim,party);return true;}
 fillAutomaticParty(sim,party,clan);
 if(!keepOrganizer(sim,party,clan))return true;
 if(party.startsAt-sim.time<120)party.startsAt=Math.max(party.startsAt,sim.time)+60;
 return true;
}

export function canExitHeroDungeon(sim,party=dungeonPartyOf(sim,sim.player)){
 const hero=sim.player;
 return !!(party&&dungeonPartyOf(sim,hero)===party&&party.members.includes(hero.id)&&!tournamentLocked(sim)&&
  (party.phase==='active'?inRoom(hero,party):party.roomChoice&&atDungeonEntrance(hero)));
}

export function exitHeroDungeon(sim,partyId){
 const hero=sim.player,party=dungeonPartyOf(sim,hero);
 if(party?.id!==partyId||!canExitHeroDungeon(sim,party))return false;
 if(party.remaining===0&&party.room===DUNGEON_ROOMS.length)unlockNextFloor(sim,party);
 const resume=!!party.roomChoice;
 closeParty(sim,party,DUNGEON_ENTRANCE);
 sim.skill('stop',hero);
 hero.moving=false;
 sim.setLeaderMode(true);
 if(resume)sim.paused=false;
 return true;
}

function roomCompositions(sim,room,clan){
 const [min,max]=DUNGEON_ROOMS[room-1],seen=new Set();
 return Array.from({length:3},()=>{
  const count=Math.max(1,min+Math.floor(sim.rng()*(max-min+1))-dungeonEnemyReduction(clan,room));
  const types=Array.from({length:count},()=>DUNGEON_ROOM_TYPES[Math.floor(sim.rng()*DUNGEON_ROOM_TYPES.length)]);
  const composition=()=>[...types].sort().join(',');
  // Rotating one enemy gives three distinct compositions even with identical random rolls.
  while(seen.has(composition()))types[0]=DUNGEON_ROOM_TYPES[(DUNGEON_ROOM_TYPES.indexOf(types[0])+1)%DUNGEON_ROOM_TYPES.length];
  seen.add(composition());
  return types;
 });
}

function pauseForRoomChoice(sim,party,floor,room,manual=true){
 const clan=dungeonClan(sim,party),enhancementRank=clanEnhancementRank(clan,'fewerEnemies');
 if(!party.roomChoice||party.roomChoice.floor!==floor||party.roomChoice.room!==room||(party.roomChoice.enhancementRank||0)!==enhancementRank){
  const shoppingUsed=party.roomChoice?.floor===floor&&party.roomChoice.shoppingUsed;
  party.roomChoice={floor,room,enhancementRank,options:manual?roomCompositions(sim,room,clan):null,...(shoppingUsed&&{shoppingUsed:true})};
 }
 sim.paused=true;
 return true;
}

function placeRoom(sim,party,members,chosenTypes,floorStart=false){
 if(floorStart)startDungeonFloorMeter(sim,party);
 const {home}=sim.terrains[DUNGEON_MAP];
 for(const [index,a]of members.entries()){
  sim.travel(a,DUNGEON_MAP,{x:home.x+(index%5-2)*64,y:home.y+Math.floor(index/5)*65},{eventTransfer:true});
  delete a.dungeonAutoTravel;
 }
 const [min,max]=DUNGEON_ROOMS[party.room-1];
 const clan=dungeonClan(sim,party);
 const count=chosenTypes?.length??Math.max(1,min+Math.floor(sim.rng()*(max-min+1))-dungeonEnemyReduction(clan,party.room)),mobs=[];
 for(let index=0;index<count+Number(party.room===DUNGEON_ROOMS.length);index++){
  const keeper=index===count;
  const type=keeper?DUNGEON_BOSS:chosenTypes?.[index]??DUNGEON_ROOM_TYPES[Math.floor(sim.rng()*DUNGEON_ROOM_TYPES.length)];
  const point=keeper?{x:1536,y:610}:{x:1040+(index%5)*240+sim.rng()*70,y:870+Math.floor(index/5)*166+sim.rng()*85};
  const m=sim.createMapMob('dungeon_'+party.id+'_'+party.floor+'_'+party.room+'_'+index,type,DUNGEON_MAP,point);
  const base=dungeonMobStats(type,party.floor,clan);
  Object.assign(m,{dungeonPartyId:party.id,dungeonStats:base,hp:base.hp,maxHp:base.hp,
   target:members[index%members.length],temporary:true});
  mobs.push(m);
 }
 party.remaining=mobs.length;
 roomMobs.set(party,mobs);
 sim.allMobs.push(...mobs);
 const {record}=sim.dungeons,{floor,room,leaderId}=party;
 if(floorStart)party.attempt=countDungeonAttempt(actorById(sim,leaderId,a=>present(a)&&a.dungeonPartyId===party.id),floor);
 if(!record||floor>record.floor||floor===record.floor&&room>record.room){
  sim.dungeons.record=captureDungeonRecord(sim,party,members);
 }
}

export function canLaunchDungeon(sim,party){
 return !!(party?.phase==='gathering'&&party.members.length>=(party.manual?DUNGEON_HERO_MIN_SIZE:DUNGEON_BOT_MIN_SIZE)&&party.members.length<=DUNGEON_PARTY_SIZE&&dungeonWindow(sim).open&&
  party.members.every(id=>atDungeonEntrance(actorById(sim,id))));
}

function launch(sim,party,chosenTypes){
 const organizer=actorById(sim,party.leaderId);
 const floor=dungeonFloorOf(organizer),room=dungeonFirstRoom(dungeonClan(sim,party),floor);
 if(chosenTypes===undefined&&party.members.includes(sim.player.id)&&
    (party.roomChoice||!sim.dungeonPreferences?.automaticFloors))return pauseForRoomChoice(sim,party,floor,room);
 delete party.roomChoice;
 Object.assign(party,{phase:'active',floor,startFloor:floor,room,startsAt:null});
 placeRoom(sim,party,dungeonMembers(sim,party),chosenTypes,true);
}

export function launchHeroDungeon(sim,{confirmedIncomplete=false}={}){
 const party=dungeonPartyOf(sim,sim.player);
 if(!party?.manual||party.leaderId!==sim.player.id||!canLaunchDungeon(sim,party))return false;
 if(party.members.length<DUNGEON_PARTY_SIZE&&!confirmedIncomplete)return false;
 launch(sim,party);
 return true;
}

export function requestDungeonTravel(sim,enabled=true){
 const hero=sim.player;
 if(!enabled){delete hero.dungeonAutoTravel;hero.path=[];return true;}
 if(!present(hero)||!hero.alive||hero.mapId===DUNGEON_MAP||!dungeonWindow(sim).open)return false;
 if(hero.leaderMode)sim.setLeaderMode(false);
 hero.autonomous=false;
 hero.dungeonAutoTravel=true;
 return true;
}

export function dungeonTravelWanted(sim,a){
 if(!dungeonsEnabled(sim)||a.mapId===DUNGEON_MAP)return false;
 if(a.isPlayer)return !!a.dungeonAutoTravel;
 return !!a.dungeonPartyId&&!!dungeonPartyOf(sim,a);
}

export function dungeonTravelTurn(sim,a,dt){
 if(a.enchantJob&&MAPS[a.mapId]?.city)return true;
 if(a.mapId===DUNGEON_TOWN){
  if(!atDungeonEntrance(a)){
   const goal=a.path.at(-1);
   if(goal&&(goal.x!==DUNGEON_ENTRANCE.x||goal.y!==DUNGEON_ENTRANCE.y))a.path=[];
   if(!a.path.length)sim.moveTo(a,DUNGEON_ENTRANCE.x,DUNGEON_ENTRANCE.y);
   sim.move(a,dt,stats(a).speed);
  }else{a.path=[];a.moving=false;}
  a.mode=(localize("dungeons.dungeon") + " ")+(atDungeonEntrance(a)?localize("dungeons.waiting-at-the-entrance"):localize("dungeons.toward-the-entrance"));
  return true;
 }
 if(MAPS[a.mapId]?.city){
  if(a.isPlayer)flyToCity(sim,a,DUNGEON_TOWN,{remote:true});
  else sim.routeTo(a,DUNGEON_TOWN);
  return true;
 }
 return sim.returnTown(a);
}

export function dungeonActorTurn(sim,a,party,chooseTarget=true){
 const support=a.type==='mage'||a.type==='priestess'||a.type==='bard'||a.type==='necromage';
 const allies=support?dungeonMembers(sim,party):null;
 const saveSongs=party.room<DUNGEON_ROOMS.length&&party.remaining===1;
 const saveHeroes=a.type==='bard'&&party.room===DUNGEON_ROOMS.length&&party.remaining===1&&
  allies.filter(b=>b.type==='bard'&&b.skills.songHeroes&&inRoom(b,party)).length<=2;
 if(support&&(autoFieldAbility(sim,a,sim.time,{candidates:allies,saveDungeonSongs:saveSongs,saveDungeonHeroes:saveHeroes})||autoHeal(sim,a,allies)))return true;
 if(a.think<=0){
  a.think=.8;
  if(allies)autoClanBuff(sim,a,allies);
  if(chooseTarget&&!sim.canAttack(a,a.target)){
   const mobs=dungeonRoomMobs(party).filter(m=>m.alive);
   const target=mobs.reduce((best,mob)=>!best||mob.hp<best.hp?mob:best,null);
   if(target)sim.targetMob(a,target);
  }
 }
 return false;
}

export function dungeonMobTarget(sim,mob){
 const party=dungeonPartyOf(sim,mob);
 if(!party)return null;
 let closest=null,range=Infinity;
 for(const id of party.members){
  const a=actorById(sim,id);
  if(!inRoom(a,party))continue;
  const d=distance(mob,a);
  if(d<range){range=d;closest=a;}
 }
 return closest;
}

function shareReward(members,total,grant){
 const share=Math.floor(total/members.length),remainder=total%members.length;
 members.forEach((actor,index)=>grant(actor,share+Number(index<remainder)));
}

export function dungeonMobDefeated(sim,mob,killer){
 const party=dungeonPartyOf(sim,mob);
 if(!party)return;
 party.remaining=Math.max(0,party.remaining-1);
 const alive=dungeonMembers(sim,party).filter(a=>inRoom(a,party));
 if(!alive.length)return;
 if(party.remaining===0&&party.room===DUNGEON_ROOMS.length){
  sim.dungeons.firstClears[party.floor]??=captureDungeonRecord(sim,party,alive);
  unlockClanEnhancements(sim,party.clanId);
  if(alive.includes(sim.player))masteryProgress(sim,{dungeonEnter:1,dungeonFloor:party.floor});
 }
 const base=mob.dungeonStats;
 shareReward(alive,base.coins,(a,coins)=>{farmCoins(sim,a,coins);a.kills++;});
 shareReward(alive,base.xp,(a,amount)=>{sim.awardXp(a,amount);masteryMonster(sim,a,mob,amount);});
 if(!killer.isMob){killer.totalKills++;killer.mobKills++;}
 sim.emit('kill',{mob,contributors:alive.map(a=>a.id)});
}

export function dungeonActorDefeated(sim,actor){
 if(present(actor)){
  sim.travel(actor,DUNGEON_TOWN,undefined,{eventTransfer:true,deferShop:true});
  actor.tournamentTownVisit=false;
 }
}

function advanceParty(sim,party,allowReturn,chosenTypes){
 const roster=dungeonMembers(sim,party),survivors=roster.filter(a=>inRoom(a,party));
 if(!survivors.length){closeParty(sim,party);return;}
 if(party.remaining>0)return;
 const nextFloor=party.room===DUNGEON_ROOMS.length,room=nextRoom(sim,party);
 if(nextFloor)unlockNextFloor(sim,party);
 if(chosenTypes===undefined&&survivors.includes(sim.player)){
  const preferences=sim.dungeonPreferences;
  const automatic=preferences?.automaticFloors===true;
  const manual=!automatic&&room!==DUNGEON_ROOMS.length;
  const automaticPause=automatic&&(nextFloor?preferences.pauseBetweenFloors:preferences.pauseBetweenRooms);
  if(party.roomChoice||manual||automaticPause)return pauseForRoomChoice(sim,party,party.floor+Number(nextFloor),room,manual);
 }
 delete party.roomChoice;
 for(const a of roster)if(a.mapId===DUNGEON_MAP&&a.pendingSongDeath)sim.resolveSongDeath(a);
 dropRoom(sim,party);
 party.room=room;
 if(nextFloor){
  party.floor++;
  if(allowReturn)survivors.push(...roster.filter(atDungeonEntrance));
 }
 placeRoom(sim,party,survivors,chosenTypes,nextFloor);
 for(const a of survivors)if(inRoom(a,party))restoreDungeonResources(a,nextFloor);
}

function unlockNextFloor(sim,party){
 const organizer=actorById(sim,party.leaderId);
 if(present(organizer))organizer.dungeonFloor=Math.max(dungeonFloorOf(organizer),party.floor+1);
}

function validRoomChoice(sim,party){
 const hero=sim.player,choice=party?.roomChoice;
 if(!choice||!party.members.includes(hero.id))return false;
 const gathering=party.phase==='gathering';
 const window=dungeonWindow(sim);
 if(gathering?!canLaunchDungeon(sim,party):
    party.remaining!==0||!inRoom(hero,party)||(!window.open&&!window.closing))return false;
 const floor=gathering?dungeonFloorOf(actorById(sim,party.leaderId)):party.floor+Number(party.room===DUNGEON_ROOMS.length);
 const room=gathering?dungeonFirstRoom(dungeonClan(sim,party),floor):nextRoom(sim,party);
 if(choice.floor!==floor||choice.room!==room)return false;
 if(choice.options===null)return !gathering;
 const [min,max]=DUNGEON_ROOMS[room-1];
 return room!==DUNGEON_ROOMS.length&&
  Array.isArray(choice.options)&&choice.options.length===3&&choice.options.every(types=>
   Array.isArray(types)&&types.length>=Math.max(1,min-dungeonEnemyReduction(dungeonClan(sim,party),room))&&types.length<=Math.max(1,max-dungeonEnemyReduction(dungeonClan(sim,party),room))&&types.every(type=>DUNGEON_ROOM_TYPES.includes(type)));
}

export function refreshClanDungeonChoices(sim,clanId){
 for(const party of dungeonParties(sim)){
  if(party.clanId!==clanId||!party.roomChoice)continue;
  const gathering=party.phase==='gathering';
  const floor=gathering?dungeonFloorOf(actorById(sim,party.leaderId)):party.floor+Number(party.room===DUNGEON_ROOMS.length);
  const room=gathering?dungeonFirstRoom(dungeonClan(sim,party),floor):nextRoom(sim,party);
  pauseForRoomChoice(sim,party,floor,room,party.roomChoice.options!==null);
 }
}

export function chooseDungeonRoom(sim,index){
 const party=dungeonPartyOf(sim,sim.player);
 if(!validRoomChoice(sim,party))return false;
 const {options}=party.roomChoice;
 const types=Number.isInteger(index)?options?.[index]:index===null&&options===null?null:undefined;
 if(types===undefined)return false;
 if(party.phase==='gathering')launch(sim,party,types);
 else advanceParty(sim,party,dungeonWindow(sim).open,types);
 sim.paused=false;
 return true;
}

export const dungeonFloorStartChoice=party=>!!party?.roomChoice&&(party.phase==='gathering'||
 party.room===DUNGEON_ROOMS.length&&party.roomChoice.floor===party.floor+1);

export function shopDungeonParty(sim){
 const party=dungeonPartyOf(sim,sim.player),choice=party?.roomChoice;
 if(!dungeonFloorStartChoice(party)||choice.shoppingUsed||!validRoomChoice(sim,party)||tournamentLocked(sim))return false;
 choice.shoppingUsed=true;
 for(const actor of dungeonMembers(sim,party)){
  if(actor.isPlayer||!present(actor)||!actor.alive)continue;
  sim.dungeonShopActor=actor;
  try{
   sim.shopBot(actor);
   while(actor.enchantJob)processEnchantJob(sim,actor);
   actor.tournamentTownVisit=false;
  }finally{delete sim.dungeonShopActor;}
 }
 return true;
}

function tickGathering(sim,party,beforeNewParties){
 const clan=currentClan(sim,party);
 if(!clan){closeParty(sim,party);return;}
 for(const id of [...party.members]){
  const a=actorById(sim,id);
  if(!a)party.members=party.members.filter(member=>member!==id);
  else if(!present(a)||!partyClanMember(sim,party,a))unreserve(party,a);
 }
 if(!keepOrganizer(sim,party,clan))return;
 if(party.manual)return;
 if(!party.manualRecruitment&&party.members.length<DUNGEON_PARTY_SIZE&&(beforeNewParties||sim.time>=(party.nextFillAt??0))){
  party.nextFillAt=sim.time+5;
  fillAutomaticParty(sim,party,clan);
 }
 if(sim.time>=party.startsAt&&canLaunchDungeon(sim,party))return launch(sim,party);
}

export function tickDungeons(sim){
 if(!dungeonsEnabled(sim))return;
 const state=sim.dungeons,remaining=secondsUntilSpider(sim);
 const open=remaining!==null&&remaining>DUNGEON_CLOSE_LEAD;
 const keepRuns=remaining!==null&&remaining>DUNGEON_CLOSE_LEAD-DUNGEON_CLOSE_SECONDS;
 let formNewParties=false,waitingForChoice=false;
 if(open){
  if(state.windowAt!==sim.spiderEvent.nextAt){
   state.windowAt=sim.spiderEvent.nextAt;state.check=-1;
  }
  const check=DUNGEON_GATHER_MARKS.findLastIndex(mark=>remaining<=mark);
  formNewParties=check>state.check&&remaining>=DUNGEON_GATHER_MARKS.at(-1)-.1;
  if(formNewParties)state.check=check;
 }else{
  state.notice=null;
  delete sim.player.dungeonAutoTravel;
 }
 for(const party of dungeonParties(sim)){
  if(party.phase==='gathering'){
   if(!open)closeParty(sim,party);
   else if(tickGathering(sim,party,formNewParties))waitingForChoice=true;
  }else if(!keepRuns)closeParty(sim,party);
  else if(advanceParty(sim,party,open))waitingForChoice=true;
 }
 if(formNewParties)for(const clan of sim.clans){
  const count=formClanParties(sim,clan);
  if(count&&sim.player.clanId===clan.id){
   state.notice={clanId:clan.id,until:sim.time+5};
   recordDungeonGathering(sim,clan,count);
  }
 }
 return waitingForChoice;
}

export function restoreDungeons(sim,saved){
 const state=sim.dungeons={...newDungeons(),...structuredClone(saved||{}),parties:{}};
 const enabled=dungeonsEnabled(sim);
 if(!enabled){state.notice=null;delete sim.player.dungeonAutoTravel;}
 if(!validDungeonRecord(state.record))state.record=null;
 if(!validDungeonFirstClears(state.firstClears))state.firstClears={};
 for(const a of sim.allActors){
  if(a.dungeonAttempts!=null&&!validDungeonAttempts(a.dungeonAttempts))delete a.dungeonAttempts;
  if(a.dungeonUpgrades!=null&&!validDungeonUpgrades(a.dungeonUpgrades))delete a.dungeonUpgrades;
 }
 const assigned=new Set();
 for(const party of enabled?Object.values(saved?.parties||{}):[]){
  if(!Number.isSafeInteger(party?.id)||party.id<=0||!['gathering','active'].includes(party.phase)||
     !Array.isArray(party.members)||party.members.length>DUNGEON_PARTY_SIZE||
     new Set(party.members).size!==party.members.length||party.members.some(id=>assigned.has(id)))continue;
  const roster=party.members.map(id=>actorById(sim,id)).filter(present);
  if(!roster.length)continue;
  const copy=structuredClone(party);
  copy.members=roster.map(a=>a.id);
  if(party.phase==='active'){
   if(!positiveInteger(party.floor)||!positiveInteger(party.room)||!DUNGEON_ROOMS[party.room-1])continue;
   if(!positiveInteger(copy.startFloor)||copy.startFloor>copy.floor)delete copy.startFloor;
   if(!positiveInteger(copy.attempt))copy.attempt=countDungeonAttempt(roster.find(a=>a.id===party.leaderId),copy.floor);
   const mobs=sim.allMobs.filter(m=>m.mapId===DUNGEON_MAP&&m.dungeonPartyId===party.id&&m.dungeonStats);
   roomMobs.set(copy,mobs);
   copy.remaining=mobs.filter(m=>m.alive).length;
  }
  restoreDungeonFloorMeter(sim,copy);
  state.parties[copy.id]=copy;
  state.nextId=Math.max(state.nextId,copy.id+1);
  for(const actor of roster){actor.dungeonPartyId=copy.id;assigned.add(actor.id);}
 }
 for(const a of sim.allActors){
  if(!assigned.has(a.id))delete a.dungeonPartyId;
  if(a.mapId===DUNGEON_MAP&&dungeonPartyOf(sim,a)?.phase!=='active'){
   sim.travel(a,DUNGEON_TOWN,undefined,{eventTransfer:true,deferShop:true});
  }
 }
 for(const party of dungeonParties(sim))if(party.roomChoice&&!validRoomChoice(sim,party))delete party.roomChoice;
 if(dungeonRoomChoice(sim))sim.paused=true;
 sim.allMobs=sim.allMobs.filter(m=>m.mapId!==DUNGEON_MAP||dungeonPartyOf(sim,m)?.phase==='active');
}
