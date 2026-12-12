import{t,localeTag}from'./language/index.mjs';
import{escapeHtml as esc}from'./ui-presentation.mjs';
import{icon}from'./icons.mjs';
import{CLAN_ENHANCEMENTS,clanEnhancementRank,dungeonEnemyReduction,automaticClanEnhancements,clanEnhancementOffer,canManageClanEnhancements}from'./clan-enhancements.mjs';

const icons={heroSong:'swords',supportSongs:'wind',fewerEnemies:'opening',dungeonRewards:'coins',weakerEnemies:'weaken',clericDuration:'shield',mageDuration:'mental',deployment:'flag',skipRoom:'wind'};
export function clanEnhancementDescription(clan,id){
 const rank=clanEnhancementRank(clan,id);
 return t('clan-enhancements.'+id+'.description',{rank,seconds:5*rank,rooms:[1,2,3,4,5].map(room=>'−'+dungeonEnemyReduction(clan,room)).join(' / '),xp:10*rank,coins:5*rank,hp:4*rank,attack:2*rank,defense:rank});
}
export function clanEnhancementMarkup(sim,clan,button,source='bank'){
 const automatic=automaticClanEnhancements(clan),manage=canManageClanEnhancements(sim,clan);
 let html='<div class="clan-upgrade-bank">'+esc(t('clan-enhancements.bank'))+' <strong>'+Math.floor(clan.bank||0).toLocaleString(localeTag())+' ◉</strong></div>'+
  '<label class="clan-upgrade-auto"><input type="checkbox" data-clan-enhancement-auto="'+esc(clan.id)+'" '+(automatic?'checked ':'')+(!manage?'disabled ':'')+'>'+esc(t('clan-enhancements.automatic'))+'</label>'+
  '<p class="muted">'+esc(t('clan-enhancements.schedule'))+'</p>'+(manage?'':'<p class="notification">'+esc(t('clan-enhancements.read-only'))+'</p>');
 if(manage)html+='<label class="clan-upgrade-source">'+esc(t('clan-enhancements.payment-source'))+' <select data-clan-enhancement-source><option value="bank"'+(source==='bank'?' selected':'')+'>'+esc(t('clan-enhancements.source-bank'))+'</option><option value="player"'+(source==='player'?' selected':'')+'>'+esc(t('clan-enhancements.source-player'))+'</option></select> <strong>'+Math.floor(source==='player'?sim.player.coins:clan.bank||0).toLocaleString(localeTag())+' ◉</strong></label>';
 for(const trained of [true,false]){
  const ids=Object.keys(CLAN_ENHANCEMENTS).filter(id=>!!clanEnhancementRank(clan,id)===trained).sort((a,b)=>clanEnhancementRank(clan,b)-clanEnhancementRank(clan,a));
  if(!ids.length)continue;
  html+='<h3>'+esc(t(trained?'clan-enhancements.trained':'clan-enhancements.untrained'))+'</h3><div class="clan-upgrade-list">';
  for(const id of ids){
   const {rank,cost,reason}=clanEnhancementOffer(sim,clan,id,{source}),cap=CLAN_ENHANCEMENTS[id].cap;
   html+='<article class="clan-upgrade-card"><span class="clan-upgrade-icon" aria-hidden="true">'+icon(icons[id])+'</span><div><h4>'+esc(t('clan-enhancements.'+id+'.name'))+'</h4><p>'+esc(clanEnhancementDescription(clan,id))+'</p><strong>'+rank+' / '+(Number.isFinite(cap)?cap:esc(t('clan-enhancements.unlimited')))+'</strong></div><div class="clan-upgrade-purchase">'+
    (rank<cap?'<span>'+cost.toLocaleString(localeTag())+' ◉</span>':'')+button(t('clan-enhancements.buy'),'clanEnhancementBuy',clan.id+':'+id,!!reason,reason)+'</div></article>';
  }
  html+='</div>';
 }
 return html;
}
