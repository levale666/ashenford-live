import{canonicalText,legacyLabel,t}from'./language/index.mjs';

const messages={
 manual:'engine.manual-rest',
 health:'background.health-below-25-percent-recover-to',
 town:'town-idle.resting-in-town',
 autonomy:'player-autonomy.autonomous-play-recovering-in-town',
 safeFarm:'safe-farm.safe-farming-recovering-to-95-percent',
 mana:'mana-rest.recovering-to-80-percent-mp',
 bossMana:'mana-rest.at-the-boss-to-30-percent',
 clanMana:'open-clan-combat.clan-recovering-to-80-percent-mp',
 leader:'leader-mode.resting-with-leader',
};
const old=Object.fromEntries(Object.entries(messages).map(([code,key])=>[canonicalText(key),code]));
for(const code of ['mana','bossMana']){
 delete old[canonicalText(messages[code])];
 old[canonicalText('engine.mana')+' '+canonicalText(messages[code])]=code;
}
old[canonicalText('engine.safe-farming')]='safeFarm';

export function restCode(reason){
 if(!reason||Object.hasOwn(messages,reason))return reason;
 return Object.hasOwn(old,reason)?old[reason]:reason;
}
export const restingFor=(actor,reason)=>restCode(actor.restReason)===reason;
export const restingForMana=actor=>restingFor(actor,'mana')||restingFor(actor,'bossMana');
export function restLabel(reason){
 const code=restCode(reason);
 if(!Object.hasOwn(messages,code))return legacyLabel(reason);
 const label=t(messages[code]);
 return code==='mana'||code==='bossMana'?t('engine.mana')+' '+label:label;
}
