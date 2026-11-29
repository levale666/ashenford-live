import{t as localize}from'./language/index.mjs';
import{GAME_VERSION}from'./game-version.mjs';
import{Simulation,createActor}from'./engine.mjs';
import{compareArenaSurvivors,createTournamentArena,snapshotTournamentArena,tickTournamentArena}from'./tournament-arena.mjs';
import{shuffleTournament,tournamentRandom,tournamentPlayoffPairs}from'./tournament-rules.mjs';
import{gearRatingPower,stats}from'./rules.mjs';
import{tournamentSimSettings,generatedFighterCount,generateFighterProfiles,makeTournamentFighter,exportFighterRoster,fighterProfile}from'./tournament-sim-roster.mjs';

export const TOURNAMENT_SIM_VERSION=GAME_VERSION;
export const TOURNAMENT_SIM_STAGES={qualification:localize("tournament-simulator.qualifying"),playoff:localize("tournament-simulator.tiebreakers"),knockout:localize("tournament-sim-app.elimination"),semifinal:localize("tournament-simulator.semifinals"),
 final:localize("tournament-simulator.final"),elo:'Elo',finished:localize("tournament-simulator.complete")};
const numberedStages=new Set(['qualification','playoff','knockout']);
export function tournamentSimStageLabel(stage,roundNumber=0){
 const label=TOURNAMENT_SIM_STAGES[stage];
 return roundNumber&&numberedStages.has(stage)?(localize("tournament-simulator.round") + " ")+roundNumber+' · '+label:label;
}

const START_ELO=1500,ELO_K=32,ELO_MARGIN_BONUS=.15,RECENT_MEETINGS=40;
const score=(wins,draws,played)=>played?(wins+draws/2)/played:0;
export const qualificationRoundKey=number=>number<=1?'qualification':'qualification:'+number;
export const qualificationScore=round=>round?.played?score(round.wins,round.draws,round.played):.5;
const counters=()=>({fights:0,meetings:0,wins:0,losses:0,draws:0,meetingWins:0,meetingLosses:0,meetingDraws:0,
 knockouts:0,defeats:0,damage:0,damageTaken:0,healing:0});
const newStats=elo=>({...counters(),current:counters(),tournamentsPlayed:0,tournamentsSurvived:0,...(elo?{elo:START_ELO}:{})});
const teamCounters=()=>({played:0,wins:0,draws:0,fightPoints:0,fights:0,fightWins:0,fightDraws:0});
const makeTeam=(id,ref,members)=>({id,ref,members,...teamCounters(),rounds:{},status:null,qualifierRank:null});
const packTeam=({members,...team})=>({...team,members:members.map(actor=>actor.id)});
const savedFields=['source','nextFighter','stage','stageEpoch','edition','generation','replaced','completedMeetings','completedFights',
 'meetingsSinceEvolution','elapsed','finished','pairIndex','readyIn','fightEndIn','lastChampion','recentMeetings','tournamentHistory',
 'roundNumber','qualificationSlots','previousBye'];

export function qualifierPairs(teams,meetings,state){
 const draw=shuffleTournament(teams,state),n=draw.length;
 const count=Math.min(meetings,n-1),pairs=[];
 for(let step=1;step<=Math.floor(count/2);step++){
  for(let i=0;i<n;i++)pairs.push([draw[i],draw[(i+step)%n]]);
 }
 if(count%2){
  const half=Math.floor(n/2);
  if(n%2===0){
   for(let i=0;i<half;i++)pairs.push([draw[i],draw[i+half]]);
  }else{
   // With odd population and degree, one team has one fewer opponent. The half-step forms a cycle.
   for(let i=0;i<2*half;i+=2)pairs.push([draw[i*half%n],draw[(i+1)*half%n]]);
  }
 }
 return shuffleTournament(pairs,state).map(pair=>shuffleTournament(pair,state));
}

export class TournamentSimulator{
 constructor(input={}, {imported,seed=Date.now()>>>0,saved}={}){
  this.settings=tournamentSimSettings(input,imported?.length??saved?.roster.length);
  this.seed=seed>>>0;
  this.random={rngState:this.seed};
  this.rng=()=>tournamentRandom(this.random);
  this.combatWorld=Object.assign(Object.create(Simulation.prototype),{clans:[],player:createActor('observer','warrior',0,0)});
  this.visualEvents=[];
  if(saved){this.#restore(saved);return;}
  const profiles=imported??generateFighterProfiles(generatedFighterCount(this.settings),this.settings,this.rng);
  if(profiles.length<2*this.settings.teamSize)throw Error((localize("tournament-simulator.two-full-teams-require-at-least") + " ")+(2*this.settings.teamSize)+(" " + localize("tournament-sim-app.fighters-required-to-start")));
  this.source=imported?'imported':'generated';
  this.nextFighter=0;
  this.statistics=new Map();
  this.roster=shuffleTournament(profiles.map(profile=>this.#addFighter(profile)),this.random);
  this.recentMeetings=[];
  this.eliminations=[];
  this.archivedById=new Map();
  this.tournamentHistory=[];
  this.lastChampion=null;
  this.stage='';
  this.stageEpoch=0;
  this.edition=1;
  this.generation=1;
  this.replaced=0;
  this.completedMeetings=0;
  this.completedFights=0;
  this.meetingsSinceEvolution=0;
  this.elapsed=0;
  this.finished=false;
  this.roundNumber=0;
  this.qualificationSlots=0;
  this.previousBye=null;
  if(this.settings.elo){
   this.teams=[];
   this.#setStage('elo',[]);
   this.#nextEloMeeting();
  }else this.#startTournament();
 }

 #addFighter(profile){
  const actor=makeTournamentFighter(profile,++this.nextFighter);
  this.statistics.set(actor.id,newStats(this.settings.elo));
  return actor;
 }

 #buildTeams(){
  const size=this.settings.teamSize;
  const prefix='t'+this.edition;
  this.teams=Array.from({length:Math.floor(this.roster.length/size)},(_,i)=>
   makeTeam(i+1,prefix+'-'+(i+1),this.roster.slice(i*size,(i+1)*size)));
 }

 #startTournament(rotate=this.edition>1&&this.settings.rotate){
  if(this.edition>1)this.#resetCurrentStats();
  if(rotate)this.roster=shuffleTournament(this.roster,this.random);
  this.#buildTeams();
  this.roundNumber=0;
  this.qualificationSlots=0;
  this.previousBye=null;
  this.finished=false;
  if(this.teams.length===2)this.#setStage('final',[this.teams]);
  else if(this.settings.knockout)this.#startKnockout(this.teams);
  else if(this.teams.length>4)this.#startQualification(this.teams);
  else this.#startSemifinal(shuffleTournament(this.teams,this.random));
  this.#nextScheduledMeeting();
 }

 #startQualification(teams){
  this.roundNumber++;
  this.qualificationSlots=Math.ceil(teams.length/2);
  this.#setStage('qualification',qualifierPairs(teams,this.settings.qualifierMeetings,this.random));
 }

 #startKnockout(teams){
  const draw=shuffleTournament(teams,this.random);
  if(draw.length<=4){
   if(draw.length===3&&draw[0].id===this.previousBye)[draw[0],draw[1]]=[draw[1],draw[0]];
   this.#startSemifinal(draw);
   return;
  }
  if(draw.length%2){
   const [bye]=draw.splice(draw.findIndex(team=>team.id!==this.previousBye),1);
   this.previousBye=bye.id;
  }
  const pairs=[];
  for(let i=0;i<draw.length;i+=2)pairs.push([draw[i],draw[i+1]]);
  this.roundNumber++;
  this.#setStage('knockout',pairs);
 }

 #startSemifinal(seeds){
  const [first,second,third,fourth]=seeds;
  for(const team of seeds)team.status='semifinal';
  if(!fourth)first.status='finalist';
  this.#setStage('semifinal',fourth?[[first,fourth],[second,third]]:[[second,third]]);
 }

 #activeTeams(){
  return this.teams.filter(team=>!team.status?.startsWith('out'));
 }

 #eliminate(team,status){
  team.status=status;
  team.eliminatedRound=this.roundNumber;
 }

 #advanceQualification(){
  const key=qualificationRoundKey(this.roundNumber);
  const rate=team=>qualificationScore(team.rounds[key]);
  const byScore=(a,b)=>rate(b)-rate(a);
  const ranked=this.#activeTeams().sort(byScore);
  const cutoff=rate(ranked[this.qualificationSlots-1]);
  const secured=ranked.filter(team=>rate(team)>cutoff);
  const tied=ranked.filter(team=>rate(team)===cutoff);
  for(const team of ranked)if(rate(team)<cutoff)this.#eliminate(team,'outQualification');
  const slots=this.qualificationSlots-secured.length;
  if(tied.length>slots){
   this.#setStage('playoff',tournamentPlayoffPairs(this.random,tied,slots));
  }else if(this.qualificationSlots>4){
   this.#startQualification([...secured,...tied]);
  }else{
   const seeds=shuffleTournament([...secured,...tied],this.random).sort(byScore);
   seeds.forEach((team,index)=>{team.qualifierRank=index+1;});
   this.#startSemifinal(seeds);
  }
 }

 #setStage(stage,pairs){
  this.stage=stage;
  this.stageEpoch++;
  this.pairs=pairs;
  this.pairIndex=0;
  for(const pair of pairs)for(const team of pair)this.#planMeeting(team);
 }

 #fightLimit(){
  if(this.stage==='playoff')return 1;
  return this.stage==='final'?this.settings.finalFights:this.settings.roundFights;
 }

 get #roundKey(){
  if(this.stage==='qualification')return qualificationRoundKey(this.roundNumber);
  return numberedStages.has(this.stage)?this.stage+':'+this.roundNumber:this.stage;
 }

 #planMeeting(team){
  const round=team.rounds[this.#roundKey]??={...teamCounters(),plannedMeetings:0,plannedFights:0};
  round.plannedMeetings++;
  round.plannedFights+=this.#fightLimit();
 }

 #resetCurrentStats(){
  for(const row of this.statistics.values())row.current=counters();
 }

 #nextScheduledMeeting(){
  this.#startMeeting(this.pairs[this.pairIndex++]);
 }

 #teamElo(team){
  return team.members.reduce((sum,a)=>sum+this.statistics.get(a.id).elo,0)/team.members.length;
 }

 #nextEloMeeting(){
  const size=this.settings.teamSize;
  const candidates=shuffleTournament(this.roster,this.random);
  if(this.settings.eloEven)candidates.sort((a,b)=>this.statistics.get(a.id).meetings-this.statistics.get(b.id).meetings);
  const selected=candidates.slice(0,2*size);
  const teams=this.settings.eloEven?shuffleTournament(selected,this.random):selected;
  const ref='m'+(this.completedMeetings+1);
  this.#startMeeting([makeTeam(1,ref+'-1',teams.slice(0,size)),makeTeam(2,ref+'-2',teams.slice(size))]);
 }

 #startMeeting(teams){
  if(this.settings.elo)for(const team of teams)this.#planMeeting(team);
  this.meeting={teams,limit:this.#fightLimit(),fights:0,wins:[0,0],draws:0,knockouts:[0,0],timeouts:0,settled:false};
  this.#startFight();
 }

 #startFight(){
  const {teams,fights}=this.meeting;
  const [left,right]=fights%2?[teams[1],teams[0]]:teams;
  this.battle={left:left.id,right:right.id};
  this.combatWorld.allActors=this.roster;
  this.combatWorld.tournament={matchSeed:this.random.rngState||1,squads:Object.fromEntries(teams.map(team=>[team.id,team.members.map(a=>a.id)]))};
  this.rng();
  this.arena=createTournamentArena(this.combatWorld,this.battle,null,{standalone:true,assist:this.settings.focus==='assist'});
  this.readyIn=1;
 }

 #recordFight(winner,timedOut){
  const {teams}=this.meeting;
  const results=winner===null?null:teams.findIndex(team=>team.id===winner);
  const members=new Map(this.arena.allActors.map(a=>[a.id,a]));
  for(const actor of this.arena.allActors){
   const total=this.statistics.get(actor.id),round=this.arena.combatReport.get(actor.id);
   const outcome=winner===null?'draws':actor.clanId===winner?'wins':'losses';
   for(const row of [total,total.current]){
    row.fights++;
    row[outcome]++;
    row.damage+=round.damage;row.damageTaken+=round.damageTaken;row.healing+=round.healing;
   }
  }
  for(const {killer,victim} of this.arena.killLog){
   const defeated=this.statistics.get(victim);
   defeated.defeats++;defeated.current.defeats++;
   const actor=members.get(killer);
   if(!actor)continue;
   const winnerStats=this.statistics.get(killer);
   winnerStats.knockouts++;winnerStats.current.knockouts++;
   this.meeting.knockouts[actor.clanId===teams[0].id?0:1]++;
  }
  if(results===null)this.meeting.draws++;
  else this.meeting.wins[results]++;
  if(timedOut)this.meeting.timeouts++;
  this.meeting.fights++;
  this.completedFights++;
 }

 #finishMeeting(){
  const {teams:[first,second],wins,draws,knockouts,fights,timeouts}=this.meeting;
  const difference=wins[0]-wins[1];
  let result=Math.sign(difference),decision=result?'fights':'draw';
  if(!result&&this.stage!=='elo'&&this.stage!=='qualification'){
   result=Math.sign(knockouts[0]-knockouts[1]);
   decision=result?'knockouts':'lot';
   if(!result)result=this.rng()<.5?1:-1;
  }
  const winner=result>0?first:result<0?second:null;
  const elo=this.settings.elo;
  let delta=0;
  if(elo){
   const expectation=1/(1+10**((this.#teamElo(second)-this.#teamElo(first))/400));
   const weight=1+ELO_MARGIN_BONUS*Math.abs(difference)/fights;
   delta=ELO_K*weight*((result+1)/2-expectation);
  }
  [first,second].forEach((team,i)=>{
   for(const row of [team,team.rounds[this.#roundKey]]){
    row.played++;
    row.fights+=fights;
    row.fightWins+=wins[i];row.fightDraws+=draws;
    row.fightPoints+=wins[i]+draws/2;
    if(!winner)row.draws++;
    else if(winner===team)row.wins++;
   }
   if(this.stage==='semifinal')team.status=team===winner?'finalist':'outSemifinal';
   if(this.stage==='final')team.status=team===winner?'champion':'runnerUp';
   if(team!==winner&&this.stage==='playoff')this.#eliminate(team,'outPlayoff');
   if(team!==winner&&this.stage==='knockout')this.#eliminate(team,'outKnockout');
   const outcome=!winner?'meetingDraws':team===winner?'meetingWins':'meetingLosses';
   for(const actor of team.members){
    const row=this.statistics.get(actor.id);
    row.meetings++;row.current.meetings++;
    row[outcome]++;row.current[outcome]++;
    if(elo)row.elo+=i===0?delta:-delta;
   }
  });
  this.meeting.settled=true;
  this.completedMeetings++;
  this.meetingsSinceEvolution++;
  this.recentMeetings.unshift({number:this.completedMeetings,edition:this.edition,generation:this.generation,stage:this.stage,roundNumber:this.roundNumber,
   teams:[first.id,second.id],lineups:[first,second].map(team=>this.#teamRow(team)),
   wins:[...wins],draws,fights,limit:this.meeting.limit,knockouts:[...knockouts],timeouts,decision,winner:winner?.id??null});
  if(this.recentMeetings.length>RECENT_MEETINGS)this.recentMeetings.pop();
  return winner;
 }

 get replacementCount(){
  return Math.max(1,Math.floor(this.roster.length*this.settings.replacementPercent/100));
 }

 setEloEvolution(replacementPercent,eloEvolutionMeetings){
  if(!this.settings.elo||!this.settings.evolve)return false;
  const options=tournamentSimSettings({...this.settings,replacementPercent,eloEvolutionMeetings});
  this.settings.replacementPercent=options.replacementPercent;
  this.settings.eloEvolutionMeetings=options.eloEvolutionMeetings;
  return true;
 }

 #evolutionCut(){
  let performance=actor=>this.statistics.get(actor.id).elo;
  if(!this.settings.elo){
   const tournamentScores=new Map();
   for(const team of this.teams){
    if(!team.fights)continue;
    for(const actor of team.members)tournamentScores.set(actor.id,team.fightPoints/team.fights);
   }
   performance=actor=>tournamentScores.get(actor.id)??.5;
  }
  const weakest=shuffleTournament(this.roster,this.random).sort((a,b)=>performance(a)-performance(b));
  return new Set(weakest.slice(0,this.replacementCount));
 }

 #evolve(cut){
  const retained=this.roster.filter(a=>!cut.has(a));
  const replacements=generateFighterProfiles(cut.size,{...this.settings,generation:'random'},this.rng,retained);
  const fighters=[...cut].map(actor=>({...this.#fighterRow(actor),profile:fighterProfile(actor),
   eliminatedGeneration:this.generation,eliminatedEdition:this.edition}));
  this.eliminations.push({generation:this.generation,edition:this.edition,fighters});
  for(const fighter of fighters)this.archivedById.set(fighter.id,fighter);
  for(const actor of cut)this.statistics.delete(actor.id);
  this.roster=this.roster.map(actor=>cut.has(actor)?this.#addFighter(replacements.pop()):actor);
  this.generation++;
  this.replaced=cut.size;
  this.meetingsSinceEvolution=0;
 }

 #advanceMeeting(){
  const winner=this.#finishMeeting();
  if(this.settings.elo){
   if(this.settings.evolve&&this.meetingsSinceEvolution>=this.settings.eloEvolutionMeetings){
    this.#evolve(this.#evolutionCut());
    this.#resetCurrentStats();
   }
   this.#nextEloMeeting();
   return;
  }
  if(this.stage==='final'){
   this.lastChampion={edition:this.edition,team:winner.id,ref:winner.ref,fighters:winner.members.map(a=>a.name)};
   const cut=this.settings.evolve?this.#evolutionCut():new Set();
   for(const actor of this.roster){
    const row=this.statistics.get(actor.id);
    if(!row.current.fights)continue;
    row.tournamentsPlayed++;
    if(!cut.has(actor))row.tournamentsSurvived++;
   }
   const previous=this.tournamentHistory.at(-1);
   this.tournamentHistory.push({edition:this.edition,generation:this.generation,champion:this.lastChampion,
    meetings:this.completedMeetings-(previous?.finalMeeting??0),fights:this.completedFights-(previous?.finalFight??0),
    finalMeeting:this.completedMeetings,finalFight:this.completedFights,
    teams:this.teams.map(({ref,status,qualifierRank,eliminatedRound})=>({ref,status,qualifierRank,eliminatedRound:eliminatedRound??null}))});
   if(cut.size){
    this.#evolve(cut);
    this.edition++;
    this.#startTournament();
   }else{
    this.finished=true;
    this.#setStage('finished',[]);
   }
   return;
  }
  if(this.pairIndex<this.pairs.length){this.#nextScheduledMeeting();return;}
  if(this.stage==='qualification'||this.stage==='playoff')this.#advanceQualification();
  else if(this.stage==='knockout')this.#startKnockout(this.#activeTeams());
  else this.#setStage('final',[this.teams.filter(team=>team.status==='finalist')]);
  this.#nextScheduledMeeting();
 }

 update(dt,watch=false){
  if(this.finished)return;
  this.elapsed+=dt;
  if(this.readyIn>0){this.readyIn-=dt;return;}
  if(this.fightEndIn>0){
   this.fightEndIn-=dt;
   if(this.fightEndIn<=0){
    if(this.meeting.fights<this.meeting.limit)this.#startFight();
    else this.#advanceMeeting();
   }
   return;
  }
  this.fightEndIn=0;
  tickTournamentArena(this.arena,dt);
  const events=this.arena.drainEvents();
  if(watch)this.visualEvents.push(...events);
  const sides=this.meeting.teams.map(team=>this.arena.allActors.filter(a=>a.clanId===team.id&&a.alive));
  const timedOut=this.arena.time>=this.settings.fightTimeout;
  if(sides[0].length&&sides[1].length&&!timedOut)return;
  const difference=compareArenaSurvivors(...sides);
  const winner=difference?this.meeting.teams[difference>0?0:1].id:null;
  this.#recordFight(winner,timedOut);
  this.fightEndIn=1.2;
 }

 repeat(rotate=this.settings.rotate){
  if(!this.finished)return false;
  this.edition++;
  this.#startTournament(rotate);
  return true;
 }

 #fighterRow(actor){
  const {id,name,type,gender,level}=actor,combat=stats(actor);
  return {id,name,type,gender,level,gear:gearRatingPower(actor),attack:combat.attack,defense:combat.defense,
   maxHp:combat.maxHp,maxMp:combat.maxMp,...this.statistics.get(id)};
 }

 fighterRows(){
  return this.roster.map(actor=>this.#fighterRow(actor));
 }

 get lastEliminated(){
  return this.eliminations.at(-1)?.fighters??[];
 }

 fighterCard(id){
  const actor=this.roster.find(candidate=>candidate.id===id);
  if(!actor)return this.archivedById.get(id);
  const team=this.teams.find(team=>team.members.includes(actor));
  return {...this.#fighterRow(actor),profile:fighterProfile(actor),teamRef:team?.ref,teamId:team?.id};
 }

 #teamRow(team,live=false){
  const rounds=Object.fromEntries(Object.entries(team.rounds).map(([stage,row])=>[stage,{...row}]));
  const index=live&&!this.meeting.settled?this.meeting.teams.indexOf(team):-1;
  const additional=index<0?0:this.meeting.fights;
  const additionalWins=index<0?0:this.meeting.wins[index];
  const additionalDraws=index<0?0:this.meeting.draws;
  if(additional){
   const round=rounds[this.#roundKey];
   round.fights+=additional;round.fightWins+=additionalWins;round.fightDraws+=additionalDraws;
  }
  const fights=team.fights+additional,fightWins=team.fightWins+additionalWins,fightDraws=team.fightDraws+additionalDraws;
  return {id:team.id,ref:team.ref,edition:this.edition,generation:this.generation,played:team.played,wins:team.wins,
   losses:team.played-team.wins-team.draws,draws:team.draws,fights,fightWins,fightDraws,
   fightShare:score(fightWins,fightDraws,fights),rounds,status:team.status,qualifierRank:team.qualifierRank,eliminatedRound:team.eliminatedRound??null,
   ...(this.settings.elo?{elo:this.#teamElo(team)}:{}),
   members:team.members.map(({id,name,type,gender,level})=>({id,name,type,gender,level}))};
 }

 teamRows(){
  const teams=this.settings.elo?this.meeting.teams:this.teams;
  return teams.map(team=>this.#teamRow(team,true));
 }

 teamCard(ref){
  const teams=this.settings.elo?this.meeting.teams:this.teams;
  const active=teams.find(team=>team.ref===ref);
  if(active)return this.#teamRow(active,true);
  for(const meeting of this.recentMeetings){
   const row=meeting.lineups.find(team=>team.ref===ref);
   if(!row)continue;
   const result=this.tournamentHistory.find(event=>event.edition===row.edition)?.teams.find(team=>team.ref===ref);
   return {...row,...result};
  }
  return null;
 }

 snapshot({archive=true}={}){
  const tracked=Object.fromEntries(savedFields.map(key=>[key,this[key]]));
  return structuredClone({version:2,settings:this.settings,seed:this.seed,rngState:this.random.rngState,...tracked,
   roster:this.roster.map(actor=>({id:actor.id,profile:fighterProfile(actor)})),statistics:[...this.statistics],
   teams:this.teams.map(packTeam),pairs:this.pairs.map(pair=>pair.map(team=>team.ref)),
   meeting:{...this.meeting,teams:this.meeting.teams.map(packTeam)},battle:this.battle,arena:snapshotTournamentArena(this.arena),
   ...(archive?{eliminations:this.eliminations}:{})});
 }

 static restore(data,eliminations=data?.eliminations??[]){
  if(![1,2].includes(data?.version)||!Array.isArray(data.roster)||!data.arena||!data.meeting||!Array.isArray(eliminations)){
   throw Error(localize("tournament-simulator.the-tournament-save-is-corrupted-or"));
  }
  return new TournamentSimulator(data.settings,{seed:data.seed,saved:{...data,eliminations}});
 }

 #restore(saved){
  const state=structuredClone(saved);
  for(const key of savedFields)this[key]=state[key];
  if(state.version===1){
   this.roundNumber=this.stage==='qualification'?1:0;
   this.qualificationSlots=this.stage==='qualification'&&state.teams.length>4?Math.ceil(state.teams.length/2):state.teams.length;
   this.previousBye=null;
  }
  this.random.rngState=state.rngState;
  this.eliminations=state.eliminations;
  this.archivedById=new Map(this.eliminations.flatMap(batch=>batch.fighters.map(fighter=>[fighter.id,fighter])));
  this.roster=state.roster.map(({id,profile})=>makeTournamentFighter(profile,Number(id.slice(8))));
  const actors=new Map(this.roster.map(actor=>[actor.id,actor]));
  const unpackTeam=team=>({...team,members:team.members.map(id=>actors.get(id))});
  this.statistics=new Map(state.statistics);
  this.teams=this.settings.elo?[]:state.teams.map(unpackTeam);
  const teams=new Map(this.teams.map(team=>[team.ref,team]));
  this.pairs=state.pairs.map(pair=>pair.map(ref=>teams.get(ref)));
  this.meeting={...state.meeting,teams:state.meeting.teams.map(team=>teams.get(team.ref)??unpackTeam(team))};
  this.battle=state.battle;
  this.combatWorld.allActors=this.roster;
  this.combatWorld.tournament={matchSeed:state.arena.rngState||1};
  this.arena=createTournamentArena(this.combatWorld,this.battle,state.arena,{standalone:true,assist:this.settings.focus==='assist'});
 }

 exportResults(){
  return {format:'ashenford-tournament-results',formatVersion:1,gameVersion:TOURNAMENT_SIM_VERSION,seed:this.seed,
   settings:{...this.settings},source:this.source,edition:this.edition,generation:this.generation,completedFights:this.completedFights,
   completedMeetings:this.completedMeetings,elapsed:this.elapsed,lastChampion:this.lastChampion,
   fighters:this.fighterRows(),teams:this.teamRows(),lastEliminated:this.lastEliminated,eliminations:this.eliminations,
   tournamentHistory:this.tournamentHistory,recentMeetings:this.recentMeetings,roster:exportFighterRoster(this.roster)};
 }
}
