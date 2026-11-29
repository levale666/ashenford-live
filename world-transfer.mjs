import{t as localize,isLanguage}from'./language/index.mjs';
import{GAME_VERSION}from'./game-version.mjs';
import{validClanHistory}from'./clan-finance.mjs';
import{validRandomState}from'./world-random.mjs';
import{validAlliances}from'./alliances.mjs';
import{validTournamentHistory}from'./tournament-history.mjs';
import{epicCopies}from'./epic-loot.mjs';
import{validEpicInheritance}from'./epic-history.mjs';
import{validListingTiming,MARKET_LISTING_LIMIT}from'./market-listings.mjs';
import{compactInventory}from'./inventory-counts.mjs';
import{Simulation,createActor}from'./engine.mjs';
import{MAPS,createTerrain,closestTown}from'./world.mjs';
import{CLASSES,ITEMS,SKILLS,MOB_TYPES,stats,townStaySeconds}from'./rules.mjs';
import{newSpiderEvent}from'./spider-event.mjs';
import{newCryptEvent,newGhostHunt}from'./endgame-event.mjs';
import{newCastleEvent}from'./castle-event.mjs';
import{newTournament}from'./tournament-event.mjs';
import{lateEventsProgress}from'./late-events.mjs';
import{LATE_EVENTS}from'./late-event-policy.mjs';
import{armImmortal}from'./immortal-warrior.mjs';
import{validWorldSettings}from'./world-settings.mjs';
import{validWorldJournal}from'./world-journal.mjs';
import{validDungeonAttempts,validDungeonRecord,validDungeonFirstClears}from'./dungeons.mjs';
import{validDungeonUpgrades}from'./dungeon-upgrades.mjs';
import{WALLET_VERSION}from'./wallet.mjs';

export const TRANSFER_FORMAT='ashenford-world-transfer',TRANSFER_VERSION=1;
// Explicit progress fields: positions, monsters, buffs, casts, targets and paths
// never enter the portable file. A download does not touch the running world.
const ACTOR_PROGRESS=['id','name','type','gender','isPlayer','createdAt','level','xp','maxLevelAt','maxLevelOrder','coins','auctionBank','inventory','gearInstances','equipment','skills','proficiency','hotbar','traits','economyModel','enchantAI','townVisit','enchantLedger','lastJunkSale','clanId','clanGoldContributed','clanPvpPoints','clanEpicRewards','clanDisplacedEpics','clanTransferPending','recentlyUnequippedJewelry','clanOfficerId','pvpPoints','pvpKills','mobKills','totalKills','kills','deaths','clanDeaths','deathPain','painAt','clanAt','loyaltyAt','friendAt','joinClanEvents','autoTargetMode','safeFarm','restoreMana','awaitingClass','eliminated','clanHistory','levelReachedAt','retireAt','pendingSongDeath','puppetXpRemainder','dungeonFloor','dungeonAttempts','dungeonUpgrades'];
const WORLD_PROGRESS=['walletVersion','time','spawnAt','nextBot','nextClan','nextListing','nextItem','clans','market','clanGoldBankOnly','marketCleanupAt','marketExpiryCheckAt','epicHistory','epicInheritance','epicHistoryStartedAt','nextEpicRecord','nextMaxLevelOrder','townRoamerLimit','worldSettings','worldJournal','botDeaths','pendingRebirths','retiredBots','agingCheckAt','alliances'];
const pick=(value,keys)=>Object.fromEntries(keys.filter(k=>value[k]!==undefined).map(k=>[k,value[k]]));
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const number=value=>Number.isFinite(value)&&value>=0;
const integer=value=>Number.isSafeInteger(value)&&value>=0;
const fail=message=>{throw Error((localize("world-transfer.world-file") + " ")+message);};
const validGiftStep=step=>object(step)&&typeof step.item==='string'&&typeof step.actorId==='string';
function validLedgerEntry(entry){
 if(!object(entry)||!number(entry.at))return false;
 if(entry.kind==='auction'||entry.kind==='deposit')return typeof entry.item==='string';
 if(entry.kind==='recruitment')return integer(entry.amount)&&integer(entry.level)&&typeof entry.actorId==='string'&&typeof entry.actorName==='string'&&
  (entry.replacedId==null||typeof entry.replacedId==='string')&&(entry.replacedName==null||typeof entry.replacedName==='string')&&
  (entry.recruiterId==null||typeof entry.recruiterId==='string'&&typeof entry.recruiterName==='string'&&
   number(entry.bankContribution)&&number(entry.playerContribution)&&entry.amount===entry.bankContribution+entry.playerContribution);
 if(entry.kind==='inheritance')return integer(entry.amount)&&integer(entry.bankShare)&&
  (entry.bankShare===Math.floor(entry.amount/2)||entry.bankShare===entry.amount)&&
  typeof entry.actorName==='string'&&typeof entry.actorId==='string'&&Array.isArray(entry.transfers)&&entry.transfers.every(validGiftStep);
 if(entry.kind==='gift')return validGiftStep(entry)&&(entry.amount==null||number(entry.amount));
 if(entry.kind==='giftChain')return typeof entry.item==='string'&&
  (entry.manual==null||typeof entry.manual==='boolean')&&Array.isArray(entry.transfers)&&
  (entry.sourceEpic==null||ITEMS[entry.sourceEpic]?.epic===true)&&
  entry.transfers.every(validGiftStep)&&!(entry.liquidation&&entry.listing)&&
  (entry.liquidation==null||validGiftStep(entry.liquidation)&&number(entry.liquidation.amount))&&
  (entry.listing==null||validGiftStep(entry.listing)&&typeof entry.listing.offered==='boolean');
 return entry.kind==='dividend'&&['share','amount','balance'].every(k=>number(entry[k]))&&
  Array.isArray(entry.members)&&entry.members.every(a=>object(a)&&typeof a.id==='string'&&typeof a.name==='string');
}
function validLedger(ledger){
 return object(ledger)&&['startedAt','openingGold','tax','auction','paid'].every(k=>number(ledger[k]))&&
  ['openingBank','bankIncome','recruitmentPaid','inheritance','event'].every(k=>ledger[k]==null||integer(ledger[k]))&&
  Array.isArray(ledger.entries)&&ledger.entries.every(validLedgerEntry);
}
export function exportWorld(sim,{chosen=true,language,now=new Date().toISOString()}={}){
 const world={...pick(sim,WORLD_PROGRESS),walletVersion:WALLET_VERSION,randomState:sim.randomSource.snapshot(),issuedBotNames:[...sim.issuedBotNames]};
 world.actors=sim.allActors.map(a=>({...pick(a,ACTOR_PROGRESS),...compactInventory(a),townId:closestTown(MAPS,a.mapId)}));
 world.eventProgress={spiderCycle:sim.spiderEvent.cycle,cryptCycle:sim.cryptEvent.cycle,castleCycle:sim.castleEvent.cycle,ashesUnlocked:!!sim.castleEvent.ashesUnlocked,tournamentCycle:sim.tournament.cycle,tournamentHistory:sim.tournament.history||[],lateEvents:lateEventsProgress(sim),dungeonRecord:sim.dungeons?.record??null,dungeonFirstClears:sim.dungeons?.firstClears??{}};
 return structuredClone({format:TRANSFER_FORMAT,formatVersion:TRANSFER_VERSION,gameVersion:GAME_VERSION,createdAt:now,chosen:!!chosen,
  ...(isLanguage(language)&&{language}),world});
}
export function inspectWorldTransfer(file){
 if(!object(file)||file.format!==TRANSFER_FORMAT||file.formatVersion!==TRANSFER_VERSION)fail(localize("world-transfer.a-full-world-export-from-the"));
 const w=file.world;if(!object(w)||!number(w.time)||!Array.isArray(w.actors)||!w.actors.length||!Array.isArray(w.clans)||!Array.isArray(w.market)||!Array.isArray(w.epicHistory))fail(localize("world-transfer.incomplete-world-data"));
 if(w.mobs!==undefined||w.projectiles!==undefined||w.spiderEvent!==undefined)fail(localize("world-transfer.this-format-transfers-progress-and-restarts"));
 if(w.worldSettings!=null&&!validWorldSettings(w.worldSettings))fail(localize("world-transfer.invalid-world-settings"));
 if(w.clanGoldBankOnly!=null&&typeof w.clanGoldBankOnly!=='boolean')fail(localize("world-transfer.invalid-clan-income-mode"));
 if(w.walletVersion!=null&&!integer(w.walletVersion))fail(localize("world-transfer.invalid-wallet-version"));
 if(w.worldJournal!=null&&!validWorldJournal(w.worldJournal))fail(localize("world-transfer.invalid-world-journal"));
 if(w.epicInheritance!=null&&!validEpicInheritance(w.epicInheritance))fail(localize("world-transfer.invalid-epic-inheritance-log"));
 if(w.marketExpiryCheckAt!=null&&!number(w.marketExpiryCheckAt))fail(localize("world-transfer.invalid-listing-check-time"));
 if((w.marketCleanupAt!=null&&!number(w.marketCleanupAt))||(w.marketCleanupAt===null&&w.market.length&&w.worldSettings?.mode!=='rebirth'&&!w.worldSettings?.aging))fail(localize("world-transfer.invalid-global-market-state"));
 if(w.randomState!=null&&!validRandomState(w.randomState)||w.issuedBotNames!=null&&(!Array.isArray(w.issuedBotNames)||w.issuedBotNames.some(name=>typeof name!=='string')))fail(localize("world-transfer.invalid-world-generation-data"));
 if(w.alliances!=null&&!validAlliances(w.alliances))fail(localize("world-transfer.invalid-alliance-data"));
 if(!integer(w.retiredBots??0)||w.agingCheckAt!=null&&!number(w.agingCheckAt))fail(localize("world-transfer.invalid-aging-data"));
 if(!integer(w.botDeaths??0)||w.pendingRebirths!=null&&!Array.isArray(w.pendingRebirths))fail(localize("world-transfer.invalid-death-records"));
 for(const k of ['nextBot','nextClan','nextListing','nextItem','nextEpicRecord'])if(!integer(w[k]))fail((localize("world-transfer.invalid-counter") + " ")+k);
 if(!integer(w.nextMaxLevelOrder??0))fail(localize("world-transfer.invalid-level-150-achievement-order"));
 if(!number(w.spawnAt)||!object(w.eventProgress))fail(localize("world-transfer.invalid-world-timers"));
 for(const key of ['spiderCycle','cryptCycle','castleCycle','tournamentCycle'])if(!integer(w.eventProgress[key]??0))fail(localize("world-transfer.invalid-event-number"));
 if(!validTournamentHistory(w.eventProgress.tournamentHistory))fail(localize("world-transfer.invalid-tournament-history"));
 if(w.eventProgress.dungeonRecord!=null&&!validDungeonRecord(w.eventProgress.dungeonRecord))fail(localize("world-transfer.invalid-dungeon-record"));
 if(w.eventProgress.dungeonFirstClears!=null&&!validDungeonFirstClears(w.eventProgress.dungeonFirstClears))fail(localize("world-transfer.invalid-dungeon-clear-history"));
 const late=w.eventProgress.lateEvents;
 if(late!=null&&(!object(late)||!integer(late.completedTournaments)||!integer(late.nextEvent)||
    late.nextEvent>=LATE_EVENTS.length||!integer(late.run)||late.lastTournament!=null&&!integer(late.lastTournament)||
    late.lastResult!=null&&(!object(late.lastResult)||!LATE_EVENTS.some(e=>e.id===late.lastResult.kind)||
      !Array.isArray(late.lastResult.scores)||late.lastResult.scores.some(row=>!object(row)||!number(row.damage)))))
  fail(localize("world-transfer.invalid-late-event-cycle-progress"));
 const ids=new Set(),clans=new Set();let players=0;
 for(const c of w.clans){
  if(!object(c)||!integer(c.id)||clans.has(c.id)||typeof c.name!=='string')fail(localize("world-transfer.invalid-clan-data"));
  if(c.bank!=null&&!integer(c.bank))fail((localize("world-transfer.invalid-clan-bank") + " ")+c.name);
  if(c.ledger!=null&&!validLedger(c.ledger))fail((localize("world-transfer.invalid-clan-ledger-data") + " ")+c.name);
  clans.add(c.id);
 }
 for(const a of w.actors){
  if(!object(a)||typeof a.id!=='string'||!a.id||ids.has(a.id)||!CLASSES[a.type]||!MAPS[a.townId]?.city)fail(localize("world-transfer.invalid-character-or-town"));ids.add(a.id);
  if(a.dungeonFloor!=null&&(!integer(a.dungeonFloor)||a.dungeonFloor<1))fail(localize("world-transfer.invalid-dungeon-floor"));
  if(a.dungeonAttempts!=null&&!validDungeonAttempts(a.dungeonAttempts))fail(localize("world-transfer.invalid-dungeon-attempt-counts"));
  if(a.dungeonUpgrades!=null&&!validDungeonUpgrades(a.dungeonUpgrades))fail(localize("world-transfer.invalid-dungeon-upgrade-ranks"));
  if(a.puppetXpRemainder!=null&&(!number(a.puppetXpRemainder)||a.puppetXpRemainder>=100))fail(localize("world-transfer.invalid-puppet-xp-remainder"));
  const defeat=a.pendingSongDeath;
  if(defeat!=null&&(!a.isPlayer||!object(defeat)||!MAPS[defeat.mapId]||!number(defeat.at)||defeat.at>w.time||
     typeof defeat.killerId!=='string'||typeof defeat.killerIsMob!=='boolean'||!integer(defeat.killerLevel)||
     !number(defeat.killerCreatedAt)||!(defeat.killerIsMob?MOB_TYPES:CLASSES)[defeat.killerType]||
     defeat.killerClanId!=null&&!integer(defeat.killerClanId)))fail(localize("world-transfer.invalid-song-of-resurrection-state"));
  if(a.awaitingClass!=null&&typeof a.awaitingClass!=='boolean'||a.eliminated!=null&&typeof a.eliminated!=='boolean')fail(localize("world-transfer.invalid-hero-state"));
  if(a.awaitingClass&&(!a.isPlayer||w.worldSettings?.mode!=='rebirth')||a.eliminated&&(!a.isPlayer||w.worldSettings?.mode!=='throne'))fail(localize("world-transfer.invalid-hero-death-mode"));
  if(a.isPlayer){players++;if(a.id!=='player')fail(localize("world-transfer.invalid-hero-id"));}else if(a.id==='player')fail(localize("world-transfer.the-hero-is-not-marked-as"));
  if(!integer(a.level)||a.level<1||!number(a.xp)||!number(a.coins)||!number(a.auctionBank)||!object(a.inventory)||!object(a.gearInstances)||!object(a.equipment)||!object(a.skills)||!object(a.traits))fail((localize("world-transfer.invalid-character-progress") + " ")+a.id);
  if(a.clanId!=null&&!clans.has(a.clanId))fail((localize("world-transfer.the-character-s-clan-was-not") + " ")+a.id);
  if(a.retireAt!=null&&(!number(a.retireAt)||a.isPlayer)||a.levelReachedAt!=null&&!number(a.levelReachedAt))fail((localize("world-transfer.invalid-character-time") + " ")+a.id);
  if(a.clanHistory!=null&&!validClanHistory(a.clanHistory))fail((localize("world-transfer.invalid-clan-history") + " ")+a.id);
  if(a.clanOfficerId!=null&&(!integer(a.clanOfficerId)||a.clanOfficerId!==a.clanId))fail((localize("world-transfer.invalid-officer-rank") + " ")+a.id);
  if(a.clanEpicRewards!=null&&(!object(a.clanEpicRewards)||Object.entries(a.clanEpicRewards).some(([id,clan])=>!ITEMS[id]?.epic||!epicCopies(a,id)||!integer(clan)||clan!==a.clanId)))fail((localize("world-transfer.invalid-clan-reward") + " ")+a.id);
  if(a.clanDisplacedEpics!=null&&(a.isPlayer||!Array.isArray(a.clanDisplacedEpics)||a.clanDisplacedEpics.some(id=>typeof id!=='string')))fail(localize("world-transfer.invalid-epic-transfer-data"));
  if(a.recentlyUnequippedJewelry!=null&&(!a.isPlayer||!object(a.recentlyUnequippedJewelry)||Object.entries(a.recentlyUnequippedJewelry).some(([slot,id])=>!/^(ring[12]|ear[12]|amulet)$/.test(slot)||typeof id!=='string')))fail(localize("world-transfer.invalid-unequipped-jewelry-data"));
  for(const [id,n]of Object.entries(a.inventory))if(!integer(n)||!ITEMS[a.gearInstances[id]?.baseId||id])fail((localize("world-transfer.unknown-item") + " ")+id);
  for(const [id,i]of Object.entries(a.gearInstances))if(!object(i)||!ITEMS[i.baseId]||!integer(i.enchant)||i.marketListingsUsed!=null&&(!integer(i.marketListingsUsed)||i.marketListingsUsed>MARKET_LISTING_LIMIT))fail((localize("world-transfer.invalid-enchantment") + " ")+id);
  for(const id of Object.values(a.equipment))if(id&&(!a.inventory[id]||!ITEMS[a.gearInstances[id]?.baseId||id]))fail((localize("world-transfer.equipped-item-missing") + " ")+id);
  const equipped={};for(const id of Object.values(a.equipment))if(id)equipped[id]=(equipped[id]||0)+1;for(const [id,n]of Object.entries(equipped))if(a.inventory[id]<n)fail((localize("world-transfer.missing-equipped-copies") + " ")+id);
  for(const [id,rank]of Object.entries(a.skills))if(!SKILLS[id]||!integer(rank))fail((localize("world-transfer.unknown-skill") + " ")+id);
  for(const k of ['pvpPoints','clanPvpPoints','clanGoldContributed','deathPain'])if(!number(a[k]??0))fail((localize("world-transfer.invalid-character-statistics") + " ")+a.id);
  if(!integer(a.maxLevelOrder??0)||!number(a.maxLevelAt??0))fail((localize("world-transfer.invalid-level-150-achievement-data") + " ")+a.id);
 }
 if(players!==1)fail(localize("world-transfer.the-file-must-contain-exactly-one"));
 const queuedIds=new Set();
 for(const entry of w.pendingRebirths||[]){
  if(!object(entry)||w.worldSettings?.mode!=='rebirth'||w.worldSettings.rebirthTiming!=='delayed')fail(localize("world-transfer.invalid-rebirth-queue"));
  if(w.worldSettings.rebirthIdentity==='new'){
   if(typeof entry.formerName!=='string'||entry.identity)fail(localize("world-transfer.invalid-departed-bot-record"));
   continue;
  }
  const a=entry.identity;
  if(!object(a)||typeof a.id!=='string'||!a.id||ids.has(a.id)||queuedIds.has(a.id)||!Object.hasOwn(CLASSES,a.type)||
     typeof a.name!=='string'||!a.name||!['male','female'].includes(a.gender)||!object(a.traits)||
     ![1,2,3].includes(a.enchantAI)||typeof a.economyModel!=='string'||!integer(a.generation)||a.retireAt!=null&&!number(a.retireAt)||a.clanHistory!=null&&!validClanHistory(a.clanHistory))fail(localize("world-transfer.invalid-character-in-rebirth-queue"));
  queuedIds.add(a.id);
 }
 for(const c of w.clans)if(!ids.has(c.leader)||!w.actors.some(a=>a.id===c.leader&&a.clanId===c.id))fail((localize("world-transfer.clan-leader-not-found") + " ")+c.name);
 const listings=new Set();for(const lot of w.market){if(!object(lot)||!integer(lot.id)||listings.has(lot.id)||!ids.has(lot.seller)||!ITEMS[lot.instance?.baseId||lot.item]||!number(lot.price)||lot.price<1||!validListingTiming(lot)||lot.instance&&!integer(lot.instance.enchant))fail(localize("world-transfer.invalid-market-listing"));listings.add(lot.id);}
 return{time:w.time,actors:w.actors.length,bots:w.actors.filter(a=>!a.isPlayer).length,clans:w.clans.length,market:w.market.length,createdAt:file.createdAt,gameVersion:file.gameVersion};
}
export function importWorld(file,{clanNames=[]}={}){
 inspectWorldTransfer(file);const data=structuredClone(file),w=data.world,progress=w.eventProgress,s=new Simulation(createTerrain('town'),{bots:0,clanNames});
 const actors=w.actors.map((a,index)=>{
  const base=createActor(a.id,a.type,0,0,!!a.isPlayer),town=MAPS[a.townId],p=s.terrains[a.townId].nearest(700+index%12*140,650+Math.floor(index/12)%12*65);
  const actor={...base,...pick(a,ACTOR_PROGRESS),mapId:a.townId,...p,auto:false,autonomous:false,alive:!(a.awaitingClass||a.eliminated||a.pendingSongDeath),buffs:{},contributors:[],townVisit:(a.townVisit||0)+1,enchantPreparedVisit:-1,backgroundAt:w.time,nextFarmAt:w.time+60,nextPvpAt:w.time+30,activityAt:w.time+180,friendAt:Number.isFinite(a.friendAt)?a.friendAt:w.time+60,clanAt:Number.isFinite(a.clanAt)?a.clanAt:w.time+900,loyaltyAt:Number.isFinite(a.loyaltyAt)?a.loyaltyAt:w.time+3600,painAt:Number.isFinite(a.painAt)?a.painAt:w.time+3600,townArrivedAt:w.time,townUntil:w.time+townStaySeconds(a.traits.urban||1),mode:localize("world-transfer.town-world-imported")};
  const st=stats(actor);
  actor.maxHp=st.maxHp;actor.maxMp=st.maxMp;
  actor.hp=actor.alive?st.maxHp:0;actor.mp=actor.alive?st.maxMp:0;
  if(actor.alive)armImmortal(actor);else actor.mode=actor.awaitingClass?localize("engine.choose-a-new-class"):localize("world-transfer.eliminated-from-throne-battle");
  return actor;
 });
 const spiderEvent={...newSpiderEvent(),cycle:progress.spiderCycle||0,nextAt:w.time+3600},cryptEvent={...newCryptEvent(),cycle:progress.cryptCycle||0},castleEvent={...newCastleEvent(),cycle:progress.castleCycle||0,ashesUnlocked:!!progress.ashesUnlocked},tournament={...newTournament(),cycle:progress.tournamentCycle||0,history:progress.tournamentHistory||[]};
 if(!s.restore({...pick(w,WORLD_PROGRESS),randomState:w.randomState,issuedBotNames:w.issuedBotNames,version:5,rulesPatch:Math.max(78,Number(/^0\.(\d+)/.exec(file.gameVersion||'')?.[1])||0),rulesHotfix:0,paused:true,actors,mobs:[],spiderEvent,cryptEvent,ghostHunt:newGhostHunt(),castleEvent,tournament,dungeons:{record:progress.dungeonRecord,firstClears:progress.dungeonFirstClears},lateEvents:progress.lateEvents&&pick(progress.lateEvents,['completedTournaments','lastTournament','nextEvent','run','lastResult'])}))fail(localize("world-transfer.could-not-restore-the-world"));
 if(s.alliances?.pendingCycle)delete s.alliances.pendingCycle.autoPaused;
 // A pending battlefield resurrection ends when the battlefield is cleared.
 if(s.player.pendingSongDeath){
  s.resolveSongDeath();
  if(!s.player.awaitingClass&&!s.player.eliminated){
   const hero=s.player;
   Object.assign(hero,{alive:true,dead:0,hp:hero.maxHp,mp:hero.maxMp,mode:localize("world-transfer.town-world-imported")});
   armImmortal(hero);
  }
 }
 s.projectiles=[];s.events=[];s.nextClash=0;return{sim:s,chosen:!s.player.awaitingClass&&data.chosen!==false};
}
