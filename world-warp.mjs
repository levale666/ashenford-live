import{t as localize}from'./language/index.mjs';
import{MAPS}from'./world.mjs';
import{lateForcedMap}from'./late-event-policy.mjs';
import{tournamentLocked}from'./tournament-rules.mjs';
import{populationUsed}from'./world-survival.mjs';
export const WARP_STEP=1/60;
const WARP_WINDOW=.25;
const bossPhases={start:localize("world-warp.spawn"),end:localize("world-warp.kill")};
export const WARP_CHECKPOINTS={
 population:{name:localize("world-warp.maximum-population")},
 spider:{name:localize("rules.spider"),phases:bossPhases},
 lich:{name:localize("app.lich"),phases:bossPhases},
 queen:{name:localize("world-warp.dark-queen"),phases:bossPhases},
 gold:{name:localize("late-event-policy.golden-beetle"),phases:bossPhases},
 shadow:{name:localize("clan-ledger-ui.king-s-shadow"),phases:bossPhases},
 ellie:{name:localize("clan-ledger-ui.ellie-sue"),phases:bossPhases},
 tournament:{name:localize("tournament-history-ui.tournament"),phases:{start:localize("world-warp.start"),end:localize("world-warp.end")}},
 tier1:{name:localize("world-warp.full-tier-1-cycle"),hint:localize("world-warp.after-even-numbered-tournament-rewards")},
 tier2:{name:localize("world-warp.full-tier-2-cycle"),phases:bossPhases}
};
const eventCheckpoints={
 spiderBossSpawn:['spider','start'],spiderEventEnd:['spider','end'],
 cryptBossSpawn:['lich','start'],cryptEventEnd:['lich','end'],
 castleBossSpawn:['queen','start'],castleEventEnd:['queen','end'],
 tournamentStart:['tournament','start']
};
export function normalizeWarpCheckpoints(saved){
 return Object.fromEntries(Object.entries(WARP_CHECKPOINTS).map(([id,spec])=>
  [id,{enabled:saved?.[id]?.enabled===true,phase:spec.phases?(saved?.[id]?.phase==='end'?'end':'start'):null}]));
}
const atPopulationLimit=sim=>populationUsed(sim)>=sim.worldSettings.maxPopulation;

function checkpointsForEvent(event){
 if(Object.hasOwn(eventCheckpoints,event.type))return [eventCheckpoints[event.type]];
 if(event.type==='lateBossSpawn'||event.type==='lateEventEnd'&&event.result?.reason==='defeated'){
  const spawning=event.type==='lateBossSpawn',id=spawning?event.event?.kind:event.result.kind,phase=spawning?'start':'end';
  return id==='ellie'?[[id,phase],['tier2',phase]]:[[id,phase]];
 }
 if(event.type==='tournamentEnd'&&event.winner!=null&&event.runnerUp!=null){
  const result=[['tournament','end']];
  if(event.cycle%2===0&&event.rewards?.length===2)result.unshift(['tier1',null]);
  return result;
 }
 return null;
}
export function warpStartReason(sim){
 if(!sim.player.alive)return localize("world-warp.your-hero-must-be-alive");
 if(!MAPS[sim.player.mapId]?.city||sim.player.journey)return localize("world-warp.return-to-town-before-fast-forwarding");
 return tournamentLocked(sim)?localize("world-warp.wait-for-the-tournament-bouts-to"):'';
}
export class WorldWarp{
 constructor(sim,{clock=()=>performance.now(),budgetMs=12,maxSteps=300,checkpoints}={}){
  this.sim=sim;this.clock=clock;this.budgetMs=budgetMs;this.maxSteps=maxSteps;this.active=false;this.speed=10;
  this.setCheckpoints(checkpoints);
 }
 setCheckpoints(checkpoints){
  this.checkpoints=normalizeWarpCheckpoints(checkpoints);
  this.watchEvents=Object.entries(this.checkpoints).some(([id,settings])=>id!=='population'&&settings.enabled);
 }
 setSpeed(value){
  this.speed=Math.max(1,Math.min(100,Math.round(Number(value)||1)));
  return this.speed;
 }
 start(speed=10){const reason=warpStartReason(this.sim);if(reason)return{ok:false,reason};if(this.active)return{ok:false,reason:localize("world-warp.fast-forward-is-already-running")};
  const a=this.sim.player;this.previous={paused:this.sim.paused,auto:a.auto,autonomous:a.autonomous,goldReturnRun:a.lastGoldReturnRun};const home=MAPS[a.mapId].home,p=this.sim.terrains[a.mapId].nearest(home.x,home.y);a.x=p.x;a.y=p.y;a.portalCD=3;a.auto=false;a.autonomous=false;a.path=[];a.target=null;a.manualTarget=null;a.destination=null;a.returnCast=null;a.queuedSkill=null;a.selfDefense=null;a.clash=null;a.resting=false;a.restReason='';
  this.sim.observedId=null;this.sim.paused=false;this.setSpeed(speed);this.active=true;this.steps=0;this.elapsed=0;
  this.populationAtLimit=atPopulationLimit(this.sim);this.checkpoint=null;this.sim.drainEvents();
  this.startedAt=this.clock();this.resetClock(this.startedAt);return{ok:true};
 }
 resetClock(now=this.clock()){
  this.lastAt=this.meterAt=now;
  this.meterSteps=this.steps;
  this.debt=this.achieved=0;
 }
 pump(now=this.clock()){
  if(!this.active)return 0;
  if(!MAPS[this.sim.player.mapId]?.city&&!lateForcedMap(this.sim,this.sim.player.mapId))throw Error(localize("world-warp.your-hero-left-town-fast-forward"));
  const delta=Math.max(0,Math.min(WARP_WINDOW,(now-this.lastAt)/1000));
  this.lastAt=Math.max(this.lastAt,now);
  this.debt=Math.min(this.debt+delta*this.speed,this.speed*WARP_WINDOW);
  const until=this.clock()+this.budgetMs;
  let n=0;
  while(!this.sim.paused&&this.debt+1e-9>=WARP_STEP&&n<this.maxSteps&&this.clock()<until){
   this.sim.update(WARP_STEP);
   this.#checkForPause(this.sim.drainEvents());
   this.debt=Math.max(0,this.debt-WARP_STEP);
   this.steps++;n++;
  }
  this.elapsed=this.steps*WARP_STEP;const interval=(now-this.meterAt)/1000;if(interval>=.5){this.achieved=(this.steps-this.meterSteps)*WARP_STEP/interval;this.meterAt=now;this.meterSteps=this.steps;}return n;
 }
 #checkForPause(events){
  const atLimit=atPopulationLimit(this.sim);
  let hit=this.checkpoints.population.enabled&&!this.populationAtLimit&&atLimit?{id:'population',phase:null}:null;
  this.populationAtLimit=atLimit;
  if(this.watchEvents)for(const event of events){
   if(hit)break;
   const candidates=checkpointsForEvent(event);
   if(!candidates)continue;
   for(const [id,phase] of candidates){
    if(this.checkpoints[id]?.enabled&&this.checkpoints[id].phase===phase){hit={id,phase};break;}
   }
  }
  if(hit){this.checkpoint=hit;this.sim.paused=true;}
 }
 snapshot(){
  const snapshot=this.sim.snapshot();
  if(this.active){
   const player=snapshot.actors.find(a=>a.id===this.sim.player.id);
   snapshot.paused=this.sim.paused||this.previous.paused;
   this.#restoreHeroControl(player);
  }
  return snapshot;
 }
 #restoreHeroControl(a){
  const resume=a.alive&&a.lastGoldReturnRun===this.previous.goldReturnRun;
  a.auto=this.previous.auto&&resume;
  a.autonomous=this.previous.autonomous&&resume;
 }
 stop(){if(!this.active)return false;this.active=false;this.sim.paused=this.sim.paused||this.previous.paused;this.#restoreHeroControl(this.sim.player);return true;}
}
