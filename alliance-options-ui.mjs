import{t}from'./language/index.mjs';
import{allianceClanOptions,alliancePlayerControl,canManageAllianceOptions}from'./alliances.mjs';
export function allianceOptionsMarkup(sim){
 const options={playerControl:alliancePlayerControl(sim),...allianceClanOptions(sim)},editable=canManageAllianceOptions(sim);
 const hint=sim.worldSettings?.alliances&&sim.alliances?.clans[sim.player.clanId]?
  'alliance-options.permission':'alliance-options.unavailable';
 return '<fieldset class="alliance-options"><legend>'+t('alliance-options.world-title')+'</legend>'+
  '<label class="alliance-option"><input type="checkbox" data-dominant-alliances'+(sim.worldSettings?.longAlliances?' checked':'')+(sim.worldSettings?.alliances?'':' disabled')+'><span><strong>'+t('index.dominant-alliances')+'</strong><small>'+t('alliance-options.dominant-hint')+'</small></span></label></fieldset>'+
  '<fieldset class="alliance-options"><legend>'+t('alliance-options.title')+'</legend>'+
  Object.keys(options).map(key=>'<label class="alliance-option"><input type="checkbox" data-alliance-option="'+key+'" data-alliance-clan="'+(sim.player.clanId??'')+'"'+
   (options[key]?' checked':'')+(editable?'':' disabled')+'><span><strong>'+t('alliance-options.'+key)+'</strong><small>'+t('alliance-options.'+key+'-hint')+'</small></span></label>').join('')+
  '<p class="alliance-options-note">'+t(hint)+'</p></fieldset>';
}
