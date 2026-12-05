import{t as localize}from'./language/index.mjs';
import{transferCityEpicDuplicates}from'./clan-transfer.mjs';
import{heroOutOfPlay,switchThroneSpectator}from'./world-survival.mjs';
import{eventClanApplications}from'./clan-recruitment.mjs';
import{stats,townStaySeconds}from'./rules.mjs';
import{onCompletedLateTournament}from'./late-events.mjs';
import{giveEpic}from'./epic-loot.mjs';
import{recordJournalEpics}from'./world-journal.mjs';
import{captureTournamentRosters}from'./tournament-history.mjs';
import{foundAlliances}from'./alliances.mjs';
import{armImmortal}from'./immortal-warrior.mjs';
import{townArrivalByLevel}from'./town-idle.mjs';
import{compareArenaSurvivors,createTournamentArena,setArenaHeroControl,snapshotTournamentArena,tickTournamentArena}from'./tournament-arena.mjs';
import{TOURNAMENT,TOURNAMENT_FORMATS,newTournament,tournamentLocked,tournamentRandom,tournamentSquad,drawTournamentRound,currentTournamentMatch,tournamentPrizeIds,startTournamentBracket,advanceTournamentQualification,drawTournamentFinal}from'./tournament-rules.mjs';
export{newTournament,tournamentLocked};

export function prepareTournament(sim) {
  if(sim.tournament?.phase==='preparation'||tournamentLocked(sim))return false;
  eventClanApplications(sim,'tournament');
  const old=sim.tournament||newTournament(),cycle=old.cycle+1;
  sim.tournament={...newTournament(),cycle,phase:'preparation',startsAt:sim.time+TOURNAMENT.preparation,preparedAt:sim.time,rngState:Math.max(1,Math.floor(sim.rng()*4294967296)),history:old.history||[]};
  for(const a of sim.allActors)a.loyaltyAt+=TOURNAMENT.preparation;
  const e=sim.tournament,formats=Object.keys(TOURNAMENT_FORMATS);e.format=formats[Math.floor(tournamentRandom(e)*formats.length)];
  sim.spiderEvent.suspended=true;sim.spiderEvent.pausedRemaining=3600;
  for(const a of sim.allActors)if(!a.isPlayer&&a.level>=101){a.finalFarmChoice='mines';a.think=0;if(a.journey?.to!=='mines'){a.journey=null;a.destination=null;a.target=null;a.path=[];a.returnCast=null;}}
  sim.emit('tournamentPreparation',{cycle,startsAt:e.startsAt,format:e.format});return true;
}
function parkInCity(sim,a,index) {
  Object.assign(a,townArrivalByLevel(sim,a,index),{alive:true,dead:0,farmDebt:0,journey:null,destination:null,target:null,path:[],manualTarget:null,queuedSkill:null,selfDefense:null,clash:null,hiddenFarm:null,returnCast:null,moving:false,resting:true,restReason:localize("tournament-event.clan-tournament-waiting"),mode:localize("tournament-event.clan-tournament-resting-in-town"),rooted:0,rootDuration:0,cocooned:0,stunned:0,silenced:0,wounded:0,woundRank:null,combat:0,pvpRestUntil:0});
  if(!a.isPlayer){a.townVisit=(a.townVisit||0)+1;a.tournamentTownVisit=true;}{const currentStats=stats(a);a.maxHp=currentStats.maxHp;a.maxMp=currentStats.maxMp;}a.hp=a.maxHp;a.mp=a.maxMp;armImmortal(a);
  // Do not call travel/shopBot: they would buy/learn/enchant at the freeze boundary.
}
function nextMatch(sim) {
  const e=sim.tournament,match=currentTournamentMatch(sim);
  e.phase='countdown';e.phaseUntil=e.elapsed+TOURNAMENT.countdown;
  e.matchSeed=Math.max(1,Math.floor(tournamentRandom(e)*4294967296));
  sim.tournamentArena=createTournamentArena(sim,match);sim.observedId='__tournament__';
  sim.emit('tournamentMatch',{round:e.round,match:match.id,left:match.left,right:match.right});
}
const worldParticipants=sim=>sim.allActors.filter(a=>!a.isPlayer||!heroOutOfPlay(sim));
export function startTournament(sim) {
  const e=sim.tournament;if(e?.phase!=='preparation')return false;
  if(sim.player.leaderMode)sim.setLeaderMode(false);
  const clans=sim.clans.filter(c=>sim.members(c).length);
  e.startedAt=sim.time;e.elapsed=0;e.clanIds=clans.map(c=>c.id);e.squads={};
  const hero=sim.player;
  e.heroInfluence=sim.worldSettings.tournamentHeroInfluence&&!heroOutOfPlay(sim)&&e.clanIds.includes(hero.clanId);
  for(const clan of clans){
    const squad=tournamentSquad(sim.members(clan),e.format,e);
    if(e.heroInfluence&&clan.id===hero.clanId&&!squad.includes(hero.id))squad[squad.length-1]=hero.id;
    e.squads[clan.id]=squad;
  }
  captureTournamentRosters(sim);
  worldParticipants(sim).forEach((a,index)=>parkInCity(sim,a,index));sim.observedId=null;
  if(e.clanIds.length<2){finishTournament(sim,null,null,localize("tournament-event.at-least-two-clans-with-members"));return true;}
  if(e.heroInfluence){
   e.phase='roster';e.rosterClanId=hero.clanId;e.rosterSize=e.squads[hero.clanId].length;
   e.rosterWasPaused=sim.paused;sim.paused=true;return true;
  }
  beginTournamentMatches(sim);return true;
}
function beginTournamentMatches(sim){
 const e=sim.tournament;
 startTournamentBracket(e);nextMatch(sim);sim.emit('tournamentStart',{cycle:e.cycle});
}
export function validTournamentRoster(sim){
 const e=sim.tournament,ids=e?.squads?.[e.rosterClanId];
 const members=sim.allActors.filter(a=>a.clanId===e?.rosterClanId);
 return e?.phase==='roster'&&Number.isSafeInteger(e.rosterSize)&&e.rosterSize>0&&
  e.rosterClanId===sim.player.clanId&&Array.isArray(ids)&&ids.length===e.rosterSize&&
  new Set(ids).size===ids.length&&ids.includes(sim.player.id)&&ids.every(id=>members.some(a=>a.id===id));
}
export function selectTournamentMember(sim,id,selected){
 const e=sim.tournament;
 if(e?.phase!=='roster'||id===sim.player.id)return false;
 const actor=sim.allActors.find(a=>a.id===id&&a.clanId===e.rosterClanId);
 if(!actor)return false;
 const squad=e.squads[e.rosterClanId],index=squad.indexOf(id);
 if(selected&&index===-1){if(squad.length>=e.rosterSize)return false;squad.push(id);}
 else if(!selected&&index!==-1)squad.splice(index,1);
 return true;
}
export function confirmTournamentRoster(sim){
 if(!validTournamentRoster(sim))return false;
 captureTournamentRosters(sim);
 sim.paused=sim.tournament.rosterWasPaused===true;
 delete sim.tournament.rosterWasPaused;
 beginTournamentMatches(sim);return true;
}
function finishMatch(sim,winner,loser,timedOut) {
  const e=sim.tournament,match=currentTournamentMatch(sim),arena=sim.tournamentArena;
  Object.assign(match,{winner,loser,duration:Math.min(arena.time,TOURNAMENT.fightTimeLimit),knockouts:arena.killLog.length});
  if(timedOut)match.timedOut=true;
  setArenaHeroControl(arena,false);
  e.phase='interval';e.phaseUntil=e.elapsed+TOURNAMENT.interval;
  sim.emit('tournamentMatchEnd',{winner,loser,match:match.id});
}
function finishTournament(sim,winnerId,runnerUpId,reason='') {
  const e=sim.tournament;e.phase='finished';e.winner=winnerId;e.runnerUp=runnerUpId;e.finishedAt=sim.time;e.reason=reason;e.rewards=[];
  sim.tournamentArena=null;sim.observedId=null;
  worldParticipants(sim).forEach((a,index)=>{
    Object.assign(a,townArrivalByLevel(sim,a,index),{
      resting:false,restReason:'',farmDebt:0,mode:localize("beetle-pit.town"),think:0,townSeat:null,finalFarmChoice:null,
      townArrivedAt:sim.time,backgroundAt:sim.time,nextFarmAt:Math.max(a.nextFarmAt||0,sim.time+60)
    });
    if(a.isPlayer){
      Object.assign(a,{auto:false,autonomous:false,autonomyReviveAt:null,manaRestGoal:null,needsRecovery:false});
    }else{
      a.townUntil=sim.time+townStaySeconds(a.traits.urban);a.tournamentTownVisit=true;
    }
  });
  const journalAwards=[];
  for(const[index,clanId]of[winnerId,runnerUpId].entries()){
    const clan=sim.clans.find(c=>c.id===clanId);if(!clan)continue;
    const item=tournamentPrizeIds(e.cycle)[index],award=giveEpic(sim,clan,item,{journalAwards,tournamentFormat:e.format,tournamentCycle:e.cycle});
    e.rewards.push({place:index+1,item,clanId,clanName:clan.name,actorId:award.recipient?.id||null,actorName:award.recipient?.name||null,selection:award.selection});
  }
  recordJournalEpics(sim,journalAwards,true);
  transferCityEpicDuplicates(sim,sim.player);
  // The auction can equip HP/MP jewelry on a bot; refill its new maxima too.
  for(const a of worldParticipants(sim)){{const currentStats=stats(a);a.maxHp=currentStats.maxHp;a.maxMp=currentStats.maxMp;}a.hp=a.maxHp;a.mp=a.maxMp;}
  e.history.push(structuredClone({cycle:e.cycle,at:sim.time,format:e.format,winner:winnerId,runnerUp:runnerUpId,duration:e.elapsed,
   rewards:e.rewards,clanNames:e.clanNames,rounds:e.rounds,rosters:e.rosters,reason}));
  foundAlliances(sim);
  sim.spiderEvent.suspended=false;sim.spiderEvent.pausedRemaining=null;sim.spiderEvent.nextAt=sim.time+3600;
  onCompletedLateTournament(sim,e.cycle,winnerId,runnerUpId);
  if(sim.player.eliminated)switchThroneSpectator(sim);
  sim.emit('tournamentEnd',{cycle:e.cycle,winner:winnerId,runnerUp:runnerUpId,rewards:e.rewards,reason});
}
export function tickTournament(sim,dt) {
  if(!tournamentLocked(sim))return;
  const e=sim.tournament;if(e.phase==='roster')return;e.elapsed+=dt;
  if(e.phase==='countdown'){if(e.elapsed>=e.phaseUntil){e.phase='fighting';sim.emit('tournamentFight',{});}return;}
  if(e.phase==='fighting'){
    const arena=sim.tournamentArena,match=currentTournamentMatch(sim);
    const fightStep=Math.min(dt,TOURNAMENT.fightTimeLimit-arena.time);
    if(fightStep>0)tickTournamentArena(arena,fightStep);
    for(const event of arena.drainEvents())sim.events.push(event);
    const left=arena.allActors.some(a=>a.alive&&a.clanId===match.left),right=arena.allActors.some(a=>a.alive&&a.clanId===match.right);
    if(left&&right&&arena.time<TOURNAMENT.fightTimeLimit)return;
    let score=Number(left)-Number(right);
    const timedOut=left&&right;
    if(timedOut){
      const survivors=arena.allActors.filter(a=>a.alive);
      score=compareArenaSurvivors(survivors.filter(a=>a.clanId===match.left),survivors.filter(a=>a.clanId===match.right));
    }
    const leftWins=score>0||score===0&&tournamentRandom(e)<.5;
    finishMatch(sim,leftWins?match.left:match.right,leftWins?match.right:match.left,timedOut);
    return;
  }
  if(e.elapsed<e.phaseUntil)return;
  const round=e.rounds.at(-1);e.matchIndex++;
  if(round.stage==='final'){
    const match=round.matches[e.matchIndex-1];
    if(round.matches.filter(m=>m.winner===match.winner).length>=2){
      round.matches.length=e.matchIndex;
      finishTournament(sim,match.winner,match.loser);return;
    }
  }
  if(e.matchIndex<round.matches.length){nextMatch(sim);return;}
  if(round.stage==='qualification'||round.stage==='playoff'){
    advanceTournamentQualification(e);nextMatch(sim);return;
  }
  const winners=[...(round.bye!==null?[round.bye]:[]),...round.matches.map(m=>m.winner)];
  if(round.stage==='semifinal'){drawTournamentFinal(e,winners);nextMatch(sim);return;}
  // Active tournaments saved before 0.65 finish on their original bracket.
  if(winners.length===1){finishTournament(sim,winners[0],round.matches.at(-1).loser);return;}
  drawTournamentRound(e,winners);nextMatch(sim);
}
export function snapshotTournament(sim){return{...structuredClone(sim.tournament),arena:snapshotTournamentArena(sim.tournamentArena)};}
export function restoreTournament(sim,saved){
  sim.tournament=saved?{...newTournament(),...structuredClone(saved)}:newTournament();sim.tournamentArena=null;
  if(sim.tournament.phase==='roster'){
    sim.paused=true;sim.spiderEvent.suspended=true;sim.observedId=null;
  }else if(tournamentLocked(sim)){
    if(!Object.keys(sim.tournament.rosters).length)captureTournamentRosters(sim);
    const match=currentTournamentMatch(sim);if(!match)throw Error(localize("tournament-event.the-current-pairing-is-missing-from"));
    sim.tournamentArena=createTournamentArena(sim,match,sim.tournament.arena);sim.observedId='__tournament__';sim.spiderEvent.suspended=true;
  }else if(sim.tournament.phase==='preparation'){
    const e=sim.tournament;
    sim.spiderEvent.suspended=true;
    if(Number.isFinite(e.preparedAt))e.startsAt=Math.max(sim.time,Math.min(e.startsAt,e.preparedAt+TOURNAMENT.preparation));
  }else if(sim.tournament.phase==='finished'&&sim.tournament.rounds.length){
    const latest=sim.tournament.history.findLast(result=>result.cycle===sim.tournament.cycle);
    if(latest&&latest.rounds==null)latest.rounds=structuredClone(sim.tournament.rounds);
  }
  delete sim.tournament.arena;
}
