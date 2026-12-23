import {t} from './language/index.mjs';
import {swapHotbar,reorderWeapons} from './weapon-panel.mjs';
import {setText,setProperty} from './ui-diff.mjs';

const $=id=>document.getElementById(id);
const label=key=>t('phone.'+key);
function make(tag,parent,id,text){
 const el=document.createElement(tag);
 if(id)el.id=id;
 if(text)el.textContent=text;
 parent.append(el);
 return el;
}
function button(parent,id,title,click,text=title){
 const el=make('button',parent,id,text);
 el.type='button';el.setAttribute('aria-label',title);
 el.onclick=click;
 return el;
}
const move=(parent,...ids)=>parent.append(...ids.map($));
const press=id=>$(id).click();
const command=id=>document.querySelector('#actionbar [data-action="'+id+'"]:not([data-index])');
const hide=(el,value)=>setProperty(el,'hidden',!!value);

// Keep the original live controls, IDs and command handlers. A drawer is a
// non-modal HUD layer, so opening it never changes the world's dialog rules.
export function mountPhone({stop,cycle,canControl,actor,changed,settings,storeDisplaySettings}){
 const game=$('game'),bar=$('actionbarDock');
 game.append($('tutorialArrow'));
 const top=make('header',document.body,'phoneTop');
 const band=make('div',top,'phoneBand');
 const strip=make('div',top,'phoneStrip');
 const foot=make('footer',document.body,'phoneFoot');
 const backdrop=make('div',game,'phoneShade');
 backdrop.hidden=true;
 const drawer=make('section',backdrop,'phoneDrawer');
 drawer.setAttribute('aria-labelledby','phoneTitle');
 const head=make('header',drawer);
 const pages=new Map();
 let active='',opener,dead=false;
 function close(){
  if(backdrop.hidden)return;
  backdrop.hidden=true;active='';
  if(!document.querySelector('dialog[open]'))opener?.focus({preventScroll:true});
 }
 function open(key){
  if(backdrop.hidden)opener=document.activeElement;
  if(active===key){close();return;}
  active=key;
  for(const [id,section] of pages)section.hidden=key!==id;
  title.textContent=label(key);
  back.hidden=key==='menu';
  if(key==='order')renderOrder();
  backdrop.hidden=false;
  drawer.scrollTop=0;
  done.focus({preventScroll:true});
 }
 const back=button(head,'phoneBack',label('menu'),()=>open('menu'),'☰');
 const title=make('h2',head,'phoneTitle');
 const done=button(head,'phoneClose',label('close'),close,'×');
 backdrop.onclick=e=>{if(e.target===backdrop)close();};
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!backdrop.hidden&&!document.querySelector('dialog[open]')){
   e.preventDefault();e.stopImmediatePropagation();close();
  }
 },true);
 const observer=new MutationObserver(()=>{if(document.querySelector('dialog[open]'))close();});
 for(const dialog of document.querySelectorAll('dialog'))observer.observe(dialog,{attributes:true,attributeFilter:['open']});
 function sheet(key){
  const el=make('div',drawer,'sheet-'+key);el.hidden=true;pages.set(key,el);
  return el;
 }
 const link=(parent,key,text,id)=>button(parent,id||'go-'+key,label(key),()=>open(key),text);
 const run=id=>()=>{close();command(id)?.click();};
 const menu=sheet('menu'),grid=make('div',menu,'phoneLinks');
 const shortcut={};
 for(const key of ['hero','combat','team','events','guide','target','battle','location','order']){
  shortcut[key]=link(grid,key,key==='location'?label('map'):label(key),'menu-'+key);
 }
 move(grid,'clansButton','ratingsButton','masteryButton','serverButton','atlasButton');
 move(grid,'displaySettingsButton');
 $('displaySettingsButton').textContent=label('options');
 button(grid,'phoneHelp',t('accessibility.help'),()=>press('helpButton'));
 move(menu,'worldControls','performanceHud');
 make('p',menu,null,label('hint'));
 const service=make('div',menu,'phoneService');
 move(service,'soundButton','resetButton');
 for(const el of service.children)el.title=el.getAttribute('aria-label');
 move(sheet('location'),'locationTitle','mapHud');
 button(pages.get('location'),'phoneFullMap',t('index.open-map'),()=>press('mapButton'));
 const hero=sheet('hero');
 move(hero,'heroPanel','playerBuffs','bottomXp');
 const actions=make('div',hero,'phoneActions');
 for(const id of ['inventory','skills','rest','returnTown']){
  button(actions,'phone-'+id,command(id).querySelector('small').textContent,run(id));
 }
 const combat=sheet('combat');
 move(combat,'heroAutoSettings','heroAutonomySetting','weaponPanel');
 link(combat,'order',label('order'),'combat-order');
 const team=sheet('team');
 const right=document.querySelector('.right-hud');
 team.append(right);
 move(team,'alliesHud','worldJournalHud');
 const events=sheet('events');
 move(events,'spiderEntryStatus','eventAlerts');
 const guide=sheet('guide');
 move(guide,'eventHudStack');
 move(sheet('target'),'target');
 const battle=sheet('battle');
 move(battle,'observerBanner','tournamentHUD','tournamentStandings','dungeonRoomStatus','dungeonAnnouncement','bossHealthHUD','clashStatus','dungeonMeter');
 const order=sheet('order');
 function renderOrder(){
  order.replaceChildren();
  make('p',order,null,label('swap'));
  function row(items,change){
   const group=make('div',order);
   let source;
   for(const [key,name,filled] of items){
    const b=button(group,null,name,()=>{
     if(source===undefined){
      if(!filled)return;
      source=key;b.setAttribute('aria-pressed','true');return;
     }
     if(source!==key)change(source,key);
     renderOrder();
    });
    b.dataset.slotKey=key;
   }
  }
  const slots=[...bar.querySelectorAll('[data-index]')].filter(el=>+el.dataset.index).sort((a,b)=>a.dataset.index-b.dataset.index);
  row(slots.map(el=>[+el.dataset.index,el.querySelector('kbd').textContent+' · '+el.querySelector('small').textContent,!!actor().hotbar[+el.dataset.index]]),
   (a,b)=>{if(swapHotbar(actor(),a,b))changed();});
  if(!$('weaponPanel').hidden)row([...$('weaponPanel').querySelectorAll('[data-weapon-type]')].map(el=>[el.dataset.weaponType,el.title,true]),
   (a,b)=>{settings().weaponOrder=reorderWeapons(settings().weaponOrder,a,b);storeDisplaySettings();});
 }
 drawer.addEventListener('click',e=>{
  if(e.target.closest('[data-assist-target],[data-weapon-type],#stopObserve,#targetClose,#targetAction,#tournamentAuto,[data-tutorial-action]:not([data-tutorial-action="next"]):not([data-tutorial-action="safeFarm"])'))close();
 });
 link(band,'menu','☰','phoneMenu');
 const vitals=link(band,'hero','','phoneVitals');
 const level=make('b',vitals),hp=make('span',vitals),mp=make('span',vitals);
 const map=button(band,'phoneMap',label('map'),()=>press('mapButton'));
 const pause=button(band,'phonePause',label('pause'),()=>press('pauseButton'));
 const target=link(strip,'target','','phoneTarget');
 const match=link(strip,'battle','','phoneBattle');
 const area=link(strip,'events','','phoneEvents');
 const lesson=link(strip,'guide',label('guide'),'phoneGuide');
 const party=link(strip,'team',label('team'),'phoneParty');
 const quick=make('div',foot,'phoneQuick');
 const halt=button(quick,'phoneStop',label('stop'),()=>{if(canControl())stop();});
 const next=button(quick,'phoneCycle',label('next'),()=>{if(canControl())cycle();},'◎');
 const auto=button(quick,'phoneAuto',label('auto'),run('auto'));
 link(quick,'combat',label('combat'),'phoneCombat');
 button(quick,'phoneBag',label('bag'),run('inventory'));
 button(quick,'phoneSkills',label('skills'),run('skills'));
 const xp=bar.querySelector('.xp');
 foot.append(xp);
 let extra=false;
 const flip=button(bar,'phoneFlip',label('more'),()=>page(!extra));
 function page(value){
  extra=value;bar.dataset.extra=String(extra);flip.textContent=extra?'1–6':'7–0';
  flip.setAttribute('aria-pressed',String(extra));
 }
 page(false);
 const inspectMap=mapControls();
 const toast=$('toast');
 document.body.append(toast);
 bindHints();
 const show=(key,visible)=>{hide(shortcut[key],!visible);if(active===key&&!visible)close();};
 const resource=(el,type)=>{
  const width=$(type+'Fill').style.width;
  if(el.style.getPropertyValue('--fill')!==width)el.style.setProperty('--fill',width);
  setText(el,$(type+'Text').textContent);
 };
 function refresh(){
  const locked=game.classList.contains('tournament-view'),watch=!$('observerBanner').hidden;
  const playing=!locked||game.classList.contains('tournament-hero-control');
  const blocked=!canControl();
  const battleItem=['observerBanner','tournamentHUD','dungeonAnnouncement','dungeonRoomStatus','bossHealthHUD','clashStatus','dungeonMeter'].find(id=>!$(id).hidden);
  const hasTarget=!$('target').hidden;
  strip.classList.toggle('crowded',hasTarget||!!battleItem);
  const hasTeam=!$('assistHud').hidden||!$('worldJournalHud').hidden||(!locked&&!$('alliesHud').hidden);
  const hasGuide=!$('tutorialHud').hidden;
  hide(lesson,!hasGuide);show('guide',hasGuide);
  $('phoneGuide').classList.toggle('noticed',hasGuide&&$('tutorialHud').dataset.step==='welcome');
  hide(party,!hasTeam);show('team',hasTeam);
  party.classList.toggle('noticed',!$('worldJournalCount').hidden&&!$('worldJournalHud').hidden);
  hide(match,!battleItem);show('battle',!!battleItem);
  hide(target,!hasTarget);show('target',hasTarget);
  hide(area,locked);show('events',!locked);
  if(hasTarget){
   setText(target,$('targetName').firstChild?.textContent||label('target'));
   target.style.setProperty('--fill',$('targetHealth').style.width);
  }
  if(battleItem){
   const text=watch?$('stopObserve').textContent:locked?$('tournamentLeftCount').textContent+' · '+$('tournamentRightCount').textContent:$(battleItem).textContent;
   const boss=$('bossHealthHUD').querySelector('.boss-meter');
   setText(match,boss&&!$('bossHealthHUD').hidden?label('boss')+' '+boss.getAttribute('aria-valuenow')+'%':text||label('battle'));
  }
  const alert=$('eventAlerts').querySelector('.active,.ghosts,.dungeon,[data-event="spiders"]');
  setText(area,hasTarget||battleItem?label('events'):alert?.textContent||label('events'));
  setText(lesson,hasTarget||battleItem?'?':$('guideLabel').textContent||label('guide'));
  setText(party,hasTarget||battleItem?'☷':!$('assistHud').hidden?label('assist'):label('team'));
  setText(level,$('levelBadge').textContent);
  resource(hp,'health');resource(mp,'mana');
  const place=$('locationTitle').querySelector('.location-name')?.textContent;
  setText(map,!place||place.length>18?label('map'):place);
  map.title=place||label('map');
  const paused=$('pauseButton').getAttribute('aria-pressed')==='true';
  setText(pause,paused?'▶':'Ⅱ');
  pause.setAttribute('aria-label',label(paused?'resume':'pause'));
  auto.setAttribute('aria-pressed',command('auto').getAttribute('aria-pressed')||'false');
  auto.disabled=command('auto').disabled||blocked;
  halt.disabled=next.disabled=blocked;
  for(const id of ['inventory','skills','rest','returnTown'])$('phone-'+id).disabled=command(id).disabled;
  $('phoneSkills').disabled=command('skills').disabled;
  hide(bar,!playing||game.classList.contains('hero-out-of-play'));
  document.body.classList.toggle('phone-spectator',bar.hidden);
  hide(xp,bar.hidden);
  const fallen=!$('deathOverlay').hidden;
  if(fallen&&!dead)close();
  dead=fallen;
 }
 const steps=new Set(['autoKill','rest','population','returnTown','skills','slotThree','returnTraining']);
 const guideText=guide=>steps.has(guide.step)?label(guide.step==='skills'?'skillsBody':guide.step):guide.body;
 return {refresh,page,inspectMap,formatPanel,guideText,teamVisible:()=>active==='team',mapVisible:()=>active==='location'};
}

function bindHints(){
 let timer,start,ignore;
 const hint=make('div',document.body,'phoneHint');
 hint.hidden=true;hint.role='status';
 const clear=()=>{clearTimeout(timer);start=null;};
 document.addEventListener('pointerdown',e=>{
  clear();ignore=null;hint.hidden=true;
  const el=e.target.closest('[title],.effect-tile,[aria-label]:is(button)');
  if(!el||e.pointerType==='mouse')return;
  const text=el.querySelector('.effect-tooltip')?.textContent||el.title||el.getAttribute('aria-label');
  if(!text)return;
  start=e;
  timer=setTimeout(()=>{
   if(!el.isConnected)return;
   (el.closest('dialog')||document.body).append(hint);
   hint.textContent=text;hint.hidden=false;ignore=el;
   setTimeout(()=>{if(ignore===el)hint.hidden=true;},3000);
  },520);
 },true);
 document.addEventListener('pointermove',e=>{if(start&&Math.hypot(start.clientX-e.clientX,start.clientY-e.clientY)>9)clear();},true);
 for(const name of ['pointerup','pointercancel'])document.addEventListener(name,clear,true);
 document.addEventListener('click',e=>{
  if(ignore?.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();}
 },true);
 document.addEventListener('contextmenu',e=>{if(e.target.closest('button,[title],.effect-tile'))e.preventDefault();});
}

// A drag on an enlarged map scrolls the map. Issue the existing command only
// on a completed tap, never at the beginning of a drag.
function mapControls(){
 const canvas=$('worldMap'),dialog=$('mapDialog');
 const tools=make('div',dialog,'phoneMapTools');
 const frame=make('div',dialog,'phoneMapFrame');
 canvas.before(tools,frame);frame.append(canvas);
 let inspect=false;
 const moveButton=button(tools,'phoneMove',label('move'),()=>select(false));
 const inspectButton=button(tools,'phoneInspect',label('inspect'),()=>select(true));
 const zoom=button(tools,'phoneZoom',t('accessibility.zoom-in'),()=>{
  const large=frame.classList.toggle('zoomed');
  zoom.textContent=large?'−':'＋';
  zoom.setAttribute('aria-label',t(large?'accessibility.zoom-out':'accessibility.zoom-in'));
  frame.scrollLeft=(frame.scrollWidth-frame.clientWidth)/2;
  frame.scrollTop=(frame.scrollHeight-frame.clientHeight)/2;
 },'＋');
 function select(value){
  inspect=value;
  moveButton.setAttribute('aria-pressed',String(!inspect));
  inspectButton.setAttribute('aria-pressed',String(inspect));
 }
 select(false);
 canvas.onclick=canvas.onpointerdown;canvas.onpointerdown=null;
 dialog.addEventListener('close',()=>select(false));
 return ()=>inspect;
}

// Reuse row actions, live values and accessible table headers. Complex tables
// with merged cells retain the original, locally scrollable comparison view.
function formatPanel(){
 for(const table of $('panelBody').querySelectorAll('table')){
  const headers=[...table.querySelectorAll('thead th')];
  if(!headers.length||table.querySelector('[rowspan],[colspan],thead button'))continue;
  table.classList.add('phoneCards');
  for(const row of table.tBodies[0]?.rows||[]){
   for(const cell of row.cells)cell.dataset.heading=headers[cell.cellIndex]?.textContent||'';
  }
 }
}
