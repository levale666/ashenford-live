import{buyBotBardServices,bardTownSeconds,prepareHeroBardWind,applyBardEntryWind,restoreHeroBardResources}from'./bard-services.mjs';
import{normalizeFarmDebt}from'./farm-debt.mjs';
import{newMastery,restoreMastery,masteryEvent,masteryGear,masterySkills,masteryLevelRank,masteryHire,masteryProgress,masteryLeadership}from'./mastery.mjs';
import{restingFor,restingForMana,restLabel,restCode}from'./rest-state.mjs';
import{t as localize,canonicalText}from'./language/index.mjs';
import{rebirthWorld,reservedBotNames,spawnWorldBot,switchThroneSpectator,finishWorldDeath}from'./world-survival.mjs';
import{worldRandom,validRandomState}from'./world-random.mjs';
import{snapshotWorldRuntime,restoreWorldRuntime}from'./world-runtime-state.mjs';
import{agingDeadline,restoreAging,tickAging}from'./world-aging.mjs';
import{alliedClans,restoreAlliances}from'./alliances.mjs';
import{leaderControls,setLeaderControl,issueLeaderOrder,followLeaderTravel,returnCastDuration,beginLeaderReturn,tickLeaderReturn,leaderBotTurn}from'./leader-mode.mjs';
import{compactInventory,removeInventoryCopies}from'./inventory-counts.mjs';
import{restoreTutorial,tutorialMobKilled,tutorialTravel,tutorialDeath}from'./tutorial.mjs';
import{migrateOldSEnchants}from'./enchant-migration.mjs';
import{attemptClanApplication,clanKickReason,playerRecruitmentPlan}from'./clan-recruitment.mjs';
import{manaRestTurn}from'./mana-rest.mjs';
import{healthRestStart,healthRestGoal}from'./recovery-preferences.mjs';
import{optimalFarmEnabled,holdOptimalRest,optimalFarmTurn}from'./optimal-farm.mjs';
import{restoreClosedBeetlePit}from'./beetle-pit.mjs';
import{painValue}from'./pain-ranking.mjs';
import{clanTransferReason,transferToClan,tickClanTransfers,restoreClanTransfers,cascadeEpicReplacement,displacedJewelry,transferCityEpicDuplicates}from'./clan-transfer.mjs';
import{MAX_LEVEL,XP_REQUIRED,compareLevelRank}from'./progression-limits.mjs';
import{beginActorLookups,endActorLookups,actorById,invalidateActorMaps}from'./actor-lookup.mjs';
import{beginStatReads,endStatReads}from'./rules.mjs';
import{newTournament,tournamentLocked,startTournament,tickTournament,snapshotTournament,restoreTournament}from'./tournament-event.mjs';
import{tournamentActionReason}from'./tournament-rules.mjs';
import{tickProjectiles}from'./combat-projectiles.mjs';
import{migrateUniqueEpics}from'./unique-epics.mjs';
import{migrateSpecialSkills}from'./special-skills.mjs';
import{armImmortal,preventWarriorDeath}from'./immortal-warrior.mjs';
import{healingMultiplier,tickControlTimers}from'./debuffs.mjs';
import{autoFieldAbility,castFieldAbility,fieldAbilityReason,availableLifeSong,reviveBySong,rearmLifeSong}from'./class-abilities.mjs';
import{upgradeAlchemyGear,enchantClanWithAlchemy,restoreNecromageGear,refreshPuppetClan,refreshPuppetSeniority,clearPuppetRole,restorePuppetClans,puppetExperienceMaster,puppetDamageTargets,damagePuppets}from'./necromancy.mjs';
import{restoreEpicHistory,restoreEpicInheritance}from'./epic-history.mjs';
import{auctionFunds,shoppingFunds,payForShopping,restoreAuctionReserve,WALLET_VERSION}from'./wallet.mjs';
import{tickEnchantJobs}from'./bot-enchant.mjs';
import{autonomousTurn}from'./player-autonomy.mjs';
import{strictPlayerMode,normalizePlayerAuto,priorityPlayerEnemy}from'./player-auto.mjs';
import{retimeBotJourneys,botJourneyPlan}from'./bot-travel.mjs';
import{CASTLE_EVENT,newCastleEvent,castleActive,clearCastleLocks,tickCastleEvent,recordCastleDamage,finishCastleEvent,finalHuntMap}from'./castle-event.mjs';
import{preyBand}from'./prey-policy.mjs';
import{noteCombat,safeFarmTurn,eventBossOpponent}from'./safe-farm.mjs';
import{equipOwnedEpics,redistributeSurplus,settleClanVault,tickClanVaults}from'./epic-loot.mjs';
import{cityFlightReason,flyToCity}from'./city-flight.mjs';
import{botPortalAllowed,botFarmAvailable}from'./bot-destination.mjs';
import{bindDoppelganger,onFinalMobDeath,mobGoldReward}from'./final-mobs.mjs';
import{portalAvailable}from'./maps-v050.mjs';
import{newCryptEvent,newGhostHunt,cryptActive,cryptParticipant,checkCryptParticipation,tickEndgame,recordCryptDamage,finishCryptEvent,routeEndgameBot,endgameDestination,eventBotDestination,CRYPT_EVENT,clearCryptLocks,migrateCryptWave}from'./endgame-event.mjs';
import{entryReason,routeReason,pvpTravelReason}from'./travel-policy.mjs';
import{isEllieMap,lateEvent,lateEventMap,lateDetailedMap,lateEntryReason,lateGatherDestination}from'./late-event-policy.mjs';
import{newLateEvents,restoreLateEvents,tickLateEvents,lateArenaEnemy,recordLateDamage,awardEggCoins,onLateMobDeath,onLateActorDeath,lateMobTurn}from'./late-events.mjs';
import{TOWN_ROAMERS,townRoamerLimit,updateTownCrowds,townIdle}from'./town-idle.mjs';
import{DEFAULT_GENDER}from'./hero-appearance.mjs';
import{APPEARANCE_SLOTS,refreshEquipmentAppearance}from'./equipment-appearance.mjs';
import{controlImmune,effectiveMobLevel,attackPeriod,rollAttack,applyControl,tickMobEffects,aggroTarget,clearMobAggro,withinMobLeash,useCombatUtility,resetOnKill,attackIds,hostileSkill,absoluteDefenseDamage,banishTarget,castBanish}from'./advanced-combat.mjs';
import{tickBuffs,changeBuffs}from'./actor-effects.mjs';
import{manualCombatTarget,autoTargetAllowed,preferredCombatTarget,selfDefenseTarget,noteIncomingAttack,endSelfDefense}from'./combat-intent.mjs';
import{canRest,restRemaining,restBlockReason,markPvp,recoverResources}from'./rest-policy.mjs';
import{tickCombatResources}from'./combat-math.mjs';
import{mobHealth,mobArmor,mobAttack,worldBossHpPerLevel}from'./mob-rules.mjs';
import{newSpiderEvent,tickSpiderEvent,eventParticipant,eventActive,checkSpiderParticipation,spiderEntryReason,spiderLockRemaining,clearSpiderLocks,sealSpiderBoss,SPIDER_EVENT,recordBossDamage,finishSpiderEvent,mobCanRespawn}from'./spider-event.mjs';
import{journeyArrival,entryPoint,eventEntryPoint,clanDeploymentPoint}from'./spawn-policy.mjs';
import{compactLastHelp,buffEffect,healEffect,healPower,autoHeal,grantClanBuffs,extendCarriedDungeonBuffs,clearDungeonBuffTime}from'./support.mjs';
import{farmCoins,distributeClanGold,CLAN_GOLD_INTERVAL,setClanMembership,recordClanPvp,payClanRecruit,restoreClanGoldRouting,updateClanGoldLevel,decayClanRating}from'./clan-finance.mjs';
import{skillTotal,normalizeHotbar}from'./ui-policy.mjs';
import{inventoryMethods}from'./inventory.mjs';
import{rewardRates,redEventPvp}from'./rewards.mjs';
import{actorV4State,decayDeathPain}from'./state-v4.mjs';
import{clanCapacity,nextClanPopulation,loyaltyStayChance,clanAdmission,clanHiringReason,isClanOfficer,isJuniorOfficer,CLAN_JOIN_INTERVAL,CLAN_LOYALTY_INTERVAL,BOT_SPAWN_INTERVAL}from'./clan-policy.mjs';
import{normalizeWorldSettings,initialWorldPopulation}from'./world-settings.mjs';
import{newWorldJournal,restoreWorldJournal,recordLevelMilestone,recordClanAlert,tickWorldJournal}from'./world-journal.mjs';
import{nextMarketCleanupAt,restoreMarketCleanup,tickClassicMarket}from'./market-cleanup.mjs';
import{nextMarketExpiryCheck,restoreMarketListings,tickMarketListings}from'./market-listings.mjs';
import{chooseHuntMap,shopPriorities,startJourney,travelSeconds,ECONOMY_MODELS}from'./bot-policy.mjs';
import{advanceHiddenPve,syncDetailedMap,BACKGROUND_PVE}from'./background.mjs';
import{prepareVisibleClash,visibleClanTurn,syncPlayerClanClash,maybeHiddenPvp,interruptRally,syncClashVisibility,syncOpenClanMember}from'./clan-combat.mjs';
import{managesOpenClash,reactOpenClanHit,reconsiderOpenClanKill,clearOpenClash,openClanMap}from'./open-clan-combat.mjs';
import{createTerrain,MAPS,random,distance,clamp,routeMaps,closestTown}from'./world.mjs';
import{CLASSES,ITEMS,SKILLS,MOB_TYPES,TRAITS,GRADE_LEVELS,stats,fieldEffect,ghostFormActive,itemFor,itemBaseId,marketItem,maxSkillRank,mitigated,skillFactor,skillLevel,skillPrice,skillCooldown,isAttackSkill,skillMatches,freeCount,purchaseLimit,skillMana,gearRatingPower,junkSummary,REVIVE_FRACTION,townStaySeconds,bestEquipSlot}from'./rules.mjs';
import{clanLedger,restoreClanLedgers}from'./clan-ledger.mjs';
import{appointJuniorOfficer,chargeJuniorOfficerLoyalty,restoreJuniorOfficers}from'./clan-junior-officers.mjs';
import{restoreClanEnhancements,tickClanEnhancementPurchases}from'./clan-enhancements.mjs';
import{DUNGEON_MAP,sameDungeonInstance}from'./dungeon-rules.mjs';
import{newDungeons,restoreDungeons,tickDungeons,dungeonPartyOf,dungeonTravelWanted,dungeonTravelTurn,dungeonActorTurn,dungeonMobTarget,dungeonMobDefeated,dungeonActorDefeated}from'./dungeons.mjs';
import{recordDungeonDamage,recordDungeonHealing}from'./dungeon-meter.mjs';
import{generateBotName,actorNameKey,DEFAULT_CLAN_NAMES,randomClanName,similarClanName,LEGACY_CLAN_NAMES,shortenGeneratedClanNames}from'./names.mjs';
export{CLASSES};
const DIRECT_COMBAT_SKILLS=['root','dispel','silence','wound','banish'];
const PORTAL_RADIUS=95;

function tickInactiveCombatEffects(actor,dt){
 for(const id of ['openingShot','absoluteDefense']){
  if(actor.cooldowns?.[id]>0)actor.cooldowns[id]=Math.max(0,actor.cooldowns[id]-dt);
 }
 const defense=actor.buffs?.absoluteDefense;
 if(!defense)return;
 defense.left-=dt;
 if(defense.left<=0)delete actor.buffs.absoluteDefense;
}

export{XP_REQUIRED};
export const MOB_XP=level=>10*level;
export const facing=(dx,dy)=>dy>=0?(dx>=0?0:1):(dx>=0?2:3);
export function createActor(id,type,x,y,isPlayer=false){return{...actorV4State(),id,type,gender:DEFAULT_GENDER[type],appearanceTier:0,joinClanEvents:true,autoTargetMode:'mixed',safeFarm:false,needsRecovery:false,immortalReady:false,wounded:0,woundRank:null,stunned:0,name:isPlayer?canonicalText('engine.wanderer'):id,isPlayer,createdAt:0,levelReachedAt:0,townArrivedAt:0,mapId:'town',x,y,level:1,xp:0,kills:0,pvpKills:0,coins:0,hp:CLASSES[type].hp,maxHp:CLASSES[type].hp,mp:100,maxMp:100,returnCast:null,alive:true,dead:0,generation:0,dir:0,phase:0,moving:false,target:null,manualTarget:null,path:[],cooldown:0,attackTime:0,attackDuration:.65,attackSerial:0,hitFlash:0,combat:0,resting:false,restReason:'',queuedSkill:null,auto:false,think:0,repath:0,rooted:0,cocooned:0,portalCD:0,mode:localize("beetle-pit.town"),inventory:{['starter_'+type]:1,linen:1},gearInstances:{},equipment:{weapon:'starter_'+type,body:'linen'},skills:{returnTown:1,basic_sword:1,basic_bow:1,basic_magic:1,['basic_'+CLASSES[type].family]:1},proficiency:{weapon:0,armor:0},hotbar:['attack','power_'+CLASSES[type].family,null,null,null,null],cooldowns:{},buffs:{},traits:Object.fromEntries(Object.keys(TRAITS).map(k=>[k,5])),clanId:null,townUntil:0,activityAt:180,friendAt:60,clanAt:CLAN_JOIN_INTERVAL,loyaltyAt:CLAN_LOYALTY_INTERVAL,contributors:new Map(),pendingListings:[],lastHelp:{}};}
export function makeMob(id,level,x,y,type='keltir',mapId='starter'){const maxHp=mobHealth(MOB_TYPES[type],level);return{id,type,isMob:true,mapId,level,name:MOB_TYPES[type].name,x,y,spawn:{x,y},hp:maxHp,maxHp,alive:true,dead:0,generation:0,boundLevel:false,contributors:new Map(),target:null,taunt:null,returningHome:false,dir:0,phase:0,moving:false,path:[],cooldown:0,attackTime:0,attackDuration:.55,hitFlash:0,repath:0,rooted:0,wander:2};}
export function splitReward(total,entries){const sum=entries.reduce((s,e)=>s+e[1],0);if(!sum)return[];const rows=entries.map(([id,n])=>({id,raw:total*n/sum,value:Math.floor(total*n/sum)}));let left=total-rows.reduce((s,e)=>s+e.value,0);for(const r of [...rows].sort((a,b)=>(b.raw-b.value)-(a.raw-a.value)||a.id.localeCompare(b.id))){if(left--<=0)break;r.value++;}return rows.map(r=>[r.id,r.value]);}
export class Simulation{
 constructor(terrain=createTerrain('starter'),{seed,bots,mobs,clanNames=[],background=true,journeys=true,worldSettings}={}){this.worldSettings=normalizeWorldSettings(worldSettings);this.worldJournal=newWorldJournal();this.terrains=Object.fromEntries(Object.keys(MAPS).map(k=>[k,k===terrain.mapId?terrain:createTerrain(k)]));this.rng=this.randomSource=worldRandom(seed);this.background=background;this.journeys=journeys;this.townRoamerLimit=TOWN_ROAMERS;this.paused=false;this.observedId=null;this.detailMaps=new Set(background?['town']:Object.keys(MAPS));this.nextClash=0;this.metrics={hiddenPveSeconds:0,hiddenClashes:0,hiddenBattleSeconds:0,visibleClashes:0,hiddenBatches:0};this.time=0;this.spiderEvent=newSpiderEvent();this.cryptEvent=newCryptEvent();this.ghostHunt=newGhostHunt();this.castleEvent=newCastleEvent();this.lateEvents=newLateEvents();this.tournament=newTournament();this.tournamentArena=null;this.sharedClock=0;this.epicHistory=[];this.epicInheritance=[];this.epicHistoryStartedAt=0;this.nextEpicRecord=0;this.nextMaxLevelOrder=0;this.events=[];this.projectiles=[];this.nextShot=0;this.nextBot=0;this.nextListing=0;this.nextItem=0;this.nextClan=0;this.spawnAt=BOT_SPAWN_INTERVAL;this.clanNames=clanNames.length?clanNames:DEFAULT_CLAN_NAMES;this.clans=[];this.market=[];this.player=createActor('player','warrior',1550,1100,true);this.allActors=[this.player];this.allMobs=[];
  this.botDeaths=0;this.pendingRebirths=[];this.leaderOrder=null;this.issuedBotNames=new Set();this.alliances=null;
  restoreAging(this,{});
  this.marketCleanupAt=rebirthWorld(this)||this.worldSettings.aging?null:nextMarketCleanupAt(this.time);
  this.marketExpiryCheckAt=nextMarketExpiryCheck(this.time);
  const startingBots=bots??initialWorldPopulation(this.worldSettings),usedNames=new Set([actorNameKey(this.player.name)]);
  for(let i=0;i<startingBots;i++)this.addBot(usedNames);
  this.dungeons=newDungeons();
  this.tutorial=restoreTutorial();
  this.mastery=newMastery();
  this.clanGoldBankOnly=false;
  for(const mapId of Object.keys(MAPS).filter(k=>!MAPS[k].city&&k!==DUNGEON_MAP))this.populateMap(mapId,mobs);
 }

 populateMap(mapId,count){if(['beetlePit','shadowApproach','shadowArena'].includes(mapId))return;const t=this.terrains[mapId],config=MAPS[mapId],n=count===undefined?config.mobs:count;for(let i=0;i<n;i++){const sector=i%100,col=sector%10,row=Math.floor(sector/10);const p=t.nearest(col*t.width/10+260+this.rng()*(t.width/10-520),row*t.height/10+180+this.rng()*(t.height/10-360));const index=config.tier>=2?i%config.mobTypes.length:mapId==='starter'?(col<2?0:col<6?1:2):(col<3?0:col<7?1:2),type=config.mobTypes[index],m=makeMob(mapId+'_'+i,this.rollLevel(type,mapId),p.x,p.y,type,mapId);m.lastSimAt=this.time;this.allMobs.push(m);}if(mapId==='starter')this.allMobs.filter(m=>m.mapId===mapId).slice(100,104).forEach((m,i)=>{const p=t.nearest(850+i*190,1200+(i%2)*280);Object.assign(m,makeMob(m.id,this.rollLevel('keltir'),p.x,p.y));});}
 createMapMob(id,type,mapId,p){
  const spec=MOB_TYPES[type],m=makeMob(id,this.rollLevel(type,mapId),p.x,p.y,type,mapId);
  if(spec.hpPerWorldLevel){
   const worldLevels=this.allActors.reduce((sum,actor)=>sum+actor.level,0);
   m.hp=m.maxHp=worldBossHpPerLevel(spec,this.worldSettings)*worldLevels;
  }
  m.lastSimAt=this.time;return m;
 }
 respawnMob(m){delete m.firstAttackerId;delete m.weaken;delete m.successor;delete m.chainPending;const generation=m.generation+1,p=this.terrains[m.mapId].nearest(m.spawn.x,m.spawn.y);Object.assign(m,makeMob(m.id,this.rollLevel(m.type,m.mapId),p.x,p.y,m.type,m.mapId));m.generation=generation;m.lastSimAt=this.time;}
 reviveActor(a=this.player){if(a.pendingSongDeath)this.resolveSongDeath(a);if(a.retiredLife||a.awaitingClass||a.eliminated||a.alive||!a.isPlayer&&a.dead>0)return false;a.alive=true;a.dead=0;a.auto=a.isPlayer?false:a.auto;const town=closestTown(MAPS,a.mapId);this.travel(a,town,undefined,{revival:true});{const currentStats=stats(a);a.maxHp=currentStats.maxHp;a.maxMp=currentStats.maxMp;}a.hp=a.isPlayer?Math.max(1,Math.ceil(a.maxHp*REVIVE_FRACTION)):a.maxHp;a.mp=a.isPlayer?Math.floor(a.maxMp*REVIVE_FRACTION):a.maxMp;if(a.isPlayer&&a.autonomous){a.auto=true;a.autonomyReviveAt=null;}if(!a.isPlayer)a.townUntil=this.time+Math.max(bardTownSeconds(a,townStaySeconds(a.traits.urban)),bardTownSeconds(a,townStaySeconds(a.traits.deathRest),'revival'));a.destination=null;if(a.isPlayer)restoreHeroBardResources(this,a);this.emit('revive',{actor:a});return true;}
 cityFlightReason(to,a=this.player){return cityFlightReason(this,a,to);}
 flyToCity(to,a=this.player){return flyToCity(this,a,to);}
 get scene(){return tournamentLocked(this)&&this.tournamentArena?this.tournamentArena:this;}
 get viewActor(){const scene=this.scene;return scene!==this?scene.viewActor:this.observedId==null?this.player:actorById(this,this.observedId)||this.player;}get viewMapId(){return this.viewActor.mapId;}get terrain(){const scene=this.scene;return scene!==this?scene.terrain:this.terrains[this.viewMapId];}
 get actors(){const scene=this.scene;if(scene!==this)return scene.actors;const viewer=this.viewActor;return this.allActors.filter(a=>a.mapId===viewer.mapId&&!a.journey&&sameDungeonInstance(viewer,a));}
 get mobs(){const scene=this.scene;if(scene!==this)return scene.mobs;const viewer=this.viewActor;return this.allMobs.filter(m=>m.mapId===viewer.mapId&&sameDungeonInstance(viewer,m));}
 isVisibleMap(mapId){return !this.background||mapId===this.player.mapId||!!this.observedId&&mapId===this.viewMapId;}
 monsterControl(m,a){if(MOB_TYPES[m.type].cocoon&&!(m.cocoonUntil>this.time)&&distance(m,a)<=380&&this.canAttack(m,a)){m.cocoonUntil=this.time+60;applyControl(this,m,a,'cocoon');if(a.lastDebuff?.outcome==='applied')this.emit('cocoon',{actor:a,mob:m});return true;}return false;}
 isDetailed(mapId){return !!(!this.background||mapId===DUNGEON_MAP||mapId===lateDetailedMap(this)||MAPS[mapId]?.shared||mapId==='crypt'&&cryptActive(this)||mapId==='castle'&&castleActive(this)||mapId===this.player.mapId||this.observedId&&mapId===this.viewMapId);}
 observe(id){if(this.scene!==this){const a=this.scene.allActors.find(a=>a.id===id);if(!a)return false;this.scene.observedId=a.id;return true;}const a=this.allActors.find(a=>a.id===id);if(!a||a.journey||this.player.eliminated&&(a.isPlayer||!a.alive))return false;if(!this.isDetailed(a.mapId))syncDetailedMap(this,a.mapId);this.observedId=a.isPlayer?null:a.id;return true;}
 stopObserving(){if(this.scene!==this){this.scene.observedId=null;return;}if(this.player.eliminated){switchThroneSpectator(this);return;}this.observedId=null;}
 setLeaderMode(enabled){const result=setLeaderControl(this,enabled);if(result&&enabled)masteryLeadership(this);return result;}
 rallyAt(x,y){return issueLeaderOrder(this,x,y);}
 togglePause(){this.paused=!this.paused;return this.paused;}
 setTownRoamerLimit(value){
  this.townRoamerLimit=townRoamerLimit(value);
  this.townCrowdsAt=0;
  if(!tournamentLocked(this))updateTownCrowds(this);
  return this.townRoamerLimit;
 }
 setAutonomy(enabled){const a=this.player;a.autonomous=!!enabled;if(enabled){a.auto=!!a.alive;a.autonomyMap=(!MAPS[a.mapId]?.city?a.mapId:a.lastFarmMap)||null;if(!a.alive)a.autonomyReviveAt=Math.max(this.time,(a.diedAt??this.time)+30);a.think=0;}else{a.autonomyReviveAt=null;if(restingFor(a,'autonomy')){a.resting=false;a.restReason='';}}return a.autonomous;}
 setAutoTargetMode(mode){const a=this.player;a.autoTargetMode=['pve','pvp','both'].includes(mode)?mode:'mixed';if(a.selfDefense)a.selfDefense.resumeManual=null;a.manualTarget=null;a.target=null;a.path=[];a.queuedSkill=null;if(a.joinClanEvents===false)a.clash=null;a.think=0;return a.autoTargetMode;}
 setRestoreMana(enabled){const a=this.player;a.restoreMana=!!enabled;if(!enabled&&restingFor(a,'mana')){a.manaRestGoal=null;a.resting=false;a.restReason='';}a.think=0;return a.restoreMana;}
 setSafeFarm(enabled){const a=this.player;a.safeFarm=!!enabled;a.needsRecovery=a.safeFarm;if(!a.safeFarm&&restingFor(a,'safeFarm')){a.resting=false;a.restReason='';}a.think=0;return a.safeFarm;}
 setClanEvents(enabled){const a=this.player;a.joinClanEvents=!!enabled;normalizePlayerAuto(a);a.think=0;if(!enabled&&a.clash){clearOpenClash(a);if(!manualCombatTarget(this,a)){a.target=null;a.path=[];}a.think=0;}return a.joinClanEvents;}
 emit(type,data={}){this.events.push({type,...data});masteryEvent(this,type,data);}drainEvents(){return this.events.splice(0);}
 rollLevel(type,mapId){const config=MAPS[mapId],index=config?.mobTypes?.indexOf(type);const min=config?.mobLevels?.[type]?.[0]??(config?.tier===2?config.minLevel+Math.max(0,index):MOB_TYPES[type].min),max=config?.mobLevels?.[type]?.[1]??(config?.tier===2?min+3:MOB_TYPES[type].max);return min+Math.floor(this.rng()*(max-min+1));}
 playerRank(kind='level'){return [...this.allActors].sort((a,b)=>(kind==='pain'?painValue(b)-painValue(a):kind==='pvpPoints'?(b.pvpPoints||0)-(a.pvpPoints||0):kind==='pvp'?(b.pvpKills||0)-(a.pvpKills||0):kind==='pve'?(b.mobKills||0)-(a.mobKills||0):kind==='gear'?gearRatingPower(b)-gearRatingPower(a):compareLevelRank(a,b))||a.id.localeCompare(b.id));}
 restoreMaxLevelOrder(saved){
  const capped=this.playerRank().filter(a=>a.level===MAX_LEVEL);
  this.nextMaxLevelOrder=Math.max(saved.nextMaxLevelOrder||0,...capped.map(a=>a.maxLevelOrder||0));
  for(const a of capped)if(!a.maxLevelOrder)a.maxLevelOrder=++this.nextMaxLevelOrder;
 }
 callClanMember(a){
  const hero=this.player,mapId=hero.mapId;
  if(!a||a.isPlayer||a.retiredLife||a.eliminated||a.awaitingClass||!hero.clanId||a.clanId!==hero.clanId||
     !MAPS[mapId]||mapId===DUNGEON_MAP||mapId==='shadowArena')return false;
  if(a.alive&&a.mapId===mapId&&!a.journey)delete a.clanCall;
  else a.clanCall={clanId:hero.clanId,mapId};
  a.think=0;
  return true;
 }
 clanCallDestination(a){
  const {clanId,mapId}=a.clanCall;
  if(!clanId||clanId!==a.clanId||clanId!==this.player.clanId||!MAPS[mapId]||a.mapId===mapId&&!a.journey){
   delete a.clanCall;
   return null;
  }
  return eventBotDestination(this,a)||!botFarmAvailable(this,mapId)||entryReason(this,a,mapId)?null:mapId;
 }
 returnTown(a=this.player,{safe=false}={}){
  if(a.isPlayer&&!a.alive)return this.reviveActor(a);
  if(safe||a.leaderRelease||dungeonTravelWanted(this,a)){
   if(a.leaderRelease)a.leaderRelease.returnRequested=true;
   if(safe&&a.stunned>0||restRemaining(a,this.time)>0||a.combat>0||a.attackTime>0||(a.pvpBusyUntil||0)>this.time||
      this.isDetailed(a.mapId)&&this.allMobs.some(m=>m.target===a&&m.alive&&m.mapId===a.mapId))return false;
  }
  const reason=this.skillReason('returnTown',a);if(reason){a.actionError=reason;return false;}
  const withFollowers=a.isPlayer&&a.mapId!==DUNGEON_MAP&&!a.dungeonAutoTravel&&leaderControls(this,a),seconds=returnCastDuration(this,a,withFollowers);
  a.manualTarget=null;if(a.isPlayer)a.auto=false;a.returnCast={left:seconds,total:seconds};a.target=null;a.path=[];a.queuedSkill=null;a.resting=false;a.destination=null;a.moving=false;a.mode=localize("app.return-to-town");
  if(withFollowers)beginLeaderReturn(this);return true;
 }
 addBot(usedNames=reservedBotNames(this),{identity,randomClass=false}={}){
  const types=Object.keys(CLASSES),index=identity?null:this.nextBot++;
  const type=identity?.type??types[randomClass?Math.floor(this.rng()*types.length):index%types.length];
  const a=createActor(identity?.id??'bot'+index,type,1300+this.rng()*400,1100+this.rng()*300);
  if(identity){
   Object.assign(a,{name:identity.name,gender:identity.gender,traits:{...identity.traits},
    enchantAI:identity.enchantAI,economyModel:identity.economyModel,generation:identity.generation+1});
   if(identity.clanHistory)a.clanHistory=identity.clanHistory;
  }else{
   a.gender=this.rng()<.5?'male':'female';
   a.name=generateBotName(a.gender,this.rng,usedNames);
   for(const key in a.traits)a.traits[key]=1+Math.floor(this.rng()*10);
   a.enchantAI=1+Math.floor(this.rng()*3);
  }
  const nameKey=actorNameKey(a.name);
  usedNames.add(nameKey);this.issuedBotNames.add(nameKey);
  a.createdAt=a.levelReachedAt=this.time;
  if(this.worldSettings.aging)a.retireAt=identity?.retireAt??agingDeadline(this,this.time);
  a.townArrivedAt=this.time;a.townUntil=this.time+townStaySeconds(a.traits.urban);
  a.activityAt=this.time+180;a.friendAt=this.time+60;a.clanAt=this.time+CLAN_JOIN_INTERVAL;
  a.loyaltyAt=this.time+CLAN_LOYALTY_INTERVAL;a.painAt=this.time+3600;a.backgroundAt=this.time;
  a.nextFarmAt=this.time+60;a.nextPvpAt=this.time+30;
  if(!identity)a.economyModel=Object.keys(ECONOMY_MODELS)[Math.floor(this.rng()*4)];
  this.allActors.push(a);
  recordClanAlert(this,a);
  if(this.player.eliminated&&!this.observedId)switchThroneSpectator(this);
  return a;
 }
 canAttack(a,b){
  if(!a?.alive||!b?.alive||a===b||a.journey||b.journey||a.mapId!==b.mapId||!sameDungeonInstance(a,b))return false;
  const map=this.terrains[a.mapId];
  return a.isMob||b.isMob?!map?.city:!!map?.pvp&&!alliedClans(this,a,b);
 }
 canSupport(a,b){return a.alive&&b?.alive&&a.mapId===b.mapId&&sameDungeonInstance(a,b)&&(!this.terrains[a.mapId]?.pvp||a===b||alliedClans(this,a,b));}
 moveTo(a,x,y,{retryPortal=false}={}){
  if(!a.alive)return;
  const terrain=this.terrains[a.mapId];
  if(retryPortal&&a.heldLeaderPortal&&terrain.portals.some(g=>(g.id||g.to)===a.heldLeaderPortal&&distance(g,{x,y})<PORTAL_RADIUS)){
   delete a.heldLeaderPortal;
  }
  a.manualTarget=null;a.returnCast=null;a.resting=false;a.restReason='';a.queuedSkill=null;a.target=null;a.path=terrain.path(a,{x,y});a.repath=0;
 }
 targetMob(a,b,{manual=false}={}){
  if(!this.canAttack(a,b))return false;
  if(manual&&a.isPlayer){
   a.manualTarget={id:b.id,generation:b.generation,mapId:b.mapId,isMob:!!b.isMob};
   if(a.mapId===DUNGEON_MAP&&a.leaderMode)this.leaderOrder=null;
  }
  a.returnCast=null;a.target=b;a.resting=false;a.restReason='';a.queuedSkill=null;a.repath=0;a.path=[];
  a.mode=distance(a,b)>CLASSES[a.type].range?localize("engine.approaching-target"):localize("app.combat");return true;
 }
 manualMove(dx,dy,dt){
  if(this.paused)return;const a=this.player;if(!a.alive||a.rooted>0||a.stunned>0)return;
  delete a.dungeonAutoTravel;
  if(a.leaderMode)this.leaderOrder=null;
  a.manualTarget=null;a.returnCast=null;a.auto=false;a.autonomous=false;endSelfDefense(a,{resume:false});a.target=null;a.path=[];a.resting=false;
  const d=Math.hypot(dx,dy)||1,s=stats(a).speed*dt,t=this.terrains[a.mapId];
  a.x=clamp(a.x+dx/d*s,66,t.width-66);a.y=clamp(a.y+dy/d*s,66,t.height-66);a.dir=facing(dx,dy);a.phase+=dt*7;a.moving=true;
 }
 move(a,dt,speed){
  a.moving=false;if(a.rooted>0||a.stunned>0)return;let budget=Math.max(0,speed*dt),steps=0;
  while(a.path.length&&steps++<64){const p=a.path[0],d=distance(a,p);if(d<1e-7){a.path.shift();continue;}if(budget<=0)break;const step=Math.min(d,budget),dx=(p.x-a.x)/d*step,dy=(p.y-a.y)/d*step;
   a.x+=dx;a.y+=dy;a.dir=facing(dx,dy);a.phase+=step/Math.max(1,speed)*7;a.moving=true;budget-=step;if(step>=d-1e-7)a.path.shift();
  }
 }
 enterPortal(a,gate,destination=a.destination){
  if(!this.travel(a,gate.to,{...gate.arrival,edgeEntry:true},{portal:true})){
   a.portalCD=2;a.destination=null;a.path=[];a.mode=a.actionError;
   return false;
  }
  if(destination===a.mapId)a.destination=null;
  else if(destination)this.routeTo(a,destination);
  return true;
 }
 checkPortal(a){
  const gates=this.terrains[a.mapId].portals;
  if(a.heldLeaderPortal&&!gates.some(g=>(g.id||g.to)===a.heldLeaderPortal&&distance(a,g)<PORTAL_RADIUS))delete a.heldLeaderPortal;
  const gate=gates.find(g=>(g.id||g.to)!==a.heldLeaderPortal&&portalAvailable(this,g)&&botPortalAllowed(this,a,g)&&distance(a,g)<PORTAL_RADIUS);
  if(!gate)return;
  if(a.isPlayer&&this.askLeaderTravel&&MAPS[a.mapId]?.city&&!MAPS[gate.to]?.city&&
     !pvpTravelReason(this,a)&&!entryReason(this,a,gate.to)){
   const {mapId,generation,destination}=a;
   const proceed=()=>a===this.player&&a.alive&&a.mapId===mapId&&a.generation===generation&&
    distance(a,gate)<PORTAL_RADIUS&&portalAvailable(this,gate)&&this.enterPortal(a,gate,destination);
   if(this.askLeaderTravel(gate.to,proceed)){
    Object.assign(a,{heldLeaderPortal:gate.id||gate.to,destination:null,path:[],moving:false,autonomous:false});
    return;
   }
  }
  this.enterPortal(a,gate);
 }

 validateQueue(a){const q=a.queuedSkill,b=a.target;if(q&&(!b||b.id!==q.targetId||q.generation!==undefined&&q.generation!==b.generation||!this.canAttack(a,b)))a.queuedSkill=null;}
 chase(a,b,range){
  const dx=b.x-a.x,dy=b.y-a.y;
  if(dx*dx+dy*dy<=range*range){a.path=[];return true;}
  if(a.rooted>0||a.stunned>0)return false;
  const goal=this.terrains[a.mapId].nearest(b.x,b.y);
  if(a.path.length!==1||a.path[0].x!==goal.x||a.path[0].y!==goal.y)a.path=[goal];
  return false;
 }
 travel(a,to,arrival,{revival=false,deferShop=false,portal=false,leaderTravel=portal?'portal':null,leaderFollower=false,eventTransfer=false}={}){
  const map=MAPS[to];
  if(!map||a.retiredLife||a.awaitingClass||a.eliminated)return false;
  const terrain=this.terrains[to];
  const follows=leaderFollower&&!a.isPlayer&&this.player.leaderMode&&this.player.clanId&&a.clanId===this.player.clanId&&this.player.mapId===to;
  const blocked=!eventTransfer&&((!revival&&pvpTravelReason(this,a))||(follows?lateEntryReason(this,a,to):entryReason(this,a,to)));
  if(blocked){a.actionError=blocked;this.emit('entryBlocked',{actor:a,reason:blocked});return false;}
  const from=a.mapId,wasJourney=!!a.journey,fromCity=MAPS[from]?.city,toCity=map.city;
  if(from===DUNGEON_MAP&&to!==from)clearDungeonBuffTime(a);
  if(a.isPlayer&&a.leaderMode){
   if(from!==to&&(!leaderTravel||from===DUNGEON_MAP||to===DUNGEON_MAP))setLeaderControl(this,false);
   else if(from===DUNGEON_MAP)this.leaderOrder=null;
  }
  if(fromCity||toCity){armImmortal(a);this.townCrowdsAt=0;}
  if(a.isPlayer&&!this.isDetailed(to))syncDetailedMap(this,to);
  if(follows&&fromCity&&!toCity){a.tournamentTownVisit=false;a.enchantJob=null;}
  const anchor=arrival||map.home,edgeEntry=arrival?.edgeEntry||!arrival&&!toCity;
  const randomEdge=map.randomEntryEdge||to==='spiders'&&eventActive(this)||to==='crypt'&&cryptActive(this)||to==='castle'&&castleActive(this)||to==='shadowApproach'||isEllieMap(this,to);
  const point=edgeEntry
   ?(randomEdge?(clanDeploymentPoint(this,a,terrain)||eventEntryPoint(terrain,this.rng)):entryPoint(terrain,anchor,this.rng))
   :terrain.nearest(anchor.x,anchor.y);
  invalidateActorMaps(this);
  Object.assign(a,{mapId:to,...point,townSeat:null,manaRestGoal:null,needsRecovery:false,selfDefense:null,target:null,manualTarget:null,path:[],resting:false,restReason:'',queuedSkill:null,returnCast:null,combat:0,portalCD:3,repath:0,journey:null,clash:null,hiddenFarm:null,backgroundAt:this.time,nextFarmAt:this.time+60,nextPvpAt:this.time+30});
  if(a.clanCall?.mapId===to)delete a.clanCall;
  if(a.isPlayer&&from===DUNGEON_MAP&&to!==DUNGEON_MAP){
   Object.assign(a,{auto:false,autonomous:false,destination:null,moving:false});
   delete a.dungeonAutoTravel;
  }
  if(a.leaderRelease)delete a.leaderRelease;
  delete a.heldLeaderPortal;
  a.mode=toCity?localize("beetle-pit.town"):this.isDetailed(to)?localize("background.hunting"):localize("engine.off-screen-area-awaiting-update");
  a.contributors.clear();a.generation++;
  if(!toCity){
   if(fromCity)prepareHeroBardWind(this,a);
   applyBardEntryWind(this,a);
   if(to===DUNGEON_MAP&&from!==to)extendCarriedDungeonBuffs(a);
   if(fromCity)a.activityAt=this.time+180;
   if((eventTransfer&&to==='shadowArena')||(fromCity&&(a.isPlayer||!wasJourney)))grantClanBuffs(this,a);
  }
  if(a.isPlayer&&!toCity&&!eventTransfer&&(!a.destination||a.destination===to)){a.lastFarmMap=to;if(a.autonomous)a.autonomyMap=to;}
  if(toCity){
   a.farmDebt=0;
   rearmLifeSong(a);
   a.wounded=0;a.woundRank=null;
   if(a.isPlayer){grantClanBuffs(this,a);transferCityEpicDuplicates(this,a);if(!revival&&from!==to)restoreHeroBardResources(this,a);}
   else{
    a.finalFarmChoice=null;a.townVisit=(a.townVisit||0)+1;
    if(deferShop){a.tournamentTownVisit=true;transferCityEpicDuplicates(this,a);}else this.shopBot(a);
    const currentStats=stats(a);
    a.maxHp=currentStats.maxHp;a.maxMp=currentStats.maxMp;a.hp=a.maxHp;a.mp=a.maxMp;
    buyBotBardServices(this,a);
    a.townArrivedAt=this.time;a.townUntil=this.time+bardTownSeconds(a,townStaySeconds(a.traits.urban));
   }
  }
  if(a.isPlayer)tutorialTravel(this,a,from,to,eventTransfer);
  this.emit('travel',{actor:a});
  if(a.isPlayer&&leaderTravel&&a.leaderMode&&from!==to)followLeaderTravel(this,from,to,leaderTravel);
  if(!a.isPlayer&&this.player.eliminated&&!this.observedId&&a.alive)switchThroneSpectator(this);
  return true;
 }
 routeTo(a,to,{retryPortal=false}={}){
  if(a.awaitingClass||a.eliminated||!a.isPlayer&&a.enchantJob&&MAPS[a.mapId]?.city)return false;
  const blocked=pvpTravelReason(this,a)||entryReason(this,a,to)||(!a.isPlayer&&!botFarmAvailable(this,to)?localize("engine.no-event-monsters-in-this-area"):'');
  if(blocked){a.actionError=blocked;return false;}
  if(!a.isPlayer&&this.journeys)return startJourney(this,a,to);
  const route=routeMaps(MAPS,a.mapId,to);if(route.length<2)return false;
  const reason=routeReason(this,a,route);if(reason){a.actionError=reason;return false;}
  const gate=this.terrains[a.mapId].portals.find(g=>g.to===route[1]);if(!gate)return false;
  if(a.leaderRelease){a.leaderRelease.returnRequested=true;return true;}
  a.destination=to;this.moveTo(a,gate.x,gate.y,{retryPortal});return true;
 }
 awardXp(a,amount){
  if(!amount||a.level>=MAX_LEVEL)return;
  const master=puppetExperienceMaster(this,a);
  let share=0;
  if(master){
   const accrued=amount*master.skills.puppets*5+(a.puppetXpRemainder||0);
   share=Math.floor(accrued/100);
   a.puppetXpRemainder=accrued-share*100;
  }
  this.#gainXp(a,amount-share);
  if(share)this.#gainXp(master,share);
 }
 #gainXp(a,amount){
  if(!amount||a.level>=MAX_LEVEL)return;
  const before=a.level,curve=this.worldSettings.xpCurve;
  a.xp+=amount;this.emit('xp',{actor:a,amount});
  while(a.level<MAX_LEVEL&&a.xp>=XP_REQUIRED(a.level,curve)){
   a.xp-=XP_REQUIRED(a.level,curve);a.level++;a.levelReachedAt=this.time;
   if(a.level===MAX_LEVEL){a.maxLevelOrder=++this.nextMaxLevelOrder;a.maxLevelAt=this.time;}
   if(a.type==='necromage')upgradeAlchemyGear(this,a);
   const current=stats(a);Object.assign(a,{maxHp:current.maxHp,maxMp:current.maxMp,hp:current.maxHp,mp:current.maxMp});
   this.emit('level',{actor:a});recordLevelMilestone(this,a);
   if(a.level===20)checkSpiderParticipation(this,a,'level20');
   if(a.level===60)checkCryptParticipation(this,a,'level60');
   if(a.level===61&&this.ghostHunt.active)a.think=0;
  }
  if(a===this.player&&a.level!==before)masteryLevelRank(this);
  if(a.level!==before)updateClanGoldLevel(this,a,before);
  if(a.level>=MAX_LEVEL){a.xp=0;a.think=0;a.finalFarmChoice='mines';}
  if(a.type==='necromage'&&a.clanId){
   if(a.level!==before)refreshPuppetClan(this,a.clanId);
   else refreshPuppetSeniority(this,a);
  }
 }
 trackHealing(source,healed,target){recordDungeonHealing(this,source,target,healed);}
 damageMob(m,a,amount,generation=m.generation){return this.hit(a,m,amount,generation);}
 damageActor(a,m,amount){return this.hit(m,a,amount,a.generation);}
 hit(source,target,amount,generation=target.generation,pierce=0,resolved=false,at=this.time,meta=null){
  const area=meta?.darkBreath&&source.type==='darkQueen'&&source.alive&&target.alive&&!target.journey&&source.mapId===target.mapId;
  if(generation!==target.generation||!area&&!this.canAttack(source,target))return false;
  bindDoppelganger(target,source);
  let managed=reactOpenClanHit(this,source,target,at);noteIncomingAttack(this,source,target,at,managed);markPvp(source,target,at);if(target.clash)interruptRally(this,source,target);
  if(amount>0&&ghostFormActive(target,at)){target.combat=8;target.resting=false;this.emit('blocked',{actor:target});return 0;}
  if(!area&&target.buffs?.shieldBlock?.left>0&&amount>0){delete target.buffs.shieldBlock;target.combat=8;target.resting=false;this.emit('blocked',{actor:target});return 0;}
  let incoming=amount;
  if(!resolved){
   const armor=target.isMob?mobArmor(MOB_TYPES[target.type],effectiveMobLevel(target),target):stats(target,at).defense;
   incoming=mitigated(amount,armor*(1-pierce));
  }
  if(source.ellieWoundUntil>at)incoming*=.5;
  if(!source.isMob&&!target.isMob)incoming=absoluteDefenseDamage(target,incoming);
  if(!target.isMob)incoming*=1-(fieldEffect(target,'songStone',at)?.value||0);
  const puppets=incoming>0&&!target.isMob?puppetDamageTargets(target):null;
  const damage=puppets?.length?0:Math.min(target.hp,incoming);
  if(!resolved&&!source.isMob&&!target.isMob&&!target.clash){prepareVisibleClash(this,source,target);managed=reactOpenClanHit(this,source,target,at);}
  if(target.clash)interruptRally(this,source,target);
  if(!puppets?.length){target.contributors.set(source.id,(target.contributors.get(source.id)||0)+damage);recordBossDamage(this,source,target,damage);recordCryptDamage(this,source,target,damage);recordCastleDamage(this,source,target,damage);recordLateDamage(this,source,target,damage);target.hp-=damage;}
  noteCombat(this,source);noteCombat(this,target);target.hitFlash=.17;target.resting=false;
  if(target.returnCast){target.returnCast=null;target.mode=localize("app.damage-interrupted-return-to-town");this.emit('returnInterrupted',{actor:target});}
  if(!target.isMob)target.combat=8;if(!source.isMob)source.combat=8;
  if(target.isMob)target.target=aggroTarget(this,target,source);
  else if(!managed){
   const current=target.target,keepPvp=source.isMob&&current&&!current.isMob&&this.canAttack(target,current);
   target.target=preferredCombatTarget(this,target)||(keepPvp||target.mapId!==DUNGEON_MAP&&target.isPlayer&&target.auto&&!autoTargetAllowed(target,source)?current:source);
  }
  const dealt=puppets?.length?damagePuppets(this,source,puppets,incoming,at,meta):damage;
  const drain=source.isMob?MOB_TYPES[source.type].lifesteal:meta?.lifeDrain;
  if(source.mapId===DUNGEON_MAP)recordDungeonDamage(this,source,target,dealt);
  if(drain&&source.alive){
   const before=source.hp;
   source.hp=Math.min(source.maxHp,source.hp+dealt*drain*healingMultiplier(source));
   if(source.mapId===DUNGEON_MAP)recordDungeonHealing(this,source,source,source.hp-before);
  }
  if(!puppets?.length)this.emit('damage',{target,amount:damage,critical:!!meta?.critical,opening:!!meta?.opening});
  if(target.hp<=0)this.kill(target,source,at);else if(meta?.skillId==='disablingShot')applyControl(this,source,target,'disablingShot',at);
  return dealt;
 }
 kill(target,killer,at=this.time){
  if(!target.alive||preventWarriorDeath(this,target))return false;
  const bard=availableLifeSong(this,target,at);
  if(bard){
   if(!target.isPlayer){reviveBySong(this,target,bard);return false;}
   target.pendingSongDeath={at:this.time,mapId:target.mapId,killerId:killer.id,killerType:killer.type,killerLevel:killer.level,
    killerIsMob:!!killer.isMob,killerCreatedAt:killer.createdAt??0,killerClanId:killer.clanId??null};
   Object.assign(target,{hp:0,alive:false,dead:60,diedAt:this.time,auto:false,resting:false,restReason:'',moving:false,
    path:[],target:null,manualTarget:null,selfDefense:null,returnCast:null,queuedSkill:null,destination:null,manaRestGoal:null});
   return false;
  }
  return this.#finishKill(target,killer);
 }
 reviveWithSong(a=this.player){
  if(a!==this.player||a.alive||!a.pendingSongDeath||a.mapId!==a.pendingSongDeath.mapId)return false;
  const bard=availableLifeSong(this,a);
  return bard?reviveBySong(this,a,bard):false;
 }
 resolveSongDeath(target=this.player){
  const pending=target.pendingSongDeath;
  if(!pending)return false;
  delete target.pendingSongDeath;
  const liveSource=pending.killerIsMob?this.allMobs.find(m=>m.id===pending.killerId):
   actorById(this,pending.killerId,a=>!a.retiredLife&&(a.createdAt??0)===pending.killerCreatedAt);
  const killer=liveSource||{id:pending.killerId,type:pending.killerType,level:pending.killerLevel,isMob:pending.killerIsMob,clanId:pending.killerClanId,totalKills:0};
  this.#finishKill(target,killer,pending.mapId);
  if(!target.retiredLife){
   target.diedAt=pending.at;target.dead=Math.max(0,60-(this.time-pending.at));
   if(target.autonomous)target.autonomyReviveAt=pending.at+30;
  }
  return true;
 }
 #finishKill(target,killer,deathMap=target.mapId){resetOnKill(killer);target.hp=0;target.alive=false;target.selfDefense=null;target.manualTarget=null;target.lastSimAt=this.time;target.dead=target.isMob?45+this.rng()*30:target.isPlayer?60:0;target.diedAt=this.time;if(target.isPlayer&&target.autonomous)target.autonomyReviveAt=this.time+30;target.path=[];target.target=null;target.moving=false;target.returnCast=null;target.queuedSkill=null;target.destination=null;target.resting=false;target.journey=null;target.clash=null;target.hiddenFarm=null;target.farmDebt=0;target.manaRestGoal=null;if(target.isPlayer)target.auto=false;target.rooted=0;target.cocooned=0;target.stunned=0;target.silenced=0;target.silenceRank=null;target.wounded=0;target.woundRank=null;target.rootDuration=0;if(!target.isMob&&target.mapId==='spiders')target.spiderLockUntil=eventActive(this)?this.time+(this.spiderEvent.phase==='boss'?SPIDER_EVENT.bossReentry:SPIDER_EVENT.reentry):0;
 if(target.isMob){
  clearMobAggro(target);target.returningHome=false;
  if(killer===this.player)tutorialMobKilled(this,killer);
 }
 else{delete target.buffs?.absoluteDefense;delete target.buffs?.ghostForm;delete target.buffs?.songLife;}
 if(target.isMob&&deathMap===DUNGEON_MAP){dungeonMobDefeated(this,target,killer);return true;}
 if(!target.isMob&&target.mapId==='crypt')target.cryptLockUntil=cryptActive(this)?this.time+(this.cryptEvent.phase==='boss'?CRYPT_EVENT.bossReentry:CRYPT_EVENT.reentry):0;
 if(!target.isMob&&target.mapId==='castle'&&castleActive(this))target.castleLockUntil=this.time+CASTLE_EVENT.reentry;
 reconsiderOpenClanKill(this,killer,target);
 const killerLevel=killer.level;
 const map=this.terrains[deathMap],pvp=!!map?.pvp,entries=[...target.contributors].filter(([id])=>this.allActors.some(a=>a.id===id&&a.mapId===deathMap));
 if(!killer.isMob){killer.totalKills++;if(target.isMob)killer.mobKills++;}
 const eventPvp=redEventPvp(this,deathMap);
 const rates=new Map(entries.map(([id])=>{const a=this.allActors.find(a=>a.id===id);return[id,rewardRates(a,map,target,eventPvp)];}));
 for(const[id,base]of splitReward(MOB_XP(target.level),entries)){const a=this.allActors.find(a=>a.id===id);const xp=Math.floor(base*rates.get(id).xp*(target.isMob?(MOB_TYPES[target.type].xpFactor||1):1));this.awardXp(a,xp);if(target.isMob&&a===this.player)masteryProgress(this,xp>0?{monsterLevel:target.level}:{});a.kills++;}
 if(target.isMob){
  const egg=target.type==='goldEgg';
  const gold=egg?target.level*4*(lateEvent(this)?.kills||0):mobGoldReward(target,this.rng);
  for(const[id,base]of splitReward(gold,entries)){
   const actor=this.allActors.find(a=>a.id===id);
   if(egg)awardEggCoins(this,actor,base);
   else farmCoins(this,actor,Math.floor(base*rates.get(id).coins));
  }
  if(entries.length){let roll=this.rng()*entries.reduce((sum,e)=>sum+e[1],0);for(const[id,n]of entries){roll-=n;if(roll<=0){if(this.rng()<rates.get(id).drop){const a=this.allActors.find(a=>a.id===id),item=MOB_TYPES[target.type].drop;a.inventory[item]=(a.inventory[item]||0)+1;this.emit('loot',{actor:a,item});}break;}}}
  this.emit('kill',{mob:target,contributors:entries.map(e=>e[0])});
  if(target.type==='spiderKing')finishSpiderEvent(this,target.maxHp);
  if(target.type==='lichKing')finishCryptEvent(this,target.maxHp);
  if(target.type==='darkQueen')finishCastleEvent(this,target.maxHp);
  onFinalMobDeath(this,target,killer);
  onLateMobDeath(this,target);
 }
 else{onLateActorDeath(this,target);delete target.ellieWoundUntil;target.deaths++;if(!killer.isMob&&killer.clanId&&killer.clanId!==target.clanId){target.clanDeaths++;target.deathPain++;}if(pvp&&!killer.isMob){killer.pvpKills=(killer.pvpKills||0)+1;killer.pvpPoints=(killer.pvpPoints||0)+target.level;this.emit('pvpKill',{actor:killer,victim:target,...recordClanPvp(this,killer,target,killerLevel)}); }
  if(target.isPlayer&&target.leaderMode)setLeaderControl(this,false);
  if(target.isPlayer)tutorialDeath(this,target,deathMap);
  this.emit('death',{actor:target});
  if(deathMap===DUNGEON_MAP)dungeonActorDefeated(this,target);
  if(pvp)finishWorldDeath(this,target,killer);
 }
 }
 basicAttack(a,skillId=null){
  const b=a.target;if(a.stunned>0||skillId&&a.silenced>0||!a.equipment.weapon||a.cooldown>0||!this.canAttack(a,b))return false;
  const c=CLASSES[a.type],s=skillId&&SKILLS[skillId],rank=a.skills[skillId||'basic_'+c.family]||1,range=c.range*(s?.range||1);
  if(distance(a,b)>range+5)return false;
  if(!a.isMob&&a.clash&&this.time<a.clash.rallyUntil&&a.joinClanEvents!==false&&!preferredCombatTarget(this,a))return false;
  if(!b.isMob){
   const formed=prepareVisibleClash(this,a,b);
   if(formed&&(!openClanMap(this,a.mapId)||a.clash?.field&&visibleClanTurn(this,a)))return false;
   if(a.target!==b)return false;
  }
  const cost=s?skillMana(skillId,rank,a):0;if(a.mp<cost)return false;
  const roll=rollAttack(this,a,b,skillId);a.mp-=cost;a.cooldown=attackPeriod(a);a.combat=8;a.dir=facing(b.x-a.x,b.y-a.y);
  a.attackDuration=Math.min(.85,a.cooldown*.7);a.attackTime=a.attackDuration;a.attackSerial++;a.path=[];
  this.projectiles.push({id:++this.nextShot,source:a,target:b,generation:b.generation,mapId:a.mapId,style:c.style,...roll,range,delay:a.attackDuration*.44,x:a.x+(c.style==='lute'?Math.sign(b.x-a.x)*12:0),y:a.y-48,tx:b.x,ty:b.y-23,speed:c.range<150?0:560,launched:false});
  this.emit('attack',{actor:a,style:c.style,skillId});return true;
 }
 skillReason(id,a=this.player,target=a.target,ignoreRange=false){
  if(id==='returnTown'&&!a.alive&&a.isPlayer)return'';
  if(!a.alive)return localize("clan-transfer.character-is-unconscious");
  if(a.stunned>0)return(localize("engine.stunned") + " ")+Math.ceil(a.stunned)+(" " + localize("app.s"));
  if(id==='rest')return restBlockReason(a,this.time);
  if(a.silenced>0&&SKILLS[id])return(localize("engine.silenced-active-skills-unavailable-for") + " ")+Math.ceil(a.silenced)+(" " + localize("app.s"));
  if(id==='returnTown')return pvpTravelReason(this,a)|| (a.journey?localize("class-abilities.character-is-traveling"):MAPS[a.mapId]?.city?localize("engine.you-are-already-in-town"):a.returnCast?localize("engine.return-to-town-is-already-casting"):a.rooted>0?(a.cocooned>0?localize("engine.you-cannot-return-under-spider-cocoon"):localize("engine.you-cannot-return-while-rooted")):'');
  if(a.returnCast)return localize("engine.return-to-town-is-casting-move");
  if(id==='attack')return !a.equipment.weapon?localize("engine.equip-a-weapon"):this.canAttack(a,target)?'':localize("engine.select-an-available-enemy");
  const s=SKILLS[id];if(!s)return localize("engine.unknown-skill");if(s.disabled)return localize("engine.this-skill-is-temporarily-disabled");if(s.cityOnly)return localize("engine.only-granted-through-the-clan-blessing");if(s.passive)return localize("engine.passive-skill-applied-automatically");if(!a.skills[id])return localize("engine.skill-not-learned-visit-the-mentor");
  if(!skillMatches(a,s))return(localize("engine.requires-a-different-weapon") + " ")+(s.class?CLASSES[s.class].weapon:{sword:localize("engine.sword"),bow:localize("engine.bow-or-crossbow"),magic:localize("engine.staff-or-wand"),lute:localize("engine.lute"),dagger:localize("engine.dagger")}[s.family]);
  if(!a.equipment.weapon)return localize("engine.equip-a-weapon");
  if(id==='songLife'&&a.songLifeSpent)return fieldAbilityReason(this,a,id);
  if(a.cooldowns[id]>0)return(localize("engine.skill-cooldown") + " ")+Math.ceil(a.cooldowns[id])+(" " + localize("app.s"));
  if(a.mp<skillMana(id,a.skills[id],a))return`${localize("engine.not-enough-mana")} ${Math.floor(a.mp)} / ${skillMana(id,a.skills[id],a)} MP`;
  if(hostileSkill(id)){if(!target)return localize("engine.select-a-target-for-the-skill");if(!target.alive)return localize("engine.the-target-is-already-unconscious");if(!this.canAttack(a,target))return target.isMob?localize("engine.the-target-is-unavailable-on-this"):localize("engine.you-can-only-attack-a-traveler");}
  const directCombat=DIRECT_COMBAT_SKILLS.includes(id);
  if(id==='banish'&&!target?.isMob)return localize("engine.banish-only-affects-monsters");
  if(id==='banish'&&MOB_TYPES[target?.type]?.banishImmune)return localize("engine.the-target-is-immune-to-banish");
  if(directCombat&&!ignoreRange&&distance(a,target)>CLASSES[a.type].range)return localize("engine.the-target-is-out-of-range");
  if((directCombat||id==='disablingShot')&&controlImmune(target))return localize("engine.the-boss-is-immune-to-this");
  if(id==='shieldBlock'&&a.buffs.shieldBlock||id==='rapidFire'&&a.buffs.rapidFire)return localize("engine.effect-already-active");
  if(id==='dispel'&&(target?.isMob?target.weaken?.rank>=a.skills[id]:target&&!Object.keys(target.buffs).length))return localize("engine.the-target-has-nothing-to-dispel");
  if(id==='wound'&&target?.wounded>0)return localize("engine.the-target-is-already-wounded");
  if(id==='silence'&&target?.isMob)return localize("engine.silence-only-affects-characters");
  if(id==='silence'&&target?.silenced>0)return localize("engine.the-target-is-already-silenced");
  if(id==='root'&&(target?.rootDuration??(target?.cocooned>0?0:target?.rooted))>0)return localize("engine.the-target-is-already-rooted");
  if(s.buff||id==='heal'){
    const b=target&&!target.isMob?target:a;
    if(!this.canSupport(a,b))return localize("engine.you-cannot-assist-this-target");
    if(distance(a,b)>380)return localize("engine.move-closer-to-assist-the-target");
    if(id==='heal'&&b.hp>=b.maxHp-1)return localize("engine.the-target-is-already-at-full");
    if(s.buff&&b.buffs[s.buff]?.rank>=a.skills[id])return localize("engine.the-target-already-has-an-equal");
  }
  if(s.fieldAbility)return fieldAbilityReason(this,a,id);
  return'';
 }
 requestSkill(id,a=this.player,target=a.target){
  const directCombat=DIRECT_COMBAT_SKILLS.includes(id);
  if(id!=='attack'&&!isAttackSkill(id)&&!directCombat){const reason=SKILLS[id]&&this.skillReason(id,a,target);a.actionError=reason||'';if(reason)return false;const ok=this.skill(id,a,target);if(!ok&&!a.actionError)a.actionError=localize("engine.this-skill-cannot-currently-be-used");return ok;}
  let b=target;
  if(!b)b=(id==='silence'?this.allActors:this.allMobs).filter(m=>(id!=='banish'||banishTarget(m))&&this.canAttack(a,m)&&distance(a,m)<1200).sort((x,y)=>distance(a,x)-distance(a,y))[0];
  const reason=this.skillReason(id,a,b,directCombat);if(reason){a.actionError=reason;return false;}
  this.targetMob(a,b,{manual:a.isPlayer});if(id!=='attack')a.queuedSkill={id,targetId:b.id,generation:b.generation};
  a.mode=id==='attack'?localize("app.combat"):(localize("engine.cast-time") + " ")+SKILLS[id].name;a.actionError='';return true;
 }
 resolveAttack(a){
  const queued=a.queuedSkill;
  if(queued){
    if(a.target?.id!==queued.targetId||this.skillReason(queued.id,a,a.target)){a.queuedSkill=null;return;}
    if(a.cooldown<=0&&this.skill(queued.id,a,a.target)){a.queuedSkill=null;a.mode=localize("app.combat");}
    return;
  }
  if((a.auto||!a.isPlayer)&&a.cooldown<=0){
    if(useCombatUtility(this,a,a.target))return;
    for(const id of attackIds(a))if(!this.skillReason(id,a,a.target)&&this.skill(id,a,a.target))return;
  }
  this.basicAttack(a);
 }
 learnReason(a,id){const s=SKILLS[id],rank=(a.skills[id]||0)+1;if(!s)return localize("engine.unknown-skill");if(s.disabled)return localize("engine.this-skill-is-temporarily-disabled");if(s.universal)return localize("engine.available-to-everyone-no-training-required");if(rank>(s.maxRank||30))return(localize("engine.maximum-rank-reached") + " ")+(s.maxRank||30);const reasons=[];if(a.level<skillLevel(id,rank))reasons.push(`${localize("engine.requires-level")} ${skillLevel(id,rank)} ${localize("engine.current")} ${a.level})`);if(shoppingFunds(a)<skillPrice(id,rank))reasons.push(`${localize("engine.requires")} ${skillPrice(id,rank)} ${localize("engine.coins-current")} ${shoppingFunds(a)})`);return reasons.join(' · ');}
 purchaseReason(...args){return inventoryMethods.purchaseReason.call(this,...args);}
 unequipReason(a,slot){
  if(!a.alive)return localize("clan-transfer.character-is-unconscious");
  const id=a.equipment[slot];
  if(!id)return localize("engine.this-slot-is-empty");
  const item=itemFor(a,id);
  if(a.isPlayer&&slot==='weapon'&&item?.starter)return localize("engine.training-weapon-can-only-be-replaced");
  return a.type==='necromage'&&!item?.epic?localize("engine.necromages-can-only-replace-regular-gear"):'';
 }
 unequip(a,slot){
  const reason=this.unequipReason(a,slot);
  if(reason){a.actionError=reason;return false;}
  const id=a.equipment[slot];
  if(a.isPlayer&&/^(ring[12]|ear[12]|amulet)$/.test(slot))(a.recentlyUnequippedJewelry??={})[slot]=id;
  changeBuffs(a,()=>{
   delete a.equipment[slot];
   if(itemFor(a,id)?.starter)removeInventoryCopies(a,id,a.inventory[id]);
   if(slot==='weapon'){a.target=null;a.path=[];a.queuedSkill=null;}
  });
  if(APPEARANCE_SLOTS.includes(slot))refreshEquipmentAppearance(a);
  return true;
 }
 skill(id,a=this.player,target=a.target){if(id==='returnTown'&&a.isPlayer&&!a.alive)return this.reviveActor(a);if(!a.alive)return false;if(a.stunned>0&&!['auto','stop'].includes(id)){a.actionError=this.skillReason(id,a,target);return false;}if(id==='auto'){a.auto=!a.auto;if(!a.auto){a.autonomous=false;endSelfDefense(a,{resume:false});if(a.clash?.field)clearOpenClash(a);}a.think=0;return true;}if(id==='returnTown')return this.returnTown(a);if(id==='stop'){delete a.dungeonAutoTravel;a.autonomous=false;endSelfDefense(a,{resume:false});a.manualTarget=null;a.returnCast=null;a.auto=false;a.target=null;a.path=[];a.resting=false;a.restReason='';a.queuedSkill=null;a.destination=null;return true;}if(id==='rest'){a.autonomous=false;if(!canRest(a,this.time)){a.actionError=this.skillReason('rest',a);return false;}a.manualTarget=null;a.returnCast=null;a.auto=false;a.target=null;a.path=[];a.queuedSkill=null;a.destination=null;a.resting=!a.resting;a.restReason=a.resting?'manual':'';return true;}if(id==='attack')return this.requestSkill(id,a,target);const s=SKILLS[id],rank=a.skills[id];if(this.skillReason(id,a,target))return false;if(s.fieldAbility)return castFieldAbility(this,a,id);const factor=skillFactor(rank);
  if(id==='banish')return castBanish(this,a,target);
  if(isAttackSkill(id)){if(!this.basicAttack(a,id))return false;}else if(DIRECT_COMBAT_SKILLS.includes(id)){if(!this.canAttack(a,target)||distance(a,target)>CLASSES[a.type].range||!applyControl(this,a,target,id))return false;target.target=target.isMob?aggroTarget(this,target,a):target.target;a.mp-=skillMana(id,rank,a);}else if(id==='shieldBlock'){a.buffs.shieldBlock={rank,value:1,left:8*factor};a.mp-=skillMana(id,rank,a);}else if(id==='rapidFire'){a.buffs.rapidFire={rank,value:.5,left:5+rank};a.mp-=skillMana(id,rank,a);}else if(id==='fortress'){a.buffs.fortress={rank,value:factor,left:SKILLS.fortress.duration};a.mp-=skillMana(id,rank,a);}else if(s.buff||id==='heal'){const b=target&&!target.isMob?target:a;if(!this.canSupport(a,b)||distance(a,b)>380)return false;if(s.buff){if(!buffEffect(this,a,b,id))return false;}else if(!healEffect(this,a,b,healPower(a,rank)))return false;a.mp-=skillMana(id,rank,a);this.emit('heal',{actor:b});}else return false;a.cooldowns[id]=skillCooldown(id,rank);a.resting=false;return true;}
 learn(a,id){
  const rank=(a.skills[id]||0)+1;
  if(this.learnReason(a,id))return false;
  payForShopping(a,skillPrice(id,rank));
  a.skills[id]=rank;
  if(id==='immortalWarrior'&&MAPS[a.mapId]?.city)armImmortal(a);
  if(id==='heroicHealth'&&a.type==='warrior')a.maxHp=stats(a).maxHp;
  if(id==='alchemy'){
   enchantClanWithAlchemy(this,a,rank);
    upgradeAlchemyGear(this,a,{learnedRank:true});
  }
  if(id==='puppets'&&a.type==='necromage')refreshPuppetClan(this,a.clanId);
  return true;
 }
 trainGrade(){return false;}
 equip(a,id,slot,{classChange=false}={}){
  const previousType=a.type,baseId=itemBaseId(a,id),rewardClan=a.clanEpicRewards?.[baseId];
  const item=itemFor(a,id),discardJewelry=previousType==='necromage'&&item?.epic;
  let replaced;
  if(rewardClan||discardJewelry){
   if(!item)return false;
   slot??=bestEquipSlot(a,item);
   replaced=displacedJewelry(a,slot);
  }
  if(!inventoryMethods.equip.call(this,a,id,slot))return false;
  if(a.type!==previousType){
   a.skills['basic_'+CLASSES[a.type].family]??=1;
   if(previousType==='necromage'){
    clearPuppetRole(a);
    delete a.puppetXpRemainder;
   }
   if(a.type==='necromage'||previousType==='necromage')refreshPuppetClan(this,a.clanId);
  }
  if(a.type==='necromage'&&!classChange)upgradeAlchemyGear(this,a);
  if(discardJewelry&&replaced&&replaced!==id&&!itemFor(a,replaced)?.epic&&freeCount(a,replaced)>0){
   removeInventoryCopies(a,replaced);
  }
  if(rewardClan){
   delete a.clanEpicRewards[baseId];
   const clan=rewardClan===a.clanId&&this.clans.find(c=>c.id===rewardClan);
   if(clan)cascadeEpicReplacement(this,clan,a,replaced,baseId);
  }
  return true;
 }
 buy(...args){return inventoryMethods.buy.call(this,...args);}
 clanTransferReason(a,id){return clanTransferReason(this,a,id);}
 transferToClan(a,id){return transferToClan(this,a,id);}
 sell(...args){return inventoryMethods.sell.call(this,...args);}
 sellJunk(a){const summary=junkSummary(a),before=auctionFunds(a);for(const id of Object.keys(a.inventory))if(ITEMS[id]?.material)this.sell(a,id,true);return {...summary,coins:auctionFunds(a)-before};}
 discard(a,id){if(!ITEMS[id]?.starter||freeCount(a,id)<1)return false;removeInventoryCopies(a,id);return true;}
 useItem(){return false;}
 listItem(...args){return inventoryMethods.listItem.call(this,...args);}
 buyListing(...args){return inventoryMethods.buyListing.call(this,...args);}
 cancelListing(...args){return inventoryMethods.cancelListing.call(this,...args);}
 enchantReason(...args){return inventoryMethods.enchantReason.call(this,...args);}
 enchant(...args){return inventoryMethods.enchant.call(this,...args);}
 freshHero(type,gender){
  const previous=this.player,a=createActor('player',type,MAPS.town.home.x,MAPS.town.home.y,true);
  if(previous.customName){a.name=previous.name;a.customName=true;}
  if(gender==='male'||gender==='female')a.gender=gender;
  a.createdAt=this.time;a.generation=previous.generation+1;
  if(previous.clanHistory)a.clanHistory=previous.clanHistory;
  this.player=a;this.observedId=null;this.leaderOrder=null;
  this.allActors=this.allActors.map(actor=>actor===previous?a:actor);
  return a;
 }
 queueHeroClass(){
  const a=this.freshHero(this.player.type,this.player.gender);
  Object.assign(a,{awaitingClass:true,alive:false,hp:0,mp:0,inventory:{},equipment:{},skills:{},mode:localize("engine.choose-a-new-class")});
 }
 setClass(type,gender){
  const a=this.player;
  if(!Object.hasOwn(CLASSES,type)||a.eliminated)return false;
  if(a.awaitingClass){this.freshHero(type,gender);return true;}
  if(a.combat>0||!a.alive)return false;
  const id='starter_'+type;if(!a.inventory[id])a.inventory[id]=1;
  if(!this.equip(a,id))return false;
  if(gender==='male'||gender==='female')a.gender=gender;
  return true;
 }
 shopBot(a){shopPriorities(this,a);}
 clanRank(){return [...this.clans].sort((a,b)=>b.points-a.points||b.level-a.level||a.id-b.id);}members(c){return this.allActors.filter(a=>a.clanId===c.id);}
 clanCapacity(c){return clanCapacity(c.level);}
 clanCreationReason(a){if(a.eliminated||a.awaitingClass)return localize("engine.hero-eliminated");if(a.clanId)return localize("engine.you-are-already-in-a-clan");const {maxClans}=this.worldSettings;const required=nextClanPopulation(this.clans.length,maxClans);if(required===null)return(localize("engine.limit-reached") + " ")+maxClans+(" " + localize("app.clans-2"));return this.allActors.length<required?(localize("engine.to-found-clan-number") + " ")+(this.clans.length+1)+(localize("engine.the-world-needs") + " ")+required+(" " + localize("engine.players-current") + " ")+this.allActors.length+')':'';}
 clanJoinPlan(a,id,options){
  if(a.eliminated||a.awaitingClass)return{reason:localize("engine.hero-eliminated"),replace:null};
  const c=this.clans.find(c=>c.id===id);
  if(a.clanId)return{reason:localize("engine.you-are-already-in-a-clan"),replace:null};
  if(!c)return{reason:localize("clan-recruitment.clan-not-found"),replace:null};
  const members=this.members(c),plan=clanAdmission(a,c,members);
  if(!plan.reason&&a.isPlayer&&!options?.manual){
   const recruitment=c.level>=2&&c.bank>=a.level*1000&&!clanHiringReason(a,c,members,plan.replace);
   return{...plan,recruitment,amount:recruitment?c.bank:0};
  }
  return plan;
 }
 loyaltyChance(a){const c=this.clans.find(c=>c.id===a.clanId);if(!c)return null;return isClanOfficer(a,c) ? .99 : isJuniorOfficer(a,c) ? .95 : loyaltyStayChance(a.traits.loyalty,this.clans.length,this.clanRank().indexOf(c)+1);}
 appointJuniorOfficer(actor,quote){return appointJuniorOfficer(this,actor,quote);}
 createClan(a,name){if(this.clanCreationReason(a))return false;const generated=!name;name=String(name||randomClanName(this.rng,new Set(this.clans.map(c=>c.name.toLowerCase())),this.clanNames)||'').trim().replace(/^Order of (?:the )?/i,'').slice(0,40);if(!name||this.clans.some(c=>similarClanName(name,c.name)))return false;const c={id:++this.nextClan,name,generated,leader:a.id,level:1,points:0,currency:0,gold:0,bank:0,goldPayAt:this.time+CLAN_GOLD_INTERVAL};clanLedger(c,this.time);this.clans.push(c);setClanMembership(a,c.id,this,'founding');return c;}
 kickClanMember(member){
  const reason=clanKickReason(this,member);
  if(reason){this.player.actionError=reason;return false;}
  if(!this.allActors.includes(member))return false;
  setClanMembership(member,null,this,'expelled');
  member.think=0;this.townCrowdsAt=0;
  return true;
 }
 hireClanMember(member,quote){
  const plan=playerRecruitmentPlan(this,member,quote?.mode);
  const reason=plan.reason||(!this.allActors.includes(member)||quote?.actor!==member||
   quote.clan!==plan.clan||quote.bank!==plan.bank||quote.cash!==plan.cash||
   quote.total!==plan.total||quote.minimum!==plan.minimum||quote.replace!==plan.replace?localize("engine.recruitment-conditions-changed-review-the-new"):'');
  if(reason){this.player.actionError=reason;return false;}
  const rank=this.allActors.reduce((n,a)=>n+Number(a!==member&&compareLevelRank(a,member)<0),1);
  const admitted=this.#admitClanMember(member,plan.clan,plan.replace,true,this.player,plan.payment);
  if(admitted)masteryHire(this,member,rank);
  return admitted;
 }
 joinClan(a,id,{recruitment=false,epicPriority=false,payment}={}){
  const clan=this.clans.find(c=>c.id===id);
  if(!clan)return false;
  const plan=this.clanJoinPlan(a,id,{epicPriority:recruitment&&epicPriority});
  if(plan.reason)return false;
  if(a.isPlayer){recruitment=plan.recruitment;payment=undefined;}
  if(recruitment&&(clan.level<2||!(clan.bank>=a.level*1000)||clanHiringReason(a,clan,this.members(clan),plan.replace)))return false;
  if(payment&&(!Number.isSafeInteger(payment.bankContribution)||payment.bankContribution<a.level*1000+1||payment.bankContribution>clan.bank||payment.playerContribution!==0))return false;
  return this.#admitClanMember(a,clan,plan.replace,recruitment,null,payment);
 }
 #admitClanMember(a,clan,replaced,recruitment,recruiter=null,payment){
  if(replaced){
   if(replaced.isPlayer&&replaced.leaderMode)setLeaderControl(this,false);
   setClanMembership(replaced,null,this,'replaced');
   this.emit('clanReplaced',{actor:replaced,replacement:a});
  }
  setClanMembership(a,clan.id,this,recruitment?'recruitment':'join');
  if(recruitment)payClanRecruit(clan,a,this.time,replaced,recruiter,payment);
  settleClanVault(this,clan);
  transferCityEpicDuplicates(this,a);
  return true;
 }
 leaveClan(a,reason='leave'){const c=this.clans.find(c=>c.id===a.clanId);if(!c||c.leader===a.id)return false;if(a.isPlayer&&a.leaderMode)setLeaderControl(this,false);setClanMembership(a,null,this,reason);return true;}
 upgradeClan(a){const c=this.clans.find(c=>c.id===a.clanId);if(!c||c.leader!==a.id||c.currency<c.level*100)return false;c.currency-=c.level*100;c.level++;if(c.level===2)c.goldPayAt=this.time+CLAN_GOLD_INTERVAL;return true;}
 social(a){
  if(this.time>=a.clanAt){
   a.clanAt=this.time+CLAN_JOIN_INTERVAL;
   if(!a.clanId&&!this.clanCreationReason(a)&&this.rng()<Math.max(.05,a.traits.leadership/10-this.clans.length*.05))this.createClan(a);
   attemptClanApplication(this,a);
  }
  if(this.time>=a.loyaltyAt){
   const clan=this.clans.find(c=>c.id===a.clanId),canLeave=clan&&clan.leader!==a.id;
   if(!canLeave||this.tournament?.phase!=='preparation'){
    a.loyaltyAt+=CLAN_LOYALTY_INTERVAL;
    if(canLeave){const stayed=this.rng()<this.loyaltyChance(a);chargeJuniorOfficerLoyalty(this,a,stayed);if(!stayed)this.leaveClan(a,'loyalty');}
   }
  }
  this.upgradeClan(a);
 }
 manaReserve(a){const costs=Object.entries(SKILLS).filter(([id,s])=>a.skills[id]&&skillMatches(a,s)&&s.mp>0).map(([,s])=>s.mp);return costs.length?Math.min(...costs):0;}
 autoThink(a,clanCall){
  const defense=selfDefenseTarget(this,a);if(defense){a.target=defense;a.resting=false;a.mode=(localize("app.self-defense") + " ")+defense.name;return;}
  const t=this.terrains[a.mapId];
  this.validateQueue(a);
  if(!a.equipment.weapon){a.mode=localize("engine.no-weapon-equipped");return;}
  if(a.destination===a.mapId)a.destination=null;
  if(!a.isPlayer&&t.city&&a.destination&&routeReason(this,a,botJourneyPlan(a,a.destination,this).route)){a.destination=null;a.path=[];a.target=null;a.actionError='';}
  if(!a.isPlayer&&MAPS[a.mapId]?.city&&a.enchantJob){a.mode=localize("engine.blacksmith-enchanting");return;}if(!clanCall&&routeEndgameBot(this,a))return;
  if(a.journey)return;
  if(clanCall&&t.city){
   if(a.destination&&a.destination!==clanCall){a.destination=null;a.path=[];}
   const wait=pvpTravelReason(this,a,true);
   if(wait){a.destination=null;a.path=[];a.mode=wait;return;}
  }
  if(!endgameDestination(this,a)&&eventParticipant(this,a)&&a.mapId!=='spiders'){if(!spiderEntryReason(this,a,'spiders')&&(!MAPS[a.mapId].city||this.time>=a.townUntil)){a.destination=null;this.routeTo(a,'spiders');a.mode=localize("engine.traveling-to-the-spider-event");return;}}
  if(a.destination){if(!a.path.length)this.routeTo(a,a.destination);a.mode=a.destination?(localize("app.en-route") + " ")+MAPS[a.destination].name:(a.actionError||localize("engine.waiting-to-leave"));return;}
  if(a.clash&&a.joinClanEvents!==false&&!MAPS[a.mapId]?.city)return;
  if(MAPS[a.mapId]?.city){
    a.mode=(localize("app.town-leaving-in") + " ")+Math.max(0,Math.ceil(a.townUntil-this.time))+(" " + localize("app.s"));
    if(a.isPlayer||this.time>=a.townUntil){
      for(const id of a.pendingListings)this.listItem(a,id);a.pendingListings=[];
      this.routeTo(a,a.isPlayer?(finalHuntMap(this,a)||(a.level>=71?'crypt':a.level>=61?'lakes':a.level>=51?'stones':a.level>=41?'shadows':a.level>=31?'fallen':a.level>=21?'ogres':a.level>=16?'ancientDeep':a.level>=11?'ancient':a.level>=6?'highlands':'starter')):clanCall||chooseHuntMap(this,a));
      a.mode=a.destination?(localize("app.en-route") + " ")+MAPS[a.destination].name:(a.actionError||localize("engine.waiting-to-leave"));
    }else if(!townIdle(this,a)&&!a.path.length)this.moveTo(a,600+this.rng()*1800,700+this.rng()*900);
    return;
  }
  if(!a.isPlayer&&!eventParticipant(this,a)&&!endgameDestination(this,a)&&!(this.terrains[a.mapId].pvp&&(a.combat>0||a.target&&!a.target.isMob))&&this.time>=a.activityAt&&this.rng()<a.traits.activity/10){
    a.activityAt=this.time+180;a.destination=null;this.returnTown(a);return;
  }
  if(this.time>=a.activityAt)a.activityAt=this.time+180;
  const eventBoss=eventBossOpponent(this,a),bossFight=!!eventBoss?.alive;
  const late=lateEvent(this),lateMap=late&&lateEventMap(late)===a.mapId;
  if(a.isPlayer&&holdOptimalRest(this,a))return;
  if(a.resting&&(bossFight||!canRest(a,this.time))){a.resting=false;a.restReason='';}
  if(a.resting){
    if(a.hp/a.maxHp>=healthRestGoal(this,a)){a.resting=false;a.restReason='';}
    else{a.mode=(localize("app.resting") + " ")+(restLabel(a.restReason)||localize("app.recovering"));return;}
  }
  if(!bossFight&&!(lateMap&&late.phase==='lastClan')&&!a.target&&a.hp<a.maxHp*healthRestStart(this,a)&&
   !(a.isPlayer&&optimalFarmEnabled(this,a))&&canRest(a,this.time)){
    a.resting=true;a.path=[];a.queuedSkill=null;a.restReason='health';a.mode=(localize("app.resting") + " ")+restLabel(a.restReason);return;
  }
  if(a.queuedSkill)return;
  if(this.time>=a.friendAt){a.friendAt=this.time+60;if(this.rng()<a.traits.friendliness/10){const friends=this.allActors.filter(b=>b!==a&&this.canSupport(a,b)&&distance(a,b)<380).sort((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp);for(const b of friends)if(b.hp<b.maxHp*.8&&(b===a||alliedClans(this,a,b))&&this.skill('heal',a,b)||this.skill('might',a,b)||this.skill('shield',a,b)||this.skill('windwalk',a,b)||this.skill('health',a,b))break;}}
  if(!a.target){
    let enemy=null;
    if(lateMap&&late.phase==='lastClan'&&!a.isPlayer)enemy=lateArenaEnemy(this,a);
    else if(this.terrains[a.mapId]?.pvp&&(strictPlayerMode(a)?strictPlayerMode(a)==='pvp':this.rng()<a.traits.aggression/10))enemy=this.allActors.filter(b=>this.canAttack(a,b)&&(strictPlayerMode(a)||distance(a,b)<1100)).sort((x,y)=>Number(!!y.clanId)-Number(!!x.clanId)||distance(a,x)-distance(a,y))[0];
    const prey=strictPlayerMode(a)==='pvp'?[]:this.allMobs.filter(m=>m.mapId===a.mapId),live=prey.filter(m=>m.alive);
    const freeFarm=lateMap||a.isPlayer&&leaderControls(this,a);
    const band=freeFarm?{candidates:live,tolerance:null}:preyBand(a,live);a.preySearch={tolerance:band.tolerance,at:this.time};
    if(lateMap)enemy??=eventBoss;
    enemy??=band.candidates.sort((x,y)=>distance(a,x)-distance(a,y))[0];
    if(!enemy||!this.targetMob(a,enemy)){
      const respawning=prey.filter(m=>!m.alive&&mobCanRespawn(this,m));
      const next=(freeFarm?respawning:preyBand(a,respawning).candidates).sort((x,y)=>(x.dead+distance(a,x)/stats(a).speed)-(y.dead+distance(a,y)/stats(a).speed))[0];
      if(next){if(distance(a,next.spawn)>180){if(!a.path.length)this.moveTo(a,next.spawn.x,next.spawn.y);a.mode=localize("engine.hunting-heading-to-spawn-point");}else{a.path=[];a.mode=(localize("engine.waiting-for-respawn") + " ")+Math.ceil(next.dead)+(" " + localize("app.s"));}}
      else{a.mode=strictPlayerMode(a)==='pvp'?localize("engine.pvp-waiting-for-enemy-characters"):(lateMap||a.mapId==='spiders'&&eventActive(this)||a.mapId==='crypt'&&cryptActive(this)||a.mapId==='castle'&&castleActive(this))?localize("engine.event-hunting-remaining-targets"):(localize("background.no-monsters-in-the-level-range") + " ")+a.level;}
      return;
    }
  }
  if(a.isPlayer&&optimalFarmTurn(this,a))return;
  a.mode=distance(a,a.target)>CLASSES[a.type].range?localize("engine.approaching-target"):localize("app.combat");
  if(a.hp<a.maxHp*.8)this.skill('heal',a,a);this.skill('might',a,a);this.skill('shield',a,a);this.skill('windwalk',a,a);this.skill('health',a,a);this.skill('root',a,a.target);
 }
 update(dt){
  if(this.paused)return;
  const lookupScope=beginActorLookups(this),statScope=beginStatReads();try{
  dt=Math.max(0,Math.min(dt,.1));
  if(tournamentLocked(this)){tickTournament(this,dt);return;}
  const previousTime=this.time;
  const tournamentStarting=this.tournament?.phase==='preparation'&&previousTime+dt>=this.tournament.startsAt;
  this.time=tournamentStarting?this.tournament.startsAt:previousTime+dt;
  decayClanRating(this,previousTime);
  tickAging(this);
  if(tournamentStarting){startTournament(this);return;}
  tickEnchantJobs(this);tickClanVaults(this);tickClanTransfers(this);const frameStep=dt;tickClanEnhancementPurchases(this);tickSpiderEvent(this);tickEndgame(this);tickCastleEvent(this);tickLateEvents(this);
  if(tickDungeons(this))return;
  const botFarmMaps=new Set(),eventBosses=new Map();
  for(const mob of this.allMobs){
   if(!mob.alive)continue;
   if(mob.mapId==='castle'||mob.mapId==='phantom')botFarmMaps.add(mob.mapId);
   if(MOB_TYPES[mob.type].boss)eventBosses.set(mob.mapId,mob);
  }
  this.botFarmMaps=botFarmMaps;
  this.eventBosses=eventBosses;
  if(this.player.clanId)this.upgradeClan(this.player);
  this.sharedClock+=dt;const sharedDt=(this.isVisibleMap('spiders')||cryptActive(this)&&this.isVisibleMap('crypt')||castleActive(this)&&this.isVisibleMap('castle'))?dt:this.sharedClock>=.25?this.sharedClock:0;if(sharedDt)this.sharedClock=0;distributeClanGold(this);let backgroundBudget=BACKGROUND_PVE.maxBatchesPerFrame,pvpBudget=1;const activeLateMap=lateDetailedMap(this);const detail=new Set(this.background?[this.player.mapId,'spiders',DUNGEON_MAP,...(activeLateMap?[activeLateMap]:[]),...(cryptActive(this)?['crypt']:[]),...(castleActive(this)?['castle']:[]),...(this.observedId?[this.viewMapId]:[])]:Object.keys(MAPS));for(const mapId of detail)if(!this.detailMaps.has(mapId))syncDetailedMap(this,mapId);this.detailMaps=detail;
   if(this.time>=this.spawnAt){this.spawnAt+=BOT_SPAWN_INTERVAL;
     // Population taper temporarily disabled for the 0.42 load test:
     // if(this.rng()<Math.max(.01,1-.01*(this.allActors.length-1-20)))
     spawnWorldBot(this);
   }
   tickClassicMarket(this);
   tickMarketListings(this);
   updateTownCrowds(this);
   let tournamentTownBudget=4;for(const a of this.allActors){const frameDt=dt;if(a.retiredLife||a.awaitingClass||a.eliminated)continue;
    if(a.leaderRelease&&a.leaderRelease.mapId!==a.mapId)delete a.leaderRelease;
    if(a.tournamentTownVisit&&!a.isPlayer&&!leaderControls(this,a)){if(tournamentTownBudget--<=0)continue;a.tournamentTownVisit=false;this.shopBot(a);const st=stats(a);a.maxHp=st.maxHp;a.maxMp=st.maxMp;a.hp=st.maxHp;a.mp=st.maxMp;}
    decayDeathPain(a,this.time);{const currentStats=stats(a);a.maxHp=currentStats.maxHp;a.maxMp=currentStats.maxMp;}
    if(!a.alive){
     tickInactiveCombatEffects(a,dt);
     if(a.pendingSongDeath&&(a.mapId!==a.pendingSongDeath.mapId||!availableLifeSong(this,a))){this.resolveSongDeath(a);if(a.retiredLife)continue;}
     a.dead=Math.max(0,a.dead-dt);if(a.isPlayer)autonomousTurn(this,a);else{a.dead=0;this.reviveActor(a);}continue;
    }
    syncClashVisibility(this,a);
    const commanded=!a.isPlayer&&leaderControls(this,a);
    const gathering=dungeonTravelWanted(this,a);
    const dungeonRun=a.mapId===DUNGEON_MAP&&dungeonPartyOf(this,a);
    if(!a.isPlayer&&!commanded)syncOpenClanMember(this,a);
    const fieldEngaged=commanded||managesOpenClash(this,a);
    const clanCall=a.clanCall&&!fieldEngaged&&!gathering&&!dungeonRun?this.clanCallDestination(a):null;
    const leavingForCall=clanCall&&!MAPS[a.mapId]?.city&&a.destination!==clanCall;
    const safeReturn=gathering||leavingForCall||a.leaderRelease?.returnRequested;
    if(commanded){
     if(a.leaderRelease)delete a.leaderRelease;
     if(!a.returnCast?.followLeader)a.returnCast=null;
    }
    if(!clanCall&&(!fieldEngaged||!commanded&&lateGatherDestination(this,a))&&!gathering&&!dungeonRun)routeEndgameBot(this,a);
    if(!fieldEngaged&&!gathering&&!dungeonRun&&!(a.leaderRelease&&a.returnCast)&&!endgameDestination(this,a)&&eventParticipant(this,a)&&a.mapId!=='spiders'&&!a.journey&&a.destination!=='spiders'&&!spiderEntryReason(this,a,'spiders')&&(!MAPS[a.mapId].city||this.time>=a.townUntil)){a.returnCast=null;this.routeTo(a,'spiders');}
    if(a.journey){const reason=routeReason(this,a,a.journey.route);if(reason){a.journey=null;a.destination=null;a.path=[];a.think=0;a.mode=reason;continue;}tickBuffs(a,dt,this.time);a.wounded=Math.max(0,(a.wounded||0)-dt);a.silenced=Math.max(0,(a.silenced||0)-dt);for(const id in a.cooldowns)a.cooldowns[id]=Math.max(0,a.cooldowns[id]-dt);if(this.time>=a.journey.until){const to=a.journey.to,arrival=journeyArrival(MAPS,a.journey);if(!this.travel(a,to,arrival)){a.journey=null;a.mode=a.actionError;}a.destination=null;}continue;}
    if(!a.isPlayer&&!MAPS[a.mapId].city&&!this.isDetailed(a.mapId)){
     if(a.returnCast?.followLeader)a.returnCast=null;
      if(safeReturn&&a.returnCast&&pvpTravelReason(this,a,true))a.returnCast=null;
       if(a.returnCast){
        tickInactiveCombatEffects(a,dt);
        a.returnCast.left-=dt;
        if(a.returnCast.left<=0)this.travel(a,closestTown(MAPS,a.mapId));
        continue;
       }
      if(safeReturn){
       tickCombatResources(a,dt,{at:this.time,resting:a.resting});
       a.backgroundAt=this.time;a.nextFarmAt=this.time+60;
       if(gathering){this.social(a);dungeonTravelTurn(this,a,dt);}
       else this.returnTown(a,{safe:!!leavingForCall});
       continue;
      }
      this.social(a);
      if(this.time>=a.nextFarmAt&&backgroundBudget>0){advanceHiddenPve(this,a,Math.min(60,this.time-a.backgroundAt));a.backgroundAt=this.time;a.nextFarmAt=this.time+60;this.metrics.hiddenBatches++;backgroundBudget--;}
      if(a.alive&&pvpBudget&&maybeHiddenPvp(this,a))pvpBudget--;
      if(a.alive&&!endgameDestination(this,a)&&this.time>=a.activityAt&&this.time>=(a.pvpBusyUntil||0)){a.activityAt=this.time+180;if(this.rng()<a.traits.activity/10){advanceHiddenPve(this,a,Math.min(60,this.time-a.backgroundAt));a.backgroundAt=this.time;if(a.alive)this.returnTown(a);}}
      continue;
    }
    if((a.mapId==='spiders'||a.mapId==='crypt'&&cryptActive(this)||a.mapId==='castle'&&castleActive(this))&&!sharedDt)continue;const actorDt=a.mapId==='spiders'||a.mapId==='crypt'&&cryptActive(this)||a.mapId==='castle'&&castleActive(this)?sharedDt:frameDt;
    a.backgroundAt=this.time;a.nextFarmAt=this.time+60;
    for(const key of ['cooldown','attackTime','hitFlash','combat','repath','think','stunned','silenced','portalCD'])a[key]=Math.max(0,(a[key]||0)-actorDt);
    for(const k in a.cooldowns)a.cooldowns[k]=Math.max(0,a.cooldowns[k]-actorDt);
    tickControlTimers(a,actorDt);tickBuffs(a,actorDt,this.time);
    {const currentStats=stats(a);a.maxHp=currentStats.maxHp;a.maxMp=currentStats.maxMp;}
    if(a.resting&&!canRest(a,this.time-actorDt)){a.resting=false;a.restReason='';}const townRest=!a.isPlayer&&MAPS[a.mapId]?.city;if(townRest){a.hp=a.maxHp;a.mp=a.maxMp;}else recoverResources(a,actorDt,{combat:a.combat>0,resting:a.resting,at:this.time});if(a.isPlayer&&!gathering&&!dungeonRun&&autonomousTurn(this,a))continue;
    if(a.returnCast?.followLeader&&tickLeaderReturn(this,a))continue;
    if(a.stunned>0){a.moving=false;a.mode=(localize("engine.stunned-2") + " ")+Math.ceil(a.stunned)+(" " + localize("app.s"));continue;}
    const returnBlocked=a.returnCast&&pvpTravelReason(this,a,safeReturn);
    if(returnBlocked){a.returnCast=null;a.mode=returnBlocked;this.emit('returnInterrupted',{actor:a});}
    if(a.returnCast){a.returnCast.left-=actorDt;a.mode=(localize("app.returning-to-town") + " ")+Math.ceil(a.returnCast.left)+(" " + localize("app.s"));if(a.returnCast.left<=0)this.travel(a,closestTown(MAPS,a.mapId),undefined,{leaderTravel:a.isPlayer?'return':null});continue;}
    if(gathering){
     if(!a.isPlayer)this.social(a);
     if(dungeonTravelTurn(this,a,actorDt))continue;
     if(!this.canAttack(a,a.target)){a.path=[];a.moving=false;}
    }else if(leavingForCall||a.leaderRelease?.returnRequested){
     if(this.returnTown(a,{safe:!!leavingForCall}))continue;
     if(!this.canAttack(a,a.target)){a.path=[];a.moving=false;}
    }
    if(a.isPlayer)syncPlayerClanClash(this,a);
    const manual=preferredCombatTarget(this,a);if(manual){if(a.target!==manual){a.target=manual;a.path=[];}a.resting=false;}
    this.validateQueue(a);
    if(a.target&&(!this.canAttack(a,a.target)||!dungeonRun&&a.isPlayer&&a.auto&&!manual&&!autoTargetAllowed(a,a.target))){a.target=null;a.path=[];a.queuedSkill=null;}
    if(!a.isPlayer&&!gathering)this.social(a);
    const led=commanded&&leaderControls(this,a);
    if(dungeonRun&&(!a.isPlayer||a.auto)&&dungeonActorTurn(this,a,dungeonRun,!led))continue;
    if(!dungeonRun&&(a.type==='bard'||a.type==='necromage')&&(!a.isPlayer||a.auto)&&autoFieldAbility(this,a))continue;
    if(led&&leaderBotTurn(this,a)){this.move(a,actorDt,stats(a).speed);continue;}
    if(!led&&managesOpenClash(this,a)&&visibleClanTurn(this,a)){this.move(a,actorDt,stats(a).speed);continue;}
    if(!led&&!dungeonRun&&!gathering&&!leavingForCall&&!managesOpenClash(this,a)){
      const pvpPriority=!manual&&a.think<=0?priorityPlayerEnemy(this,a):null;if(pvpPriority&&a.target!==pvpPriority)this.targetMob(a,pvpPriority);
      if((!a.isPlayer||a.auto)&&manaRestTurn(this,a))continue;
      if((!a.isPlayer||a.auto)&&autoHeal(this,a))continue;
      if((!a.isPlayer||a.auto)&&safeFarmTurn(this,a))continue;
      if(visibleClanTurn(this,a)){this.move(a,actorDt,stats(a).speed);continue;}
      if((!a.isPlayer||a.auto)&&a.think<=0&&!a.leaderRelease?.returnRequested){this.autoThink(a,clanCall);a.think=.7+this.rng()*.5;}
    }
    if(a.target){
      a.resting=false;
      const longshot=(!a.isPlayer||a.auto)&&!this.skillReason('longshot',a,a.target)?'longshot':null;
      const range=CLASSES[a.type].range*(SKILLS[a.queuedSkill?.id||longshot]?.range||1);
      if(this.chase(a,a.target,range))this.resolveAttack(a);
    }
    this.move(a,actorDt,stats(a).speed);
    if(!led&&!a.leaderRelease&&(!gathering||a.destination)&&a.portalCD<=0)this.checkPortal(a);
  }
  for(const m of this.allMobs.filter(m=>this.isDetailed(m.mapId))){
    const shared=m.mapId==='spiders'||m.mapId==='crypt'&&cryptActive(this)||m.mapId==='castle'&&castleActive(this);
    const dt=shared?sharedDt:frameStep;
    if(shared&&!dt)continue;
    m.lastSimAt=this.time;
    tickMobEffects(m,dt);
    for(const key of ['cooldown','attackTime','hitFlash','repath'])m[key]=Math.max(0,m[key]-dt);
    if(!m.alive){
      m.dead-=dt;
      if(m.dead<=0&&mobCanRespawn(this,m))this.respawnMob(m);
      continue;
    }
    if(lateMobTurn(this,m,dt))continue;
    const spec=MOB_TYPES[m.type];
    const dungeonMob=m.mapId===DUNGEON_MAP;
    const target=m.target;
    const lostTarget=target&&!this.canAttack(m,target);
    const leashed=!spec.boss&&!dungeonMob;
    const tankTooFar=leashed&&m.taunt&&target?.id===m.taunt.id&&!withinMobLeash(m,target);

    const outside=leashed&&!m.returningHome&&!withinMobLeash(m,m.spawn);
    const startsReturn=leashed&&!m.returningHome&&(outside||lostTarget||tankTooFar);
    if(startsReturn){
      clearMobAggro(m);
      if(outside){
        m.contributors.clear();
        m.hp=m.maxHp;
      }
      m.returningHome=true;
    }else if(lostTarget)clearMobAggro(m);
    if(dungeonMob&&!m.target)m.target=dungeonMobTarget(this,m);
    if(m.stunned>0){m.moving=false;continue;}
    if(m.returningHome){
      if(!m.path.length)m.path=this.terrains[m.mapId].path(m,m.spawn);
      this.move(m,dt,30);
      if(!m.path.length){
        m.contributors.clear();
        m.hp=m.maxHp;
        m.returningHome=false;
        m.wander=5;
      }
      continue;
    }
    if(m.target){
      this.monsterControl(m,m.target);
      if(this.chase(m,m.target,spec.range||52)&&m.cooldown<=0){
        m.cooldown=1.6;
        m.attackTime=.55;
        m.dir=facing(m.target.x-m.x,m.target.y-m.y);
        if(spec.range){
          const b=m.target;
          this.projectiles.push({id:++this.nextShot,source:m,target:b,generation:b.generation,mapId:m.mapId,
            style:spec.projectileStyle||(spec.attackType==='magic'?'magic':'arrow'),
            damage:mobAttack(spec,effectiveMobLevel(m),m),pierce:0,range:spec.range,delay:.25,
            x:m.x,y:m.y-45,tx:b.x,ty:b.y-23,speed:560,launched:false});
        }else this.hit(m,m.target,mobAttack(spec,effectiveMobLevel(m),m));
      }
      this.move(m,dt,110+m.level*5);
    }else{
      m.wander-=dt;
      if(m.wander<=0){
        const t=this.terrains[m.mapId],anchor=spec.boss?m:m.spawn;
        const p=t.nearest(anchor.x+(this.rng()-.5)*150,anchor.y+(this.rng()-.5)*120);
        m.path=t.path(m,p);
        m.wander=5+this.rng()*6;
      }
      this.move(m,dt,30);
    }
  }
  this.allMobs=this.allMobs.filter(m=>!m.temporary||m.alive||m.dead>0);
   tickProjectiles(this,p=>p.mapId==='spiders'||p.mapId==='crypt'&&cryptActive(this)||p.mapId==='castle'&&castleActive(this)?sharedDt:frameStep);delete this.botFarmMaps;
   if(this.player.eliminated&&this.observedId&&actorById(this,this.observedId)?.journey)switchThroneSpectator(this);
   tickWorldJournal(this);
  }finally{endStatReads(statScope);endActorLookups(this,lookupScope);}
 }
 snapshot(){return{version:5,rulesPatch:93,walletVersion:WALLET_VERSION,lateEvents:this.lateEvents,dungeons:this.dungeons,tutorial:this.tutorial,mastery:structuredClone(this.mastery),rulesHotfix:0,randomState:this.randomSource.snapshot(),issuedBotNames:[...this.issuedBotNames],alliances:this.alliances,agingCheckAt:this.agingCheckAt,retiredBots:this.retiredBots,botDeaths:this.botDeaths,pendingRebirths:this.pendingRebirths,clanGoldBankOnly:this.clanGoldBankOnly,marketCleanupAt:this.marketCleanupAt,marketExpiryCheckAt:this.marketExpiryCheckAt,worldSettings:this.worldSettings,worldJournal:this.worldJournal,townRoamerLimit:this.townRoamerLimit,tournament:snapshotTournament(this),epicHistory:this.epicHistory.map(e=>({...e})),epicInheritance:this.epicInheritance.map(e=>({...e})),epicHistoryStartedAt:this.epicHistoryStartedAt,nextEpicRecord:this.nextEpicRecord,nextMaxLevelOrder:this.nextMaxLevelOrder,castleEvent:this.castleEvent,spiderEvent:this.spiderEvent,cryptEvent:this.cryptEvent,ghostHunt:this.ghostHunt,nextItem:this.nextItem,paused:this.paused,time:this.time,spawnAt:this.spawnAt,nextBot:this.nextBot,nextClan:this.nextClan,nextListing:this.nextListing,...snapshotWorldRuntime(this),clans:this.clans,market:this.market};}
 restore(s){if(!s||![3,4,5].includes(s.version)||!Array.isArray(s.actors)||!s.actors.some(a=>a.id==='player'))return false;const defaults=this.allMobs;
 if(validRandomState(s.randomState))this.rng=this.randomSource=worldRandom(s.randomState);
 this.tutorial=restoreTutorial(s.tutorial);this.mastery=null;
 const hydrate=({navigation,unreachableTargets,enchantTargets,targetId,clashIndex,...a})=>{const base=actorV4State(),r=random([...a.id].reduce((n,c)=>n*31+c.charCodeAt(0),40)),traits={...Object.fromEntries(Object.keys(TRAITS).map(k=>[k,1+Math.floor(r()*10)])),...a.traits};return{...base,...a,gender:['male','female'].includes(a.gender)?a.gender:DEFAULT_GENDER[a.type],joinClanEvents:a.joinClanEvents!==false,autoTargetMode:['pve','pvp','both'].includes(a.autoTargetMode)?a.autoTargetMode:'mixed',safeFarm:!!a.safeFarm,needsRecovery:!!a.needsRecovery,resting:a.cocooned>0||a.stunned>0?false:a.resting,restReason:a.cocooned>0||a.stunned>0?'':restCode(a.restReason),...compactInventory(a),traits,createdAt:Number.isFinite(a.createdAt)?a.createdAt:null,economyModel:a.economyModel||Object.keys(ECONOMY_MODELS)[Math.floor(r()*4)],totalKills:a.totalKills??a.kills??0,auto:a.isPlayer&&!a.alive?false:a.auto,returnCast:null,skills:a.awaitingClass?{}:{returnTown:1,...a.skills},selfDefense:null,queuedSkill:null,target:null,manualTarget:null,path:[],clash:null,farmProfile:null,contributors:new Map(a.contributors||[])};};
 this.allActors=s.actors.map(hydrate);this.player=this.allActors.find(a=>a.id==='player');normalizePlayerAuto(this.player);for(const a of this.allActors){restoreAuctionReserve(a,s.walletVersion);a.clanGoldContributed=a.clanId?Math.max(0,a.clanGoldContributed||0):0;a.clanPvpPoints=a.clanId?Math.max(0,a.clanPvpPoints||0):0;const seed=[...a.id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,53);a.enchantAI=[1,2,3].includes(a.enchantAI)&&s.rulesPatch>=53?a.enchantAI:1+seed%3;a.autonomous=!!a.isPlayer&&!!a.autonomous;if(a.autonomous&&!a.alive&&!Number.isFinite(a.autonomyReviveAt))a.autonomyReviveAt=(s.time||0)+30;}this.allMobs=(s.mobs||[]).map(({navigation,unreachableTargets,taunt,targetId,clashIndex,...a})=>({...a,name:MOB_TYPES[a.type]?.name??a.name,target:null,taunt:null,path:[],contributors:new Map(a.contributors||[])}));if(!s.runtime)for(const mapId of Object.keys(MAPS).filter(k=>!MAPS[k].city))if(!this.allMobs.some(m=>m.mapId===mapId))this.allMobs.push(...defaults.filter(m=>m.mapId===mapId));
 for(const k of ['time','spawnAt','nextBot','nextClan','nextListing','nextItem','clans','market'])if(s[k]!==undefined)this[k]=s[k];
 for(const actor of this.allActors){normalizeFarmDebt(actor,MAPS[actor.mapId]?.city);compactLastHelp(actor,this.time);}
 this.worldSettings=normalizeWorldSettings({...s.worldSettings,longAlliances:s.worldSettings?.longAlliances===true});this.botDeaths=Number.isSafeInteger(s.botDeaths)&&s.botDeaths>=0?s.botDeaths:0;this.pendingRebirths=rebirthWorld(this)&&Array.isArray(s.pendingRebirths)?structuredClone(s.pendingRebirths):[];this.leaderOrder=null;
 this.worldJournal=restoreWorldJournal(s.worldJournal,this.allActors,this.time);
 restoreClanGoldRouting(this,s.clanGoldBankOnly);
 this.marketCleanupAt=restoreMarketCleanup(this,s);restoreMarketListings(this,s);
 this.spiderEvent=s.spiderEvent?structuredClone(s.spiderEvent):newSpiderEvent();this.cryptEvent=s.cryptEvent?structuredClone(s.cryptEvent):newCryptEvent();this.ghostHunt=s.ghostHunt?structuredClone(s.ghostHunt):newGhostHunt();this.castleEvent=s.castleEvent?{...newCastleEvent(),...structuredClone(s.castleEvent)}:newCastleEvent();if(castleActive(this)){this.spiderEvent.suspended=true;if(!Number.isFinite(this.castleEvent.nextBreathAt))this.castleEvent.nextBreathAt=this.time+60;if(!Number.isFinite(this.castleEvent.nextParticipationAt))this.castleEvent.nextParticipationAt=this.time+300;}if(!castleActive(this))clearCastleLocks(this);if(!cryptActive(this))clearCryptLocks(this);else if(!Number.isFinite(this.cryptEvent.nextParticipationAt))this.cryptEvent.nextParticipationAt=this.time;if(!eventActive(this))clearSpiderLocks(this);else if((s.rulesPatch||0)<47&&this.spiderEvent.phase==='boss'&&!Number.isFinite(this.spiderEvent.bossLockedUntil))sealSpiderBoss(this);if((s.rulesPatch||0)<51){migrateCryptWave(this);const t=this.terrains.lakes;for(const m of this.allMobs)if(m.mapId==='lakes'&&m.type==='darkFaun'&&m.id.startsWith('successor_farm_')){const p=t.nearest(1500+this.rng()*(t.width-2100),300+this.rng()*(t.height-600));Object.assign(m,p,{spawn:{...p},target:null,path:[]});}for(const a of this.allActors)if(!a.isPlayer)equipOwnedEpics(this,a);redistributeSurplus(this);}if((s.rulesPatch||0)<64)retimeBotJourneys(this,travelSeconds);if((s.rulesPatch||0)<52){const seen=new Set();for(const m of [...this.allMobs,...this.allActors.map(a=>a.hiddenFarm?.mob).filter(Boolean)])if(!seen.has(m)&&m.mapId==='mines'){seen.add(m);const hp=mobHealth(MOB_TYPES[m.type],m.level);m.hp=m.alive?hp*Math.max(0,Math.min(1,m.hp/m.maxHp)):0;m.maxHp=hp;}}this.sharedClock=0;this.paused=!!s.paused;
 this.issuedBotNames=new Set(Array.isArray(s.issuedBotNames)?s.issuedBotNames:[]);
 const used=reservedBotNames(this),seen=new Set([String(this.player.name??'').trim().toLowerCase()]);
 for(const a of this.allActors){if(!MAPS[a.mapId])a.mapId='town';if(!a.isPlayer){
  const name=String(a.name??'').trim().toLowerCase();
  if(!name||seen.has(name)){a.name=generateBotName(a.gender,this.rng,used);used.add(actorNameKey(a.name));}
  seen.add(a.name.trim().toLowerCase());this.issuedBotNames.add(actorNameKey(a.name));if(MAPS[a.mapId].city&&(s.rulesPatch||0)<36)a.townUntil=Math.min(a.townUntil||this.time,this.time+townStaySeconds(a.traits.urban));}if(s.version===3){a.backgroundAt=this.time;a.nextFarmAt=this.time+60;a.nextPvpAt=this.time+30;a.painAt=this.time+3600;}if(a.hiddenFarm?.mob){if(a.mapId==='phantom'||MAPS[a.mapId].persistentPopulation||a.hiddenFarm.mob.temporary)a.hiddenFarm.mob=this.allMobs.find(m=>m.id===a.hiddenFarm.mob.id&&m.alive)||null;if(a.hiddenFarm.mob){const mob=a.hiddenFarm.mob;mob.target=null;mob.name=MOB_TYPES[mob.type]?.name??mob.name;}}}
 if((s.rulesPatch||0)<46)for(const a of this.allActors)if(!a.isPlayer&&MAPS[a.mapId].city){const limit=Math.max(townStaySeconds(a.traits.urban),townStaySeconds(a.traits.deathRest));a.townUntil=Math.min(a.townUntil||this.time,this.time+limit);}
 if((s.rulesPatch||0)<42){
  this.spawnAt=Math.max(this.time,Math.min(Number.isFinite(this.spawnAt)?this.spawnAt:this.time+BOT_SPAWN_INTERVAL,this.time+BOT_SPAWN_INTERVAL));
  for(const a of this.allActors)if(!a.isPlayer)a.clanAt=Math.max(this.time,Math.min(Number.isFinite(a.clanAt)?a.clanAt:this.time+CLAN_JOIN_INTERVAL,this.time+CLAN_JOIN_INTERVAL));
 }
 if(s.version<5)for(const a of this.allActors)for(const id in a.skills)if(!SKILLS[id]?.universal)a.skills[id]=Math.min(a.skills[id],maxSkillRank(a.level));
 for(const a of this.allActors){if(a.isPlayer)normalizeHotbar(a);{const currentStats=stats(a);a.maxHp=currentStats.maxHp;a.maxMp=currentStats.maxMp;}a.hp=Math.min(a.hp,a.maxHp);a.mp=Math.min(a.mp,a.maxMp);}
 const rememberGearId=id=>{this.nextItem=Math.max(this.nextItem,/^gear[0-9]+$/.test(id)?Number(id.slice(4)):0);};
 for(const actor of this.allActors)for(const id of Object.keys(actor.gearInstances||{}))rememberGearId(id);
 for(const lot of this.market)rememberGearId(lot.item);
 restoreNecromageGear(this);
 const clanUsed=new Set(this.clans.map(c=>c.name.toLowerCase()));for(const c of this.clans){const leader=this.allActors.find(a=>a.id===c.leader);if(c.generated!==false&&leader&&!leader.isPlayer&&LEGACY_CLAN_NAMES.has(c.name)){const name=randomClanName(this.rng,clanUsed,this.clanNames);if(name){clanUsed.delete(c.name.toLowerCase());c.name=name;c.generated=true;clanUsed.add(name.toLowerCase());}}}const reserved=new Set(this.clans.filter(c=>c.generated===false).map(c=>c.name.toLowerCase()));
 if((s.rulesPatch||0)<44)for(const c of this.clans.filter(c=>c.generated!==false).sort((a,b)=>a.id-b.id)){if([...reserved].some(name=>similarClanName(c.name,name))){const name=randomClanName(this.rng,reserved);if(name)c.name=name;}reserved.add(c.name.toLowerCase());}
 for(const c of this.clans){c.points=Math.floor(c.points||0);c.currency=Math.floor(c.currency||0);c.gold??=0;c.bank??=0;c.goldPayAt??=this.time+CLAN_GOLD_INTERVAL;}
 for(const a of this.allActors){
  if(a.buffs.fortress)a.buffs.fortress.left=Math.min(a.buffs.fortress.left,SKILLS.fortress.duration);
  if(a.cooldowns.manaTransfer>SKILLS.manaTransfer.cd)a.cooldowns.manaTransfer=SKILLS.manaTransfer.cd;
 }
 if(eventActive(this)&&!Number.isFinite(this.spiderEvent.nextParticipationAt))this.spiderEvent.nextParticipationAt=Math.min(this.time,(this.spiderEvent.startedAt??this.time)+SPIDER_EVENT.participationInterval);this.townRoamerLimit=townRoamerLimit(s.townRoamerLimit);this.townCrowdsAt=0;this.townCrowds=new Set();
 if((s.rulesPatch||0)<53){shortenGeneratedClanNames(this);const seen=new Set();for(const m of [...this.allMobs,...this.allActors.map(a=>a.hiddenFarm?.mob).filter(Boolean)])if(m.mapId==='mines'&&!seen.has(m)){seen.add(m);const fraction=m.hp/Math.max(1,m.maxHp);m.level=MOB_TYPES[m.type].min;m.maxHp=mobHealth(MOB_TYPES[m.type],effectiveMobLevel(m));m.hp=m.alive?m.maxHp*Math.max(0,Math.min(1,fraction)):0;}for(const a of this.allActors)if(!a.isPlayer){a.clanGoldContributed=0;a.clanPvpPoints=0;if(!a.alive){a.dead=0;this.reviveActor(a);}else if(MAPS[a.mapId]?.city){this.shopBot(a);{const currentStats=stats(a);a.maxHp=currentStats.maxHp;a.maxMp=currentStats.maxMp;}a.hp=a.maxHp;a.mp=a.maxMp;}}}if((s.rulesPatch||0)<56)migrateSpecialSkills(this);for(const a of this.allActors){delete a.inventory.hpPotion;delete a.inventory.mpPotion;delete a.cooldowns.potion;}this.market=this.market.filter(l=>!['hpPotion','mpPotion'].includes(l.item));if((s.rulesPatch||0)<57){migrateUniqueEpics(this);for(const a of this.allActors)if(!a.isPlayer)equipOwnedEpics(this,a);}for(const lot of [...this.market])if(marketItem(lot)?.epic){const owner=this.allActors.find(a=>a.id===lot.seller);if(owner){inventoryMethods.cancelListing.call(this,owner,lot.id);owner.clanTransferPending=true;}}restoreEpicHistory(this,s);restoreClanLedgers(this);restoreEpicInheritance(this,s);this.restoreMaxLevelOrder(s);restorePuppetClans(this);restoreClanTransfers(this,s);restoreTournament(this,s.tournament);restoreAging(this,s);
 restoreAlliances(this,s.alliances);
 if((s.rulesPatch||0)<93)migrateOldSEnchants(this);
 if(SKILLS.absoluteDefense.disabled){
  for(const a of [...this.allActors,...(this.tournamentArena?.allActors||[])]){
   delete a.buffs?.absoluteDefense;
   delete a.cooldowns?.absoluteDefense;
  }
 }
 restoreLateEvents(this,s.lateEvents,{keepIntent:!!s.runtime});if(lateEvent(this)?.kind!=='gold')restoreClosedBeetlePit(this);
 restoreDungeons(this,s.dungeons);
 restoreClanEnhancements(this);
  restoreJuniorOfficers(this);
 restoreWorldRuntime(this,s);
 restoreMastery(this,s.mastery);
 for(const actor of [...this.allActors,...(this.tournamentArena?.allActors||[])])refreshEquipmentAppearance(actor);
 if(this.player.eliminated&&!tournamentLocked(this)&&!this.observedId)switchThroneSpectator(this);
 return true;}
}

// All ordinary mutations stop during mandatory spectating; arena clones keep
// the exact same combat methods through their separate isTournamentArena flag.
for(const name of ['reviveActor','reviveWithSong','flyToCity','setAutonomy','setAutoTargetMode','setSafeFarm','setClanEvents','setLeaderMode','rallyAt','callClanMember','returnTown','addBot','canAttack','canSupport','moveTo','targetMob','manualMove','routeTo','travel','hit','kill','basicAttack','requestSkill','skill','learn','unequip','equip','buy','sell','transferToClan','sellJunk','discard','listItem','buyListing','cancelListing','setClass','shopBot','createClan','joinClan','leaveClan','kickClanMember','hireClanMember','upgradeClan','social','awardXp']){
 const original=Simulation.prototype[name];if(!original)continue;
 Simulation.prototype[name]=function(...args){const reason=tournamentActionReason(this);if(reason){this.player.actionError=reason;return false;}return original.apply(this,args);};
}
for(const name of ['skillReason','learnReason','purchaseReason','enchantReason','unequipReason','clanTransferReason','clanCreationReason']){
 const original=Simulation.prototype[name];Simulation.prototype[name]=function(...args){return tournamentActionReason(this)||original.apply(this,args);};
}
const admission=Simulation.prototype.clanJoinPlan;
Simulation.prototype.clanJoinPlan=function(...args){const reason=tournamentActionReason(this);return reason?{reason,replace:null}:admission.apply(this,args);};
const enchant=Simulation.prototype.enchant;
Simulation.prototype.enchant=function(...args){const reason=tournamentActionReason(this);return reason?{ok:false,reason}:enchant.apply(this,args);};

for(const name of ['buy','buyListing','equip','enchant','learn','setClass']){
 const original=Simulation.prototype[name];
 Simulation.prototype[name]=function(...args){
  const result=original.apply(this,args);
  const actor=name==='learn'?args[0]:name==='setClass'?this.player:args[0];
  if(actor===this.player&&result&&(name!=='enchant'||result.success)){
   if(name==='learn'||name==='setClass')masterySkills(this,actor);
   masteryGear(this,actor);
  }
  return result;
 };
}
