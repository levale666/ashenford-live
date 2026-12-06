import{t as localize}from'./language/index.mjs';
import{extendMaps,routeMaps,closestTown}from'./maps-v4.mjs';
import{DUNGEON_MENTOR,DUNGEON_TOWN}from'./dungeon-rules.mjs';
import{BARD_NPC}from'./bard-service-rules.mjs';
export{routeMaps,closestTown};
export const WORLD_W=15360,WORLD_H=10240,CELL=80;
export const HOME={x:1400,y:1350};
export function random(seed=47){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const MAPS={starter:{name:localize("world.forest-frontier"),range:'1–5',width:WORLD_W,height:WORLD_H,home:HOME,seed:21026,mobs:180,bots:36,portals:[{id:'toTown',name:localize("world.brightwood-town"),x:180,y:1350,to:'town',arrival:{x:2550,y:1024}},{id:'toHighlands',name:localize("world.deep-woods-6-10"),x:15180,y:5200,to:'highlands',arrival:{x:400,y:5200}}]},highlands:{name:localize("world.deep-woods"),range:'6–10',width:WORLD_W,height:WORLD_H,home:{x:600,y:5200},seed:83271,mobs:160,bots:30,portals:[{id:'toStarter',name:localize("world.forest-frontier-1-5"),x:180,y:5200,to:'starter',arrival:{x:14850,y:5200}}]},town:{name:localize("index.brightwood"),range:localize("app.town-2"),width:3072,height:2048,home:{x:1550,y:1100},seed:981,mobs:0,bots:0,portals:[{id:'toFields',name:localize("world.forest-frontier-1-5"),x:2890,y:1024,to:'starter',arrival:{x:430,y:1350}}]}};
MAPS.pvp={name:localize("world.dusk-wastes"),range:'6–10 · PvP ×2',width:WORLD_W,height:WORLD_H,home:{x:450,y:5200},seed:5271,mobs:140,portals:[{id:'toTown',name:localize("index.brightwood"),x:180,y:5200,to:'town',arrival:{x:430,y:1024}}]};
MAPS.town.portals.push({id:'toPvp',name:localize("world.dusk-wastes-pvp"),x:180,y:1024,to:'pvp',arrival:{x:450,y:5200}});
extendMaps(MAPS);
export const REGIONS=[{name:localize("world.quiet-copse"),x:1400,y:1350,level:1,color:'#b2bd79'},{name:localize("world.honey-meadows"),x:4200,y:2000,level:2,color:'#c4b16c'},{name:localize("world.hunters-trail"),x:2400,y:5200,level:2,color:'#9eae67'},{name:localize("world.birch-road"),x:7200,y:4600,level:3,color:'#b9ae76'},{name:localize("world.stone-circle"),x:11500,y:2200,level:4,color:'#a8ad95'},{name:localize("world.old-guardhouses"),x:5200,y:8200,level:3,color:'#ac9d76'},{name:localize("world.wolf-hollow"),x:12600,y:5700,level:4,color:'#7c9787'},{name:localize("world.forgotten-frontier"),x:11500,y:8700,level:5,color:'#879777'}];
export const ROADS=[[[180,1350],[1400,1350],[4200,2000],[7200,3300],[11500,2200],[14500,2600]],[[1400,1350],[2400,5200],[5200,8200],[11500,8700],[14500,8000]],[[7200,3300],[7200,4600],[5200,8200]],[[2400,5200],[7200,4600],[12600,5700],[15180,5200]],[[11500,2200],[12600,5700],[11500,8700]]];
export function regionAt(x,y,regions=REGIONS){return regions.reduce((a,b)=>distance({x,y},a)<distance({x,y},b)?a:b);}
function segmentDistance(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((p.x-a[0])*dx+(p.y-a[1])*dy)/(dx*dx+dy*dy),0,1);return Math.hypot(p.x-a[0]-t*dx,p.y-a[1]-t*dy);}
export function roadDistance(p,roads=ROADS){let d=Infinity;for(const road of roads)for(let i=1;i<road.length;i++)d=Math.min(d,segmentDistance(p,road[i-1],road[i]));return d;}
// Keep the seeded scenery so existing maps retain their landmarks.
const OPEN_SCENERY_EDGE={
 pvp:'west',ruinsDeep:'east',spiders:'west',fallenStars:'west',lakes:'west',
 phantom:'west',demons:'east',castle:'west',mines:'west'
};
export function createTerrain(mapId='starter'){
 const config=MAPS[mapId]||MAPS.starter,{width,height,home}=config,rng=random(config.seed),props=[];
 const regions=config.arena?[{name:config.name,x:width/2,y:height/2,level:config.minLevel,color:'#74657c'}]:config.city?[{name:localize("world.tree-square"),x:1536,y:1024,level:0,color:'#c4cf93'}]:config.minLevel>=6?REGIONS.map((r,i)=>({...r,name:[localize("world.forest-gate"),localize("world.orc-watch"),localize("world.old-camp"),localize("world.spore-hollow"),localize("world.giants-thicket"),localize("world.green-rot"),localize("world.clan-frontier"),localize("world.mushroom-crown")][i],level:config.minLevel+Math.min(4,Math.floor(i*5/8)),color:'#738b77'})):REGIONS;
 if(config.tier===2&&!config.city)regions.forEach((r,i)=>{r.name=(config.pvp?[localize("world.broken-gates"),localize("world.bone-watch"),localize("world.ash-square"),localize("world.tombs"),localize("world.hall-of-runes"),localize("world.dark-arches"),localize("world.fallen-tower"),localize("world.citadel")]:[localize("world.ancient-grove"),localize("world.sunlit-spring"),localize("world.green-watch"),localize("world.sylph-trail"),localize("world.deer-circle"),localize("world.giant-roots"),localize("world.ancient-heart"),localize("world.sacred-glade")])[i];r.color=config.pvp?'#77647e':'#9daf78';});
 if(config.tier===3&&!config.city){const themes={beetlePit:['#9b8660',localize("maps-v060.beetle-pit")],ogres:['#af8b62',localize("world.ogre-camp")],spiders:['#a6a6b4',localize("world.spiderwood")],fallen:['#999b91',localize("world.valley-of-bones")],shadows:['#7c709d',localize("maps-v4.shadow-trail")],stones:['#c5b698',localize("world.whispering-stones")],stars:['#a6acd1',localize("world.star-hollow")],lakes:['#81a5ae',localize("maps-v4.mourning-lakes")],phantom:['#a8a5c7',localize("world.ghost-mirror")],crypt:['#8e829b',localize("world.king-s-crypt")],demons:['#647f9b',localize("world.elemental-bastion")],castle:['#8b647d',localize("world.bride-s-courtyard")],mines:['#b8a45a',localize("world.gold-vein")],ashes:['#8e7771',localize("world.ashen-frontier")],exiles:['#9eaa96',localize("world.exile-quarter")]};const[color,name]=themes[config.biome];regions.forEach((r,i)=>{r.name=name+' · '+(i+1);r.color=color;r.level=config.minLevel+Math.floor(i*(config.maxLevel-config.minLevel)/7);});}
 const roads=config.arena?[]:config.city?[[[200,1024],[2890,1024]],[[1536,200],[1536,1850]],[[650,600],[2400,600],[2400,1500],[650,1500],[650,600]]]:[...ROADS,[[180,5200],[2400,5200]]];
 if(mapId==='beetlePit')roads.push([[7680,180],[7680,2500],[7200,4600]]);if(mapId==='spiders')roads.push([[7680,10060],[7680,9440],[11500,8700]]);
 if(mapId==='stones')roads.push([[7680,10060],[7680,9440],[11500,8700]]);
 function add(kind,x,y,size){props.push({id:props.length,kind,x,y,size,solid:false});}
 // Keep the established decorative density per unit of area.
 const attempts=config.arena?0:config.city?150:4200,openEdge=OPEN_SCENERY_EDGE[mapId];
 for(let i=0;i<attempts;i++){
 const x=120+rng()*(width-240),y=120+rng()*(height-240),p={x,y};
 const openScenery=openEdge==='west'&&x<1100||openEdge==='east'&&x>width-1100;
 if(openScenery||distance(p,home)<330||roadDistance(p,roads)<150||config.portals.some(g=>distance(g,p)<350)||config.city&&x>500&&x<2550&&y>400&&y<1650)continue;
 const noise=Math.sin(x/490)+Math.cos(y/430)+Math.sin((x+y)/310),kind=noise>.6?Math.floor(rng()*3):rng()<.65?4:rng()<.5?3:5;
 add(kind,x,y,kind<3?160+rng()*80:kind===4?38+rng()*35:60+rng()*45);
 }
 if(config.pvp&&config.tier===1)regions.forEach((r,i)=>{r.name=[localize("world.western-frontier"),localize("world.ashen-ford"),localize("world.dry-roots"),localize("world.bone-hollow"),localize("world.dead-guards"),localize("world.night-hollow"),localize("world.broken-crown"),localize("world.twilight-reach")][i];r.color='#746478';});
 const npcs=[],buildings=[];
 if(config.city){
  for(const [kind,x,y,size]of[[5,1536,930,570],[0,650,650,260],[0,2250,650,260],[1,1050,900,220],[2,1950,900,230],[3,1050,1400,210],[4,1950,1400,240]])buildings.push({kind,x,y,size});
  for(const [shop,x,y]of[['weapons',1080,1020],['armor',1960,1020],['supplies',1080,1510],['skills',1970,1520],['market',650,1240],['smith',2350,1250],['flight',1536,1380]])npcs.push({shop,x,y});
  if(mapId===DUNGEON_TOWN)npcs.push(DUNGEON_MENTOR);
  npcs.push(BARD_NPC);
 }else if(!config.arena)for(const r of regions){add(6,r.x-180,r.y-140,175);add(7,r.x+170,r.y+180,90);}
 /*
 Former collision navigation, retained if solid obstacles return.
 It used blocked cells allocated by createTerrain and marked by add().

 function walkable(x,y){return x>65&&y>65&&x<width-65&&y<height-65&&!blocked[Math.floor(y/CELL)*cols+Math.floor(x/CELL)];}
 function nearest(x,y){x=clamp(Number(x)||home.x,100,width-100);y=clamp(Number(y)||home.y,100,height-100);if(walkable(x,y))return{x,y};for(let r=1;r<20;r++)for(let a=0;a<16;a++){const nx=x+Math.cos(a*Math.PI/8)*r*40,ny=y+Math.sin(a*Math.PI/8)*r*40;if(walkable(nx,ny))return{x:nx,y:ny};}return{...home};}
 // Exact grid traversal: smoothing and movement share the same corner rules.
 function clearLine(a,b){
  if(!walkable(a.x,a.y)||!walkable(b.x,b.y))return false;
  const dx=b.x-a.x,dy=b.y-a.y,sx=Math.sign(dx),sy=Math.sign(dy);
  let x=Math.floor(a.x/CELL),y=Math.floor(a.y/CELL),tx=dx?((x+(sx>0?1:0))*CELL-a.x)/dx:Infinity,ty=dy?((y+(sy>0?1:0))*CELL-a.y)/dy:Infinity;
  const stepx=dx?CELL/Math.abs(dx):Infinity,stepy=dy?CELL/Math.abs(dy):Infinity;
  while(Math.min(tx,ty)<=1+1e-12){
   if(Math.abs(tx-ty)<1e-12){if(blocked[y*cols+x+sx]||blocked[(y+sy)*cols+x])return false;x+=sx;y+=sy;tx+=stepx;ty+=stepy;}
   else if(tx<ty){x+=sx;tx+=stepx;}else{y+=sy;ty+=stepy;}
   if(blocked[y*cols+x])return false;
  }
  return true;
 }
 const cellPoint=i=>({x:clamp((i%cols+.5)*CELL,66,width-66),y:clamp((Math.floor(i/cols)+.5)*CELL,66,height-66)});
 let components;
 function componentAt(p){
  if(!walkable(p.x,p.y))return-1;
  // Terrain is static. Label once, then reject disconnected goals in O(1).
  if(!components){components=new Int32Array(cols*rows).fill(-1);const queue=new Int32Array(cols*rows);let label=0;
   for(let i=0;i<components.length;i++){if(blocked[i]||components[i]>=0)continue;let head=0,tail=1;queue[0]=i;components[i]=label;
    while(head<tail){const n=queue[head++],cx=n%cols,cy=Math.floor(n/cols);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=cx+dx,ny=cy+dy,ni=ny*cols+nx;if(nx<0||ny<0||nx>=cols||ny>=rows||blocked[ni]||components[ni]>=0||dx&&dy&&(blocked[cy*cols+nx]||blocked[ny*cols+cx]))continue;components[ni]=label;queue[tail++]=ni;}}
    label++;
   }
  }
  return components[Math.floor(p.y/CELL)*cols+Math.floor(p.x/CELL)];
 }
 const connected=(a,b)=>{const c=componentAt(a);return c>=0&&c===componentAt(b);};
 function path(start,end){const goal=nearest(end.x,end.y);if(!walkable(start.x,start.y))return[];if(clearLine(start,goal))return[goal];if(!connected(start,goal))return[];const si=Math.floor(start.y/CELL)*cols+Math.floor(start.x/CELL),ei=Math.floor(goal.y/CELL)*cols+Math.floor(goal.x/CELL),ex=ei%cols,ey=Math.floor(ei/cols),from=new Int32Array(cols*rows).fill(-1),g=new Float32Array(cols*rows).fill(Infinity),closed=new Uint8Array(cols*rows),heap=[];
 const heuristic=i=>Math.hypot(i%cols-ex,Math.floor(i/cols)-ey);
 function push(i,f){heap.push({i,f});let n=heap.length-1;while(n){const p=(n-1)>>1;if(heap[p].f<=f)break;[heap[p],heap[n]]=[heap[n],heap[p]];n=p;}}
 function pop(){const out=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let n=0;while(true){let c=n*2+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1].f<heap[c].f)c++;if(heap[n].f<=heap[c].f)break;[heap[n],heap[c]]=[heap[c],heap[n]];n=c;}}return out.i;}
 g[si]=0;push(si,heuristic(si));let found=false;
 while(heap.length){const c=pop();if(c===ei){found=true;break;}if(closed[c])continue;closed[c]=1;const cx=c%cols,cy=Math.floor(c/cols);
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=cx+dx,ny=cy+dy;if(nx<0||ny<0||nx>=cols||ny>=rows)continue;const ni=ny*cols+nx;if(blocked[ni]||closed[ni]||dx&&dy&&(blocked[cy*cols+nx]||blocked[ny*cols+cx]))continue;const ng=g[c]+(dx&&dy?1.414:1);if(ng<g[ni]){g[ni]=ng;from[ni]=c;push(ni,ng+heuristic(ni));}}}
 if(!found)return[];const route=[goal];let c=ei;while(c!==si&&from[c]!==-1){route.push(cellPoint(c));c=from[c];}route.reverse();const smooth=[];let a=start,i=0;while(i<route.length){let j=i;while(j+1<route.length&&clearLine(a,route[j+1]))j++;if(!clearLine(a,route[j]))return[];smooth.push(route[j]);a=route[j];i=j+1;}return smooth;}
 */
 const walkable=(x,y)=>x>65&&y>65&&x<width-65&&y<height-65;
 const nearest=(x,y)=>({x:clamp(Number(x)||home.x,100,width-100),y:clamp(Number(y)||home.y,100,height-100)});
 const inside=(a,b)=>walkable(a.x,a.y)&&walkable(b.x,b.y);
 const path=(start,end)=>[nearest(end.x,end.y)];
 return{...config,mapId,regions,roads,props,buildings,npcs,walkable,nearest,clearLine:inside,connected:inside,path};
}


