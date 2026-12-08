import{t,localeTag}from'./language/index.mjs';
import{CLASSES,ITEMS,SLOTS}from'./rules.mjs';
import{actorDisplayName}from'./hero-appearance.mjs';
import{escapeHtml as esc}from'./ui-presentation.mjs';

export function clanClassChangeMarkup(actor,type,quote,button){
 const money=n=>Number(n||0).toLocaleString(localeTag())+' ◉';
 let html='<section class="class-change-offer"><p><strong>'+esc(actorDisplayName(actor))+'</strong></p><label>'+esc(t('class-change.choose-class'))+' <select data-clan-class><option value="">—</option>'+Object.keys(CLASSES).map(id=>'<option value="'+id+'" '+(id===type?'selected ':'')+(id===actor.type?'disabled':'')+'>'+esc(t(['class-change','class-'+id].join('.')))+'</option>').join('')+'</select></label>';
 if(type){
  html+='<ul class="class-change-gear">'+quote.gear.map(g=>'<li>'+esc(SLOTS[g.slot])+': '+esc(ITEMS[g.id].name)+' · +'+g.limit+'</li>').join('')+'</ul><dl class="recruitment-offer">'+
   [[t('class-change.gear'),quote.gearCost],[t('class-change.skills'),quote.skillCost],[t('class-change.enchant-budget'),quote.enchantBudget],[t('class-change.total'),quote.cost],[t('app.clan-bank'),quote.bankContribution]].map(([label,n])=>'<div><dt>'+esc(label)+'</dt><dd>'+money(n)+'</dd></div>').join('')+'</dl>';
  if(quote.playerContribution>0)html+='<p class="class-change-personal" role="alert">'+esc(t('class-change.personal-warning',{amount:money(quote.playerContribution)}))+'</p>';
  html+='<p>'+esc(t('class-change.rules'))+'</p><p>'+esc(t('class-change.enchant-note'))+'</p>';
  if(quote.reason)html+='<p class="notification" role="alert">'+esc(quote.reason)+'</p>';
  html+='<div class="toolbar">'+button(t('class-change.confirm',{amount:money(quote.cost)}),'clanActionConfirm',actor.id,!!quote.reason,quote.reason)+button(t('class-change.refresh'),'clanActionRefresh')+'</div>';
 }
 return html+'<div class="toolbar">'+button(t('app.cancel'),'clanActionCancel')+'</div></section>';
}
