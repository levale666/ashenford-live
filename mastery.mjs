import{MASTERY_PATHS,MASTERY_CONDITIONS,EPIC_PAIRS,WORLD_BOSSES,masteryPath,masteryAvailable}from'./mastery-catalog.mjs';
import{itemFor,marketItem}from'./rules.mjs';
import{sameDungeonInstance}from'./dungeon-rules.mjs';

const TALENTS=['roomHp','roomMp','clericDuration','mageDuration','floorHp','floorMp'];
const METRICS=new Set(MASTERY_CONDITIONS.flatMap(c=>c.any||[c.metric]));
const object=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const validMetrics=value=>object(value)&&Object.entries(value).every(([key,n])=>METRICS.has(key)&&Number.isFinite(n)&&n>=0);
export const newMastery=()=>({version:1,metrics:{},readMetrics:{},unseen:false,revision:0,pinned:null,collapsed:false});
export function validMastery(state){
 return object(state)&&state.version===1&&validMetrics(state.metrics)&&
  (state.readMetrics===undefined||validMetrics(state.readMetrics)&&Object.entries(state.readMetrics).every(([key,n])=>n<=(state.metrics[key]||0)))&&
  typeof state.unseen==='boolean'&&Number.isSafeInteger(state.revision)&&state.revision>=0&&
  (state.pinned===null||!!masteryPath(state.pinned))&&typeof state.collapsed==='boolean';
}
export const masteryValue=(state,condition)=>condition.any?
 Math.max(...condition.any.map(id=>state?.metrics?.[id]||0)):state?.metrics?.[condition.metric]||0;
export const masteryDone=(state,condition)=>masteryValue(state,condition)>=condition.target;
export function masteryRank(state,path){
 let rank=0;
 for(const requirements of path.ranks){if(!requirements.every(c=>masteryDone(state,c)))break;rank++;}
 return rank;
}
function completed(state){return MASTERY_CONDITIONS.reduce((n,c)=>n+Number(masteryDone(state,c)),0);}
// Only hero mutations call this function; no tick/frame/history polling.
export function masteryProgress(sim,values){
 if(!sim.mastery||sim.isTournamentArena)return false;
 const state=sim.mastery,updates=Object.entries(values).filter(([key,n])=>METRICS.has(key)&&Number.isFinite(n)&&n>(state.metrics[key]||0));
 if(!updates.length)return false;
 const before=completed(state);
 for(const [key,n]of updates)state.metrics[key]=n;
 if(completed(state)>before)state.unseen=true;
 state.revision++;
 return true;
}
export function masteryUpdates(state){
 const read={metrics:state.readMetrics??(state.unseen?{}:state.metrics)},seen=new Set(),updates=[];
 for(const path of MASTERY_PATHS)for(const list of path.ranks)for(const condition of list){
  if(!masteryDone(state,condition)||masteryDone(read,condition))continue;
  const id=path.id+':'+(condition.metric||condition.any.join('|'))+':'+condition.target;
  if(seen.has(id))continue;
  seen.add(id);updates.push({id,path,condition});
 }
 return updates;
}
export function masteryRead(sim,viewed=sim.mastery?.metrics){
 const state=sim.mastery;if(!state||!viewed)return;
 const read=state.readMetrics??(state.unseen?{}:{...state.metrics});
 state.readMetrics={...read};
 for(const [key,n]of Object.entries(viewed))state.readMetrics[key]=Math.max(read[key]||0,Math.min(n,state.metrics[key]||0));
 state.unseen=masteryUpdates(state).length>0;state.revision++;
}
export function masteryPin(sim,id){
 const path=masteryPath(id);
 if(id!==null&&(!path||!masteryAvailable(sim,path)))return false;
 sim.mastery.pinned=id;sim.mastery.collapsed=false;sim.mastery.revision++;return true;
}
export function masteryGear(sim,actor){
 if(actor!==sim.player||!sim.mastery||sim.isTournamentArena)return;
 let grade=0,enchant=0;
 const epics={};
 for(const [id,count]of Object.entries(actor.inventory||{})){
  if(count<=0)continue;
  const item=itemFor(actor,id);
  if(!item?.slot||item.starter)continue;
  if(item.epic)epics['epic.'+(item.baseId||id)]=1;
  else grade=Math.max(grade,item.grade||0);
  enchant=Math.max(enchant,item.enchant||0);
 }
 masteryProgress(sim,{grade,enchant,...epics});
 masteryEpicTotals(sim);
}
function masteryEpicTotals(sim){
 const metrics=sim.mastery?.metrics;if(!metrics)return;
 masteryProgress(sim,{epics:EPIC_PAIRS.flat().filter(id=>metrics['epic.'+id]).length,
  tierTwo:EPIC_PAIRS.filter(([,id])=>metrics['epic.'+id]).length});
}
export function masteryEpic(sim,actor,item){
 if(actor!==sim.player||!sim.mastery||sim.isTournamentArena)return;
 const id=itemFor(actor,item)?.baseId||item;
 masteryProgress(sim,{['epic.'+id]:1});masteryEpicTotals(sim);
}
export function masterySkills(sim,actor){
 if(actor!==sim.player)return;
 masteryProgress(sim,{skillRank:Math.max(0,...Object.values(actor.skills||{})),
  talents:Math.min(...TALENTS.map(id=>actor.dungeonUpgrades?.[id]||0))});
}
export function masteryLevelRank(sim){
 if(!sim.mastery||sim.isTournamentArena||sim.player.level<40||sim.mastery.metrics.levelTop10)return;
 // Keep the saved metric name; only eligible personal leaderboards count.
 if(['level','pve','pvp','pvpPoints','gear'].some(kind=>sim.playerRank(kind).slice(0,10).includes(sim.player)))
  masteryProgress(sim,{levelTop10:1});
}
export function masteryFollowers(sim,hero=sim.player,actors=sim.allActors){
 if(!sim.mastery||sim.isTournamentArena||hero.id!==sim.player.id||!hero.leaderMode||!hero.alive||hero.journey||!hero.clanId)return;
 let followers=0;
 for(const a of actors)if(a!==hero&&a.clanId===hero.clanId&&a.alive&&!a.retiredLife&&!a.eliminated&&!a.journey&&
  a.mapId===hero.mapId&&sameDungeonInstance(hero,a))followers++;
 masteryProgress(sim,{followers});
}
export function masteryLeadership(sim,hero=sim.player,actors=sim.allActors){
 if(hero.id!==sim.player.id||!hero.leaderMode)return;
 masteryProgress(sim,{leaderMode:1});masteryFollowers(sim,hero,actors);
}
export function masteryClan(sim){
 const hero=sim.player,clan=sim.clans.find(c=>c.id===hero.clanId);
 if(!clan)return;
 masteryProgress(sim,{joined:1,officer:Number(clan.leader===hero.id||hero.clanOfficerId===clan.id)});
 masteryFollowers(sim);
}
export function masteryAlerts(sim,alerts){
 if(alerts?.clanDeparture&&alerts.freeRecruit&&alerts.topRecruit)masteryProgress(sim,{alerts:1});
}
export function masteryVisit(sim,actor=sim.player){
 if(actor!==sim.player||!sim.mastery||actor.journey||sim.isTournamentArena)return;
 const map=actor.mapId,eventMap=map==='spiders'?sim.spiderEvent:map==='crypt'?sim.cryptEvent:map==='castle'?sim.castleEvent:null;
 if(['spiders','crypt','castle'].includes(map)&&!['wave','boss','armed'].includes(eventMap?.phase))return;
 masteryProgress(sim,{['visit.'+map]:1,...(map==='dungeon'?{dungeonEnter:1}:{})});
}
export function masteryMonster(sim,actor,mob,xp){
 if(actor===sim.player&&mob?.isMob&&xp>0)masteryProgress(sim,{monsterLevel:mob.level});
}
export function masteryTax(sim,actor,amount){
 if(actor===sim.player&&amount>0&&sim.mastery)masteryProgress(sim,{tax:(sim.mastery.metrics.tax||0)+amount});
}
export function masteryHire(sim,actor,rank){
 masteryProgress(sim,{hired:1,hireTop50:Number(rank<=50),hire150:Number(actor.level>=150)});
}
export function masteryBoss(sim,boss,mapId,clanId,allianceId){
 const hero=sim.player;
 if(!clanId||!hero.clanId||hero.journey||hero.mapId!==mapId)return;
 const own=clanId===hero.clanId;
 const faction=sim.alliances?.clans?.[hero.clanId];
 if(!own&&!(allianceId&&faction===allianceId))return;
 masteryProgress(sim,{['boss.'+boss]:1,...(own?{['own.'+boss]:1}:{})});
 const metrics=sim.mastery?.metrics;
 if(metrics)masteryProgress(sim,{bosses:WORLD_BOSSES.filter(id=>metrics['boss.'+id]).length});
}
const category=format=>format==='full'?'full':/^(random|top|bottom)\d+$/.exec(format||'')?.[1];
export function masteryTournament(sim,event,clanId,{finished=false}={}){
 if(!clanId)return;
 masteryProgress(sim,{tournament:1});
 if(!finished)return;
 const won=event.winner===clanId,format=category(event.format);
 masteryProgress(sim,{tournamentPlace:Number(won||event.runnerUp===clanId),
  tournamentReward:Number(event.rewards?.some(r=>r.clanId===clanId)),...(won&&format?{['format.'+format]:1}:{})});
 const m=sim.mastery?.metrics;
 if(m)masteryProgress(sim,{formats:['full','random','top','bottom'].filter(id=>m['format.'+id]).length});
}
function heroTournamentClan(sim,event){
 for(const [clanId,roster]of Object.entries(event.rosters||{}))if(roster.some(a=>a.id===sim.player.id)){
  if(event.rounds?.some(round=>round.matches?.some(match=>
   (match.left===Number(clanId)||match.right===Number(clanId))&&(match.winner!=null||match.duration>0))))return Number(clanId);
 }
 return null;
}
export function masteryEvent(sim,type,data){
 if(!sim.mastery||sim.isTournamentArena)return;
 if(type==='travel'||type==='revive'){
  masteryVisit(sim,data.actor);
  if(data.actor===sim.player||sim.player.leaderMode&&data.actor?.clanId===sim.player.clanId)masteryFollowers(sim);
 }else if(type==='pvpKill'&&data.actor===sim.player&&data.points>0){
  masteryProgress(sim,{clanPvp:(sim.mastery.metrics.clanPvp||0)+data.points});
 }else if(type==='pvpEpicLoot'&&data.actor===sim.player){masteryGear(sim,sim.player);
 }else if(type==='tournamentFight'){
  const e=sim.tournament,round=e.rounds?.at(-1),match=round?.matches?.[e.matchIndex];
  const clan=sim.player.clanId;
  if(match&&[match.left,match.right].includes(clan)&&e.squads?.[clan]?.includes(sim.player.id)){
   e.masteryHeroClan=clan;masteryTournament(sim,e,clan);
  }
 }else if(type==='tournamentEnd'){
  if(sim.tournament.masteryHeroClan)masteryTournament(sim,sim.tournament,sim.tournament.masteryHeroClan,{finished:true});
 }else if(type==='spiderEventStart'||type==='cryptEventStart'||type==='castleWaveSpawn'||type==='castleBossSpawn')masteryVisit(sim);
 else if(type==='spiderEventEnd')masteryBoss(sim,'spiderKing','spiders',data.result?.clanId,data.result?.allianceId);
 else if(type==='cryptEventEnd')masteryBoss(sim,'lichKing','crypt',data.result?.clanId,data.result?.allianceId);
 else if(type==='castleEventEnd')masteryBoss(sim,'darkQueen','castle',data.result?.clanId,data.result?.allianceId);
}
export function restoreMastery(sim,saved){
 sim.mastery=validMastery(saved)?structuredClone(saved):newMastery();
 if(saved&&validMastery(saved)){
  // Legacy saves only kept an unread flag. Show their recorded completions once
  // if it was set; otherwise treat existing progress as already viewed.
  sim.mastery.readMetrics??=sim.mastery.unseen?{}:{...sim.mastery.metrics};
  return;
 }
 // One-time recovery from evidence, never from assumptions about past events.
 masteryGear(sim,sim.player);masterySkills(sim,sim.player);masteryClan(sim);masteryVisit(sim);
 const hero=sim.player;
 masteryProgress(sim,{leaderMode:Number(!!hero.leaderMode),clanPvp:hero.clanPvpPoints||0,
  joined:Number(hero.clanHistory?.some(e=>e.to!=null))});
 for(const entry of [...sim.epicHistory||[],...sim.epicInheritance||[]]){
  if(entry.actorId===hero.id)masteryEpic(sim,hero,entry.baseId||entry.item);
 }
 for(const clan of sim.clans)for(const entry of clan.ledger?.entries||[]){
  if(entry.kind==='recruitment'&&entry.recruiterId===hero.id)masteryProgress(sim,{hired:1,hire150:Number(entry.level>=150)});
  if(entry.kind==='auction'&&entry.actorId===hero.id)masteryEpic(sim,hero,entry.baseId||entry.item);
 }
 for(const listing of sim.market||[])if(listing.seller===hero.id){
  const item=marketItem(listing);
  if(item?.slot&&!item.epic&&!item.starter)masteryProgress(sim,{grade:item.grade||0,enchant:item.enchant||0});
 }
 for(const record of Object.values(sim.dungeons?.firstClears||{}))if(record.roster?.some(a=>a.actorId===hero.id))
  masteryProgress(sim,{dungeonEnter:1,dungeonFloor:record.floor});
 for(const event of sim.tournament?.history||[]){
  const clanId=heroTournamentClan(sim,event);
  if(clanId)masteryTournament(sim,event,clanId,{finished:true});
 }
 const active=sim.tournament;
 if(active&&heroTournamentClan(sim,active)){
  active.masteryHeroClan=heroTournamentClan(sim,active);masteryTournament(sim,active,active.masteryHeroClan);
 }
}
