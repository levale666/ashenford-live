import{layoutAnchorBox}from'./ui-layout.mjs';
const MIN_LIST_HEIGHT=36;
const KEY_STEP=28;

export function bindListResize(handle,list,storageKey){
 const readHeight=()=>list.offsetHeight;
 const setHeight=height=>list.style.setProperty('--hud-list-height',Math.max(MIN_LIST_HEIGHT,Math.round(height))+'px');
 try{
  const saved=Number(localStorage.getItem(storageKey));
  if(Number.isFinite(saved)&&saved>=MIN_LIST_HEIGHT)setHeight(saved);
 }catch{}

 function keepHeight(){
  const height=readHeight();
  if(height<MIN_LIST_HEIGHT)return;
  setHeight(height);
  try{localStorage.setItem(storageKey,String(height));}catch{}
 }

 let drag=null;
 handle.addEventListener('pointerdown',event=>{
  if(event.button!==0||drag)return;
  drag={id:event.pointerId,y:event.clientY,height:readHeight()};
  handle.setPointerCapture(event.pointerId);
 });
 handle.addEventListener('pointermove',event=>{
  if(event.pointerId!==drag?.id)return;
  setHeight(drag.height+event.clientY-drag.y);
  drag.changed=true;
 });
 handle.addEventListener('lostpointercapture',()=>{
  if(drag?.changed)keepHeight();
  drag=null;
 });
 handle.addEventListener('keydown',event=>{
  if(event.key!=='ArrowUp'&&event.key!=='ArrowDown')return;
  event.preventDefault();
  event.stopPropagation();
  setHeight(readHeight()+(event.key==='ArrowDown'?KEY_STEP:-KEY_STEP));
  keepHeight();
 });
}

export function fitHudDocks(game){
 if(typeof ResizeObserver!=='function')return;
 const docks=[[game.querySelector('.left-hud'),'--left-hud-bottom'],[game.querySelector('.right-hud'),'--right-hud-bottom']];
 const controls=[game.querySelector('.bottom-center'),game.querySelector('.world-controls'),game.querySelector('#weaponPanel')].filter(Boolean);
 const fit=()=>{
  const gameBottom=game.getBoundingClientRect().bottom;
  const obstacles=controls.filter(control=>control.id!=='weaponPanel'||control.dataset.docked==='true').map(control=>layoutAnchorBox(control)||control.getBoundingClientRect());
  for(const [dock,property]of docks){
   if(game.classList.contains('tournament-view')){dock.style.removeProperty(property);continue;}
   const {left,right}=dock.getBoundingClientRect();
   let clearance=20;
   for(const box of obstacles){
    if(box.height>0&&box.width>0&&box.left<right&&box.right>left)clearance=Math.max(clearance,gameBottom-box.top+8);
   }
   const value=Math.ceil(clearance)+'px';
   if(dock.style.getPropertyValue(property)!==value)dock.style.setProperty(property,value);
  }
 };
 const observer=new ResizeObserver(fit);
 game.addEventListener('hud-layout',fit);
 for(const element of [game,...controls])observer.observe(element);
}
