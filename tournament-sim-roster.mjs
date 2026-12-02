import{t as localize}from'./language/index.mjs';
import{createActor}from'./engine.mjs';
import{CLASSES,GRADES,ITEMS,SKILLS,SLOTS,itemFor,skillLevel,skillMatches}from'./rules.mjs';
import{MAX_ENCHANT,MAX_LEVEL}from'./progression-limits.mjs';
import{actorNameKey,generateBotName}from'./names.mjs';
import{genderFor}from'./hero-appearance.mjs';
import{refreshEquipmentAppearance}from'./equipment-appearance.mjs';

export const FIGHTER_ROSTER_FORMAT='ashenford-tournament-fighters';
export const MAX_FIGHTERS=1600;
const classes=Object.keys(CLASSES);
const slots=Object.keys(SLOTS);
const unnumbered=slot=>slot.replace(/[12]$/,'');
const randomEntry=(list,rng)=>list[Math.floor(rng()*list.length)];
const integer=(value,fallback,min,max)=>Number.isFinite(value)?Math.max(min,Math.min(max,Math.trunc(value))):fallback;

export function tournamentSimSettings(input={},selectedPopulation){
 const elo=input.elo===true,evolve=input.evolve===true;
 const population=integer(input.population,80,2,MAX_FIGHTERS);
 const teamSize=integer(input.teamSize,10,1,MAX_FIGHTERS/2);
 const generation=input.generation==='random'?'random':'balanced';
 const pool=selectedPopulation??generatedFighterCount({population,generation});
 const evolutionMeetings=Math.max(5,Math.ceil(5*pool/(2*teamSize)));
 return {
  population,
  level:integer(input.level,MAX_LEVEL,1,MAX_LEVEL),
  grade:integer(input.grade,GRADES.length-1,0,GRADES.length-1),
  tier:integer(input.tier,3,1,3),
  enchant:integer(input.enchant,MAX_ENCHANT,0,MAX_ENCHANT),
  teamSize,
  qualifierMeetings:integer(input.qualifierMeetings,5,1,100),
  roundFights:integer(input.roundFights,3,1,999),
  finalFights:integer(input.finalFights,5,1,999),
  fightTimeout:integer(input.fightTimeout,180,1,3600),
  generation,
  focus:input.focus==='assist'?'assist':'classic',
  elo,
  knockout:!elo&&input.knockout===true,
  rotate:!elo&&input.rotate===true,
  eloEven:elo&&!evolve&&input.eloEven===true,
  evolve,
  replacementPercent:integer(input.replacementPercent,50,1,100),
  eloEvolutionMeetings:integer(input.eloEvolutionMeetings,evolutionMeetings,1,10000),
 };
}

export function generatedFighterCount(settings){
 return settings.generation==='balanced'?Math.ceil(settings.population/classes.length)*classes.length:settings.population;
}

function loadoutFor(type,{grade,tier,enchant}){
 const armor=CLASSES[type].armor;
 return Object.fromEntries(slots.map(slot=>{
  const code=slot==='weapon'?'w_'+type:['ring','ear','amulet'].includes(unnumbered(slot))?'j_'+unnumbered(slot):'a_'+armor+'_'+slot;
  return [slot,{baseId:code+'_'+grade+'_'+tier,enchant}];
 }));
}

function learnedSkills(type,level){
 const entries=[];
 for(const [id,skill] of Object.entries(SKILLS)){
  if(skill.universal||skill.disabled||!skillMatches({type},skill))continue;
  let rank=skill.maxRank||30;
  while(rank>0&&level<Math.max(skill.level||1,skillLevel(id,rank)))rank--;
  if(rank)entries.push([id,rank]);
 }
 return Object.fromEntries(entries);
}

export function generateFighterProfiles(count,settings,rng,retained=[]){
 const used=new Set(retained.map(actor=>actorNameKey(actor.name)));
 const counts=Object.fromEntries(classes.map(type=>[type,0]));
 for(const actor of retained)counts[actor.type]++;
 return Array.from({length:count},()=>{
  const minimum=Math.min(...Object.values(counts));
  const pool=settings.generation==='balanced'?classes.filter(type=>counts[type]===minimum):classes;
  const type=randomEntry(pool,rng),gender=rng()<.5?'female':'male';
  const name=generateBotName(gender,rng,used);
  used.add(actorNameKey(name));counts[type]++;
  return {type,gender,name,level:settings.level,skills:learnedSkills(type,settings.level),loadout:loadoutFor(type,settings)};
 });
}

function profileFromActor(actor){
 const loadout={};
 for(const slot of slots){
  const id=actor.equipment?.[slot];
  if(typeof id!=='string')continue;
  const item=itemFor(actor,id);
  if(item)loadout[slot]={baseId:item.baseId||id,enchant:item.enchant||0};
 }
 return {...actor,loadout};
}

function cleanProfile(actor){
 if(!actor||typeof actor.type!=='string'||!Object.hasOwn(CLASSES,actor.type)||!Number.isSafeInteger(actor.level)||actor.level<1||actor.level>MAX_LEVEL)return null;
 const {type,level}=actor;
 const name=typeof actor.name==='string'?actor.name.trim().slice(0,64):'';
 const skills={};
 for(const [id,spec] of Object.entries(SKILLS)){
  const rank=integer(actor.skills?.[id],0,0,spec.maxRank||30);
  if(rank&&!spec.disabled&&skillMatches({type},spec))skills[id]=rank;
 }
 const loadout={};
 for(const slot of slots){
  const record=actor.loadout?.[slot],baseId=record?.baseId;
  if(typeof baseId!=='string'||!Object.hasOwn(ITEMS,baseId)||ITEMS[baseId].slot!==unnumbered(slot)||ITEMS[baseId].type&&ITEMS[baseId].type!==type)continue;
  loadout[slot]={baseId,enchant:integer(record.enchant,0,0,MAX_ENCHANT)};
 }
 const order=actor.maxLevelOrder;
 return {name:name||CLASSES[type].name,type,gender:genderFor(actor),level,skills,loadout,
  ...(Number.isSafeInteger(order)&&order>=0?{maxLevelOrder:order}:{})};
}

export function importFighterRoster(file){
 const isRoster=file?.format===FIGHTER_ROSTER_FORMAT&&file.formatVersion===1;
 const source=isRoster?file.fighters:file?.world?.actors??file?.actors;
 if(!Array.isArray(source)||!source.length)throw Error(localize("tournament-sim-roster.select-a-world-snapshot-or-tournament"));
 if(source.length>MAX_FIGHTERS)throw Error((localize("tournament-sim-roster.the-file-contains-more-than") + " ")+MAX_FIGHTERS+(" " + localize("tournament-sim-app.fighters-required-to-start")));
 const fighters=[];
 for(const row of source){
  if(!row||row.eliminated||row.retiredLife||row.awaitingClass)continue;
  const actor=cleanProfile(isRoster?row:profileFromActor(row));
  if(actor)fighters.push(actor);
 }
 if(!fighters.length)throw Error(localize("tournament-sim-roster.no-characters-with-a-valid-class"));
 return fighters;
}

export function exportFighterRoster(actors){
 const fighters=actors.filter(actor=>!actor.eliminated&&!actor.retiredLife&&!actor.awaitingClass)
  .map(fighterProfile).filter(Boolean);
 return {format:FIGHTER_ROSTER_FORMAT,formatVersion:1,fighters};
}

export function fighterProfile(actor){
 return cleanProfile(actor.loadout?actor:profileFromActor(actor));
}

export function makeTournamentFighter(profile,ordinal){
 const actor=createActor('fighter-'+ordinal,profile.type,0,0);
 Object.assign(actor,{name:profile.name,gender:profile.gender,level:profile.level,maxLevelOrder:profile.maxLevelOrder??ordinal,
  inventory:{},gearInstances:{},equipment:{},skills:{...actor.skills,...profile.skills}});
 for(const [slot,record] of Object.entries(profile.loadout)){
  const id='arena-'+slot;
  actor.gearInstances[id]={...record};
  actor.inventory[id]=1;
  actor.equipment[slot]=id;
 }
 refreshEquipmentAppearance(actor);
 return actor;
}
