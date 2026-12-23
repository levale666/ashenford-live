import{phoneMode,prepareScreen,phonePreferences,writePreferences}from'./screen-mode.mjs';
import{mountHudLayout}from'./ui-layout.mjs';
import{clanClassManager,clanClassChangePlan,changeClanClass}from'./clan-class-change.mjs';
import{clanClassChangeMarkup}from'./clan-class-change-ui.mjs';
import{mountWeaponPanel,bindSkillDragging}from'./weapon-panel.mjs';
import{bardNpcReason,buyHeroBardService}from'./bard-services.mjs';
import{bardServiceMarkup}from'./bard-service-ui.mjs';
import{clanEnhancementsUnlocked,canManageClanEnhancements,setAutomaticClanEnhancements,buyClanEnhancement}from'./clan-enhancements.mjs';
import{clanEnhancementMarkup}from'./clan-enhancement-ui.mjs';
import{refreshClanDungeonChoices}from'./dungeons.mjs';
import{ensureCurrentClient,showStartupFailure,finishClientLoad}from'./client-startup.mjs';
import{clanAlchemyBonus,heroClanAlchemyOffer,applyHeroClanAlchemy}from'./necromancy.mjs';
import{allianceOptionsMarkup,allianceTabsMarkup}from'./alliance-options-ui.mjs';
import{setDominantAlliances}from'./alliances.mjs';
import{masteryMarkup,masteryTracker}from'./mastery-ui.mjs';
import{masteryPath,masteryAvailable}from'./mastery-catalog.mjs';
import{masteryPin,masteryRead,masteryAlerts,masteryLeadership}from'./mastery.mjs';
import{selectTournamentMember,confirmTournamentRoster,validTournamentRoster}from'./tournament-event.mjs';
import{restLabel}from'./rest-state.mjs';
import{normalizeRecoveryPreferences}from'./recovery-preferences.mjs';
import{t as localize,currentLanguage,isLanguage,rememberLanguage,languageForSave,localeTag,legacyLabel}from'./language/index.mjs';
import{mountLanguageSettings}from'./language/browser.mjs';
import{bindSettingsTabs,mountAbout}from'./settings-ui.mjs';
import{helpTabsMarkup,helpSectionTitle,worldRulesMarkup,clanRulesMarkup}from'./help-guide-ui.mjs';
import{worldLocationEvent,worldLocationEventLabel}from'./world-location-events.mjs';
import{GAME_VERSION}from'./game-version.mjs';
import{renamePlayer,suggestPlayerName}from'./player-customization.mjs';
import{appearanceCacheMaintenance}from'./appearance-cache.mjs';
import{PerformanceMonitor}from'./performance-monitor.mjs';
import{advanceTutorial,markTutorial,updateTutorial}from'./tutorial.mjs';
import{tutorialGuide,tutorialGuidePoint}from'./tutorial-ui.mjs';
import{heroOutOfPlay,throneWorld,populationUsed}from'./world-survival.mjs';
import{leaderAvailable,leaderStatus,leaderCityTravelFlags}from'./leader-mode.mjs';
import{commonMarketClosed}from'./market-cleanup.mjs';
import{MARKET_LISTING_LIMIT,usedMarketListings,marketListingReviewAt}from'./market-listings.mjs';
import{actorHealthColor,mapRelation}from'./map-presentation.mjs';
import{ALLIANCE_BOSS_ORDER,ALLIANCE_LABELS,bossDamageGroups,allianceCycleDecision,pauseAllianceDecision,chooseAllianceCycle,setAllianceOption}from'./alliances.mjs';
import{worldBossHpPerLevel}from'./mob-rules.mjs';
import{lateEventMarkup,lateEventsOverviewMarkup,lateAlert,lateEventPanelState}from'./late-event-ui.mjs';
import{worldCycleBeacon,tournamentNextText}from'./world-cycle-ui.mjs';
import{DUNGEON_TABS,dungeonPanelMarkup,dungeonPanelState,dungeonHud,dungeonExitCountdown,dungeonTrainingMarkup,dungeonRoomChoiceMarkup,dungeonProfileUpgradesMarkup}from'./dungeon-ui.mjs';
import{dungeonGateHit}from'./dungeon-art.mjs';
import{bindDungeonMeter}from'./dungeon-meter-ui.mjs';
import{bindTargetEffectTooltips,targetResourceText}from'./target-hud-ui.mjs';
import{DUNGEON_BOSS,DUNGEON_MAP,DUNGEON_MENTOR,DUNGEON_TOWN,DUNGEON_PARTY_SIZE,sameDungeonInstance}from'./dungeon-rules.mjs';
import{DUNGEON_UPGRADES,learnDungeonUpgrade}from'./dungeon-upgrades.mjs';
import{dungeonWindow,dungeonsEnabled,dungeonPartyOf,dungeonRoomChoice,dungeonFloorStartChoice,chooseDungeonRoom,createHeroDungeon,joinHeroDungeon,editHeroDungeon,leaveHeroDungeon,canLaunchDungeon,launchHeroDungeon,requestDungeonTravel,canExitHeroDungeon,exitHeroDungeon,takeDungeonLeadership,shopDungeonParty}from'./dungeons.mjs';
import{LATE_EVENTS,ELLIE_WOUND,lateEvent}from'./late-event-policy.mjs';
import{exportWorld,inspectWorldTransfer,importWorld}from'./world-transfer.mjs';
import{exportFighterRoster}from'./tournament-sim-roster.mjs';
import{WorldWarp,warpStartReason,WARP_CHECKPOINTS,normalizeWarpCheckpoints}from'./world-warp.mjs';
import{WorldWakeups,frameSeconds}from'./world-loop.mjs';
import{painValue,formatPain,clanPainRanking}from'./pain-ranking.mjs';
import{MAX_LEVEL,MAX_ENCHANT,compareLevelRank}from'./progression-limits.mjs';
import{setText,setHTML,setProperty,setStyle,setAttribute,patchHTML}from'./ui-diff.mjs';
import{TOURNAMENT,TOURNAMENT_FORMATS,tournamentLocked,tournamentActionReason,currentTournamentMatch}from'./tournament-rules.mjs';
import{ARENA_ID,tournamentHeroArena,controlledTournamentArena,setArenaHeroControl}from'./tournament-arena.mjs';
import{tournamentView,tournamentMarkup,tournamentStandingsMarkup}from'./tournament-ui.mjs';
import{inspectionRows,inspectionStatsMarkup,inspectionLevel}from'./inspection-ui.mjs';
import{atlasTravelReason,travelFromAtlas,bossGateStatus}from'./world-atlas.mjs';
import{worldMapMarkup}from'./world-map-art.mjs';
import{epicHistoryMarkup,epicInheritanceMarkup,historicalActor,epicHistoryPage}from'./epic-history-ui.mjs';
import{tournamentHistoryMarkup}from'./tournament-history-ui.mjs';
import{canHireForClan,clanKickReason,playerRecruitmentPlan}from'./clan-recruitment.mjs';
import{bestClanSupport,clanBuffPower,isClanOfficer,isJuniorOfficer}from'./clan-policy.mjs';
import{juniorOfficerPlan}from'./clan-junior-officers.mjs';
import{availableLifeSong}from'./class-abilities.mjs';
import{ENCHANT_AI}from'./bot-enchant.mjs';
import{auctionFunds,WALLET_VERSION}from'./wallet.mjs';
import{clanFunds,clanLedgerMarkup}from'./clan-ledger-ui.mjs';
import{buffTiles,heroEffects,heroEffectRows,effectTiles,effectCaption,bossDamageView,clanChartColor,localClanAllies}from'./ui-presentation.mjs';
import{castleActive,castleLockRemaining}from'./castle-event.mjs';
import{healPower}from'./support.mjs';
import{CITY_DESTINATIONS}from'./city-flight.mjs';
import{TOWN_ROAMER_MIN,TOWN_ROAMERS}from'./town-idle.mjs';
import{ratingExport}from'./rating-export.mjs';
import{createDiagnostics}from'./diagnostics.mjs';
import{storageErrorMessage}from'./world-storage.mjs';
import{entryReason}from'./travel-policy.mjs';
import{heroName,actorDisplayName}from'./hero-appearance.mjs';
import{bossHealthView,localMobCount}from'./event-presentation.mjs';
import{cryptActive,cryptLockRemaining}from'./endgame-event.mjs';
import{pvpTravelReason}from'./travel-policy.mjs';
import{spiderLockRemaining,mobCanRespawn}from'./spider-event.mjs';
import{MAP_COLORS,clashSummary,inSquad,mapActors}from'./map-presentation.mjs';
import{canRest,restRemaining}from'./rest-policy.mjs';
import{assignHotbar,canAssignSkill,HOTBAR_KEYS,marketUpgradeOffer,marketUpgradeOffers}from'./ui-policy.mjs';
import{rewardRates,rewardNotice}from'./rewards.mjs';
import{ECONOMY_MODELS,travelSeconds,pvpChance}from'./bot-policy.mjs';
import{WORLD_MODES,DEFAULT_WORLD_SETTINGS,normalizeWorldSettings,initialWorldPopulation,worldClanCapacity}from'./world-settings.mjs';
import{DISPLAY_LABELS,BUFF_DISPLAY_VERSION,normalizeDisplaySettings,normalizeAutosaveSeconds,normalizeJournalAlerts}from'./display-settings.mjs';
import{ASSIST_RANGE,assistDistance,nearbyAssistTargets}from'./assist-targets.mjs';
import{bindListResize,fitHudDocks}from'./hud-resize.mjs';
import{journalRows,journalEpicCountMarkup}from'./world-journal-ui.mjs';
import{createTerrain,MAPS,distance,closestTown}from'./world.mjs';
import{Simulation,CLASSES,XP_REQUIRED,MOB_XP}from'./engine.mjs';
import{ITEMS,SKILLS,MOB_TYPES,SLOTS,SHOPS,TRAITS,GRADES,GRADE_LEVELS,stats,itemFor,instanceItem,marketItem,gradeForLevel,enchantCost,enchantChance,marketGuidePrice,itemStat,compatibleItem,skillFactor,skillLevel,skillPrice,activeEffects,freeCount,equippedCount,purchaseLimit,formatCombatAmount,isAttackSkill,skillMatches,skillMana,skillCooldown,gearRatingPower,junkSummary,townStaySeconds,setDescription,itemSetDescription}from'./rules.mjs';
import{Renderer,loadImage,buildAtlas,buildCharacterAtlas,sceneryAtlas}from'./renderer.mjs';
import{commonAssetKeys,SceneAssetLoader,sceneAssetKeys}from'./scene-assets.mjs';
import{Soundscape}from'./audio.mjs';
import{icon,itemIcon,skillIcon}from'./icons.mjs';
import{mapCanvasPoint,worldMapAction}from'./map-input.mjs';
await ensureCurrentClient();
const $=id=>document.getElementById(id),canvas=$('scene'),sound=new Soundscape(),keys=new Set(),storageKey='ashenford-world-v3';
let marketPage=0,marketTab='buy',marketCategory='all',worldTab='world',historyTournamentCycle=null,epicTab='awards',epicPage=0,allianceTab='overview';
const worldLocationRosters=new Map();
const dungeonTabKey='ashenford-dungeon-tab';
let dungeonTab='own',pendingDungeonExit=null,pendingDungeonLaunch=null;
try{const saved=localStorage.getItem(dungeonTabKey);if(Object.hasOwn(DUNGEON_TABS,saved))dungeonTab=saved;}catch{}
let assistKind='mobs',assistMapId=null,assistExpandedInCity=false;
let displaySettings=normalizeDisplaySettings(),weaponPanel,uiLayout,phone;
const performanceMonitor=new PerformanceMonitor();
const performanceModeKeys={world:'performance.world',tournament:'performance.tournament',
 background:'performance.background',warp:'performance.warp',pause:'performance.pause'};
let lastPerformancePaint=0;
document.querySelector('.bottom-center').append(document.getElementById('performanceHud'));
try{
 const saved=JSON.parse(localStorage.getItem('ashenford-display-settings'))??{};
 const dungeonPreferences=saved.dungeonPreferences??{expandRosters:localStorage.getItem('ashenford-expand-own-dungeon')==='true'};
 displaySettings=normalizeDisplaySettings({...(phoneMode?phonePreferences(saved,localStorage):saved),dungeonPreferences});
 if(saved.buffDisplayVersion!==BUFF_DISPLAY_VERSION)writePreferences(displaySettings,localStorage);
}catch{}
let heroBuffSignature='';
let tournamentScene=null,preTournamentZoom=1;
let standingsTournament=null,standingsProgress='';
const actorById=id=>sim.scene.allActors.find(a=>a.id===id)||sim.allActors.find(a=>a.id===id);
const canActInArena=arena=>!!arena&&!arena.observedId&&sim.tournament.phase==='fighting';
function tournamentPanel(){panelMode='tournament';panel(localize("app.clan-tournament"),localize("app.pvp-finals"),tournamentMarkup(sim));}
function syncTournamentView(){const scene=sim.scene;if(renderer.sim!==scene){if(scene!==sim&&renderer.sim===sim)preTournamentZoom=renderer.zoom;renderer.sim=scene;renderer.mapId='';renderer.selected=null;selected=null;pendingNpc=null;keys.clear();for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();if(scene!==sim)zoom(phoneMode?1:.65);else zoom(preTournamentZoom);}tournamentScene=scene!==sim;updateTournamentHUD();}
function updateTournamentHUD(){
 const view=tournamentView(sim),locked=tournamentLocked(sim);
 const arena=tournamentHeroArena(sim),controlled=!!arena&&arena.player===arena.hero;
 $('game').classList.toggle('tournament-view',locked);
 $('game').classList.toggle('tournament-hero-control',controlled);
 setProperty($('tournamentHUD'),'hidden',!locked);
 setProperty($('tournamentControls'),'hidden',!arena);
 setAttribute($('tournamentAuto'),'aria-pressed',String(controlled));
 setProperty($('tournamentLeader'),'hidden',!controlled);
 setProperty($('tournamentLeader'),'disabled',!!arena?.observedId);
 setAttribute($('tournamentLeader'),'aria-pressed',String(controlled&&!!arena.hero.leaderMode));
 const tournament=sim.tournament,stage=tournament?.rounds.at(-1)?.stage;
 const showStandings=locked&&(stage==='qualification'||stage==='playoff');
 setProperty($('tournamentStandings'),'hidden',!showStandings);
 if(showStandings){
  const progress=[tournament.rounds.length,tournament.matchIndex,tournament.phase==='interval'].join('/');
  if(standingsTournament!==tournament||standingsProgress!==progress){
   setHTML($('tournamentStandingsBody'),tournamentStandingsMarkup(sim,{compact:true}));
   standingsTournament=tournament;standingsProgress=progress;
  }
 }
 if(locked&&view.teams.length){
  const [left,right]=view.teams,total=left.alive+right.alive;
  setText($('tournamentInfo'),[view.format,view.label].filter(Boolean).join(' · '));
  setText($('tournamentStage'),view.stage);
  for(const [side,team] of [['Left',left],['Right',right]]){
   setText($('tournament'+side+'Name'),team.name);
   setText($('tournament'+side+'Count'),team.alive+' / '+team.total);
  }
  setStyle($('tournamentBalanceFill'),'width',(total?100*left.alive/total:50)+'%');
  setAttribute($('tournamentBalance'),'aria-label',view.detail);
 }
 setProperty($('tournamentWinner'),'hidden',!view?.winner);
 if(view?.winner)setText($('tournamentWinnerName'),view.winner);
 setProperty($('tournamentCountdown'),'hidden',!view?.countdown);
 if(view?.countdown){setText($('tournamentCountdownValue'),view.countdown);setText($('tournamentCountdownLabel'),locked?localize("app.before-the-fight"):localize("app.until-the-tournament"));}
 for(const id of ['joinClanEvents','autoPve','autoPvp','safeFarm','restoreMana','autonomy'])setProperty($(id),'disabled',locked);
 setText($('stopObserve'),locked&&!controlled?localize("app.overview"):sim.player.eliminated?localize("app.another-traveler"):localize("app.return-to-your-hero"));
}
$('tournamentInfo').onclick=tournamentPanel;
function toggleTournamentHero(){
 const arena=tournamentHeroArena(sim);
 if(!arena||!setArenaHeroControl(arena,arena.player!==arena.hero))return;
 selected=renderer.selected=null;
 keys.clear();canvas.focus({preventScroll:true});
 updateUI();save();
}
$('tournamentAuto').onclick=toggleTournamentHero;
$('tournamentLeader').onclick=()=>{
 const arena=controlledTournamentArena(sim);
 if(!arena||arena.observedId)return;
 arena.hero.leaderMode=!arena.hero.leaderMode;
 if(arena.hero.leaderMode)masteryLeadership(sim,arena.hero,arena.allActors);
 canvas.focus({preventScroll:true});updateUI();save();
};
let expandOwnClan=false;try{expandOwnClan=localStorage.getItem('ashenford-expand-own-clan')==='true';}catch{}
const alliesKey=phoneMode?'ashenford-phone-allies-collapsed':'ashenford-allies-collapsed';
let alliesCollapsed=true;try{alliesCollapsed=localStorage.getItem(alliesKey)!=='false';}catch{}
let inspectTab='equipment',inspectionReturn=null,enchantFeedback=null,clanAction=null,skillToAssign='';
let extraSlotsOpen;try{const saved=localStorage.getItem('ashenford-extra-hotbar');if(saved!==null)extraSlotsOpen=saved==='true';}catch{}
let clanLedgerId=null,clanLedgerPage=0,clanLedgerReturn=null,clanLedgerLegacy=false;
let ratingReturn=null,mapSelectedActor=null,pendingGender=null;
function captureRatingReturn(inspectedId){
 const dialog=$('panelBody'),top=dialog.getBoundingClientRect().top,row=[...$('panelBody').querySelectorAll('[data-rating-actor]')].find(el=>el.getBoundingClientRect().bottom>top+15);
 ratingReturn={kind:ratingKind,scroll:dialog.scrollTop,anchorId:row?.dataset.ratingActor,offset:row?row.getBoundingClientRect().top-top:0,inspectedId};
}
function returnToRatings(){
 const saved=ratingReturn;if(!saved)return;ratingReturn=null;ratingKind=saved.kind;ratings();const dialog=$('panelBody');dialog.scrollTop=saved.scroll;
 const row=[...$('panelBody').querySelectorAll('[data-rating-actor]')].find(el=>el.dataset.ratingActor===saved.anchorId);
 if(row)dialog.scrollTop+=row.getBoundingClientRect().top-dialog.getBoundingClientRect().top-saved.offset;
 const inspected=[...$('panelBody').querySelectorAll('[data-do="inspect"]')].find(b=>b.dataset.value===saved.inspectedId);inspected?.focus({preventScroll:true});
}
function updateAllies(viewer=sim.viewActor,observing=viewer!==sim.player){
 if(!displaySettings.showParty||tournamentLocked(sim))return;
 const squad=observing&&viewer.clash;
 const dungeon=viewer.mapId===DUNGEON_MAP;
 const allies=localClanAllies(sim,viewer).filter(ally=>!squad||inSquad(viewer,ally));
 setText($('alliesTitle'),(dungeon?localize("app.party-in-the-room"):squad?localize("app.party-in-the-area"):localize("app.allies-in-the-area"))+' · '+allies.length);
 const flagged=MAPS[viewer.mapId]?.city?allies.filter(ally=>ally.alive&&restRemaining(ally,sim.time)>0).length:0;
 setProperty($('alliesFlagCount'),'hidden',flagged===0);
 if(flagged)setText($('alliesFlagCount'),'('+flagged+')');
 $('alliesHud').dataset.collapsed=String(alliesCollapsed);setAttribute($('toggleAllies'),'aria-expanded',String(!alliesCollapsed));setText($('alliesArrow'),alliesCollapsed?'▸':'▾');setProperty($('alliesList'),'hidden',alliesCollapsed);
 if(alliesCollapsed)return;
 const html=allies.length?allies.map(a=>'<button class="local-ally" data-ally="'+esc(a.id)+'"><strong>'+esc(actorDisplayName(a))+'<span>'+esc(heroName(a))+' · '+a.level+(" " + localize("app.lv") + "</span></strong><span class=\"local-ally-status\">")+(a.alive?'HP '+Math.ceil(a.hp)+' / '+a.maxHp:localize("app.unconscious"))+'</span><span class="ally-bar"><i style="width:'+Math.max(0,100*a.hp/a.maxHp)+'%"></i></span><span class="ally-bar mana"><i style="width:'+Math.max(0,100*a.mp/stats(a).maxMp)+'%"></i></span></button>').join(''):'<p class="allies-empty">'+(squad?localize("app.no-other-party-members-here-yet"):viewer.clanId?localize("app.no-clanmates-here-yet"):observing?localize("app.unaffiliated-character"):localize("app.you-haven-t-joined-a-clan"))+'</p>';
 setHTML($('alliesList'),html);
}
$('alliesList').onclick=e=>{const b=e.target.closest('[data-ally]');if(b){const a=sim.allActors.find(a=>a.id===b.dataset.ally);if(a)inspect(a);}};
bindListResize($('resizeAllies'),$('alliesList'),'ashenford-allies-height');
bindListResize($('resizeAssist'),$('assistRows'),'ashenford-assist-height');
if(!phoneMode)fitHudDocks($('game'));
const updateDungeonMeter=bindDungeonMeter($('dungeonMeter'),$('game'),$('assistHud'));
const targetEffects=bindTargetEffectTooltips($('targetBuffs'));
let targetHudClosed=false;
function updateClashStatus(){const label=tournamentLocked(sim)?'':leaderStatus(sim,sim.viewActor)||clashSummary(sim,sim.viewActor);setProperty($('clashStatus'),'hidden',!label);setText($('clashStatus'),label);}
function updateSpiderEntryStatus(){
 const castle=castleLockRemaining(sim,sim.player),crypt=cryptLockRemaining(sim,sim.player),left=castle||crypt||spiderLockRemaining(sim,sim.player);
 const name=castle?localize("app.bride-s-castle"):crypt?localize("app.crypt"):localize("app.spider-lair");
 $('game').classList.toggle('has-spider-lock',!!left);
 setProperty($('spiderEntryStatus'),'hidden',!left);
 setText($('spiderEntryStatus'),left?name+(" " + localize("app.entrance-closed-for-another") + " ")+duration(left):'');
}
let maintainAppearanceCache;
let sim,renderer,ready=false,selected=null,pendingNpc=null,last=0,uiTime=0,lastAutosaveAt=0,chosen=false,panelMode='',eventKind='spiders',panelActor=null,shopKind='',shopGrade=0,shopFilter='own',shopCategory='all',bagCategory='all',skillFilter='own',ratingKind='level',toastTimer;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(label,act,data='',disabled=false,reason='')=>`<button data-do="${act}" data-value="${esc(data)}" ${disabled?'disabled':''} ${reason?'title="'+esc(reason)+'"':''}>${esc(label)}</button>`;
const row=(title,detail,actions='')=>`<div class="row" ${/data-do="inspect" data-value="([^"]+)"/.test(actions)?'data-ui-key="actor-'+actions.match(/data-do="inspect" data-value="([^"]+)"/)[1]+'"':''}><div><strong>${esc(title)}</strong><small>${esc(detail)}</small></div>${actions}</div>`;
function toast(s,tone=''){$('toast').dataset.tone=tone;$('toast').textContent=s;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),3500);}
let worldStorage;
const diagnostics=createDiagnostics();
const worldWakeups=new WorldWakeups(tick);
let worldOwned=false,pageLeaving=false,pageFrozen=false;
let lastHidden=document.hidden;
let lastSaveError='',lastFallbackCode='',saveStatus={backend:null,lastSuccess:null};
function diagnose(operation,error,extra={}){return diagnostics.record(operation,error,{version:GAME_VERSION,worldSeconds:sim?.time,map:sim?.player?.mapId,actors:sim?.allActors.length,mobs:sim?.allMobs.length,...extra});}
function downloadFile(text,name,type='application/json'){const url=URL.createObjectURL(new Blob([text],{type})),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
window.addEventListener('error',e=>{const entry=diagnose('runtime',e.error||new Error(e.message),{file:e.filename,line:e.lineno,column:e.colno});toast(localize("app.game-error")+entry.id+' · '+entry.name+']: '+entry.message+(" " + localize("app.world-download-diagnostics")));});
window.addEventListener('unhandledrejection',e=>{const entry=diagnose('promise',e.reason);toast(localize("app.error")+entry.id+' · '+entry.name+']: '+entry.message+(" " + localize("app.world-download-diagnostics")));});
function save({announce=false,language=currentLanguage()}={}){
 if(!ready||worldBusy)return;
 const started=lastAutosaveAt=performance.now();
 try{
  const worldSeconds=sim.time,snapshot=warper?.active?warper.snapshot():sim.snapshot();
  return worldStorage.save({...snapshot,chosen,language}).then(result=>{
   saveStatus={...result,lastSuccess:new Date().toISOString(),worldSeconds,elapsedMs:performance.now()-started};
   lastSaveError='';
   if(result.fallbackReason&&lastFallbackCode!==result.fallbackReason.name){
    diagnose('save-fallback',result.fallbackReason);lastFallbackCode=result.fallbackReason.name;
   }
   if(announce)toast(localize("app.world-saved"));
   return true;
  },error=>{saveFailed(error);return false;});
 }catch(e){saveFailed(e);return false;}
}
async function saveWorldLanguage(language){
 if(!ready||worldBusy||warper?.active)return false;
 const saved=save({language});
 worldBusy=true;keys.clear();updateWorldWakeups();
 if(await saved)return true;
 last=performance.now();worldBusy=false;updateWorldWakeups();
 return false;
}
function autosaveIfDue(now){if(now-lastAutosaveAt>=displaySettings.autosaveSeconds*1000)save();}
function saveFailed(e){const message=storageErrorMessage(e);console.warn('World save failed',e);if(message!==lastSaveError){const entry=diagnose('save',e,{lastSuccess:saveStatus.lastSuccess,backend:saveStatus.backend});toast(localize("app.save")+entry.id+' · '+entry.name+']: '+message+(" " + localize("app.world-download-diagnostics")));}lastSaveError=message;}
function open(id){keys.clear();$(id).showModal();}function close(dialog){if(dialog.id==='panelDialog'){finishMasteryPanel();ratingReturn=null;inspectionReturn=null;clanLedgerReturn=null;clanAction=null;skillToAssign='';}dialog.close();canvas.focus({preventScroll:true});save();}
function applyDisplaySettings(){
 if(sim){
  sim.journalAlerts=displaySettings.journalAlerts;masteryAlerts(sim,displaySettings.journalAlerts);
  sim.pauseBeforeEvent=displaySettings.pauseBeforeEvent;
  sim.dungeonPreferences=displaySettings.dungeonPreferences;
  sim.recoveryPreferences=displaySettings.recoveryPreferences;
  sim.askLeaderTravel=displaySettings.confirmFlaggedLeaderTravel?askLeaderTravel:null;
 }
 const compact=compactHero(),label=compact?localize("app.expand-character-panel"):localize("app.collapse-character-panel");
 setProperty($('masteryButton'),'hidden',!displaySettings.showMastery);
 setProperty($('heroPanel'),'hidden',!displaySettings.showHero);
 setProperty($('performanceHud'),'hidden',!displaySettings.showPerformance);
 setProperty($('alliesHud'),'hidden',!displaySettings.showParty);
 setProperty($('worldJournalHud'),'hidden',!displaySettings.showJournal);
 setProperty($('mapHud'),'hidden',!displaySettings.showMap);
 setAttribute($('heroPanel'),'data-mode',displaySettings.heroPanelMode);
 setAttribute($('heroPanel'),'data-compact',String(compact));
 setAttribute($('toggleHeroPanel'),'aria-expanded',String(!compact));
 setAttribute($('toggleHeroPanel'),'aria-label',label);
 setAttribute($('toggleHeroPanel'),'title',label);
 setText($('toggleHeroPanel'),compact?'+':'−');
 const compactMap=displaySettings.compactMap,mapLabel=compactMap?localize("app.expand-minimap"):localize("app.collapse-minimap");
 setAttribute($('mapHud'),'data-compact',String(compactMap));
 $('game').classList.toggle('minimap-compact',compactMap);
 setProperty($('mapPreview'),'hidden',compactMap);
 setAttribute($('toggleMinimap'),'aria-expanded',String(!compactMap));
 setAttribute($('toggleMinimap'),'aria-label',mapLabel);
 setAttribute($('toggleMinimap'),'title',mapLabel);
 setText($('toggleMinimap'),compactMap?'+':'−');
 if(renderer)renderer.displaySettings=displaySettings;
 uiLayout?.refresh({measure:true});
}
const compactHero=()=>!phoneMode&&displaySettings.heroPanelMode==='standard'&&displaySettings.compactHero;
function storeDisplaySettings(){
 applyDisplaySettings();
 try{writePreferences(displaySettings,localStorage);}catch(error){diagnose('ui-preference',error);}
 updateUI();
}
function syncJournalAlertFields(){
 const alerts=displaySettings.journalAlerts;
 for(const input of $('journalAlertSettings').querySelectorAll('input')){
  if(input.type==='checkbox')input.checked=alerts[input.name];
  else input.value=alerts[input.name]??sim.player.level;
 }
 $('journalKeyClassSettings').disabled=!alerts.keyDeparture;
}
function openDisplaySettings(){
 for(const input of $('appearanceSettings').querySelectorAll('input'))input.checked=displaySettings[input.name];
  for(const input of $('panelsSettings').querySelectorAll('input[name]'))input.checked=displaySettings[input.name];
 $('customizationSettings').querySelector('[name="simplifiedCharacters"]').checked=displaySettings.simplifiedCharacters;
 $('playerNameInput').value=actorDisplayName(sim.player);
 $('playerNameStatus').textContent='';
 for(const input of $('dungeonSettings').querySelectorAll('input'))input.checked=displaySettings.dungeonPreferences[input.name];
 for(const input of $('recoverySettings').querySelectorAll('input')){
  if(input.type==='checkbox')input.checked=displaySettings.recoveryPreferences.optimal;
  else input.value=displaySettings.recoveryPreferences[input.name];
 }
 $('heroPanelMode').value=displaySettings.heroPanelMode;
 $('heroPanelMode').disabled=!displaySettings.showHero;
 $('autosaveSeconds').value=displaySettings.autosaveSeconds;
 $('pauseBeforeEvent').checked=displaySettings.pauseBeforeEvent;
 $('confirmFlaggedLeaderTravel').checked=displaySettings.confirmFlaggedLeaderTravel;
 $('tournamentHeroInfluence').checked=sim.worldSettings.tournamentHeroInfluence;
 $('enableTutorial').checked=sim.tutorial.enabled;
 $('editHudLayout').checked=uiLayout?.editing||false;
 $('showMastery').checked=displaySettings.showMastery;
 $('showMasteryTracker').checked=displaySettings.showMasteryTracker;
 syncJournalAlertFields();
  const date=new Date(saveStatus.lastSuccess),time=Number.isNaN(date.getTime())?saveStatus.lastSuccess:date.toLocaleString(localeTag());
  const saved=saveStatus.lastSuccess?localize('interface.settings.last-save',{time,world:worldClock(saveStatus.worldSeconds)}):localize('app.waiting-for-first-save');
  setText($('settingsSaveStatus'),saved+' '+localize('interface.settings.errors',{count:diagnostics.errors.length}));
 open('displaySettingsDialog');
}
bindSettingsTabs($('settingsTabs'));
$('recoverySettings').onchange=event=>{
 const input=event.target;if(!input.matches('input'))return;
 displaySettings.recoveryPreferences=normalizeRecoveryPreferences({...displaySettings.recoveryPreferences,
  [input.name]:input.type==='checkbox'?input.checked:input.valueAsNumber});
 if(input.type!=='checkbox')input.value=displaySettings.recoveryPreferences[input.name];
 const a=sim.player;
 if(['health','mana','safeFarm','optimal'].includes(a.restReason)){a.resting=false;a.restReason='';a.manaRestGoal=null;}
 a.think=0;storeDisplaySettings();save();updateUI();
};
mountLanguageSettings($('languageSettings'),saveWorldLanguage);
mountAbout($('aboutSettings'));
$('displayLabelSettings').insertAdjacentHTML('beforeend',Object.entries(DISPLAY_LABELS).map(([key,label])=>'<label><input type="checkbox" name="'+key+'"> '+label+'</label>').join(''));
$('displayLabelSettings').insertAdjacentHTML('beforeend','<p class="muted">'+localize('display-settings.tournament-levels-only-hint')+'</p>');
$('appearanceSettings').onchange=e=>{
 const input=e.target;
 if(input.id==='heroPanelMode')displaySettings.heroPanelMode=input.value;
  else if(input.type==='checkbox'&&Object.hasOwn(displaySettings,input.name))displaySettings[input.name]=input.checked;
  else return;
 if(Object.hasOwn(DISPLAY_LABELS,input.name)&&input.checked&&renderer){
  renderer.names=true;setAttribute($('namesButton'),'aria-pressed','true');
 }
 if(input.name==='showHero')$('heroPanelMode').disabled=!input.checked;
 storeDisplaySettings();
 if(input.name==='simplifiedCharacters'&&renderer&&$('inspectPortrait')&&panelActor)renderer.portrait($('inspectPortrait'),panelActor);
};
$('panelsSettings').onchange=e=>{if(e.target.id==='editHudLayout')uiLayout?.setEditing(e.target.checked);else $('appearanceSettings').onchange(e);};
$('hintsSettings').onchange=e=>$('appearanceSettings').onchange(e);
$('resetHudLayout').onclick=()=>uiLayout?.reset();
$('downloadDiagnostics').onclick=()=>{if(ready)exportDiagnostics();};
$('customizationSettings').onchange=e=>{
 if(e.target.name==='simplifiedCharacters')$('appearanceSettings').onchange(e);
};
$('suggestPlayerName').onclick=()=>{
 $('playerNameInput').value=suggestPlayerName(sim);
 $('playerNameStatus').textContent='';
};
$('playerNameForm').onsubmit=e=>{
 e.preventDefault();
 const result=renamePlayer(sim,$('playerNameInput').value),status=$('playerNameStatus');
 status.dataset.error=String(!!result.error);
 status.textContent=localize(result.error||'customization.renamed');
 if(result.error)return;
 $('playerNameInput').value=result.name;
 updateUI();refreshPanel();save();
};
$('dungeonSettings').onchange=e=>{
 const {name,checked}=e.target;
 if(!Object.hasOwn(displaySettings.dungeonPreferences,name))return;
 displaySettings.dungeonPreferences[name]=checked;
 storeDisplaySettings();
};
$('autosaveSeconds').onchange=e=>{
 displaySettings.autosaveSeconds=normalizeAutosaveSeconds(e.target.valueAsNumber);
 e.target.value=displaySettings.autosaveSeconds;
 storeDisplaySettings();
};
$('pauseBeforeEvent').onchange=e=>{displaySettings.pauseBeforeEvent=e.target.checked;storeDisplaySettings();};
$('confirmFlaggedLeaderTravel').onchange=e=>{
 displaySettings.confirmFlaggedLeaderTravel=e.target.checked;
 storeDisplaySettings();
};
$('tournamentHeroInfluence').onchange=e=>{
 sim.worldSettings.tournamentHeroInfluence=e.target.checked;
 save();
};
$('enableTutorial').onchange=e=>setTutorialEnabled(e.target.checked);
$('journalAlertSettings').onchange=e=>{
 const input=e.target,alerts=displaySettings.journalAlerts;
 if(!Object.hasOwn(alerts,input.name))return;
 displaySettings.journalAlerts=normalizeJournalAlerts({...alerts,[input.name]:input.type==='checkbox'?input.checked:input.valueAsNumber});
 storeDisplaySettings();
 syncJournalAlertFields();
};
$('displaySettingsButton').onclick=()=>{if(ready)openDisplaySettings();};
$('displaySettingsClose').onclick=()=>{$('displaySettingsDialog').close();canvas.focus({preventScroll:true});};
$('toggleHeroPanel').onclick=()=>{
 if(!ready)return;
 displaySettings.compactHero=!displaySettings.compactHero;storeDisplaySettings();
};
$('toggleMinimap').onclick=()=>{
 if(!ready)return;
 displaySettings.compactMap=!displaySettings.compactMap;storeDisplaySettings();
};
canvas.onpointermove=e=>{if(renderer&&e.pointerType!=='touch')renderer.hoverPoint={x:e.offsetX,y:e.offsetY};};
canvas.onpointerleave=()=>{if(renderer)renderer.hoverPoint=null;};

const worldSetupForm=$('worldSetupForm');
const worldSetupFields=[...worldSetupForm.querySelectorAll('input[id],select[id]')];
const showWorldSetupTab=bindSettingsTabs($('worldSetupTabs'));
const setupDraftKey='ashenford-world-setup-language-draft';
const resetWelcomeKey='ashenford-reset-welcome-language';
let worldSetupRequest=null,worldSetupDraft=null,resumeResetWelcome=false;
try{
 resumeResetWelcome=sessionStorage.getItem(resetWelcomeKey)==='true';
 sessionStorage.removeItem(resetWelcomeKey);
 const draft=sessionStorage.getItem(setupDraftKey);
 if(draft){
  sessionStorage.removeItem(setupDraftKey);
  worldSetupDraft=JSON.parse(draft);
 }
}catch{}
mountLanguageSettings($('worldSetupLanguage'),language=>{
 if(!worldSetupRequest)return false;
 if(ready)return saveWorldLanguage(language);
},()=>{
 if(!worldSetupRequest)return;
 const fields=Object.fromEntries(worldSetupFields.map(input=>[
  input.id,input.type==='checkbox'?input.checked:input.value
 ]));
 try{
  sessionStorage.setItem(setupDraftKey,JSON.stringify({
   reset:worldSetupRequest.reset,mode:worldSetupForm.elements.worldMode.value,fields
  }));
 }catch{}
});

const worldWelcome=$('worldWelcomeDialog'),welcomeLanguages=$('worldWelcomeLanguages');
let welcomeReset=false;
for(const button of welcomeLanguages.querySelectorAll('[data-welcome-language]'))
 button.setAttribute('aria-pressed',String(button.dataset.welcomeLanguage===currentLanguage()));
welcomeLanguages.onclick=async event=>{
 const code=event.target.closest('[data-welcome-language]')?.dataset.welcomeLanguage;
 if(!isLanguage(code)||code===currentLanguage())return;
 if(welcomeReset){
  if(worldBusy)return;
  if(await saveWorldLanguage(code)){
   rememberLanguage(code);
   try{sessionStorage.setItem(resetWelcomeKey,'true');}catch{}
   location.reload();
   return;
  }
 }else if(rememberLanguage(code)){location.reload();return;}
 setText($('worldWelcomeStatus'),localize("language.save-failed"));
};
worldWelcome.addEventListener('cancel',event=>{if(!welcomeReset)event.preventDefault();});

function chooseStartupAction(id){
 const dialog=$(id);
 dialog.returnValue='';
 return new Promise(resolve=>{
  dialog.addEventListener('close',()=>resolve(dialog.returnValue),{once:true});
  open(id);
 });
}

async function confirmWorldClanCapacity(settings){
 const {capacity,seatsPerClan,excluded,percent}=worldClanCapacity(settings);
 if(!excluded)return true;
 setText($('worldClanWarningText'),localize('world-setup.clan-capacity-warning',{
  count:excluded,percent:percent.toLocaleString(localeTag(),{maximumFractionDigits:1}),
 }));
 setText($('worldClanWarningDetails'),localize('world-setup.clan-capacity-details',{
  clans:settings.maxClans,seats:seatsPerClan,capacity,population:settings.maxPopulation,
 }));
 return await chooseStartupAction('worldClanWarningDialog')==='confirm';
}

async function chooseNewWorldSettings(reset=false){
 if(worldSetupDraft?.reset===reset){
  const settings=await chooseWorldSettings(reset);
  if(settings)return settings;
 }
 while(!pageLeaving){
  welcomeReset=reset;
  setProperty($('worldWelcomeResetNote'),'hidden',!reset);
  setProperty($('cancelWorldWelcome'),'hidden',!reset);
  const action=await chooseStartupAction('worldWelcomeDialog');
  if(pageLeaving||reset&&(!action||action==='cancel'))return null;
  if(action==='new'&&(!reset||await chooseStartupAction('quickWorldResetDialog')==='confirm')&&
     await confirmWorldClanCapacity(DEFAULT_WORLD_SETTINGS))return DEFAULT_WORLD_SETTINGS;
  if(action==='customize'){
   const settings=await chooseWorldSettings(reset);
   if(settings)return settings;
  }
 }
 return null;
}

function readWorldSetup(){
 return normalizeWorldSettings({
  initialPopulation:$('worldInitialPopulation').valueAsNumber,
  maxPopulation:$('worldMaxPopulation').valueAsNumber,
  startFull:$('worldStartFull').checked,
  maxClans:$('worldMaxClans').valueAsNumber,
  mode:worldSetupForm.elements.worldMode.value,
  rebirthTiming:$('worldRebirthTiming').value,
  rebirthIdentity:$('worldRebirthIdentity').value,
  xpCurve:$('worldXpCurve').checked,
  aging:$('worldAging').checked,agingMinHours:$('worldAgingMin').valueAsNumber,
  agingMaxHours:$('worldAgingMax').valueAsNumber,alliances:$('worldAlliances').checked,dungeons:$('worldDungeons').checked,
  longAlliances:$('worldDominantAlliances').checked,
  tournamentHeroInfluence:$('worldTournamentHeroInfluence').checked,
 });
}
function updateWorldSetup(){
 const simulator=worldSetupForm.elements.worldMode.value==='tournamentSimulator';
 for(const id of ['worldPopulationOptions','worldOptions']){
  $(id).hidden=simulator;
  $(id).disabled=simulator;
 }
 const reset=!!worldSetupRequest?.reset||!$('cancelWorldSetup').hidden;
 setProperty($('worldSetupResetNote'),'hidden',!reset||simulator);
 setText($('confirmWorldSetup'),simulator?localize("app.open-simulator"):reset?localize("app.reset-and-create-world"):localize("app.create-world"));
 if(simulator){
  setProperty($('worldRebirthOptions'),'hidden',true);
  setText($('worldSetupPreview'),localize("app.choose-squads-and-combat-rules-in"));
  return;
 }
 const settings=readWorldSetup(),initial=$('worldInitialPopulation');
 initial.max=String(settings.maxPopulation);initial.disabled=settings.startFull;
 $('worldDominantAlliances').disabled=!settings.alliances;
 const rebirth=settings.mode==='rebirth';
 setProperty($('worldRebirthOptions'),'hidden',!rebirth);
 for(const select of $('worldRebirthOptions').querySelectorAll('select'))select.disabled=!rebirth;
 const aging=$('worldAgingOptions');aging.hidden=!settings.aging;
 for(const input of aging.querySelectorAll('input'))input.disabled=!settings.aging;
 $('worldAgingMax').min=String(settings.agingMinHours);
 setText($('worldSetupPreview'),(localize("app.at-launch") + " ")+initialWorldPopulation(settings)+(" " + localize("app.bots-your-hero-maximum") + " ")+settings.maxPopulation+(" " + localize("app.bots-your-hero")));
}
function chooseWorldSettings(reset){
 if(worldSetupRequest)return Promise.resolve(null);
 worldSetupForm.reset();
 const draft=worldSetupDraft?.reset===reset?worldSetupDraft:null;
 if(draft){
  worldSetupDraft=null;
  for(const input of worldSetupFields){
   const value=draft.fields?.[input.id];
   if(input.type==='checkbox'&&typeof value==='boolean')input.checked=value;
   else if(typeof value==='string')input.value=value;
  }
  const mode=[...worldSetupForm.elements.worldMode].find(input=>input.value===draft.mode);
  if(mode)mode.checked=true;
 }
 showWorldSetupTab(draft?'worldSetupLanguage':'worldSetupForm');
 setProperty($('worldSetupResetNote'),'hidden',!reset);
 setProperty($('cancelWorldSetup'),'hidden',!reset);
 setProperty($('backWorldSetup'),'hidden',reset);
 setText($('confirmWorldSetup'),reset?localize("app.reset-and-create-world"):localize("app.create-world"));
 updateWorldSetup();
 return new Promise(resolve=>{worldSetupRequest={reset,resolve};open('worldSetupDialog');});
}
function finishWorldSetup(settings){
 const request=worldSetupRequest;
 if(!request)return;
 worldSetupRequest=null;
 if($('worldSetupDialog').open)$('worldSetupDialog').close();
 request.resolve(settings);
}
worldSetupForm.oninput=updateWorldSetup;
worldSetupForm.onsubmit=async e=>{
 e.preventDefault();
 if(e.currentTarget.elements.worldMode.value==='tournamentSimulator'){
  rememberLanguage(currentLanguage());
  location.assign('tournament-simulator.html');
  return;
 }
 const settings=readWorldSetup(),button=$('confirmWorldSetup');
 button.disabled=true;
 try{if(await confirmWorldClanCapacity(settings))finishWorldSetup(settings);}
 finally{button.disabled=false;}
};
$('worldSetupDialog').addEventListener('cancel',e=>{
 e.preventDefault();finishWorldSetup(null);
});
$('worldSetupDialog').addEventListener('close',()=>{if(!$('worldSetupDialog').open)finishWorldSetup(null);});
$('cancelWorldSetup').onclick=()=>finishWorldSetup(null);
$('backWorldSetup').onclick=()=>finishWorldSetup(null);

async function resetWorld(){
 if(!ready||worldBusy||warper?.active)return;
 const worldSettings=await chooseNewWorldSettings(true);
 if(!worldSettings||pageLeaving)return;
 ready=false;worldBusy=true;updateWorldWakeups();
 try{
  const next=new Simulation(createTerrain(),{clanNames:sim.clanNames,worldSettings});
  await worldStorage.flush();
  await worldStorage.save({...next.snapshot(),chosen:false,language:currentLanguage()});
 }catch(error){
  last=performance.now();worldBusy=false;ready=true;updateWorldWakeups();saveFailed(error);return;
 }
 try{localStorage.removeItem('ashenford-expedition-v2');}catch{}
 location.reload();
}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>close(b.closest('dialog')));
let liveSignature='',masteryViewed=null;
function panel(title,eyebrow,html){if(panelMode!=='mastery'&&finishMasteryPanel())save();const samePanel=$('panelDialog').open&&$('panelTitle').textContent===title;const disclosure=samePanel?[...$('panelBody').querySelectorAll('details')].map((el,i)=>[el.dataset.disclosure||el.className||String(i),el.open]):[];$('panelDialog').classList.toggle('smith-panel',panelMode==='smith');$('panelDialog').classList.toggle('training-panel',panelMode==='training');$('smithWallet').hidden=!['smith','training','market'].includes(panelMode);setText($('smithWallet'),'◉ '+sim.player.coins+(" " + localize("app.coins")));$('panelDialog').classList.toggle('world-panel',panelMode==='server');$('panelDialog').classList.toggle('inventory-panel',panelMode==='inventory');$('panelDialog').classList.toggle('event-panel',panelMode==='event');$('panelDialog').classList.toggle('ratings-panel',panelMode==='ratings');$('panelDialog').classList.toggle('clans-panel',panelMode==='clans');$('panelDialog').classList.toggle('tournament-panel',panelMode==='tournament');const informationOnly=['mastery','event','ratings','clans','clanEnhancements','clanLedger','clanAction','inventory','atlas','tournament','smith','training','market','dungeon'].includes(panelMode)||panelMode==='server'&&['journal','tournaments','alliances','events','dungeons','transfer','speed'].includes(worldTab);$('panelBack').hidden=!(panelMode==='clanAction'||panelMode==='clanEnhancements'||panelMode==='clanLedger'||panelMode==='inventory'&&(inspectionReturn||ratingReturn));$('panelDialog').classList.toggle('atlas-panel',panelMode==='atlas');$('panelDialog').classList.toggle('help-panel',panelMode==='help');$('panelWallet').hidden=informationOnly||panelMode==='help';$('panelWorldStatus').hidden=informationOnly;$('panelTitle').textContent=title;$('panelEyebrow').textContent=eyebrow;if(samePanel&&['mastery','ratings','clans','clanEnhancements','bardServices','clanLedger','server','inventory','event','atlas','tournament','smith','skills','training','market','dungeon'].includes(panelMode))patchHTML($('panelBody'),html);else $('panelBody').innerHTML=html;[...$('panelBody').querySelectorAll('details')].forEach((el,i)=>{const saved=disclosure.find(([key])=>key===(el.dataset.disclosure||el.className||String(i)));if(saved)el.open=saved[1];});phone?.formatPanel();if(!samePanel)$('panelBody').scrollTop=0;$('panelWallet').textContent='◉ '+sim.player.coins+(" " + localize("app.coins"));liveSignature=panelSignature();if(!$('panelDialog').open)open('panelDialog');}
const itemPercentBonuses=i=>[i.attackBonus?localize("app.attack")+Math.round(i.attackBonus*100)+'%':'',i.defenseBonus?localize("app.defense")+Math.round(i.defenseBonus*100)+'%':'',i.hpPercent?'HP +'+Math.round(i.hpPercent*100)+'%':'',i.mpPercent?'MP +'+Math.round(i.mpPercent*100)+'%':'',i.attackSpeedBonus?localize("app.attack-speed")+Math.round(i.attackSpeedBonus*100)+'%':''].filter(Boolean).join(' · ');
const itemDetail=i=>[i.slot?SLOTS[i.slot]||{ring:localize("app.ring"),ear:localize("app.earring")}[i.slot]||i.slot:'',i.attack?(localize("app.attack-2") + " ")+Number(i.attack.toFixed(1)):'',i.defense?(localize("app.defense-2") + " ")+Number(i.defense.toFixed(1)):'',i.hpBonus?'HP +'+i.hpBonus:'',i.mpBonus?'MP +'+i.mpBonus:'',itemPercentBonuses(i),i.grade!==undefined?GRADES[i.grade]:'',i.epicTier?(localize("app.epic") + " ")+(i.epicTier===2?'II':'I'):'',i.starter?localize("app.training-item-sells-for-1-coin"):'',itemSetDescription(i)].filter(Boolean).join(' · ');
const equippedDetail=i=>[i.attack?(localize("app.attack-2") + " ")+Number(i.attack.toFixed(1)):'',i.defense?(localize("app.defense-2") + " ")+Number(i.defense.toFixed(1)):'',i.hpBonus?'HP +'+i.hpBonus:'',i.mpBonus?'MP +'+i.mpBonus:'',itemPercentBonuses(i)].filter(Boolean).join(' · ');
const duration=s=>Math.floor(Math.max(0,Math.ceil(s))/60)+':'+String(Math.max(0,Math.ceil(s))%60).padStart(2,'0');
const worldTimestamp=s=>{const n=Math.max(0,Math.floor(s));return Math.floor(n/3600)+':'+String(Math.floor(n/60)%60).padStart(2,'0')+':'+String(n%60).padStart(2,'0');};
function effectMarkup(a){return buffTiles(a,a.mapId===ARENA_ID?sim.scene.time:sim.time);}
function actorActivity(a){if(a.mapId===ARENA_ID)return a.alive?(a.stunned>0?localize("app.tournament-stunned"):a.target?(localize("app.tournament-fighting") + " ")+actorDisplayName(a.target):localize("app.tournament-preparing")):localize("app.tournament-knocked-out");if(a.isPlayer&&a.autonomous&&!a.alive)return(localize("app.autonomous-play-reviving-in") + " ")+Math.max(0,Math.ceil((a.autonomyReviveAt||sim.time)-sim.time))+(" " + localize("app.s"));if(!a.isPlayer&&a.enchantJob&&MAPS[a.mapId]?.city)return(localize("app.blacksmith-enchanting") + " ")+(a.enchantLedger?.attempts||0)+(" " + localize("app.attempts"));if(a.auto&&a.selfDefense&&a.target&&!a.target.isMob)return(localize("app.self-defense") + " ")+actorDisplayName(a.target);if(a.manualTarget&&a.target?.id===a.manualTarget.id)return(localize("app.manual-target") + " ")+actorDisplayName(a.target)+' · '+(a.auto?localize("app.auto-combat"):localize("app.manual-attack"));if(a.journey)return(localize("app.traveling") + " ")+MAPS[a.journey.to].name+' · '+duration(a.journey.until-sim.time);if(a.clash)return clashSummary(sim,a)||localize("app.clan-clash");if(a.returnCast)return(localize("app.returning-to-town") + " ")+Math.ceil(a.returnCast.left)+(" " + localize("app.s"));if(!a.alive)return a.isPlayer?localize("app.unconscious-return-to-town-now"):a.dead>0?(localize("app.unconscious-2") + " ")+Math.ceil(a.dead)+(" " + localize("app.s")):localize("app.return-to-town");if(a.queuedSkill)return(localize("app.queued") + " ")+SKILLS[a.queuedSkill.id].name+(a.cooldown>.05?' · '+a.cooldown.toFixed(1)+(" " + localize("app.s")):(" " + localize("app.approaching-target")));if(MAPS[a.mapId]?.city&&!a.isPlayer)return(a.resting?(localize("app.town-sitting") + " "):(localize("app.town") + " "))+(localize("app.full-hp-and-mp-leaving-in") + " ")+Math.max(0,Math.ceil(a.townUntil-sim.time))+(" " + localize("app.s"));if(a.resting)return(localize("app.resting") + " ")+(restLabel(a.restReason)||localize("app.recovering"))+` · HP ${Math.ceil(a.hp)}/${a.maxHp} · MP ${Math.floor(a.mp)}/${stats(a).maxMp}`;if(a.destination)return(localize("app.en-route") + " ")+MAPS[a.destination].name;if(MAPS[a.mapId]?.city&&!a.isPlayer)return(localize("app.town-leaving-in") + " ")+Math.max(0,Math.ceil(a.townUntil-sim.time))+(" " + localize("app.s"));if(a.target)return legacyLabel(a.mode)||localize("app.combat");if(a.path.length)return(localize("app.moving") + " ")+(legacyLabel(a.mode)||localize("app.traveling-2"));return a.auto||!a.isPlayer?legacyLabel(a.mode):localize("app.free-travel");}
const categories={all:localize("app.all"),weapon:localize("app.weapons"),armor:localize("app.armor"),jewelry:localize("app.jewelry"),material:localize("app.materials")};
const categoryOf=i=>i.slot==='weapon'?'weapon':i.armor?'armor':['ring','ear','amulet'].includes(i.slot)?'jewelry':i.heal||i.mana?'consumable':'material';
function traitDescription(a,k){if(k==='enchanter')return a.traits[k]*10+localize("app.percent-chance-to-enchant-above-3");if(k==='thrift')return a.traits[k]+localize("app.frugality-income-reserve");if(['urban','deathRest'].includes(k)){const seconds=Math.round(townStaySeconds(a.traits[k]));return Math.floor(seconds/60)+(" " + localize("app.min"))+(seconds%60?' '+seconds%60+(" " + localize("app.s")):'');}if(k==='travel')return travelSeconds(a.traits[k])+(" " + localize("app.s-to-travel"));if(k==='loyalty'){const c=sim.clans.find(c=>c.id===a.clanId);if(c?.leader===a.id)return localize("app.leader-automatic-departures-disabled");return(localize("app.base") + " ")+a.traits[k]*10+'%'+(c?(" " + localize("app.now") + " ")+Math.round(sim.loyaltyChance(a)*100)+localize("app.percent-chance-to-stay"):(" " + localize("app.up-to-a-95-percent-chance")));}return a.traits[k]*10+localize("app.percent-base-chance");}
const categoryTabs=(value,act,keys)=>'<div class="category-tabs">'+keys.map(k=>'<button data-do="'+act+'" data-value="'+k+'" class="'+(value===k?'active':'')+'">'+categories[k]+'</button>').join('')+'</div>';
const itemCard=(i,title,detail,controls='',extra='')=>'<article class="item-card '+extra+'">'+itemIcon(i)+'<div class="card-copy"><strong>'+esc(title)+'</strong><small>'+esc(detail)+'</small></div><div class="card-actions">'+controls+'</div></article>';
const clanHistoryLabels={
 founding:localize("app.founded-a-clan"),join:localize("app.joined"),recruitment:localize("app.joined-through-auction"),
 leave:localize("app.left"),loyalty:localize("app.left-after-a-loyalty-check"),replaced:localize("app.replaced"),expelled:localize("app.expelled-from-the-clan"),death:localize("app.eliminated-in-pvp"),retirement:localize("app.retired-from-the-world")
};
function clanHistoryMarkup(actor){
 const entries=actor.clanHistory||[];
 if(!entries.length)return ("<p class=\"muted\">" + localize("app.no-clan-moves-recorded-yet") + "</p>");
 const clanName=record=>sim.clans.some(clan=>clan.id===record.id)?btn(record.name,'eventClan',record.id):esc(record.name);
 const rows=[...entries].reverse().map(entry=>{
  const names=[entry.from,entry.to].filter(Boolean).map(clanName).join(' → ');
  const paid=entry.reason==='recruitment'?(entry.paid??sim.clans.find(c=>c.id===entry.to?.id)?.ledger?.entries?.findLast(e=>
   e.kind==='recruitment'&&e.actorId===actor.id&&e.at===entry.at)?.amount):null;
  const action=clanHistoryLabels[entry.reason]+(paid!=null?' · '+clanBidAmount(paid):'');
   return '<tr><td>'+esc(worldClock(entry.at))+'</td><td>'+esc(action)+(entry.epicCount>0?' · '+journalEpicCountMarkup(entry.epicCount):'')+'</td><td>'+names+'</td></tr>';
 });
 return ("<div class=\"rating-table-scroll\"><table class=\"rating-table\"><thead><tr><th>" + localize("app.world-time") + "</th><th>" + localize("app.action") + "</th><th>" + localize("app.clan") + "</th></tr></thead><tbody>")+rows.join('')+'</tbody></table></div>';
}
function clanInspectionAction(actor){
 const hero=sim.player;
 if(!hero.clanId||!hero.alive||actor.isPlayer||actor.retiredLife||actor.eliminated||tournamentLocked(sim))return '';
 if(actor.clanId===hero.clanId){
  const actions=[];
  if(!clanKickReason(sim,actor))actions.push(btn(localize("app.expel-from-clan"),'clanKickOpen',actor.id));
  const offer=juniorOfficerPlan(sim,actor);
  if(offer.visible)actions.push(btn(localize('junior-officers.button')+' · '+clanBidAmount(offer.cost),'clanJuniorOpen',actor.id,!!offer.reason,offer.reason));
  if(clanClassManager(sim,actor))actions.push(btn(localize('class-change.button'),'clanClassOpen',actor.id));
  return actions.join('');
 }
 const hireOrigin=inspectionReturn?.kind==='ratings'||inspectionReturn?.kind==='journalHud'||inspectionReturn?.tab==='journal';
 if(actor.clanId||!actor.alive||!hireOrigin)return '';
 const clan=sim.clans.find(c=>c.id===hero.clanId);
 return clan&&canHireForClan(hero,clan,sim.members(clan))?btn(localize("app.invite-to-clan"),'clanHireOpen',actor.id):'';
}
function inspect(a=sim.player){
 a=actorById(a.id)||a;
 const same=panelMode==='inventory'&&panelActor?.id===a.id;if(!same)inspectTab='equipment';
 panelMode='inventory';panelActor=a;const st=stats(a),own=a===sim.player&&!heroOutOfPlay(sim),clan=sim.clans.find(c=>c.id===a.clanId);
 const slot=(key)=>{const i=itemFor(a,a.equipment[key]),why=own&&i?sim.unequipReason(a,key):'';return '<div class="equipment-slot '+(i?'filled':'')+'"><small>'+SLOTS[key]+'</small>'+itemIcon(i)+'<span title="'+esc(i?.name||localize("app.empty-slot"))+'">'+esc(i?.name||localize("app.empty"))+(i?'<small class="equipment-stats">'+esc(equippedDetail(i))+'</small>':'')+'</span>'+(own&&i?btn(localize("app.unequip"),'unequip',key,!!why,why):'')+'</div>';};
 let html='<div class="inspection-identity"><strong>'+esc(heroName(a))+'</strong><div class="inspection-clan">'+(clan?btn(clan.name,'eventClan',clan.id):("<span>" + localize("app.no-clan") + "</span>"))+'</div></div><div class="inspection-where"><div><p data-inspect-location>'+esc(MAPS[a.mapId]?.name||(a.mapId===ARENA_ID?localize("app.clan-tournament-arena"):a.mapId))+'</p><p data-inspect-activity>'+esc(actorActivity(a)||'')+'</p></div>'+(!own?btn(localize("app.observe"),'observe',a.id,!!a.journey||tournamentLocked(sim)&&a.mapId!==ARENA_ID,a.journey?localize("app.observation-is-available-once-the-character"):tournamentLocked(sim)&&a.mapId!==ARENA_ID?localize("app.during-tournaments-you-can-observe-fighters"):''):'')+'</div><div class="inspection-tabs">'+[['equipment',localize("app.equipment")],['stats',localize("app.stats")],['upgrades',localize("app.upgrades")],['clans',localize("app.clan-history")]].map(([id,label])=>'<button data-do="inspectTab" data-value="'+id+'" class="'+(inspectTab===id?'active':'')+'">'+label+'</button>').join('')+'</div>';
 const clanControl=clanInspectionAction(a);if(clanControl)html+='<div class="toolbar clan-inspection-action">'+clanControl+'</div>';
 if(inspectTab==='clans'){
 html+=clanHistoryMarkup(a);
 }else if(inspectTab==='upgrades'){
 html+=dungeonProfileUpgradesMarkup(a);
 }else if(inspectTab==='stats'){
 if(!a.isPlayer&&Number.isFinite(a.retireAt))html+=("<div class=\"retirement-date\"><strong>" + localize("app.retirement") + "</strong><time>")+worldClock(a.retireAt)+'</time></div>';
 html+=inspectionStatsMarkup(a,sim.worldSettings.xpCurve);
 if(!own)html+=("<p class=\"notification\">" + localize("app.purchases") + " ")+esc(ECONOMY_MODELS[a.economyModel])+(a.mapDecision?(" " + localize("app.selected") + " ")+esc(MAPS[a.mapDecision.mapId]?.name||'')+(" " + localize("app.courage") + " ")+Math.round(a.mapDecision.courage*100)+'% · PvP '+Math.round(a.mapDecision.pvpChance*100)+'%':'')+("</p><h3>" + localize("app.persistent-ai-settings") + "</h3><div class=\"grid\">")+Object.entries(TRAITS).map(([k,name])=>'<div class="tile">'+esc(name)+'<h3>'+esc(a.traits[k])+' / 10</h3><small>'+esc(traitDescription(a,k))+'</small></div>').join('')+'</div>';
 if(!own)html+=("<h3>" + localize("app.learned-skills") + "</h3><div class=\"bot-skills\">")+Object.entries(a.skills).filter(([id,rank])=>rank>0&&!SKILLS[id]?.universal).map(([id,rank])=>'<div class="bot-skill">'+skillIcon(id,SKILLS[id])+'<span>'+esc(SKILLS[id].name)+("<strong>" + localize("app.level") + " ")+rank+'</strong></span></div>').join('')+'</div>';

 }else{
 html+='<div class="paperdoll"><div class="equipment-column">'+['head','body','legs','gloves','boots','weapon'].map(slot).join('')+'</div><div class="character-preview"><canvas id="inspectPortrait" width="220" height="280"></canvas></div><div class="equipment-column">'+['amulet','ear1','ear2','ring1','ring2'].map(slot).join('')+'</div></div><div class="inspection-effects buff-list">'+effectMarkup(a)+'</div>';
 if(st.sets.length)html+=("<section class=\"inspection-sets\"><h3>" + localize("app.set-bonuses") + "</h3>")+st.sets.map(set=>'<p>'+esc(setDescription(set))+'</p>').join('')+'</section>';
 const epics=Object.values(a.equipment).map(id=>itemFor(a,id)).filter(i=>i?.epic);
 if(epics.length)html+=("<section class=\"inspection-sets inspection-epics\"><h3>" + localize("app.epic-item-bonuses") + "</h3>")+epics.map(i=>'<p><strong>'+esc(i.name)+'</strong> · '+esc(equippedDetail(i))+'</p>').join('')+'</section>';
 html+=("<h3>" + localize("app.inventory") + "</h3>")+categoryTabs(bagCategory,'bagCategory',Object.keys(categories))+'<div class="item-grid">';let count=0;
 for(const[id]of Object.entries(a.inventory)){const n=freeCount(a,id),i=itemFor(a,id);if(!i||!n||bagCategory!=='all'&&categoryOf(i)!==bagCategory)continue;count++;let controls='';
  if(own){if(i.slot){if(['ring','ear'].includes(i.slot)){for(const suffix of ['1','2'])if(a.equipment[i.slot+suffix]!==id)controls+=btn((localize("app.equip") + " ")+(suffix==='1'?'I':'II'),'equip',id+'|'+i.slot+suffix);}else controls+=btn(localize("app.equip"),'equip',id);}if(i.starter)controls+=btn(localize("app.drop"),'discard',id);if(i.slot&&!i.starter&&clan){const why=sim.clanTransferReason(a,id);const detail=i.epic?localize("app.clan-auction-and-cascade-after-equipping"):localize("app.free-transfer-to-eligible-clanmates");controls+=btn(localize("app.transfer-to-clan"),'clanTransfer',id,!!why,why||detail);}}
  html+=itemCard(i,i.name+' ×'+n,itemDetail(i),controls);
 }html+='</div>';if(!count)html+=("<p class=\"muted\">" + localize("app.no-spare-items-here") + "</p>");
 if(own)html+='<div class="toolbar">'+btn(localize("app.skill-book"),'skills')+btn(localize("app.sell-loot-in-town"),'routeShop','supplies')+btn(localize("app.visit-blacksmith"),'routeShop','smith')+btn(localize("app.go-to-market"),'routeShop','market')+'</div>';

 }
  panel(actorDisplayName(a)+(" " + localize("app.lv-2") + " ")+inspectionLevel(a),own?localize("app.character"):localize("app.inspect"),html);if($('inspectPortrait'))renderer.portrait($('inspectPortrait'),a);
}
function captureInspectionReturn(id){
 if(panelMode==='ratings'){captureRatingReturn(id);inspectionReturn={kind:'ratings'};}
 else if(panelMode==='clans'||panelMode==='clanLedger')inspectionReturn=captureClanPanel();
 else if(panelMode==='tournament')inspectionReturn={kind:'tournament',scroll:$('panelBody').scrollTop};
 else if(panelMode==='dungeon')inspectionReturn={...captureClanPanel(),tab:dungeonTab};
 else if(panelMode==='server')inspectionReturn={...captureClanPanel(),tab:worldTab};
 else if(panelMode!=='inventory'){inspectionReturn=null;ratingReturn=null;}
}
function inspectActorButton(button,fromJournalHud=false){
 const id=button.dataset.value,actor=actorById(id),birth=button.dataset.historyBirth;
 if(!actor||birth!==undefined&&(actor.eliminated||actor.awaitingClass||(actor.createdAt??0)!==Number(birth))){
  toast(localize("app.character-has-left-the-world"));return;
 }
 if(fromJournalHud){ratingReturn=null;inspectionReturn={kind:'journalHud'};}
 else captureInspectionReturn(id);
 inspect(actor);
}
function captureClanPanel(){
 return{kind:panelMode,scroll:$('panelBody').scrollTop,details:[...$('panelBody').querySelectorAll('details')].map(el=>[el.dataset.disclosure,el.open])};
}
function restoreClanPanel(saved){
 if(saved?.kind==='clanLedger')clanLedgerPanel();else clans();
 if(!saved)return;
 const disclosures=new Map(saved.details);
 for(const el of $('panelBody').querySelectorAll('details'))if(disclosures.has(el.dataset.disclosure))el.open=disclosures.get(el.dataset.disclosure);
 $('panelBody').scrollTop=saved.scroll;
}
function returnFromInspection(){
 if(panelMode==='clanAction'){closeClanAction();return;}
 if(panelMode==='clanEnhancements'){const saved=clanEnhancementReturn;clanEnhancementReturn=null;restoreClanPanel(saved);return;}
 if(panelMode==='clanLedger'){const saved=clanLedgerReturn;clanLedgerReturn=null;restoreClanPanel(saved);return;}
 const saved=inspectionReturn;inspectionReturn=null;
 if(saved?.kind==='ratings'||ratingReturn){returnToRatings();return;}
 if(saved?.kind==='journalHud'){close($('panelDialog'));return;}
 if(saved?.kind==='clans'||saved?.kind==='clanLedger')restoreClanPanel(saved);
 else if(saved?.kind==='tournament'){tournamentPanel();$('panelBody').scrollTop=saved.scroll;}
 else if(saved?.kind==='server'||saved?.kind==='dungeon'){
  if(saved.kind==='dungeon'){dungeonTab=saved.tab;dungeonPanel();}
  else{worldTab=saved.tab;server();}
  const disclosures=new Map(saved.details);
  for(const el of $('panelBody').querySelectorAll('details'))if(disclosures.has(el.dataset.disclosure))el.open=disclosures.get(el.dataset.disclosure);
  $('panelBody').scrollTop=saved.scroll;
 }
}
function atlas(){panelMode='atlas';panel(localize("app.world-atlas"),localize("app.areas-and-routes"),worldMapMarkup(sim));}

const skillReadiness=(a,id)=>id==='songLife'&&a.songLifeSpent?'':a.cooldowns[id]>0?(localize("app.ready-in") + " ")+Math.ceil(a.cooldowns[id])+(" " + localize("app.s")):localize("app.ready");
function skillPanel(training=false){
 if(training&&markTutorial(sim,'mentor'))save();
 panelMode=training?'training':'skills';const a=sim.player;let html=("<p class=\"muted\">" + localize("app.skill-ranks-unlock-at-levels-1") + "</p><label class=\"filter-label\">" + localize("app.skills") + " <select id=\"skillFilter\"><option value=\"own\" ")+(skillFilter==='own'?'selected':'')+(">" + localize("app.my-class") + "</option><option value=\"all\" ")+(skillFilter==='all'?'selected':'')+(">" + localize("app.all-classes") + "</option></select></label>");
 if(skillToAssign&&canAssignSkill(a,skillToAssign)){
  const slots=[...HOTBAR_KEYS].slice(1).map((key,i)=>{
   const skill=a.hotbar[i+1];
   return btn(key+' · '+(SKILLS[skill]?.name||localize("app.empty")),'assignToSlot',i+1);
  });
  html+=("<section class=\"skill-slot-picker\" id=\"skillSlotPicker\" aria-label=\"" + (phoneMode?localize("phone.choose"):localize("app.choose-a-key")) + "\"><h3>")+esc(SKILLS[skillToAssign].name)+("</h3><p>" + (phoneMode?localize("phone.chooseSkill"):localize("app.choose-a-key-for-this-skill")) + "</p><div class=\"toolbar\">")+slots.join('')+btn(localize("app.cancel"),'assignCancel')+'</div></section>';
 }
 {
  const skills=Object.entries(SKILLS).filter(([id])=>canAssignSkill(a,id));
  html+=("<details class=\"bar-settings\" data-disclosure=\"skill-slot-settings\"><summary>" + localize("app.configure-slots-2-0") + "</summary><div class=\"toolbar\">");
  for(let index=1;index<HOTBAR_KEYS.length;index++){
   html+=("<label>" + localize("app.slot") + " ")+HOTBAR_KEYS[index]+'<select data-slot="'+index+("\"><option value=\"\">" + localize("app.empty") + "</option>")+
    skills.map(([id,s])=>'<option value="'+id+'" '+(a.hotbar[index]===id?'selected':'')+'>'+esc(s.name)+'</option>').join('')+'</select></label>';
  }
  html+='</div></details>';
 }
 html+='<div class="skill-grid">';
 for(const[id,s]of Object.entries(SKILLS).sort((a,b)=>Number(a[1].maxRank===1)-Number(b[1].maxRank===1))){if(s.universal)continue;if(skillFilter==='own'&&!skillMatches(a,s))continue;const rank=a.skills[id]||0,next=rank+1,reason=sim.learnReason(a,id),cost=skillMana(id,rank||1,a);html+='<article class="skill-card '+(rank?'learned':'unlearned')+'">'+skillIcon(id,s)+'<div class="card-copy"><strong>'+esc(s.name)+'</strong><span class="skill-state">'+(rank?(localize("app.learned-rank") + " ")+rank:localize("app.unlearned"))+'</span><small>'+(s.universal?localize("app.8-seconds-free-movement-or-damage"):(s.class?CLASSES[s.class].name:s.family?{sword:localize("app.sword"),bow:localize("app.bow-crossbow"),magic:localize("app.magic"),lute:localize("app.lute"),dagger:localize("app.dagger")}[s.family]:'')+(s.passive?(" " + localize("app.passive")):id==='mentalProtection'?(" " + localize("app.town-only-charges") + " ")+(rank||1)+(" " + localize("app.15-minutes")):id==='wound'?' · '+cost+(" " + localize("app.mp-wound") + " ")+(9+(rank||1))+(" " + localize("app.s-40-s-cooldown")):id==='health'?' · '+cost+' MP · HP +'+(10+2*(rank||1))+localize("app.percent-15-minutes"):id==='silence'?' · '+cost+(" " + localize("app.mp-silence") + " ")+(5+(rank||1))+(" " + localize("app.s-40-s-cooldown")):id==='banish'?(" " + localize("app.0-mp-20-s-cooldown") + " ")+Math.round(s.damageFractions[(rank||1)-1]*100)+localize("app.percent-of-the-monster-s-max"):id==='heal'?' · '+cost+(" " + localize("app.mp-3-s-cooldown-heals") + " ")+healPower(a,rank||1)+' HP':s.fieldAbility?' · '+(cost?cost+' MP · ':'')+(localize("app.cooldown") + " ")+skillCooldown(id,rank||1)+(" " + localize("app.s")):s.mpPercent?' · '+Math.round(s.mpPercent*100)+localize("app.percent-of-max-mp")+cost+(" " + localize("app.mp-cooldown") + " ")+skillCooldown(id,rank||1)+(" " + localize("app.s")):' · '+cost+(" " + localize("app.mp-cooldown-2") + " ")+skillCooldown(id,rank||1)+(" " + localize("app.s-effect"))+skillFactor(rank||1).toFixed(1)))+'</small>'+(s.description?'<p class="skill-description">'+esc(s.description)+'</p>':'')+(s.universal||s.disabled?'':rank>=(s.maxRank||30)?("<small>" + localize("app.maximum-rank") + "</small>"):("<small>" + localize("app.next-lv") + " ")+skillLevel(id,next)+' · '+skillPrice(id,next)+' ◉'+(s.passive||s.cityOnly?'':' · '+skillMana(id,next,a)+' MP')+'</small>')+(canAssignSkill(a,id)?'<small class="skill-readiness" data-skill-ready="'+id+'">'+skillReadiness(a,id)+'</small>':'')+'</div><div class="card-actions">'+(training?btn(rank?localize("app.upgrade"):localize("app.learn"),'learn',id,!!reason,reason):'')+(canAssignSkill(a,id)?btn(localize("app.add-to-hotbar"),'assignSkill',id):'')+'</div>'+(training&&!s.universal?'<p class="requirement '+(!reason?'available':'')+'">'+esc(reason||localize("app.available-to-learn"))+'</p>':'')+'</article>';}
 html+='</div>';if(!training)html+=("<div class=\"notification\">" + localize("app.visit-therion-the-mentor-to-learn") + "</div><div class=\"toolbar\">")+btn(localize("app.visit-mentor"),'routeShop','skills')+'</div>';
 panel(training?SHOPS.skills:localize("app.skill-book"),localize("app.skills-and-training"),html);
}
function shop(kind){
 if(kind===DUNGEON_MENTOR.shop){
  shopKind=kind;panelMode='shop';
  panel(SHOPS[kind],localize("app.dungeons-trayden"),dungeonTrainingMarkup(sim,btn));
  return;
 }
 if(kind==='bardServices'){bardServicesPanel();return;}if(shopKind!==kind)shopCategory='all';shopKind=kind;if(kind==='flight'){flightPanel();return;}if(kind==='smith'){smithPanel();return;}if(kind==='skills'){skillPanel(true);return;}if(kind==='market'){marketPanel();return;}panelMode='shop';const a=sim.player;let html=("<p class=\"muted\">" + localize("app.purchased-gear-is-equipped-immediately-your") + "</p>");
 if(kind!=='supplies')html+=("<div class=\"toolbar\"><label>" + localize("app.grade") + " <select id=\"shopGrade\">")+GRADES.map((g,i)=>({g,i})).filter(({i})=>shopFilter==='all'||GRADE_LEVELS[i]<=a.level).map(({g,i})=>'<option value="'+i+'" '+(shopGrade===i?'selected':'')+'>'+g+(" " + localize("app.lv-2") + " ")+GRADE_LEVELS[i]+'</option>').join('')+("</select></label><label>" + localize("app.filter") + " <select id=\"shopFilter\"><option value=\"own\" ")+(shopFilter==='own'?'selected':'')+(">" + localize("app.my-class") + "</option><option value=\"all\" ")+(shopFilter==='all'?'selected':'')+(">" + localize("app.all-classes") + "</option></select></label></div>");
 if(kind==='armor')html+=categoryTabs(shopCategory,'shopCategory',['all','armor','jewelry']);
 html+='<div class="item-grid">';for(const[id,i]of Object.entries(ITEMS)){if(i.starter||i.material||i.dropOnly)continue;const matches=kind==='supplies'?(i.heal||i.mana):kind==='weapons'?i.slot==='weapon'&&i.grade===shopGrade&&(shopFilter==='all'||i.type===a.type):i.slot&&i.slot!=='weapon'&&i.grade===shopGrade&&(shopFilter==='all'||!i.armor||i.armor===CLASSES[a.type].armor)&&(shopCategory==='all'||categoryOf(i)===shopCategory);if(!matches||shopFilter==='own'&&i.slot&&!compatibleItem(a,i))continue;const reason=sim.purchaseReason(a,id),count=a.inventory[id]||0;html+=itemCard(i,i.name,itemDetail(i)+(count?(" " + localize("app.owned") + " ")+count+(purchaseLimit(i)===2?'/2':''):''),btn((!i.slot||a.level>=GRADE_LEVELS[i.grade])&&count>=purchaseLimit(i)?localize("app.already-purchased"):(localize("app.buy") + " ")+i.price+' ◉','buy',id,!!reason,reason));}html+='</div>';
 const junk=junkSummary(a);html+=("<h3>" + localize("app.sell-from-inventory") + "</h3><p class=\"muted\">" + localize("app.the-dealer-only-buys-materials-sell") + "</p><div class=\"bulk-sale\">")+icon('material')+'<span>'+junk.count+(" " + localize("app.items") + " ")+junk.coins+' ◉</span>'+btn(localize("app.sell-all-junk")+junk.count+') · '+junk.coins+' ◉','sellMaterials','',!junk.count)+'</div><div class="item-grid">';
 for(const[id]of Object.entries(a.inventory)){const i=itemFor(a,id),n=freeCount(a,id);if(i?.material&&n)html+=itemCard(i,i.name+' ×'+n,itemDetail(i)+(" " + localize("app.sells-for") + " ")+Math.max(1,Math.floor(marketGuidePrice(i)*(i.material?1:.4)))+(" " + localize("app.each")),btn(localize("app.sell-one"),'sell',id));}html+='</div>';panel(SHOPS[kind],localize("app.trade-brightwood"),html);
}
const marketCategories=['weapon','armor','jewelry'];
const marketStat=new Intl.NumberFormat(localeTag(),{maximumFractionDigits:2});
const listingLabel=lot=>Number.isFinite(lot.expiresAt)?(localize("app.listing") + " ")+lot.attempt+'/'+MARKET_LISTING_LIMIT+(" " + localize("app.expires-in") + " ")+worldClock(lot.expiresAt):'';
const marketReviewLabel=(at,attempt)=>(attempt<MARKET_LISTING_LIMIT?(localize("app.relists-in") + " "):(localize("app.expires-in-2") + " "))+worldClock(at-sim.time);
function marketOfferCard(a,{lot,item,slot,current},seller){
 const before=itemStat(current),after=itemStat(item),statLabel=item.slot==='weapon'?localize("app.attack-2"):localize("app.defense-2");
 const reason=sim.purchaseReason(a,lot.item,lot.price,item);
 const details=[SLOTS[slot],GRADES[item.grade],seller,listingLabel(lot)].filter(Boolean).join(' · ');
 return '<article class="item-card market-offer">'+itemIcon(item)+'<div class="card-copy"><strong>'+esc(item.name)+'</strong><small>'+esc(details)+'</small>'+
  '<div class="market-compare"><span>'+statLabel+' '+marketStat.format(before)+' → <b>'+marketStat.format(after)+'</b></span><strong class="market-gain">+'+marketStat.format(after-before)+'</strong></div></div>'+
  '<div class="card-actions market-offer-actions">'+btn((localize("app.buy") + " ")+lot.price.toLocaleString(localeTag())+' ◉','marketBuy',lot.id,!!reason,reason)+(reason?'<small>'+esc(reason)+'</small>':'')+'</div></article>';
}
function marketPanel(){
 panelMode='market';const a=sim.player,pageSize=50,opening=!$('panelDialog').open;
 if(commonMarketClosed(sim)){
  panel(SHOPS.market,localize("app.trade"),("<p class=\"notification\">" + localize("app.the-public-market-is-closed-all") + "</p>"));
  return;
 }
 let html='<div class="category-tabs market-tabs">'+[['buy',localize("app.buy-2")],['sell',localize("app.sell")],['mine',localize("app.my-listings")]].map(([id,label])=>'<button data-do="marketTab" data-value="'+id+'" class="'+(marketTab===id?'active':'')+'">'+label+'</button>').join('')+'</div>';
 if(marketTab==='sell'){
  html+=("<p class=\"muted\">" + localize("app.listings-last-4-game-hours-the") + "</p><div class=\"item-grid\">");let count=0;
  for(const id of Object.keys(a.inventory)){
   const item=itemFor(a,id),n=freeCount(a,id);
   if(!item?.slot||item.starter||item.epic||!n)continue;
   count++;
   const attempt=usedMarketListings(a,id)+1,exhausted=attempt>MARKET_LISTING_LIMIT;
   const detail=itemDetail(item)+(exhausted?(" " + localize("app.listing-limit-reached")):(" " + localize("app.listing-2") + " ")+attempt+'/'+MARKET_LISTING_LIMIT+(" " + localize("app.guide-price") + " ")+marketGuidePrice(item)+' ◉');
   const controls=exhausted?'':'<input type="number" min="1" value="'+Math.max(1,marketGuidePrice(item)-1)+'" aria-label="'+esc(localize("app.price")+' '+item.name)+'" id="price_'+esc(id)+'">'+btn(localize("app.list"),'list',id);
   html+=itemCard(item,item.name+' ×'+n,detail,controls);
  }
  html+='</div>';if(!count)html+=("<p class=\"notification\">" + localize("app.no-spare-gear-to-sell-you") + "</p>");
 }else{
  const buying=marketTab==='buy';
  const offers=buying?marketUpgradeOffers(a,sim.market):sim.market.filter(lot=>lot.seller===a.id)
   .map(lot=>({lot,item:marketItem(lot)})).filter(offer=>offer.item)
   .sort((x,y)=>x.lot.price-y.lot.price||x.lot.id-y.lot.id);
  const activeCategories=marketCategory==='all'?marketCategories:[marketCategory];
  const groups=activeCategories.map(category=>offers.filter(({item})=>categoryOf(item)===category));
  const matching=groups.flat(),last=Math.max(0,Math.ceil(matching.length/pageSize)-1);
  marketPage=Math.max(0,Math.min(last,marketPage));
  if(buying)html+=("<p class=\"market-grade muted\">" + localize("app.level") + " ")+a.level+(" " + localize("app.available-grades") + " ")+GRADES.slice(0,gradeForLevel(a.level)+1).join(', ')+'</p>';
  html+=categoryTabs(marketCategory,'marketCategory',['all',...marketCategories]);
  if(matching.length){
   html+=("<div class=\"market-page\"><span>" + localize("app.listings") + " ")+matching.length+'</span>'+(last?'<div class="toolbar">'+btn(localize("app.back"),'marketPage',marketPage-1,marketPage===0)+("<span>" + localize("app.page") + " ")+(marketPage+1)+' / '+(last+1)+'</span>'+btn(localize("app.next"),'marketPage',marketPage+1,marketPage===last)+'</div>':'')+'</div>';
   const pageOffers=matching.slice(marketPage*pageSize,(marketPage+1)*pageSize);
   const sellers=buying?new Map(sim.allActors.map(actor=>[actor.id,actorDisplayName(actor)])):null;
   for(const category of activeCategories){
    const group=pageOffers.filter(({item})=>categoryOf(item)===category);
    if(!group.length)continue;
    html+='<section class="market-group"><h3>'+categories[category]+'</h3><div class="item-grid">';
    for(const offer of group){
     const {lot,item}=offer;
     html+=buying?marketOfferCard(a,offer,sellers.get(lot.seller)||localize("app.traveler")):
      itemCard(item,item.name,[itemDetail(item),lot.price.toLocaleString(localeTag())+' ◉',listingLabel(lot)].filter(Boolean).join(' · '),
       '<small class="market-review" data-market-review="'+marketListingReviewAt(sim,lot)+'" data-attempt="'+lot.attempt+'">'+
       marketReviewLabel(marketListingReviewAt(sim,lot),lot.attempt)+'</small>'+btn(localize("app.delist"),'unlist',lot.id));
    }
    html+='</div></section>';
   }
  }else html+='<p class="notification">'+(buying?localize("app.no-suitable-upgrades-in-this-category"):localize("app.you-have-no-listings-in-this"))+'</p>';
 }
 panel(SHOPS.market,localize("app.travelers-market"),html);
 if(opening)$('panelBody').scrollTop=0;
}
function bardServicesPanel(){panelMode='bardServices';panel(SHOPS.bardServices,localize('bard-services.title'),bardServiceMarkup(sim,btn));}
function smithPanel(){
 panelMode='smith';
 const a=sim.player,groups={weapon:[],jewelry:[],armor:[]};
 for(const slot of Object.keys(SLOTS)){
  const i=itemFor(a,a.equipment[slot]);if(!i)continue;
  const rank=(i.enchant||0)+1,capped=rank>MAX_ENCHANT;
  const stat=Math.trunc(itemStat(i)),statLabel=i.attack?localize("app.attack-2"):localize("app.defense-2");
  let detail=statLabel+' '+stat,controls='';
  if(!capped){
   const cost=enchantCost(i),chance=enchantChance(i),reason=sim.enchantReason(a,slot);
   const next=instanceItem({baseId:i.baseId||a.equipment[slot],enchant:rank});
   detail+=' → '+Math.trunc(itemStat(next));
   controls='<strong class="enchant-quote">'+cost.toLocaleString(localeTag())+(" " + localize("app.chance") + " ")+Math.round(chance*100)+'%</strong>'+btn(localize("app.enchant-to")+rank,'enchant',slot,!!reason,reason)+(reason?'<small>'+esc(reason)+'</small>':'');
  }
  if(enchantFeedback?.slot===slot)controls+='<output role="status" class="enchant-feedback '+(enchantFeedback.success?'success':'failure')+'">'+esc(enchantFeedback.text)+'</output>';
  (groups[categoryOf(i)]||groups.armor).push(itemCard(i,SLOTS[slot]+' · '+i.name,detail,controls));
 }
 let html=("<p>" + localize("app.you-can-enchant-equipped-gear-success"))+MAX_ENCHANT+(localize("app.a-failed-attempt-costs-the-fee") + "</p>")+
  ("<p>" + localize("app.enchanting-an-s-grade-weapon-or") + "</p>");
 if(a.type==='necromage')html+='<p class="notification">'+esc(localize('inventory.necromage-s3-only'))+'</p>';
 const alchemy=heroClanAlchemyOffer(sim),ready=!alchemy.reason;
 const source=alchemy.learner?localize('clan-alchemy.source',{name:actorDisplayName(alchemy.learner),rank:alchemy.learner.skills.alchemy,enchant:alchemy.enchant}):'';
 html+='<section class="clan-alchemy'+(ready?' is-ready':'')+'"><div><strong>'+localize('clan-alchemy.title')+'</strong><p>'+localize('clan-alchemy.hint')+'</p>'+
  (source?'<small>'+esc(source)+'</small>':'')+(alchemy.reason?'<p class="muted">'+esc(alchemy.reason)+'</p>':'')+'</div>'+
  btn(localize('clan-alchemy.action')+(alchemy.enchant?' · +'+alchemy.enchant:''),'clanAlchemy','',!ready,alchemy.reason)+'</section>';
 for(const [category,cards] of Object.entries(groups))if(cards.length)html+='<section class="smith-category"><h3>'+categories[category]+'</h3><div class="item-grid">'+cards.join('')+'</div></section>';
 panel(SHOPS.smith,localize("app.gear-enchanting"),html);
}
const hpNumber=new Intl.NumberFormat(localeTag(),{maximumFractionDigits:0});
function bossMeter(m,damage){
 const v=bossHealthView(m),hp=hpNumber.format(v.hp),max=hpNumber.format(v.maxHp);
 const fill=damage?'<div class="boss-meter-segments" aria-hidden="true">'+eventDamageSegments(bossDamageView(m,damage))+'</div>':'<i style="width:'+v.percent+'%"></i>';
 return '<div class="boss-meter" role="progressbar" aria-label="'+esc(localize("inspection-ui.health")+' '+v.name)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+v.value+'" aria-valuetext="'+hp+(" " + localize("app.of") + " ")+max+' HP">'+fill+'<span><span>'+v.value+'% · '+hp+(" HP</span><span>" + localize("app.max") + " ")+max+'</span></span></div>';
}
function updateBossHud(){const boss=sim.viewMapId===DUNGEON_MAP?sim.mobs.find(m=>m.alive&&m.type===DUNGEON_BOSS):sim.allMobs.find(m=>m.alive&&m.mapId===sim.viewMapId&&MOB_TYPES[m.type].boss);const el=$('bossHealthHUD');el.hidden=!boss;if(boss)setHTML(el,'<strong>'+esc(boss.name)+'</strong>'+bossMeter(boss));}
function updateEventAlerts(){
 const e=sim.spiderEvent,active=e.phase!=='waiting',recent=e.result?.until>sim.time,remaining=localMobCount(sim,'spiders');
 const strip=(kind,label,cls,detail)=>'<button data-event="'+kind+'" class="event-strip '+cls+'" aria-label="'+esc(detail?label+' · '+detail:label)+'">'+esc(label)+(detail?'<span class="event-strip-detail">'+esc(detail)+'</span>':'')+'</button>';
 let html=worldCycleBeacon(sim)+strip('spiders',active?(e.phase==='boss'?localize("app.giant-spider"):(localize("app.spider-lair-2") + " ")+remaining+(" " + localize("app.targets"))):e.suspended?localize("app.spider-event-paused"):recent?localize("app.spider-defeated-reward"):(localize("app.spider-event-in") + " ")+duration(e.nextAt-sim.time),active?'active':e.suspended?'paused':recent?'reward':'waiting');
 if(sim.ghostHunt.active)html+=strip('phantom',(localize("app.ghosts-remaining") + " ")+localMobCount(sim,'phantom'),'ghosts');
 const c=sim.cryptEvent;if(cryptActive(sim)||c.result?.until>sim.time)html+=strip('crypt',cryptActive(sim)?c.phase==='boss'?localize("app.lich-crypt"):(localize("app.crypt-2") + " ")+localMobCount(sim,'crypt')+(" " + localize("app.targets")):localize("app.lich-defeated-reward"),cryptActive(sim)?'active':'reward');
 const q=sim.castleEvent;if(q.phase!=='empty'||q.result?.until>sim.time)html+=strip('castle',q.phase==='boss'?localize("app.dark-queen"):q.phase==='wave'?(localize("app.bride-s-castle-2") + " ")+localMobCount(sim,'castle')+(" " + localize("app.targets")):q.phase==='armed'?localize("app.castle-cleared-awaiting-the-lich"):localize("app.dark-queen-defeated-reward"),q.phase==='boss'?'active':q.phase==='armed'?'paused':q.phase==='wave'?'ghosts':'reward');
 const tournament=tournamentView(sim);if(tournament&&(sim.tournament.phase!=='finished'||sim.time-sim.tournament.finishedAt<120))html+=strip('tournament',tournament.label,'tournament');
 const late=lateAlert(sim);if(late)html+=strip('late',late.label,late.style,late.detail);
 const dungeon=dungeonWindow(sim);if(dungeon.open||dungeon.closing)html+=strip('dungeon',dungeon.open?localize("app.dungeons-open"):localize("app.dungeons-closing"),'dungeon');
 if($('eventAlerts').innerHTML!==html)$('eventAlerts').innerHTML=html;updateBossHud();
}
$('eventAlerts').onclick=e=>{const kind=e.target.closest('[data-event]')?.dataset.event;if(kind==='tournament')tournamentPanel();else if(kind==='dungeon')dungeonPanel();else if(kind==='late')spiderEventPanel(lateEvent(sim)?.kind||sim.lateEvents.lastResult?.kind||'gold');else if(kind==='cycle'){worldTab='events';server();}else if(kind)spiderEventPanel(kind);};
function setDungeonTab(tab){
 if(!Object.hasOwn(DUNGEON_TABS,tab))return;
 dungeonTab=tab;
 try{localStorage.setItem(dungeonTabKey,tab);}catch{}
}
function dungeonPanel(inWorld=false){
 panelMode=inWorld?'server':'dungeon';
 panel(localize("app.dungeons"),inWorld?localize("app.living-world"):localize("app.trayden"),(inWorld?worldTabs():'')+dungeonPanelMarkup(sim,btn,dungeonTab,displaySettings.dungeonPreferences.expandRosters));
}
function dungeonAction(action,value,confirmedIncomplete=false){
 if(tournamentLocked(sim))return;
 if(action==='dungeonExit'){confirmDungeonExit();return;}
 if(action==='dungeonLaunch'&&!confirmedIncomplete){
  const party=dungeonPartyOf(sim,sim.player);
  if(party?.manual&&party.leaderId===sim.player.id&&party.members.length<DUNGEON_PARTY_SIZE&&canLaunchDungeon(sim,party)){
   pendingDungeonLaunch={id:party.id,members:JSON.stringify([...party.members].sort())};
   setText($('dungeonLaunchPrompt'),localize('dungeon-ui.incomplete-prompt',{count:party.members.length,total:DUNGEON_PARTY_SIZE}));
   open('dungeonLaunchDialog');return;
  }
 }
 const actor=actorById(value);
 let ok=false;
 if(action==='dungeonCreate')ok=createHeroDungeon(sim,value==='auto');
 else if(action==='dungeonJoin')ok=actor&&joinHeroDungeon(sim,dungeonPartyOf(sim,actor),actor);
 else if(action==='dungeonAdd'||action==='dungeonRemove')ok=editHeroDungeon(sim,actor,action==='dungeonAdd');
 else if(action==='dungeonLeave')ok=leaveHeroDungeon(sim);
 else if(action==='dungeonTakeLead')ok=takeDungeonLeadership(sim);
 else if(action==='dungeonLaunch')ok=launchHeroDungeon(sim,{confirmedIncomplete});
 else if(action==='dungeonTravel')ok=requestDungeonTravel(sim,value==='1');
 if(!ok)toast(localize("app.action-unavailable-the-party-or-entrance"));
 else if(action==='dungeonLaunch'||(action==='dungeonTravel'&&value==='1')){pendingNpc=null;close($('panelDialog'));}
 else if(action==='dungeonJoin'){setDungeonTab('own');$('panelBody').scrollTop=0;}
 if($('panelDialog').open)refreshPanel();
 updateUI();
 if(ok)save();
}
function syncDungeonRoomChoice(locked){
 const dialog=$('dungeonRouteDialog');
 const choice=chosen&&!locked&&!document.hidden&&!warper?.active?dungeonRoomChoice(sim):null;
 if(!choice){if(dialog.open)dialog.close();return;}
 setProperty($('dungeonRouteExit'),'hidden',!canExitHeroDungeon(sim));
 const shop=$('dungeonPartyShop');
 setProperty($('dungeonShopping'),'hidden',!dungeonFloorStartChoice(dungeonPartyOf(sim,sim.player)));
 setProperty(shop,'disabled',!!choice.shoppingUsed);
 setText(shop,choice.shoppingUsed?localize("dungeon-ui.shopping-complete"):localize("dungeon-ui.party-shopping"));
 if(dialog.open)return;
 setText($('dungeonRouteTitle'),choice.options===null?localize("dungeon-ui.next-room"):localize("index.choose-a-passage"));
 setText($('dungeonRouteDestination'),(localize("app.floor") + " ")+choice.floor+(" " + localize("app.room") + " ")+choice.room+' · '+dungeonExitCountdown(sim));
 setHTML($('dungeonRouteOptions'),dungeonRoomChoiceMarkup(choice));
 open('dungeonRouteDialog');
}
function finishDungeonTransition(){
 const dialog=$('dungeonRouteDialog');
 if(dialog.open)dialog.close();
 last=performance.now();
 keys.clear();updateWorldWakeups();
 select(null);canvas.focus({preventScroll:true});
 save();
}
$('dungeonLaunchDialog').addEventListener('close',()=>{pendingDungeonLaunch=null;});
$('dungeonLaunchForm').onsubmit=event=>{
 event.preventDefault();
 const pending=pendingDungeonLaunch;pendingDungeonLaunch=null;$('dungeonLaunchDialog').close();
 if(event.submitter?.value!=='yes'||!pending)return;
 const party=dungeonPartyOf(sim,sim.player);
 if(party?.id!==pending.id||JSON.stringify([...party.members].sort())!==pending.members){
  toast(localize('dungeon-ui.launch-roster-changed'));if($('panelDialog').open)refreshPanel();return;
 }
 dungeonAction('dungeonLaunch','',true);
};
function confirmDungeonExit(){
 const party=dungeonPartyOf(sim,sim.player);
 if(!canExitHeroDungeon(sim,party)){toast(localize("app.action-unavailable-the-party-or-entrance"));return;}
 pendingDungeonExit=party.id;
 open('dungeonExitDialog');
}
$('dungeonRouteExit').onclick=confirmDungeonExit;
$('dungeonExitDialog').addEventListener('close',()=>{if(!$('dungeonExitDialog').open)pendingDungeonExit=null;});
$('dungeonExitForm').onsubmit=event=>{
 event.preventDefault();
 const partyId=pendingDungeonExit;
 pendingDungeonExit=null;
 $('dungeonExitDialog').close();
 if(event.submitter?.value!=='yes'||partyId===null)return;
 if(!exitHeroDungeon(sim,partyId)){toast(localize("app.action-unavailable-the-party-or-entrance"));return;}
 pendingNpc=null;
 sim.stopObserving();
 if($('panelDialog').open)close($('panelDialog'));
 finishDungeonTransition();
};
$('dungeonPartyShop').onclick=()=>{
 if(!shopDungeonParty(sim))return;
 updateUI();save();
};
$('dungeonRouteDialog').addEventListener('cancel',event=>event.preventDefault());
$('dungeonRouteOptions').onclick=event=>{
 const button=event.target.closest('[data-dungeon-route]');
 if(!button||!chooseDungeonRoom(sim,button.dataset.dungeonRoute==='auto'?null:Number(button.dataset.dungeonRoute)))return;
 finishDungeonTransition();
};
function eventRules(groups){return ("<section class=\"event-rules\"><h3>" + localize("app.event-rules") + "</h3>")+groups.map(([title,text])=>'<section><h4>'+title+'</h4><p>'+text+'</p></section>').join('')+'</section>';}
function eventDamageSegments(view){
 const remaining=view.remaining?'<span class="boss-hp-remaining" style="width:'+view.remaining+(("%\" title=\"" + localize("app.health-remaining")) + " ")+view.remaining.toFixed(1)+'%"></span>':'';
 const clans=view.segments.map(s=>{
  const clan=sim.clans.find(c=>String(c.id)===s.id);
  return '<span style="width:'+s.percent+'%;background:'+s.color+'" title="'+esc(clan?.name||localize("app.clan-disbanded"))+' · '+Math.floor(s.amount)+(" " + (localize("app.damage-tooltip") + "\">") + "</span>");
 }).join('');
 const uncredited=view.uncredited?'<span class="uncredited-damage" style="width:'+view.uncredited+(("%\" title=\"" + localize("app.damage-outside-the-clan-standings") + "\">") + "</span>"):'';
 return remaining+clans+uncredited;
}
function eventDamageMeter(boss,view){
 const label=boss?(localize("app.boss-health") + " ")+bossHealthView(boss).value+'%':localize("app.final-clan-contributions");
 return '<div class="damage-heading"><strong>'+label+("</strong><span>" + localize("app.colors-show-damage-dealt") + "</span></div><div class=\"clan-damage-meter\" role=\"img\" aria-label=\"")+esc(label)+'">'+eventDamageSegments(view)+'</div><div class="damage-key">'+(boss?("<span><i class=\"boss-hp-remaining\"></i>" + localize("app.hp-remaining") + "</span>"):'')+(view.uncredited?("<span><i class=\"uncredited-damage\"></i>" + localize("app.no-clan-no-data") + "</span>"):'')+'</div>';
}
function eventDamageMarkup(e,boss){
 const view=bossDamageView(boss,e.damage),scores=Object.entries(e.damage).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]);
 const health=boss&&bossHealthView(boss),previousMax=e.result?.bossMaxHp;
 const groups=boss?bossDamageGroups(sim,e.damage):e.result?.damageByAlliance||[];
 const hpLabel=health?(localize("app.boss-hp") + " ")+hpNumber.format(health.hp)+' / '+hpNumber.format(health.maxHp):
  previousMax>0?(localize("app.last-boss-max-hp") + " ")+hpNumber.format(previousMax):'';
 let html=hpLabel?'<p class="event-boss-hp">'+hpLabel+'</p>':'';
 if(boss||scores.length)html+=eventDamageMeter(boss,view);
 if(groups.some(group=>group.faction))html+=("<h3>" + localize("app.alliance-standings") + "</h3><div class=\"alliance-damage\">")+groups.map(group=>'<div><strong>'+esc(group.name)+'</strong> · '+hpNumber.format(Math.floor(group.damage))+(" " + localize("app.damage") + "</div>")).join('')+'</div>';
 html+=("<h3>" + localize("app.boss-damage-by-clan") + "</h3><div class=\"event-clans\">");
 html+=scores.length?scores.map(([id,damage],index)=>{const c=sim.clans.find(c=>String(c.id)===id);return '<div class="event-clan-row"><span class="clan-place">'+(index+1)+'</span><div><strong><i class="clan-swatch" style="--clan-color:'+clanChartColor(id)+'"></i>'+esc(c?.name||localize("app.clan-disbanded"))+'</strong><span>'+Math.floor(damage).toLocaleString(localeTag())+(" " + localize("app.damage-2") + " ")+(100*damage/view.total).toFixed(1)+'%</span></div>'+(c?btn(localize("app.view-clan"),'eventClan',c.id):'')+'</div>';}).join(''):("<p>" + localize("app.no-damage-dealt-yet") + "</p>");
 return html+'</div>';
}
function eventResult(e,name,item,verb=localize("app.defeated")){if(!(e.result?.until>sim.time))return '';const r=e.result;return '<div class="event-result"><h3>'+name+' '+verb+'</h3>'+(r.allianceId?("<p>" + localize("app.the-winning-alliance-is"))+esc(ALLIANCE_LABELS[r.allianceId])+'»</p>':'')+(r.actorId?'<p>'+item+(" " + localize("app.received") + " ")+btn(r.actorName,'inspect',r.actorId)+(" " + localize("app.clan-2") + " ")+btn(r.clanName,'eventClan',r.clanId)+'</p>':r.selection?.pending?("<p>" + localize("app.item-stored-in-the-clan-vault") + " ")+btn(r.clanName,'eventClan',r.clanId)+(localize("app.all-members-already-own-this-epic") + "</p>"):("<p>" + localize("app.no-clan-reward-awarded") + "</p>"))+(r.actorId&&r.selection?.scheme==='clanAuction53'?("<p class=\"auction-result\">" + localize("app.auction") + " ")+esc(r.selection.votes)+(" " + localize("app.point-s-paid-to-clan") + " ")+esc(r.selection.paid)+(" " + localize("app.coins-spent") + " ")+esc(r.selection.pvpSpent)+(" " + localize("app.clan-pvp-points") + "</p>"):'')+("<small>" + localize("app.notice-visible-for") + " ")+duration(r.until-sim.time)+'</small></div>';}
const allianceLootRule=()=>sim.worldSettings.alliances?(" " + localize("app.after-the-first-tournament-allied-clans")):'';
const lootRule=localize("app.spare-epic-jewelry-can-be-transferred");
function castleEventPanel(){
 const e=sim.castleEvent,boss=sim.allMobs.find(m=>m.type==='darkQueen'&&m.alive),remaining=localMobCount(sim,'castle');
 const state=e.phase==='boss'?localize("app.dark-queen-other-events-paused"):e.phase==='wave'?(localize("app.castle-clearing") + " ")+remaining+' / 211':e.phase==='armed'?localize("app.castle-cleared-awaiting-another-lich-victory"):localize("app.the-castle-is-empty-until-the");
 let html='<p class="notification event-state">'+state+'</p>'+eventResult(e,localize("app.dark-queen"),localize("app.villain-s-earring"),localize("app.defeated-2"))+eventDamageMarkup(e,boss);
 if(castleActive(sim)){const cohort=sim.allActors.filter(a=>!a.isPlayer&&a.castleParticipation?.cycle===e.cycle);html+=("<p class=\"event-cohort\">" + localize("app.taking-part") + " ")+cohort.filter(a=>a.castleParticipation.accepted).length+(" " + localize("app.of") + " ")+cohort.length+(" " + localize("app.eligible-bots-breath-of-darkness-in") + " ")+duration(e.nextBreathAt-sim.time)+'.</p>';}
 const lock=castleLockRemaining(sim,sim.player);
 if(lock)html+=("<p class=\"notification\">" + localize("app.re-entry-in") + " ")+duration(lock)+'.</p>';
 html+='<div class="toolbar">'+btn(localize("app.route-to-bride-s-castle"),'route','castle',!!lock,entryReason(sim,sim.player,'castle'))+'</div>'+eventRules([
 [localize("app.1-clearing-the-castle"),localize("app.defeating-the-lich-spawns-100-succubi")],
 [localize("app.2-dark-queen"),localize("app.after-clearing-the-castle-the-lich")+worldBossHpPerLevel(MOB_TYPES.darkQueen,sim.worldSettings)+localize("app.every-minute-breath-of-darkness-removes")],
 [localize("app.3-bot-participation"),localize("app.bots-gather-for-the-dark-queen")],
 [localize("app.4-reward"),lootRule+allianceLootRule()+(" " + localize("app.villain-s-earring-a-iii-has"))],
 [localize("app.5-after-victory"),localize("app.ashen-fields-opens-to-the-right")]]);
 panel(localize("app.bride-s-castle-event"),localize("app.third-event-in-the-rotation"),html);
}
function spiderEventPanel(kind=eventKind){
 eventKind=kind;panelMode='event';
 const lateSpec=LATE_EVENTS.find(spec=>spec.id===kind);
 if(lateSpec){panel(lateSpec.name+' '+localize('app.event'),localize('app.mass-pvp'),lateEventMarkup(sim,{button:btn,bossMeter,routeReason:id=>atlasTravelReason(sim,id)},kind));return;}
 if(kind==='castle'){castleEventPanel();return;}
 if(kind==='phantom'){panel(localize("app.spirit-world-reflections"),localize("app.hunt-between-events"),("<p class=\"notification event-state\">" + localize("app.ghosts-remaining-2") + " ")+localMobCount(sim,'phantom')+' / 200</p><div class="toolbar">'+btn(localize("app.route-to-the-spirit-world"),'route','phantom')+'</div>'+eventRules([[localize("app.reflections"),localize("app.defeating-the-spider-spawns-200-reflections")],[localize("app.on-to-the-crypt"),localize("app.destroying-all-reflections-before-the-spider")]]));return;}
 const crypt=kind==='crypt',e=crypt?sim.cryptEvent:sim.spiderEvent,active=e.phase!=='waiting',type=crypt?'lichKing':'spiderKing',name=crypt?localize("app.lich"):localize("app.giant-spider"),mapId=crypt?'crypt':'spiders',boss=sim.allMobs.find(m=>m.type===type&&m.alive),remaining=localMobCount(sim,mapId);
 let html='<p class="notification event-state">'+(e.phase==='wave'?(localize("app.clearing-remaining") + " ")+remaining+(" " + localize("app.monsters")):e.phase==='boss'?name+(" " + localize("app.health-does-not-regenerate")):crypt?localize("app.waiting-for-200-reflections-to-be"):e.suspended?localize("app.spider-countdown-paused-until-this-event"):(localize("app.next-event-in") + " ")+duration(e.nextAt-sim.time))+'</p>';
 const gate=bossGateStatus(sim,kind);if(gate)html+='<p class="event-gate-countdown" role="status">'+esc(gate.text)+("<small>" + localize("app.the-general-lock-takes-effect-when") + "</small></p>");
 html+=eventResult(e,name,crypt?localize("app.amulet-of-the-dead"):localize("app.beetle-king-s-ring"))+eventDamageMarkup(e,boss);
 const key=crypt?'cryptParticipation':'spiderParticipation',participation=sim.allActors.filter(a=>!a.isPlayer&&a[key]?.cycle===e.cycle),accepted=participation.filter(a=>a[key].accepted).length;
 if(active){const high=participation.filter(a=>a.level>=101);html+=("<p class=\"event-cohort\">" + localize("app.taking-part") + " ")+accepted+(" " + localize("app.of") + " ")+participation.length+(" " + localize("app.eligible-bots-level-101-agreed") + " ")+high.filter(a=>a[key].accepted).length+(localize("app.on-the-map") + " ")+high.filter(a=>a.mapId===mapId&&!a.journey&&a.alive).length+(localize("app.en-route-2") + " ")+high.filter(a=>a.journey?.to===mapId).length+'.</p>';}
 const lock=crypt?cryptLockRemaining(sim,sim.player):spiderLockRemaining(sim,sim.player),flag=pvpTravelReason(sim,sim.player);
 html+='<div class="toolbar">'+btn(lock?(localize("app.entry-in") + " ")+duration(lock):(localize("app.en-route") + " ")+MAPS[mapId].name,'route',mapId,!!lock||!!flag,flag)+'</div>'+eventRules([
 [localize("app.1-start-and-clearing"),crypt?localize("app.crypt-levels-71-80-opens-after"):localize("app.spider-lair-levels-21-30-starts")],
 [localize("app.2-boss"),(crypt?(localize("app.after-the-clearing-the-level-80") + " "):(localize("app.after-the-clearing-the-level-30") + " "))+localize("app.starting-hp-equals-the-sum-of")+worldBossHpPerLevel(MOB_TYPES[type],sim.worldSettings)+'.'],
 [localize("app.3-death-and-entry"),(localize("app.characters-enter-from-one-of-the") + " ")+(crypt?(localize("app.you-can-wait-at-the-mourning") + " "):(localize("app.entry-is-unrestricted-outside-the-event") + " "))+localize("app.when-the-boss-spawns-characters-outside")],
 [localize("app.4-bot-participation"),(localize("app.on-clearing-start-and-every-5") + " ")+(crypt?'60':'20')+(localize("app.for-clan-members-below-the-threshold") + " ")+(crypt?localize("app.60-percent-60-level"):localize("app.70-percent-20-level"))+(" " + localize("app.percentage-points-unaffiliated-characters-below-the"))+(crypt?'20':'10')+(" " + localize("app.percentage-points-participation-decisions-persist-and"))],
 [localize("app.5-reward"),lootRule+allianceLootRule()+' '+(crypt?localize("app.amulet-of-the-dead-b-iii"):localize("app.beetle-king-s-ring-d-i"))],
 [localize("app.6-after-victory"),crypt?localize("app.the-one-hour-spider-countdown-restarts"):localize("app.two-hundred-reflections-spawn-in-the")]]);
 panel(MAPS[mapId].name+(" " + localize("app.event")),localize("app.mass-pvp"),html);
}
function clanMemberBadges(member,clan,mage,priestess,bard,compact=false){
 const badges=[];
 const leader=member.id===clan.leader;
 if(leader)badges.push(['leader',localize("app.leader")]);
 if(member===mage)badges.push(['mage',compact?localize("app.clan-mage"):localize("app.top-mage")]);
 if(member===priestess)badges.push(['priestess',compact?localize("app.clan-cleric"):localize("app.top-cleric")]);
 if(member===bard)badges.push(['bard',compact?localize("app.clan-bard"):localize("app.top-bard")]);
 if(!leader&&isClanOfficer(member,clan))badges.push(['officer',localize("app.officer")]);
 if(!compact&&isJuniorOfficer(member,clan))badges.push(['junior',localize('junior-officers.badge'),false]);
 return badges.map(([role,label,protectedRole=true])=>'<small class="clan-role clan-role-'+role+'">'+label+(compact||!protectedRole?'':(" " + localize("app.protected")))+'</small>').join('');
}
const clanBidAmount=n=>Number(n||0).toLocaleString(localeTag())+' ◉';
function closeClanAction(){
 const {actor,scroll}=clanAction;clanAction=null;
 panelMode='inventory';inspect(actor);$('panelBody').scrollTop=scroll;
}
function clanActionPanel(refresh=false){
 const {actor,kind}=clanAction,clan=sim.clans.find(c=>c.id===sim.player.clanId);
 panelMode='clanAction';
 let html='';
 if(kind==='kick'){
  const officer=isClanOfficer(actor,clan),reason=clanKickReason(sim,actor);
  clanAction.officer=officer;
  html='<div class="clan-confirm '+(officer?'officer-warning':'')+'"><p><strong>'+esc(actorDisplayName(actor))+("</strong> " + localize("app.will-be-removed-from-the-clan"))+
   (officer?(" " + localize("app.the-officer-will-lose-their-rank")):'')+(" " + localize("app.the-member-s-clan-pvp-points") + "</p></div>")+
   (reason?'<p class="notification">'+esc(reason)+'</p>':'')+
   '<div class="toolbar">'+btn(localize("app.confirm-removal"),'clanActionConfirm',actor.id,!!reason,reason)+btn(localize("app.cancel"),'clanActionCancel')+'</div>';
  }else if(kind==='class'){
   if(refresh||!clanAction.quote)clanAction.quote=clanClassChangePlan(sim,actor,clanAction.type);
   html=clanClassChangeMarkup(actor,clanAction.type,clanAction.quote,btn);
  }else if(kind==='junior'){
   if(refresh||!clanAction.quote)clanAction.quote=juniorOfficerPlan(sim,actor);
   const q=clanAction.quote;
   html='<section class="junior-officer-offer"><p><strong>'+esc(actorDisplayName(actor))+'</strong></p><dl class="recruitment-offer"><div><dt>'+esc(localize('junior-officers.personal-cost'))+'</dt><dd>'+clanBidAmount(q.cost)+'</dd></div><div><dt>'+esc(localize('app.clan-bank'))+'</dt><dd>'+clanBidAmount(q.bank)+'</dd></div></dl>'+
    '<p>'+esc(localize('junior-officers.chance'))+'</p><p>'+esc(localize('junior-officers.upkeep'))+'</p><p>'+esc(localize('junior-officers.limits'))+'</p>'+
    (q.reason?'<p class="notification">'+esc(q.reason)+'</p>':'')+
    '<div class="toolbar">'+btn(localize('junior-officers.confirm',{amount:clanBidAmount(q.cost)}),'clanActionConfirm',actor.id,!!q.reason,q.reason)+btn(localize('app.cancel'),'clanActionCancel')+'</div></section>';
  }else{
   if(refresh||!clanAction.quote)clanAction.quote=playerRecruitmentPlan(sim,actor,clanAction.paymentMode);
  const q=clanAction.quote,offered=Math.min(q.total,q.available);
  const paymentModes=[['minimum',localize("app.minimum-bid"),q.minimumBid],['full',localize("app.full-amount"),q.available]].map(([id,label,amount])=>{
   const selected=q.mode===id;
   return '<button type="button" data-do="clanActionPayment" data-value="'+id+'" class="'+(selected?'active':'')+'" aria-pressed="'+selected+'">'+label+' · '+clanBidAmount(amount)+'</button>';
  }).join('');
  const rivals=q.rivals.map(({clan,bank,reason,outbids})=>{
   const status=reason||(outbids?localize("app.outbids-you"):bank===offered?localize("app.tied-with-your-bid"):localize("app.below-your-bid"));
   return '<li class="'+(bank>q.available?'higher-bank':'')+(outbids?' outbid':'')+'"><span>'+esc(clan.name)+'</span><strong>'+clanBidAmount(bank)+'</strong><small>'+esc(status)+'</small></li>';
  }).join('');
  html='<p><strong>'+esc(actorDisplayName(actor))+'</strong> · '+actor.level+(" " + localize("app.lv-3") + " ")+esc(heroName(actor))+'</p>'+
   ("<dl class=\"recruitment-offer\"><div><dt>" + localize("app.clan-bank") + "</dt><dd>")+clanBidAmount(q.bank)+("</dd></div><div><dt>" + localize("app.hero-s-cash") + "</dt><dd>")+clanBidAmount(q.cash)+("</dd></div><div><dt>" + localize("app.level-minimum") + "</dt><dd>")+clanBidAmount(q.minimum)+'</dd></div></dl>'+
   ("<div class=\"category-tabs\" role=\"group\" aria-label=\"" + localize("app.recruitment-amount") + "\">")+paymentModes+'</div>'+
   (!q.reason?("<p>" + localize("app.candidate-receives") + " ")+clanBidAmount(q.total)+(" " + localize("app.bank") + " ")+clanBidAmount(q.payment.bankContribution)+(" " + localize("app.from-your-wallet") + " ")+clanBidAmount(q.payment.playerContribution)+'</p>':'')+
   (q.replace&&!q.reason?("<p class=\"clan-confirm\">" + localize("app.slot-freed-by") + " ")+esc(actorDisplayName(q.replace))+' · '+q.replace.level+(" " + localize("app.lv") + "</p>"):'')+
   (rivals?("<h3>" + localize("app.other-clan-banks") + "</h3><ul class=\"recruitment-rivals\">")+rivals+'</ul>':'')+
   (q.reason?'<p class="notification">'+esc(q.reason)+'</p>':'')+
   '<div class="toolbar">'+btn(localize("app.confirm-recruitment"),'clanActionConfirm',actor.id,!!q.reason,q.reason)+
   btn(localize("app.refresh-bid"),'clanActionRefresh')+btn(localize("app.cancel"),'clanActionCancel')+'</div>';
 }
  panel(kind==='class'?localize('class-change.title'):kind==='kick'?localize("app.remove-from-clan"):kind==='junior'?localize('junior-officers.title'):localize("app.clan-recruitment"),localize("app.clan-management"),html);
}
let clanEnhancementId=null,clanEnhancementReturn=null,clanEnhancementSource='bank';
function clanEnhancementPanel(id=clanEnhancementId){
 const clan=sim.clans.find(c=>c.id===Number(id));
 if(!clan||!clanEnhancementsUnlocked(clan)){clans();return;}
 if(panelMode!=='clanEnhancements'||clanEnhancementId!==clan.id){clanEnhancementReturn=captureClanPanel();clanEnhancementSource='bank';}
 clanEnhancementId=clan.id;panelMode='clanEnhancements';
 panel(clan.name,localize('clan-enhancements.title'),clanEnhancementMarkup(sim,clan,btn,clanEnhancementSource));
}
function clans(){
 if(!ready)return;
 panelMode='clans';const a=sim.player,own=sim.clans.find(c=>c.id===a.clanId),ranked=sim.playerRank();
 let html=("<label class=\"clan-expand-option\" title=\"" + localize("app.automatically-expand-your-clan-in-the") + "\"><input id=\"expandOwnClan\" type=\"checkbox\" ")+(expandOwnClan?'checked':'')+("> " + localize("app.expand-clan") + "</label>");
 if(own){
  if(own.leader!==a.id)html+='<div class="toolbar">'+btn(localize("app.leave-clan"),'clanLeave')+'</div>';
 }
 else{const reason=sim.clanCreationReason(a);html+=("<div class=\"toolbar\"><input id=\"clanName\" maxlength=\"40\" placeholder=\"" + localize("app.clan-name") + "\" aria-label=\"" + localize("app.clan-name") + "\">")+btn(localize("app.found-a-clan"),'clanCreate','',!!reason,reason)+'</div>'+(reason?'<p>'+esc(reason)+'</p>':'');}
 for(const [i,c]of sim.clanRank().entries()){
  const members=ranked.filter(member=>member.clanId===c.id),plan=sim.clanJoinPlan(a,c.id);
  const mage=bestClanSupport(members,'mage'),priestess=bestClanSupport(members,'priestess'),bard=bestClanSupport(members,'bard');
   const unlocked=clanEnhancementsUnlocked(c),manage=unlocked&&own===c&&canManageClanEnhancements(sim,c);
   const enhancementButton=unlocked?btn(localize(manage?'clan-enhancements.manage':'clan-enhancements.view'),'clanEnhancements',c.id).replace('<button','<button class="'+(manage?'clan-upgrade-manage':'clan-upgrade-view')+'"'):'';
   html+='<article data-ui-key="clan-'+c.id+'" class="tile clan-card '+(c.id===a.clanId?'own-clan':'')+'"><header class="clan-card-title"><h3>'+(c.id===a.clanId?('<span class="own-clan-badge">'+localize('app.your-clan')+'</span>'):'')+'<i class="clan-swatch" style="--clan-color:'+clanChartColor(c.id)+'"></i>'+(i+1)+'. '+esc(c.name)+'</h3><div class="clan-card-actions">'+btn(localize('app.details'),'clanLedger',c.id)+enhancementButton+'</div></header>'+
    '<div class="clan-totals"><span>'+localize('app.level')+' <b>'+c.level+'</b></span><span>'+localize('app.rating')+' <b>'+c.points+'</b></span><span>'+localize('app.progress')+' <b>'+c.currency+'</b></span><span>'+localize('app.members')+' <b>'+members.length+' / '+sim.clanCapacity(c)+'</b></span></div>'+
    '<div class="clan-finances"><span>'+localize('app.treasury')+' <b>'+(c.gold||0).toLocaleString(localeTag())+' ◉</b></span><span>'+localize('app.clan-bank-2')+' <b>'+(c.bank||0).toLocaleString(localeTag())+' ◉</b></span><span>'+localize('app.last-payout')+' <b>'+(c.lastDividendShare==null?'—':c.lastDividendShare.toLocaleString(localeTag())+' '+localize('app.per-member'))+'</b></span></div>';
  html+='<details data-disclosure="clan-'+c.id+'" '+(c.id===a.clanId&&expandOwnClan?'open':'')+("><summary>" + localize("app.roster-and-contributions") + "</summary><div class=\"rating-table-scroll\"><table class=\"rating-table clan-table\"><thead><tr><th>" + localize("app.character-name") + "</th><th>" + localize("app.class") + "</th><th>" + localize("app.level-and-xp") + "</th><th title=\"" + localize("app.taxes-and-epic-payments-paid-to") + "\">" + localize("app.clan-contribution") + "</th><th title=\"" + localize("app.sum-of-pvp-victims-levels-earned") + "\">" + localize("app.clan-pvp") + "</th><th title=\"" + localize("app.cash-plus-the-bot-s-bank") + "\">" + localize("app.savings") + "</th><th>" + localize("app.inspect-2") + "</th></tr></thead><tbody>");
  const callLabel=esc(localize('app.call-clan-member'));
  const mostFunds=Math.max(0,...members.map(auctionFunds)),mostPvp=Math.max(0,...members.map(b=>b.clanPvpPoints||0));
  html+=members.map(b=>'<tr data-ui-key="member-'+esc(b.id)+'" class="'+(b.isPlayer?'is-player':'')+'"><td class="rating-name">'+esc(actorDisplayName(b))+clanMemberBadges(b,c,mage,priestess,bard)+'</td><td>'+esc(heroName(b))+'</td><td class="rating-level"><strong>'+b.level+(" " + localize("app.lv") + "</strong><small>")+b.xp.toLocaleString(localeTag())+' XP</small></td><td>'+Math.floor(b.clanGoldContributed||0).toLocaleString(localeTag())+'</td><td class="'+(mostPvp>0&&(b.clanPvpPoints||0)===mostPvp?'clan-auction-leader':'')+'">'+Math.floor(b.clanPvpPoints||0).toLocaleString(localeTag())+'</td><td class="'+(mostFunds>0&&auctionFunds(b)===mostFunds?'clan-auction-leader':'')+'">'+Math.floor(auctionFunds(b)).toLocaleString(localeTag())+'</td><td><span class="clan-member-actions">'+btn(localize("app.inspect-2"),'inspect',b.id)+(own===c&&!b.isPlayer?'<button class="clan-call" type="button" data-do="clanCall" data-value="'+esc(b.id)+'" title="'+callLabel+'" aria-label="'+callLabel+'">+</button>':'')+'</span></td></tr>').join('');html+='</tbody></table></div></details>';
  if(!a.clanId){
   html+=btn(plan.replace?(localize("app.join-in-place-of") + " ")+actorDisplayName(plan.replace):localize("app.join"),'clanJoin',c.id,!!plan.reason,plan.reason)+(plan.reason?'<p>'+esc(plan.reason)+'</p>':'');
   if(plan.recruitment)html+='<p class="notification">'+esc(localize('clan-hiring.join-payment',{amount:Math.floor(plan.amount).toLocaleString(localeTag())}))+'</p>';
  }
  html+='</article>';
 }
 panel(localize("app.frontier-clans"),localize("app.alliances-and-member-contributions"),html);
}
function clanLedgerPanel(){
 const clan=sim.clans.find(c=>c.id===clanLedgerId);
 if(!clan){clans();return;}
 panelMode='clanLedger';
 const names=new Map(sim.allActors.map(a=>[a.id,actorDisplayName(a)]));
 panel(clan.name,localize("app.clan-transactions"),clanLedgerMarkup(clan,{funds:clanFunds(sim.members(clan)),page:clanLedgerPage,clock:worldClock,button:btn,actorName:id=>names.get(id),legacy:clanLedgerLegacy}));
}
let transferFile=null,transferSummary=null,transferError='',transferName='',transferRead=0,worldBusy=false,warper=null,warpSpeed=10,warpConfirmed=false,lastWarpPaint=0;
const worldClock=seconds=>{const n=Math.max(0,Math.floor(seconds));return Math.floor(n/3600)+':'+String(Math.floor(n/60)%60).padStart(2,'0')+':'+String(n%60).padStart(2,'0');};
let shownJournal=null,journalCount=0,journalUnread=0,journalUnreadAlert=false,journalRendered=-1,journalOpen=false,journalPage=0,journalAttentionTimer;
function highlightJournal(alert=false){
 const hud=$('worldJournalHud');
 setAttribute(hud,'data-attention',alert||hud.dataset.attention==='alert'?'alert':'true');
 clearTimeout(journalAttentionTimer);
 journalAttentionTimer=setTimeout(()=>setAttribute(hud,'data-attention','false'),4000);
}
function journalClanLink(actors){
 return (record,at)=>{
  actors??=new Map(sim.allActors.map(actor=>[actor.id,actor]));
  return historicalActor(actors.get(record.id),record.name,null,at,record.id);
 };
}
function updateJournalHud(){
 const hud=$('worldJournalHud'),journal=sim.worldJournal,entries=journal.entries;
 if(journal!==shownJournal){
  shownJournal=journal;journalCount=entries.length;journalUnread=0;journalUnreadAlert=false;journalRendered=-1;
  clearTimeout(journalAttentionTimer);setAttribute(hud,'data-attention','false');
 }
 const hudOpen=displaySettings.showJournal&&journalOpen&&(!phone||phone.teamVisible());
 const reading=hudOpen||$('panelDialog').open&&panelMode==='server'&&worldTab==='journal'&&journalPage===0;
 if(reading){journalUnread=0;journalUnreadAlert=false;}
 if(entries.length>journalCount){
  const alert=entries.slice(journalCount).some(entry=>entry.kind==='clanAlert');
  if(!reading){journalUnread+=entries.length-journalCount;journalUnreadAlert||=alert;}
  journalCount=entries.length;highlightJournal(alert);
 }
 setAttribute(hud,'data-unread-alert',String(journalUnreadAlert));
 setProperty($('worldJournalCount'),'hidden',!journalUnread);
 setText($('worldJournalCount'),String(journalUnread));
 if(!hudOpen||journalRendered===entries.length)return;
 const list=$('worldJournalRecent'),scroll=list.scrollTop;
 const atEnd=journalRendered<0||list.scrollHeight-list.clientHeight-scroll<20;
 setHTML(list,journalRows(entries.slice(-60),worldClock,null,{clanAlertLink:journalClanLink()}));
 list.scrollTop=atEnd?list.scrollHeight:scroll;
 journalRendered=entries.length;
}
function worldJournalPanel(){
 panelMode='server';
 const entries=sim.worldJournal.entries,pageSize=30,pages=Math.max(1,Math.ceil(entries.length/pageSize));
 journalPage=Math.max(0,Math.min(pages-1,journalPage));
 const end=entries.length-journalPage*pageSize,rows=entries.slice(Math.max(0,end-pageSize),end).reverse();
 const actors=new Map(sim.allActors.map(actor=>[actor.id,actor]));
 const link=actor=>actors.has(actor.id)?btn(actorDisplayName(actor)||actorDisplayName(actors.get(actor.id)),'inspect',actor.id):esc(actorDisplayName(actor)||actor.id);
 const findAuction=(award,at)=>sim.clans.find(c=>c.name===award.clanName)?.ledger?.entries?.findLast(e=>
  e.kind==='auction'&&!e.fromActorId&&e.at===at&&e.actorId===award.actor.id&&(e.baseId||e.item)===award.item);
 const paging=entries.length>pageSize?'<div class="toolbar">'+btn(localize("app.newer"),'journalPage',journalPage-1,journalPage===0)+("<span>" + localize("app.page") + " ")+(journalPage+1)+' / '+pages+'</span>'+btn(localize("app.older"),'journalPage',journalPage+1,journalPage===pages-1)+'</div>':'';
 panel(localize("app.living-world-2"),localize("app.world-journal"),worldTabs()+paging+'<ol class="world-journal-list world-journal-page">'+journalRows(rows,worldClock,link,{full:true,findAuction,clanAlertLink:journalClanLink(actors)})+'</ol>');
}
$('toggleWorldJournal').onclick=()=>{
 if(!ready)return;
 journalOpen=!journalOpen;
 setAttribute($('worldJournalHud'),'data-expanded',String(journalOpen));
 setAttribute($('toggleWorldJournal'),'aria-expanded',String(journalOpen));
 setText($('worldJournalArrow'),journalOpen?'▾':'▸');
 setProperty($('worldJournalBody'),'hidden',!journalOpen);
 highlightJournal();updateJournalHud();
};
$('openFullJournal').onclick=()=>{if(ready){worldTab='journal';journalPage=0;server();}};
$('worldJournalRecent').onclick=e=>{
 const button=e.target.closest('button[data-do="inspect"]');
 if(ready&&button)inspectActorButton(button,true);
};
function worldTransferPanel(){
 panelMode='server';let html=worldTabs()+("<p>" + localize("app.save-the-world-to-a-file") + "</p><p>" + localize("app.world-settings-time-character-progress-items") + "</p><div class=\"world-transfer-controls\"><div class=\"transfer-actions\">")+btn(localize("app.export-world-json"),'worldExport','',worldBusy)+btn(localize("app.import-world-json"),'worldChooseFile','',worldBusy)+btn(localize("app.export-tournament-fighters-json"),'worldFighterExport','',worldBusy)+'<input id="worldImportFile" type="file" accept=".json,application/json" hidden '+(worldBusy?'disabled':'')+'></div>';
 if(transferError)html+='<p class="transfer-error" role="alert">'+esc(transferError)+'</p>';
 if(transferSummary){
  const x=transferSummary;
  html+='<section class="transfer-preview" aria-labelledby="worldImportTitle"><h3 id="worldImportTitle">'+esc(localize('app.world-import-confirm-title'))+'</h3><p class="transfer-pending" role="status">'+esc(localize('app.world-import-awaiting-confirmation'))+'</p><div class="transfer-file-summary"><strong>'+esc(transferName)+("</strong><br>" + localize("app.world-time-2") + " ")+worldClock(x.time)+("<br>" + localize("app.characters") + " ")+x.actors+(" " + localize("app.bots") + " ")+x.bots+(" " + localize("app.clans") + " ")+x.clans+(" " + localize("app.listings-2") + " ")+x.market+'</div>';
  if(x.legacy)html+='<p>'+esc(localize("app.legacy-world-transfer"))+'</p>';
  html+='<p class="transfer-replacement-note">'+esc(localize("app.importing-replaces-the-current-world-a"))+'</p><button type="button" class="transfer-confirm" data-do="worldImport"'+(worldBusy?' disabled aria-busy="true"':'')+'>'+esc(worldBusy?localize("app.loading"):localize("app.replace-current-world"))+'</button></section>';
 }
 html+='</div>';panel(localize("app.living-world-2"),localize("app.world-transfer"),html);
 $('worldImportFile').onchange=async e=>{
  const file=e.target.files?.[0];if(!file||worldBusy)return;
  const read=++transferRead;
  transferFile=transferSummary=null;transferError='';transferName=file.name;
  worldTransferPanel();
  try{
   if(file.size>50*1024*1024)throw Error(localize("app.this-file-exceeds-50-mb"));
   const data=JSON.parse(await file.text());
   if(read!==transferRead)return;
   transferSummary=inspectWorldTransfer(data);
   transferFile=data;
  }catch(error){if(read!==transferRead)return;transferError=error.message;}
  if($('panelDialog').open&&panelMode==='server'&&worldTab==='transfer'){
   worldTransferPanel();
   const confirm=$('panelBody').querySelector('.transfer-confirm');
   confirm?.focus({preventScroll:true});confirm?.scrollIntoView({block:'nearest'});
  }
 };
}
function downloadWorld(){
 const snapshot=warper?.active?warper.snapshot():sim.snapshot();
 const data=exportWorld(sim,{chosen,language:currentLanguage(),snapshot});
 downloadFile(JSON.stringify(data),'ashenford-world-'+new Date().toISOString().replaceAll(':','-')+'.json');
}
async function applyWorldImport(){
 if(worldBusy||warper?.active||!transferFile)return;
 worldBusy=true;updateWorldWakeups();worldTransferPanel();
 try{
  const legacy=transferSummary.legacy,candidate=importWorld(transferFile,{clanNames:sim.clanNames});
  const language=languageForSave(true,transferFile.language);
  await worldStorage.flush();
  const result=await worldStorage.save({...candidate.sim.snapshot(),chosen:candidate.chosen,language});
  if(language!==currentLanguage()){location.reload();return;}
  sim=candidate.sim;applyDisplaySettings();chosen=candidate.chosen;selected=null;pendingNpc=null;panelActor=null;keys.clear();renderer.sim=sim;renderer.mapId='';renderer.selected=null;renderer.texts=[];renderer.effects=[];renderer.camera={x:sim.player.x,y:sim.player.y};renderer.clearRasterCaches();ratingReturn=inspectionReturn=null;enchantFeedback=null;uiTime=0;last=lastAutosaveAt=performance.now();saveStatus={...result,lastSuccess:new Date().toISOString(),worldSeconds:sim.time};if(result.fallbackReason)diagnose('save-fallback',result.fallbackReason);transferFile=transferSummary=null;transferError='';for(const d of document.querySelectorAll('dialog[open]'))d.close();worldBusy=false;updateWorldWakeups();syncTournamentView();syncHeroOutcome(true);
  if(!chosen&&!tournamentLocked(sim)&&!$('classDialog').open)openHeroClass();
  updateUI();toast(localize(legacy?"app.legacy-world-imported":"app.the-world-has-been-imported-and"));
 }
 catch(error){last=performance.now();worldBusy=false;updateWorldWakeups();transferError=(localize("app.import-canceled") + " ")+error.message;diagnose('world-import',error);worldTransferPanel();}
}
let warpCheckpoints=normalizeWarpCheckpoints();
try{warpCheckpoints=normalizeWarpCheckpoints(JSON.parse(localStorage.getItem('ashenford-warp-checkpoints')));}catch{}
function warpCheckpointMarkup(){
 const rows=Object.entries(WARP_CHECKPOINTS).map(([id,spec])=>{
  const value=warpCheckpoints[id];
  const phases=spec.phases?'<select aria-label="'+spec.name+(" " + (localize("app.pause-timing") + "\" data-warp-phase=\""))+id+'">'+
   Object.entries(spec.phases).map(([key,label])=>'<option value="'+key+'"'+(value.phase===key?' selected':'')+'>'+label+'</option>').join('')+
   '</select>':spec.hint?'<span>'+spec.hint+'</span>':'';
  return '<div><label><input type="checkbox" data-warp-checkpoint="'+id+'"'+(value.enabled?' checked':'')+'> '+spec.name+'</label>'+phases+'</div>';
 }).join('');
 return ("<fieldset class=\"warp-checkpoints\"><legend>" + localize("app.pause-on-event") + "</legend><div class=\"warp-checkpoint-grid\">")+rows+'</div></fieldset>';
}
function updateWarpCheckpoint(input){
 const id=input.dataset.warpCheckpoint||input.dataset.warpPhase;
 if(!Object.hasOwn(warpCheckpoints,id))return false;
 const value=warpCheckpoints[id];
 if(input.type==='checkbox')value.enabled=input.checked;
 else value.phase=input.value==='end'?'end':'start';
 if(warper?.active)warper.setCheckpoints(warpCheckpoints);
 try{localStorage.setItem('ashenford-warp-checkpoints',JSON.stringify(warpCheckpoints));}catch{}
 return true;
}
$('warpCheckpointOptions').onchange=e=>updateWarpCheckpoint(e.target);
function worldSpeedPanel(){
 panelMode='server';const reason=warpStartReason(sim),city=MAPS[sim.player.mapId];let html=worldTabs()+'<p class="notification">'+esc(reason||(localize("app.hero-in-town") + " ")+city.name+(" " + localize("app.confirmed")))+("</p><div class=\"world-speed-controls\"><label for=\"worldWarpSpeed\">" + localize("app.target-speed") + " <strong id=\"worldWarpSpeedValue\">×")+warpSpeed+'</strong></label><div class="speed-choice"><input id="worldWarpSpeed" type="range" min="1" max="100" value="'+warpSpeed+(("\" aria-label=\"" + localize("app.target-world-speed") + "\">") + "<input id=\"worldWarpNumber\" type=\"number\" min=\"1\" max=\"100\" value=\"")+warpSpeed+(("\" aria-label=\"" + localize("app.speed-multiplier") + "\">") + "</div>")+warpCheckpointMarkup()+'<label class="warp-consent"><input id="warpConfirm" type="checkbox" '+(warpConfirmed?'checked':'')+("> " + localize("app.my-hero-is-in-town-i") + "</label>")+btn(localize("app.start-fast-forward"),'worldWarp','',!!reason||!warpConfirmed||worldBusy,reason)+'</div>';
 panel(localize("app.living-world-2"),localize("app.world-speed"),html);const setSpeed=value=>{warpSpeed=Math.max(1,Math.min(100,Math.round(Number(value)||1)));$('worldWarpSpeed').value=$('worldWarpNumber').value=warpSpeed;setText($('worldWarpSpeedValue'),'×'+warpSpeed);};$('worldWarpSpeed').oninput=e=>setSpeed(e.target.value);$('worldWarpNumber').oninput=e=>{if(e.target.value!=='')setSpeed(e.target.value);};$('warpConfirm').onchange=e=>{warpConfirmed=e.target.checked;$('panelBody').querySelector('[data-do="worldWarp"]').disabled=!!warpStartReason(sim)||!warpConfirmed||worldBusy;};
}
function updateWarpHUD(){if(!warper?.active)return;setText($('warpWorldTime'),worldClock(sim.time));setText($('warpPopulation'),sim.allActors.length);setText($('warpSpeedValue'),'×'+warper.speed);setText($('warpAchieved'),warper.achieved>0?localize("app.actual-speed")+warper.achieved.toFixed(1):localize("app.measuring-actual-speed"));setText($('warpPhase'),tournamentLocked(sim)?localize("app.tournament-bouts-world-clock-paused"):(localize("app.time-advanced") + " ")+worldClock(warper.elapsed));}
function startWorldWarp(){
 if(worldBusy||!warpConfirmed)return;warper=new WorldWarp(sim,{checkpoints:warpCheckpoints});const result=warper.start(warpSpeed);if(!result.ok){toast(result.reason);worldSpeedPanel();return;}warpConfirmed=false;keys.clear();selected=null;pendingNpc=null;renderer.selected=null;for(const d of document.querySelectorAll('dialog[open]'))d.close();setHTML($('warpCheckpointOptions'),warpCheckpointMarkup());$('warpLiveSpeed').value=warpSpeed;lastAutosaveAt=lastWarpPaint=performance.now();updateWorldWakeups();updateWarpHUD();$('warpDialog').showModal();$('stopWorldWarp').focus();
}
function stopWorldWarp(saving=true){
 if(!warper?.stop())return;
 $('warpDialog').close();
 last=performance.now();
 keys.clear();updateWorldWakeups();syncTournamentView();updateUI();
 if(saving)save();
}
$('warpLiveSpeed').oninput=e=>{if(warper?.active){warpSpeed=warper.setSpeed(e.target.value);updateWarpHUD();}};$('stopWorldWarp').onclick=()=>stopWorldWarp();$('warpDialog').addEventListener('cancel',e=>{e.preventDefault();stopWorldWarp();});

const worldTabs=()=>'<div class="category-tabs world-tabs">'+[['world',localize("app.world")],['journal',localize("app.journal")],['epics',localize("app.epics")],['tournaments',localize("app.tournaments")],['events',localize("app.events")],['dungeons',localize("app.dungeons")],['alliances',localize("app.alliances")],['transfer',localize("app.world-transfer-2")],['speed',localize("app.world-speed-2")]].map(([id,label])=>'<button data-do="worldTab" data-value="'+id+'" class="'+(worldTab===id?'active':'')+'">'+label+'</button>').join('')+'</div>';
function server(){
 if(!ready)return;
 if(worldTab==='journal'){worldJournalPanel();return;}
 if(worldTab==='transfer'){worldTransferPanel();return;}
 if(worldTab==='speed'){worldSpeedPanel();return;}
 if(worldTab==='epics'){
  panelMode='server';
  const tabs='<div class="category-tabs epic-tabs">'+[['awards',localize("app.drops")],['inheritance',localize("app.inheritance")]].map(([id,label])=>
   '<button data-do="epicTab" data-value="'+id+'" class="'+(epicTab===id?'active':'')+'">'+label+'</button>').join('')+'</div>';
  epicPage=epicHistoryPage(sim,epicTab,epicPage).page;
  panel(localize("app.living-world-2"),localize("app.epics-2"),worldTabs()+tabs+(epicTab==='inheritance'?epicInheritanceMarkup(sim,epicPage):epicHistoryMarkup(sim,epicPage)));
  return;
 }
 if(worldTab==='tournaments'){panelMode='server';panel(localize("app.living-world-2"),localize("app.tournaments-2"),worldTabs()+tournamentHistoryMarkup(sim,historyTournamentCycle));return;}
 if(worldTab==='dungeons'){dungeonPanel(true);return;}
 if(worldTab==='events'){
  panelMode='server';
  panel(localize("app.events"),localize("app.living-world"),worldTabs()+lateEventsOverviewMarkup(sim,{button:btn}));
  return;
 }
 if(worldTab==='alliances'){panelMode='server';panel(localize("app.alliances"),localize("app.living-world"),worldTabs()+allianceRosterMarkup());return;}
 serverOverview();
}
function townRoamerSetting(){
 const options=[];
 for(let n=TOWN_ROAMER_MIN;n<=TOWN_ROAMERS;n++)options.push('<option value="'+n+'"'+(n===sim.townRoamerLimit?' selected':'')+'>'+n+'</option>');
 return ("<div class=\"town-roamer-setting\"><label for=\"townRoamerLimit\">" + localize("app.roaming-bots-per-town") + "</label><select id=\"townRoamerLimit\">")+options.join('')+("</select><small>" + localize("app.other-bots-stay-in-resting-areas") + "</small></div>");
}
function allianceMoveLabel(move){return move.clan.name+' → '+ALLIANCE_LABELS[move.to];}
function syncAllianceDecision(locked=tournamentLocked(sim)){
 const dialog=$('allianceDecisionDialog');
 const decision=!locked&&chosen&&!warper?.active&&!document.hidden?allianceCycleDecision(sim):null;
 if(!decision){if(dialog.open)dialog.close();return;}
 setText($('allianceDecisionScore'),decision.score+(" " + localize("app.of") + " ")+decision.total);
 setText($('allianceDecisionFaction'),ALLIANCE_LABELS[decision.faction]);
 for(const [choice,label,unavailable]of [
  ['remove','allianceRemoveChoice',localize("app.at-least-one-clan-must-stay")],
  ['add','allianceAddChoice',localize("app.at-least-one-clan-must-stay-2")]
 ]){
  const move=decision[choice],button=dialog.querySelector('[data-alliance-choice="'+choice+'"]');
  setProperty(button,'disabled',!move);
  setAttribute(button,'data-clan-id',String(move?.clan.id??''));
  setText($(label),move?allianceMoveLabel(move):unavailable);
 }
 const automatic=decision.automatic,hints=[];
 if(automatic.rolesSwapped)hints.push(localize("app.the-factions-will-swap-roles"));
 if(automatic.move)hints.push(allianceMoveLabel(automatic.move));
 if(automatic.swapOut)hints.push(allianceMoveLabel(automatic.swapOut));
 setAttribute(dialog.querySelector('[data-alliance-choice="auto"]'),'data-clan-id',String(automatic.move?.clan.id??''));
 setText($('allianceAutoChoice'),hints.join(' ')||localize("app.membership-will-stay-the-same"));
 const newcomers=decision.newcomers.map(clan=>clan.name).join(', ');
 setProperty($('allianceDecisionNewcomers'),'hidden',!newcomers);
 setText($('allianceDecisionNewcomers'),(localize("app.new-clans-will-join-the-underdog") + " ")+newcomers);
 const paused=pauseAllianceDecision(sim);
 if(!dialog.open)open('allianceDecisionDialog');
 if(paused){last=performance.now();updateWorldWakeups();save();}
}
$('allianceDecisionDialog').addEventListener('cancel',event=>event.preventDefault());
$('allianceDecisionDialog').onclick=event=>{
 const button=event.target.closest('[data-alliance-choice]');
 if(!button||button.disabled)return;
 const clanId=Number(button.dataset.clanId)||null;
 if(!chooseAllianceCycle(sim,button.dataset.allianceChoice,clanId)){
  syncAllianceDecision();return;
 }
 $('allianceDecisionDialog').close();
 canvas.focus({preventScroll:true});
 last=performance.now();updateWorldWakeups();
 save();
 updateUI();
 toast(localize("app.alliance-decision-confirmed"),'success');
};
function allianceRosterMarkup(){return allianceTabsMarkup(allianceTab)+(allianceTab==='settings'?'<div class="alliance-settings">'+allianceOptionsMarkup(sim)+'</div>':'<div class="alliance-overview">'+allianceRosterBodyMarkup()+'</div>');}
function allianceRosterBodyMarkup(){
 if(!sim.worldSettings.alliances)return ("<p class=\"notification\">" + localize("app.alliances-are-disabled-in-this-world") + "</p>");
 if(!sim.alliances)return ("<p class=\"notification\">" + localize("app.alliances-form-after-the-first-tournament") + "</p>");
 const {clans,wins,lastCycle,independent=[]}=sim.alliances,ranked=sim.clanRank();
 const factions=Object.entries(ALLIANCE_LABELS).map(([id,label])=>{
  const members=ranked.filter(clan=>clans[clan.id]===id);
  const score=wins.filter(winner=>winner===id).length;
  return '<article class="tile alliance-card alliance-'+id+'"><header><h3>'+label+'</h3><strong class="alliance-score">'+score+' / '+ALLIANCE_BOSS_ORDER.length+'</strong></header>'+
   '<p>'+members.length+(" " + localize("app.clans-2") + "</p><ol>")+members.map(clan=>'<li>'+btn(clan.name,'eventClan',clan.id)+'</li>').join('')+'</ol>'+'</article>';
 });
 const bossNames={spider:localize("app.giant-spider"),crypt:localize("app.lich"),castle:localize("app.dark-queen")};
 const slots=ALLIANCE_BOSS_ORDER.map((boss,i)=>{
  const result=i>=wins.length?localize("app.pending"):ALLIANCE_LABELS[wins[i]]||localize("app.no-faction-victory");
   return '<li><strong>'+bossNames[boss]+'</strong><span class="alliance-round-result" data-faction="'+(i>=wins.length?'pending':wins[i]||'none')+'">'+result+'</span></li>';
 });
 const moves=[lastCycle?.swapOut,lastCycle].filter(move=>move?.clanName)
   .map(move=>'<p class="alliance-move"><strong>'+esc(move.clanName)+'</strong><span aria-hidden="true">→</span><strong>'+esc(ALLIANCE_LABELS[move.to])+'</strong></p>').join('');
  const last=lastCycle?("<section class=\"alliance-last-cycle\"><h3>" + localize("app.last-cycle") + "</h3><p>" + localize("app.completed-at") + " ")+worldClock(lastCycle.at)+(" " + localize("app.dominant-faction-won") + " ")+lastCycle.strongWins+(" " + localize("app.of") + " ")+lastCycle.fightsCount+'</p>'+
  (lastCycle.rolesSwapped?("<p>" + localize("app.the-factions-swapped-roles") + "</p>"):'')+
  (lastCycle.swapOut?("<p>" + localize("app.clan-swap") + "</p>"):'')+moves+'</section>':'';
 const unassigned=ranked.filter(clan=>!clans[clan.id]),independentIds=new Set(independent);
 const waiting=unassigned.filter(clan=>!independentIds.has(clan.id));
 const links=members=>members.map(clan=>btn(clan.name,'eventClan',clan.id)).join(' ');
 return '<div class="alliance-factions">'+factions.join('')+("</div><section class=\"alliance-rounds\"><h3>" + localize("app.current-cycle") + " ")+wins.length+(" " + localize("app.of") + " ")+ALLIANCE_BOSS_ORDER.length+'</h3><ol>'+slots.join('')+'</ol></section>'+last+
  (waiting.length?("<section><h3>" + localize("app.awaiting-assignment") + "</h3><div class=\"toolbar\">")+links(waiting)+'</div></section>':'')+
  (unassigned.length>waiting.length?("<section><h3>" + localize("app.independent-clans") + "</h3><div class=\"toolbar\">")+links(unassigned.filter(clan=>independentIds.has(clan.id)))+'</div></section>':'');
}
const presentInWorldLocation=actor=>!actor.journey&&!actor.retiredLife&&!actor.eliminated&&!actor.awaitingClass;
function worldOverviewPopulation(){
 const locations=Object.create(null);
 let bots=0,clanBots=0,traveling=0;
 for(const actor of sim.allActors){
  if(!actor.isPlayer){bots++;if(actor.clanId)clanBots++;}
  if(actor.journey)traveling++;
  if(presentInWorldLocation(actor))locations[actor.mapId]=(locations[actor.mapId]||0)+1;
 }
 return {locations,bots,clanBots,traveling};
}
function worldLocationsMarkup(){
 const refresh=esc(localize("app.refresh-world-location"));
 const dungeonsOpen=dungeonWindow(sim).open;
 const locations=Object.entries(sim.terrains).map(([id,terrain])=>{
  const open=worldLocationRosters.has(id),rosterId='world-roster-'+id;
  const event=worldLocationEvent(sim,id,dungeonsOpen),eventLabel=worldLocationEventLabel(event);
  const refreshLabel=esc(localize("app.refresh-characters-in-location",{location:terrain.name}));
  return '<article class="world-location" data-world-location="'+id+'" data-world-event="'+(event||'')+'" data-ui-key="world-location-'+id+'"><div class="world-location-header">'+
   '<button type="button" class="world-location-toggle" data-do="worldLocationToggle" data-value="'+id+'" aria-expanded="'+open+'" aria-controls="'+rosterId+'">'+
   '<span class="world-location-name"><span class="world-location-arrow" aria-hidden="true">▸</span>'+esc(terrain.name)+'<span class="world-location-event"'+(event?'':' hidden')+'>'+esc(eventLabel)+'</span></span>'+
   '</button>'+ 
   '<button type="button" class="world-location-refresh" data-do="worldLocationRefresh" data-value="'+id+'" aria-controls="'+rosterId+'" aria-label="'+refreshLabel+'">'+
   '<span aria-hidden="true">↻</span> '+refresh+'</button></div>'+
   '<div class="world-location-roster" id="'+rosterId+'"'+(open?'':' hidden')+'>'+(worldLocationRosters.get(id)||'')+'</div></article>';
 });
 return '<div class="world-locations">'+locations.join('')+'</div>';
}
function updateWorldLocationRoster(button,refresh){
 const id=button.dataset.value,roster=$('world-roster-'+id);
 const toggle=button.closest('.world-location').querySelector('.world-location-toggle');
 if(!refresh&&worldLocationRosters.delete(id)){
  setAttribute(toggle,'aria-expanded','false');
  setProperty(roster,'hidden',true);
  setHTML(roster,'');
  return;
 }
 const actors=sim.allActors.filter(actor=>actor.mapId===id&&presentInWorldLocation(actor)).sort(compareLevelRank);
 const clans=new Map(sim.clans.map(clan=>[clan.id,clan.name]));
 const rows=actors.map(actor=>row(actorDisplayName(actor)+' ['+actor.level+'] · '+(clans.get(actor.clanId)||localize("app.no-clan")),actorActivity(actor)+' · '+actor.coins+' ◉',
  btn(localize("app.inspect-2"),'inspect',actor.id)+
  (actor.isPlayer&&!sim.observedId?'':btn(localize(actor.isPlayer?"app.return-to-your-hero":"app.observe"),'observe',actor.id))));
 const html=rows.join('')||'<p class="muted">'+esc(localize("app.no-characters-in-location"))+'</p>';
 worldLocationRosters.set(id,html);
 setHTML(roster,html);
 setProperty(roster,'hidden',false);
 setAttribute(toggle,'aria-expanded','true');
}
$('panelDialog').addEventListener('close',()=>{if(!$('panelDialog').open)worldLocationRosters.clear();});

function serverOverview(){
 panelMode='server';
 const {locations,bots,clanBots,traveling}=worldOverviewPopulation();
 const throne=throneWorld(sim),limit=sim.worldSettings.maxPopulation;
 const botLabel=throne?bots+(" " + localize("app.of") + " ")+limit:bots;
 const throneCount=throne?("<small class=\"world-throne-count\">" + localize("app.deaths") + " ")+sim.botDeaths+(" " + localize("app.joined-2") + " ")+populationUsed(sim)+(" " + localize("app.of") + " ")+limit+'</small>':'';
 const retirementTile=sim.worldSettings.aging?'<div class="tile"><h3>'+sim.retiredBots+("</h3>" + localize("app.departed-characters") + "</div>"):'';
 const html=worldTabs()+'<p>'+WORLD_MODES[sim.worldSettings.mode]+'</p>'+townRoamerSetting()+
  '<div class="grid"><div class="tile"><h3>'+botLabel+'</h3>'+localize("app.bots-in-the-world")+throneCount+'</div>'+
  '<div class="tile"><h3 id="simulationClock">'+worldClock(sim.time)+'</h3>'+localize("app.world-time-3")+'</div>'+
  '<div class="tile"><h3 id="worldTraveling">'+traveling+'</h3>'+localize("app.traveling-3")+'</div></div>'+
  '<div class="grid world-clan-population"><div class="tile"><h3 id="worldClanBots">'+clanBots+'</h3>'+localize("app.bots-in-clans")+'</div>'+
  '<div class="tile"><h3 id="worldUnaffiliatedBots">'+(bots-clanBots)+'</h3>'+localize("app.unaffiliated-bots")+'</div>'+retirementTile+'</div>'+worldLocationsMarkup();
 panel(localize("app.living-world-2"),localize("app.maps-and-travelers"),html);
}

async function exportDiagnostics(){let storageEstimate;try{storageEstimate=await navigator.storage?.estimate();}catch(e){storageEstimate={error:e.name};}const data={performance:performanceMonitor.summary(),errors:diagnostics.errors,saveStatus,botLimit:sim.worldSettings.maxPopulation,worldSettings:sim.worldSettings,retiredBots:sim.retiredBots,alliances:sim.alliances,townRoamerLimit:sim.townRoamerLimit,storageEstimate,browser:{userAgent:navigator.userAgent,viewport:[innerWidth,innerHeight],pixelRatio:devicePixelRatio},version:GAME_VERSION,time:sim.time,paused:sim.paused,metrics:sim.metrics,epicHistory:sim.epicHistory,epicHistoryStartedAt:sim.epicHistoryStartedAt,spiderEvent:sim.spiderEvent,cryptEvent:sim.cryptEvent,ghostHunt:sim.ghostHunt,castleEvent:sim.castleEvent,lateEvents:sim.lateEvents,dungeons:sim.dungeons,maps:Object.keys(MAPS).map(id=>({id,mode:MAPS[id].shared?'shared':sim.isDetailed(id)?'detailed':'minute',actors:sim.allActors.filter(a=>a.mapId===id&&!a.journey).length})),actors:sim.allActors.map(a=>({id:a.id,name:a.name,level:a.level,xp:a.xp,coins:a.coins,mapId:a.mapId,hp:a.hp,mp:a.mp,alive:a.alive,traits:a.traits,economyModel:a.economyModel,createdAt:a.createdAt,retireAt:a.retireAt,pvpPoints:a.pvpPoints,manualTarget:a.manualTarget,spiderParticipation:a.spiderParticipation,spiderLockUntil:a.spiderLockUntil,cryptParticipation:a.cryptParticipation,cryptLockUntil:a.cryptLockUntil,castleParticipation:a.castleParticipation,castleLockUntil:a.castleLockUntil,clanOfficerId:a.clanOfficerId,clanJuniorOfficerId:a.clanJuniorOfficerId,townUntil:a.townUntil,activityAt:a.activityAt,journey:a.journey,decision:a.mapDecision,preySearch:a.preySearch,wounded:a.wounded,woundRank:a.woundRank,mentalProtection:a.buffs.mentalProtection,lastDebuff:a.lastDebuff,debuffGuard:a.skills.debuffGuard,auctionBank:a.auctionBank,clanGoldContributed:a.clanGoldContributed,clanPvpPoints:a.clanPvpPoints,enchantAI:a.enchantAI,enchantLedger:a.enchantLedger,enchantJob:a.enchantJob,lastJunkSale:a.lastJunkSale,autonomous:a.autonomous,autonomyMap:a.autonomyMap,autonomyReviveAt:a.autonomyReviveAt,safeFarm:a.safeFarm,autoTargetMode:a.autoTargetMode,mode:a.mode,resting:a.resting,restReason:a.restReason,dungeonPartyId:a.dungeonPartyId,dungeonFloor:a.dungeonFloor,target:a.target?{id:a.target.id,type:a.target.type,isMob:!!a.target.isMob,hp:a.target.hp}:null,needsRecovery:a.needsRecovery,kills:a.totalKills,deaths:a.deaths,clanDeaths:a.clanDeaths,deathPain:a.deathPain})),note:localize("app.current-world-status-and-character-statistics")};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='ashenford-'+GAME_VERSION+'-diagnostics-'+Math.floor(sim.time)+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function endObservation(){sim.stopObserving();selected=null;renderer.selected=null;updateUI();}

let helpTab='basics';
function help(topic=helpTab){
 helpTab=['basics','world','clans'].includes(topic)?topic:'basics';
 panelMode='help';
 const tabs=helpTabsMarkup(helpTab);
 if(helpTab!=='basics'){
  panel(localize('app.help'),helpSectionTitle(helpTab),tabs+(helpTab==='world'?worldRulesMarkup(sim):clanRulesMarkup(lootRule)));return;
 }
  panel(localize("app.help"),localize('interface.help.basics'),`${tabs}<div class="help-guide">
  <section><h3>${localize("app.controls")}</h3>
   <p>${(phoneMode?localize("phone.movement"):localize("app.click-the-ground-or-use-wasd"))}</p>
   <ul><li>${(phoneMode?localize("phone.slots"):localize("app.use-1-0-for-skills-slots"))}</li>
   <li>${(phoneMode?localize("phone.commands"):localize("app.press-r-to-sit-b-to"))}</li>
   <li>${(phoneMode?localize("phone.access"):localize("app.press-i-for-inventory-k-for"))}</li></ul>
  </section>
  <section><h3>${localize("app.routes")}</h3>
   <p>${localize("app.the-world-has-four-towns-brightwood")}</p>
   <p>${localize("app.forest-frontier-1-5-is-to")}</p>
   <p>${localize("app.mored-connects-to-ogre-camp-and")}</p>
   <p>${localize("app.beyond-the-crypt-the-lesser-demon")}</p>
  </section>
  <section><h3>${localize("app.combat-and-xp")}</h3>
   <p>${localize("app.on-normal-maps-monster-xp-is")}</p>
   <p>${localize("app.in-dungeons-monster-xp-is-shared")}</p>
  </section>
  <section><h3>${localize("app.rest-and-return")}</h3>
   <p>${localize("app.sitting-restores-2-percent-of-maximum")}</p>
   <p>${localize("app.returning-to-the-nearest-town-takes")}</p>
   <p>${localize("app.after-defeat-you-can-wait-for")}</p>
  </section>
  <div class="toolbar">${btn(localize("app.find-your-first-monsters"),'route','starter')}${btn(localize("app.open-inventory"),'inventory')}</div>
 </div>`);
}
function ratings(){
 if(ratingKind==='clanPain')return clanPainPanel();
 panelMode='ratings';const labels={level:localize("app.level-and-xp"),pve:localize("inspection-ui.pve-kills"),pvp:localize("app.pvp-kills"),pvpPoints:localize("app.pvp-points"),gear:localize("app.gear-score"),pain:localize("app.player-unrest"),clanPain:localize("app.clan-unrest")},metric=ratingKind!=='level';
 let html='<div class="ratings-tools"><div class="category-tabs">'+Object.entries(labels).map(([id,label])=>'<button data-do="ratingKind" data-value="'+id+'" class="'+(ratingKind===id?'active':'')+'">'+label+'</button>').join('')+'</div>'+btn(localize("app.download-json"),'ratingExport','json')+("</div><div class=\"rating-table-scroll\"><table class=\"rating-table\"><thead><tr><th class=\"rank-col\" scope=\"col\">№</th><th scope=\"col\">" + localize("app.character-name") + "</th><th scope=\"col\">" + localize("app.clan") + "</th><th scope=\"col\">" + localize("app.class") + "</th><th scope=\"col\"")+(!metric?' aria-sort="descending"':'')+(">" + localize("app.level-and-xp") + "</th>")+(metric?'<th scope="col" aria-sort="descending">'+labels[ratingKind]+'</th>':'')+("<th scope=\"col\">" + localize("app.inspect-2") + "</th></tr></thead><tbody>");
 const roster=new Map(sim.clans.map(clan=>{
  const members=sim.members(clan);
  return [clan.id,{clan,mage:bestClanSupport(members,'mage'),priestess:bestClanSupport(members,'priestess'),bard:bestClanSupport(members,'bard')}];
 }));
 sim.playerRank(ratingKind).forEach((a,i)=>{const {clan,mage,priestess,bard}=roster.get(a.clanId)||{};html+='<tr data-rating-actor="'+esc(a.id)+'" class="'+(a.isPlayer?'is-player':'')+'"><td class="rank-col">'+String(i+1).padStart(2,'0')+'</td><td class="rating-name">'+esc(actorDisplayName(a))+(a.isPlayer?("<small>" + localize("app.you") + "</small>"):'')+(clan?'<span class="rating-clan-roles">'+clanMemberBadges(a,clan,mage,priestess,bard,true)+'</span>':'')+'</td><td class="rating-clan">'+(clan?'<i class="clan-swatch" style="--clan-color:'+clanChartColor(clan.id)+'"></i>'+esc(clan.name):'<span class="muted">—</span>')+'</td><td>'+esc(heroName(a))+'</td><td class="rating-level"><strong>'+a.level+(" " + localize("app.lv") + "</strong><small>")+(ratingKind==='level'&&a.level===MAX_LEVEL&&a.maxLevelAt!=null?(localize("app.reached") + " ")+worldClock(a.maxLevelAt):a.xp.toLocaleString(localeTag())+' XP')+'</small></td>'+(metric?'<td class="rating-metric">'+(ratingKind==='pve'?(a.mobKills||0):ratingKind==='pvp'?(a.pvpKills||0):ratingKind==='pvpPoints'?(a.pvpPoints||0):ratingKind==='pain'?formatPain(painValue(a)):gearRatingPower(a))+'</td>':'')+'<td>'+btn(localize("app.inspect-2"),'inspect',a.id)+'</td></tr>';});
 panel(localize("app.traveler-rankings"),localize("app.all-characters-in-the-world"),html+'</tbody></table></div>');
}
function clanPainPanel(){
 panelMode='ratings';const labels={level:localize("app.level-and-xp"),pve:localize("inspection-ui.pve-kills"),pvp:localize("app.pvp-kills"),pvpPoints:localize("app.pvp-points"),gear:localize("app.gear-score"),pain:localize("app.player-unrest"),clanPain:localize("app.clan-unrest")};
 let html='<div class="ratings-tools"><div class="category-tabs">'+Object.entries(labels).map(([id,label])=>'<button data-do="ratingKind" data-value="'+id+'" class="'+(ratingKind===id?'active':'')+'">'+label+'</button>').join('')+'</div>'+btn(localize("app.download-json"),'ratingExport','json')+("</div><p>" + localize("app.current-member-unrest-clans-are-ranked") + "</p><div class=\"rating-table-scroll\"><table class=\"rating-table\"><thead><tr><th>№</th><th>" + localize("app.clan") + "</th><th>" + localize("app.members-2") + "</th><th>" + localize("app.average") + "</th><th>" + localize("app.total") + "</th><th>" + localize("app.peak") + "</th><th>" + localize("app.inspect-2") + "</th></tr></thead><tbody>");
 clanPainRanking(sim).forEach((r,i)=>{html+='<tr data-ui-key="pain-clan-'+r.clan.id+'"><td>'+String(i+1).padStart(2,'0')+'</td><td>'+esc(r.clan.name)+'</td><td>'+r.members+'</td><td>'+formatPain(r.average)+'</td><td>'+formatPain(r.total)+'</td><td>'+formatPain(r.max)+'</td><td>'+btn(localize("app.view-clan"),'eventClan',r.clan.id)+'</td></tr>';});
 panel(localize("app.traveler-rankings"),localize("app.clan-unrest-2"),html+'</tbody></table></div>');
}
function refreshPanel(){if(panelMode==='bardServices'){bardServicesPanel();return;}if(panelMode==='clanEnhancements'){clanEnhancementPanel();return;}if(panelMode==='mastery'){masteryPanel();return;}if(panelMode==='dungeon'){dungeonPanel();return;}if(panelMode==='clanLedger')clanLedgerPanel();if(panelMode==='tournament')tournamentPanel();if(panelMode==='flight')flightPanel();if(panelMode==='event')spiderEventPanel();if(panelMode==='ratings')ratings();if(panelMode==='inventory')inspect(panelActor);else if(panelMode==='shop')shop(shopKind);else if(panelMode==='training')skillPanel(true);else if(panelMode==='skills')skillPanel();else if(panelMode==='market')marketPanel();else if(panelMode==='smith')smithPanel();else if(panelMode==='clans')clans();else if(panelMode==='server')server();else if(panelMode==='atlas')atlas();}
function goShop(kind){const town=closestTown(MAPS,sim.player.mapId),npc=sim.terrains[town].npcs.find(n=>n.shop===kind);pendingNpc=npc;if(MAPS[sim.player.mapId]?.city)sim.moveTo(sim.player,npc.x,npc.y);else sim.routeTo(sim.player,town);toast((localize("app.travel-to") + " ")+SHOPS[kind]);}
function flightPanel(){
 panelMode='flight';let html=("<p>" + localize("app.free-travel-between-towns-choose-a") + "</p>")+(sim.player.leaderMode?("<p>" + localize("app.in-leader-mode-clanmates-in-this") + "</p>"):'');
 for(const id of CITY_DESTINATIONS){const reason=sim.cityFlightReason(id);html+=row(MAPS[id].name,id==='mored'?localize("app.spider-lair-and-ogre-camp"):id==='traden'?localize("app.final-fortress"):MAPS[id].range,btn(id===sim.player.mapId?localize("app.you-are-here"):localize("app.travel-free"),'flyCity',id,!!reason,reason));}
 panel(localize("app.travel-guide"),localize("app.town-travel"),html);
}
const fighterPlural=new Intl.PluralRules(localeTag());
let pendingLeaderTravel=null;
function updateLeaderTravelPrompt(flags=leaderCityTravelFlags(sim)){
 const {count,seconds}=flags;
 setText($('leaderTravelCount'),count?localize('app.flagged-travel-'+fighterPlural.select(count),{count}):localize("app.all-fighters-are-ready-to-travel"));
 setProperty($('leaderTravelWait'),'hidden',count===0);
 if(count)setText($('leaderTravelWait'),(localize("app.maximum-wait") + " ")+seconds+(" " + localize("app.s")));
}
function askLeaderTravel(to,proceed){
 if(!displaySettings.confirmFlaggedLeaderTravel)return false;
 if($('leaderTravelDialog').open)return true;
 const flags=leaderCityTravelFlags(sim);
 if(!flags.count)return false;
 const actor=sim.player,{mapId,generation}=actor;
 pendingLeaderTravel={actor,mapId,generation,proceed};
 setText($('leaderTravelTitle'),MAPS[to]?.city?localize("app.travel-anyway"):localize("app.leave-town-anyway"));
 updateLeaderTravelPrompt(flags);
 open('leaderTravelDialog');
 return true;
}
$('leaderTravelForm').onsubmit=e=>{
 e.preventDefault();
 const request=pendingLeaderTravel,dialog=$('leaderTravelDialog');
 pendingLeaderTravel=null;
 dialog.close();
 if(e.submitter?.value!=='yes'||!request)return;
 const {actor,mapId,generation,proceed}=request;
 if(actor!==sim.player||!actor.alive||actor.mapId!==mapId||actor.generation!==generation||tournamentLocked(sim))return;
 if(proceed()===false)toast(actor.actionError||localize("app.travel-unavailable"));
};
$('leaderTravelDialog').addEventListener('close',()=>{if(!$('leaderTravelDialog').open)pendingLeaderTravel=null;});
$('panelBody').addEventListener('change',event=>{
 const control=event.target;
 if(control.matches('[data-clan-enhancement-source]')){
  clanEnhancementSource=control.value==='player'?'player':'bank';clanEnhancementPanel();return;
 }
 if(control.matches('[data-clan-class]')&&clanAction?.kind==='class'){clanAction.type=control.value;clanActionPanel(true);return;}
 if(control.matches('[data-bard-auto-wind],[data-bard-auto-recovery]')){
  if(!bardNpcReason(sim)){
   sim.player.bardAutoWind=$('panelBody').querySelector('[data-bard-auto-wind]').checked;
   sim.player.bardAutoRecovery=$('panelBody').querySelector('[data-bard-auto-recovery]').checked;
   sim.player.bardWindSource='clan';sim.player.bardRecoverySource='clan';save();
  }
  bardServicesPanel();return;
 }

 if(control.matches('[data-clan-enhancement-auto]')){
  const clan=sim.clans.find(c=>c.id===Number(control.dataset.clanEnhancementAuto));
  if(clan&&setAutomaticClanEnhancements(sim,clan,control.checked))save();
  clanEnhancementPanel();return;
 }

 const input=event.target.closest('[data-alliance-option],[data-dominant-alliances]');if(!input)return;
 const changed=input.hasAttribute('data-dominant-alliances')?setDominantAlliances(sim,input.checked):setAllianceOption(sim,input.dataset.allianceOption,input.checked,Number(input.dataset.allianceClan));
 if(changed){
  save();updateUI();
 }
 refreshPanel();
});
$('panelDialog').addEventListener('close',()=>{allianceTab='overview';});
$('panelBody').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('g[data-do="atlasTravel"]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
$('panelBody').addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(!b||b.disabled)return;
 const action=b.dataset.do,v=b.dataset.value,a=sim.player;let ok=true,reason='';
 if(action==='helpTab'){help(v);return;}
 if(action==='tournament'){tournamentPanel();return;}
 if(action==='masteryPin'){
  const id=sim.mastery.pinned===v?null:v;
  if(masteryPin(sim,id)){if(id){guideMode='mastery';displaySettings.showMasteryTracker=true;storeDisplaySettings();}masteryPanel();syncTutorial(tournamentLocked(sim));save();}return;
 }
 if(action==='bardServiceBuy'){
  const [id,source]=v.split(':'),result=buyHeroBardService(sim,id,source);
  if(result.ok){save();toast(localize('bard-services.purchased'));}else toast(result.reason);
  bardServicesPanel();return;
 }
 if(action==='clanEnhancements'){clanEnhancementPanel(Number(v));return;}
 if(action==='clanEnhancementBuy'){
  const [clanId,id]=v.split(':'),clan=sim.clans.find(c=>c.id===Number(clanId));
  if(!clan)return;
  const result=buyClanEnhancement(sim,clan,id,{source:clanEnhancementSource});
  if(result.ok){refreshClanDungeonChoices(sim,clan.id);save();}else toast(result.reason);
  clanEnhancementPanel(clan.id);return;
 }
 if(action==='dungeonTab'){setDungeonTab(v);refreshPanel();$('panelBody').scrollTop=0;return;}
 if(action==='inspectTab'){inspectTab=['stats','clans','upgrades'].includes(v)?v:'equipment';inspect(panelActor);return;}
 if(action==='atlasTravel'){
  const blocked=atlasTravelReason(sim,v);
  if(blocked){toast(blocked);return;}
  const depart=()=>{
   if(travelFromAtlas(sim,v)){select(null);close($('panelDialog'));updateUI();save();}
   else toast(sim.player.actionError||localize("app.route-unavailable"));
  };
  if(!MAPS[v]?.city||!askLeaderTravel(v,depart))depart();
  return;
 }
 if(action==='worldFighterExport'){downloadFile(JSON.stringify(exportFighterRoster(sim.allActors)),'ashenford-tournament-fighters.json');return;}if(action==='worldChooseFile'){if(!worldBusy)$('worldImportFile').click();return;}if(action==='worldExport'){downloadWorld();return;}if(action==='worldImport'){applyWorldImport();return;}if(action==='worldWarp'){startWorldWarp();return;}
 if(action==='worldTab'){warpConfirmed=false;worldTab=['journal','epics','tournaments','events','dungeons','alliances','transfer','speed'].includes(v)?v:'world';if(worldTab==='journal')journalPage=0;if(worldTab==='tournaments')historyTournamentCycle=null;if(worldTab==='alliances')allianceTab='overview';server();return;}
 if(action==='worldLocationToggle'||action==='worldLocationRefresh'){updateWorldLocationRoster(b,action==='worldLocationRefresh');return;}
 if(action==='epicTab'){epicTab=v==='inheritance'?'inheritance':'awards';epicPage=0;server();return;}
 if(action==='allianceTab'){allianceTab=v==='settings'?'settings':'overview';server();$('panelBody').scrollTop=0;return;}
 if(action==='epicPage'){epicPage=+v;server();$('panelBody').scrollTop=0;return;}
 if(action==='historyTournament'){historyTournamentCycle=v?Number(v):null;worldTab='tournaments';server();$('panelBody').scrollTop=0;return;}
 if(action==='journalPage'){journalPage=+v;worldJournalPanel();$('panelBody').scrollTop=0;return;}
 if(action==='observe'){
  if(sim.observe(v)){close($('panelDialog'));selected=null;renderer.selected=null;updateUI();}
  else if(b.closest('.world-location-roster'))toast(localize("app.world-location-observe-unavailable"));
  return;
 }
 if(action==='diagnostics'){exportDiagnostics();return;}
 if(action==='event'){spiderEventPanel();return;}if(action==='lateEvent'){if(LATE_EVENTS.some(spec=>spec.id===v))spiderEventPanel(v);return;}if(action==='eventClan'){clans();const details=$('panelBody').querySelector('[data-disclosure="clan-'+v+'"]');if(details){details.open=true;details.closest('.tile').scrollIntoView({block:'start'});}return;}
 if(action==='ratingExport'){try{const data=ratingExport(sim,ratingKind);downloadFile(JSON.stringify(data,null,2),'ashenford-'+data.version+'-rating-'+ratingKind+'-'+Math.floor(sim.time)+'.json');}catch(e){const entry=diagnose('rating-export',e);toast(localize("app.export")+entry.id+' · '+entry.name+']: '+entry.message);}return;}
 if(action==='clanLedger'){clanLedgerReturn=captureClanPanel();clanLedgerId=+v;clanLedgerPage=0;clanLedgerLegacy=false;clanLedgerPanel();return;}
 if(action==='clanLedgerLegacy'){clanLedgerLegacy=v==='1';clanLedgerPage=0;clanLedgerPanel();$('panelBody').scrollTop=0;return;}
 if(action==='clanLedgerPage'){clanLedgerPage=+v;clanLedgerPanel();$('panelBody').scrollTop=0;return;}
 if(action==='ratingsBack'){returnToRatings();return;}
 if(action==='flyCity'){
  if(heroOutOfPlay(sim))return;
  const depart=()=>{
   if(sim.flyToCity(v)){pendingNpc=null;select(null);close($('panelDialog'));updateUI();save();}
   else{toast(sim.player.actionError);flightPanel();}
  };
  if(sim.cityFlightReason(v)||!askLeaderTravel(v,depart))depart();
  return;
 }
 if(action==='inspect'){
  e.preventDefault();
  inspectActorButton(b);
  return;
 }
 if(action==='bagCategory'){bagCategory=v;inspect(panelActor);return;}if(action==='shopCategory'){shopCategory=v;shop(shopKind);return;}if(action==='ratingKind'){ratingKind=v;ratings();return;}
 if(['marketCategory','marketPage','marketTab'].includes(action)){
  if(action==='marketCategory')marketCategory=v;
  if(action==='marketTab')marketTab=v;
  marketPage=action==='marketPage'?Number(v):0;
  marketPanel();$('panelBody').scrollTop=0;return;
 }
 if(heroOutOfPlay(sim))return;
 if(action.startsWith('dungeon')){dungeonAction(action,v);return;}
 if(action==='clanHireOpen'||action==='clanKickOpen'||action==='clanJuniorOpen'||action==='clanClassOpen'){
  const actor=actorById(v);
  if(!actor||actor!==panelActor)return;
  clanAction={kind:action==='clanClassOpen'?'class':action==='clanHireOpen'?'hire':action==='clanJuniorOpen'?'junior':'kick',actor,type:'',paymentMode:'minimum',scroll:$('panelBody').scrollTop};
  clanActionPanel();return;
 }
 if(action==='clanActionCancel'){closeClanAction();return;}
 if(action==='clanActionRefresh'){clanActionPanel(true);return;}
 if(action==='clanActionPayment'){
  if(clanAction?.kind!=='hire'||(v!=='minimum'&&v!=='full'))return;
  clanAction.paymentMode=v;clanActionPanel(true);
  $('panelBody').querySelector('[data-do="clanActionPayment"][data-value="'+v+'"]')?.focus({preventScroll:true});return;
 }
 if(action==='clanActionConfirm'){
  if(!clanAction||v!==clanAction.actor.id)return;
  const {actor,kind,quote,officer,type}=clanAction;
  if(kind==='kick'&&officer!==isClanOfficer(actor,sim.clans.find(clan=>clan.id===a.clanId))){clanActionPanel();return;}
  const ok=kind==='class'?changeClanClass(sim,actor,type,quote):kind==='kick'?sim.kickClanMember(actor):kind==='junior'?sim.appointJuniorOfficer(actor,quote):sim.hireClanMember(actor,quote);
  if(!ok){toast(a.actionError||localize("app.this-character-has-already-left-the"));clanActionPanel(true);return;}
  toast(kind==='class'?localize('class-change.done',{name:actorDisplayName(actor)}):kind==='junior'?localize('junior-officers.appointed',{name:actorDisplayName(actor)}):actorDisplayName(actor)+(kind==='kick'?(" " + localize("app.was-removed-from-the-clan")):(" " + localize("app.joined-the-clan") + " ")+clanBidAmount(quote.total)));
  closeClanAction();updateUI();save();return;
 }
 if(action==='assignSkill'){
  if(!canAssignSkill(a,v))return;
  skillToAssign=v;skillPanel(panelMode==='training');$('skillSlotPicker')?.scrollIntoView({block:'nearest'});$('skillSlotPicker')?.querySelector('button')?.focus();return;
 }
 if(action==='assignToSlot'){
  if(setHotbarSlot(+v,skillToAssign)){
   toast(SKILLS[skillToAssign].name+(" " + localize("app.slot-2") + " ")+HOTBAR_KEYS[+v]);
   skillToAssign='';skillPanel(panelMode==='training');
  }
  return;
 }
 if(action==='assignCancel'){skillToAssign='';skillPanel();return;}
 if(action==='inventory'){inspect();return;}if(action==='skills'){skillPanel();return;}
 if(action==='route'||action==='routeShop'){sim.stopObserving();close($('panelDialog'));if(action==='route'){if(!sim.routeTo(a,v,{retryPortal:true})&&a.actionError)toast(a.actionError);}else goShop(v);return;}
 switch(action){
  case'equip':{const[id,slot]=v.split('|');ok=sim.equip(a,id,slot);reason=a.actionError||localize("app.your-character-must-meet-the-equipment");break;}
  case'unequip':ok=sim.unequip(a,v);break;
  case'learn':reason=sim.learnReason(a,v);ok=sim.learn(a,v);break;
  case'learnDungeonUpgrade':{
   const result=learnDungeonUpgrade(sim,a,v);ok=result.ok;reason=result.reason;
   if(ok)toast(DUNGEON_UPGRADES[v].name+(" " + localize("app.rank") + " ")+result.rank);
   break;
  }
  case'clanAlchemy':{
   const result=applyHeroClanAlchemy(sim);ok=result.ok;reason=result.reason;
   if(ok){enchantFeedback=null;toast(localize('clan-alchemy.applied',{count:result.count,enchant:result.enchant}),'success');}
   break;
  }
  case'enchant':{const result=sim.enchant(a,v);ok=result.ok;reason=result.reason;if(ok){enchantFeedback={slot:v,success:result.success,text:result.success?localize("app.enchant-succeeded")+result.rank:localize("app.enchant-failed-level-unchanged")};toast(enchantFeedback.text+' · −'+result.cost+(" " + localize("app.coins")),result.success?'success':'failure');}break;}
  case'buy':reason=sim.purchaseReason(a,v);ok=sim.buy(a,v);break;
  case'clanTransfer':{
    const result=sim.transferToClan(a,v);ok=result.ok;reason=result.reason;
    if(ok)toast(result.cascade?(localize("app.item-transferred") + " ")+result.recipientName+(" " + localize("app.members-in-the-transfer-chain") + " ")+result.count:result.stored?localize("app.item-sent-to-clan-storage-awaiting"):(localize("app.item-transferred") + " ")+result.recipientName+(" " + localize("app.deducted") + " ")+result.paid+(" " + localize("app.coins")));
    break;
   }
  case'sell':ok=sim.sell(a,v);break;
  case'sellMaterials':{const sold=sim.sellJunk(a);toast((localize("app.sold") + " ")+sold.count+(" " + localize("app.items-2"))+sold.coins+(" " + localize("app.coins")));break;}
  case'discard':ok=sim.discard(a,v);break;
  case'list':ok=sim.listItem(a,v,$('price_'+v).value);reason=a.actionError;break;
  case'unlist':ok=sim.cancelListing(a,+v);break;
  case'marketBuy':{
   const lot=sim.market.find(l=>l.id===+v),offer=lot&&marketUpgradeOffer(a,lot);
   if(!offer){ok=false;reason=lot?localize("app.this-listing-no-longer-improves-your"):localize("app.another-traveler-already-bought-this-listing");break;}
   reason=sim.purchaseReason(a,lot.item,lot.price,offer.item);
   ok=sim.buyListing(a,lot.id);
   if(ok){marketPage=0;$('panelBody').scrollTop=0;}
   break;
  }
  case'clanCreate':reason=sim.clanCreationReason(a);ok=sim.createClan(a,$('clanName').value);break;
  case'clanJoin':reason=sim.clanJoinPlan(a,+v).reason;ok=sim.joinClan(a,+v);break;
  case'clanLeave':ok=sim.leaveClan(a);break;
 case'clanCall':{
  const member=sim.allActors.find(other=>other.id===v);
  ok=sim.callClanMember(member);
  reason=localize("app.clan-call-unavailable");
  if(ok)toast(localize("app.clan-call-sent",{name:actorDisplayName(member),map:MAPS[a.mapId].name}));
  break;
 }
 }
 if(!ok)toast(reason||localize("app.this-action-is-unavailable-in-your"));refreshPanel();buildBar();updateUI();save();
});
$('panelBody').addEventListener('change',e=>{
 if(updateWarpCheckpoint(e.target))return;
 if(e.target.matches('[data-slot]')&&setHotbarSlot(+e.target.dataset.slot,e.target.value))skillPanel(panelMode==='training');if(e.target.id==='townRoamerLimit'){sim.setTownRoamerLimit(Number(e.target.value));save();}if(e.target.id==='expandOwnClan'){expandOwnClan=e.target.checked;try{localStorage.setItem('ashenford-expand-own-clan',String(expandOwnClan));}catch{}const details=$('panelBody').querySelector('[data-disclosure="clan-'+sim.player.clanId+'"]');if(details)details.open=expandOwnClan;}if(e.target.id==='skillFilter'){skillFilter=e.target.value;skillPanel(panelMode==='training');}if(e.target.id==='shopGrade'){shopGrade=+e.target.value;shop(shopKind);}if(e.target.id==='shopFilter'){shopFilter=e.target.value;shop(shopKind);}
});
function setExtraSkills(open){
 if(phoneMode){phone?.page(open);return;}
 extraSlotsOpen=open;
 try{localStorage.setItem('ashenford-extra-hotbar',String(open));}catch{}
 syncExtraSkills();
}
function syncExtraSkills(){
 const shown=phoneMode||(extraSlotsOpen??sim.player.hotbar.slice(6).some(Boolean)),toggle=$('toggleExtraSkills');
 setProperty($('extraActionbar'),'hidden',!shown);setAttribute(toggle,'aria-expanded',String(shown));
 setText(toggle,(localize("app.skills-7-0") + " ")+(shown?'▾':'▸'));
}
function setHotbarSlot(index,id){
 if(!assignHotbar(sim.player,index,id))return false;
 if(index===2&&id)markTutorial(sim,'slotThree');
 if(index>=6&&id)setExtraSkills(true);
 buildBar();save();return true;
}
function buildBar(){
 const a=sim.player;
 function slotMarkup(key,i){
  const id=i===0?'attack':a.hotbar[i];
  const skill=SKILLS[id],name=i===0?localize("app.attack-2"):skill?.name.split(':')[0]||localize("app.empty");
  return '<button '+(i>0&&id?'draggable="true" ':'')+'data-action="'+(id||'skills')+'" data-index="'+i+'" title="'+esc(skill?.name||name)+'"><kbd>'+key+
   '</kbd><span class="ability">'+(id?skillIcon(id,skill):icon('empty'))+'</span><small>'+esc(name)+'</small><em class="cooldown"></em></button>';
 }
 const slots=[...HOTBAR_KEYS].map(slotMarkup);
 let main=slots.slice(0,6).join('');
 for(const [id,label,key,glyph] of [['returnTown',localize("app.return-to-town-2"),'T','✧'],['rest',localize("app.sit"),'R','♧'],['auto',localize("app.auto-combat-2"),'B','⟳'],['inventory',localize("app.inventory"),'I','♜'],['skills',localize("app.skills"),'K','✥']]){
  main+='<button data-action="'+id+'"><kbd>'+key+'</kbd><span class="ability">'+(id==='returnTown'?skillIcon(id,SKILLS[id]):glyph)+
   '</span><small>'+label+'</small><em class="cooldown"></em></button>';
 }
 $('actionbar').innerHTML=main;$('extraActionbar').innerHTML=slots.slice(6).join('');
 syncExtraSkills();updateActionBar();
}
function updateActionBar(){
 const arena=controlledTournamentArena(sim),battle=arena||sim,a=battle.player,target=selected?.mapId===a.mapId?selected:a.target;
 const waiting=!!arena&&!canActInArena(arena);
 for(const button of $('game').querySelectorAll('#actionbar [data-action], #extraActionbar:not([hidden]) [data-action]')){
  const id=button.dataset.action,skill=SKILLS[id],rank=a.skills[id]||0;
  const spent=id==='songLife'&&!!a.songLifeSpent;
  const locked=!!skill&&(!rank||!skillMatches(a,skill)||skill.cityOnly||skill.passive||spent);
  setProperty(button,'disabled',spent||id==='rest'&&(!a.alive||!canRest(a,battle.time))||
   waiting&&id!=='inventory'&&id!=='skills');
  button.classList.toggle('locked',locked||!!skill&&a.silenced>0);
  button.classList.toggle('queued',a.queuedSkill?.id===id);
  if(id==='auto'||id==='rest'){
   const active=id==='auto'?a.auto:a.resting;
   button.classList.toggle('on',!!active);
   setAttribute(button,'aria-pressed',String(!!active));
  }
  if(id==='rest'){
   setAttribute(button,'title',battle.skillReason(id,a)||localize("app.sit-or-stand-restore-2-percent"));
  }else if(skill){
   const title=battle.skillReason(id,a,target)||skill.name+' · '+skillMana(id,rank,a)+' MP'+(isAttackSkill(id)?(" " + localize("app.can-be-queued")):'');
   setAttribute(button,'title',title);
  }
  const seconds=id==='returnTown'&&a.returnCast?a.returnCast.left:id==='attack'?a.cooldown:a.cooldowns[id];
  setText(button.querySelector('.cooldown'),spent?'':seconds>0?Math.ceil(seconds):locked?'×':'');
 }
}
function action(id){
 if(!ready)return;
 const locked=tournamentLocked(sim),arena=controlledTournamentArena(sim),battle=arena||sim,a=battle.player;
 if(id==='songLife'&&a.songLifeSpent)return;
 if(locked&&id==='auto'){toggleTournamentHero();return;}
 if(heroOutOfPlay(sim)){if(id==='map')map();return;}
 if(sim.observedId&&!arena&&!['inventory','skills','map'].includes(id)){
  toast(localize("app.stop-spectating-to-control-your-hero"));return;
 }
 if(id==='inventory'){inspect(actorById(sim.player.id));return;}
 if(id==='skills'){skillPanel();return;}
 if(id==='map'){map();return;}
 if(locked&&(!canActInArena(arena)||id==='returnTown'||id==='rest'))return;
 const support=['heal','shield','might','windwalk','health','mentalProtection'].includes(id);
 const target=support?(selected&&!selected.isMob?selected:a):(battle.canAttack(a,selected)?selected:a.target);
 if(!battle.requestSkill(id,a,target))toast(a.actionError||localize("app.this-action-is-currently-unavailable"));
 else{
  if((id==='attack'||isAttackSkill(id)||['root','dispel','silence','wound','banish'].includes(id))&&a.target){
   selected=a.target;renderer.selected=selected;
  }
  if(a.queuedSkill)toast(SKILLS[id].name+(" " + localize("app.queued-until-the-shot-is-ready")));
 }
 updateUI();
}
for(const bar of [$('actionbar'),$('extraActionbar')])bar.onclick=e=>{const b=e.target.closest('[data-action]');if(b)action(b.dataset.action);};
$('toggleExtraSkills').onclick=()=>{setExtraSkills($('extraActionbar').hidden);updateActionBar();};
function visibleRewardNotice(viewer=sim.viewActor,terrain=sim.terrain){
 return rewardNotice(viewer,terrain,()=>sim.mobs.filter(mob=>mob.alive||mobCanRespawn(sim,mob)));
}
function refreshMap(){const notice=visibleRewardNotice();setText($('mapRewardNotice'),notice);setProperty($('mapRewardNotice'),'hidden',!notice);const title=sim.terrain.name+' · '+sim.terrain.range;if($('mapTitle').textContent!==title){setText($('mapTitle'),title);setHTML($('routes'),sim.terrain.portals.map(g=>btn((localize("app.en-route") + " ")+g.name,'gate',g.id)).join(''));}setHTML($('mapLegend'),'<span style="--dot:'+MAP_COLORS.self+("\">" + localize("app.you") + "</span><span style=\"--dot:")+MAP_COLORS.ally+("\">" + localize("app.our-clan") + "</span>")+(sim.terrain.pvp?'<span style="--dot:'+MAP_COLORS.other+("\">" + localize("app.no-clan") + "</span><span style=\"--dot:")+MAP_COLORS.clanEnemy+("\">" + localize("app.rival-clans") + "</span>"):'<span style="--dot:'+MAP_COLORS.neutral+("\">" + localize("app.other-travelers") + "</span>")));renderer.drawMap($('worldMap'),true);updateMapInspect();}
function map(){$('mapEyebrow').textContent=controlledTournamentArena(sim)?localize("app.clan-tournament-arena-2"):tournamentLocked(sim)?localize("app.private-arena-spectating"):localize("app.frontier-lands-maps-of-10-10");mapSelectedActor=null;open('mapDialog');refreshMap();}
function mapActorAt(p){return mapActors(sim).map(a=>({a,d:Math.hypot((a.x/sim.terrain.width-p.x)*$('worldMap').width,(a.y/sim.terrain.height-p.y)*$('worldMap').height)})).filter(row=>row.d<19).sort((a,b)=>a.d-b.d)[0]?.a;}
function updateMapInspect(){const a=sim.scene.allActors.find(a=>a.id===mapSelectedActor&&a.alive&&a.mapId===sim.viewMapId&&!a.journey),clan=a&&sim.clans.find(c=>c.id===a.clanId);const arena=controlledTournamentArena(sim),observing=arena?!canActInArena(arena):!!sim.observedId;const html=a?'<strong>'+esc(actorDisplayName(a))+' ['+a.level+']</strong>'+(clan?' · '+esc(clan.name):(" " + localize("app.no-clan-2")))+' · HP '+Math.ceil(a.hp)+'/'+a.maxHp+' · MP '+Math.floor(a.mp)+'/'+a.maxMp+btn(localize("app.inspect-2"),'inspect',a.id):observing?localize("app.spectator-mode-click-a-character-marker"):phoneMode?localize("phone.mapHint"):localize("app.allies-are-labeled-on-the-map");if($('mapInspect').innerHTML!==html)$('mapInspect').innerHTML=html;}
$('routes').onclick=e=>{if(sim.observedId||heroOutOfPlay(sim)){toast(localize("app.spectator-map"));return;}const b=e.target.closest('[data-do]');if(!b)return;const g=sim.terrain.portals.find(g=>g.id===b.dataset.value);close($('mapDialog'));if(!sim.routeTo(sim.player,g.to)&&sim.player.actionError)toast(sim.player.actionError);};
$('worldMap').onpointerdown=e=>{
 if(e.button!==0)return;
 const p=mapCanvasPoint(e.currentTarget,e.clientX,e.clientY);if(!p)return;
 const arena=controlledTournamentArena(sim),actor=mapActorAt(p);
 const observing=arena?!canActInArena(arena):!!sim.observedId||heroOutOfPlay(sim);
 const intent=worldMapAction(actor,observing,phone?.inspectMap()?2:e.button);
 if(intent==='inspect'){mapSelectedActor=actor.id;updateMapInspect();return;}
 if(intent!=='move')return;
 if(!arena)sim.skill('stop');
 moveHeroTo(p.x*sim.terrain.width,p.y*sim.terrain.height);close($('mapDialog'));
};
$('worldMap').oncontextmenu=e=>{e.preventDefault();const p=mapCanvasPoint(e.currentTarget,e.clientX,e.clientY),actor=p&&mapActorAt(p);if(actor){mapSelectedActor=actor.id;updateMapInspect();}};
$('mapInspect').onclick=e=>{const button=e.target.closest('[data-do="inspect"]');if(!button)return;const actor=actorById(button.dataset.value);if(actor){close($('mapDialog'));ratingReturn=null;inspect(actor);}};
function moveHeroTo(x,y){
 if(tournamentLocked(sim)){
  const arena=controlledTournamentArena(sim);
  if(canActInArena(arena))arena.moveTo(arena.hero,x,y);
  return;
 }
 const a=sim.player;
 delete a.dungeonAutoTravel;
 if(a.leaderMode)sim.skill('stop');
 a.auto=false;
 sim.moveTo(a,x,y,{retryPortal:true});sim.rallyAt(x,y);
}
function stopHero(){
 const arena=controlledTournamentArena(sim);
 if(arena){
  if(canActInArena(arena))arena.moveTo(arena.hero,arena.hero.x,arena.hero.y);
 }else sim.skill('stop');
}
function select(a){
 targetHudClosed=false;
 selected=a;renderer.selected=a;
 const arena=controlledTournamentArena(sim),battle=arena||sim;
 if(!tournamentLocked(sim)||arena&&!arena.observedId){
  if(battle.canAttack(battle.player,a))battle.targetMob(battle.player,a,{manual:true});
  else battle.player.manualTarget=null;
 }
 updateUI();
}

const assistScene=()=>controlledTournamentArena(sim)||sim;
const assistAvailable=()=>{
 if(!ready||!displaySettings.showAssist||heroOutOfPlay(sim))return false;
 const arena=controlledTournamentArena(sim);
 return arena?!arena.observedId:!sim.observedId&&!tournamentLocked(sim)&&sim.player.alive&&!sim.player.journey;
};
const assistPool=scene=>!scene.isTournamentArena&&assistKind==='mobs'?scene.mobs:scene.actors;
const assistInCity=()=>!!MAPS[assistScene().player.mapId]?.city;
const assistCollapsed=()=>displaySettings.compactAssist||(assistInCity()&&!assistExpandedInCity);
function assistBar(value,max,mana=false,color=''){
 const percent=max>0?Math.min(100,Math.max(0,Math.round(100*value/max))):0;
 return '<span class="assist-bar'+(mana?' mana':'')+'" title="'+(mana?'MP':'HP')+'"><i style="width:'+percent+'%;'+
  (color?'--target-health:'+color:'')+'"></i></span>';
}
function updateAssistHud(){
 const scene=assistScene(),mapId=scene.player.mapId;
 if(mapId!==assistMapId){assistMapId=mapId;assistExpandedInCity=false;}
 const visible=assistAvailable();
 setProperty($('assistHud'),'hidden',!visible);
 if(!visible)return;
 const collapsed=assistCollapsed(),label=collapsed?localize("app.expand-target-assist"):localize("app.collapse-target-assist");
 setAttribute($('assistHud'),'data-collapsed',String(collapsed));
 setAttribute($('toggleAssist'),'aria-expanded',String(!collapsed));
 setAttribute($('toggleAssist'),'aria-label',label);
 setAttribute($('toggleAssist'),'title',label);
 setText($('toggleAssist'),collapsed?'+':'−');
 for(const id of ['assistSort','assistKinds','assistRows','resizeAssist'])setProperty($(id),'hidden',collapsed);
 if(collapsed)return;
 const hero=scene.player,pvp=scene.terrain.pvp,sort=$('assistSort').value,kind=scene.isTournamentArena?'actors':assistKind;
 for(const button of $('assistKinds').querySelectorAll('button'))setAttribute(button,'aria-pressed',String(button.dataset.assistKind===kind));
 const targets=nearbyAssistTargets(scene,assistPool(scene),sort);
 let enemyCount=targets.length;
 if(kind==='mobs')enemyCount=scene.actors.filter(actor=>assistDistance(scene,actor)<=ASSIST_RANGE).length;
 setText($('assistPlayersButton'),(localize("app.players") + " ")+enemyCount);
 const clanNames=kind==='actors'?new Map(sim.clans.map(clan=>[clan.id,clan.name])):null;
 const rows=targets.map(({target})=>{
  const meta=target.isMob?'':(clanNames.get(target.clanId)||localize("app.no-clan"))+' · '+heroName(target);
  return '<button type="button" class="assist-row" data-ui-key="assist-'+esc(target.id)+'" data-assist-target="'+esc(target.id)+
   '" aria-pressed="'+(target===hero.target)+'"><span class="assist-identity"><strong title="'+esc(actorDisplayName(target))+'">'+esc(actorDisplayName(target))+
   '</strong><span class="assist-level">'+target.level+(" " + localize("app.lv") + "</span></span>")+
   (meta?'<span class="assist-meta" title="'+esc(meta)+'">'+esc(meta)+'</span>':'')+
   assistBar(target.hp,target.maxHp,false,actorHealthColor(hero,target,pvp,scene))+
   (target.isMob?'':assistBar(target.mp,target.maxMp,true))+'</button>';
 });
 setHTML($('assistRows'),rows.join('')||("<p>" + localize("app.none") + " ")+(kind==='actors'?localize("app.enemies"):localize("app.targets"))+(" " + localize("app.in-range") + " ")+ASSIST_RANGE+'</p>');
}
$('toggleAssist').onclick=()=>{
 if(!assistAvailable())return;
 const expand=assistCollapsed();
 assistExpandedInCity=expand&&assistInCity();
 displaySettings.compactAssist=!expand;
 storeDisplaySettings();
};
$('assistKinds').onclick=e=>{
 const button=e.target.closest('[data-assist-kind]');
 if(!button||tournamentLocked(sim))return;
 assistKind=button.dataset.assistKind;
 for(const choice of $('assistKinds').querySelectorAll('button'))setAttribute(choice,'aria-pressed',String(choice===button));
 $('assistRows').scrollTop=0;
 updateAssistHud();
};
$('assistSort').onchange=()=>{$('assistRows').scrollTop=0;updateAssistHud();};
$('assistRows').onclick=e=>{
 const button=e.target.closest('[data-assist-target]');
 if(!button||!assistAvailable())return;
 const scene=assistScene(),target=assistPool(scene).find(actor=>actor.id===button.dataset.assistTarget);
 if(assistDistance(scene,target)>ASSIST_RANGE){updateAssistHud();return;}
 pendingNpc=null;scene.player.destination=null;
 select(target);
 $('assistRows').scrollTop=0;
};
canvas.onpointerdown=e=>{
 if(!ready)return;
 const locked=tournamentLocked(sim);
 if((sim.observedId||heroOutOfPlay(sim))&&!locked)return;
 const r=canvas.getBoundingClientRect(),p=renderer.worldPoint(e.clientX-r.left,e.clientY-r.top);
 if(locked){
  const arena=controlledTournamentArena(sim);
  if(arena&&e.button!==0)return;
  const hit=sim.actors.filter(a=>(!arena||a.alive)&&Math.abs(p.x-a.x)<42&&p.y>a.y-120&&p.y<a.y+25)
   .sort((a,b)=>distance(a,p)-distance(b,p))[0];
  if(hit)select(hit);
  else if(canActInArena(arena)){moveHeroTo(p.x,p.y);select(null);}
  if(arena)canvas.focus();
  return;
 }
 const npc=sim.terrain.npcs.find(n=>(n!==DUNGEON_MENTOR||dungeonsEnabled(sim))&&
  (Math.abs(n.x-p.x)<45&&p.y>n.y-(n.shop==='flight'?175:110)&&p.y<n.y+25||
   n.shop==='flight'&&Math.abs(n.x-p.x)<180&&p.y>n.y-170&&p.y<n.y-125));
 sim.player.destination=null;
 if(sim.player.mapId===DUNGEON_TOWN&&dungeonsEnabled(sim)&&dungeonGateHit(p)){
  pendingNpc=null;dungeonPanel();return;
 }
 if(npc){delete sim.player.dungeonAutoTravel;sim.player.auto=false;pendingNpc=npc;sim.moveTo(sim.player,npc.x,npc.y);return;}
 pendingNpc=null;
 const hit=[...sim.mobs,...sim.actors.filter(a=>!a.isPlayer)].filter(a=>a.alive&&
  Math.abs(p.x-a.x)<(a.isMob?Math.max(38,(MOB_TYPES[a.type].size||0)*.3):38)&&
  p.y>a.y-(a.isMob?Math.max(90,MOB_TYPES[a.type].size||0):115)&&p.y<a.y+20)
  .sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
 if(hit)select(hit);else{select(null);moveHeroTo(p.x,p.y);}
 canvas.focus();
};
canvas.oncontextmenu=e=>{e.preventDefault();stopHero();select(null);};canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(renderer.zoom+(e.deltaY<0?.08:-.08));},{passive:false});
function zoom(n){renderer.setZoom(n);$('zoomValue').textContent=Math.round(renderer.zoom*100)+'%';}
function updateHeroHud(a,observing){
 const need=XP_REQUIRED(a.level,sim.worldSettings.xpCurve),maxMp=stats(a).maxMp,capped=a.level>=MAX_LEVEL;
 setText($('heroName'),actorDisplayName(a));
 setText($('levelBadge'),a.level);
 setText($('compactHeroLevel'),a.level);
 setText($('classLabel'),heroName(a));
 setText($('healthText'),Math.ceil(a.hp)+' / '+a.maxHp);
 setStyle($('healthFill'),'width',a.hp/a.maxHp*100+'%');
 setText($('manaText'),Math.floor(a.mp)+' / '+maxMp);
 setStyle($('manaFill'),'width',a.mp/maxMp*100+'%');
 setStyle($('heroXpFill'),'width',(capped?100:a.xp/need*100)+'%');
 setText($('coins'),a.coins+(" " + localize("app.coins-2")));
 setProperty($('heroAutoSettings'),'hidden',observing);
 setProperty($('heroAutonomySetting'),'hidden',observing);
 setAttribute($('portraitButton'),'aria-label',observing?(localize("app.inspect-2") + " ")+actorDisplayName(a):localize("app.equipment"));
 if(displaySettings.showHero&&displaySettings.heroPanelMode==='standard'&&!compactHero()&&
    (!tournamentLocked(sim)||controlledTournamentArena(sim)))renderer.hudPortrait($('hudPortrait'),a);
 setProperty($('playerActivity'),'hidden',!observing);
 if(observing)setText($('playerActivity'),actorActivity(a));
 const buffs=$('playerBuffs'),effects=heroEffects(a,sim.time),grouped=!observing&&a===sim.player;
 const rows=grouped?heroEffectRows(effects):[effects],ordered=grouped?rows.flat():effects;
 const signature=JSON.stringify([grouped,ordered.map(({left,...effect})=>effect)]);
 if(heroBuffSignature!==signature){
  setAttribute(buffs,'data-grouped',String(grouped));
  setHTML(buffs,grouped?rows.map(row=>'<div class="player-buff-row">'+effectTiles(row)+'</div>').join(''):effectTiles(effects));
  heroBuffSignature=signature;
 }else buffs.querySelectorAll('.effect-time').forEach((el,i)=>{
  setText(el,effectCaption(ordered[i]));
 });
 updateAllies(a,observing);
}
function targetDetail(target){
 if(!target.isMob){
  if(target.alive)return heroName(target);
  return target.mapId===ARENA_ID?localize("app.eliminated-from-the-match"):(localize("app.unconscious-returning-in") + " ")+Math.ceil(target.dead)+(" " + localize("app.s"));
 }
 if(!target.alive)return mobCanRespawn(sim,target)?(localize("app.respawn") + " ")+Math.ceil(target.dead)+(" " + localize("app.s")):localize("app.does-not-respawn-in-this-phase");
 const spec=MOB_TYPES[target.type],health=spec.boss?localize("app.see-the-boss-bar-for-health"):Math.ceil(target.hp)+' HP';
 if(target.dungeonStats)return health+' · '+target.dungeonStats.xp+(" " + localize("app.xp-for-the-party"));
 const xp=Math.floor(MOB_XP(target.level)*rewardRates(sim.player,sim.terrains[target.mapId],target).xp*(spec.xpFactor||1));
 return health+' · '+xp+(" " + localize("app.xp-for-all-damage-dealt"));
}
function updateTargetHud(viewer,locked){
 const target=selected;
 const hud=$('target'),dock=locked?$('fieldHud'):$('topCenterHud');
 if(!phoneMode&&hud.parentElement!==dock)dock.append(hud);
 setProperty(hud,'hidden',!target||targetHudClosed);
 if(!target||targetHudClosed){targetEffects.hide();return;}
 const relation=mapRelation(viewer,target,sim.terrain.pvp,sim);
 const role=target.isMob?localize("app.enemy"):relation==='alliance'?localize("app.alliance-ally"):'';
 const clan=sim.clans.find(c=>c.id===target.clanId);
 const hostile=!locked&&!sim.observedId&&sim.canAttack(sim.player,target);
 setProperty($('targetRole'),'hidden',!role);
 setText($('targetRole'),role);
 setHTML($('targetName'),esc(actorDisplayName(target))+(" <span class=\"target-level\">" + localize("app.lv") + " ")+target.level+'</span>');
 setProperty($('targetClan'),'hidden',!clan);
 setText($('targetClan'),clan?.name||'');
 setStyle($('targetHealth'),'width',target.hp/target.maxHp*100+'%');
 setStyle($('targetHealth'),'background',actorHealthColor(viewer,target,sim.terrain.pvp,sim));
 setText($('targetHealthValue'),targetResourceText(target.hp,target.maxHp));
 setProperty($('targetManaBar'),'hidden',!!target.isMob);
 if(!target.isMob){
  setStyle($('targetMana'),'width',Math.max(0,Math.min(100,target.mp/Math.max(1,target.maxMp)*100))+'%');
  setText($('targetManaValue'),targetResourceText(target.mp,target.maxMp,'MP'));
 }
 setText($('targetDetail'),targetDetail(target));
 setText($('targetAction'),hostile?localize("app.attack-3"):target.isMob?localize("app.unavailable"):localize("app.inspect-2"));
 setProperty($('targetAction'),'disabled',target.isMob&&!hostile);
 setProperty($('supportAction'),'hidden',target.isMob||!hostile);
 setHTML($('targetBuffs'),effectMarkup(target));
 targetEffects.refresh();
}

const tutorialCard=$('tutorialHud'),tutorialActions=$('tutorialActions'),tutorialArrow=$('tutorialArrow');
function finishMasteryPanel(){
 if(!masteryViewed)return false;
 masteryRead(sim,masteryViewed);masteryViewed=null;
 $('masteryButton').classList.toggle('has-updates',sim.mastery.unseen);
 return true;
}
for(const event of ['cancel','close'])$('panelDialog').addEventListener(event,()=>{
 if(event==='close'&&$('panelDialog').open)return;
 if(finishMasteryPanel())save();
});
function masteryPanel(){
 panelMode='mastery';
  panel(localize('mastery.title'),localize('engine.wanderer'),masteryMarkup(sim,{openPaths:displaySettings.masteryOpenPaths}));
 masteryViewed={...sim.mastery.metrics};
 $('masteryButton').classList.remove('has-updates');
}
$('panelBody').addEventListener('toggle',event=>{
 if(panelMode!=='mastery'||!event.target.matches('details[data-mastery-path]'))return;
 const paths=[...$('panelBody').querySelectorAll('details[data-mastery-path][open]')].map(detail=>detail.dataset.masteryPath);
 if(paths.length===displaySettings.masteryOpenPaths.length&&paths.every(id=>displaySettings.masteryOpenPaths.includes(id)))return;
 displaySettings.masteryOpenPaths=paths;storeDisplaySettings();
},true);
$('masteryButton').onclick=()=>{if(ready&&chosen)masteryPanel();};
for(const id of ['showMastery','showMasteryTracker'])$(id).onchange=event=>{
 displaySettings[id]=event.target.checked;
 if(id==='showMasteryTracker'&&event.target.checked)guideMode='mastery';
 storeDisplaySettings();syncTutorial(tournamentLocked(sim));
};

let rosterSignature='';
function syncTournamentRoster(){
 const dialog=$('tournamentRosterDialog');
 if(!sim||sim.tournament?.phase!=='roster'){
  rosterSignature='';if(dialog.open)dialog.close();return;
 }
 const e=sim.tournament,squad=e.squads[e.rosterClanId];
 const signature=e.cycle+':'+squad.join(',');
 if(signature!==rosterSignature){
  rosterSignature=signature;
  const members=sim.members(sim.clans.find(c=>c.id===e.rosterClanId)).sort((a,b)=>b.level-a.level||a.id.localeCompare(b.id));
  const rows=members.map(a=>{
   const hero=a===sim.player,checked=squad.includes(a.id);
   return '<label class="tournament-roster-member"><input type="checkbox" data-roster-actor="'+esc(a.id)+'"'+(checked?' checked':'')+(hero?' disabled':'')+'><strong>'+esc(actorDisplayName(a))+'</strong><small>'+esc(heroName(a))+' · '+a.level+' '+localize('app.lv')+(hero?' · '+esc(localize('tournament-roster.hero')):'')+'</small></label>';
  }).join('');
  setHTML($('tournamentRosterBody'),'<div class="tournament-roster-count"><span>'+esc(TOURNAMENT_FORMATS[e.format]||e.format)+'</span><strong>'+esc(localize('tournament-roster.count',{count:squad.length,total:e.rosterSize}))+'</strong></div><div class="tournament-roster-grid">'+rows+'</div>');
  $('confirmTournamentRoster').disabled=!validTournamentRoster(sim);
 }
 if(!dialog.open)open('tournamentRosterDialog');
}
$('tournamentRosterDialog').addEventListener('cancel',event=>event.preventDefault());
$('tournamentRosterBody').addEventListener('change',event=>{
 const input=event.target.closest('[data-roster-actor]');if(!input)return;
 selectTournamentMember(sim,input.dataset.rosterActor,input.checked);
 rosterSignature='';syncTournamentRoster();save();
});
$('confirmTournamentRoster').onclick=()=>{
 if(!confirmTournamentRoster(sim))return;
 $('tournamentRosterDialog').close();rosterSignature='';last=performance.now();updateUI();save();updateWorldWakeups();
};

let tutorialPoint=null,tutorialHighlights=new Set(),guideMode='mastery';
function renderMasteryGuide(path){
 const guide=masteryTracker(sim,path),collapsed=sim.mastery.collapsed;
 if(tutorialCard.parentNode!==$('eventHudStack'))$('eventHudStack').append(tutorialCard);
 setProperty(tutorialCard,'hidden',false);setAttribute(tutorialCard,'data-guide','mastery');
 setText($('guideLabel'),localize('mastery.title'));setText($('tutorialTitle'),guide.title);
 setText($('tutorialDetail'),guide.detail);setHTML($('tutorialBody'),guide.body);setHTML(tutorialActions,guide.actions);
 setProperty($('tutorialDeathHint'),'hidden',true);
 setProperty($('collapseMastery'),'hidden',false);setText($('collapseMastery'),collapsed?'+':'−');
 const label=localize(collapsed?'mastery.expand':'mastery.collapse');
 setAttribute($('collapseMastery'),'aria-label',label);setAttribute($('collapseMastery'),'title',label);
 setAttribute($('collapseMastery'),'aria-expanded',String(!collapsed));
 for(const node of [$('tutorialBody'),$('tutorialDetail'),tutorialActions])setProperty(node,'hidden',collapsed);
 tutorialPoint=null;
 for(const element of tutorialHighlights)element.classList.remove('tutorial-highlight');
 tutorialHighlights.clear();
}
$('guideTabs').onclick=event=>{
 const button=event.target.closest('[data-guide-tab]');if(!button)return;
 guideMode=button.dataset.guideTab;syncTutorial(tournamentLocked(sim));
};
$('collapseMastery').onclick=()=>{
 sim.mastery.collapsed=!sim.mastery.collapsed;sim.mastery.revision++;syncTutorial(tournamentLocked(sim));save();
};
tutorialActions.addEventListener('click',event=>{
 const button=event.target.closest('[data-mastery-action]');if(!button)return;
 if(button.dataset.masteryAction==='menu')masteryPanel();
 if(button.dataset.masteryAction==='unpin'){masteryPin(sim,null);syncTutorial(tournamentLocked(sim));save();}
});

function setTutorialEnabled(enabled){
 if(!ready)return;
 sim.tutorial.enabled=enabled;
 updateUI();
 save();
}

$('dismissTutorial').onclick=()=>{
 if(tutorialCard.dataset.guide==='mastery'){displaySettings.showMasteryTracker=false;storeDisplaySettings();syncTutorial(tournamentLocked(sim));return;}
 open('tutorialHideDialog');
};
$('tutorialHideForm').onsubmit=event=>{
 event.preventDefault();
 $('tutorialHideDialog').close();
 if(event.submitter?.value==='hide')setTutorialEnabled(false);
};

tutorialActions.onclick=event=>{
 const command=event.target.closest('[data-tutorial-action]')?.dataset.tutorialAction;
 if(!command||!ready||!chosen||!sim.tutorial.enabled||tournamentLocked(sim)||warper?.active)return;
 const a=sim.player;
 if(command==='next'){
  if(advanceTutorial(sim)){updateUI();save();}
  return;
 }
 if(command==='mastery'){masteryPanel();return;}
 if(command==='atlas'){atlas();return;}
 if(command==='map'){map();return;}
 if(command==='safeFarm'){sim.setSafeFarm(true);updateUI();save();return;}
 if(command==='skills'&&['skills','slotThree'].includes(sim.tutorial.step)){skillPanel();return;}
 if($('panelDialog').open)close($('panelDialog'));
 if(command==='rest'||command==='returnTown'){action(command);return;}
 sim.skill('stop');
 if(command==='weapons'||command==='skills'){
  if(command==='weapons')shopGrade=0;
  goShop(command);
 }else{
  const to=command==='frontier'?'starter':command==='pvp'?'pvp':null;
  pendingNpc=null;
  if(to&&a.mapId!==to&&!sim.routeTo(a,to,{retryPortal:true})&&a.actionError)toast(a.actionError);
 }
 updateUI();
};

function syncTutorial(locked){
 const a=sim.player,tutorial=sim.tutorial;
 const playing=chosen&&!locked&&!a.awaitingClass&&!a.eliminated&&!sim.observedId&&!warper?.active;
 if(chosen&&!locked&&updateTutorial(sim))save();
 const teaching=playing&&tutorial.enabled&&tutorial.step!=='done';
 const pinned=masteryPath(sim.mastery.pinned),showPinned=playing&&displaySettings.showMasteryTracker&&pinned&&masteryAvailable(sim,pinned);
 setProperty($('guideTabs'),'hidden',!(teaching&&showPinned));
 for(const b of $('guideTabs').querySelectorAll('button'))setAttribute(b,'aria-pressed',String(b.dataset.guideTab===guideMode));
 if(showPinned&&(guideMode==='mastery'||!teaching)){renderMasteryGuide(pinned);return;}
 setAttribute(tutorialCard,'data-guide','tutorial');setText($('guideLabel'),localize('tutorial.label'));
 setProperty($('collapseMastery'),'hidden',true);setProperty($('tutorialBody'),'hidden',false);setProperty($('tutorialDetail'),'hidden',false);setProperty(tutorialActions,'hidden',false);
 const show=teaching;
 setProperty($('tutorialDeathHint'),'hidden',!show||a.alive);
 setProperty(tutorialCard,'hidden',!show||!a.alive);
 const guide=show&&a.alive?tutorialGuide(sim):null;
 const weaponsOpen=panelMode==='shop'&&shopKind==='weapons';
 const inPanel=guide&&$('panelDialog').open&&(
  weaponsOpen&&['weapon','grades','mentor'].includes(guide.step)||
  panelMode==='training'&&['mentor','powerAttack','returnTraining','trainFive','atlas'].includes(guide.step)||
  panelMode==='skills'&&['skills','slotThree','levelFive'].includes(guide.step)||
  panelMode==='atlas'&&['atlas','pvp'].includes(guide.step));
 const parent=inPanel?$('tutorialPanelGuide'):$('eventHudStack');
 if(tutorialCard.parentNode!==parent)parent.append(tutorialCard);
 if(guide){
  setAttribute(tutorialCard,'data-step',guide.step);
  setText($('tutorialTitle'),guide.title);
  setText($('tutorialBody'),phone?.guideText(guide)||guide.body);
  setText($('tutorialDetail'),guide.detail);
  const buttons=guide.actions.filter(button=>{
   if(button.action==='safeFarm')return phoneMode||!displaySettings.showHero||compactHero();
   return !inPanel||!(button.action==='weapons'&&weaponsOpen||button.action==='skills'&&['skills','training'].includes(panelMode)||
    button.action==='atlas'&&panelMode==='atlas');
  });
  setHTML(tutorialActions,buttons.map(({action,label})=>'<button type="button" data-tutorial-action="'+action+'">'+esc(label)+'</button>').join(''));
 }
 tutorialPoint=guide&&!inPanel?tutorialGuidePoint(sim,guide.waypoint):null;
 const highlights=new Set();
 for(const selector of guide?.highlights||[])for(const element of document.querySelectorAll(selector))highlights.add(element);
 for(const element of tutorialHighlights)if(!highlights.has(element))element.classList.remove('tutorial-highlight');
 for(const element of highlights)element.classList.add('tutorial-highlight');
 tutorialHighlights=highlights;
}

function drawTutorialArrow(){
 if(!tutorialPoint||renderer.mapId!==sim.player.mapId){setProperty(tutorialArrow,'hidden',true);return;}
 const {x,y}=renderer.screenPoint(tutorialPoint.x,tutorialPoint.y-(tutorialPoint.shop?105:30));
 const margin=24,{width,height}=renderer;
 let left=x,top=y,angle=Math.PI/2;
 if(x<margin||x>width-margin||y<margin||y>height-margin){
  const dx=x-width/2,dy=y-height/2;
  const ratio=Math.min((width/2-margin)/Math.abs(dx),(height/2-margin)/Math.abs(dy));
  left=width/2+dx*ratio;top=height/2+dy*ratio;angle=Math.atan2(dy,dx);
 }
 setProperty(tutorialArrow,'hidden',false);
 setStyle(tutorialArrow,'transform','translate('+Math.round(left)+'px,'+Math.round(top)+'px) translate(-50%,-50%) rotate('+angle+'rad)');
}

function updateUI(){
 syncTournamentRoster();
 if(sim?.mastery)$('masteryButton').classList.toggle('has-updates',sim.mastery.unseen&&!(panelMode==='mastery'&&$('panelDialog').open));
 if(!ready)return;
 weaponPanel?.update();
 uiLayout?.update();
 const locked=tournamentLocked(sim),out=heroOutOfPlay(sim),observing=(!!sim.observedId||sim.player.eliminated)&&!locked,a=sim.player,viewer=sim.viewActor;
 const arena=controlledTournamentArena(sim),battle=arena||sim,fighter=battle.player;
 updateTournamentHUD();
 updateEventAlerts();
 const {announcement,status}=dungeonHud(sim);
 setProperty($('dungeonAnnouncement'),'hidden',locked||!announcement);
 setProperty($('dungeonRoomStatus'),'hidden',!status);
 setText($('dungeonAnnouncement'),announcement);setText($('dungeonRoomStatus'),status);
 updateJournalHud();
 updateDungeonMeter(sim);
 syncAllianceDecision(locked);
 syncDungeonRoomChoice(locked);
 $('game').classList.toggle('observing',observing);
 $('game').classList.toggle('hero-out-of-play',out);
 setText($('pauseButton'),sim.paused?localize("app.resume"):localize("app.pause"));
 setAttribute($('pauseButton'),'aria-pressed',String(sim.paused));
 setProperty($('observerBanner'),'hidden',arena?!arena.observedId:!sim.observedId&&!a.eliminated);
 const observerLabel=locked&&!sim.scene.observedId?localize("app.tournament-arena-overview"):
  sim.observedId?(localize("app.spectating") + " ")+actorDisplayName(viewer):localize("app.waiting-for-travelers-on-the-map");
 setText($('observerName'),a.eliminated&&!locked?(localize("app.eliminated-from-throne-battle") + " ")+observerLabel:observerLabel);
 setProperty($('stopObserve'),'disabled',!!a.eliminated&&!locked&&!sim.observedId);
 setProperty($('leaderModeButton'),'disabled',locked||observing||!leaderAvailable(sim));
 setAttribute($('leaderModeButton'),'title',a.mapId===DUNGEON_MAP?localize("app.lead-the-party-in-this-room"):a.clanId?localize("app.lead-clanmates-in-this-area"):localize("app.requires-clan-membership"));
 setAttribute($('leaderModeButton'),'aria-pressed',String(!!a.leaderMode));
 updateClashStatus();
 updateSpiderEntryStatus();
 updateHeroHud(observing?viewer:fighter,observing);
 updateActionBar();
 syncTutorial(locked);
 setProperty($('autonomy'),'checked',!!a.autonomous);
 setProperty($('joinClanEvents'),'checked',a.joinClanEvents!==false);
 setProperty($('safeFarm'),'checked',!!a.safeFarm);
 setProperty($('restoreMana'),'checked',!!a.restoreMana);
 setProperty($('autoPvp'),'checked',['pvp','both'].includes(a.autoTargetMode));
 setProperty($('autoPve'),'checked',['pve','both'].includes(a.autoTargetMode));
 if(selected&&(selected.mapId!==viewer.mapId||selected.journey||!sameDungeonInstance(viewer,selected)||
    !selected.alive&&(selected.mapId===DUNGEON_MAP&&selected.isMob||!!arena))){
  selected=null;renderer.selected=null;
 }
 if((arena?!arena.observedId:!locked&&!sim.observedId)&&fighter.target&&
    (fighter.selfDefense&&!fighter.target.isMob||!selected||!selected.alive)&&battle.canAttack(fighter,fighter.target)){
  selected=fighter.target;renderer.selected=selected;
 }
 const need=XP_REQUIRED(a.level,sim.worldSettings.xpCurve),capped=a.level>=MAX_LEVEL,town=MAPS[closestTown(MAPS,a.mapId)].name;
 setStyle($('xpBar'),'width',(capped?100:a.xp/need*100)+'%');
 setText($('bottomXp'),(localize("app.level") + " ")+a.level+(capped?'':' · '+a.xp+' / '+need+(" " + localize("app.xp"))));
 const terrain=sim.terrain,notice=visibleRewardNotice(viewer,terrain);
 setHTML($('locationTitle'),'<span class="location-heading"><span class="location-name">'+esc(terrain.name)+'</span><small class="location-range">'+
  esc(terrain.range)+(terrain.city?(" " + localize("app.safe")):'')+'</small></span>'+
  (notice?'<small class="location-penalty" title="'+esc(notice)+'">'+esc(notice)+'</small>':''));
 setText($('mapName'),sim.terrain.name.toUpperCase());
 const showMonsterCount=['spiders','crypt','phantom','castle'].includes(sim.viewMapId);
 setProperty($('mapMonsterCount'),'hidden',!showMonsterCount);
 if(showMonsterCount)setText($('mapMonsterCount'),localize('app.monsters-2')+' '+localMobCount(sim));
 const songDeath=a.pendingSongDeath;
 const songAvailable=!a.alive&&songDeath?.mapId===a.mapId&&availableLifeSong(sim,a);
 const fatalSongDeath=songDeath&&!songDeath.killerIsMob&&sim.worldSettings.mode!=='classic'&&MAPS[songDeath.mapId]?.pvp;
 setProperty($('deathOverlay'),'hidden',a.alive||observing||out);
 setProperty($('reviveBySong'),'hidden',!songAvailable);
 setProperty($('reviveBySong'),'disabled',!songAvailable);
 setProperty($('deathTravelLine'),'hidden',!!fatalSongDeath);
 setText($('deathHint'),fatalSongDeath?localize("app.the-bard-s-song-can-save"):(localize("app.resurrect-in-town-with-25-percent") + " ")+(a.autonomous?(localize("app.automatic-return-in") + " ")+Math.max(0,Math.ceil((a.autonomyReviveAt||sim.time)-sim.time))+(" " + localize("app.s-then-recover-and-resume-farming")):localize("app.auto-combat-is-off-xp-coins")));
 setText($('reviveTown'),town);
 setProperty($('confirmRevive'),'disabled',false);
 setText($('confirmRevive'),fatalSongDeath?localize("app.accept-defeat"):(localize("app.return-to") + " ")+town);
 updateTargetHud(viewer,locked);
 updateAssistHud();
 if($('leaderTravelDialog').open)updateLeaderTravelPrompt();
 phone?.refresh();
 if(displaySettings.showMap&&!displaySettings.compactMap&&(!phone||phone.mapVisible()))renderer.drawMap($('minimap'));
}
$('targetClose').onclick=()=>{targetHudClosed=true;updateUI();};
$('targetAction').onclick=()=>{if(!tournamentLocked(sim)&&!sim.observedId&&sim.canAttack(sim.player,selected))sim.requestSkill('attack',sim.player,selected);else if(selected&&!selected.isMob)inspect(selected);};$('supportAction').onclick=()=>{if(selected&&!selected.isMob)inspect(selected);};
function visibleEntity(actor){return actor.mapId===sim.viewMapId&&sameDungeonInstance(sim.viewActor,actor);}
function events(){for(const e of sim.drainEvents()){const a=e.actor;if(e.type==='tournamentPreparation')toast((localize("app.clan-tournament-preparation") + " ")+(TOURNAMENT.preparation/60)+(" " + localize("app.min-2")));if(e.type==='tournamentStart')toast(localize("app.clan-tournament-world-paused"));if(e.type==='tournamentFight')toast(localize("app.fight-started"));if(e.type==='tournamentEnd')toast(e.reason?legacyLabel(e.reason):localize("app.tournament-complete-rewards-distributed-through-clan")+' '+tournamentNextText(sim));if(e.type==='immortalWarrior'&&a?.isPlayer)toast((localize("app.immortal-warrior-restored") + " ")+e.restored+' HP','success');if(e.type==='debuffResult'&&(a?.isPlayer||e.target.isPlayer)){const name=SKILLS[e.skillId]?.name||(e.skillId===ELLIE_WOUND?localize("app.ellie-sue-s-weakening"):localize("app.spider-cocoon"));toast(name+': '+(e.outcome==='absorbed'?(localize("app.absorbed-by-mental-protection-charges") + " ")+e.charges:e.outcome==='resisted'?localize("app.target-resisted"):localize("app.applied")));}if(e.type==='pvpEpicLoot'&&a.isPlayer)toast((localize("app.pvp-loot") + " ")+e.items.map(item=>item.name+(item.count>1?' ×'+item.count:'')).join(', '));if(e.type==='epicAuction')toast((ITEMS[e.item]?.name||e.item)+': '+actorDisplayName(a)+(" " + localize("app.auction-payment-to-clan") + " ")+e.paid+(" " + localize("app.coins")));if(e.type==='castleWaveSpawn')toast(localize("app.bride-s-castle-211-monsters-appeared"));if(e.type==='castleArmed')toast(localize("app.castle-cleared-waiting-for-the-next"));if(e.type==='castleBossSpawn')toast(localize("app.the-dark-queen-has-appeared-in"));if(e.type==='castleEventEnd')toast(e.result.actorName?(localize("app.villainess-s-earring") + " ")+e.result.actorName+' · '+e.result.clanName:localize("app.the-dark-queen-has-fallen"));if(e.type==='darkBreath'&&sim.viewMapId==='castle'){toast(localize("app.breath-of-darkness-25-percent-maximum"));renderer.effects.push({type:'darkBreath',age:0,life:2});}if(e.type==='ghostHuntStart')toast(localize("app.spirit-world-200-reflections-appeared"));if(e.type==='cryptEventStart')toast(localize("app.crypt-event-started-spider-countdown-paused"));if(e.type==='cryptBossSpawn')toast(localize("app.the-lich-has-appeared-in-the"));if(e.type==='cryptEventEnd')toast(e.result.actorName?(localize("app.amulet-of-the-dead-2") + " ")+e.result.actorName+' · '+e.result.clanName:localize("app.the-lich-has-fallen"));if(e.type==='spiderEventStart')toast(localize("app.spider-lair-event-started"));if(e.type==='spiderBossSpawn')toast(localize("app.a-giant-spider-has-appeared-in"));if(e.type==='spiderEventEnd')toast(e.result.actorName?(localize("app.beetle-king-s-ring-2") + " ")+e.result.actorName+' · '+e.result.clanName:localize("app.the-giant-spider-has-fallen-the"));if(e.type==='entryBlocked'&&a?.isPlayer)toast(e.reason);if(e.type==='clanDividend'&&e.members.includes(sim.player.id))toast(localize("app.clan-gold")+e.share+(" " + localize("app.coins")));if(e.type==='clanReplaced'&&a?.isPlayer)toast(localize("app.a-new-recruit-took-your-place"));if(e.type==='clanRally'&&a.mapId===sim.viewMapId){const label=clashSummary(sim,sim.viewActor);if(label)toast(label);}if(e.type==='pvpKill'&&a?.isPlayer)toast((localize("app.pvp-kill") + " ")+(e.development?localize("app.clan-rating-and-progress")+e.development:(localize("app.clan-points-0") + " ")+e.reason));if(e.type==='returnInterrupted'&&a?.isPlayer)toast(localize("app.damage-interrupted-return-to-town"));if(e.type==='attack'&&a?.isPlayer&&e.skillId&&!a.auto)toast(SKILLS[e.skillId].name+(" " + localize("app.used")));if(e.type==='damage'&&visibleEntity(e.target)&&renderer.visible(e.target.x,e.target.y)){renderer.texts.push({x:e.target.x,y:e.target.y-95,text:formatCombatAmount(e.amount),color:e.target.isPlayer?'#efae98':'#ecd4a4',age:0});if(e.target.isPlayer)sound.effect('hit');}if(e.type==='release'&&e.projectile.mapId===sim.viewMapId&&sameDungeonInstance(sim.viewActor,e.projectile.source)&&renderer.visible(e.projectile.x,e.projectile.y)){const p=e.projectile;if(p.speed===0)renderer.effects.push({type:'slash',x:p.source.x,y:p.source.y,dir:p.source.dir,age:0,life:.35,color:p.style==='dagger'?'#d2a7fa':null});sound.effect(p.style);}if(e.type==='xp'&&a.isPlayer)renderer.texts.push({x:a.x,y:a.y-135,text:'+'+e.amount+(" " + localize("app.xp")),color:'#d9e8ac',age:0});if(e.type==='loot'&&a.isPlayer)toast((localize("app.added-to-inventory") + " ")+ITEMS[e.item].name);if(e.type==='level'&&a.isPlayer){toast((localize("app.level") + " ")+a.level+localize("app.new-ranks-are-available-at-the"));sound.effect('level');}if(e.type==='songRevive'&&visibleEntity(a)){renderer.effects.push({type:'heal',x:a.x,y:a.y,age:0,life:1,color:'#f6cf82'});if(a.isPlayer)toast((localize("app.you-were-resurrected-by") + " ")+actorDisplayName(e.bard));}if(e.type==='attack'&&SKILLS[e.skillId]?.fieldAbility&&visibleEntity(a)&&renderer.visible(a.x,a.y)){renderer.effects.push({type:'heal',x:a.x,y:a.y,age:0,life:.75,color:a.type==='bard'?'#ffdd95':'#c69afa'});sound.effect(e.style);}if(e.type==='death'&&a.isPlayer){keys.clear();sound.effect('death');}if(e.type==='kill'&&visibleEntity(e.mob)&&renderer.visible(e.mob.x,e.mob.y))sound.effect('death');if(e.type==='heal'&&visibleEntity(a))renderer.effects.push({type:'heal',x:a.x,y:a.y,age:0,life:.8,color:'#b8e2b0'});if(e.type==='travel'&&a.isPlayer){select(null);toast((localize("app.you-arrived-at") + " ")+sim.terrain.name);}}}
let panelRefreshTime=0;
function panelSignature(){
 if(panelMode==='bardServices')return JSON.stringify([bardNpcReason(sim),sim.player.coins,sim.player.hp,sim.player.mp,sim.player.maxHp,sim.player.maxMp,sim.player.clanId,sim.player.bardServices,sim.player.bardAutoWind,sim.player.bardAutoRecovery,sim.allActors.filter(a=>a.type==='bard'&&a.clanId===sim.player.clanId).map(a=>[a.id,a.clanId,a.skills.songWind,a.skills.songRecovery,a.retiredLife,a.eliminated,a.awaitingClass])]);
 if(panelMode==='clanEnhancements'){const c=sim.clans.find(c=>c.id===clanEnhancementId);return JSON.stringify([clanEnhancementId,clanEnhancementSource,c&&[c.id,c.name,c.leader,c.bank,c.enhancements],sim.player.coins,sim.player.clanId,sim.player.clanOfficerId,sim.player.alive,sim.allActors.filter(a=>a.clanId===clanEnhancementId).map(a=>[a.id,a.type,a.level,a.xp,clanBuffPower(a)])]);}
 if(!sim)return'';
 if(panelMode==='mastery')return 'mastery:'+sim.mastery.revision;
 if(panelMode==='dungeon'||panelMode==='server'&&worldTab==='dungeons')return dungeonPanelState(sim,dungeonTab);
 if(panelMode==='clanLedger'){
  const clan=sim.clans.find(c=>c.id===clanLedgerId);
  return clan?JSON.stringify([clanLedgerId,clanLedgerPage,clanLedgerLegacy,clan.gold,clan.bank,clan.ledger?.entries.length,clan.ledger?.tax,clan.ledger?.auction,clan.ledger?.event,clan.ledger?.paid,clanFunds(sim.members(clan))]):'';
 }
  if(panelMode==='tournament')return JSON.stringify([sim.tournament,sim.tournamentArena?.allActors.map(a=>[a.id,a.alive,Math.ceil(a.hp)]),Math.ceil(sim.time)]);
 if(panelMode==='server'&&['transfer','speed'].includes(worldTab))return JSON.stringify([worldTab,sim.player.mapId,sim.player.alive,!!sim.player.journey,tournamentLocked(sim),worldBusy]);
 if(panelMode==='clanAction')return 'clan-action';
 if(panelMode==='server'&&worldTab==='alliances')return JSON.stringify([allianceTab,sim.worldSettings.alliances,sim.worldSettings.longAlliances,sim.alliances,sim.player.clanId,sim.player.clanOfficerId,sim.player.eliminated,sim.player.awaitingClass,sim.clanRank().map(c=>[c.id,c.name,c.leader]),sim.allActors.filter(a=>a.clanId===sim.player.clanId).map(a=>[a.id,a.type,a.level,a.xp,clanBuffPower(a)])]);
 if(panelMode==='server'&&worldTab==='journal')return 'journal:'+journalPage+':'+sim.worldJournal.entries.length;
 if(panelMode==='server'&&worldTab==='epics')return JSON.stringify(['epics',epicTab,epicHistoryPage(sim,epicTab,epicPage),sim.allActors.map(a=>[a.id,a.name,a.clanId,a.createdAt,a.eliminated,a.awaitingClass]),sim.clans.map(c=>[c.id,c.name]),sim.tournament.history.length]);
 if(panelMode==='server'&&worldTab==='tournaments')return JSON.stringify(['tournaments',historyTournamentCycle,sim.tournament.history.length,sim.epicHistory.filter(e=>e.tournamentCycle===historyTournamentCycle).map(e=>[e.id,e.actorId,e.awardedAt,e.actorDeparture]),sim.retiredBots,sim.botDeaths,sim.clans.length]);
 if(panelMode==='server'&&worldTab==='events')return JSON.stringify(lateEventPanelState(sim));
 if(panelMode==='event'&&LATE_EVENTS.some(spec=>spec.id===eventKind))return JSON.stringify([eventKind,lateEventPanelState(sim)]);
 if(panelMode==='server'&&worldTab==='world')return JSON.stringify([sim.townRoamerLimit,saveStatus.lastSuccess,diagnostics.errors.length,sim.allActors.length,sim.botDeaths,sim.retiredBots]);
 const a=panelMode==='inventory'&&panelActor?(actorById(panelActor.id)||panelActor):sim.player;
 if(panelMode==='inventory')return JSON.stringify([panelMode,inspectTab,a.id,a.type,a.level,a.inventory,a.equipment,a.gearInstances,a.skills,a.dungeonUpgrades,a.clanId,a.clanOfficerId,a.clanJuniorOfficerId,a.clanHistory?.length,a.alive,sim.player.clanId,sim.player.clanOfficerId,sim.player.coins,juniorOfficerPlan(sim,a).count,Object.entries(a.buffs).map(([id,b])=>[id,b.rank,b.value,b.charges]),sim.clans.map(c=>[c.id,c.name,c.leader,c.bank])]);
  const state=[panelMode,a.type,a.level,a.xp,a.kills,a.coins,a.createdAt,a.alive,a.mapId,a.inventory,a.equipment,a.gearInstances,a.skills,a.proficiency,a.pvpPoints,Object.entries(a.buffs).map(([id,b])=>[id,b.rank,b.value])];
 if(panelMode==='smith'){const bonus=clanAlchemyBonus(sim);state.push(a.clanId,bonus?.learner.id,bonus?.enchant);}
 if(panelMode==='event')state.push(Math.floor(sim.time),eventKind,sim.spiderEvent,sim.cryptEvent,sim.ghostHunt,sim.castleEvent,sim.allMobs.filter(m=>['spiders','crypt','phantom','castle'].includes(m.mapId)).map(m=>[m.id,m.alive,Math.ceil(m.hp)]));
 if(panelMode==='atlas')state.push(a.mapId,sim.castleEvent,sim.spiderEvent,sim.cryptEvent,lateEvent(sim)?.phase,Math.floor(sim.time/5));
  if(panelMode==='flight')state.push(Math.ceil(restRemaining(a,sim.time)),a.rooted>0,a.stunned>0);
 if(panelMode==='market')state.push(sim.market,commonMarketClosed(sim));
 if(panelMode==='clans')state.push(sim.clans.map(c=>[c.id,c.name,c.leader,c.level,c.points,c.currency,c.gold,c.bank,c.lastDividendShare,c.enhancements]),sim.allActors.map(b=>[b.id,b.type,b.level,b.xp,b.clanId,b.clanOfficerId,b.clanJuniorOfficerId,clanBuffPower(b),b.clanGoldContributed,b.clanPvpPoints,b.coins,b.auctionBank]));
 if(panelMode==='ratings')state.push(sim.clans.map(c=>[c.id,c.name,c.leader]));
 if(panelMode==='ratings')state.push(sim.allActors.map(b=>[b.id,b.level,b.xp,b.maxLevelOrder,b.pvpKills,b.pvpPoints,b.deathPain,b.equipment,b.gearInstances,b.skills,b.clanId,b.clanOfficerId]));
 return JSON.stringify(state);
}
function livePanels(dt){
 if(!$('panelDialog').open)return;
 setText($('panelWallet'),'◉ '+sim.player.coins+(" " + localize("app.coins")));setText($('smithWallet'),'◉ '+sim.player.coins+(" " + localize("app.coins")));
 setText($('panelWorldStatus'),(sim.paused?localize("app.world-paused"):localize("app.world-resumed"))+' · '+actorActivity(sim.player));
 panelRefreshTime+=dt;if(panelRefreshTime<1)return;panelRefreshTime=0;
 if(panelMode==='market'&&marketTab==='mine')for(const el of $('panelBody').querySelectorAll('[data-market-review]'))setText(el,marketReviewLabel(Number(el.dataset.marketReview),Number(el.dataset.attempt)));
 if($('simulationClock'))setText($('simulationClock'),worldClock(sim.time));
 if(panelMode==='server'&&worldTab==='world'){
  const {locations,bots,clanBots,traveling}=worldOverviewPopulation();
  const dungeonsOpen=dungeonWindow(sim).open;
  for(const el of $('panelBody').querySelectorAll('[data-world-location]')){
   const event=worldLocationEvent(sim,el.dataset.worldLocation,dungeonsOpen),label=el.querySelector('.world-location-event');
   setAttribute(el,'data-world-event',event||'');setProperty(label,'hidden',!event);setText(label,worldLocationEventLabel(event));
  }
  setText($('worldTraveling'),traveling);
  setText($('worldClanBots'),clanBots);
  setText($('worldUnaffiliatedBots'),bots-clanBots);
 }
 for(const el of $('panelBody').querySelectorAll('[data-live-activity]')){const a=sim.allActors.find(a=>a.id===el.dataset.liveActivity);if(a)setText(el,actorActivity(a));}
 for(const el of $('panelBody').querySelectorAll('[data-live-vitals]')){const a=sim.allActors.find(a=>a.id===el.dataset.liveVitals);if(a)el.textContent='HP '+Math.ceil(a.hp)+' / '+a.maxHp+' · MP '+Math.floor(a.mp)+' / '+a.maxMp;}
 if(panelMode==='inventory'&&panelActor){const location=$('panelBody').querySelector('[data-inspect-location]'),activity=$('panelBody').querySelector('[data-inspect-activity]'),observe=$('panelBody').querySelector('[data-do="observe"]');if(location)location.textContent=MAPS[panelActor.mapId]?.name||(panelActor.mapId===ARENA_ID?localize("app.clan-tournament-arena"):panelActor.mapId);if(activity)activity.textContent=actorActivity(panelActor)||'';if(observe){observe.disabled=!!panelActor.journey||tournamentLocked(sim)&&panelActor.mapId!==ARENA_ID;observe.title=panelActor.journey?localize("app.observation-is-available-once-the-character"):tournamentLocked(sim)&&panelActor.mapId!==ARENA_ID?localize("app.during-tournaments-you-can-observe-fighters"):'';}for(const[id,,value]of inspectionRows(panelActor,sim.worldSettings.xpCurve)){const cell=$('panelBody').querySelector('[data-inspect-stat="'+id+'"]');if(cell)cell.textContent=value;}}
 if(panelMode==='skills'||panelMode==='training')for(const el of $('panelBody').querySelectorAll('[data-skill-ready]'))setText(el,skillReadiness(sim.player,el.dataset.skillReady));
 const effects=panelMode==='inventory'&&$('panelBody').querySelector('.buff-list');
 if(effects)setHTML(effects,effectMarkup(panelActor)||("<span class=\"muted\">" + localize("app.no-active-effects") + "</span>"));
 if(panelSignature()===liveSignature)return;
 const focused=document.activeElement;
 if(focused?.matches('input,select,textarea'))return;
 const scroll=$('panelBody').scrollTop,act=focused?.dataset?.do,value=focused?.dataset?.value;
 refreshPanel();$('panelBody').scrollTop=scroll;
 if(act)[...$('panelBody').querySelectorAll('[data-do]')].find(b=>b.dataset.do===act&&b.dataset.value===value)?.focus({preventScroll:true});
}
function updateWorldWakeups(){
 if(!ready||worldBusy||pageLeaving||pageFrozen){worldWakeups.setMode(null);return;}
 if(!document.hidden){worldWakeups.setMode('visible');return;}
 worldWakeups.setMode(worldOwned&&(!sim.paused||warper?.active)?'hidden':null);
}
function syncWorldVisibility(){
 if(pageLeaving||pageFrozen||!ready)return;
 const hidden=document.hidden;
 if(hidden!==lastHidden){
  lastHidden=hidden;
  keys.clear();
  last=performance.now();
  if(warper?.active)warper.resetClock(last);
  if(hidden)save();
  else{uiTime=.21;lastWarpPaint=-Infinity;}
 }
 updateWorldWakeups();
}
function movementInput(){
 return {
  dx:Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),
  dy:Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))
 };
}
function tick(visible,now){
 if(!ready||worldBusy||pageLeaving||pageFrozen||visible===document.hidden){syncWorldVisibility();return;}
 const mode=warper?.active?'warp':sim.paused?'pause':tournamentLocked(sim)?'tournament':!visible?'background':'world';
 const frameAt=performance.now(),realMs=Math.max(0,now-(mode==='warp'?(performanceMonitor.latest?.at??now):last));
 const gameAt=mode==='tournament'?sim.tournament.elapsed:sim.time;
 let updateMs=0,renderMs=0,limitedMs=0;
 try{
 if(warper?.active){
  try{
   const updateAt=performance.now();
   warper.pump(now);maintainAppearanceCache?.(sim);
   updateMs=performance.now()-updateAt;
   if(sim.paused){
    const hit=warper.checkpoint;
    stopWorldWarp();
    if(hit){
     const spec=WARP_CHECKPOINTS[hit.id],phase=spec.phases?.[hit.phase];
     toast((localize("app.fast-forward-stopped") + " ")+spec.name+(phase?' · '+phase:''));
    }
    return;
   }
   if(visible&&now-lastWarpPaint>=200){updateWarpHUD();lastWarpPaint=now;}
   autosaveIfDue(now);
  }catch(error){stopWorldWarp();diagnose('world-warp',error);toast((localize("app.fast-forward-stopped-2") + " ")+error.message);}
  return;
 }
 const dt=frameSeconds(last,now);
 limitedMs=mode==='pause'?0:Math.max(0,realMs-dt*1000);
 last=Math.max(last,now);
 if(sim.player.leaderMode){
  if(visible&&!sim.observedId&&renderer.mapId===sim.player.mapId&&Number.isFinite(renderer.left)){
   const view=sim.leaderViewport??={};
   view.mapId=renderer.mapId;view.left=renderer.left;view.right=renderer.right;view.top=renderer.top;view.bottom=renderer.bottom;
  }else sim.leaderViewport=null;
 }
 if(dt>0&&!sim.paused){
  const wasInDungeon=sim.player.mapId===DUNGEON_MAP;
  const arena=controlledTournamentArena(sim);
  if(arena)arena.heroMovement=visible&&canActInArena(arena)&&!document.querySelector('dialog[open]')?movementInput():null;
  const updateAt=performance.now();
  sim.update(dt);
   maintainAppearanceCache?.(sim);
  updateMs=performance.now()-updateAt;
  if(wasInDungeon&&sim.player.mapId!==DUNGEON_MAP){pendingNpc=null;keys.clear();}
  if(sim.paused){keys.clear();uiTime=.21;updateWorldWakeups();save();}
 }
 if(!visible){
  syncHeroOutcome(false);
  sim.drainEvents();
  autosaveIfDue(now);
  return;
 }
 syncTournamentView();syncHeroOutcome(true);
 const modalOpen=!!document.querySelector('dialog[open]');
 if(!modalOpen&&!sim.observedId&&!sim.paused&&!heroOutOfPlay(sim)){
  const {dx,dy}=movementInput();
  if((dx||dy)&&dt>0){pendingNpc=null;sim.player.destination=null;sim.player.queuedSkill=null;sim.manualMove(dx,dy,dt);}
  if(pendingNpc&&MAPS[sim.player.mapId]?.city){
   if(distance(sim.player,pendingNpc)<110){const kind=pendingNpc.shop;pendingNpc=null;sim.skill('stop');if(kind==='flight')flightPanel();else shop(kind);}
   else if(!sim.player.path.length)sim.moveTo(sim.player,pendingNpc.x,pendingNpc.y);
  }
 }
 events();autosaveIfDue(now);livePanels(dt);
 const renderAt=performance.now();
 renderer.render(sim.paused?0:dt);
 renderMs=performance.now()-renderAt;
 if(tutorialPoint||!tutorialArrow.hidden)drawTutorialArrow();
 uiTime+=dt;
 if(uiTime>.2){uiTime=0;updateUI();if($('mapDialog').open)refreshMap();}
 }finally{
  const gameNow=mode==='tournament'?sim.tournament.elapsed:sim.time;
  performanceMonitor.record({at:now,mode,realMs,visible,gameSeconds:Math.max(0,gameNow-gameAt),
   updateMs,renderMs,frameMs:performance.now()-frameAt,lostMs:limitedMs});
  if(visible&&displaySettings.showPerformance&&now-lastPerformancePaint>=1000){
   lastPerformancePaint=now;
   const p=performanceMonitor.summary();
   setText($('performanceHud'),localize(performanceModeKeys[p.mode])+' · '+Math.round(p.fps)+' FPS · '+
    localize('performance.speed')+' ×'+p.speed.toFixed(2)+'\n'+
    localize('performance.update')+' '+p.updateMs.toFixed(1)+' ms · p95 '+p.updateP95.toFixed(1)+' ms · '+
    localize('performance.render')+' '+p.renderMs.toFixed(1)+' ms');
  }
 }
}
window.onkeydown=e=>{
 if(worldBusy)return;
 if(warper?.active){if(e.code==='Escape'){e.preventDefault();stopWorldWarp();}return;}
 const dialog=document.querySelector('dialog[open]'),arena=ready?controlledTournamentArena(sim):null;
 if(ready&&tournamentLocked(sim)&&!arena&&!dialog){
  if(['KeyM','KeyI','KeyB','Escape','Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'].includes(e.code))e.preventDefault();
  if(e.code==='KeyM')map();
  if(e.code==='KeyI')inspect(actorById(sim.player.id));
  if(e.code==='KeyB'&&!e.repeat)toggleTournamentHero();
  if(e.code==='Escape')endObservation();
  return;
 }
 if(['Tab','Space'].includes(e.code)&&e.target?.closest('button,input,select,textarea,.effect-tile'))return;
 if(sim?.player.eliminated){
  if(dialog)return;
  if(e.code==='KeyM')map();
  if(e.code==='KeyI')inspect(sim.viewActor);
  if(e.code==='Escape')endObservation();
  return;
 }
 if(arena?.observedId||!arena&&sim?.observedId){
  if(e.code==='Escape')endObservation();
  if(arena&&e.code==='KeyB'&&!e.repeat&&!dialog)toggleTournamentHero();
  return;
 }
 if(!ready||dialog)return;
 if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
 keys.add(e.code);if(e.repeat)return;
 const battle=arena||sim,a=battle.player,slot=e.key.length===1?HOTBAR_KEYS.indexOf(e.key):-1;
 if(slot>=0&&!e.ctrlKey&&!e.metaKey&&!e.altKey)action(slot===0?'attack':a.hotbar[slot]||'skills');
 const actions={Space:'attack',KeyI:'inventory',KeyK:'skills',KeyT:'returnTown',KeyM:'map',KeyR:'rest',KeyB:'auto'};
 if(actions[e.code])action(actions[e.code]);
 if(e.code==='Escape'){stopHero();pendingNpc=null;select(null);}
 if(e.code==='Tab')cycleTarget(battle,a);
};
function cycleTarget(battle,a){
  const near=[...battle.mobs,...battle.actors].filter(m=>battle.canAttack(a,m)&&distance(a,m)<1000)
   .sort((x,y)=>distance(a,x)-distance(a,y));
  if(near.length)select(near[(near.indexOf(selected)+1)%near.length]);
}
window.onkeyup=e=>keys.delete(e.code);
window.onblur=()=>keys.clear();
window.onresize=()=>renderer?.resize();
document.addEventListener('visibilitychange',syncWorldVisibility);
document.addEventListener('freeze',()=>{
 if(pageLeaving)return;
 pageFrozen=true;updateWorldWakeups();save();
});
document.addEventListener('resume',()=>{
 pageFrozen=false;
 last=performance.now();
 if(warper?.active)warper.resetClock(last);
 uiTime=.21;lastWarpPaint=-Infinity;syncWorldVisibility();
});
function closeWorldSession(){
 pageLeaving=true;worldWakeups.dispose();renderer?.dispose?.();
 if(worldWelcome.open)worldWelcome.close();
 if($('quickWorldResetDialog').open)$('quickWorldResetDialog').close();
 finishWorldSetup(null);
 warper?.stop();save();
 return worldStorage.flush();
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
$('mapButton').onclick=map;$('portraitButton').onclick=()=>inspect(sim.viewActor);$('ratingsButton').onclick=ratings;$('clansButton').onclick=clans;$('atlasButton').onclick=atlas;$('panelBack').onclick=returnFromInspection;$('serverButton').onclick=server;$('helpButton').onclick=help;$('resetButton').onclick=resetWorld;$('soundButton').onclick=async()=>{const on=await sound.toggle();$('soundButton').textContent=on?'♫':'♪';$('soundButton').setAttribute('aria-label',on?localize("app.mute-music-and-sound"):localize("app.enable-music-and-sound"));};$('zoomIn').onclick=()=>zoom(renderer.zoom+.1);$('zoomOut').onclick=()=>zoom(renderer.zoom-.1);$('namesButton').onclick=()=>{renderer.names=!renderer.names;setAttribute($('namesButton'),'aria-pressed',String(renderer.names));};$('dayButton').onclick=()=>renderer.night=!renderer.night;

$('pauseButton').onclick=()=>{
 if(!ready||worldBusy||warper?.active||dungeonRoomChoice(sim))return;
 last=performance.now();
 if(sim.togglePause())save({announce:true});
 keys.clear();updateWorldWakeups();updateUI();
};
$('stopObserve').onclick=endObservation;$('confirmRevive').onclick=()=>{const held=sim.player.pendingSongDeath;if(sim.reviveActor()||held&&!sim.player.pendingSongDeath){selected=null;buildBar();updateUI();save();}};
$('reviveBySong').onclick=()=>{if(sim.reviveWithSong()){keys.clear();selected=null;buildBar();updateUI();save();}};
let handledHeroOutcome=null;
const classDialog=$('classDialog'),classCards=$('classCards'),classProfile=$('classProfile');
let classProfileType=null,classProfileSource=null,classChoiceScroll=0;

function setClassChooserStep(step){
 const showProfile=step==='profile',showCards=step==='choose',showGender=step==='gender';
 setAttribute(classDialog,'data-class-step',step);
 setAttribute(classDialog,'aria-labelledby',showProfile?'classProfileName':'classTitle');
 setProperty($('classTitle'),'hidden',showProfile);
 setProperty($('classRebirthNote'),'hidden',showProfile||!sim.player.awaitingClass);
 setProperty($('classGearNote'),'hidden',showProfile);
 setProperty($('classDialogClose'),'hidden',showProfile||!!sim.player.awaitingClass);
 setProperty($('genderChoice'),'hidden',!showGender);
 setProperty($('figureStep'),'hidden',!showCards);
 setProperty(classCards,'hidden',!showCards);
 setProperty($('classSelection'),'hidden',showGender);
}
function openHeroClass(){
 const rebirth=!!sim.player.awaitingClass;
 if(classDialog.open||sim.player.eliminated||tournamentLocked(sim))return;
 setText($('classTitle'),rebirth?localize("app.choose-a-class-for-your-next"):localize("app.who-will-you-become-in-brightwood"));
 classProfileType=classProfileSource=null;
 setClassChooserStep('gender');
 open('classDialog');
}
function previewClass(type){
 if(classProfileType===type)return;
 classProfileType=type;
 const key='class-profile.'+type+'.';
 setText($('classProfileName'),heroName({type,gender:pendingGender}));
 setText($('classProfileRole'),localize(key+'role'));
 setText($('classProfileDescription'),localize(key+'description'));
 setText($('classProfileStrengths'),localize(key+'strengths'));
 setText($('classProfileDevelopment'),localize(key+'development'));
 const copy=classProfile.querySelector('.class-profile-copy');
 copy.scrollTop=0;
}
function chooseHeroClass(type){
 const reborn=sim.player.awaitingClass;
 if(!sim.setClass(type,pendingGender))return;
 if(!reborn)sim.player.inventory={linen:1,['starter_'+type]:1};
 chosen=true;
 buildBar();
 close(classDialog);
 save();
 toast((phoneMode?localize("phone.welcome"):localize("app.welcome-press-m-to-find-merchants")));
}
function returnFromClassProfile(){
 setClassChooserStep('choose');
 classDialog.scrollTop=classChoiceScroll;
 classProfileSource?.focus({preventScroll:true});
 classProfileSource=null;
}
classDialog.addEventListener('cancel',e=>{
 if(classDialog.dataset.classStep==='profile'){
  e.preventDefault();
  returnFromClassProfile();
 }else if(sim?.player.awaitingClass)e.preventDefault();
});
$('classProfileBack').onclick=returnFromClassProfile;
$('classProfileChoose').onclick=()=>chooseHeroClass(classProfileType);
$('genderChoice').onclick=e=>{
 const button=e.target.closest('[data-gender]');
 if(button)renderClassChoices(button.dataset.gender);
};
$('changeGender').onclick=()=>{
 setClassChooserStep('gender');
 classDialog.scrollTop=0;
 $('genderChoice').querySelector('[data-gender="'+pendingGender+'"]').focus({preventScroll:true});
};
function syncHeroOutcome(visible){
 const actor=sim.player;
 if(!heroOutOfPlay(sim)){handledHeroOutcome=null;return;}
 if(handledHeroOutcome!==actor){
  handledHeroOutcome=actor;
  selected=null;pendingNpc=null;panelActor=null;keys.clear();renderer.selected=null;
  if(actor.awaitingClass)chosen=false;
  save();
 }
 if(visible&&actor.awaitingClass&&!tournamentLocked(sim)&&!$('classDialog').open&&!$('worldSetupDialog').open){
  for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
  openHeroClass();
 }
}
function renderClassChoices(gender){
 pendingGender=gender;
 classProfileType=classProfileSource=null;
 setClassChooserStep('choose');
 setText($('figureTitle'),localize(gender==='male'?"app.choose-a-male-hero":"app.choose-a-female-hero"));
 classCards.replaceChildren();
 for(const[type,c]of Object.entries(CLASSES)){
  const actor={type,gender},button=document.createElement('button');
  button.type='button';
  button.className='class-card';
  button.dataset.classType=type;
  button.setAttribute('aria-controls','classProfile');
  button.innerHTML='<canvas width="220" height="290"></canvas><strong>'+esc(heroName(actor))+'</strong><small>'+esc(c.weapon)+'</small>';
  button.onpointerenter=button.onfocus=()=>previewClass(type);
  button.onclick=event=>{
   const touch=event.pointerType==='touch'||event.pointerType==='pen';
   if(classProfile.offsetWidth>0&&!touch){chooseHeroClass(type);return;}
   previewClass(type);
   classProfileSource=button;
   classChoiceScroll=classDialog.scrollTop;
   setClassChooserStep('profile');
   classDialog.scrollTop=0;
   $('classProfileBack').focus({preventScroll:true});
  };
  classCards.append(button);
  renderer.portrait(button.querySelector('canvas'),actor);
 }
 previewClass(Object.keys(CLASSES)[0]);
 classDialog.scrollTop=0;
 classCards.firstElementChild.focus({preventScroll:true});
}
let backgroundAssetTimer=null;
function updateBackgroundAssetProgress(done,total){
 const bar=$('backgroundAssetProgress');
 if(done===total){
  clearTimeout(backgroundAssetTimer);backgroundAssetTimer=null;bar.hidden=true;return;
 }
 bar.max=total;
 if(done)bar.value=done;else bar.removeAttribute('value');
 if(bar.hidden&&backgroundAssetTimer===null){
  backgroundAssetTimer=setTimeout(()=>{backgroundAssetTimer=null;bar.hidden=false;},180);
 }
}
function updateStartupProgress(percent){
 $('loadProgress').value=percent;
 setText($('loadPercent'),percent+'%');
}
async function restoreGameWorld(session){
 const clanNames=await fetch('data/clan-names.json').then(response=>response.json());
 try{
  if(session.error)throw session.error;
  const saved=session.saved?.world;
  if(saved){
   sim=new Simulation(createTerrain(),{clanNames,bots:0,mobs:saved.runtime?0:undefined});
   if(sim.restore(saved)){
    chosen=!sim.player.awaitingClass&&saved.chosen;
    if((saved.rulesPatch||0)<93||(saved.walletVersion||0)<WALLET_VERSION){
     try{
      const result=await worldStorage.save({...sim.snapshot(),chosen,language:currentLanguage()});
      saveStatus={...result,lastSuccess:new Date().toISOString(),worldSeconds:sim.time};
     }catch(error){saveFailed(error);}
    }
    return;
   }
  }
  const old=session.saved?.old??(saved?JSON.parse(localStorage.getItem('ashenford-expedition-v2')):null);
  if(old?.version===2&&CLASSES[old.type]){
   sim=new Simulation(createTerrain(),{clanNames});
   sim.setClass(old.type);sim.player.inventory={linen:1,['starter_'+old.type]:1};sim.player.level=Math.max(1,old.level);sim.player.xp=Math.min(old.xp,XP_REQUIRED(old.level)-1);sim.player.kills=old.kills;chosen=true;
   return;
  }
  const worldSettings=await chooseNewWorldSettings();
  if(!worldSettings||pageLeaving)return;
  sim=new Simulation(createTerrain(),{clanNames,worldSettings});
  try{
   const result=await worldStorage.save({...sim.snapshot(),chosen:false,language:currentLanguage()});
   saveStatus={...result,lastSuccess:new Date().toISOString(),worldSeconds:0};
  }catch(error){saveFailed(error);}
 }catch(error){
  const entry=diagnose('restore',error);
  throw new Error(localize("app.could-not-read-save")+entry.id+' · '+entry.name+']: '+entry.message);
 }
}
async function start(session){
 const mobile=await prepareScreen(()=>saveWorldLanguage(currentLanguage()));
 const logAssetError=(asset,error)=>diagnose('asset-load',error,{asset});
 const loader=new SceneAssetLoader({
  loadImage,
  prepare(image,{kind,cols,rows}){
   if(kind==='texture')return image;
   if(kind==='scenery')return sceneryAtlas(image);
   if(kind==='character')return buildCharacterAtlas(image);
   return buildAtlas(image,cols,rows);
  },
  onBackgroundProgress:updateBackgroundAssetProgress,
  onError:logAssetError
 });
 const commonKeys=commonAssetKeys(displaySettings);
 let loaded=0,total=commonKeys.length,worldReady=false;
 const showProgress=()=>updateStartupProgress(worldReady?5+Math.floor(90*loaded/total):Math.floor(5*loaded/total));
 const advance=()=>{loaded++;showProgress();};
 setText($('loadMessage'),localize("app.restoring-world"));
 const common=Promise.all(commonKeys.map(key=>loader.load(key).then(advance)));
 const scene=restoreGameWorld(session).then(async()=>{
  if(pageLeaving)return;
  const keys=sceneAssetKeys(sim.scene,displaySettings);
  total+=keys.length;worldReady=true;showProgress();
  setText($('loadMessage'),localize("app.loading-area"));
  await Promise.all(keys.map(key=>loader.load(key).catch(error=>logAssetError(key,error)).then(advance)));
 });
 await Promise.all([common,scene]);
 if(pageLeaving)return;
 renderer=new Renderer(canvas,sim,loader.assets,loader);maintainAppearanceCache=appearanceCacheMaintenance(loader);maintainAppearanceCache(sim);applyDisplaySettings();buildBar();
  weaponPanel=mountWeaponPanel({element:$('weaponPanel'),game:$('game'),bar:$('actionbar'),getActor:()=>(controlledTournamentArena(sim)||sim).player,getSettings:()=>displaySettings,storeSettings:storeDisplaySettings,equip:id=>{const arena=controlledTournamentArena(sim),battle=arena||sim;if(sim.observedId&&!arena||tournamentLocked(sim)&&!canActInArena(arena))return;if(battle.equip(battle.player,id,'weapon')){buildBar();updateUI();save();}}});
  if(!phoneMode)uiLayout=mountHudLayout({getSettings:()=>displaySettings,storeSettings:storeDisplaySettings,beforeMeasure:el=>{if(el.id==='weaponPanel')weaponPanel.position();if(el.id==='dungeonMeter')updateDungeonMeter.fit();},onReset:()=>{weaponPanel.position();updateDungeonMeter.resetPosition();}});
  const changed=()=>{const arena=controlledTournamentArena(sim);if(arena)arena.player.hotbar=[...sim.player.hotbar];buildBar();save();};
  if(mobile){
   renderer.phoneLayout=true;
   if(typeof ResizeObserver==='function'){
    const observer=new ResizeObserver(()=>{if(!pageLeaving)renderer.resize();});
    observer.observe(canvas);
   }
   phone=mobile.mountPhone({
    stop(){stopHero();pendingNpc=null;select(null);},
    cycle(){const battle=controlledTournamentArena(sim)||sim;cycleTarget(battle,battle.player);},
    canControl(){
     const arena=controlledTournamentArena(sim);
     return tournamentLocked(sim)?canActInArena(arena):!sim.observedId&&!heroOutOfPlay(sim);
    },
    actor:()=>sim.player,changed,settings:()=>displaySettings,storeDisplaySettings
   });
   renderer.resize();
  }else bindSkillDragging($('game'),{actor:()=>sim.player,changed});
 updateStartupProgress(100);
 $('autonomy').onchange=()=>{sim.setAutonomy($('autonomy').checked);save();updateUI();};$('toggleAllies').onclick=()=>{alliesCollapsed=!alliesCollapsed;try{localStorage.setItem(alliesKey,String(alliesCollapsed));}catch(e){diagnose('ui-preference',e);}updateAllies();};const targetFilters=()=>{sim.setAutoTargetMode($('autoPve').checked?($('autoPvp').checked?'both':'pve'):($('autoPvp').checked?'pvp':'mixed'));selected=null;renderer.selected=null;save();updateUI();};$('autoPve').onchange=targetFilters;$('autoPvp').onchange=targetFilters;$('restoreMana').onchange=()=>{sim.setRestoreMana($('restoreMana').checked);save();updateUI();};$('safeFarm').onchange=()=>{sim.setSafeFarm($('safeFarm').checked);save();updateUI();};$('joinClanEvents').onchange=()=>{sim.setClanEvents($('joinClanEvents').checked);save();updateUI();};$('leaderModeButton').onclick=()=>{sim.setLeaderMode(!sim.player.leaderMode);save();updateUI();};ready=true;finishClientLoad();syncTournamentView();$('loading').hidden=true;last=lastAutosaveAt=performance.now();lastHidden=document.hidden;updateWorldWakeups();syncHeroOutcome(true);updateUI();if(!chosen)openHeroClass();if(document.wasDiscarded)toast(localize("app.the-browser-discarded-the-tab-the"));window.ashenford={getState:()=>({ready,version:5,map:sim.player.mapId,player:{...sim.snapshot().actors.find(a=>a.id==='player')},bots:sim.allActors.length-1,botDeaths:sim.botDeaths,gameMode:sim.worldSettings.mode,mobs:sim.mobs.map(m=>({id:m.id,x:m.x,y:m.y,hp:m.hp,alive:m.alive,level:m.level})),actors:sim.actors.map(a=>({id:a.id,name:a.name,x:a.x,y:a.y,level:a.level,mode:a.mode})),frameMs:renderer.frameMs})};}
export async function startWorldSession(storage, session){
 worldStorage=storage;worldOwned=session.ownsLock;
 session.onDeparture(closeWorldSession);
 try{
  await start(session);
  if(ready&&chosen&&(resumeResetWelcome||worldSetupDraft?.reset)&&!pageLeaving)void resetWorld();
 }
 catch(error){
  if(pageLeaving)return false;
  console.error(error);
  diagnose('startup',error);
  await showStartupFailure(error,{download:()=>downloadFile(JSON.stringify({version:GAME_VERSION,errors:diagnostics.errors},null,2),'ashenford-'+GAME_VERSION+'-startup-error.json')});
  return false;
 }
}
