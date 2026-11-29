// Original vector UI symbols, independent of the sprite artwork.
const paths={
 immortal:'M16 2 28 8v9q-2 9-12 13Q6 26 4 17V8ZM9 16q0-6 4-4l6 8q4 2 4-4t-4-4l-6 8q-4 2-4-4Z',
 mental:'M5 5l11-3 11 3v12q-1 8-11 13Q6 25 5 17ZM10 13q0-7 6-7t6 7q0 5-6 9-6-4-6-9Zm6-4v10M12 13h8',
 wound:'M16 28S2 20 3 11C4 3 12 2 16 9 20 2 28 3 29 11 30 20 16 28ZM5 28 27 4M5 5l22 22',
 health:'M16 28S2 20 3 11C4 3 12 2 16 9 20 2 28 3 29 11 30 20 16 28ZM16 12v10m-5-5h10',
 silence:'M10 13V8a6 6 0 0 1 12 0v5a6 6 0 0 1-12 0Zm-4 0q0 12 10 12t10-12M16 25v5M10 30h12M3 3l26 26',
 opening:'M7 4q20 12 0 24l6-12ZM2 16h27m-6-6 6 6-6 6M23 2l-3 6m10-3-5 4',
 swords:'m5 4 20 24m2-24L7 28M3 19l10 9M29 19l-10 9M5 4l1 8 6-5M27 4l-1 8-6-5',
 stone:'m4 23 2-9 8-7 10 2 5 11-5 7H9ZM6 14l9 4 9-9m-9 9-2 9m2-9 14 2',
 lifeSong:'M16 28S3 20 3 12a7 7 0 0 1 13-3 7 7 0 0 1 13 3c0 8-13 16-13 16Zm0-6V12m-4 4 4-4 4 4',
 wind:'M3 10h18q9 0 6-6t-7 0M3 16h22q9 0 3 7t-9 0M3 23h10q6 0 3 6',
 fortress:'M5 28V10h5V4h5v6h3V4h5v6h4v18ZM12 28V17h8v11',
 block:'M5 5l11-3 11 3v12q-1 8-11 13Q6 25 5 17ZM9 15l5 5 10-11',
 rapid:'M8 3q18 13 0 26l5-13ZM16 10h14m-4-4 4 4-4 4M16 22h14m-4-4 4 4-4 4',
 web:'M16 2v28M2 16h28M6 6l20 20M26 6 6 26M16 6l7 3 3 7-3 7-7 3-7-3-3-7 3-7ZM16 11l5 5-5 5-5-5Z',
 stun:'m16 2 3 9 10-3-6 8 7 7-11-2-3 9-4-9-10 2 7-7-6-8 10 3Z',
 weaken:'M6 6h20M6 12h20M16 15v15m-7-7 7 7 7-7',
 flag:'M6 30V3h20l-5 7 5 7H6',
 weapon:'M7 25 25 7M19 6l7-1-1 7M5 20l7 7M4 28l4-4',
 bow:'M10 4q22 12 0 24l6-12Zm-5 12h24m-5-4 5 4-5 4',
 lute:'M16 15 25 6m-3-1 5-2 2 2-2 5m-5-1-9 9m3-3q-8-4-12 4-3 6 2 9 7 3 11-4 2-4-1-9Zm-5 5 2 2',
 dagger:'M5 27l8-8m-3-3 6 6m-3-3 3-10 11-5-5 11Z',
 magic:'m8 28 13-18m-4-5 5-3 6 5-3 7-7-1Zm6-3 2 7',
 head:'M6 25V13a10 10 0 0 1 20 0v12l-7-3v-8h-6v8Z',
 body:'m10 4 6 3 6-3 8 8-6 5-2-4v15H10V13l-2 4-6-5Z',
 legs:'M8 4h16l2 24h-8l-2-14-2 14H6Z',
 gloves:'M7 27 5 17l3-2 3 4V6h3v10V4h3v12V6h3v11l2-8h3l-1 16-5 4Z',
 boots:'M10 4h12v15l6 4v5H6v-7l4-3Z',
 ring:'M24 20a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM11 7l5-4 5 4-5 6Z',
 ear:'M16 3v7m-5-6h10m-5 6 6 9-6 10-6-10Z',
 amulet:'M6 3q0 16 10 16T26 3M16 16l7 7-7 7-7-7Z',
 potion:'M12 3h8m-7 0v8L6 23q-2 6 6 6h8q8 0 6-6l-7-12V3M8 21h16',
 material:'m4 11 9-7 14 6 1 12-9 7-15-8Zm0 0 14 7 9-8M18 18l1 11',
 shield:'M5 5l11-3 11 3v12q-1 8-11 13Q6 25 5 17Zm11 1v18M9 14h14',
 heal:'M12 4h8v8h8v8h-8v8h-8v-8H4v-8h8Z',
 root:'M16 3v20m-9-12 9 6 9-6M16 23l-9 6m9-6 9 6m-9-6v7',
 returnTown:'M16 2 25 29 2 12h28L7 29Zm0 3v23',
 power:'m18 2-13 17h10l-1 11 13-18H17Z',
 empty:'M6 6h20v20H6Zm5 10h10m-5-5v10'
};
export function icon(kind='empty'){const key=paths[kind]?kind:'weapon';return `<span class="item-icon icon-${key}" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg></span>`;}
const songIcons={songStone:'stone',songWind:'wind',songRecovery:'heal',songHeroes:'swords',songLife:'lifeSong',songLifeSpent:'lifeSong'};
export const songIcon=id=>Object.hasOwn(songIcons,id)?icon(songIcons[id]):'';
const weaponIcons={archer:'bow',crossbow:'bow',mage:'magic',priestess:'magic',bard:'lute',necromage:'dagger'};
export const itemIcon=i=>icon(i?.slot==='weapon'?weaponIcons[i.type]||'weapon':i?.slot?.replace(/[12]$/,'')||(i?.heal||i?.mana?'potion':i?.material?'material':'empty')).replace('item-icon ', 'item-icon quality-'+(i?.tier||0)+' ');
export const skillIcon=(id,s)=>songIcon(id)||icon(id==='immortalWarrior'?'immortal':id==='mentalProtection'||id==='debuffGuard'?'mental':id==='wound'?'wound':id==='health'||id==='heroicHealth'?'health':id==='banish'?'magic':id==='silence'?'silence':id==='openingShot'?'opening':s?.universal?'returnTown':s?.buff==='shield'||['fortress','shieldBlock','provoke','absoluteDefense'].includes(id)?'shield':id==='heal'?'heal':id==='root'?'root':id?.startsWith('power')||['crush','pierce'].includes(id)?'power':s?.family==='bow'||['longshot','rapidFire','killReset','disablingShot'].includes(id)?'bow':s?.family==='magic'||s?.buff?'magic':'weapon');
