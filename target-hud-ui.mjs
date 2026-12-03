import{localeTag}from'./language/index.mjs';

const formats=new Map();
export function targetResourceText(value,maximum,kind='HP'){
 const locale=localeTag();
 if(!formats.has(locale))formats.set(locale,new Intl.NumberFormat(locale,{maximumFractionDigits:0}));
 const format=formats.get(locale),round=kind==='MP'?Math.floor:Math.ceil;
 return format.format(round(Math.max(0,value)))+' / '+format.format(round(Math.max(0,maximum)))+' '+kind;
}

// The card can scroll its effects without clipping their descriptions or creating
// scrollbars from invisible, absolutely positioned inline tooltip elements.
export function bindTargetEffectTooltips(root){
 const tooltip=document.createElement('div');
 tooltip.id='targetEffectTooltip';tooltip.className='target-effect-tooltip';tooltip.role='tooltip';tooltip.hidden=true;
 document.body.append(tooltip);
 let active=null;
 const hide=()=>{active?.removeAttribute('aria-describedby');active=null;tooltip.hidden=true;};
 const show=tile=>{
  const source=tile?.querySelector('.effect-tooltip');
  if(!source||!root.contains(tile)||root.closest('[hidden]'))return hide();
  if(active!==tile)active?.removeAttribute('aria-describedby');
  active=tile;active.setAttribute('aria-describedby',tooltip.id);
  if(tooltip.innerHTML!==source.innerHTML)tooltip.innerHTML=source.innerHTML;
  tooltip.hidden=false;
  const box=tile.getBoundingClientRect(),width=tooltip.offsetWidth,height=tooltip.offsetHeight;
  const left=Math.max(8,Math.min(box.right-width,window.innerWidth-width-8));
  const below=box.bottom+8,top=below+height<=window.innerHeight-8?below:Math.max(8,box.top-height-8);
  tooltip.style.left=Math.round(left)+'px';tooltip.style.top=Math.round(top)+'px';
 };
 root.addEventListener('pointerover',event=>show(event.target.closest('.effect-tile')));
 root.addEventListener('pointerout',event=>{
  if(event.target.closest('.effect-tile')!==event.relatedTarget?.closest?.('.effect-tile'))hide();
 });
 root.addEventListener('focusin',event=>show(event.target.closest('.effect-tile')));
 root.addEventListener('focusout',hide);
 root.addEventListener('scroll',hide,{passive:true});
 root.addEventListener('keydown',event=>{if(event.key==='Escape')hide();});
 return {hide,refresh(){if(active)show(root.querySelector('.effect-tile:hover,.effect-tile:focus-visible'));}};
}
