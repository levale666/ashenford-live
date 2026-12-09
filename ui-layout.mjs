import{t}from'./language/index.mjs';
import{HUD_LAYOUT_UNITS,HUD_NAV_IDS,HUD_DIALOG_IDS,hudLayoutPoint,hudLayoutFraction,normalizeHudNavOrder,reorderHudNav}from'./ui-layout-rules.mjs';

const anchors=new WeakMap();
export const layoutAnchorBox=element=>anchors.get(element);
const viewport=()=>({width:window.innerWidth,height:window.innerHeight});
const visible=element=>{
 const style=getComputedStyle(element),box=element.getBoundingClientRect();
 return element.getClientRects().length>0&&box.width>1&&box.height>1&&style.visibility!=='hidden'&&Number(style.opacity)!==0;
};

export function mountHudLayout({getSettings,storeSettings,beforeMeasure=()=>{},onReset=()=>{}}){
 const records=new Map(),layer=document.createElement('div');
 layer.id='hudLayoutHandles';layer.hidden=true;document.body.append(layer);
 let editing=false,drag=null,frame=0,measurePending=false,context='',navDrag=null,suppressNavClick=0;
 const navButtons=HUD_NAV_IDS.map(id=>document.getElementById(id)).filter(Boolean);
 function orderNav(){
  for(const id of normalizeHudNavOrder(getSettings().hudNavOrder)){
   const button=document.getElementById(id);button?.parentElement.append(button);
  }
 }
 function finishNav(){
  navDrag=null;suppressNavClick=performance.now()+150;
  for(const button of navButtons)button.classList.remove('hud-nav-dragging','hud-nav-drop');
 }
 for(const button of navButtons){
  button.classList.add('hud-nav-button');button.draggable=false;
  button.addEventListener('dragstart',event=>{
   if(!editing){event.preventDefault();return;}
   navDrag=button.id;button.classList.add('hud-nav-dragging');
   event.dataTransfer.setData('application/x-ashenford-nav',button.id);event.dataTransfer.effectAllowed='move';
  });
  button.addEventListener('dragover',event=>{
   if(!editing||!navDrag||navDrag===button.id)return;
   event.preventDefault();event.dataTransfer.dropEffect='move';button.classList.add('hud-nav-drop');
  });
  button.addEventListener('dragleave',()=>button.classList.remove('hud-nav-drop'));
  button.addEventListener('drop',event=>{
   if(!editing||!navDrag)return;
   event.preventDefault();getSettings().hudNavOrder=reorderHudNav(getSettings().hudNavOrder,navDrag,button.id);
   orderNav();finishNav();storeSettings();refresh({measure:true});
  });
  button.addEventListener('dragend',finishNav);
  button.addEventListener('click',event=>{
   if(performance.now()<suppressNavClick){event.preventDefault();event.stopImmediatePropagation();}
  },true);
 }
 orderNav();
 const settings=()=>getSettings().hudPositions;
 const state=record=>settings()[record.id];
 function label(record){
  const el=record.element;
  if(record.dialog)return document.getElementById(el.getAttribute('aria-labelledby'))?.textContent||el.id;
  return t(['ui-layout','unit',record.label].join('.'));
 }
 function placeholder(record,box,style){
  record.absolute=record.dialog||style.position==='absolute'||style.position==='fixed';
  if(!record.space){
   record.space=document.createElement('span');record.space.className='hud-layout-space';record.space.setAttribute('aria-hidden','true');
   record.element.before(record.space);
  }
  record.space.hidden=record.absolute||!visible(record.element);
  record.space.style.cssText='display:block;box-sizing:border-box;flex:0 0 auto;pointer-events:none;visibility:hidden;width:'+box.width+'px;height:'+box.height+'px;'+
   'margin-top:'+style.marginTop+';margin-right:'+style.marginRight+';margin-bottom:'+style.marginBottom+';margin-left:'+style.marginLeft+';align-self:'+style.alignSelf;
  if(record.id==='worldJournalHud')record.space.style.marginTop='auto';
 }
 function measure(record){
  const el=record.element,custom=el.classList.contains('hud-custom-position');
  if(record.space)record.space.hidden=true;
  el.classList.remove('hud-custom-position','hud-fixed-width');
  beforeMeasure(el);
  if(!visible(el)){
   if(custom)el.classList.add('hud-custom-position');
   return null;
  }
  const box=el.getBoundingClientRect(),style=getComputedStyle(el);
  const natural={left:box.left,top:box.top,right:box.right,bottom:box.bottom,width:box.width,height:box.height};
  anchors.set(el,natural);record.natural=natural;
  placeholder(record,box,style);
  if(record.freezeWidth)el.style.setProperty('--hud-layout-width',box.width+'px');
  if(custom)el.classList.add('hud-custom-position');
  return natural;
 }
 function place(record,point){
  const el=record.element;
  if(!visible(el))return;
  const box=el.getBoundingClientRect(),requested=hudLayoutPoint(point,box,viewport());
  const left=parseFloat(el.style.getPropertyValue('--hud-layout-left'))||0,top=parseFloat(el.style.getPropertyValue('--hud-layout-top'))||0;
  // Read viewport geometry so translated ancestor docks do not offset a moved window.
  el.style.setProperty('--hud-layout-left',(left+requested.x-box.left)+'px');
  el.style.setProperty('--hud-layout-top',(top+requested.y-box.top)+'px');
  if(record.space&&!record.space.hidden){
   record.space.style.height=box.height+'px';
   if(!record.freezeWidth)record.space.style.width=box.width+'px';
  }
 }
 function apply(record,remeasure=false){
  const saved=state(record),el=record.element;
  if(!saved||!visible(el)){
   if(record.space)record.space.hidden=true;
   return;
  }
  if(remeasure||!el.classList.contains('hud-custom-position')){
   const box=measure(record);if(!box)return;
   el.style.setProperty('--hud-layout-left',box.left+'px');el.style.setProperty('--hud-layout-top',box.top+'px');
   el.classList.add('hud-custom-position');
   if(record.freezeWidth)el.classList.add('hud-fixed-width');
  }
  place(record,saved);
 }
 function syncHandles(){
  const modal=document.querySelector('dialog[open]'),hideField=document.getElementById('game')?.classList.contains('ui-hidden');
  for(const record of records.values()){
   const el=record.element,handle=record.handle;
   const shown=editing&&visible(el)&&(!modal||modal===el)&&(!hideField||record.dialog);
   handle.hidden=!shown;
   if(!shown)continue;
   handle.title=t('ui-layout.move',{name:label(record).trim()});handle.setAttribute('aria-label',handle.title);
   if(!record.dialog){
    const visual=record.id==='actionbarDock'?el.querySelector('#actionbar'):
     record.id==='worldJournalHud'?el.querySelector('#toggleWorldJournal'):
     record.id==='eventAlerts'?el.querySelector('[data-event="cycle"]'):null;
    const box=(visual||el).getBoundingClientRect(),width=12;
    const full=!!visual||['weaponPanel','bossHealthHUD','dungeonRoomStatus','dungeonAnnouncement','spiderEntryStatus','worldControls','clashStatus','observerBanner','tournamentWinner','tournamentCountdown'].includes(record.id);
    const height=Math.min(innerHeight-2,full?box.height:Math.min(36,box.height));
    handle.style.left=Math.max(1,Math.min(innerWidth-width-1,box.left-width-2))+'px';
    handle.style.top=Math.max(1,Math.min(innerHeight-height-1,box.top))+'px';
    handle.style.width=width+'px';handle.style.height=height+'px';
   }
  }
 }
 function refresh({measure:remeasure=false}={}){
  measurePending||=remeasure;
  if(frame)return;
  frame=requestAnimationFrame(()=>{
   frame=0;const resize=measurePending;measurePending=false;
   for(const record of records.values())if(drag?.record!==record)apply(record,resize);
   document.getElementById('game')?.dispatchEvent(new Event('hud-layout'));
   if(editing)syncHandles();
  });
 }
 function finish(){
  if(!drag)return;
  const {record}=drag;drag=null;document.body.classList.remove('hud-layout-dragging');
  storeSettings();syncHandles();
 }
 function start(event,record){
  if(!editing||event.button!==0||!visible(record.element))return;
  event.preventDefault();event.stopPropagation();
  const box=record.element.getBoundingClientRect();
  settings()[record.id]=hudLayoutFraction({x:box.left,y:box.top},box,viewport());
  apply(record,true);
  const placed=record.element.getBoundingClientRect();
  drag={record,pointer:event.pointerId,dx:event.clientX-placed.left,dy:event.clientY-placed.top};
  record.handle.setPointerCapture(event.pointerId);document.body.classList.add('hud-layout-dragging');
  syncHandles();
 }
 function register(id,labelKey,{dialog=false}={}){
  const element=document.getElementById(id);if(!element)return;
  const handle=document.createElement('button');handle.type='button';handle.className='hud-layout-grip';handle.dataset.hudMove=id;handle.textContent='⠿';handle.hidden=true;
  (dialog?element:layer).append(handle);
  const intrinsic=['worldControls','locationTitle','toast','clashStatus','tournamentWinner','tournamentCountdown','performanceHud'];
  const record={id,label:labelKey,element,handle,dialog,freezeWidth:!dialog&&!intrinsic.includes(id)};
  records.set(id,record);element.classList.add('hud-layout-unit');
  handle.addEventListener('pointerdown',event=>start(event,record));
  handle.addEventListener('pointermove',event=>{
   if(drag?.record!==record||drag.pointer!==event.pointerId)return;
   const box=element.getBoundingClientRect();
   settings()[id]=hudLayoutFraction({x:event.clientX-drag.dx,y:event.clientY-drag.dy},box,viewport());
   place(record,settings()[id]);
   for(const child of records.values())if(child!==record&&element.contains(child.element)&&state(child))place(child,state(child));
   syncHandles();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(name,finish);
  handle.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();});
  handle.addEventListener('keydown',event=>{
   if(!editing)return;
   const delta={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[event.key];
   if(!delta)return;
   event.preventDefault();event.stopPropagation();const box=element.getBoundingClientRect(),step=event.shiftKey?3:1;
   settings()[id]=hudLayoutFraction({x:box.left+delta[0]*step,y:box.top+delta[1]*step},box,viewport());
   apply(record,true);storeSettings();syncHandles();
  });
  if(typeof ResizeObserver==='function')new ResizeObserver(()=>{
   if(record.space)record.space.hidden=record.absolute||!visible(element);
   if(state(record))refresh();else if(editing)syncHandles();
  }).observe(element);
  const attributes=['hidden','open','data-compact','data-mode','data-expanded','data-collapsed'];
  const signature=()=>JSON.stringify(attributes.map(name=>element.getAttribute(name)));
  let lastAttributes=signature();
  new MutationObserver(()=>{const next=signature();if(next!==lastAttributes){lastAttributes=next;refresh({measure:true});}})
   .observe(element,{attributes:true,attributeFilter:attributes});
 }
 for(const[id,labelKey]of HUD_LAYOUT_UNITS)register(id,labelKey);
 for(const id of HUD_DIALOG_IDS)register(id,null,{dialog:true});
 window.addEventListener('resize',()=>refresh({measure:true}));
 window.addEventListener('blur',finish);
 document.fonts?.ready.then(()=>refresh({measure:true}));
 document.addEventListener('scroll',()=>{if(editing)syncHandles();},true);
 refresh({measure:true});
 return{
  get editing(){return editing;},
  setEditing(value){
   finish();editing=!!value;document.body.classList.toggle('hud-layout-edit',editing);layer.hidden=!editing;
   finishNav();for(const button of navButtons)button.draggable=editing;
   refresh({measure:true});syncHandles();
  },
  refresh,
  update(){
   const next=innerWidth+':'+innerHeight+':'+document.getElementById('game')?.className;
   if(next!==context){context=next;refresh({measure:true});}
   if(editing)syncHandles();
  },
  reset(){
   finish();finishNav();getSettings().hudPositions={};getSettings().weaponPanelPosition=null;getSettings().hudNavOrder=normalizeHudNavOrder();orderNav();
   for(const r of records.values()){
    r.element.classList.remove('hud-custom-position','hud-fixed-width');
    for(const name of ['left','top','width'])r.element.style.removeProperty('--hud-layout-'+name);
    r.space?.remove();r.space=null;anchors.delete(r.element);
   }
   onReset();storeSettings();refresh({measure:true});
  }
 };
}
