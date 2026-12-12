import{t as localize}from'./language/index.mjs';
import{mapRelation}from'./map-presentation.mjs';
import{MAX_LEVEL}from'./progression-limits.mjs';
import{WORLD_POPULATION_MAX}from'./world-settings.mjs';
import{MASTERY_PATHS}from'./mastery-catalog.mjs';
import{normalizeHudPositions,normalizeHudNavOrder}from'./ui-layout-rules.mjs';
import{normalizeRecoveryPreferences}from'./recovery-preferences.mjs';

export const DISPLAY_DEFAULTS=Object.freeze({
 allyClan:false,enemyClan:true,allyName:true,enemyName:true,enemyLevelsOnly:false,
 compactHero:false,compactMap:false,compactAssist:false,pauseBeforeEvent:false,confirmFlaggedLeaderTravel:false,
 showMastery:true,showMasteryTracker:true,showAssist:false,showParty:true,showMap:true,showJournal:true,showHero:true,showPerformance:false,showWeapons:false,
 hideAllyBuffs:true,hideOtherBuffs:true,hideBuffsOnHover:true,
 hideShieldAura:true,hideWindwalkAura:true,simplifiedCharacters:false
});
export const BUFF_DISPLAY_VERSION=1;
const BUFF_DISPLAY_FLAGS=['hideAllyBuffs','hideOtherBuffs','hideBuffsOnHover','hideShieldAura','hideWindwalkAura'];
export const DISPLAY_LABELS={allyClan:localize("display-settings.ally-clan"),enemyClan:localize("display-settings.enemy-clan"),allyName:localize("display-settings.ally-name"),enemyName:localize("display-settings.enemy-name"),enemyLevelsOnly:localize("display-settings.enemy-levels-only")};
export const DEFAULT_AUTOSAVE_SECONDS=60;
export const MAX_AUTOSAVE_SECONDS=3600;
export function normalizeAutosaveSeconds(value){
 return Number.isFinite(value)?Math.min(MAX_AUTOSAVE_SECONDS,Math.max(1,Math.trunc(value))):DEFAULT_AUTOSAVE_SECONDS;
}
const LABELS=[{name:false,clan:false},{name:true,clan:false},{name:false,clan:true},{name:true,clan:true}];
const LEVEL_ONLY={name:false,clan:false,level:true};

const integerInRange=(value,min,max,fallback)=>
 Number.isFinite(value)?Math.min(max,Math.max(min,Math.trunc(value))):fallback;

export function normalizeJournalAlerts(saved){
 return {
  clanDeparture:saved?.clanDeparture===true,
  clanDepartureLevel:integerInRange(saved?.clanDepartureLevel,0,MAX_LEVEL,0),
  epicDeparture:saved?.epicDeparture===true,
  keyDeparture:saved?.keyDeparture===true,
  keyDepartureMage:saved?.keyDepartureMage!==false,
  keyDepartureBard:saved?.keyDepartureBard!==false,
  keyDepartureCleric:saved?.keyDepartureCleric!==false,
  freeRecruit:saved?.freeRecruit===true,
  freeRecruitLevel:integerInRange(saved?.freeRecruitLevel,1,MAX_LEVEL,null),
  topRecruit:saved?.topRecruit===true,
  topRecruitLimit:integerInRange(saved?.topRecruitLimit,1,WORLD_POPULATION_MAX+1,20),
  pauseOnTrigger:saved?.pauseOnTrigger===true
 };
}

export function normalizeDisplaySettings(saved){
 const flags=Object.fromEntries(Object.entries(DISPLAY_DEFAULTS).map(([key,value])=>[key,typeof saved?.[key]==='boolean'?saved[key]:value]));
 // Old preferences also persisted the former enabled default. Opt in once again.
 if(saved?.weaponPanelPreferenceVersion!==1)flags.showWeapons=false;
 // Reset old visual preferences once; subsequent manual choices remain intact.
 if(saved?.buffDisplayVersion!==BUFF_DISPLAY_VERSION)for(const key of BUFF_DISPLAY_FLAGS)flags[key]=true;
 const heroPanelMode=saved?.heroPanelMode==='controls'?'controls':'standard';
 const dungeonPreferences=Object.fromEntries(['automaticFloors','pauseBetweenRooms','pauseBetweenFloors','expandRosters'].map(key=>
  [key,saved?.dungeonPreferences?.[key]===true]));
 const masteryOpenPaths=MASTERY_PATHS.filter(path=>Array.isArray(saved?.masteryOpenPaths)&&saved.masteryOpenPaths.includes(path.id)).map(path=>path.id);
 const types=['warrior','greatsword','archer','crossbow','mage','priestess','bard','necromage'];
 const weaponOrder=[...new Set([...(Array.isArray(saved?.weaponOrder)?saved.weaponOrder:[]),...types])].filter(type=>types.includes(type));
 const pos=saved?.weaponPanelPosition,weaponPanelPosition=pos&&Number.isFinite(pos.x)&&Number.isFinite(pos.y)?{x:Math.max(0,Math.min(1,pos.x)),y:Math.max(0,Math.min(1,pos.y))}:null;
 return {...flags,weaponPanelPreferenceVersion:1,buffDisplayVersion:BUFF_DISPLAY_VERSION,heroPanelMode,autosaveSeconds:normalizeAutosaveSeconds(saved?.autosaveSeconds),journalAlerts:normalizeJournalAlerts(saved?.journalAlerts),dungeonPreferences,recoveryPreferences:normalizeRecoveryPreferences(saved?.recoveryPreferences),masteryOpenPaths,weaponOrder,weaponPanelPosition,hudPositions:normalizeHudPositions(saved?.hudPositions),hudNavOrder:normalizeHudNavOrder(saved?.hudNavOrder)};
}

export function showActorLabels(viewer,actor,settings=DISPLAY_DEFAULTS,terrain,names,hovered=false,sim=null){
 if(hovered)return LABELS[actor.clanId?3:1];
 if(sim?.isTournamentArena&&names&&settings.enemyLevelsOnly)return LEVEL_ONLY;
 const relation=mapRelation(viewer,actor,terrain.pvp,sim);
 if(relation==='self')return LABELS[1+(names&&actor.clanId&&settings.allyClan?2:0)];
 if(!names)return LABELS[0];
 if(settings.enemyLevelsOnly&&(relation==='clanEnemy'||relation==='other'))return LEVEL_ONLY;
 const allied=relation==='ally'||relation==='alliance';
 const name=allied?settings.allyName:settings.enemyName;
 const clan=!!actor.clanId&&(allied?settings.allyClan:settings.enemyClan);
 return LABELS[(name?1:0)+(clan?2:0)];
}

export function showOverheadEffects(settings,relation,hovered){
 if(hovered&&!settings.hideBuffsOnHover)return true;
 const allied=relation==='self'||relation==='ally'||relation==='alliance';
 return !(allied?settings.hideAllyBuffs:settings.hideOtherBuffs);
}
