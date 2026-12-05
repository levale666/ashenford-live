import{t as localize}from'./language/index.mjs';
import{isEllieMap,lateMapActive}from'./late-event-policy.mjs';
import{isClanOfficer,bestClanSupport}from'./clan-policy.mjs';
import{DUNGEON_MAP,sameDungeonInstance}from'./dungeon-rules.mjs';

export const ALLIANCE_LABELS={strong:localize("alliances.dominant-faction"),weak:localize("alliances.underdog-faction")};
export const ALLIANCE_BOSS_ORDER=Object.freeze(['spider','crypt','spider','crypt','castle']);
const pairFights=ALLIANCE_BOSS_ORDER.length-1;
const knownWinner=id=>id===null||Object.hasOwn(ALLIANCE_LABELS,id);
const opposingFaction=faction=>faction==='strong'?'weak':'strong';
const validClanId=id=>Number.isSafeInteger(id)&&id>0;
const OPTION_KEYS=['fieldAllies','jointDungeons'];
const validClanOptions=options=>!!options&&typeof options==='object'&&!Array.isArray(options)&&
 Object.entries(options).every(([key,value])=>OPTION_KEYS.includes(key)&&typeof value==='boolean');

function validPendingCycle(cycle){
 return Number.isFinite(cycle.at)&&cycle.at>=0&&knownWinner(cycle.faction)&&cycle.faction!==null&&
  Array.isArray(cycle.wins)&&cycle.wins.length===ALLIANCE_BOSS_ORDER.length&&cycle.wins.every(knownWinner)&&
  Array.isArray(cycle.ranks)&&cycle.ranks.includes(cycle.clanId)&&cycle.ranks.every(validClanId)&&
  new Set(cycle.ranks).size===cycle.ranks.length;
}

export function validAlliances(state){
 if(!state||typeof state!=='object'||!Number.isFinite(state.foundedAt)||state.foundedAt<0)return false;
 const mapping=state.clans&&Object.entries(state.clans);
 const {wins}=state;
 const validWins=Array.isArray(wins)?wins.length<=pairFights&&wins.every(knownWinner):
  !!wins&&typeof wins==='object'&&Object.entries(wins).every(([boss,id])=>ALLIANCE_BOSS_ORDER.includes(boss)&&knownWinner(id));
 return !!mapping&&!Array.isArray(state.clans)&&typeof state.clans==='object'&&
  mapping.every(([id,group])=>/^[1-9]\d*$/.test(id)&&group!==null&&knownWinner(group))&&validWins&&
  (state.independent==null||Array.isArray(state.independent)&&state.independent.every(validClanId))&&
  (state.pendingCycle==null||validPendingCycle(state.pendingCycle))&&
  (state.playerControl==null||typeof state.playerControl==='boolean')&&
  (state.fieldAllies==null||typeof state.fieldAllies==='boolean')&&
  (state.clanOptions==null||typeof state.clanOptions==='object'&&!Array.isArray(state.clanOptions)&&
   Object.entries(state.clanOptions).every(([id,options])=>/^[1-9]\d*$/.test(id)&&validClanOptions(options)));
}

export function foundAlliances(sim){
 if(!sim.worldSettings?.alliances||sim.alliances||!sim.tournament?.history?.some(result=>result.winner!=null&&result.runnerUp!=null))return false;
 const ranked=sim.clanRank();
 const cutoff=Math.min(3,Math.max(1,ranked.length-1));
 const clans=Object.fromEntries(ranked.slice(0,10).map((clan,index)=>[clan.id,index<cutoff?'strong':'weak']));
 sim.alliances={foundedAt:sim.time,clans,independent:ranked.slice(10).map(clan=>clan.id),wins:[],lastCycle:null,fieldAllies:false};
 return true;
}

function fillEmptyFaction(state,ranked){
 const strong=ranked.filter(clan=>state.clans[clan.id]==='strong');
 const weak=ranked.filter(clan=>state.clans[clan.id]==='weak');
 if(!strong.length&&weak.length>1)state.clans[weak[0].id]='strong';
 if(!weak.length&&strong.length>1)state.clans[strong.at(-1).id]='weak';
}

function recordBeforeQueen(wins,boss,faction){
 const awaitsLich=wins.length%2===1;
 if(boss==='spider'){
  // A new Spider resets the Reflections hunt for the previous one.
  if(awaitsLich)wins[wins.length-1]=faction;
  else{
   if(wins.length===pairFights)wins.splice(0,2);
   wins.push(faction);
  }
 }else if(boss==='crypt'&&awaitsLich)wins.push(faction);
}

function restoreLegacyWins(sim,state){
 const results=new Map();
 function remember(boss,entry){
  if(!entry||!Object.hasOwn(state.wins,boss)||!Number.isFinite(entry.at)||entry.at<state.foundedAt||
     entry.at<=(state.lastCycle?.at??-1))return;
  const faction=entry.allianceId;
  results.set(boss+':'+entry.at,{boss,at:entry.at,faction:knownWinner(faction)?faction:null});
 }
 for(const entry of sim.epicHistory){
  if(entry.fromVault||entry.legacy)continue;
  if(entry.boss==='spiderKing')remember('spider',entry);
  if(entry.boss==='lichKing')remember('crypt',entry);
 }
 remember('spider',sim.spiderEvent.result);
 remember('crypt',sim.cryptEvent.result);
 const wins=[];
 const chronological=[...results.values()].sort((a,b)=>a.at-b.at||ALLIANCE_BOSS_ORDER.indexOf(a.boss)-ALLIANCE_BOSS_ORDER.indexOf(b.boss));
 for(const {boss,faction} of chronological)recordBeforeQueen(wins,boss,faction);
 return wins;
}

export function restoreAlliances(sim,saved){
 sim.alliances=sim.worldSettings.alliances&&validAlliances(saved)?structuredClone(saved):null;
 if(sim.alliances){
  const state=sim.alliances,ranked=sim.clanRank();
  fieldAlliesEnabled(sim);
  if(!Array.isArray(state.wins))state.wins=restoreLegacyWins(sim,state);
  state.independent??=ranked.filter(clan=>!state.clans[clan.id]&&clan.ledger?.startedAt<state.foundedAt).map(clan=>clan.id);
  const assigned=new Set(Object.values(state.clans));
  if(assigned.size<2)fillEmptyFaction(state,ranked);
  if(state.pendingCycle){
   if(pendingAlliancePlan(sim))pauseAllianceDecision(sim);
   else settlePendingAllianceCycle(sim);
  }
 }else foundAlliances(sim);
}

export function allianceClanOptions(sim,clanId=sim.player?.clanId){
 const options=sim.alliances?.clanOptions?.[clanId];
 return {fieldAllies:fieldAlliesEnabled(sim),jointDungeons:options?.jointDungeons===true};
}

export function fieldAlliesEnabled(sim){
 const state=sim.alliances;if(!sim.worldSettings?.alliances||!state)return false;
 if(typeof state.fieldAllies!=='boolean')state.fieldAllies=Object.values(state.clanOptions||{}).some(options=>options?.fieldAllies===true);
 return state.fieldAllies;
}

export const alliancePlayerControl=sim=>sim.alliances?.playerControl!==false;

export function setDominantAlliances(sim,value){
 if(typeof value!=='boolean'||!sim.worldSettings?.alliances)return false;
 sim.worldSettings.longAlliances=value;
 return true;
}

export function canManageAllianceOptions(sim){
 const clan=sim.clans.find(c=>c.id===sim.player?.clanId);
 return !!(sim.worldSettings?.alliances&&sim.alliances?.clans[clan?.id]&&canChooseAllianceCycle(sim,clan));
}

export function setAllianceOption(sim,key,value,clanId=sim.player?.clanId){
 if((key!=='playerControl'&&!OPTION_KEYS.includes(key))||typeof value!=='boolean'||clanId!==sim.player?.clanId||!canManageAllianceOptions(sim))return false;
 if(key==='playerControl'){
  sim.alliances.playerControl=value;
  if(!value)settlePendingAllianceCycle(sim);
  return true;
 }
 if(key==='fieldAllies'){sim.alliances.fieldAllies=value;return true;}
 const options=allianceClanOptions(sim,clanId);
 (sim.alliances.clanOptions??={})[clanId]={...options,[key]:value};
 return true;
}

export function sameAlliance(sim,first,second){
 const clans=sim.worldSettings?.alliances&&sim.alliances?.clans;
 return !!(first&&second&&clans?.[first]&&clans[first]===clans[second]);
}

export function jointDungeonAllies(sim,clanId,otherClanId){
 return !!(clanId!==otherClanId&&sim.alliances?.clanOptions?.[clanId]?.jointDungeons&&sameAlliance(sim,clanId,otherClanId));
}

function ordinaryAllianceMap(sim,mapId){
 if(sim.isTournamentArena||mapId==='tournamentArena'||mapId===DUNGEON_MAP||
    ['shadowArena','shadowApproach','beetlePit'].includes(mapId)||lateMapActive(sim,mapId))return false;
 if(mapId==='spiders')return sim.spiderEvent?.phase==='waiting';
 if(mapId==='crypt')return sim.cryptEvent?.phase==='waiting';
 if(mapId==='castle')return sim.castleEvent?.phase==='empty';
 return true;
}

export const fieldAllianceMap=(sim,mapId)=>fieldAlliesEnabled(sim)&&ordinaryAllianceMap(sim,mapId);

export function allianceEventMap(sim,mapId){
 if(!sim.worldSettings?.alliances||!sim.alliances)return false;
 if(isEllieMap(sim,mapId))return true;
 const phase=mapId==='spiders'?sim.spiderEvent?.phase:mapId==='crypt'?sim.cryptEvent?.phase:mapId==='castle'?sim.castleEvent?.phase:null;
 return phase==='boss'||phase==='wave'||mapId==='castle'&&phase==='armed';
}

export function allianceAllies(sim,a,b){
 if(!a?.clanId||!b?.clanId||a.clanId===b.clanId||a.mapId!==b.mapId||!sameAlliance(sim,a.clanId,b.clanId))return false;
 if(allianceEventMap(sim,a.mapId))return true;
 return fieldAllianceMap(sim,a.mapId);
}

export const alliedClans=(sim,a,b)=>a?.mapId===DUNGEON_MAP&&b?.mapId===DUNGEON_MAP
 ?sameDungeonInstance(a,b):!!(a?.clanId&&a.clanId===b?.clanId)||allianceAllies(sim,a,b);

export function bossDamageGroups(sim,damage){
 const groups=new Map(),membership=sim.worldSettings?.alliances&&sim.alliances?.clans;
 const clans=new Map(sim.clans.map(clan=>[clan.id,clan]));
 const factions=new Set(membership?sim.clans.map(clan=>membership[clan.id]):[]);
 for(const [id,amount] of Object.entries(damage)){
  const clanId=Number(id),clan=clans.get(clanId);
  if(!Number.isFinite(amount)||amount<=0)continue;
  const faction=membership&&membership[id]||null;
  if(faction?!factions.has(faction):!clan)continue;
  const key=faction||clanId;
  let group=groups.get(key);
  if(!group){group={faction,clanId:faction?null:clanId,name:faction?ALLIANCE_LABELS[faction]:clan.name,damage:0,tie:clanId};groups.set(key,group);}
  group.damage+=amount;group.tie=Math.min(group.tie,clanId);
 }
 return [...groups.values()].sort((a,b)=>b.damage-a.damage||a.tie-b.tie);
}

export function bossRewardClan(sim,damage){
 const groups=bossDamageGroups(sim,damage),winner=groups[0];
 if(!winner)return {clan:null,winner:null,groups};
 const candidates=winner.faction?sim.clans.filter(clan=>sim.alliances.clans[clan.id]===winner.faction):[];
 const clan=winner.faction?candidates[Math.floor(sim.rng()*candidates.length)]:sim.clans.find(clan=>clan.id===winner.clanId);
 return {clan,winner,groups};
}

function planAllianceCycle(sim,ranked,{wins,faction}){
 const state=sim.alliances,dominant=sim.worldSettings.longAlliances;
 const clans={},sides={strong:[],weak:[]},newcomers=[];
 const living=new Set(ranked.map(clan=>clan.id));
 const independent=(state.independent||[]).filter(id=>living.has(id));
 const independentIds=new Set(independent);
 for(const clan of ranked){
  const side=state.clans[clan.id];
  if(side){clans[clan.id]=side;sides[side].push(clan);}
  else if(!independentIds.has(clan.id))newcomers.push(clan);
 }
 const fullCycle=wins.length===ALLIANCE_BOSS_ORDER.length;
 const {strong,weak}=sides;
 const strongWins=wins.filter(winner=>winner==='strong').length;
 const weakWins=wins.filter(winner=>winner==='weak').length;
 const rolesSwapped=fullCycle&&!dominant&&weakWins>=3&&weak.length>0&&weak.length<strong.length;
 const [autoStrong,autoWeak]=rolesSwapped?[weak,strong]:[strong,weak];
 const autoWins=rolesSwapped?weakWins:strongWins;
 let autoMove=null,swapOut=null;
 if(fullCycle){
  if(dominant){
   const canGrow=strong.length<5;
   if(canGrow&&strongWins===0&&weak.length>1)autoMove={clan:weak[0],to:'strong'};
   const exchange=canGrow?strongWins===1:strongWins<=2;
   if(exchange&&strong.length&&weak.length){
    autoMove={clan:weak[0],to:'strong'};
    swapOut={clan:strong.at(-1),to:'weak'};
   }
  }else{
   if(autoWins>=4&&autoStrong.length>1)autoMove={clan:autoStrong.at(-1),to:'weak'};
   else if(autoWins<=2&&autoWeak.length>1)autoMove={clan:autoWeak[0],to:'strong'};
  }
 }
 const opposing=faction&&opposingFaction(faction);
 const remove=opposing&&sides[faction].length>1?{clan:sides[faction].at(-1),to:opposing}:null;
 const add=opposing&&sides[opposing].length>1?{clan:sides[opposing][0],to:faction}:null;
 return {clans,independent,newcomers,strongWins,remove,add,automatic:{move:autoMove,swapOut,rolesSwapped,strongWins:autoWins}};
}

function commitAllianceCycle(state,ranked,cycle,plan,choice){
 const {clans,independent,newcomers}=plan;
 const automatic=choice==='auto',rolesSwapped=automatic&&plan.automatic.rolesSwapped;
 const moving=automatic?plan.automatic.move:plan[choice];
 const swapOut=automatic?plan.automatic.swapOut:null;
 if(rolesSwapped)for(const id of Object.keys(clans))clans[id]=opposingFaction(clans[id]);
 if(moving)clans[moving.clan.id]=moving.to;
 if(swapOut)clans[swapOut.clan.id]=swapOut.to;
 for(const clan of newcomers)clans[clan.id]='weak';
 fillEmptyFaction({clans},ranked);
 Object.assign(state,{clans,independent,lastCycle:{
  at:cycle.at,strongWins:automatic?plan.automatic.strongWins:plan.strongWins,fightsCount:cycle.wins.length,
  clanId:moving?.clan.id??null,clanName:moving?.clan.name??null,to:moving?.to??null,rolesSwapped,joinedClanIds:newcomers.map(clan=>clan.id),
  ...(swapOut?{swapOut:{clanId:swapOut.clan.id,clanName:swapOut.clan.name,to:swapOut.to}}:{})
 }});
 delete state.pendingCycle;
}

function canChooseAllianceCycle(sim,clan){
 const hero=sim.player;
 return !!(clan&&hero?.clanId===clan.id&&!hero.eliminated&&!hero.awaitingClass&&
  (clan.leader===hero.id||isClanOfficer(hero,clan)||
   ['priestess','mage','bard'].includes(hero.type)&&bestClanSupport(sim.members(clan),hero.type)===hero));
}

function pendingAlliancePlan(sim){
 const state=sim.alliances,cycle=state?.pendingCycle;
 if(!cycle||!alliancePlayerControl(sim)||state.clans[cycle.clanId]!==cycle.faction||!canChooseAllianceCycle(sim,sim.clans.find(clan=>clan.id===cycle.clanId)))return null;
 const ranked=rankedAtCycle(sim,cycle);
 return {state,cycle,ranked,plan:planAllianceCycle(sim,ranked,cycle)};
}

function rankedAtCycle(sim,cycle){
 const clans=new Map(sim.clans.map(clan=>[clan.id,clan]));
 return cycle.ranks.map(id=>clans.get(id)).filter(Boolean);
}

export function allianceCycleDecision(sim){
 const pending=pendingAlliancePlan(sim);
 if(!pending)return null;
 const {cycle,plan}=pending;
 return {faction:cycle.faction,score:cycle.wins.filter(winner=>winner===cycle.faction).length,total:cycle.wins.length,
  remove:plan.remove,add:plan.add,automatic:plan.automatic,newcomers:plan.newcomers};
}

export function pauseAllianceDecision(sim){
 const cycle=pendingAlliancePlan(sim)?.cycle;
 if(!cycle||sim.paused)return false;
 cycle.autoPaused=true;
 sim.paused=true;
 return true;
}

export function chooseAllianceCycle(sim,choice,expectedClanId){
 if(!['remove','keep','add','auto'].includes(choice))return false;
 const pending=pendingAlliancePlan(sim);
 if(!pending)return false;
 const {state,cycle,ranked,plan}=pending;
 const move=choice==='auto'?plan.automatic.move:plan[choice];
 if((choice==='remove'||choice==='add')&&!move)return false;
 if(expectedClanId!==undefined&&(move?.clan.id??null)!==expectedClanId)return false;
 commitAllianceCycle(state,ranked,cycle,plan,choice);
 return true;
}

export function settlePendingAllianceCycle(sim){
 const state=sim.alliances,cycle=state?.pendingCycle;
 if(!cycle)return;
 const ranked=rankedAtCycle(sim,cycle);
 commitAllianceCycle(state,ranked,cycle,planAllianceCycle(sim,ranked,cycle),'auto');
}

export function recordAllianceWin(sim,boss,faction){
 if(!sim.worldSettings?.alliances||!sim.alliances)return;
 const state=sim.alliances;
 settlePendingAllianceCycle(sim);
 if(boss!=='castle'){
  recordBeforeQueen(state.wins,boss,faction??null);
  return;
 }
 const ranked=sim.clanRank(),clan=ranked.find(c=>c.id===sim.player?.clanId),wins=[...state.wins,faction??null];
 const cycle={at:sim.time,wins,faction:clan&&state.clans[clan.id]};
 state.wins=[];
 if(alliancePlayerControl(sim)&&wins.length===ALLIANCE_BOSS_ORDER.length&&cycle.faction&&canChooseAllianceCycle(sim,clan)){
  state.pendingCycle={...cycle,clanId:clan.id,ranks:ranked.map(clan=>clan.id)};
  pauseAllianceDecision(sim);
 }else commitAllianceCycle(state,ranked,cycle,planAllianceCycle(sim,ranked,cycle),'auto');
}
