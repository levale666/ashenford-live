import{t}from'./language/index.mjs';
import{worldCycle}from'./world-cycle.mjs';
import{ITEMS}from'./rules.mjs';
import{itemIcon,icon}from'./icons.mjs';
import{escapeHtml as esc,effectTime}from'./ui-presentation.mjs';

const bossName=id=>t('cycle.'+id);
const prizeName=cycle=>t(cycle.route.prizes[0]==='lightRing'?'cycle.ring':'cycle.earring');
const openButton=()=>'<button class="cycle-open" type="button" data-do="worldTab" data-value="events">'+esc(t('cycle.open'))+' <span aria-hidden="true">→</span></button>';

export function worldCycleBeacon(sim){
 const cycle=worldCycle(sim);
 return '<button type="button" data-event="cycle" class="event-strip cycle-beacon'+(cycle.active?' is-active':'')+'" title="'+esc(t('cycle.open'))+'">'+
  '<span class="cycle-beacon-eyebrow">'+esc(t('cycle.hud',{number:cycle.epoch}))+' <span aria-hidden="true">↗</span></span>'+
  '<strong>'+esc(bossName(cycle.target.id))+'</strong><span class="cycle-beacon-count">'+esc(cycle.active?t('cycle.active'):t('cycle.pair-progress',{count:cycle.target.tournaments}))+'</span></button>';
}

export function tournamentNextText(sim){
 const tournament=sim.tournament||{};
 if(tournament.phase==='finished'&&(tournament.winner==null||tournament.runnerUp==null))return t('cycle.after-cancel');
 const cycle=worldCycle(sim);
 return cycle.active?t('cycle.after-pair',{boss:bossName(cycle.target.id)}):
  t(cycle.remaining===1?'cycle.after-one':'cycle.after-two',{boss:bossName(cycle.target.id),prize:prizeName(cycle)});
}

export function tournamentNextMarkup(sim){
 return '<aside class="cycle-next"><span class="cycle-eyebrow">'+esc(t('cycle.title'))+'</span><p>'+esc(tournamentNextText(sim))+'</p>'+openButton()+'</aside>';
}

function routeMarkup(sim,cycle){
 const route=cycle.route;
 const status=index=>index<route.index?'done':index===route.index?'current':'future';
 const mark=value=>'<span class="cycle-condition'+(value?' is-done':'')+'"><span aria-hidden="true">'+(value?'✓':'○')+'</span> ';
 const stages=[
  {name:t('cycle.first-lich'),detail:'<p>'+esc(t('cycle.first-lich-detail'))+'</p>'},
  {name:t('cycle.castle-lich'),detail:mark(route.castleCleared)+esc(t('cycle.castle-check'))+'</span>'+mark(route.newLichDone)+esc(t('cycle.lich-check'))+'</span>'},
  {name:t('cycle.queen'),detail:'<p>'+esc(ITEMS.villainEarring.name)+'</p>'},
  {name:t('cycle.tournament'),detail:'<p>'+esc(prizeName(cycle))+' · T2 / T1</p>'}
 ];
 const live=cycle.now==='waiting'?t('cycle.now-waiting',{time:effectTime((sim.spiderEvent?.nextAt||sim.time)-sim.time)}):t('cycle.now-'+cycle.now);
 return '<details class="cycle-route" data-disclosure="world-cycle-route"'+(!cycle.active?' open':'')+'><summary>'+esc(t('cycle.route-title',{number:route.tournamentNumber}))+
  '<span>'+esc(prizeName(cycle))+'</span></summary><p class="cycle-live">'+esc(t('cycle.now',{event:live}))+'</p>'+
  '<ol class="cycle-route-steps">'+stages.map((stage,index)=>'<li data-status="'+status(index)+'"'+(index===route.index?' aria-current="step"':'')+'>'+
   '<span class="cycle-step-number" aria-hidden="true">'+(status(index)==='done'?'✓':index+1)+'</span><div><strong>'+esc(stage.name)+'</strong><span class="cycle-step-status">'+esc(t(index<route.index?'cycle.done':index===route.index?'cycle.in-progress':'cycle.locked'))+'</span>'+stage.detail+'</div></li>').join('')+'</ol>'+
  '<p class="cycle-gate">'+esc(t('cycle.gate-'+route.gate))+'</p><p class="cycle-route-note">'+esc(t('cycle.route-hint'))+'</p></details>';
}

export function worldCycleMarkup(sim){
 const cycle=worldCycle(sim);
 return '<section class="world-cycle" aria-labelledby="worldCycleTitle"><header class="cycle-heading"><div><span class="cycle-eyebrow">'+esc(t('cycle.epoch',{number:cycle.epoch}))+'</span><h3 id="worldCycleTitle">'+esc(t('cycle.title'))+'</h3></div><span class="cycle-scale">'+esc(t('cycle.scale'))+'</span></header>'+
  '<p class="cycle-intro">'+esc(t('cycle.intro'))+'</p><div class="cycle-total"><span>'+esc(t('cycle.progress',{count:cycle.within}))+'</span><progress value="'+cycle.within+'" max="6" aria-label="'+esc(t('cycle.progress',{count:cycle.within}))+'"></progress></div>'+
  '<ol class="cycle-chapters">'+cycle.chapters.map(chapter=>{
   const label=chapter.reason==='defeated'?'defeated':chapter.reason==='timeout'?'timeout':chapter.reason==='eliminated'?'eliminated':chapter.status;
   return '<li class="cycle-chapter" data-chapter="'+chapter.id+'" data-status="'+chapter.status+'"'+(['current','active'].includes(chapter.status)?' aria-current="step"':'')+'>'+
    '<div class="cycle-chapter-heading"><span class="cycle-eyebrow">'+esc(t('cycle.chapter',{number:chapter.index+1}))+'</span><span class="cycle-badge">'+esc(t('cycle.'+label))+'</span></div>'+
    '<div class="cycle-boss">'+icon(['web','immortal','swords'][chapter.index])+'<h4>'+esc(bossName(chapter.id))+'</h4></div>'+
    '<div class="cycle-tournament-pair">'+[0,1].map(index=>'<span class="'+(index<chapter.tournaments?'is-done':'')+'"><span aria-hidden="true">'+(index<chapter.tournaments?'✓':'○')+'</span> '+esc(t('cycle.tournament-slot',{number:index+1}))+'</span>').join('')+'</div>'+
    '<span class="cycle-pair-count">'+esc(t('cycle.pair-progress',{count:chapter.tournaments}))+'</span><div class="cycle-boss-prize">'+itemIcon(ITEMS[chapter.reward])+'<span><small>'+esc(t('cycle.reward'))+'</small>'+esc(ITEMS[chapter.reward].name)+'</span></div>'+
    (chapter.status==='active'?'<p><button type="button" data-do="lateEvent" data-value="'+chapter.id+'">'+esc(t('late-event-ui.open-event'))+' →</button></p>':'')+'</li>';
  }).join('')+'</ol><p class="cycle-loot-note">'+esc(t('cycle.pair-loot'))+'</p>'+routeMarkup(sim,cycle)+'<p class="cycle-repeat">'+esc(t('cycle.continues'))+'</p></section>';
}
