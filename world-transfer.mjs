import{validBardServices}from'./bard-service-rules.mjs';
import{validMastery}from'./mastery.mjs';
import{t as localize,isLanguage}from'./language/index.mjs';
import{GAME_VERSION}from'./game-version.mjs';
import{validClanHistory}from'./clan-finance.mjs';
import{validRandomState}from'./world-random.mjs';
import{validAlliances}from'./alliances.mjs';
import{validTournamentHistory}from'./tournament-history.mjs';
import{epicCopies}from'./epic-loot.mjs';
import{validEpicInheritance}from'./epic-history.mjs';
import{validListingTiming,MARKET_LISTING_LIMIT}from'./market-listings.mjs';
import{Simulation,createActor}from'./engine.mjs';
import{MAPS,createTerrain,closestTown}from'./world.mjs';
import{CLASSES,ITEMS,SKILLS,MOB_TYPES,stats,townStaySeconds}from'./rules.mjs';
import{newSpiderEvent}from'./spider-event.mjs';
import{newCryptEvent,newGhostHunt}from'./endgame-event.mjs';
import{newCastleEvent}from'./castle-event.mjs';
import{newTournament}from'./tournament-event.mjs';
import{ARENA_ID}from'./tournament-arena.mjs';
import{currentTournamentMatch,tournamentLocked}from'./tournament-rules.mjs';
import{lateEventsProgress}from'./late-events.mjs';
import{LATE_EVENTS}from'./late-event-policy.mjs';
import{armImmortal}from'./immortal-warrior.mjs';
import{validWorldSettings}from'./world-settings.mjs';
import{validWorldJournal}from'./world-journal.mjs';
import{validDungeonAttempts,validDungeonRecord,validDungeonFirstClears}from'./dungeons.mjs';
import{DUNGEON_PARTY_SIZE,DUNGEON_ROOMS}from'./dungeon-rules.mjs';
import{validDungeonUpgrades}from'./dungeon-upgrades.mjs';
import{validTutorial}from'./tutorial.mjs';
import{CLAN_ENHANCEMENTS,validClanEnhancements}from'./clan-enhancement-rules.mjs';

export const TRANSFER_FORMAT='ashenford-world-transfer',TRANSFER_VERSION=2;
// Fields used to reconstruct worlds from progress-only exports.
const ACTOR_PROGRESS=['id','name','customName','type','gender','isPlayer','createdAt','level','xp','maxLevelAt','maxLevelOrder','coins','auctionBank','inventory','gearInstances','equipment','skills','proficiency','hotbar','traits','economyModel','enchantAI','townVisit','enchantLedger','lastJunkSale','clanId','clanGoldContributed','clanPvpPoints','clanEpicRewards','clanDisplacedEpics','clanTransferPending','recentlyUnequippedJewelry','clanOfficerId','clanJuniorOfficerId','pvpPoints','pvpKills','mobKills','totalKills','kills','deaths','clanDeaths','deathPain','painAt','clanAt','loyaltyAt','friendAt','joinClanEvents','autoTargetMode','safeFarm','restoreMana','awaitingClass','eliminated','clanHistory','levelReachedAt','retireAt','pendingSongDeath','puppetXpRemainder','dungeonFloor','dungeonAttempts','dungeonUpgrades','bardServices','bardAutoWind','bardWindSource','bardAutoRecovery','bardRecoverySource'];
const WORLD_PROGRESS=['mastery','tutorial','walletVersion','time','spawnAt','nextBot','nextClan','nextListing','nextItem','clans','market','clanGoldBankOnly','marketCleanupAt','marketExpiryCheckAt','epicHistory','epicInheritance','epicHistoryStartedAt','nextEpicRecord','nextMaxLevelOrder','townRoamerLimit','worldSettings','worldJournal','botDeaths','pendingRebirths','retiredBots','agingCheckAt','alliances'];
const pick=(value,keys)=>Object.fromEntries(keys.filter(k=>value[k]!==undefined).map(k=>[k,value[k]]));
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const number=value=>Number.isFinite(value)&&value>=0;
const integer=value=>Number.isSafeInteger(value)&&value>=0;
const fail=message=>{throw Error((localize("world-transfer.world-file") + " ")+message);};
const validGiftStep=step=>object(step)&&typeof step.item==='string'&&typeof step.actorId==='string';
function validLedgerEntry(entry){
 if(!object(entry)||!number(entry.at))return false;
 if(entry.kind==='classChange')return ['actorId','actorName','payerId','payerName'].every(k=>typeof entry[k]==='string')&&
  Object.hasOwn(CLASSES,entry.from)&&Object.hasOwn(CLASSES,entry.to)&&
  ['cost','bankContribution','playerContribution','gearCost','skillCost','enchantSpent','attempts','successes','remainder'].every(k=>integer(entry[k]))&&
  entry.cost===entry.bankContribution+entry.playerContribution&&entry.successes<=entry.attempts&&
  entry.cost===entry.gearCost+entry.skillCost+entry.enchantSpent+entry.remainder;
 if(entry.kind==='enhancement')return Object.hasOwn(CLAN_ENHANCEMENTS,entry.id)&&integer(entry.rank)&&entry.rank>0&&integer(entry.cost)&&typeof entry.automatic==='boolean'&&
  (entry.paymentSource==null||entry.paymentSource==='bank'||entry.paymentSource==='player'&&!entry.automatic&&typeof entry.payerId==='string'&&typeof entry.payerName==='string');
 if(entry.kind==='auction'||entry.kind==='deposit')return typeof entry.item==='string';
 if(entry.kind==='juniorAppointment'||entry.kind==='juniorLoyalty')return typeof entry.actorId==='string'&&typeof entry.actorName==='string'&&integer(entry.cost)&&entry.cost>0&&
  (entry.kind==='juniorAppointment'?typeof entry.payerId==='string'&&typeof entry.payerName==='string':typeof entry.stayed==='boolean'&&Number.isSafeInteger(entry.balance));
 if(entry.kind==='recruitment')return integer(entry.amount)&&integer(entry.level)&&typeof entry.actorId==='string'&&typeof entry.actorName==='string'&&
  (entry.replacedId==null||typeof entry.replacedId==='string')&&(entry.replacedName==null||typeof entry.replacedName==='string')&&
  (entry.recruiterId==null||typeof entry.recruiterId==='string'&&typeof entry.recruiterName==='string'&&
   number(entry.bankContribution)&&number(entry.playerContribution)&&entry.amount===entry.bankContribution+entry.playerContribution);
 if(entry.kind==='inheritance')return integer(entry.amount)&&integer(entry.bankShare)&&
  (entry.bankShare===Math.floor(entry.amount/2)||entry.bankShare===entry.amount)&&
  typeof entry.actorName==='string'&&typeof entry.actorId==='string'&&Array.isArray(entry.transfers)&&entry.transfers.every(validGiftStep);
 if(entry.kind==='gift')return validGiftStep(entry)&&(entry.amount==null||number(entry.amount));
 if(entry.kind==='giftChain')return typeof entry.item==='string'&&
  (entry.classChange==null||typeof entry.classChange==='boolean')&&
  (entry.manual==null||typeof entry.manual==='boolean')&&Array.isArray(entry.transfers)&&
  (entry.sourceEpic==null||ITEMS[entry.sourceEpic]?.epic===true)&&
  entry.transfers.every(validGiftStep)&&!(entry.liquidation&&entry.listing)&&
  (entry.liquidation==null||validGiftStep(entry.liquidation)&&number(entry.liquidation.amount))&&
  (entry.listing==null||validGiftStep(entry.listing)&&typeof entry.listing.offered==='boolean'&&
   (entry.listing.discarded==null||typeof entry.listing.discarded==='boolean'));
 return entry.kind==='dividend'&&['share','amount','balance'].every(k=>number(entry[k]))&&
  Array.isArray(entry.members)&&entry.members.every(a=>object(a)&&typeof a.id==='string'&&typeof a.name==='string');
}
function validLedger(ledger){
 return object(ledger)&&['startedAt','openingGold','tax','auction','paid'].every(k=>number(ledger[k]))&&
    (ledger.openingBank==null||Number.isSafeInteger(ledger.openingBank))&&
    ['bankIncome','recruitmentPaid','enhancementsPaid','enhancementsPersonalPaid','juniorOfficerUpkeep','classChangePaid','inheritance','event'].every(k=>ledger[k]==null||integer(ledger[k]))&&
  Array.isArray(ledger.entries)&&ledger.entries.every(validLedgerEntry);
}
export function exportWorld(sim,{chosen=true,language,now=new Date().toISOString(),snapshot=sim.snapshot()}={}){
 const towns=new Map();
 const world={...snapshot,actors:snapshot.actors.map(actor=>{
  if(!towns.has(actor.mapId))towns.set(actor.mapId,closestTown(MAPS,actor.mapId));
  return {...actor,townId:towns.get(actor.mapId)};
 })};
 world.eventProgress={spiderCycle:sim.spiderEvent.cycle,cryptCycle:sim.cryptEvent.cycle,castleCycle:sim.castleEvent.cycle,ashesUnlocked:!!sim.castleEvent.ashesUnlocked,tournamentCycle:sim.tournament.cycle,lateEvents:lateEventsProgress(sim),dungeonRecord:sim.dungeons?.record??null,dungeonFirstClears:sim.dungeons?.firstClears??{}};
 return structuredClone({format:TRANSFER_FORMAT,formatVersion:TRANSFER_VERSION,gameVersion:GAME_VERSION,createdAt:now,chosen:!!chosen,
  ...(isLanguage(language)&&{language}),world});
}
const validPoint=p=>object(p)&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const validMap=id=>typeof id==='string'&&Object.hasOwn(MAPS,id);
const validTraits=traits=>object(traits)&&Object.values(traits).every(number);
const validEventSelection=selection=>selection==null||object(selection)&&
 (selection.scheme==null||typeof selection.scheme==='string')&&
 (selection.pending==null||typeof selection.pending==='boolean')&&
 ['votes','paid','pvpSpent'].every(k=>selection[k]==null||number(selection[k]));
const validEventResult=result=>result==null||object(result)&&
 ['at','until','bossMaxHp','damage'].every(k=>result[k]==null||number(result[k]))&&
 (result.clanId==null||integer(result.clanId))&&
 (result.clanName==null||typeof result.clanName==='string')&&
 (result.actorId==null||typeof result.actorId==='string')&&
 (result.actorName==null||typeof result.actorName==='string')&&
 (result.allianceId==null||typeof result.allianceId==='string')&&
 (result.item==null||typeof result.item==='string'&&Object.hasOwn(ITEMS,result.item))&&
 (result.damageByAlliance==null||Array.isArray(result.damageByAlliance)&&
  result.damageByAlliance.every(group=>object(group)&&typeof group.name==='string'&&number(group.damage)))&&
 validEventSelection(result.selection);
const validLateResult=result=>result==null||object(result)&&LATE_EVENTS.some(e=>e.id===result.kind)&&
 (result.run==null||integer(result.run))&&(result.at==null||number(result.at))&&
 (result.bossMaxHp==null||number(result.bossMaxHp))&&(result.kills==null||integer(result.kills))&&
 (result.clanId==null||integer(result.clanId))&&(result.clanName==null||typeof result.clanName==='string')&&
 (result.recipientId==null||typeof result.recipientId==='string')&&(result.recipientName==null||typeof result.recipientName==='string')&&
 (result.reward==null||typeof result.reward==='string'&&Object.hasOwn(ITEMS,result.reward))&&
 Array.isArray(result.scores)&&result.scores.every(row=>object(row)&&(row.name==null||typeof row.name==='string')&&number(row.damage));
const validLateEvent=late=>late===null||object(late)&&LATE_EVENTS.some(e=>e.id===late.kind)&&
 ['eggs','giantEgg','goldStag','shadowWave','lastClan','shadowKing','ellie'].includes(late.phase)&&
 (late.run==null||integer(late.run))&&
 (late.phase==='eggs'?integer(late.kills):late.kills==null||integer(late.kills))&&
 (late.phase==='shadowWave'?integer(late.remaining):late.remaining==null||integer(late.remaining))&&
 (late.eggEndsAt==null||number(late.eggEndsAt))&&
 (late.bossMaxHp==null||number(late.bossMaxHp))&&
 (late.winnerClanId==null||integer(late.winnerClanId))&&
 (late.damage==null||object(late.damage)&&Object.values(late.damage).every(number))&&
 (late.roster==null||Array.isArray(late.roster)&&late.roster.every(c=>object(c)&&
  integer(c.clanId)&&typeof c.name==='string'&&integer(c.rank)));
const validTournamentReward=reward=>object(reward)&&integer(reward.place)&&integer(reward.clanId)&&
 typeof reward.item==='string'&&Object.hasOwn(ITEMS,reward.item)&&
 (reward.clanName==null||typeof reward.clanName==='string')&&
 (reward.actorId==null||typeof reward.actorId==='string')&&
 (reward.actorName==null||typeof reward.actorName==='string')&&
 validEventSelection(reward.selection);
const validTournamentRound=round=>object(round)&&integer(round.number)&&(round.bye==null||integer(round.bye))&&
 Array.isArray(round.matches)&&round.matches.every(match=>object(match)&&integer(match.left)&&integer(match.right)&&
  (match.winner==null||integer(match.winner))&&
  (match.appearances==null||Array.isArray(match.appearances)&&match.appearances.every(p=>p==null||object(p)&&integer(p.number)&&integer(p.total))));
const validEntityState=a=>validPoint(a)&&typeof a.alive==='boolean'&&number(a.hp)&&number(a.maxHp)&&
 Array.isArray(a.path)&&a.path.every(validPoint)&&Array.isArray(a.contributors)&&
 a.contributors.every(entry=>Array.isArray(entry)&&entry.length===2);
const validProjectiles=(shots,mapAllowed=validMap)=>Array.isArray(shots)&&shots.every(p=>validPoint(p)&&
 typeof p.sourceId==='string'&&typeof p.targetId==='string'&&mapAllowed(p.mapId));
function inspectLiveWorld(w,actorIds){
 const invalid=()=>fail(localize("world-transfer.invalid-live-state"));
 const r=w.runtime;
 if(w.version!==5||!integer(w.rulesPatch)||!validRandomState(w.randomState)||!object(r)||
    typeof r.background!=='boolean'||typeof r.journeys!=='boolean'||!number(r.sharedClock)||
    !integer(r.nextShot)||!integer(r.nextClash)||!integer(r.enchantCursor)||
    !number(r.transferCheckAt)||!number(r.vaultCheckAt)||!number(r.townCrowdsAt)||!Array.isArray(r.townCrowds)||
    !Array.isArray(r.detailMaps)||!r.detailMaps.every(validMap)||
    !Array.isArray(r.clashes)||!r.clashes.every(group=>object(group)&&(!group.field||
      [group.threats,group.duels].every(entries=>Array.isArray(entries)&&entries.every(entry=>Array.isArray(entry)&&entry.length===2))))||
    !validProjectiles(r.projectiles)||r.leaderOrder!=null&&(!validPoint(r.leaderOrder)||!validMap(r.leaderOrder.mapId)||
      !Array.isArray(r.leaderOrder.reached)))invalid();
 if(!w.actors.every(a=>validEntityState(a)&&validMap(a.mapId)&&number(a.mp)&&number(a.maxMp)&&
    object(a.buffs)&&object(a.cooldowns)&&(a.clashIndex==null||integer(a.clashIndex)&&a.clashIndex<r.clashes.length)))invalid();
 const ids=new Set(actorIds);
 if(!Array.isArray(w.mobs))invalid();
 for(const m of w.mobs){
  if(!validEntityState(m)||typeof m.id!=='string'||ids.has(m.id)||!m.isMob||!Object.hasOwn(MOB_TYPES,m.type)||!validMap(m.mapId))invalid();
  ids.add(m.id);
 }
 for(const [event,phases] of [
  [w.spiderEvent,['waiting','wave','boss']],[w.cryptEvent,['waiting','wave','boss']],
  [w.castleEvent,['empty','wave','armed','boss']],[w.tournament,['idle','preparation','roster','countdown','fighting','interval','finished']],
 ]){
  if(!object(event)||!integer(event.cycle)||!phases.includes(event.phase))invalid();
 }
 if(!number(w.spiderEvent.nextAt)||!object(w.spiderEvent.damage)||!object(w.cryptEvent.damage)||!object(w.castleEvent.damage)||
    !validEventResult(w.spiderEvent.result)||!validEventResult(w.cryptEvent.result)||!validEventResult(w.castleEvent.result)||
    !object(w.ghostHunt)||typeof w.ghostHunt.active!=='boolean'||
    !object(w.lateEvents)||!Object.hasOwn(w.lateEvents,'event')||!validLateResult(w.lateEvents.lastResult))invalid();
 if(!validLateEvent(w.lateEvents.event))invalid();
 const tournament=w.tournament;
 if(!Array.isArray(tournament.rounds)||!tournament.rounds.every(validTournamentRound)||!object(tournament.rosters)||!object(tournament.squads)||!number(tournament.elapsed)||
    tournament.rewards!=null&&(!Array.isArray(tournament.rewards)||!tournament.rewards.every(validTournamentReward))||
    tournament.clanIds!=null&&(!Array.isArray(tournament.clanIds)||!tournament.clanIds.every(integer)))invalid();
 if(tournament.phase==='preparation'&&!number(tournament.startsAt))invalid();
 if(tournament.phase==='roster'){
  const ids=tournament.squads[tournament.rosterClanId],hero=w.actors.find(a=>a.isPlayer);
  if(!hero||hero.clanId!==tournament.rosterClanId||!integer(tournament.rosterSize)||tournament.rosterSize<1||
     !Array.isArray(ids)||ids.length<1||ids.length>tournament.rosterSize||new Set(ids).size!==ids.length||
     !ids.includes(hero.id)||!ids.every(id=>w.actors.some(a=>a.id===id&&a.clanId===hero.clanId)))invalid();
 }else if(tournamentLocked(w)){
  const a=tournament.arena;
  if(!Array.isArray(tournament.rounds.at(-1)?.matches)||!currentTournamentMatch(w)||
     !number(tournament.phaseUntil)||!object(a)||!number(a.time)||!integer(a.rngState)||!integer(a.nextShot)||
     !Array.isArray(a.actors)||!a.actors.every(actor=>validEntityState(actor)&&object(actor.cooldowns))||
     !validProjectiles(a.projectiles,id=>id===ARENA_ID))invalid();
 }
 const d=w.dungeons;
 if(!object(d)||!object(d.parties)||!integer(d.nextId))invalid();
 for(const [key,party] of Object.entries(d.parties)){
  if(!object(party)||!integer(party.id)||party.id<1||key!==String(party.id)||!['gathering','active'].includes(party.phase)||
     !Array.isArray(party.members)||!party.members.length||party.members.length>DUNGEON_PARTY_SIZE||
     !party.members.every(id=>typeof id==='string'&&id)||new Set(party.members).size!==party.members.length||
     party.phase==='active'&&(!integer(party.floor)||party.floor<1||!integer(party.room)||!DUNGEON_ROOMS[party.room-1]))invalid();
 }
}
export function inspectWorldTransfer(file){
 if(!object(file)||file.format!==TRANSFER_FORMAT||![1,TRANSFER_VERSION].includes(file.formatVersion))fail(localize("world-transfer.a-full-world-export-from-the"));
 const legacy=file.formatVersion===1;
 const w=file.world;if(!object(w)||!number(w.time)||!Array.isArray(w.actors)||!w.actors.length||!Array.isArray(w.clans)||!Array.isArray(w.market)||!Array.isArray(w.epicHistory))fail(localize("world-transfer.incomplete-world-data"));
 if(legacy&&(w.mobs!==undefined||w.projectiles!==undefined||w.spiderEvent!==undefined))fail(localize("world-transfer.this-format-transfers-progress-and-restarts"));
 if(w.worldSettings!=null&&!validWorldSettings(w.worldSettings))fail(localize("world-transfer.invalid-world-settings"));
 if(w.clanGoldBankOnly!=null&&typeof w.clanGoldBankOnly!=='boolean')fail(localize("world-transfer.invalid-clan-income-mode"));
 if(w.walletVersion!=null&&!integer(w.walletVersion))fail(localize("world-transfer.invalid-wallet-version"));
 if(w.mastery!=null&&!validMastery(w.mastery))fail(localize('mastery.invalid-save'));
 if(w.tutorial!=null&&!validTutorial(w.tutorial))fail(localize("world-transfer.invalid-tutorial-state"));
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
 if(!validTournamentHistory(legacy?w.eventProgress.tournamentHistory:(w.tournament?.history??w.eventProgress.tournamentHistory)))fail(localize("world-transfer.invalid-tournament-history"));
 if(w.eventProgress.dungeonRecord!=null&&!validDungeonRecord(w.eventProgress.dungeonRecord))fail(localize("world-transfer.invalid-dungeon-record"));
 if(w.eventProgress.dungeonFirstClears!=null&&!validDungeonFirstClears(w.eventProgress.dungeonFirstClears))fail(localize("world-transfer.invalid-dungeon-clear-history"));
 const late=w.eventProgress.lateEvents;
 if(late!=null&&(!object(late)||!integer(late.completedTournaments)||!integer(late.nextEvent)||
    late.nextEvent>=LATE_EVENTS.length||!integer(late.run)||late.lastTournament!=null&&!integer(late.lastTournament)||
    !validLateResult(late.lastResult)))
  fail(localize("world-transfer.invalid-late-event-cycle-progress"));
 const ids=new Set(),clans=new Set();let players=0;
 for(const c of w.clans){
  if(!validClanEnhancements(c?.enhancements))fail(localize("world-transfer.invalid-clan-data"));
  if(!object(c)||!integer(c.id)||clans.has(c.id)||typeof c.name!=='string')fail(localize("world-transfer.invalid-clan-data"));
  if(c.recruitmentStage!=null&&![1,2,3].includes(c.recruitmentStage))fail(localize("world-transfer.invalid-clan-data"));
  if(c.bank!=null&&!Number.isSafeInteger(c.bank))fail((localize("world-transfer.invalid-clan-bank") + " ")+c.name);
  if(c.ledger!=null&&!validLedger(c.ledger))fail((localize("world-transfer.invalid-clan-ledger-data") + " ")+c.name);
  clans.add(c.id);
 }
 for(const a of w.actors){
  if(!validBardServices(a?.bardServices)||a?.bardAutoRecovery!=null&&typeof a.bardAutoRecovery!=='boolean'||a?.bardRecoverySource!=null&&!['clan','world'].includes(a.bardRecoverySource)||a?.bardAutoWind!=null&&typeof a.bardAutoWind!=='boolean'||a?.bardWindSource!=null&&!['clan','world'].includes(a.bardWindSource)||a?.journey?.bardTravelRank!=null&&(!integer(a.journey.bardTravelRank)||a.journey.bardTravelRank>30))fail(localize("world-transfer.invalid-character-progress"));

  if(!object(a)||typeof a.id!=='string'||!a.id||ids.has(a.id)||!Object.hasOwn(CLASSES,a.type)||!MAPS[a.townId]?.city)fail(localize("world-transfer.invalid-character-or-town"));ids.add(a.id);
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
  if(!integer(a.level)||a.level<1||!number(a.xp)||!number(a.coins)||!number(a.auctionBank)||!object(a.inventory)||!object(a.gearInstances)||!object(a.equipment)||!object(a.skills)||!validTraits(a.traits))fail((localize("world-transfer.invalid-character-progress") + " ")+a.id);
  if(a.clanId!=null&&!clans.has(a.clanId))fail((localize("world-transfer.the-character-s-clan-was-not") + " ")+a.id);
  if(a.retireAt!=null&&(!number(a.retireAt)||a.isPlayer)||a.levelReachedAt!=null&&!number(a.levelReachedAt))fail((localize("world-transfer.invalid-character-time") + " ")+a.id);
  if(a.clanHistory!=null&&!validClanHistory(a.clanHistory))fail((localize("world-transfer.invalid-clan-history") + " ")+a.id);
  if(a.clanOfficerId!=null&&(!integer(a.clanOfficerId)||a.clanOfficerId!==a.clanId))fail((localize("world-transfer.invalid-officer-rank") + " ")+a.id);
  if(a.clanJuniorOfficerId!=null&&(!integer(a.clanJuniorOfficerId)||a.clanJuniorOfficerId!==a.clanId||a.isPlayer||a.clanOfficerId===a.clanId||w.clans.some(c=>c.leader===a.id)))fail(localize('junior-officers.invalid-save')+' '+a.id);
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
     typeof a.name!=='string'||!a.name||!['male','female'].includes(a.gender)||!validTraits(a.traits)||
     ![1,2,3].includes(a.enchantAI)||typeof a.economyModel!=='string'||!integer(a.generation)||a.retireAt!=null&&!number(a.retireAt)||a.clanHistory!=null&&!validClanHistory(a.clanHistory))fail(localize("world-transfer.invalid-character-in-rebirth-queue"));
  queuedIds.add(a.id);
 }
 for(const c of w.clans)if(!ids.has(c.leader)||!w.actors.some(a=>a.id===c.leader&&a.clanId===c.id))fail((localize("world-transfer.clan-leader-not-found") + " ")+c.name);
 const listings=new Set();for(const lot of w.market){if(!object(lot)||!integer(lot.id)||listings.has(lot.id)||!ids.has(lot.seller)||!ITEMS[lot.instance?.baseId||lot.item]||!number(lot.price)||lot.price<1||!validListingTiming(lot)||lot.instance&&!integer(lot.instance.enchant))fail(localize("world-transfer.invalid-market-listing"));listings.add(lot.id);}
 if(!legacy)inspectLiveWorld(w,ids);
 return{time:w.time,actors:w.actors.length,bots:w.actors.length-1,clans:w.clans.length,market:w.market.length,createdAt:file.createdAt,gameVersion:file.gameVersion,legacy};
}
export function importWorld(file,{clanNames=[]}={}){
 const {legacy}=inspectWorldTransfer(file),data=structuredClone(file),w=data.world;
 if(!legacy){
  const sim=new Simulation(createTerrain('town'),{bots:0,mobs:0,clanNames,worldSettings:w.worldSettings});
  const actors=w.actors.map(({townId,...actor})=>actor);
  if(!sim.restore({...w,tournament:{...w.tournament,history:w.tournament?.history??w.eventProgress.tournamentHistory},actors,paused:true}))fail(localize("world-transfer.could-not-restore-the-world"));
  return {sim,chosen:!sim.player.awaitingClass&&data.chosen!==false};
 }
 const progress=w.eventProgress,s=new Simulation(createTerrain('town'),{bots:0,clanNames});
 const version=/^(\d+)\.(\d+)/.exec(file.gameVersion||'');
 const rulesPatch=Number(version?.[1])>0?93:Math.max(78,Number(version?.[2])||0);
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
 if(!s.restore({...pick(w,WORLD_PROGRESS),randomState:w.randomState,issuedBotNames:w.issuedBotNames,version:5,rulesPatch,rulesHotfix:0,paused:true,actors,mobs:[],spiderEvent,cryptEvent,ghostHunt:newGhostHunt(),castleEvent,tournament,dungeons:{record:progress.dungeonRecord,firstClears:progress.dungeonFirstClears},lateEvents:progress.lateEvents&&pick(progress.lateEvents,['completedTournaments','lastTournament','nextEvent','run','lastResult'])}))fail(localize("world-transfer.could-not-restore-the-world"));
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
