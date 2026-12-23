import {t} from './language/index.mjs';
import {GAME_VERSION} from './game-version.mjs';

const key='ashenford-screen';
const modes=['detect','phone','desktop'];
export function pickScreen(mode,{width,height,touch,coarse,hover}){
 if(mode==='desktop'||mode==='phone')return mode;
 return touch&&(coarse||!hover)&&Math.min(width,height)<=600?'phone':'desktop';
}
const root=globalThis.document?.documentElement;
const query=root&&new URL(location.href).searchParams.get('ui');
let preference='detect';
try{preference=localStorage.getItem(key)||preference;}catch{}
if(modes.includes(query))preference=query;
const device=root&&{width:innerWidth,height:innerHeight,touch:navigator.maxTouchPoints>0,
 coarse:matchMedia('(pointer:coarse)').matches,hover:matchMedia('(hover:hover)').matches};
export const phoneMode=!!root&&pickScreen(preference,device)==='phone';
if(phoneMode)root.dataset.screen='phone';

// Resolve once. Rotation, pinch zoom and the software keyboard must not change modes.
export async function prepareScreen(save){
 const smallTouch=pickScreen('detect',device)==='phone';
 if(!phoneMode&&!smallTouch&&preference!=='desktop')return;
 const form=document.createElement('form');
 form.id='screenChoice';
 const label=document.createElement('label'),select=document.createElement('select');
 label.textContent=t('phone.mode');
 for(const value of modes)select.add(new Option(t('phone.'+value),value));
 select.value=preference;
 const apply=document.createElement('button'),status=document.createElement('span');
 apply.textContent=t('phone.apply');apply.type='submit';
 status.role='status';
 label.append(select);form.append(label,apply,status);
 form.style.cssText='display:grid;gap:10px;margin:12px 0 22px';
 select.style.cssText='margin-inline-start:12px;font-size:16px;padding:6px';
 apply.style.cssText='padding:12px;background:#30442f;border:1px solid #a89a66;font-size:15px';
 document.getElementById('generalSettings').prepend(form);
 form.onsubmit=async e=>{
  e.preventDefault();
  const url=new URL(location.href);
  url.searchParams.delete('ui');
  apply.disabled=true;
  try{
   localStorage.setItem(key,select.value);
   if(await save()){location.replace(url.href);return;}
   localStorage.setItem(key,preference);
  }catch{}
  status.textContent=t('phone.fail');apply.disabled=false;
 };
 if(!phoneMode){
  // A phone explicitly switched to desktop may have an inaccessible gear.
  if(smallTouch){
   const recovery=document.createElement('button');
   recovery.style.cssText='position:fixed;right:4px;bottom:4px;padding:10px;background:#212f22;color:#eedba0;z-index:2000';
   recovery.textContent=t('phone.mode');
   recovery.onclick=()=>{document.getElementById('displaySettingsButton').click();document.getElementById('generalSettingsTab').click();};
   document.body.append(recovery);
  }
  return;
 }
 const css=document.createElement('link');
 css.rel='stylesheet';css.href=new URL('./phone.css?v='+GAME_VERSION,import.meta.url);
 const loaded=new Promise((resolve,reject)=>{css.onload=resolve;css.onerror=()=>reject(new Error('phone.css'));});
 document.head.append(css);
 const [module]=await Promise.all([import('./phone.mjs'),loaded]);
 return module;
}

// Visual choices are per layout. Options affecting the world (recovery,
// alerts, auto-pause, dungeon behaviour, etc.) stay shared as before.
const panelKey='ashenford-phone-panels';
const panelFields=['showHero','showMap','showWeapons','showMastery','showMasteryTracker',
 'showAssist','showParty','showJournal','showPerformance','compactMap','compactAssist','weaponOrder'];
export function phonePreferences(saved,storage){
 let previous;
 try{previous=JSON.parse(storage.getItem(panelKey));}catch{}
 const panel={heroPanelMode:'standard',compactHero:false};
 for(const field of panelFields)if(previous&&Object.hasOwn(previous,field))panel[field]=previous[field];
 return {...saved,...panel};
}
export function writePreferences(value,storage){
 const shared='ashenford-display-settings';
 if(!phoneMode){storage.setItem(shared,JSON.stringify(value));return;}
 const existing=JSON.parse(storage.getItem(shared))||{};
 const panel=Object.fromEntries(panelFields.map(key=>[key,value[key]]));
 storage.setItem(panelKey,JSON.stringify(panel));
 const rest={...value};
 for(const key of [...panelFields,'heroPanelMode','compactHero','hudPositions','hudNavOrder','weaponPanelPosition']){
  if(Object.hasOwn(existing,key))rest[key]=existing[key];
  else delete rest[key];
 }
 storage.setItem(shared,JSON.stringify(rest));
}
