import{t,localeTag}from'./language/index.mjs';
import{escapeHtml as esc}from'./ui-presentation.mjs';
import{actorDisplayName}from'./hero-appearance.mjs';
import{bardServiceOffer,bardNpcReason,heroBardRecoveryFraction}from'./bard-services.mjs';
export function bardServiceMarkup(sim,button){
 const hero=sim.player,reason=bardNpcReason(sim);
 let html='<p class="bard-services-intro">'+esc(t('bard-services.intro'))+'</p>'+
  '<label class="clan-upgrade-auto"><input type="checkbox" data-bard-auto-wind '+(hero.bardAutoWind?'checked ':'')+(reason?'disabled ':'')+'>'+esc(t('bard-services.automatic'))+'</label>';
 html+='<label class="clan-upgrade-auto"><input type="checkbox" data-bard-auto-recovery '+(hero.bardAutoRecovery?'checked ':'')+(reason?'disabled ':'')+'>'+esc(t('bard-services.auto-recovery'))+'</label>';
 if(hero.clanId&&hero.bardServices?.wind)html+='<p class="notification">'+esc(t('bard-services.queued',{rank:hero.bardServices.wind}))+'</p>';
 if(reason)html+='<p class="notification">'+esc(reason)+'</p>';
  const source='clan';
  html+='<h3>'+esc(t('bard-services.clan'))+'</h3><div class="clan-upgrade-list">';
  for(const id of ['wind','revival']){
   const offer=bardServiceOffer(sim,hero,id,source),blocked=reason||offer.reason;
   const detail=id==='wind'?t('bard-services.wind-description'):t('bard-services.revival-description',{percent:(offer.rank?heroBardRecoveryFraction(offer.rank)*100:0).toLocaleString(localeTag(),{maximumFractionDigits:1})});
   html+='<article class="clan-upgrade-card bard-service-card"><div><h4>'+esc(t('bard-services.'+id))+'</h4><p>'+esc(detail)+'</p><strong>'+esc(t('bard-services.rank'))+' '+(offer.rank||0)+'</strong>'+(offer.provider?'<p class="muted">'+esc(t('bard-services.provider'))+': '+esc(actorDisplayName(offer.provider))+'</p>':'')+'</div><div class="clan-upgrade-purchase"><span>'+(offer.cost||0).toLocaleString(localeTag())+' ◉</span>'+button(t(offer.cost===0&&offer.provider===hero?'bard-services.activate':'bard-services.buy'),'bardServiceBuy',id+':'+source,!!blocked,blocked)+'</div></article>';
  }
  html+='</div>';
 return html;
}
