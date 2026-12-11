import{t as localize}from'./language/index.mjs';
import{installFinalRules}from'./rules-v050.mjs';
export const GRADES=['N','D','C','B','A','S'];
export const GRADE_LEVELS=[1,20,40,60,80,100];
export const QUALITIES=['','I','II','III'];
export const REVIVE_FRACTION=.25;
export const townStaySeconds=urban=>Math.max(1,Math.min(3,(Number(urban)||1)/3))*60;
export const SLOTS={weapon:localize("app.weapons"),head:localize("rules.head"),body:localize("rules.chest"),legs:localize("rules.legs"),gloves:localize("rules.gloves"),boots:localize("rules.boots"),ring1:localize("rules.ring-i"),ring2:localize("rules.ring-ii"),ear1:localize("rules.earring-i"),ear2:localize("rules.earring-ii"),amulet:localize("rules.amulet")};
export const CLASSES={
 warrior:{name:localize("hero-appearance.shield-warrior"),sex:localize("rules.man"),weapon:localize("rules.sword-and-shield"),armor:'heavy',family:'sword',style:'melee',range:80,damage:8,period:1.05,hp:170,speed:210,color:'#dbbf81'},
 greatsword:{name:localize("hero-appearance.greatsword-fighter-2"),sex:localize("rules.woman"),weapon:localize("rules.greatsword"),armor:'light',family:'sword',style:'greatsword',range:100,damage:12,period:1.5,hp:155,speed:220,color:'#e1ac84'},
 archer:{name:localize("hero-appearance.archer-2"),sex:localize("rules.elf"),weapon:localize("rules.bow"),armor:'light',family:'bow',style:'arrow',range:330,damage:8,period:1.3,hp:145,speed:225,color:'#a7cd8d'},
 crossbow:{name:localize("hero-appearance.crossbowman"),sex:localize("rules.man"),weapon:localize("rules.crossbow"),armor:'heavy',family:'bow',style:'bolt',range:300,damage:12,period:1.5,hp:155,speed:210,color:'#c5b497'},
 mage:{name:localize("hero-appearance.mage"),sex:localize("rules.man"),weapon:localize("rules.staff"),armor:'cloth',family:'magic',style:'magic',range:310,damage:10,period:1.3,hp:145,speed:215,color:'#94b9ec'},
 priestess:{name:localize("hero-appearance.cleric"),sex:localize("rules.woman"),weapon:localize("rules.wand-and-book"),armor:'cloth',family:'magic',style:'holy',range:285,damage:9,period:1.6,hp:150,speed:215,color:'#e9dfad'},
 bard:{name:localize("hero-appearance.bard"),sex:localize("rules.elf"),weapon:localize("app.lute"),armor:'light',family:'lute',style:'lute',range:200,damage:10,period:1.35,hp:150,speed:220,color:'#e9ba76'},
 necromage:{name:localize("hero-appearance.necromage"),sex:localize("rules.dark-elf"),weapon:localize("app.dagger"),armor:'cloth',family:'dagger',style:'dagger',range:85,damage:11,period:1.50,hp:150,speed:215,color:'#c6a4e9'}
};
export const ITEMS={linen:{name:localize("rules.linen-shirt"),slot:'body',armor:'cloth',defense:0,grade:0,tier:0,price:0,starter:true},hide:{name:localize("rules.keltir-hide"),price:6,material:true},fang:{name:localize("rules.wolf-fang"),price:9,material:true},scrap:{name:localize("rules.goblin-blade-fragments"),price:12,material:true},orcToken:{name:localize("rules.orc-talisman"),price:18,material:true},spores:{name:localize("rules.glowing-spores"),price:24,material:true},bone:{name:localize("rules.dusk-bone"),price:18,material:true},crystal:{name:localize("rules.night-shard"),price:24,material:true}};
for(const [type,c] of Object.entries(CLASSES))ITEMS['starter_'+type]={name:(localize("rules.training-weapon") + " ")+c.weapon,slot:'weapon',type,attack:2,grade:0,tier:0,price:0,starter:true};
const GRADE_PRICES=[40];for(let g=1;g<6;g++)GRADE_PRICES.push(Math.round(GRADE_PRICES[g-1]*5/2));
for(let grade=0;grade<6;grade++)for(let tier=1;tier<=3;tier++){
 const price=Math.round(GRADE_PRICES[grade]*[0,1,1.5,5][tier]),stat=8+grade*4+(tier-1)*2;
 for(const [type,c]of Object.entries(CLASSES))ITEMS[`w_${type}_${grade}_${tier}`]={name:`${c.weapon} ${GRADES[grade]}-${QUALITIES[tier]}`,slot:'weapon',type,attack:stat,grade,tier,price};
 for(const armor of ['cloth','light','heavy'])for(const slot of ['head','body','legs','gloves','boots'])ITEMS[`a_${armor}_${slot}_${grade}_${tier}`]={name:`${{cloth:localize("rules.cloth"),light:localize("rules.leather"),heavy:localize("rules.steel")}[armor]} · ${SLOTS[slot]} ${GRADES[grade]}-${QUALITIES[tier]}`,slot,armor,defense:4+grade*4+(tier-1)*2,grade,tier,price:Math.round(price*.55)};
 for(const slot of ['ring','ear','amulet'])ITEMS[`j_${slot}_${grade}_${tier}`]={name:`${{ring:localize("app.ring"),ear:localize("app.earring"),amulet:localize("rules.amulet")}[slot]} ${GRADES[grade]}-${QUALITIES[tier]}`,slot,defense:4+grade*4+(tier-1)*2,grade,tier,price:Math.round(price*.4)};
}
export const SONG_RANGE=700;
export const MANA_TRANSFER_RANGE=350;
export const SKILLS={};
export const ATTACK_FAMILIES={sword:localize("engine.sword"),bow:localize("rules.bow-2"),magic:localize("rules.magic"),lute:localize("engine.lute"),dagger:localize("engine.dagger")};
for(const [family,name] of Object.entries(ATTACK_FAMILIES))for(const power of [false,true]){const id=(power?'power_':'basic_')+family;SKILLS[id]={name:(power?(localize("rules.power-attack") + " "):(localize("rules.attack") + " "))+name,family,base:power?1.5:1,mp:power?18:0,cd:power?7:0,level:power?2:1};}
Object.assign(SKILLS,{debuffGuard:{name:localize("rules.debuff-resistance"),passive:true,level:1,description:localize("rules.reduces-the-chance-of-an-enemy")},fortress:{name:localize("rules.fortitude"),class:'warrior',mp:20,cd:30,duration:5,level:3,base:1},crush:{name:localize("rules.crushing-blow"),class:'greatsword',mp:24,cd:12,level:3,base:2},longshot:{name:localize("rules.long-shot"),class:'archer',mp:15,cd:12,level:3,base:1.5,range:2},pierce:{name:localize("rules.piercing-bolt"),class:'crossbow',mp:25,cd:16,level:3,base:1.5,pierce:.5},might:{name:localize("rules.might"),class:'mage',mp:18,cd:3,level:2,buff:'might',base:.08},root:{name:localize("rules.roots"),class:'mage',mp:20,cd:18,level:3,base:3},shield:{name:localize("rules.ward"),class:'priestess',mp:18,cd:3,level:2,buff:'shield',base:.12},heal:{name:localize("rules.heal"),class:'priestess',mp:20,cd:3,level:2,base:35}});
Object.assign(SKILLS,{
 shieldBlock:{name:localize("rules.shield-block"),class:'warrior',mp:20,cd:12,level:1,base:1,description:localize("rules.absorbs-one-incoming-hit-in-full")},
 absoluteDefense:{name:localize("rules.absolute-defense"),class:'warrior',passive:true,disabled:true,level:1,cd:60,description:localize("rules.temporarily-disabled-pending-a-class-balance")},
 heroicHealth:{name:localize("rules.heroic-health"),class:'warrior',passive:true,level:1,description:localize("rules.permanently-increases-max-hp-by-5")},
 provoke:{name:localize("rules.relentless-guard"),class:'warrior',passive:true,maxRank:1,level:1,description:localize("rules.each-hit-draws-the-monster-to")},
 fatalStrike:{name:localize("rules.fatal-strike"),class:'greatsword',mp:28,cd:20,level:1,base:1,pierce:1,attack:true,description:localize("rules.ignores-the-target-s-defense-adds")},
 mortalCritical:{name:localize("rules.deadly-critical"),class:'greatsword',passive:true,level:1,description:localize("rules.10-percent-critical-chance-on-every")},
 rapidFire:{name:localize("rules.rapid-fire"),class:'archer',mpPercent:.1,cd:20,level:1,base:1,description:localize("rules.attack-speed-50-percent-for-5")},
 killReset:{name:localize("rules.fresh-volley"),class:'archer',passive:true,maxRank:1,level:1,description:localize("rules.personally-killing-a-monster-or-pvp")},
 disablingShot:{name:localize("rules.disrupting-shot"),class:'crossbow',mp:30,cd:30,level:1,base:1,attack:true,description:localize("rules.100-percent-base-damage-plus-10")},
 openingShot:{name:localize("rules.first-shot"),class:'crossbow',passive:true,maxRank:1,level:1,description:localize("rules.the-next-shot-deals-4-damage")},
 dispel:{name:localize("rules.dispel"),class:'mage',mp:32,cd:25,level:1,duration:20,description:localize("rules.on-a-successful-debuff-roll-removes")},
 windwalk:{name:localize("rules.quick-step"),class:'priestess',mp:18,cd:3,level:1,buff:'windwalk',base:.12,description:localize("rules.movement-speed-12-percent-plus-10")},
 silence:{name:localize("rules.silence"),class:'mage',mp:14,cd:40,level:1,duration:5,description:localize("rules.only-affects-characters-disables-active-skills")},
 immortalWarrior:{name:localize("rules.immortal-warrior"),class:'warrior',passive:true,maxRank:3,level:45,description:localize("rules.the-first-lethal-hit-instead-restores")},
 wound:{name:localize("rules.wound"),class:'greatsword',mp:20,cd:40,level:1,duration:9,description:localize("rules.reduces-healing-and-hp-regeneration-by")},
 mentalProtection:{name:localize("rules.mental-protection"),class:'priestess',cityOnly:true,mp:18,cd:3,level:45,maxRank:3,buff:'mentalProtection',base:1,description:localize("rules.unlocks-at-levels-45-95-and")},
 health:{name:localize("inspection-ui.health"),class:'priestess',mp:18,cd:3,level:1,buff:'health',base:.1,description:localize("rules.maximum-hp-10-percent-2-percent")},
 banish:{name:localize("rules.banish"),class:'priestess',mp:0,cd:20,level:45,maxRank:3,damageFractions:[.2,.4,.6],description:localize("rules.deals-20-percent-40-percent-or")},
 songStone:{name:localize("rules.song-of-stone"),class:'bard',fieldAbility:true,mp:5,cd:60,level:1,basePercent:25,duration:30,description:`${localize("rules.reduces-incoming-damage-after-defense-by")} ${SONG_RANGE}.`},
 songWind:{name:localize("rules.song-of-wind"),class:'bard',fieldAbility:true,mp:5,cd:60,level:1,basePercent:49,duration:30,description:`${localize("rules.increases-movement-speed-by-49-percent")} ${SONG_RANGE}.`},
 songRecovery:{name:localize("rules.song-of-healing"),class:'bard',fieldAbility:true,mp:6,cd:90,level:1,basePercent:5,perRankPercent:.5,description:`${localize("rules.instantly-restores-5-percent-plus-0")} ${SONG_RANGE}${localize("rules.the-bard-restores-their-own-hp")}`},
 songHeroes:{name:localize("rules.song-of-heroes"),class:'bard',fieldAbility:true,mp:7.5,cd:90,level:45,maxRank:3,duration:30,description:`${localize("rules.attack-and-defense-30-percent-60")} ${SONG_RANGE}${localize("rules.unlocks-at-levels-45-95-and-2")}`},
 songLife:{name:localize("rules.song-of-resurrection"),class:'bard',fieldAbility:true,mp:6,cd:30,level:1,description:`${localize("rules.lasts-1-second-per-rank-within")} ${SONG_RANGE}${localize("rules.resurrects-one-ally-with-2-percent")}`},
 fastAttacks:{name:localize("rules.quick-attacks"),class:'necromage',passive:true,level:1,description:localize("rules.reduces-the-base-interval-between-attacks")},
 puppetGuard:{name:localize("rules.puppet"),class:'necromage',passive:true,level:1,priceMultiplier:.5,description:localize("rules.reduces-the-necromage-s-share-of")},
 manaTransfer:{name:localize("rules.mana-transfer"),class:'necromage',fieldAbility:true,mp:0,cd:3,level:1,description:`${localize("rules.above-60-percent-health-spends-10")} ${MANA_TRANSFER_RANGE}${localize("rules.clerics-are-prioritized-followed-by-bards")}`},
 ghostForm:{name:localize("rules.ghost-form"),class:'necromage',fieldAbility:true,mp:0,cd:60,level:1,description:localize("rules.spend-15-percent-of-maximum-hp")},
 alchemy:{name:localize("rules.alchemy"),class:'necromage',passive:true,level:1,description:localize('clan-alchemy.progression')},
 puppets:{name:localize("rules.puppet-master"),class:'necromage',passive:true,level:45,maxRank:3,description:localize("rules.the-senior-clan-necromage-with-this")}
});
for(const s of Object.values(SKILLS))s.mp??=0;
export const skillFactor=rank=>1+.1*(rank-1);
SKILLS.returnTown={name:localize("app.return-to-town"),mp:0,cd:0,level:1,cast:8,universal:true};
export const skillLevel=(id,rank)=>['mentalProtection','immortalWarrior','banish','songHeroes','puppets'].includes(id)?rank*50-5:rank<=1?1:(rank-1)*5;
export const skillPrice=(id,rank)=>10*skillLevel(id,rank)*(SKILLS[id]?.priceMultiplier??1);
export const disablingShotDuration=(rank=1)=>Math.min(10,4+Math.floor(rank/5));
export const skillCooldown=(id,rank=1)=>id==='disablingShot'?Math.max(15,30-rank*.5):id==='songRecovery'?91-rank:SKILLS[id]?.cd||0;
for(const id of ['songWind','songStone','songHeroes'])SKILLS[id].description+=' '+localize('rules.support-song-stacking');
export const skillMana=(id,rank=1,a=null)=>SKILLS[id]?.mpPercent?Math.ceil((a?stats(a).maxMp:100)*SKILLS[id].mpPercent):Math.ceil((SKILLS[id]?.mp||0)*(1+.03*Math.max(0,rank-1)));
export function gearPower(a,epicBonus=0){
 let power=0;
 for(const id of Object.values(a.equipment)){
  const item=itemFor(a,id);
  if(item)power+=(item.attack||0)*2+(item.defense||0)+(item.epic?epicBonus:0);
 }
 return Math.round(power*10)/10;
}
export const gearRatingPower=a=>gearPower(a,1);
export const junkSummary=a=>Object.entries(a.inventory).reduce((out,[id])=>{const i=ITEMS[id],n=freeCount(a,id);if(i?.material&&n){out.count+=n;out.coins+=n*i.price;}return out;},{count:0,coins:0});
export const MOB_TYPES={keltir:{name:localize("rules.keltir"),min:1,max:3,drop:'hide',size:64},wolf:{name:localize("rules.gray-wolf"),min:2,max:4,drop:'fang',size:77},goblin:{name:localize("rules.goblin-scout"),min:5,max:5,drop:'scrap',size:87},orc:{name:localize("rules.kabu-orc"),min:6,max:8,drop:'orcToken',size:106},fungus:{name:localize("rules.green-mushroom"),min:8,max:10,drop:'spores',size:80},nightwolf:{name:localize("rules.dusk-hound"),min:6,max:8,drop:'bone',size:88,atlas:'wolf',filter:'hue-rotate(150deg) saturate(.65)'},wraith:{name:localize("rules.ghost-marauder"),min:7,max:9,drop:'crystal',size:96,atlas:'goblin',filter:'hue-rotate(160deg) saturate(.4) brightness(1.2)'}};
Object.assign(MOB_TYPES,{scout:{name:localize("rules.orc-tracker"),min:7,max:9,drop:'orcToken',size:93,atlas:'orc',filter:'hue-rotate(25deg)'},shade:{name:localize("rules.night-watcher"),min:8,max:10,drop:'crystal',size:108,atlas:'fungus',filter:'hue-rotate(145deg) saturate(.6) brightness(1.15)'}});
export const SHOPS={weapons:localize("rules.eldor-the-weaponsmith"),armor:localize("rules.mayrin-the-armorsmith"),supplies:localize("rules.liana-the-materials-dealer"),skills:localize("rules.therion-the-mentor"),market:localize("rules.orwin-the-market-keeper"),smith:localize("rules.bran-the-blacksmith"),flight:localize("app.travel-guide"),dungeonUpgrades:localize("rules.dungeon-trainer"),bardServices:localize('bard-services.npc')};
export const TRAITS={aggression:localize("rules.aggression"),activity:localize("rules.activity"),urban:localize("rules.town-affinity"),trader:localize("rules.trade"),friendliness:localize("rules.friendliness"),leadership:localize("rules.leadership"),clanship:localize("rules.clan-affinity"),loyalty:localize("rules.loyalty")};
Object.assign(TRAITS,{courage:localize("rules.courage"),pvp:localize("rules.pvp-preference"),travel:localize("rules.travel"),deathRest:localize("rules.rest-after-death"),enchanter:localize("rules.enchanter"),thrift:localize("rules.frugality")});
Object.assign(ITEMS,{ancientBark:{name:localize("rules.ancient-bark"),price:30,material:true},sylphDust:{name:localize("rules.sylph-pollen"),price:34,material:true},antler:{name:localize("rules.horn-shard"),price:38,material:true},runeShard:{name:localize("rules.runic-fragment"),price:36,material:true},oldStone:{name:localize("rules.ancient-stone"),price:40,material:true}});
for(const id of ['nightwolf','wraith','shade','scout']){delete MOB_TYPES[id].atlas;delete MOB_TYPES[id].filter;MOB_TYPES[id].assetVersion='v4';}
Object.assign(MOB_TYPES,{
 treant:{name:localize("rules.ancient-treant"),min:11,max:14,drop:'ancientBark',size:120,assetVersion:'v4',attackType:'physical'},
 sylph:{name:localize("rules.forest-sylph"),min:12,max:15,drop:'sylphDust',size:92,assetVersion:'v4',range:310,attackType:'magic'},
 stag:{name:localize("rules.horned-guardian"),min:13,max:16,drop:'antler',size:105,assetVersion:'v4',attackType:'physical'},
 bonearcher:{name:localize("rules.bone-archer"),min:11,max:14,drop:'bone',size:96,assetVersion:'v4',range:330,attackType:'physical'},
 runecaster:{name:localize("rules.runic-caster"),min:12,max:15,drop:'runeShard',size:102,assetVersion:'v4',range:310,attackType:'magic'},
 golem:{name:localize("rules.ruined-golem"),min:13,max:16,drop:'oldStone',size:130,assetVersion:'v4',attackType:'physical'}
});
MOB_TYPES.scout.range=300;MOB_TYPES.scout.attackType='physical';
Object.assign(ITEMS,{
 ogreToken:{name:localize("rules.ogre-insignia"),price:54,material:true},spiderSilk:{name:localize("rules.spider-silk"),price:60,material:true},
 graveDust:{name:localize("rules.grave-dust"),price:72,material:true},deadEye:{name:localize("rules.dead-eye"),price:84,material:true},
 shadowEssence:{name:localize("rules.shadow-essence"),price:100,material:true},
 beetleKingRing:{epic:true,name:localize("app.beetle-king-s-ring"),slot:'ring',grade:1,tier:1,defense:ITEMS.j_ring_5_3.defense,price:ITEMS.j_ring_5_1.price,attackBonus:.06,defenseBonus:.06,mpBonus:200,dropOnly:true},
 deadAmulet:{epic:true,name:localize("app.amulet-of-the-dead"),slot:'amulet',grade:3,tier:3,defense:ITEMS.j_amulet_5_3.defense,price:ITEMS.j_amulet_5_3.price,hpBonus:600,defenseBonus:.05,dropOnly:true},
 insectChitin:{name:localize("rules.star-insect-chitin"),price:120,material:true},
 stoneDust:{name:localize("rules.whispering-stone-dust"),price:120,material:true},lakePearl:{name:localize("rules.lake-pearl"),price:140,material:true},soulShard:{name:localize("rules.soul-shard"),price:160,material:true}
});
const monster=(name,min,max,drop,size,extra={})=>({name,min,max,drop,size,assetVersion:'v5',...extra});
installFinalRules(ITEMS,MOB_TYPES);
Object.assign(ITEMS,{
 painRing:{epic:true,epicPriority:2,name:localize("rules.ring-of-pain"),slot:'ring',grade:3,tier:3,defense:ITEMS.j_ring_5_3.defense,price:ITEMS.j_ring_3_3.price,defenseBonus:.10,hpPercent:.05,dropOnly:true},
 lightRing:{epic:true,epicPriority:4,epicTier:2,name:localize("rules.ring-of-light"),slot:'ring',grade:1,tier:3,defense:ITEMS.j_ring_5_3.defense,price:ITEMS.j_ring_1_3.price,defenseBonus:.16,hpPercent:.14,dropOnly:true},
 painEarring:{epic:true,epicPriority:2,name:localize("rules.earring-of-pain"),slot:'ear',grade:3,tier:3,defense:ITEMS.j_ear_5_3.defense,price:ITEMS.j_ear_3_3.price,attackBonus:.10,attackSpeedBonus:.04,dropOnly:true},
 goldStagRing:{epic:true,epicPriority:4,upgrades:'beetleKingRing',name:localize("rules.golden-beetle-ring"),slot:'ring',grade:4,tier:3,defense:ITEMS.j_ring_5_3.defense,price:ITEMS.j_ring_4_3.price,attackBonus:.12,defenseBonus:.12,mpBonus:600,dropOnly:true},
 betrayedAmulet:{epic:true,epicPriority:4,upgrades:'deadAmulet',name:localize("rules.betrayed-one-s-amulet"),slot:'amulet',grade:4,tier:3,defense:ITEMS.j_amulet_5_3.defense,price:ITEMS.j_amulet_4_3.price,hpBonus:800,defenseBonus:.25,dropOnly:true},
 ellieEarring:{epic:true,epicPriority:4,upgrades:'villainEarring',name:localize("rules.outworlder-s-earring"),slot:'ear',grade:4,tier:3,defense:ITEMS.j_ear_5_3.defense,price:ITEMS.j_ear_4_3.price,attackBonus:.16,defenseBonus:.12,attackSpeedBonus:.08,dropOnly:true},
 lightEarring:{epic:true,epicPriority:4,epicTier:2,name:localize("rules.earring-of-light"),slot:'ear',grade:1,tier:3,defense:ITEMS.j_ear_5_3.defense,price:ITEMS.j_ear_1_3.price,attackBonus:.16,attackSpeedBonus:.08,mpPercent:.10,dropOnly:true}
});
for(const[id,item]of Object.entries(ITEMS))if(item.epic){
 item.epicId=id;
 item.epicTier??=item.upgrades?2:1;
}
Object.assign(MOB_TYPES,{
 giantLarva:monster(localize("rules.giant-larva"),51,55,'insectChitin',91,{assetVersion:'v9'}),
 giantButterfly:monster(localize("rules.giant-butterfly"),53,57,'insectChitin',113,{assetVersion:'v9',range:330,attackType:'magic',projectileStyle:'wind'}),
 giantAnt:monster(localize("rules.giant-ant"),55,59,'insectChitin',101,{assetVersion:'v9'}),
 antLancer:monster(localize("rules.caterpillar-mounted-ant-spearthrower"),58,60,'insectChitin',139,{assetVersion:'v9',range:360,attackType:'physical',projectileStyle:'spear',attackFactor:1.5}),
 sandWarrior:monster(localize("rules.sand-warrior"),51,55,'stoneDust',113,{assetVersion:'v7'}),livingStone:monster(localize("rules.living-stone"),53,57,'stoneDust',100,{assetVersion:'v7'}),
 stoneGolem:monster(localize("rules.golem"),55,59,'stoneDust',130,{assetVersion:'v7'}),stoneGiant:monster(localize("rules.stone-giant"),58,60,'stoneDust',155,{assetVersion:'v7',defenseFactor:2}),
 lakeSoul:monster(localize("rules.lake-spirit"),61,65,'lakePearl',108,{assetVersion:'v7'}),dryad:monster(localize("rules.dryad"),63,67,'lakePearl',112,{assetVersion:'v7'}),fairy:monster(localize("rules.fairy"),65,69,'lakePearl',90,{assetVersion:'v7'}),
 faunKing:monster(localize("rules.faun-king"),68,70,'lakePearl',130,{assetVersion:'v7',successor:'darkFaun'}),darkFaun:monster(localize("rules.dark-faun"),70,70,'lakePearl',135,{assetVersion:'v7',lifesteal:.5}),
 reflection:monster(localize("rules.reflection"),61,70,'soulShard',112,{assetVersion:'v7'}),deadSoul:monster(localize("rules.dead-soul"),71,75,'soulShard',110,{assetVersion:'v7'}),
 risen:monster(localize("rules.risen"),73,77,'soulShard',120,{assetVersion:'v7',hpFactor:2}),kingServant:monster(localize("rules.servant-of-the-dead-king"),75,79,'soulShard',140,{assetVersion:'v7',hpFactor:4}),
 lichKing:monster(localize("app.lich"),80,80,'soulShard',205,{assetVersion:'v7',hpFactor:200,hpPerWorldLevel:50,attackFactor:2,boss:true})
});
Object.assign(MOB_TYPES,{
 goldEgg:monster(localize("rules.golden-egg"),150,150,'insectChitin',105,{hpFactor:10,xpFactor:10,passive:true,banishImmune:true,assetVersion:'v11',singleFrame:true}),
 goldHatchling:monster(localize("late-event-policy.golden-beetle"),150,150,'insectChitin',102,{assetVersion:'v10',atlas:'dungBeetle'}),
 goldStag:monster(localize("clan-ledger-ui.giant-golden-stag-beetle"),150,150,'insectChitin',340,{hpPerWorldLevel:200/3,fixedWorldHp:true,boss:true,assetVersion:'v11',singleFrame:true}),
 shadowGuard:monster(localize("rules.shadow-guard"),100,100,'shadowEssence',130,{assetVersion:'v8',atlas:'fallenLordShadow'}),
 shadowKing:monster(localize("clan-ledger-ui.king-s-shadow"),200,200,'shadowEssence',330,{hpPerWorldLevel:50,boss:true,assetVersion:'v11',singleFrame:true}),
 ellieSue:monster(localize("clan-ledger-ui.ellie-sue"),300,300,'shadowEssence',245,{hpPerWorldLevel:50,boss:true,assetVersion:'v11',singleFrame:true}),
 dungeonTank:monster(localize("rules.deep-guard"),150,150,null,156,{atlas:'stoneGolem',filter:'hue-rotate(25deg) saturate(.6)',banishImmune:true}),
 dungeonStriker:monster(localize("rules.blade-of-the-deep"),150,150,null,120,{atlas:'fallenLordShadow',filter:'hue-rotate(315deg) saturate(1.2)',banishImmune:true}),
 dungeonGuard:monster(localize("rules.deep-warrior"),150,150,null,135,{atlas:'kingServant',banishImmune:true}),
 dungeonKeeper:monster(localize("rules.keeper-of-the-deep"),150,150,null,210,{atlas:'stoneGiant',filter:'hue-rotate(245deg) saturate(.8)',banishImmune:true}),
 dungBeetle:monster(localize("rules.dung-beetle"),100,100,'insectChitin',100,{hpFactor:10,assetVersion:'v10'}),
 ogreGuard:monster(localize("rules.ogre-guard"),21,30,'ogreToken',125,{hpFactor:2,defenseFactor:1.3}),
 ogreArcher:monster(localize("rules.ogre-archer"),21,30,'ogreToken',118,{attackFactor:1.3,range:330,attackType:'physical'}),
 ogreChief:monster(localize("rules.ogre-chieftain"),25,30,'ogreToken',145,{hpFactor:5,attackFactor:.7}),
 spider:monster(localize("rules.spider"),21,30,'spiderSilk',86),jumper:monster(localize("rules.jumping-spider"),21,30,'spiderSilk',96,{defenseFactor:1.15}),
 weaver:monster(localize("rules.weaver"),21,30,'spiderSilk',110,{cocoon:true,controlRank:6}),
 spiderKing:monster(localize("app.giant-spider"),30,30,'spiderSilk',220,{hpFactor:200,hpPerWorldLevel:50,attackLevel:50,boss:true}),
 skeleton:monster(localize("rules.skeleton"),31,35,'bone',100),zombie:monster(localize("rules.zombie"),33,37,'graveDust',108),
 ghoul:monster(localize("rules.ghoul"),35,39,'graveDust',105),deadWarrior:monster(localize("rules.dead-warrior"),38,40,'deadEye',125,{hpFactor:2,attackFactor:1.2}),
 spirit:monster(localize("rules.spirit"),41,45,'shadowEssence',100),ghost:monster(localize("rules.ghost"),43,47,'shadowEssence',110),
 shadow:monster(localize("rules.shadow"),45,49,'shadowEssence',115),deadPrincess:monster(localize("rules.dead-princess"),48,50,'shadowEssence',120,{attackFactor:1.3,lifesteal:.3})
});
export const isAttackSkill=id=>id?.startsWith('power_')||['crush','longshot','pierce','fatalStrike','disablingShot'].includes(id);
export const skillMatches=(a,s)=>!!s&&(!s.class||s.class===a.type)&&(!s.family||s.family===CLASSES[a.type].family);
export const ownedCount=(a,id)=>a.inventory[id]||0;
export const equippedCount=(a,id)=>Object.values(a.equipment).filter(value=>value===id).length;
export const freeCount=(a,id)=>Math.max(0,ownedCount(a,id)-equippedCount(a,id));
export const purchaseLimit=item=>!item?.slot?Infinity:['ring','ear'].includes(item.slot)?2:1;
export const formatCombatAmount=amount=>String(Math.max(1,Math.ceil(amount)));
export function fieldEffect(a,id,at){
 const effect=a.buffs?.[id];
 if(!effect)return null;
 const active=Number.isFinite(at)&&Number.isFinite(effect.endsAt)?at>=effect.startsAt&&at<effect.endsAt:effect.left>0;
 return active?effect:null;
}
export const ghostFormActive=(actor,at)=>actor.type==='necromage'&&!actor.isMob&&!!fieldEffect(actor,'ghostForm',at);
const songEffectText={
 songStone:buff=>`${localize("rules.damage-absorption")} ${Math.round(buff.value*100)}%`,
 songWind:buff=>`${localize("rules.speed")}${Math.round(buff.value*100)}%`,
 songHeroes:buff=>`${localize("app.attack")}${Math.round(buff.value*100)}${localize("rules.percent-defense")}${Math.round(buff.value*100)}%`,
 songLife:buff=>`${localize("rules.resurrects-with")} ${buff.rank*2}${localize("rules.percent-hp-and-mp")}`
};
const timedEffectInfo={mentalProtection:b=>['◇',localize("rules.mental-protection"),`${localize("rules.debuff-absorption")} ${b.charges??b.rank} ${localize("app.of")} ${b.rank} ${localize("rules.charges-left")}`],absoluteDefense:b=>['⬡',localize("rules.absolute-defense"),localize("rules.damage-from-other-characters-is-halved")],health:b=>['✚',localize("inspection-ui.health"),`${localize("rules.maximum-hp")}${Math.round(b.value*100)}%`],windwalk:b=>['➤',localize("rules.quick-step"),`${localize("rules.speed")}${Math.round(b.value*100)}%`],rapidFire:b=>['↟',localize("rules.rapid-fire"),localize("rules.attack-speed-50-percent")],shieldBlock:b=>['▣',localize("rules.shield-block"),localize("rules.fully-absorbs-the-next-hit")],might:b=>['⚔',localize("rules.might"),`${localize("app.attack")}${Math.round(b.value*100)}%`],shield:b=>['◇',localize("rules.ward"),`${localize("app.defense")}${Math.round(b.value*100)}%`],fortress:b=>['▣',localize("rules.fortitude"),`${localize("app.defense")}${Math.round(b.value*100)}`]};
// Icons share the full effect list's eligibility and order, without tooltip formatting.
const timedEffectIcons={mentalProtection:'◇',absoluteDefense:'⬡',health:'✚',windwalk:'➤',rapidFire:'↟',shieldBlock:'▣',might:'⚔',shield:'◇',fortress:'▣'};
export function activeEffects(a){return effectRows(a,false);}
export function activeEffectIcons(a){return effectRows(a,true);}
function effectRows(a,iconsOnly){
  const rows=[];
  if(a.type==='necromage'&&a.puppetMasterId){
    const master=a.puppetMasterId===a.id;
    rows.push(iconsOnly?(master?'♛':'◇'):{id:master?'puppetMaster':'puppet',icon:master?'♛':'◇',name:master?localize("rules.puppet-master"):localize("rules.puppet"),rank:master?a.skills.puppets:null,left:null,permanent:true,mapIcon:master,description:master?localize("rules.incoming-damage-is-split-among-clan"):localize("rules.takes-damage-for-the-master-on")});
  }
  if(a.type==='bard'&&a.songLifeSpent)rows.push(iconsOnly?'♪':{id:'songLifeSpent',icon:'♪',name:SKILLS.songLife.name,left:null,permanent:true,ready:false,mapIcon:false,description:localize("rules.recharges-in-town")});
  if(!a.isMob&&a.type==='warrior'&&a.skills?.immortalWarrior)rows.push(iconsOnly?'♜':{id:'immortalWarrior',icon:'♜',name:localize("rules.immortal-warrior"),rank:a.skills.immortalWarrior,left:null,permanent:true,ready:!!a.immortalReady,description:(localize("rules.prevents-death-and-restores") + " ")+(30*a.skills.immortalWarrior)+(localize("rules.percent-of-maximum-hp") + " ")+(a.immortalReady?localize("rules.charge-ready-dispel-cannot-remove-it"):localize("rules.charge-spent-replenishes-in-town"))});
  for(const[id,b]of Object.entries(a.buffs||{})){
    if(b.left>0&&Object.hasOwn(songEffectText,id))rows.push(iconsOnly?'♪':{id,icon:'♪',name:SKILLS[id].name,description:songEffectText[id](b),rank:b.rank,left:b.left});
    if(b.left>0&&id==='ghostForm')rows.push(iconsOnly?'◈':{id,icon:'◈',name:SKILLS[id].name,description:SKILLS[id].description,rank:b.rank,left:b.left});
    const icon=timedEffectIcons[id];
    const info=b.left>0&&typeof icon==='string'?(iconsOnly?icon:timedEffectInfo[id](b)):null;
    if(info&&b.left>0)rows.push(iconsOnly?info:{id,icon:info[0],name:info[1],description:info[2],rank:(id==='mentalProtection'?b.charges??b.rank:b.rank)||(id==='fortress'?Math.round((b.value-1)*10)+1:1),left:b.left});
  }
  if(a.cocooned>0)rows.push(iconsOnly?'◉':{id:'cocoon',icon:'◉',name:localize("app.spider-cocoon"),description:localize("rules.prevents-movement-and-resting-attacks-and"),left:a.cocooned});
  const rootLeft=a.rootDuration??(a.cocooned>0?0:a.rooted);if(rootLeft>0)rows.push(iconsOnly?'⌁':{id:'root',icon:'⌁',name:localize("rules.roots"),description:localize("rules.prevents-movement-attacks-and-skills-can"),rank:a.rootRank||null,left:rootLeft});
  if(a.stunned>0)rows.push(iconsOnly?'✹':{id:'stun',icon:'✹',name:localize("rules.stun"),description:localize("rules.prevents-movement-attacks-and-skills"),left:a.stunned});
  if(a.wounded>0)rows.push(iconsOnly?'✚':{id:'wound',icon:'✚',name:localize("rules.wound"),description:localize("rules.healing-from-skills-potions-and-hp"),rank:a.woundRank||null,left:a.wounded});
  if(a.silenced>0)rows.push(iconsOnly?'⊘':{id:'silence',icon:'⊘',name:localize("rules.silence"),description:localize("rules.active-skills-disabled-basic-attacks-and"),rank:a.silenceRank||null,left:a.silenced});
  if(a.weaken?.left>0)rows.push(iconsOnly?'↓':{id:'weaken',icon:'↓',name:localize("rules.weakening"),description:localize("rules.combat-level")+a.weaken.rank+localize("rules.rewards-use-true-level"),rank:a.weaken.rank,left:a.weaken.left});
  return rows;
}
export function setBonuses(type,tier,count){const quality=+tier===3?1:.3;return{defense:count>=2?(.12+(count>=5&&type==='heavy'?.2:0))*quality:0,hp:count>=4?.15*quality:0,attack:count>=5&&type==='cloth'?.18*quality:0,speed:count>=5&&type==='light'?.12*quality:0,attackSpeed:count>=5&&type==='light'?.10:0};}
export function bonusDescription(b){return Object.entries({defense:localize("app.defense-2"),hp:'HP',attack:localize("app.attack-2"),speed:localize("inspection-ui.speed"),attackSpeed:localize("rules.attack-speed")}).filter(([key])=>b[key]).map(([key,label])=>label+' +'+String(Math.round(b[key]*1000)/10).replace('.',',')+'%').join(' · ');}
export function setDescription(s){const[type,grade,tier]=s.key.split('_');return({cloth:localize("rules.cloth-2"),light:localize("rules.leather-2"),heavy:localize("rules.steel-2")}[type]||'')+(" " + localize("rules.set") + " ")+GRADES[+grade]+'-'+QUALITIES[+tier]+' · '+s.count+'/5: '+bonusDescription(setBonuses(type,+tier,s.count));}
export function itemSetDescription(i){if(!i.armor||i.tier<2)return'';return(localize("rules.set-2") + " ")+[2,4,5].map(count=>count+(" " + localize("rules.pieces") + " ")+bonusDescription(setBonuses(i.armor,i.tier,count))).join('; ');}
const statsCache=new WeakMap();
let validatedGear=null;
export function beginStatReads(){
 const previous=validatedGear;
 validatedGear=new WeakSet();
 return previous;
}
export function endStatReads(previous){validatedGear=previous;}
export function invalidateStats(actor){statsCache.delete(actor);}
export function stats(a,at){
 const {type,level,equipment,gearInstances,buffs,skills}=a;
 const heroicHealth=type==='warrior'?skills?.heroicHealth||0:0;
 const health=buffs.health?.left>0?buffs.health.value:0;
 const heroes=fieldEffect(a,'songHeroes',at)?.value||0;
 const might=(buffs.might?.value||0)+heroes,shield=(buffs.shield?.value||0)+heroes;
 const windwalk=(buffs.windwalk?.value||0)+(fieldEffect(a,'songWind',at)?.value||0);
 const fortress=buffs.fortress?.value??(buffs.fortress?NaN:0);
 const cached=statsCache.get(a);
 if(cached&&cached.type===type&&cached.level===level&&cached.heroicHealth===heroicHealth&&
    cached.health===health&&cached.might===might&&cached.shield===shield&&
    cached.windwalk===windwalk&&cached.fortress===fortress){
  if(validatedGear?.has(cached.gear)&&cached.equipment===equipment&&cached.gearInstances===gearInstances)return cached.value;
  let index=0,matches=true;
  for(const slot in equipment){
   if(!Object.hasOwn(equipment,slot))continue;
   const id=equipment[slot],instance=gearInstances?.[id],entry=cached.gear[index++];
   if(!entry||entry.slot!==slot||entry.id!==id||entry.baseId!==instance?.baseId||entry.enchant!==instance?.enchant){matches=false;break;}
  }
  if(matches&&index===cached.gear.length){validatedGear?.add(cached.gear);return cached.value;}
 }
 const gear=Object.entries(equipment).map(([slot,id])=>{
  const instance=gearInstances?.[id];
  return{slot,id,baseId:instance?.baseId,enchant:instance?.enchant};
 });
 const value=calculateStats(a,{might,shield,windwalk});
 for(const set of value.sets)Object.freeze(set);
 Object.freeze(value.sets);Object.freeze(value);
 statsCache.set(a,{type,level,heroicHealth,health,might,shield,windwalk,fortress,gear,equipment,gearInstances,value});
 validatedGear?.add(gear);
 return value;
}
function calculateStats(a,{might,shield,windwalk}){const c=CLASSES[a.type];let hpPercent=0,mpBonus=0,mpPercent=0,gearAttackSpeed=0,attackBonus=0,defenseBonus=0,defense=0,attack=c.damage+(a.level-1)*1.3+(itemFor(a,a.equipment.weapon)?.attack||0),hp=c.hp+(a.level-1)*18,groups={};for(const [slot,id] of Object.entries(a.equipment)){const item=itemFor(a,id);if(!item||slot==='weapon')continue;hp+=item.hpBonus||0;hpPercent+=item.hpPercent||0;mpBonus+=item.mpBonus||0;mpPercent+=item.mpPercent||0;gearAttackSpeed+=item.attackSpeedBonus||0;attackBonus+=item.attackBonus||0;defenseBonus+=item.defenseBonus||0;defense+=item.defense||0;if(item.armor&&item.tier>=2){const key=[item.armor,item.grade,item.tier].join('_');groups[key]=(groups[key]||0)+1;}}
 let setDamage=0,setDefense=0,setHp=0,setSpeed=0,attackSpeed=0;const sets=[];for(const[key,count]of Object.entries(groups)){const[type,,tier]=key.split('_');if(count>=2){const b=setBonuses(type,+tier,count);setDefense+=b.defense;setHp+=b.hp;setDamage+=b.attack;setSpeed+=b.speed;attackSpeed+=b.attackSpeed;sets.push({key,count,tier:+tier});}}
 const heroicHp=a.type==='warrior'?.05*(a.skills?.heroicHealth||0):0;
 const baseMaxHp=Math.round(hp*(1+setHp)*(1+hpPercent)*(1+heroicHp)),maxHp=Math.round(baseMaxHp*(1+(a.buffs.health?.left>0?a.buffs.health.value:0)));
 attack*=(1+setDamage+might)*(1+attackBonus);
 defense*=1+setDefense+shield;
 if(a.buffs.fortress)defense+=100*a.buffs.fortress.value;
 defense*=1+defenseBonus;
 return{attack,defense,maxMp:Math.round((100+10*(a.level-1)+mpBonus)*(1+mpPercent)),maxHp,
  healthBonus:maxHp-baseMaxHp,attackSpeed:(1+attackSpeed)*(1+gearAttackSpeed)-1,
  speed:c.speed*(1+setSpeed+windwalk),sets};}
export const mitigated=(damage,defense)=>Math.max(1,Math.round(damage*100/(100+Math.max(0,defense))));

export const gradeForLevel=level=>Math.min(5,Math.floor(Math.max(0,level)/20));
export const maxSkillRank=level=>Math.min(30,Math.floor(Math.max(1,level)/5)+1);
const sWeaponStats=[42,52,65,82,105,135,170];
const sArmorStats=[39,45,52,60,69,79,90];
export const usesSEnchantScale=i=>i?.grade===GRADES.length-1&&!i.epic&&(i.slot==='weapon'||!!i.armor);
function enchantBonus(base,rank){
 if(rank<4||!usesSEnchantScale(base))return rank;
 const third=enchantCatalogItem(base);
 if(!third)return rank;
 const scale=base.slot==='weapon'?sWeaponStats:sArmorStats;
 return scale[Math.min(rank-4,scale.length-1)]-itemStat(third);
}
const instanceCache=new WeakMap();
export function instanceItem(record,id){
 if(!record||!ITEMS[record.baseId])return null;
 const cached=instanceCache.get(record);if(cached&&cached.baseId===record.baseId&&cached.enchant===record.enchant&&cached.instanceId===id)return cached;
 const base=ITEMS[record.baseId],n=record.enchant||0,bonus=enchantBonus(base,n);
 const item={...base,baseId:record.baseId,instanceId:id,enchant:n,name:base.name+(n?' +'+n:''),...(base.attack?{attack:base.attack+bonus}:{}),...(base.defense!==undefined?{defense:Math.round((base.defense+bonus)*100)/100}:{})};instanceCache.set(record,item);return item;
}
export const itemFor=(a,id)=>ITEMS[id]||instanceItem(a?.gearInstances?.[id],id);
export const marketItem=lot=>lot?.instance?instanceItem(lot.instance,lot.item):ITEMS[lot?.item];
export const compatibleItem=(a,i)=>!!i&&(!i.type||i.type===a.type)&&(!i.armor||i.armor===CLASSES[a.type].armor)&&a.level>=GRADE_LEVELS[i.grade||0];
export const itemStat=i=>i?.attack||i?.defense||0;
export const itemBaseId=(a,id)=>a.gearInstances?.[id]?.baseId||id;
export const equipmentPriority=i=>!i?0:i.epic?(i.epicPriority||3):1;
export const compareEquipment=(a,b)=>equipmentPriority(a)-equipmentPriority(b)||itemStat(a)-itemStat(b);
export const epicFamily=item=>item?.upgrades||item?.epicId;
export function uniqueEquipReason(a,id,slot,offered=null){
 const i=offered||itemFor(a,id);
 if(!i?.epic)return '';
 const family=epicFamily(i),worn=Object.entries(a.equipment).find(([,value])=>epicFamily(itemFor(a,value))===family);
 if(!worn)return '';
 const [wornSlot,wornId]=worn,wornItem=itemFor(a,wornId);
 if(wornSlot!==slot){
  return wornItem.epicId===i.epicId?localize("rules.you-can-equip-only-one-copy"):localize("rules.you-can-equip-only-one-version");
 }
 return wornItem.upgrades===i.epicId?localize("rules.an-upgraded-version-of-this-epic"):'';
}
export function bestEquipSlot(a,i){if(!['ring','ear'].includes(i.slot))return i.slot;const slots=[i.slot+'1',i.slot+'2'];return i.epic&&slots.find(slot=>epicFamily(itemFor(a,a.equipment[slot]))===epicFamily(i))||slots.find(slot=>!a.equipment[slot])||slots.sort((x,y)=>compareEquipment(itemFor(a,a.equipment[x]),itemFor(a,a.equipment[y])))[0];}
export function catalogPeers(i){return Object.values(ITEMS).filter(b=>b.slot===i.slot&&!b.starter&&b.type===i.type&&b.armor===i.armor);}
const enchantCatalog=new Map();
function enchantCatalogItem(i){
 const key=[i.slot,i.type||'',i.armor||'',i.grade].join('|');
 if(!enchantCatalog.has(key))enchantCatalog.set(key,catalogPeers(i).find(b=>b.grade===i.grade&&b.tier===3));
 return enchantCatalog.get(key);
}
export function legacyEnchantCost(i,targetRank){
 return Math.ceil((enchantCatalogItem(i)?.price||0)*.2*1.25**(targetRank-1));
}
export function enchantCost(i){
 const targetRank=(i.enchant||0)+1;
 if(targetRank>=4&&usesSEnchantScale(i))return Math.ceil((enchantCatalogItem(i)?.price||0)*2**(targetRank-4));
 return legacyEnchantCost(i,targetRank);
}
export const enchantChance=i=>(i.enchant||0)<3?1:.3;
export const canEnchantItem=(actor,item)=>!!item&&(actor.type!=='necromage'||item.epic===true||item.grade===5&&item.tier===3);
export function marketGuidePrice(i){if(!i)return 0;if(!i.enchant)return i.price;const stat=itemStat(i),peers=catalogPeers(i).sort((a,b)=>Math.abs(itemStat(a)-stat)-Math.abs(itemStat(b)-stat)||a.price-b.price);return Math.max(1,Math.ceil((peers[0]?.price||i.price)*1.1));}
