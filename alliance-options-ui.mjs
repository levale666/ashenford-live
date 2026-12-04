import{t}from'./language/index.mjs';
import{allianceClanOptions,alliancePlayerControl,canManageAllianceOptions}from'./alliances.mjs';
export function allianceTabsMarkup(selected='overview'){
 return '<div class="category-tabs alliance-tabs">'+[['overview','alliance-options.overview'],['settings','alliance-options.settings']].map(([id,key])=>
  '<button type="button" data-do="allianceTab" data-value="'+id+'" aria-pressed="'+(selected===id)+'" class="'+(selected===id?'active':'')+'">'+t(key)+'</button>').join('')+'</div>';
}
export function allianceOptionsMarkup(sim){
 const options={playerControl:alliancePlayerControl(sim),...allianceClanOptions(sim)},editable=canManageAllianceOptions(sim);
 const hint=sim.worldSettings?.alliances&&sim.alliances?.clans[sim.player.clanId]?
  'alliance-options.permission':'alliance-options.unavailable';
 return '<fieldset class="alliance-options"><legend>'+t('alliance-options.settings')+'</legend>'+
  Object.keys(options).map(key=>'<label class="alliance-option"><input type="checkbox" data-alliance-option="'+key+'" data-alliance-clan="'+(sim.player.clanId??'')+'"'+
   (options[key]?' checked':'')+(editable?'':' disabled')+'><span><strong>'+t('alliance-options.'+key)+'</strong><small>'+t('alliance-options.'+key+'-hint')+'</small></span></label>').join('')+
  '<label class="alliance-option"><input type="checkbox" data-dominant-alliances'+(sim.worldSettings?.longAlliances?' checked':'')+(sim.worldSettings?.alliances?'':' disabled')+'><span><strong>'+t('index.dominant-alliances')+'</strong><small>'+t('alliance-options.dominant-hint')+'</small></span></label>'+
  '<p class="alliance-options-note">'+t(hint)+'</p></fieldset>';
}
