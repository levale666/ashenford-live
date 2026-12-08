import{CLASSES,itemFor,compareEquipment,GRADE_LEVELS}from'./rules.mjs';
import{t}from'./language/index.mjs';
import{itemIcon}from'./icons.mjs';
import{escapeHtml as esc}from'./ui-presentation.mjs';

export const WEAPON_TYPES=Object.freeze(Object.keys(CLASSES));
export function weaponChoices(actor,order=WEAPON_TYPES){
 const best=new Map();
 for(const[id,count]of Object.entries(actor.inventory)){
  const item=count>0&&itemFor(actor,id);
  if(!item||item.slot!=='weapon'||!Object.hasOwn(CLASSES,item.type)||actor.level<GRADE_LEVELS[item.grade])continue;
  const current=best.get(item.type);
  if(!current||item.grade>current.item.grade||item.grade===current.item.grade&&compareEquipment(item,current.item)>0)
   best.set(item.type,{id,item,type:item.type});
 }
 return [...new Set([...order,...WEAPON_TYPES])].map(type=>best.get(type)).filter(Boolean);
}
export function reorderWeapons(order,from,to){
 const next=[...new Set([...order,...WEAPON_TYPES])].filter(type=>WEAPON_TYPES.includes(type));
 const start=next.indexOf(from),end=next.indexOf(to);
 if(start<0||end<0)return next;
 next.splice(start,1);next.splice(end,0,from);return next;
}
export function swapHotbar(actor,from,to){
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<1||to<1||from>9||to>9||!actor.hotbar[from])return false;
 [actor.hotbar[from],actor.hotbar[to]]=[actor.hotbar[to]||null,actor.hotbar[from]];return true;
}

export function mountWeaponPanel({element,game,bar,getActor,getSettings,storeSettings,equip}){
 let signature='',moving=null,dragged=null,suppressClick=0;
 element.innerHTML='<button type="button" class="weapon-grip" title="'+esc(t('weapon-panel.drag'))+'" aria-label="'+esc(t('weapon-panel.drag'))+'">⠿</button><div class="weapon-slots"></div>';
 const slots=element.querySelector('.weapon-slots'),grip=element.querySelector('.weapon-grip');
 function position(){
  if(element.hidden)return;
  const area=game.getBoundingClientRect(),main=bar.getBoundingClientRect(),settings=getSettings();
  element.dataset.docked=String(!settings.weaponPanelPosition&&!moving);
  const size=bar.querySelector('button')?.getBoundingClientRect().width||63;
  const capacity=Math.max(1,Math.floor((main.left-area.left-42)/(size+6))),count=slots.children.length;
  const columns=Math.max(1,Math.ceil(count/Math.max(1,Math.ceil(count/capacity))));
  slots.style.gridTemplateColumns='repeat('+columns+', '+size+'px)';
  const width=element.offsetWidth,height=element.offsetHeight;
  const maxX=Math.max(0,area.width-width-12),maxY=Math.max(0,area.height-height-12),saved=settings.weaponPanelPosition;
  let x=moving?.x??(saved?saved.x*maxX:main.left-area.left-width-12),
   y=moving?.y??(saved?saved.y*maxY:main.bottom-area.top-height);
  x=Math.max(0,Math.min(maxX,x));y=Math.max(0,Math.min(maxY,y));
  element.style.left=x+'px';element.style.top=y+'px';
  game.dispatchEvent(new Event('hud-layout'));
 }
 function update(){
  const actor=getActor(),settings=getSettings(),choices=weaponChoices(actor,settings.weaponOrder);
  const hidden=!settings.showWeapons||!choices.length;
  let layout=element.hidden!==hidden;element.hidden=hidden;
  const next=JSON.stringify([actor.id,actor.type,actor.alive,choices.map(c=>[c.id,c.type,c.item.enchant])]);
  if(!moving&&!dragged&&signature!==next){
   signature=next;layout=true;
   slots.innerHTML=choices.map(({id,item,type})=>'<button type="button" draggable="true" data-weapon-type="'+type+'" title="'+esc(item.name)+'" aria-pressed="'+(actor.equipment.weapon===id)+'" '+(!actor.alive?'disabled':'')+'><span class="ability">'+itemIcon(item)+'</span><small>'+esc(t(['class-change','class-'+type].join('.')))+'</small></button>').join('');
  }
  if(layout||moving)position();
 }
 element.addEventListener('click',event=>{
  if(performance.now()<suppressClick)return;
  const type=event.target.closest('[data-weapon-type]')?.dataset.weaponType;
  const choice=type&&weaponChoices(getActor()).find(c=>c.type===type);
  if(choice)equip(choice.id);
 });
 grip.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;
  event.preventDefault();event.stopPropagation();
  const area=game.getBoundingClientRect(),box=element.getBoundingClientRect();
  moving={x:box.left-area.left,y:box.top-area.top,startX:event.clientX,startY:event.clientY};
  grip.setPointerCapture(event.pointerId);element.classList.add('moving');
 });
 grip.addEventListener('pointermove',event=>{
  if(!moving)return;
  moving.x+=event.clientX-moving.startX;moving.y+=event.clientY-moving.startY;
  moving.startX=event.clientX;moving.startY=event.clientY;position();
 });
 function finishMove(){
  if(!moving)return;
  const area=game.getBoundingClientRect(),box=element.getBoundingClientRect();
  getSettings().weaponPanelPosition={x:(box.left-area.left)/Math.max(1,area.width-box.width-12),y:(box.top-area.top)/Math.max(1,area.height-box.height-12)};
  moving=null;element.classList.remove('moving');storeSettings();
 }
 grip.addEventListener('pointerup',finishMove);grip.addEventListener('pointercancel',finishMove);
 element.addEventListener('dragstart',event=>{
  dragged=event.target.closest('[data-weapon-type]')?.dataset.weaponType;
  if(!dragged){event.preventDefault();return;}
  event.dataTransfer.setData('application/x-ashenford-weapon',dragged);event.dataTransfer.effectAllowed='move';
 });
 element.addEventListener('dragover',event=>{
  if(dragged&&event.target.closest('[data-weapon-type]'))event.preventDefault();
 });
 element.addEventListener('drop',event=>{
  const to=event.target.closest('[data-weapon-type]')?.dataset.weaponType;
  if(!dragged||!to)return;
  event.preventDefault();getSettings().weaponOrder=reorderWeapons(getSettings().weaponOrder,dragged,to);
  dragged=null;signature='';storeSettings();update();
 });
 element.addEventListener('dragend',()=>{dragged=null;suppressClick=performance.now()+150;update();});
 window.addEventListener('resize',position);
 return{update};
}

export function bindSkillDragging(root,{actor,changed}){
 let source=null,suppressClick=0;
 const slot=target=>target.closest('#actionbar [data-index],#extraActionbar [data-index]');
 root.addEventListener('dragstart',event=>{
  const button=slot(event.target),index=Number(button?.dataset.index);
  if(!button||index<1||!actor().hotbar[index])return;
  source=index;event.dataTransfer.setData('application/x-ashenford-skill',String(index));event.dataTransfer.effectAllowed='move';
 });
 root.addEventListener('dragover',event=>{if(source!==null&&Number(slot(event.target)?.dataset.index)>0)event.preventDefault();});
 root.addEventListener('drop',event=>{
  const target=slot(event.target);
  if(source===null||!target)return;
  event.preventDefault();if(swapHotbar(actor(),source,Number(target.dataset.index)))changed();
  source=null;suppressClick=performance.now()+150;
 });
 root.addEventListener('dragend',()=>{if(source!==null){source=null;suppressClick=performance.now()+150;}});
 root.addEventListener('click',event=>{if(slot(event.target)&&performance.now()<suppressClick){event.stopImmediatePropagation();event.preventDefault();}},true);
}
