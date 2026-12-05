import{LATE_EVENTS}from'./late-event-policy.mjs';
import{tournamentPrizeIds}from'./tournament-rules.mjs';

const tournamentPhases=new Set(['preparation','roster','countdown','fighting','interval']);
const count=value=>Number.isSafeInteger(value)&&value>=0?value:0;

// A read-only view of existing progress. No calendar, boss-count prediction or
// additional saved counters: repeated Spiders do not satisfy the Lich/Castle gates.
export function worldCycle(sim){
 const state=sim.lateEvents||{},event=state.event,completed=count(state.completedTournaments);
 const activeIndex=event?LATE_EVENTS.findIndex(spec=>spec.id===event.kind):-1;
 const epoch=Math.max(1,Math.floor(Math.max(0,completed-(activeIndex>=0?1:0))/6)+1);
 const base=(epoch-1)*6,within=Math.max(0,Math.min(6,completed-base));
 const nextIndex=Number.isInteger(state.nextEvent)&&state.nextEvent>=0&&state.nextEvent<LATE_EVENTS.length?state.nextEvent:Math.min(2,Math.floor(within/2));
 const targetIndex=activeIndex>=0?activeIndex:nextIndex;
 const chapters=LATE_EVENTS.map((spec,index)=>{
  const tournaments=Math.max(0,Math.min(2,within-index*2));
  const status=index===activeIndex?'active':index<targetIndex?'passed':index===targetIndex?'current':'future';
  const result=state.lastResult;
  const reason=status==='passed'&&result?.kind===spec.id&&result.run>base/2?result.reason:null;
  return {id:spec.id,reward:spec.reward,index,tournaments,status,reason};
 });
 const tournament=sim.tournament||{},tournamentActive=tournamentPhases.has(tournament.phase);
 const tournamentNumber=Math.max(1,count(tournament.cycle)+(tournamentActive?0:1));
 const castle=sim.castleEvent?.phase,crypt=sim.cryptEvent?.phase,spider=sim.spiderEvent?.phase;
 const firstLichDone=['wave','armed','boss'].includes(castle)||tournamentActive;
 const castleCleared=['armed','boss'].includes(castle)||tournamentActive;
 const newLichDone=castle==='boss'||tournamentActive;
 const routeIndex=tournamentActive?3:castle==='boss'?2:firstLichDone?1:0;
 const route={index:routeIndex,firstLichDone,castleCleared,newLichDone,tournamentActive,
  tournamentNumber,prizes:tournamentPrizeIds(tournamentNumber),
  gate:tournamentActive?'tournament':castle==='boss'?'queen':castleCleared?'new-lich':firstLichDone?'castle':
   ['wave','boss'].includes(crypt)?'lich':sim.ghostHunt?.active?'reflections':'spider'};
 let now=tournamentActive?'tournament':castle==='boss'?'queen':['wave','boss'].includes(crypt)?'lich':
  sim.ghostHunt?.active?'reflections':['wave','boss'].includes(spider)?'spider':firstLichDone&&!castleCleared?'castle':'waiting';
 if(tournament.phase==='preparation')now='preparation';
 return {epoch,completed,within,chapters,target:chapters[targetIndex],active:activeIndex>=0,
  remaining:activeIndex>=0?0:2-completed%2,route,now};
}

export function worldCycleState(sim){
 return [sim.lateEvents?.completedTournaments,sim.lateEvents?.nextEvent,sim.lateEvents?.run,
  sim.lateEvents?.event?.kind,sim.lateEvents?.event?.phase,sim.ghostHunt?.active,
  sim.spiderEvent?.phase,sim.spiderEvent?.nextAt,sim.cryptEvent?.phase,sim.castleEvent?.phase,
  sim.tournament?.phase,sim.tournament?.cycle,sim.tournament?.startsAt];
}
