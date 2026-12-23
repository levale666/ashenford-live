import{dungeonMeterView}from'./dungeon-meter.mjs';
import{DUNGEON_MAP}from'./dungeon-rules.mjs';
import{t,localeTag}from'./language/index.mjs';
import{escapeHtml}from'./ui-presentation.mjs';
import{actorById}from'./actor-lookup.mjs';
import{actorDisplayName}from'./hero-appearance.mjs';
import{setText,setHTML,setProperty,setAttribute}from'./ui-diff.mjs';
import{bindListResize}from'./hud-resize.mjs';
import{layoutAnchorBox}from'./ui-layout.mjs';

export function bindDungeonMeter(hud,game,assist){
 const find=id=>hud.querySelector('#'+id),handle=find('dungeonMeterHandle'),body=find('dungeonMeterBody');
 const number=new Intl.NumberFormat(localeTag(),{maximumFractionDigits:0});
 const rate=new Intl.NumberFormat(localeTag(),{maximumFractionDigits:1});
 const key=document.documentElement.dataset.screen==='phone'?'ashenford-phone-meter':'ashenford-dungeon-meter';
 bindListResize(find('resizeDungeonMeter'),find('dungeonMeterRows'),'ashenford-dungeon-meter-height');
 let kind='damage',position=null,collapsed=false;
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved?.kind==='healing')kind='healing';
  if(Number.isFinite(saved?.position?.x)&&Number.isFinite(saved?.position?.y))position=saved.position;
  collapsed=saved?.collapsed===true;
 }catch{}
 const save=()=>{try{localStorage.setItem(key,JSON.stringify({kind,position,collapsed}));}catch{}};
 const place=(x,y)=>{
  const point={x:Math.max(0,Math.min(x,game.clientWidth-hud.offsetWidth)),
   y:Math.max(0,Math.min(y,game.clientHeight-hud.offsetHeight-8))};
  hud.style.left=Math.round(point.x)+'px';hud.style.top=Math.round(point.y)+'px';
  hud.style.setProperty('--meter-top',Math.round(point.y)+'px');
  const gameBottom=game.getBoundingClientRect().bottom;
  let clearance=8;
  for(const control of game.querySelectorAll('.bottom-center,.world-controls')){
   const box=layoutAnchorBox(control)||control.getBoundingClientRect(),left=game.getBoundingClientRect().left+point.x;
   if(box.height&&box.left<left+hud.offsetWidth&&box.right>left)clearance=Math.max(clearance,gameBottom-box.top+8);
  }
  hud.style.setProperty('--meter-bottom',Math.round(clearance)+'px');
  return point;
 };
 const fit=()=>{
  if(hud.hidden||hud.classList.contains('hud-custom-position'))return;
  if(position){position=place(position.x,position.y);return;}
  const box=game.getBoundingClientRect(),dock=assist.closest('.right-hud').getBoundingClientRect();
  const anchor=assist.hidden?dock:layoutAnchorBox(assist)||assist.getBoundingClientRect();
  place((dock.width?dock.left-box.left:game.clientWidth)-hud.offsetWidth-12,
   Math.max(18,anchor.height?anchor.top-box.top:game.clientHeight*.2));
 };
 const setCollapsed=()=>{
  body.hidden=collapsed;
  setText(find('toggleDungeonMeter'),collapsed?'+':'−');
  setAttribute(find('toggleDungeonMeter'),'aria-expanded',String(!collapsed));
  fit();save();
 };
 find('toggleDungeonMeter').onclick=()=>{collapsed=!collapsed;setCollapsed();};
 hud.querySelectorAll('[data-meter-kind]').forEach(button=>button.onclick=()=>{kind=button.dataset.meterKind;save();if(lastSim)update(lastSim);});
 handle.removeAttribute('tabindex');handle.removeAttribute('title');
 if(typeof ResizeObserver==='function'){
  const observer=new ResizeObserver(fit);
  observer.observe(game);observer.observe(hud);observer.observe(assist.closest('.right-hud'));
 }
 let lastSim=null;
 function update(sim){
  lastSim=sim;
  const view=sim.player.mapId===DUNGEON_MAP&&!sim.observedId?dungeonMeterView(sim,kind):null;
  const wasHidden=hud.hidden;
  setProperty(hud,'hidden',!view);
  if(!view)return;
  setAttribute(hud,'data-kind',kind);
  setText(find('dungeonMeterTitle'),t(kind==='healing'?'dungeon-meter.healing':'dungeon-meter.damage'));
  setText(find('dungeonMeterFloor'),t('app.floor')+' '+view.floor);
  hud.querySelectorAll('[data-meter-kind]').forEach(button=>setAttribute(button,'aria-pressed',String(button.dataset.meterKind===kind)));
  const seconds=Math.floor(view.elapsed);
  setText(find('dungeonMeterTime'),Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'));
  setText(find('dungeonMeterTotal'),t('dungeon-meter.total')+': '+number.format(view.total));
  if(!collapsed){
   const top=view.rows[0]?.value||1,rateLabel=t(kind==='healing'?'dungeon-meter.hps':'dungeon-meter.dps');
   setHTML(find('dungeonMeterRows'),view.rows.map(row=>'<li style="--meter-fill:'+100*row.value/top+'%"><span>'+escapeHtml(actorDisplayName(actorById(sim,row.id)||row))+
    '</span><strong>'+number.format(row.value)+'</strong><small>'+rate.format(row.rate)+' '+rateLabel+'</small></li>').join(''));
  }
  if(wasHidden){setCollapsed();fit();}
 }
 setCollapsed();
 update.fit=fit;update.resetPosition=()=>{position=null;save();fit();};
 return update;
}
