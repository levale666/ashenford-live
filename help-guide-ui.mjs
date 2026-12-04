import{t as localize}from'./language/index.mjs';
const helpKeys={basics:'interface.help.basics',world:'interface.help.world',clans:'interface.help.clans'};
export const helpSectionTitle=id=>localize(helpKeys[id]);

export function helpTabsMarkup(selected='basics'){
 return '<nav class="category-tabs help-tabs" aria-label="'+localize('interface.help.sections')+'">'+['basics','world','clans'].map(id=>
  '<button type="button" data-do="helpTab" data-value="'+id+'" aria-pressed="'+(selected===id)+'" class="'+(selected===id?'active':'')+'">'+helpSectionTitle(id)+'</button>').join('')+'</nav>';
}

export function worldRulesMarkup(sim){
 return '<div class="help-guide"><section><h3>'+localize('interface.help.world')+'</h3><p>'+localize('app.population-cap')+' '+sim.worldSettings.maxPopulation+' '+
  localize('app.bots-plus-your-hero-clan-cap')+' '+sim.worldSettings.maxClans+localize('app.one-bot-enters-every-game-minute')+'</p><p>'+localize('app.your-hero-and-the-bot-you')+
  '</p></section><section><h3>'+localize('app.combat-and-xp')+'</h3><p>'+localize('app.monster-rewards-are-1-on-pve')+'</p><p>'+localize('app.mines-100-have-no-upper-level')+'</p></section></div>';
}

export function clanRulesMarkup(lootRule){
 return '<div class="help-guide"><section><h3>'+localize('app.membership-and-progression')+'</h3><p>'+localize('app.member-slots-10-at-clan-level')+'</p><p>'+localize('app.killing-a-rival-clan-member-gives')+
  '</p></section><section><h3>'+localize('app.clan-auction')+'</h3><p>'+lootRule+'</p><p>'+localize('app.from-clan-level-2-monster-loot')+'</p><p>'+localize('app.bots-apply-every-15-minutes-after')+
  '</p><p>'+localize('app.receiving-a-clan-epic-makes-a')+'</p></section><section><h3>'+localize('clan-hiring.help.title')+'</h3><p>'+localize('clan-hiring.help.vacancies')+'</p><p>'+localize('clan-hiring.help.replacement')+'</p><p>'+localize('clan-hiring.help.protection')+'</p><p>'+localize('clan-hiring.help.payment')+'</p><p>'+localize('clan-hiring.help.choice')+'</p></section></div>';
}
