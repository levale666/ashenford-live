import{localeTag}from'./language/index.mjs';
import{t as localize}from'./language/index.mjs';
import{LATE_EVENTS,lateEvent,lateEventMap}from'./late-event-policy.mjs';
import{ITEMS,MOB_TYPES}from'./rules.mjs';
import{bossDamageGroups}from'./alliances.mjs';
import{escapeHtml as esc,effectTime}from'./ui-presentation.mjs';
import{worldCycleMarkup}from'./world-cycle-ui.mjs';
import{worldCycleState}from'./world-cycle.mjs';

const names={
 eggs:localize("late-event-ui.golden-egg-clutch"),goldStag:localize("late-event-ui.golden-stag-beetle"),
 shadowWave:localize("late-event-ui.shadow-antechamber"),lastClan:localize("late-event-ui.throne-of-shadows-clan-battle"),shadowKing:localize("clan-ledger-ui.king-s-shadow"),ellie:localize("clan-ledger-ui.ellie-sue")
};
const amounts=new Intl.NumberFormat(localeTag(),{maximumFractionDigits:0});
const rules={
 gold:localize("late-event-ui.the-clutch-is-open-for-10"),
 shadow:localize("late-event-ui.after-100-guards-are-cleared-living"),
 ellie:localize("late-event-ui.the-city-of-exiles-becomes-a")
};

export function lateAlert(sim){
 const e=lateEvent(sim),result=sim.lateEvents.lastResult;
 if(e){
  const label=e.phase==='eggs'?names.eggs+' · '+effectTime(e.eggEndsAt-sim.time):
   e.phase==='shadowWave'?names.shadowWave+' · '+e.remaining+(" " + localize("app.targets")):names[e.phase];
  return e.phase==='eggs'?{label,style:'ghosts',detail:(localize("late-event-ui.beetles") + " ")+e.kills}:{label,style:'active'};
 }
 if(result&&sim.time-result.at<120){
  const spec=LATE_EVENTS.find(s=>s.id===result.kind);
  return {label:spec.name+(result.reward?(" " + localize("late-event-ui.reward")):(" " + localize("late-event-ui.complete"))),style:result.reward?'reward':'waiting'};
 }
 return null;
}

export function lateEventsOverviewMarkup(sim,{button}){
 const result=sim.lateEvents.lastResult;
 let html=worldCycleMarkup(sim);
 if(result){
  const spec=LATE_EVENTS.find(s=>s.id===result.kind);
  if(spec)html+='<div class="toolbar">'+button(spec.name+' · '+localize('late-event-ui.view-result'),'lateEvent',spec.id)+'</div>';
 }
 return html;
}

export function lateEventMarkup(sim,{button,bossMeter,routeReason},kind=lateEvent(sim)?.kind||sim.lateEvents.lastResult?.kind){
 const state=sim.lateEvents,e=lateEvent(sim)?.kind===kind?lateEvent(sim):null,result=state.lastResult?.kind===kind?state.lastResult:null;
 let html='';
 if(e){
  const spec=LATE_EVENTS.find(s=>s.id===e.kind),map=lateEventMap(e),terrain=sim.terrains[map];
  const boss=sim.allMobs.find(m=>m.mapId===map&&m.alive&&MOB_TYPES[m.type].boss);
  html+=boss?bossMeter(boss,e.damage):'<h3>'+esc(names[e.phase])+'</h3>';
  html+='<p class="notification">'+esc(terrain.name)+' · '+(terrain.pvp?'PvP':'PvE')+
   (" " + localize("late-event-ui.until-spiders-start") + " ")+effectTime(sim.spiderEvent.nextAt-sim.time)+'</p>';
  if(e.phase==='eggs')html+=("<p>" + localize("late-event-ui.until-the-stag-beetle-appears") + " ")+effectTime(e.eggEndsAt-sim.time)+("<br>" + localize("late-event-ui.beetles-killed") + " ")+esc(e.kills)+
   (" " + localize("late-event-ui.per-egg") + " ")+amounts.format(600*e.kills)+' ◉</p>';
  if(e.phase==='shadowWave')html+=("<p>" + localize("late-event-ui.guards-remaining") + " ")+esc(e.remaining)+' / 100</p>';
  if(e.roster){
   const fighters=sim.allActors.filter(a=>a.mapId===map&&a.alive&&!a.journey);
   html+=("<h3>" + localize("late-event-ui.clans-in-the-arena") + "</h3><div class=\"event-clans\">")+e.roster.map(c=>{
    const count=fighters.filter(a=>a.clanId===c.clanId).length;
    return '<div class="event-clan-row"><span class="clan-place">'+esc(c.rank)+'</span><div><strong>'+esc(c.name)+("</strong><span>" + localize("late-event-ui.alive") + " ")+count+'</span></div></div>';
   }).join('')+'</div>';
   const witness=fighters.find(a=>!a.isPlayer);
   if(witness)html+='<p>'+button(localize("late-event-ui.spectate-battle"),'observe',witness.id)+'</p>';
  }else if(sim.player.mapId!==map){
   const reason=routeReason(map);
   html+='<p>'+button(localize("app.travel-to-area"),'route',map,!!reason,reason)+'</p>';
  }
  if(e.kind==='ellie')html+=damageTable(bossDamageGroups(sim,e.damage));
  else if(Object.keys(e.damage).length)html+=damageTable(Object.entries(e.damage).map(([id,damage])=>({name:sim.clans.find(c=>c.id===Number(id))?.name||(localize("app.clan") + " ")+id,damage})));
  const allianceRule=e.kind==='ellie'&&sim.worldSettings.alliances&&sim.alliances?(" " + localize("late-event-ui.damage-is-added-up-by-alliance")):'';
  html+='<p>'+esc(rules[e.kind]+allianceRule)+("</p><p><strong>" + localize("late-event-ui.reward-2") + "</strong> · ")+esc(ITEMS[spec.reward].name)+'</p>';
 }
 if(result){
  const spec=LATE_EVENTS.find(s=>s.id===result.kind);
  html+=("<h3>" + localize("late-event-ui.latest-result") + " ")+esc(spec.name)+'</h3>';
  if(result.reason==='timeout')html+=("<p>" + localize("late-event-ui.the-event-ended-when-the-spider") + "</p>");
  else if(result.reason==='eliminated')html+=("<p>" + localize("late-event-ui.no-fighters-remain-in-the-throne") + "</p>");
  else if(result.clanId){
   html+='<p>'+button(result.clanName,'eventClan',result.clanId)+' · '+esc(ITEMS[result.reward].name)+
    (result.recipientId?' → '+button(result.recipientName,'inspect',result.recipientId):(" " + localize("late-event-ui.in-clan-storage")))+'</p>';
  }else html+=("<p>" + localize("late-event-ui.boss-defeated-no-clan-reward-was") + "</p>");
  if(result.bossMaxHp)html+=("<p>" + localize("late-event-ui.boss-max-hp") + " ")+amounts.format(result.bossMaxHp)+'</p>';
  html+=damageTable(result.scores);
 }
 return html||'<p class="notification">'+esc(localize('late-event-ui.not-open'))+'</p>';
}

function damageTable(rows){
 if(!rows.length)return '';
 return ("<h3>" + localize("late-event-ui.damage-to-boss") + "</h3><div class=\"event-clans\">")+[...rows].sort((a,b)=>b.damage-a.damage)
  .map((row,index)=>'<div class="event-clan-row"><span class="clan-place">'+(index+1)+
   '</span><div><strong>'+esc(row.name)+'</strong><span>'+amounts.format(row.damage)+(" " + localize("app.damage") + "</span></div></div>")).join('')+'</div>';
}

export function lateEventPanelState(sim){
 const state=sim.lateEvents,e=lateEvent(sim),map=e&&lateEventMap(e);
 const boss=map&&sim.allMobs.find(m=>m.alive&&m.mapId===map&&MOB_TYPES[m.type].boss);
 const fighters=e?.roster&&sim.allActors.filter(a=>a.alive&&a.mapId===map&&!a.journey);
 return [state.completedTournaments,state.nextEvent,state.lastResult,e?.phase,e?.kills,e?.remaining,e?.damage,boss?.hp,
  fighters?.map(a=>[a.id,a.clanId]),sim.player.mapId,sim.player.ellieLockUntil,Math.floor(sim.time),worldCycleState(sim)];
}
