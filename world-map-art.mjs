import{t as localize}from'./language/index.mjs';
import{MAPS}from'./world.mjs';
import{isEllieMap,lateMapActive}from'./late-event-policy.mjs';
import{portalAvailable}from'./maps-v050.mjs';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Schematic positions, independent of physical terrain coordinates.
export const WORLD_MAP_LAYOUT={
 town:{x:170,y:310},starter:{x:490,y:200},highlands:{x:810,y:200},ancient:{x:1130,y:200},ancientDeep:{x:1450,y:200},
 pvp:{x:490,y:480},ruins:{x:810,y:480},ruinsDeep:{x:1130,y:480},mored:{x:1450,y:480},
 ogres:{x:1450,y:760},spiders:{x:1130,y:760},fallen:{x:810,y:760},shadows:{x:490,y:760},
 stones:{x:170,y:1040},wilten:{x:490,y:1040},lakes:{x:810,y:1040},crypt:{x:1130,y:1040},demons:{x:1450,y:1040},
 fallenStars:{x:170,y:1320},phantom:{x:490,y:1320},ashes:{x:810,y:1320},castle:{x:1130,y:1320},traden:{x:1450,y:1320},
 shadowArena:{x:170,y:1600},shadowApproach:{x:490,y:1600},beetlePit:{x:810,y:1600},exiles:{x:1130,y:1600},mines:{x:1450,y:1600}
};
export function worldMapEdges(){
 const seen=new Set(),edges=[];
 for(const[from,map]of Object.entries(MAPS))for(const gate of map.portals||[]){
  if(!MAPS[gate.to])continue;const key=[from,gate.to].sort().join('|');if(seen.has(key))continue;seen.add(key);
  edges.push({from,to:gate.to,...(gate.unlock?{unlock:gate.unlock}:{})});
 }
 return edges;
}
const special={beetlePit:localize("world-map-art.temporarily-closed"),ogres:localize("world-map-art.empowered-monsters"),spiders:localize("world-map-art.spider-event-entry-restrictions"),phantom:localize("world-map-art.200-reflections-after-spider"),crypt:localize("world-map-art.event-after-200-reflections"),castle:localize("world-map-art.clear-monsters-lich-dark-queen"),ashes:localize("world-map-art.after-defeating-the-dark-queen"),mines:localize("world-map-art.gold-with-no-penalties"),exiles:localize("world-map-art.growing-monster-population-no-penalties"),demons:localize("world-map-art.transformation-chains")};
const themes={
 dark:{bg:'#0d1d1c',land:'#142b27',ink:'#eee3bd',muted:'#9fad9b',gold:'#c4aa69',line:'#9c8d61',field:'#182f2a',pvp:'#39272b',event:'#30283f',city:'#343322',border:'#647360',water:'#487e82',tree:'#57705a',current:'#b0f1d0'},
 parchment:{bg:'#d9c49a',land:'#e7d7b3',ink:'#342d25',muted:'#746c51',gold:'#947641',line:'#7c7053',field:'#ddd9b3',pvp:'#dfc1ad',event:'#d1bfd1',city:'#e7d3a0',border:'#9d8b62',water:'#799899',tree:'#8b9970',current:'#275c42'},
 constellation:{bg:'#0d1427',land:'#15243a',ink:'#e0eafb',muted:'#99abc7',gold:'#d9c78c',line:'#6589aa',field:'#192d43',pvp:'#3a243b',event:'#302d50',city:'#2b354c',border:'#5c7291',water:'#344f78',tree:'#6d86a8',current:'#8de7ff'}
};
function splitName(text,max=18){
 const words=String(text).replace(/ · /g,' ').split(' '),lines=[];let line='';
 for(const word of words){if(line&&(line+' '+word).length>max){lines.push(line);line=word;}else line+=(line?' ':'')+word;}
 if(line)lines.push(line);return lines;
}
function caption(map){return map.city?localize("world-map-art.town-travel"):(map.range?.split(' · ')[0]||map.minLevel+'–'+map.maxLevel)+'  ·  '+(map.pvp?'PvP':'PvE');}
function eventCaption(id,sim){
 if(id==='beetlePit')return lateMapActive(sim,id)?localize("world-map-art.golden-beetle-event"):localize("dungeon-ui.entrance-closed");
 if(id==='shadowApproach')return lateMapActive(sim,id)?localize("world-map-art.shadow-hunt"):localize("dungeon-ui.entrance-closed");
 if(id==='shadowArena')return lateMapActive(sim,id)?localize("world-map-art.clan-battle-underway"):localize("world-map-art.moved-after-the-hunt");
 if(isEllieMap(sim,id))return localize("world-map-art.ellie-sue-event");
 if(id==='spiders'&&['wave','boss'].includes(sim.spiderEvent?.phase))return sim.spiderEvent.phase==='boss'?localize("world-map-art.giant-spider-event"):localize("world-map-art.hunt-event-in-progress");
 if(id==='crypt'&&['wave','boss'].includes(sim.cryptEvent?.phase))return sim.cryptEvent.phase==='boss'?localize("world-map-art.lich-event"):localize("world-map-art.hunt-event-in-progress");
 if(id==='castle'&&sim.castleEvent?.phase==='boss')return localize("world-map-art.dark-queen-event");
 if(id==='castle'&&sim.castleEvent?.phase==='armed')return localize("world-map-art.cleared-waiting-for-lich-victory");
 if(id==='phantom'&&sim.ghostHunt?.active)return localize("world-map-art.reflections-have-appeared-hunt");
 return special[id]||'';
}
function symbol(id,map){
 if(map.city)return'<path d="M-25 17V-6h9v-15h9v15h14v-15h9v15h9v23ZM-28 17h56M-7 17V3H7v14M-17-22l5-7 5 7m14 0 5-7 5 7"/>';
 if(id==='beetlePit')return'<ellipse cx="0" cy="0" rx="14" ry="23"/><path d="M0-20v40M-14-12l-13-8m13 17-15 1m15 10-13 11M14-12l13-8M14-3l15 1M14 8l13 11"/>';
 if(id==='spiders')return'<path d="M0-24v48M-24 0h48M-17-17l34 34M17-17l-34 34M0-16l11 5 5 11-5 11-11 5-11-5-5-11 5-11ZM0-7l7 7-7 7-7-7Z"/>';
 if(['phantom','shadows','fallen'].includes(id))return'<path d="M-17 20V-4q0-21 17-21T17-4v24l-8-5-9 7-9-7ZM-7-6v5M7-6v5"/>';
 if(id==='crypt'||id==='castle'||id==='ruins'||id==='ruinsDeep')return'<path d="M-24 21V-9h9v-11h7v11H8v-11h7v11h9v30ZM-8 21V3q8-12 16 0v18M-27 21h54"/>';
 if(id==='mines')return'<path d="m-23 13 9-31 19-5 19 33-18 15Zm9-31L-4 3l9-26M-23 13-4 3 24 10M-4 3l10 22"/>';
 if(id==='fallenStars')return'<path d="m0-26 6 18 19 1-15 12 5 18L0 12l-15 11 5-18-15-12 19-1ZM-25 24l9-2m36-3 8 8"/>';
 if(id==='stones')return'<path d="M-23 20v-33l12-9 10 10v32Zm27 0v-42l11-7 10 11v38ZM-17-5l8-5m19 3 7 6M-28 21h59"/>';
 if(id==='lakes')return'<path d="M-28 9q9-11 19 0t19 0 19 0M-28 20q9-11 19 0t19 0 19 0M-13-4l13-23L13-4Z"/>';
 if(id==='demons'||id==='ashes')return'<path d="m-19-25 6 16Q0-16 13-9l6-16 2 24-8 19-13 8-13-8-8-19ZM-12-1l8 5m16-5-8 5M-5 16h10"/>';
 if(id==='exiles')return'<path d="M-23 20V-7L-9-20 5-7v27m0-8H-23M8 20V0l9-11L28 0v20M-16 20V4h8v16M13 20V5h8v15"/>';
 if(id==='ogres')return'<path d="M-21 18-13-7l8-4 5-14 5 14 8 4 8 25ZM-14-8l-9-13m37 13 9-13M-8 4h4m8 0h4M-7 15H7"/>';
 return'<path d="M0-29-20 0h10l-17 17h21v11H6V17h21L10 0h10ZM-14 28h28"/>';
}
function decoration(theme,kind){
 let result='';
 if(kind==='constellation'){
  for(let i=0;i<90;i++){const x=48+(i*193)%1570,y=75+(i*277)%1630;result+=`<circle cx="${x}" cy="${y}" r="${i%7===0?2:1}" fill="${theme.muted}" opacity=".35"/>`;}
  return result+'<circle cx="825" cy="910" r="720" fill="none" stroke="'+theme.line+'" stroke-width="1" opacity=".12"/><circle cx="825" cy="910" r="560" fill="none" stroke="'+theme.line+'" stroke-dasharray="4 20" opacity=".18"/>';
 }
 result+='<g fill="none" stroke="'+theme.water+'" stroke-linecap="round" opacity=".18"><path d="M365 70Q220 480 390 660T1000 930T1010 1750" stroke-width="28"/><path d="M365 70Q220 480 390 660T1000 930T1010 1750" stroke-width="3" stroke-dasharray="10 20"/></g>';
 for(const[x,y]of[[180,660],[930,600],[140,870],[670,1480],[1450,900],[850,1730]]){
  result+=`<g transform="translate(${x} ${y})" fill="none" stroke="${theme.tree}" opacity=".3" stroke-width="2">`;
  for(let j=0;j<5;j++)result+=`<path d="M${j*27-62} 25l15-35 15 35m-15-35v45M${j*27-68} 20l21-48 21 48"/>`;
  result+='</g>';
 }
 for(const[x,y]of[[760,335],[180,1510],[1280,620],[850,885],[710,1655]])result+=`<g transform="translate(${x} ${y})" fill="none" stroke="${theme.tree}" opacity=".34" stroke-width="2"><path d="m-85 28 46-76 38 76 41-60 45 60M-39-48l-1 48 15-21m65-11L29 6l16-7M-96 32h192"/></g>`;
 return result;
}
function routePath(a,b){
 const dx=b.x-a.x,dy=b.y-a.y;
 if(Math.abs(dx)>Math.abs(dy)*1.4){const sx=Math.sign(dx),x=a.x+sx*133,ex=b.x-sx*133;return`M${x} ${a.y}C${(x+ex)/2} ${a.y} ${(x+ex)/2} ${b.y} ${ex} ${b.y}`;}
 const sy=Math.sign(dy),y=a.y+sy*88,ey=b.y-sy*88;return`M${a.x} ${y}C${a.x} ${(y+ey)/2} ${b.x} ${(y+ey)/2} ${b.x} ${ey}`;
}
function transitPath(a,b){
 const dx=b.x-a.x,dy=b.y-a.y;
 if(!dy)return`M${a.x+Math.sign(dx)*133} ${a.y}H${b.x-Math.sign(dx)*133}`;
 if(!dx)return`M${a.x} ${a.y+Math.sign(dy)*88}V${b.y-Math.sign(dy)*88}`;
 const y=a.y+Math.sign(dy)*88,ey=b.y-Math.sign(dy)*88,mid=(y+ey)/2;
 return`M${a.x} ${y}V${mid}H${b.x}V${ey}`;
}
export function worldMapSvg(sim={},style='dark'){
 const theme=themes[style]||themes.dark,current=sim.player?.mapId,unlocked=!!sim.castleEvent?.ashesUnlocked,W=1620,H=1790;
 let svg=`<svg xmlns="http://www.w3.org/2000/svg" class="world-atlas-svg" viewBox="0 0 ${W} ${H}${("\" role=\"group\" aria-label=\"" + localize("world-map-art.all-areas") + "\" style=\"display:block;width:100%;min-width:900px;height:auto\">")}<defs><radialGradient id="atlasLand"><stop stop-color="${theme.land}"/><stop offset="1" stop-color="${theme.bg}"/></radialGradient><linearGradient id="atlasCard" x2="0" y2="1"><stop stop-color="${theme.land}"/><stop offset="1" stop-color="${theme.bg}"/></linearGradient><filter id="atlasGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter></defs><style>.atlas-node{cursor:pointer;outline:none}.atlas-node:hover .atlas-card,.atlas-node:focus .atlas-card{stroke:${theme.current};stroke-width:3.5}.atlas-node:hover .atlas-name,.atlas-node:focus .atlas-name{fill:${theme.current}}.atlas-node text{pointer-events:none}.atlas-node[aria-disabled=true]{opacity:.48}.atlas-link{fill:none;stroke:${theme.line};stroke-width:${style==='constellation'?5:3};stroke-linecap:round;opacity:.72}.atlas-name{font-family:Georgia,serif;font-size:24px;font-weight:600;fill:${theme.ink}}.atlas-meta{font-family:Arial,sans-serif;font-size:18px;letter-spacing:.6px}.atlas-condition{font-family:Arial,sans-serif;font-size:15.5px;fill:${theme.muted}}.atlas-current{font:700 14px Arial;fill:${theme.current};letter-spacing:1.4px}</style><rect width="${W}" height="${H}" rx="18" fill="url(#atlasLand)"/><rect x="20" y="20" width="${W-40}" height="${H-40}" rx="12" fill="none" stroke="${theme.gold}" stroke-opacity=".55"/><rect x="28" y="28" width="${W-56}" height="${H-56}" rx="8" fill="none" stroke="${theme.gold}" stroke-opacity=".16"/>`;
 svg+=decoration(theme,style);
 svg+=`<text x="62" y="75" fill="${theme.gold}${("\" font-family=\"Georgia,serif\" font-size=\"35\" letter-spacing=\"4\">" + localize("world-map-art.ashenford-atlas"))}</text><text x="65" y="106" fill="${theme.muted}${("\" font-family=\"Arial,sans-serif\" font-size=\"18\">" + localize("world-map-art.atlas-subtitle"))}</text><g transform="translate(1510 86)" stroke="${theme.gold}" fill="none" opacity=".7"><path d="M0-38V38M-38 0h76M-26-26l52 52M26-26l-52 52"/><path d="m0-29 7 29-7 29-7-29Z"/><circle r="18"/></g>`;
 for(const e of worldMapEdges()){
  const a=WORLD_MAP_LAYOUT[e.from],b=WORLD_MAP_LAYOUT[e.to];if(!a||!b)continue;
  svg+=`<path class="atlas-link" data-map-edge="${esc([e.from,e.to].sort().join('|'))}" d="${style==='constellation'?transitPath(a,b):routePath(a,b)}"${(!portalAvailable(sim,e))?' stroke-dasharray="8 10"':''}/>`;
 }
 for(const[id,base]of Object.entries(MAPS)){
  const map=sim.terrains?.[id]||(isEllieMap(sim,id)?{...base,pvp:true}:base);
  const p=WORLD_MAP_LAYOUT[id];if(!p)continue;const closed=(id==='beetlePit'||id==='shadowApproach')&&!lateMapActive(sim,id)||id==='shadowArena'||id==='ashes'&&!unlocked,here=id===current,condition=eventCaption(id,sim),isEvent=['spiders','phantom','crypt','castle','beetlePit','shadowApproach','shadowArena'].includes(id)||isEllieMap(sim,id),tone=map.city?theme.gold:map.pvp?'#da9c98':style==='parchment'?'#536d43':'#a8c3a1',fill=map.city?theme.city:isEvent?theme.event:map.pvp?theme.pvp:theme.field,lines=splitName(map.name),nameY=lines.length>1?-10:3;
  svg+=`<g class="atlas-node${here?' is-current':''}" role="button" tabindex="0" data-do="atlasTravel" data-value="${esc(id)}" data-map-id="${esc(id)}" aria-label="${esc(map.name+' · '+caption(map)+(closed?(" " + localize("world-map-art.currently-closed")):''))}"${closed?' aria-disabled="true"':''} transform="translate(${p.x} ${p.y})"><title>${esc(map.name+' · '+caption(map)+(condition?' · '+condition:'')+(closed&&id==='ashes'?(" " + localize("world-map-art.locked-until-the-dark-queen-is")):''))}</title>`;
  if(here)svg+=`<rect x="-136" y="-89" width="272" height="178" rx="12" fill="none" stroke="${theme.current}" stroke-width="7" opacity=".12" filter="url(#atlasGlow)"/>`;
  svg+=`<rect class="atlas-card" x="-132" y="-85" width="264" height="170" rx="${style==='constellation'?28:8}" fill="${fill}" stroke="${here?theme.current:theme.border}" stroke-width="${here?2.5:1.3}"/><path d="M-120-70h18M-120-70v17M120-70h-18M120-70v17M-120 70h18M-120 70v-17M120 70h-18M120 70v-17" fill="none" stroke="${theme.gold}" stroke-opacity=".4"/>`;
  svg+=`<g transform="translate(0 -50) scale(.75)" fill="none" stroke="${tone}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${symbol(id,map)}</g>`;
  lines.forEach((line,index)=>{svg+=`<text class="atlas-name" text-anchor="middle" y="${nameY+index*27}"${line.length>14?' textLength="236" lengthAdjust="spacingAndGlyphs"':''}>${esc(line)}</text>`;});
  const metaY=nameY+(lines.length-1)*27+30;
  svg+=`<text class="atlas-meta" text-anchor="middle" y="${metaY}" fill="${tone}">${esc(caption(map))}</text>`;
  if(condition)svg+=`<text class="atlas-condition" text-anchor="middle" y="${metaY+25}" textLength="${condition.length>30?236:Math.min(236,condition.length*8)}" lengthAdjust="spacingAndGlyphs">${esc(condition)}</text>`;
  if(here)svg+=`<text class="atlas-current" text-anchor="middle" y="-95">${localize("world-map-art.you-are-here")}</text>`;
  if(closed)svg+=`<g transform="translate(108 -64)" stroke="${theme.ink}" fill="none" stroke-width="2"><rect x="-8" y="0" width="16" height="13" rx="2"/><path d="M-5 0v-5a5 5 0 0 1 10 0v5"/></g>`;
  svg+='</g>';
 }
 svg+=`<g transform="translate(65 1730)" font-family="Arial,sans-serif" font-size="17" fill="${theme.muted}"><circle r="5" fill="${theme.gold}"/><text x="14" y="6">${localize("beetle-pit.town")}</text><circle cx="132" r="5" fill="${style==='parchment'?'#536d43':'#a8c3a1'}"/><text x="146" y="6">PvE</text><circle cx="235" r="5" fill="#da9c98"/><text x="249" y="6">PvP</text><path d="M335 0h42" stroke="${theme.line}" stroke-width="3"/><text x="390" y="6">${localize("world-map-art.travel")}</text><path d="M530 0h42" stroke="${theme.line}" stroke-width="3" stroke-dasharray="6 7"/><text x="585" y="6">${localize("world-map-art.opens-during-an-event")}</text></g><text x="1555" y="1755" text-anchor="end" font-family="Georgia,serif" font-style="italic" font-size="16" fill="${theme.muted}">${localize("world-map-art.choose-an-area-to-travel-to")}</text></svg>`;
 return svg;
}
export function worldMapMarkup(sim){return'<div class="world-atlas-scroll" style="overflow:auto;border-radius:10px">'+worldMapSvg(sim,'dark')+'</div>';}
