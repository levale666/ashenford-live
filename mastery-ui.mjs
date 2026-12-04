import{t,localeTag}from'./language/index.mjs';
import{MASTERY_PATHS,MASTERY_RANKS,masteryAvailable}from'./mastery-catalog.mjs';
import{masteryRank,masteryValue,masteryDone,masteryUpdates}from'./mastery.mjs';
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const masteryRankLabel=rank=>rank?['I','II','III','IV','V'][rank-1]+' · '+t('mastery.rank.'+MASTERY_RANKS[rank-1]):t('mastery.unranked');
function conditionLabel(condition){
 const values=Object.fromEntries(Object.entries(condition.values||{}).map(([key,n])=>[key,typeof n==='number'?n.toLocaleString(localeTag()):n]));
 return t('mastery.condition.'+condition.label,values);
}
function conditions(state,list){
 return '<ul class="mastery-conditions">'+list.map(c=>{
  const done=masteryDone(state,c),value=Math.min(c.target,masteryValue(state,c));
  const label=conditionLabel(c);
  const progress=c.target>1?'<span class="mastery-count">'+value.toLocaleString(localeTag())+' / '+c.target.toLocaleString(localeTag())+'</span>':'';
  return '<li class="'+(done?'is-done':'is-pending')+'"><span aria-hidden="true">'+(done?'✓':'○')+'</span><span>'+esc(label)+'</span>'+progress+'</li>';
 }).join('')+'</ul>';
}
export function masteryCompletion(state,path){
 const conditions=path.ranks.flat(),rank=masteryRank(state,path);
 const ratio=conditions.reduce((sum,c)=>sum+Math.min(1,Math.max(0,masteryValue(state,c)/c.target)),0)/conditions.length;
 return{rank,ratio,complete:rank===path.ranks.length};
}
export function orderedMasteryPaths(state){
 return MASTERY_PATHS.map((path,index)=>({path,index,...masteryCompletion(state,path)})).sort((a,b)=>Number(a.complete)-Number(b.complete)||a.ratio-b.ratio||a.index-b.index);
}
export function masteryMarkup(sim,{openPaths=[]}={}){
 const state=sim.mastery;
 const legend=MASTERY_RANKS.map((id,i)=>'<span class="mastery-rank rank-'+(i+1)+'">'+esc(masteryRankLabel(i+1))+'</span>').join('');
 const updates=masteryUpdates(state);
 const recent=updates.length?'<section class="mastery-recent" aria-labelledby="masteryRecentTitle"><h2 id="masteryRecentTitle">'+esc(t('mastery.recent'))+'</h2><ul>'+updates.map(({id,path,condition})=>
  '<li data-mastery-new="'+esc(id)+'"><strong>'+esc(t('mastery.path.'+path.id))+'</strong><span><span aria-hidden="true">✓ </span>'+esc(conditionLabel(condition))+'</span></li>').join('')+'</ul></section>':'';
 return recent+'<div class="mastery-legend">'+legend+'</div><div class="mastery-paths">'+orderedMasteryPaths(state).map(({path,rank,ratio,complete})=>{
  const available=masteryAvailable(sim,path),pinned=state.pinned===path.id;
  return '<details class="mastery-path'+(complete?' is-complete':'')+'" data-mastery-path="'+path.id+'" data-disclosure="mastery-'+path.id+'"'+(openPaths.includes(path.id)?' open':'')+'><summary><strong>'+(complete?'<span class="mastery-complete-check" aria-hidden="true">✓ </span>':'')+esc(t('mastery.path.'+path.id))+'</strong><span class="mastery-summary-meta">'+(complete?'<span class="mastery-complete-label">'+esc(t('mastery.complete'))+'</span>':'<span class="mastery-progress">'+Math.floor(ratio*100)+'%</span>')+'<span class="mastery-rank rank-'+rank+'">'+esc(masteryRankLabel(rank))+'</span></span></summary>'+
   (available?'<div class="mastery-path-tools"><span>'+esc(t(rank===5?'mastery.complete':'mastery.next',{rank:masteryRankLabel(rank+1)}))+'</span><button type="button" data-do="masteryPin" data-value="'+path.id+'" aria-pressed="'+pinned+'">'+esc(t(pinned?'mastery.unpin':'mastery.pin'))+'</button></div>':'<p class="mastery-unavailable">'+esc(t('mastery.unavailable.'+path.requires))+'</p>')+
   '<div class="mastery-ranks">'+path.ranks.map((list,i)=>'<section class="mastery-rank-section'+(i<rank?' is-earned':'')+'"><h3>'+esc(masteryRankLabel(i+1))+'</h3>'+conditions(state,list)+'</section>').join('')+'</div></details>';
 }).join('')+'</div>';
}
export function masteryTracker(sim,path){
 const rank=masteryRank(sim.mastery,path);
 return {title:t('mastery.path.'+path.id),detail:rank===5?t('mastery.complete'):t('mastery.next',{rank:masteryRankLabel(rank+1)}),
  body:rank===5?'<p>'+esc(t('mastery.all-complete'))+'</p>':conditions(sim.mastery,path.ranks[rank]),
  actions:'<button type="button" data-mastery-action="menu">'+esc(t('mastery.title'))+'</button><button type="button" data-mastery-action="unpin">'+esc(t('mastery.unpin'))+'</button>'};
}
