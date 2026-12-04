import{t as localize}from'./language/index.mjs';
import{MAX_CLANS,BOT_POPULATION_LIMIT,clanCapacity}from'./clan-policy.mjs';

export const WORLD_POPULATION_MIN=50;
export const WORLD_POPULATION_MAX=3000;
export const WORLD_CLAN_MAX=WORLD_POPULATION_MAX/10;
export const MIN_LIFETIME_HOURS=5,MAX_LIFETIME_HOURS=30;
const SAFE_WORLD_HOURS=Math.floor(Number.MAX_SAFE_INTEGER/3600);
export const WORLD_MODES=Object.freeze({
 classic:localize("index.classic"),
 rebirth:localize("index.death-and-rebirth"),
 throne:localize("index.throne-battle"),
});
export const DEFAULT_WORLD_SETTINGS=Object.freeze({
 initialPopulation:20,maxPopulation:BOT_POPULATION_LIMIT,startFull:false,maxClans:MAX_CLANS,
 mode:'classic',rebirthTiming:'instant',rebirthIdentity:'same',xpCurve:false,
 aging:false,agingMinHours:MIN_LIFETIME_HOURS,agingMaxHours:MAX_LIFETIME_HOURS,alliances:true,longAlliances:true,dungeons:true,
 tournamentHeroInfluence:true,
});

function count(value,fallback,min,max){
 const number=typeof value==='number'?value:NaN;
 return Number.isFinite(number)?Math.max(min,Math.min(max,Math.trunc(number))):fallback;
}

export function normalizeWorldSettings(settings={}){
 const defaults=DEFAULT_WORLD_SETTINGS;
 const maxPopulation=count(settings?.maxPopulation,defaults.maxPopulation,WORLD_POPULATION_MIN,WORLD_POPULATION_MAX);
 const agingMinHours=count(settings?.agingMinHours,defaults.agingMinHours,1,SAFE_WORLD_HOURS);
 return {
  initialPopulation:count(settings?.initialPopulation,defaults.initialPopulation,0,maxPopulation),
  maxPopulation,
  startFull:settings?.startFull===true,
  maxClans:count(settings?.maxClans,defaults.maxClans,0,WORLD_CLAN_MAX),
  mode:Object.hasOwn(WORLD_MODES,settings?.mode)?settings.mode:defaults.mode,
  rebirthTiming:settings?.rebirthTiming==='delayed'?'delayed':'instant',
  rebirthIdentity:settings?.rebirthIdentity==='new'?'new':'same',
  xpCurve:settings?.xpCurve===true,
  aging:settings?.aging===true,
  agingMinHours,
  agingMaxHours:Math.max(agingMinHours,count(settings?.agingMaxHours,defaults.agingMaxHours,1,SAFE_WORLD_HOURS)),
  alliances:settings?.alliances!==false,
  longAlliances:settings?.alliances!==false&&settings?.longAlliances!==false,
  dungeons:settings?.dungeons!==false,
  tournamentHeroInfluence:settings?.tournamentHeroInfluence!==false,
 };
}

export function initialWorldPopulation(settings){
 return settings.startFull?settings.maxPopulation:settings.initialPopulation;
}

// Compare the final bot population with fully expanded clans, not their starting ten seats.
export function worldClanCapacity(settings){
 const seatsPerClan=clanCapacity(Number.MAX_SAFE_INTEGER),capacity=settings.maxClans*seatsPerClan;
 const excluded=Math.max(0,settings.maxPopulation-capacity);
 return {capacity,seatsPerClan,excluded,percent:100*excluded/settings.maxPopulation};
}

export function validWorldSettings(settings){
 if(!settings||typeof settings!=='object')return false;
 const normalized=normalizeWorldSettings(settings);
 const legacyFields=['mode','rebirthTiming','rebirthIdentity','xpCurve','aging','agingMinHours','agingMaxHours','alliances','longAlliances','dungeons','tournamentHeroInfluence'];
 return Object.keys(normalized).every(key=>settings[key]===normalized[key]||legacyFields.includes(key)&&!Object.hasOwn(settings,key));
}
