import{actorDisplayName}from'./hero-appearance.mjs';
import{t as localize}from'./language/index.mjs';
import{RasterCache}from'./render-cache.mjs';
import{drawTournamentFloor}from'./tournament-art.mjs';
import{drawDungeonGate,drawDungeonRoom}from'./dungeon-art.mjs';
import{DUNGEON_MAP,DUNGEON_MENTOR,DUNGEON_TOWN,sameDungeonInstance}from'./dungeon-rules.mjs';
import{dungeonWindow,dungeonsEnabled}from'./dungeons.mjs';
import{portalAvailable}from'./maps-v050.mjs';
import{heroAsset,DEFAULT_GENDER,genderFor,LEGACY_REST_CLASSES,NEW_HERO_ASSETS}from'./hero-appearance.mjs';
import{equipmentAsset}from'./equipment-appearance.mjs';
import{buildingAssetKey,mobAssetKey,sceneAssetKeys}from'./scene-assets.mjs';
import{clamp,distance,random}from'./world.mjs';
import{CLASSES}from'./engine.mjs';
import{MAP_COLORS,mapRelation,clanColor,actorNameColor,actorHealthColor,inSquad,mapActors}from'./map-presentation.mjs';
import{DISPLAY_DEFAULTS,showActorLabels,showOverheadEffects}from'./display-settings.mjs';
import{MOB_TYPES,SHOPS,activeEffectIcons}from'./rules.mjs';
export async function loadImage(src){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error(`${localize("renderer.failed-to-load")} ${src}`));i.src=src;});}
// Identify complete silhouettes instead of clipping long weapons at grid boundaries.
export function buildAtlas(image,cols=6,rows=4){
  const temp=document.createElement('canvas');temp.width=image.width;temp.height=image.height;
  const tc=temp.getContext('2d',{willReadFrequently:true});tc.drawImage(image,0,0);
  const pixels=tc.getImageData(0,0,image.width,image.height),data=pixels.data,w=image.width,h=image.height,N=w*h;
  const labels=new Int32Array(N),queue=new Int32Array(N),parts=[];let id=0;
  for(let i=0;i<N;i++){
    if(labels[i]||data[i*4+3]<85)continue;
    id++;let head=0,tail=1;queue[0]=i;labels[i]=id;let minX=w,minY=h,maxX=0,maxY=0,count=0,sx=0,sy=0;
    while(head<tail){const q=queue[head++],x=q%w,y=(q/w)|0;count++;sx+=x;sy+=y;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      for(const next of [q-1,q+1,q-w,q+w]){if(next<0||next>=N||labels[next]||data[next*4+3]<85)continue;if(Math.abs(next%w-x)>1)continue;labels[next]=id;queue[tail++]=next;}
    }
    if(count>200)parts.push({id,count,minX,minY,maxX,maxY,cx:sx/count,cy:sy/count});
  }
  const cw=w/cols,ch=h/rows,frames=[];
  const counts=parts.map(p=>p.count).sort((a,b)=>a-b),medianCount=counts[(counts.length/2)|0];
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const candidates=parts.filter(p=>Math.floor(p.cx/cw)===c&&Math.floor(p.cy/ch)===r).sort((a,b)=>b.count-a.count);
    let p=candidates[0]||parts.find(p=>Math.floor(p.cy/ch)===r&&p.minX<(c+.5)*cw&&p.maxX>(c+.5)*cw);
    if(!p){frames.push({image,x:c*cw,y:r*ch,w:cw,h:ch,ax:cw/2,ay:ch});continue;}
    // A weapon can touch the next silhouette in the generated atlas. Separate
    // those joined figures at the cell edge instead of drawing a second body.
    if(p.maxX-p.minX>cw*1.5&&p.count>medianCount*1.5)p={...p,minX:Math.max(p.minX,Math.ceil(c*cw)+3),maxX:Math.min(p.maxX,Math.floor((c+1)*cw)-4)};
    const minX=Math.max(0,p.minX-3),minY=Math.max(0,p.minY-3),fw=Math.min(w-minX,p.maxX-minX+4),fh=Math.min(h-minY,p.maxY-minY+4);
    const out=document.createElement('canvas');out.width=fw;out.height=fh;const oc=out.getContext('2d'),od=oc.createImageData(fw,fh);
    let feetX=0,feetCount=0;
    for(let y=0;y<fh;y++)for(let x=0;x<fw;x++){
      const index=(minY+y)*w+minX+x;if(!data[index*4+3])continue;
      let own=labels[index]===p.id;
      if(!own&&labels[index]===0){for(let dy=-2;dy<=2&&!own;dy++)for(let dx=-2;dx<=2;dx++){const n=index+dy*w+dx;if(n>=0&&n<N&&labels[n]===p.id){own=true;break;}}}
      if(!own)continue;const a=index*4,b=(y*fw+x)*4;
      od.data[b]=data[a];od.data[b+1]=data[a+1];od.data[b+2]=data[a+2];od.data[b+3]=data[a+3];
      if(y>fh*.80&&data[a+3]>150){feetX+=x;feetCount++;}
    }
    oc.putImageData(od,0,0);frames.push({image:out,x:0,y:0,w:fw,h:fh,ax:feetCount?feetX/feetCount:fw/2,ay:fh-3});
  }
  const walkHeights=frames.filter((_,i)=>i%cols<3).map(f=>f.h).sort((a,b)=>a-b);
  return{image,frames,baseHeight:walkHeights[(walkHeights.length/2)|0],cols};
}
export function buildCharacterAtlas(image){
 const atlas=buildAtlas(image,6,5),frames=atlas.frames.slice(24,28),heights=frames.map(f=>f.h).sort((a,b)=>a-b);
 const walking=atlas.frames.slice(0,24).filter((_,i)=>i%6<3).map(f=>f.h).sort((a,b)=>a-b);
 // All usable frames have their own cropped canvases; discard the two empty
 // cells and avoid retaining the full decoded sheet solely for those cells.
 return{frames:atlas.frames.slice(0,28),baseHeight:walking[6],cols:6,
  rest:{frames,cols:4,baseHeight:heights[2]}};
}
const characterAsset=(actor,settings)=>settings?.simplifiedCharacters===false?equipmentAsset(actor):heroAsset(actor);
export function sceneryAtlas(image){
  const cuts=[0,.42,.655,1],temp=document.createElement('canvas');temp.width=image.width;temp.height=image.height;
  const c=temp.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0);const d=c.getImageData(0,0,temp.width,temp.height).data,frames=[];
  for(let r=0;r<3;r++)for(let col=0;col<3;col++){
    const x0=Math.round(col*image.width/3),x1=Math.round((col+1)*image.width/3),y0=Math.round(cuts[r]*image.height),y1=Math.round(cuts[r+1]*image.height);
    let l=x1,t=y1,rr=x0,b=y0;
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(d[(y*image.width+x)*4+3]>100){l=Math.min(l,x);rr=Math.max(rr,x);t=Math.min(t,y);b=Math.max(b,y);}
    frames.push({x:l,y:t,w:rr-l+1,h:b-t+1});
  }return{image,frames};
}
const frameTerrain=renderer=>renderer.renderView?.terrain||renderer.sim.terrain;
export class Renderer{
  constructor(canvas,sim,assets,assetLoader=null){
    this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.sim=sim;this.assets=assets;this.zoom=1;this.night=false;this.names=true;this.selected=null;
    this.displaySettings=DISPLAY_DEFAULTS;this.hoverPoint=null;this.hoveredActor=null;
    this.assetLoader=assetLoader;
    this.propAdmission=new Map();this.surfaceCache=new RasterCache(48*1024*1024);this.mapLayouts=new WeakMap();this.mapObservers=new Set();this.layoutEpoch=0;this.fontChanged=()=>this.clearRasterCaches();document.fonts?.addEventListener('loadingdone',this.fontChanged);
    this.camera={x:sim.viewActor.x,y:sim.viewActor.y};this.texts=[];this.effects=[];this.frameMs=0;this.showPaths=false;
    this.groundPattern=this.ctx.createPattern(assets.ground,'repeat');
    const dusk=document.createElement('canvas');dusk.width=512;dusk.height=512;const dc=dusk.getContext('2d');dc.filter='grayscale(.9) brightness(.62)';dc.drawImage(assets.ground,0,0,512,512);dc.filter='none';dc.fillStyle='#48395750';dc.fillRect(0,0,512,512);this.duskPattern=this.ctx.createPattern(dusk,'repeat');
    this.roadPattern=this.ctx.createPattern(assets.road,'repeat');this.roadPattern.setTransform(new DOMMatrix().scale(.35));
    this.roadPath=new Path2D();for(const road of frameTerrain(this).roads)road.forEach((p,i)=>i?this.roadPath.lineTo(...p):this.roadPath.moveTo(...p));
    this.mapId=sim.viewActor.mapId;this.miniCache=this.makeMap();this.resize();
  }
  resize(){this.clearRasterCaches();this.layoutEpoch++;const r=this.canvas.getBoundingClientRect();this.width=r.width;this.height=r.height;this.dpr=Math.min(devicePixelRatio||1,2);this.canvas.width=Math.round(r.width*this.dpr);this.canvas.height=Math.round(r.height*this.dpr);this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0);this.layout();}
  layout(){
    // On a phone the two starting lines can both sit outside the arena viewport.
    // Only the projection changes. Picking uses the same scale in worldPoint.
    const arenaOverview=this.phoneLayout&&this.sim.isTournamentArena&&this.sim.viewActor.isTournamentCamera;
    this.scale=(arenaOverview?Math.min(this.width/1220,this.height/900):Math.max(.65,Math.min(1.12,this.width/1440)))*this.zoom;
    const terrain=frameTerrain(this);
    const marginX=Math.min(terrain.width/2,this.width/(2*this.scale));
    const marginY=Math.min(terrain.height/2,this.height/(2*this.scale));
    this.camera.x=clamp(this.camera.x,marginX,terrain.width-marginX);
    this.camera.y=clamp(this.camera.y,marginY,terrain.height-marginY);
    this.ox=this.width/2-this.camera.x*this.scale;this.oy=this.height/2-this.camera.y*this.scale;
  }
  setZoom(z){this.clearRasterCaches();this.zoom=clamp(z,.65,1.7);this.layout();}
  worldPoint(x,y){return{x:(x-this.ox)/this.scale,y:(y-this.oy)/this.scale};}
  screenPoint(x,y){return{x:x*this.scale+this.ox,y:y*this.scale+this.oy};}
  visible(x,y,margin=200){return x>this.left-margin&&x<this.right+margin&&y>this.top-margin&&y<this.bottom+margin;}
  makeMap(){
    const can=document.createElement('canvas');can.width=768;can.height=512;const c=can.getContext('2d');c.fillStyle='#414e32';c.fillRect(0,0,768,512);c.drawImage(this.assets.ground,0,0,768,512);c.fillStyle='#12221970';c.fillRect(0,0,768,512);
    if(this.sim.isTournamentArena){c.fillStyle='#77716f';c.fillRect(0,0,768,512);c.strokeStyle='#d2bf8a';c.lineWidth=3;c.strokeRect(24,24,720,464);}
    c.scale(768/frameTerrain(this).width,512/frameTerrain(this).height);
    c.strokeStyle='#bfac7880';c.lineWidth=80;c.lineCap='round';c.lineJoin='round';
    for(const road of frameTerrain(this).roads){c.beginPath();road.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();}
    for(const p of frameTerrain(this).props){c.fillStyle=p.kind<3?'#142d20a0':'#a8aa7760';c.beginPath();c.arc(p.x,p.y,p.kind<3?65:30,0,7);c.fill();}
    return can;
  }
  drawMap(canvas,large=false){
    const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);
    const sx=w/frameTerrain(this).width,sy=h/frameTerrain(this).height,rect=this.mapRect?this.mapRect(canvas):canvas.getBoundingClientRect(),ui=1/Math.max(.1,Math.min(rect.width/w,rect.height/h)),labels=[];
    const gates=frameTerrain(this).portals.filter(g=>portalAvailable(this.sim,g));(this.mapLayer||Renderer.prototype.mapLayer).call(this,c,w,h,large,ui,gates,false);
    for(const m of this.sim.mobs)if(m.alive){c.fillStyle=frameTerrain(this).pvp?'#b39168':m.level<4?'#b0bd72':m.level<8?'#dfb369':'#d17f68';c.fillRect(m.x*sx-1,m.y*sy-1,large?3:2,large?3:2);}
    (this.mapLayer||Renderer.prototype.mapLayer).call(this,c,w,h,large,ui,gates,true);
    c.strokeStyle='#efe6c880';c.lineWidth=1;c.strokeRect(Math.max(0,this.left)*sx,Math.max(0,this.top)*sy,(this.right-this.left)*sx,(this.bottom-this.top)*sy);
    const actors=mapActors(this.sim),viewer=this.sim.viewActor;
    const observingSquad=this.sim.observedId&&!this.sim.isTournamentArena&&viewer.clash;
    // Friendly markers are drawn last so a hostile cluster cannot hide allies.
    actors.sort((a,b)=>Number(['self','ally','alliance'].includes(mapRelation(viewer,a,frameTerrain(this).pvp,this.sim)))-Number(['self','ally','alliance'].includes(mapRelation(viewer,b,frameTerrain(this).pvp,this.sim))));
    for(const a of actors){const relation=mapRelation(viewer,a,frameTerrain(this).pvp,this.sim),color=MAP_COLORS[relation],x=a.x*sx,y=a.y*sy;
      if(large&&relation==='ally'){
        c.font=(12*ui)+'px Arial';c.textAlign='left';const label=actorDisplayName(a)+' ['+a.level+']',width=c.measureText(label).width,tx=clamp(x+10*ui,4*ui,w-width-4*ui);let ty=y-12*ui;
        for(let attempt=0;attempt<32;attempt++){ty=clamp(y-12*ui-attempt*17*ui,16*ui,h-16*ui);if(!labels.some(box=>tx<box.x+box.w&&tx+width>box.x&&ty-13*ui<box.y+box.h&&ty>box.y))break;}
        labels.push({x:tx,y:ty-13*ui,w:width,h:16*ui});c.strokeStyle=color+'77';c.lineWidth=ui;c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty-4*ui);c.stroke();c.strokeStyle='#08110e';c.lineWidth=3*ui;c.strokeText(label,tx,ty);c.fillStyle=color;c.fillText(label,tx,ty);
        c.fillStyle='#08110e';c.fillRect(x-15*ui,y+7*ui,30*ui,6*ui);c.fillStyle='#a9e3a0';c.fillRect(x-15*ui,y+7*ui,30*ui*Math.max(0,a.hp/a.maxHp),3*ui);c.fillStyle='#78bfe1';c.fillRect(x-15*ui,y+11*ui,30*ui*Math.max(0,a.mp/a.maxMp),2*ui);
      }
    }

    for(const a of actors){const relation=mapRelation(viewer,a,frameTerrain(this).pvp,this.sim),color=MAP_COLORS[relation],x=a.x*sx,y=a.y*sy,r=(relation==='self'?5:relation==='ally'?3.5:2.5)*ui;c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=color;c.fill();c.strokeStyle='#08110e';c.lineWidth=1.5;c.stroke();
      const squadMate=observingSquad&&relation==='ally'&&inSquad(viewer,a);
      if(relation==='self'||squadMate){c.strokeStyle=squadMate?'#91dbff':'#fbdf96';c.beginPath();c.arc(x,y,(squadMate?6:8)*ui,0,7);c.stroke();}
    }
  }
  mapLayer(target,w,h,large,ui,gates,overlay){
    const key=JSON.stringify(['map',this.mapId,w,h,large,ui,overlay,gates.map(g=>g.id)]);let entry=this.surfaceCache?.get(key);
    if(!entry){const canvas=this.surfaceCache?document.createElement('canvas'):null;if(canvas){canvas.width=w;canvas.height=h;}const c=canvas?canvas.getContext('2d'):target,sx=w/frameTerrain(this).width,sy=h/frameTerrain(this).height;
      if(!overlay){c.drawImage(this.miniCache,0,0,w,h);
    if(large){for(const r of frameTerrain(this).regions){c.fillStyle='#f0e5bb';c.font=(14*ui)+'px Georgia';c.textAlign='center';c.fillText(r.name,r.x*sx,r.y*sy-16*ui);c.font=(10*ui)+'px Arial';c.fillStyle='#c0c8a5';c.fillText(this.sim.isTournamentArena?localize("app.clan-tournament"):(localize("renderer.monsters") + " ")+r.level+(" " + localize("app.lv")),r.x*sx,r.y*sy);}}
      }else{
    for(const g of gates){const x=g.x*sx,y=g.y*sy;c.fillStyle='#f4dfa3';c.fillRect(x-4,y-4,8,8);c.font=((large?12:10)*ui)+'px Arial';c.textAlign=x<w*.2?'left':x>w*.8?'right':'center';const name=large?g.name:g.name.split(' · ')[0].slice(0,23);c.strokeStyle='#102016';c.lineWidth=3;const tx=x+(x<w*.2?8:x>w*.8?-8:0),ty=Math.max(13*ui,y-10*ui);c.strokeText('◇ '+name,tx,ty);c.fillText('◇ '+name,tx,ty);}
    for(const n of frameTerrain(this).npcs){if(n===DUNGEON_MENTOR&&!dungeonsEnabled(this.sim))continue;c.fillStyle='#e2c678';c.fillRect(n.x*sx-3,n.y*sy-3,6,6);if(large){c.font=(11*ui)+'px Arial';c.textAlign='center';c.fillText(SHOPS[n.shop],n.x*sx,n.y*sy-10);}}
      }if(!canvas)return;entry={canvas};if(!this.surfaceCache.put(key,entry)){target.drawImage(canvas,0,0);return;}}
    target.drawImage(entry.canvas,0,0);
  }
  ellipse(x,y,rx,ry,fill,stroke,width=1){const c=this.ctx;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}}
  clearRasterCaches(){this.basePhase=null;this.propAdmission?.clear();this.surfaceCache?.clear();}
  dispose(){this.clearRasterCaches();for(const observer of this.mapObservers)observer.disconnect();this.mapObservers.clear();document.fonts?.removeEventListener('loadingdone',this.fontChanged);}
  cacheStats(){return{surfaces:this.surfaceCache.stats()};}
  // Hidden dialogs report zero size; remeasure synchronously on their first visible draw.
  mapRect(canvas){let state=this.mapLayouts.get(canvas);if(!state){state={rect:canvas.getBoundingClientRect(),epoch:this.layoutEpoch};this.mapLayouts.set(canvas,state);if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(()=>{state.rect=canvas.getBoundingClientRect();state.epoch=this.layoutEpoch;});observer.observe(canvas);this.mapObservers.add(observer);}}if(state.epoch!==this.layoutEpoch||typeof ResizeObserver==='undefined'||state.rect.width<=0||state.rect.height<=0){state.rect=canvas.getBoundingClientRect();state.epoch=this.layoutEpoch;}return state.rect;}
  label(text,x,y,color='#e3e4cf',size=11){
    const c=this.ctx;c.font=`500 ${Math.max(size,9/this.scale)}px Manrope,Arial`;c.textAlign='center';c.lineWidth=3;c.strokeStyle='#102016d0';c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);
  }

  cachedBaseTerrain(){
    if(!frameTerrain(this).city){this.baseTerrain();return;}
    const c=this.ctx,transform=c.getTransform(),density=transform.a;if(density<=0)return this.baseTerrain();const qe=Math.round(transform.e*64)/64,qf=Math.round(transform.f*64)/64,ex=Math.floor(qe),fy=Math.floor(qf),phaseX=qe-ex,phaseY=qf-fy,phase=JSON.stringify([density,phaseX,phaseY]);if(this.basePhase!==phase){this.basePhase=phase;this.baseTerrain();return;}const cell=512/density;
    const firstX=Math.floor(this.left/cell),lastX=Math.floor(this.right/cell),firstY=Math.floor(this.top/cell),lastY=Math.floor(this.bottom/cell);if((lastX-firstX+1)*(lastY-firstY+1)*516*516*4>this.surfaceCache.maxBytes*.75){this.baseTerrain();return;}
    for(let ty=firstY;ty<=lastY;ty++)for(let tx=firstX;tx<=lastX;tx++){
      const key=JSON.stringify(['base',this.mapId,density,phaseX,phaseY,tx,ty]);let entry=this.surfaceCache.get(key);
      if(!entry){const canvas=document.createElement('canvas');canvas.width=516;canvas.height=516;const ctx=canvas.getContext('2d');ctx.setTransform(density,0,0,density,2-tx*512+phaseX,2-ty*512+phaseY);
        const previous={ctx:this.ctx,left:this.left,top:this.top,right:this.right,bottom:this.bottom};Object.assign(this,{ctx,left:tx*cell-(2+phaseX)/density,top:ty*cell-(2+phaseY)/density,right:(tx+1)*cell+(2-phaseX)/density,bottom:(ty+1)*cell+(2-phaseY)/density});try{this.baseTerrain();}finally{Object.assign(this,previous);}entry={canvas};if(!this.surfaceCache.put(key,entry)){this.baseTerrain();return;}}
      c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(entry.canvas,2,2,512,512,tx*512+ex,ty*512+fy,512,512);c.restore();
    }
    // Keep the same context state as the uncached base pass.
    c.lineCap='round';c.lineJoin='round';
  }
  terrain(){
    if(frameTerrain(this).biome==='dungeon'){drawDungeonRoom(this);return;}
    if(frameTerrain(this).biome==='arena'){this.cachedBaseTerrain();return;}
    const c=this.ctx;this.cachedBaseTerrain();
    for(const road of frameTerrain(this).roads){
      const rng=random(road[0][0]);
      for(let i=1;i<road.length;i++){const a=road[i-1],b=road[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let j=0;j<d;j+=19){const x=a[0]+(b[0]-a[0])*j/d+(rng()-.5)*70,y=a[1]+(b[1]-a[1])*j/d+(rng()-.5)*70;if(!this.visible(x,y,20))continue;this.ellipse(x,y,2+rng()*4,1+rng()*2,rng()>.4?'#dfcaa440':'#514b3a25');}}
    }
    this.drawBiome();this.drawLandmarks();if(frameTerrain(this).city)this.ellipse(frameTerrain(this).home.x,frameTerrain(this).home.y,115,65,'#b8ad7030','#c9bd8140',2);
    if(frameTerrain(this).city&&this.visible(frameTerrain(this).home.x,frameTerrain(this).home.y)){this.label(frameTerrain(this).name,frameTerrain(this).home.x,frameTerrain(this).home.y+100,'#d7d7b3',12);}
    if(this.sim.viewActor.path.length){
      c.save();c.strokeStyle='#ead6a45c';c.lineWidth=1.5;c.setLineDash([4,9]);c.beginPath();c.moveTo(this.sim.viewActor.x,this.sim.viewActor.y);for(const p of this.sim.viewActor.path)c.lineTo(p.x,p.y);c.stroke();c.restore();
      const p=this.sim.viewActor.path.at(-1);this.ellipse(p.x,p.y,15,7,null,'#dfca91a0',1.5);
    }
  }
  baseTerrain(){
    if(frameTerrain(this).biome==='arena'){drawTournamentFloor(this);return;}
    const c=this.ctx;c.fillStyle=frameTerrain(this).pvp?this.duskPattern:this.groundPattern;c.fillRect(this.left-5,this.top-5,this.right-this.left+10,this.bottom-this.top+10);
    if(frameTerrain(this).biome==='beetlePit'){c.fillStyle='#665039b8';c.fillRect(this.left-5,this.top-5,this.right-this.left+10,this.bottom-this.top+10);}
    if(frameTerrain(this).city){c.fillStyle=frameTerrain(this).biome==='marble'?'#e5e1d8ab':'#9dafa65c';c.strokeStyle='#cad5c430';c.lineWidth=2;for(let y=550;y<1650;y+=100)for(let x=550;x<2500;x+=120){if(!this.visible(x,y,150))continue;c.beginPath();c.moveTo(x,y-40);c.lineTo(x+57,y);c.lineTo(x,y+40);c.lineTo(x-57,y);c.closePath();c.fill();c.stroke();}}
    // Large, subtle patches and winding textured roads break up repeated ground.
    for(const r of frameTerrain(this).regions){if(!this.visible(r.x,r.y,1600))continue;const g=c.createRadialGradient(r.x,r.y,100,r.x,r.y,1500);g.addColorStop(0,r.color+'25');g.addColorStop(1,r.color+'00');c.fillStyle=g;c.fillRect(r.x-1500,r.y-1500,3000,3000);}
    c.lineCap='round';c.lineJoin='round';
    c.save();c.strokeStyle=this.roadPattern;
    for(const [line,alpha]of[[140,.1],[122,.16],[104,.24],[86,.4],[68,.65]]){c.globalAlpha=alpha;c.lineWidth=line;c.stroke(this.roadPath);}
    c.restore();
  }
  drawCocoon(a){
    const c=this.ctx;c.save();c.strokeStyle='#eee7d0cc';c.fillStyle='#d8d2d84a';c.lineWidth=2;
    this.ellipse(a.x,a.y-37,30,46,'#d8d2d84a','#eee7d0cc',2);
    const wind=Math.sin(this.sim.time*5)*2;
    for(let i=0;i<8;i++){c.beginPath();c.moveTo(a.x-26,a.y-8-i*9);c.lineTo(a.x+26,a.y-74+i*9+wind);c.stroke();}
    c.restore();
  }
  drawBiome(){
    const t=frameTerrain(this),c=this.ctx,color={ogres:'#66401e2b',spiders:'#181a253b',fallen:'#3b3c393d',shadows:'#22143960',stones:'#b4a07844',stars:'#524e7955',lakes:'#1f637358',phantom:'#60548660',crypt:'#201a2b88',marble:'#d9e0e348',fortress:'#8f989e65',demons:'#15334c72',castle:'#3c173966',mines:'#a4832655',ashes:'#402b2b88',exiles:'#586c5840'}[t.biome];
    if(!color)return;c.fillStyle=color;c.fillRect(this.left,this.top,this.right-this.left,this.bottom-this.top);
    if(t.biome==='spiders')for(const r of t.regions){if(!this.visible(r.x,r.y,500))continue;c.save();c.strokeStyle='#d9d6c53c';c.lineWidth=2;
      for(let i=0;i<8;i++){const angle=i*Math.PI/4;c.beginPath();c.moveTo(r.x,r.y);c.lineTo(r.x+Math.cos(angle)*250,r.y+Math.sin(angle)*125);c.stroke();}
      for(let ring=1;ring<=4;ring++){c.beginPath();for(let i=0;i<=8;i++){const angle=i*Math.PI/4,x=r.x+Math.cos(angle)*ring*60,y=r.y+Math.sin(angle)*ring*30;i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}c.restore();}
    if(t.biome==='fallen'||t.biome==='shadows')for(const r of t.regions){if(!this.visible(r.x,r.y,300))continue;c.save();c.fillStyle=t.biome==='fallen'?'#a3a391':'#6a617b';c.fillRect(r.x-13,r.y-40,26,45);c.fillRect(r.x-30,r.y-30,60,10);c.restore();}
    if(t.biome==='stars')for(const r of t.regions){if(!this.visible(r.x,r.y,450))continue;this.ellipse(r.x,r.y,260,115,'#191c355c','#828db847',5);this.ellipse(r.x,r.y,135,55,'#2d3b5866','#a6c9d266',3);for(let i=0;i<5;i++){const x=r.x+Math.cos(i*2.4)*100,y=r.y+Math.sin(i*2.4)*42;this.ellipse(x,y,9,4,'#b6d9ee99');}}
    if(t.biome==='lakes')for(const r of t.regions){if(this.visible(r.x,r.y,650)){this.ellipse(r.x,r.y,500,260,'#4169798a','#9bc4c93d',4);this.ellipse(r.x+40,r.y-20,300,145,null,'#c2e3e72b',3);}}
    if(['stones','phantom','crypt'].includes(t.biome))for(const r of t.regions){if(!this.visible(r.x,r.y,400))continue;for(let i=0;i<3;i++){c.save();c.translate(r.x+i*75,r.y);const h=85+i*20;c.fillStyle=t.biome==='stones'?'#a79a7e':t.biome==='phantom'?'#aaa1ce66':'#5e5269';c.strokeStyle='#26252c';c.lineWidth=2;c.beginPath();c.moveTo(-22,0);c.lineTo(-22,-h);c.lineTo(0,-h-12);c.lineTo(22,-h);c.lineTo(22,0);c.lineTo(0,10);c.closePath();c.fill();c.stroke();c.fillStyle='#e2d8ba44';c.beginPath();c.moveTo(-22,-h);c.lineTo(0,-h-12);c.lineTo(22,-h);c.lineTo(0,-h+10);c.closePath();c.fill();c.strokeStyle='#c6bbee88';c.beginPath();c.moveTo(-6,-h*.7);c.lineTo(5,-h*.5);c.lineTo(-5,-h*.3);c.stroke();c.restore();}}
    if(t.biome==='ogres')for(const r of t.regions){if(!this.visible(r.x,r.y,300))continue;c.save();c.strokeStyle='#826543';c.lineWidth=10;for(let i=0;i<6;i++){c.beginPath();c.moveTo(r.x+i*30,r.y);c.lineTo(r.x+i*30,r.y-70);c.stroke();}c.lineWidth=5;c.beginPath();c.moveTo(r.x-10,r.y-30);c.lineTo(r.x+165,r.y-30);c.stroke();c.restore();}
  }
  drawLandmarks(){
    const c=this.ctx,t=frameTerrain(this);
    if(t.pvp||t.city){
      c.fillStyle=t.pvp?'#25133750':'#bdd1a91c';
      c.fillRect(this.left,this.top,this.right-this.left,this.bottom-this.top);
    }
    for(const g of t.portals.filter(g=>portalAvailable(this.sim,g))){
      this.ellipse(g.x,g.y,65,30,'#b8daca50','#e7dca6',3);
      this.label('◇ '+g.name,g.x+110,g.y-60,'#f5e6b4',14);
    }
    if(t.mapId===DUNGEON_TOWN&&dungeonsEnabled(this.sim))drawDungeonGate(this,dungeonWindow(this.sim).open);
  }
  drawBuilding(b){
    const biome=frameTerrain(this).biome,key=buildingAssetKey(biome,b.kind);
    const f=this.assets[key]?.frames[biome==='fortress'?0:b.kind];
    if(!f){this.assetLoader?.request(key);return;}
    const s=b.size/f.h;
    this.ctx.drawImage(f.image,f.x,f.y,f.w,f.h,b.x-f.w*s/2,b.y-b.size,f.w*s,b.size);
  }
  drawNpc(n){const flight=n.shop==='flight',mentor=n===DUNGEON_MENTOR,type={weapons:'warrior',armor:'greatsword',supplies:'priestess',skills:'mage',market:'crossbow',smith:'warrior',flight:'mage',dungeonUpgrades:'priestess',bardServices:'bard'}[n.shop],atlas=this.assets[type];if(!atlas){this.assetLoader?.request(type);return;}const f=atlas.frames[1],s=(flight?120:100)/atlas.baseHeight;
    if(flight){this.ellipse(n.x,n.y,75,32,'#64e1ed35','#9cffff',3);this.ellipse(n.x,n.y,55,23,null,'#e7d58a',2);const c=this.ctx;c.fillStyle='#8ff5ff22';c.fillRect(n.x-24,n.y-130,48,130);}
    this.ctx.drawImage(f.image,f.x,f.y,f.w,f.h,n.x-f.ax*s,n.y-f.ay*s,f.w*s,f.h*s);
    this.label(SHOPS[n.shop],n.x,n.y-(flight?148:115),flight?'#a3ffff':mentor?'#e0c2ff':'#f0dd98',flight?18:mentor?15:12);
    if(!mentor)this.label(flight?localize("renderer.free-travel-between-towns"):localize("renderer.trade"),n.x,n.y+22,flight?'#f7e6a3':'#d0dbba',flight?14:10);}
  frameFor(a,mob=false){
    const baseKey=mob?mobAssetKey(a.type):heroAsset(a),key=mob?baseKey:characterAsset(a,this.displaySettings);
    const advanced=!mob&&key!==baseKey,loaded=this.assets[key]||(advanced?this.assets[baseKey]:null);
    if(!this.assets[key])this.assetLoader?.request(key);
    if(!mob&&a.resting){
      if(advanced&&this.assets[key]?.rest){const rest=this.assets[key].rest;return{atlas:rest,frame:rest.frames[a.dir||0],flip:false};}
      const newer=NEW_HERO_ASSETS.indexOf(baseKey);
      const restKey=newer>=0?'rest_new':genderFor(a)===DEFAULT_GENDER[a.type]?'rest':'rest_alternate';
      const rest=this.assets[restKey],col=newer>=0?newer:LEGACY_REST_CLASSES.indexOf(a.type);
      if(rest&&col>=0)return{atlas:rest,frame:rest.frames[(a.dir||0)*(newer>=0?4:6)+col],flip:false};
      if(!rest)this.assetLoader?.request(restKey);
    }
    const atlas=loaded||(mob?this.assets.keltir:null);
    if(!atlas)return null;
    if(atlas.frames.length===1)return {atlas,frame:atlas.frames[0],flip:a.dir===1||a.dir===3};
    const alternate=!mob&&baseKey!==a.type;
    let row=a.dir||0,col=a.moving?Math.floor(a.phase)%3:1,flip=false;
    if(a.attackTime>0){const p=1-a.attackTime/a.attackDuration;col=p<.38?3:p<.75?4:5;
      if(!mob&&!alternate&&['archer','mage'].includes(a.type)&&row>=2&&col!==5)row=row===2?3:2;
      if(!mob&&!alternate&&a.type==='warrior'&&row===1&&col!==5){row=0;flip=true;}
      if(!mob&&!alternate&&a.type==='greatsword'&&row===0&&col===4){row=1;flip=true;}
      if(!mob&&!alternate&&['warrior','greatsword'].includes(a.type)&&col===5)col=1;
    }
    return{atlas,frame:atlas.frames[row*6+col],flip};
  }
  drawSprite(a,mob=false){
    const c=this.ctx,viewer=this.renderView?.actor||this.sim.viewActor,terrain=this.renderView?.terrain||this.sim.terrain,sprite=this.frameFor(a,mob);
    const targetHeight=mob?(MOB_TYPES[a.type]?.size||64):a.resting?73:112;
    this.ellipse(a.x,a.y+2,mob?23:22,mob?9:9,'#07120e40');
    if(a.isPlayer||a===viewer||a===this.selected||a===viewer.target){this.ellipse(a.x,a.y+2,mob?34:26,mob?15:12,null,mob?'#d27d66b0':'#dcc383b0',1.5);}
    if(a.returnCast)this.drawReturn(a);
    if(sprite?.frame){
      const {atlas,frame:f,flip}=sprite,s=targetHeight/atlas.baseHeight;
      const ghost=a.alive&&a.type==='necromage'&&a.buffs.ghostForm?.left>0;
      c.save();c.globalAlpha=a.alive?(ghost?.55:1):mob?clamp(a.dead/4,0,.6):.5;c.translate(a.x,a.y);
      if(!a.alive){c.rotate(-Math.PI/2);c.scale(.8,1);}
      if(flip)c.scale(-1,1);
      if(mob&&MOB_TYPES[a.type]?.filter)c.filter=MOB_TYPES[a.type].filter;
      if(ghost)c.filter='brightness(1.18) saturate(.75)';
      if(a.hitFlash>0)c.filter='brightness(1.65)';
      const bob=a.moving?Math.sin(a.phase*Math.PI)*.7:Math.sin(this.sim.time*1.7)*.3;
      c.drawImage(f.image,f.x,f.y,f.w,f.h,-f.ax*s,-f.ay*s+bob,f.w*s,f.h*s);c.restore();
    }else if(a.alive)this.ellipse(a.x,a.y-targetHeight*.34,18,targetHeight*.24,'#8d826fba','#332b25',2);
    if(!a.alive)return;
    if(a.cocooned>0)this.drawCocoon(a);
    const mark=terrain.mapId==='exiles'&&this.sim.lateEvents?.event?.ellieMark;
    if(!mob&&mark?.id===a.id&&mark.generation===a.generation){
      this.ellipse(a.x,a.y+4,44,19,'#b34b6e44','#ff98ba',2);
      this.label(localize("renderer.ellie-s-mark"),a.x,a.y+30,'#ffbfd1',13);
    }
    const top=a.y-targetHeight-12;
    if(this.sim.isTournamentArena&&a.isPlayer)this.ellipse(a.x,a.y,39,20,'#e8c65222','#ffe08b',3);
    if(mob){
      if(this.names||a===viewer.target)this.label(a.name+' ['+a.level+']',a.x,top,'#e0c69f',10);
    }else if(a!==this.hoveredActor)this.drawActorLabels(a,viewer,terrain,top);
    const relation=mob?null:mapRelation(viewer,a,terrain.pvp,this.sim),allied=relation==='ally'||relation==='alliance';if(a.hp<a.maxHp||a.isPlayer||a===viewer.target||allied){
      c.fillStyle='#0c1712bb';c.fillRect(a.x-24,top+5,48,4);c.fillStyle=actorHealthColor(viewer,a,terrain.pvp,this.sim);c.fillRect(a.x-24,top+5,48*Math.max(0,a.hp/a.maxHp),4);
    }
    if(allied){c.fillStyle='#0c1712bb';c.fillRect(a.x-24,top+11,48,3);c.fillStyle='#74a7bd';c.fillRect(a.x-24,top+11,48*Math.max(0,a.mp/a.maxMp),3);}
    if(a.buffs?.shieldBlock)this.ellipse(a.x,a.y-40,42,65,null,'#83e6ff',3);
    if(a.buffs?.windwalk&&!this.displaySettings.hideWindwalkAura)this.ellipse(a.x,a.y+2,32,10,null,'#ace4c980',2);
    if(a.buffs?.shield&&!this.displaySettings.hideShieldAura)this.ellipse(a.x,a.y-45,37,60,null,'#b5d8ee90',2);
    if(a.buffs?.fortress)this.ellipse(a.x,a.y-8,32,15,null,'#edc875b0',3);
    if(a.rooted>0)this.ellipse(a.x,a.y-3,30,12,null,'#91b96fb0',3);
    if(mob||showOverheadEffects(this.displaySettings,relation,a===this.hoveredActor)){
      if(a.stunned>0)this.label('✹ ✹ ✹',a.x,a.y-145,'#f5dc78',20);
      const effects=activeEffectIcons(a);
      if(effects.length)this.label(effects.join(' '),a.x,top+22,'#e7d899',14);
    }
  }
  drawActorLabels(actor,viewer,terrain,top,hovered=false){
    const names=this.names||actor===viewer.target,tournamentHero=this.sim.isTournamentArena&&actor.isPlayer;
    const visibility=showActorLabels(viewer,actor,this.displaySettings,terrain,names,hovered,this.sim);
    const showName=visibility.name&&(!tournamentHero||hovered||names&&this.displaySettings.allyName);
    const detailsTop=tournamentHero?top-19:top;
    if(tournamentHero)this.label(localize("renderer.your-hero"),actor.x,top,'#ffe9aa',14);
    if(showName||visibility.level)this.label(showName?actorDisplayName(actor)+' ['+actor.level+']':String(actor.level),actor.x,detailsTop,actorNameColor(viewer,actor,terrain.pvp,this.sim),hovered?13:11);
    if(visibility.clan){
      const clan=this.sim.clans.find(c=>c.id===actor.clanId);
      const name=clan?.name||(this.showTeamLabels?localize('tournament-sim-app.team')+' '+actor.clanId:'');
      if(name)this.label('‹'+name+'›',actor.x,detailsTop-(showName?21:0),clanColor(viewer,actor,!!terrain.pvp,this.sim),hovered?15:13);
    }
  }
  drawReturn(a){
    const c=this.ctx,progress=1-a.returnCast.left/a.returnCast.total,t=this.sim.time;
    c.save();c.translate(a.x,a.y);c.scale(1,.48);c.shadowBlur=16;c.shadowColor='#42abff';c.strokeStyle='#81d6ff';c.fillStyle='#237bea33';c.lineWidth=2;
    c.beginPath();c.arc(0,0,64,0,Math.PI*2);c.fill();c.stroke();c.beginPath();c.arc(0,0,54,0,Math.PI*2);c.stroke();
    c.save();c.rotate(t*.35);c.beginPath();for(let i=0;i<=5;i++){const v=i*4*Math.PI/5-Math.PI/2,x=Math.cos(v)*50,y=Math.sin(v)*50;i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
    for(let i=0;i<12;i++){c.save();c.rotate(i*Math.PI/6);c.fillStyle='#bceaff';c.fillRect(58,-2,3,4);c.restore();}c.restore();c.restore();
    for(let i=0;i<8;i++){const angle=i*Math.PI/4+t,up=((t*.7+i/8)%1)*115;c.fillStyle='#90d6ff88';c.fillRect(a.x+Math.cos(angle)*42,a.y-up+Math.sin(angle)*16,2,6);}
    this.label((localize("renderer.returning") + " ")+Math.ceil(a.returnCast.left)+(" " + localize("app.s")),a.x,a.y-150,'#a7dfff',12);
    c.fillStyle='#102c48';c.fillRect(a.x-35,a.y-140,70,4);c.fillStyle='#79cbff';c.fillRect(a.x-35,a.y-140,70*progress,4);
  }
  drawProp(p){
    if(['ruins','crypt','stones','castle','demons','mines','ashes'].includes(frameTerrain(this).biome)&&p.kind<4){this.cachedRuin(p);return;}const c=this.ctx,f=this.assets.scenery.frames[p.kind],s=p.size/f.h;
    c.save();
    this.ellipse(p.x,p.y,Math.min(p.size*.28,70),Math.min(p.size*.11,24),'#0b1b1435');
    if(frameTerrain(this).pvp){const image=this.filteredScenery(f,p.kind);c.filter='none';c.drawImage(image,p.x-f.w*s/2,p.y-p.size,f.w*s,p.size);}else c.drawImage(this.assets.scenery.image,f.x,f.y,f.w,f.h,p.x-f.w*s/2,p.y-p.size,f.w*s,p.size);c.restore();
  }
  filteredScenery(frame,kind){
    const key='scenery:'+kind;let entry=this.surfaceCache.get(key);if(!entry){const canvas=document.createElement('canvas');canvas.width=frame.w;canvas.height=frame.h;const ctx=canvas.getContext('2d');ctx.filter='grayscale(.9) brightness(.7) hue-rotate(80deg)';ctx.drawImage(this.assets.scenery.image,frame.x,frame.y,frame.w,frame.h,0,0,frame.w,frame.h);entry={canvas};this.surfaceCache.put(key,entry);}return entry.canvas;
  }
  cachedRuin(p){
    const c=this.ctx,t=c.getTransform(),density=t.a,qx=Math.round((p.x*density+t.e)*64)/64,qy=Math.round((p.y*density+t.f)*64)/64,px=Math.floor(qx),py=Math.floor(qy),phaseX=qx-px,phaseY=qy-py,base=JSON.stringify(['ruin',p.kind,p.size,density]),key=JSON.stringify([base,phaseX,phaseY]);let entry=this.surfaceCache.get(key);
    if(!entry){const previous=this.propAdmission.get(base);this.propAdmission.delete(base);this.propAdmission.set(base,key);while(this.propAdmission.size>2048)this.propAdmission.delete(this.propAdmission.keys().next().value);if(previous!==key){this.drawRuin(p);return;}
      const canvas=document.createElement('canvas');canvas.width=Math.ceil(p.size*density)+16;canvas.height=Math.ceil(p.size*.85*density)+16;const ctx=canvas.getContext('2d'),anchorX=Math.ceil(canvas.width/2),anchorY=canvas.height-8;ctx.setTransform(density,0,0,density,anchorX+phaseX-p.x*density,anchorY+phaseY-p.y*density);this.ctx=ctx;try{this.drawRuin(p);}finally{this.ctx=c;}entry={canvas,anchorX,anchorY};if(!this.surfaceCache.put(key,entry)){this.drawRuin(p);return;}}
    c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(entry.canvas,px-entry.anchorX,py-entry.anchorY);c.restore();
  }
  drawRuin(p){const c=this.ctx,h=p.size*.65,w=h*.4;this.ellipse(p.x,p.y,w*.8,w*.28,'#090b143d');c.save();c.translate(p.x,p.y);c.fillStyle=p.kind%2?'#6b6871':'#8b8580';c.strokeStyle='#292830';c.lineWidth=3;c.beginPath();c.moveTo(-w/2,0);c.lineTo(-w/2,-h);c.lineTo(0,-h-12);c.lineTo(w/2,-h+15);c.lineTo(w/2,0);c.closePath();c.fill();c.stroke();c.strokeStyle='#38333e';for(let y=-h+25;y<0;y+=28){c.beginPath();c.moveTo(-w/2,y);c.lineTo(w/2,y+4);c.stroke();}c.fillStyle='#9c83bb44';c.fillRect(-4,-h*.65,8,h*.25);c.restore();}
  render(dt){
    const before=performance.now(),c=this.ctx,p=this.sim.viewActor,previousView=this.renderView;
    const dungeonInstance=p.mapId===DUNGEON_MAP?p.dungeonPartyId:null;
    this.renderView={actor:p,terrain:this.sim.terrain};try{if(this.mapId!==p.mapId||this.dungeonInstance!==dungeonInstance){
      this.clearRasterCaches();this.mapId=p.mapId;this.dungeonInstance=dungeonInstance;this.camera={x:p.x,y:p.y};this.texts=[];this.effects=[];this.selected=null;this.roadPath=new Path2D();
      for(const road of frameTerrain(this).roads)road.forEach((p,i)=>i?this.roadPath.lineTo(...p):this.roadPath.moveTo(...p));
      this.miniCache=this.makeMap();
      if(this.assetLoader)for(const key of sceneAssetKeys(this.sim,this.displaySettings))this.assetLoader.request(key);
    }
    if(this.phoneLayout&&this.followCamera!==false&&this.phoneViewer!==p){
      // Changing the viewed actor while paused must also move the camera.
      this.phoneViewer=p;this.camera={x:p.x,y:p.y-50};
    }
    if(this.followCamera!==false){
      this.camera.x+=(p.x-this.camera.x)*Math.min(1,dt*7);
      this.camera.y+=(p.y-50-this.camera.y)*Math.min(1,dt*7);
    }
    this.layout();
    this.left=-this.ox/this.scale;this.top=-this.oy/this.scale;this.right=this.left+this.width/this.scale;this.bottom=this.top+this.height/this.scale;
    c.fillStyle='#263927';c.fillRect(0,0,this.width,this.height);c.save();c.translate(this.ox,this.oy);c.scale(this.scale,this.scale);this.terrain();
    const terrain=this.renderView.terrain,scenery=[],things=[];
    for(const b of terrain.buildings)if(this.visible(b.x,b.y,b.size))scenery.push({y:b.y,building:b});
    for(const prop of terrain.props)if(this.visible(prop.x,prop.y,prop.size))scenery.push({y:prop.y,prop});
    scenery.sort((a,b)=>a.y-b.y);
    for(const o of scenery)o.building?this.drawBuilding(o.building):this.drawProp(o.prop);
    for(const n of terrain.npcs)if((n!==DUNGEON_MENTOR||dungeonsEnabled(this.sim))&&this.visible(n.x,n.y))things.push({y:n.y,npc:n});
    const pointer=this.hoverPoint&&this.worldPoint(this.hoverPoint.x,this.hoverPoint.y);
    this.hoveredActor=null;
    for(const a of this.sim.actors)if(this.visible(a.x,a.y)){
      things.push({y:a.y,a});
      if(pointer&&a.alive&&Math.abs(a.x-pointer.x)<38&&pointer.y>a.y-(a.resting?78:116)&&pointer.y<a.y+15&&
        (!this.hoveredActor||a.y>=this.hoveredActor.y))this.hoveredActor=a;
    }
    for(const m of this.sim.mobs)if(this.visible(m.x,m.y)&&(m.alive||m.dead>12))things.push({y:m.y,a:m,mob:true});
    things.sort((a,b)=>a.y-b.y);for(const o of things)o.npc?this.drawNpc(o.npc):this.drawSprite(o.a,o.mob);
    for(const shot of this.sim.projectiles){
      if(shot.mapId!==this.mapId||!sameDungeonInstance(p,shot.source)||!shot.launched||!shot.speed||!this.visible(shot.x,shot.y))continue;
      c.save();c.translate(shot.x,shot.y);c.rotate(Math.atan2(shot.ty-shot.y,shot.tx-shot.x));
      if(['arrow','bolt'].includes(shot.style)){c.strokeStyle=shot.style==='arrow'?'#e6c991':'#b9d1db';c.lineWidth=2;c.beginPath();c.moveTo(-20,0);c.lineTo(5,0);c.stroke();c.fillStyle='#e5e7c9';c.beginPath();c.moveTo(7,0);c.lineTo(1,-3);c.lineTo(1,3);c.fill();}
      else if(shot.style==='lute'){c.strokeStyle='#ffdd95';c.lineWidth=2;c.shadowColor='#e7a653';c.shadowBlur=9;for(let arc=0;arc<3;arc++){c.beginPath();c.ellipse(-arc*9,0,6+arc*2,8+arc*2,0,-1.1,1.1);c.stroke();}}
      else if(shot.style==='wind'){c.strokeStyle='#c7f3ed';c.lineWidth=2.5;c.shadowColor='#9ae5ed';c.shadowBlur=10;for(let j=-1;j<=1;j++){c.beginPath();c.moveTo(-30,j*8);c.bezierCurveTo(-12,j*8-7,4,j*8+9,15,j*8);c.bezierCurveTo(22,j*8-6,13,j*8-12,9,j*8-6);c.stroke();}}
      else if(shot.style==='spear'){c.strokeStyle='#9d7c47';c.lineWidth=3;c.beginPath();c.moveTo(-36,0);c.lineTo(12,0);c.stroke();c.fillStyle='#e4e7eb';c.beginPath();c.moveTo(22,0);c.lineTo(9,-5);c.lineTo(12,0);c.lineTo(9,5);c.closePath();c.fill();}
      else{c.shadowColor=shot.style==='holy'?'#fff3a8':'#88c5ff';c.shadowBlur=16;c.fillStyle=c.shadowColor;c.beginPath();c.ellipse(0,0,8,4,0,0,7);c.fill();c.globalAlpha=.3;c.fillRect(-27,-2,24,4);}c.restore();
    }
    if(this.hoveredActor){
      const actor=this.hoveredActor;
      this.drawActorLabels(actor,p,this.renderView.terrain,actor.y-(actor.resting?73:112)-12,true);
    }
    for(let i=this.effects.length-1;i>=0;i--){const e=this.effects[i];e.age+=dt;if(e.age>e.life){this.effects.splice(i,1);continue;}const k=e.age/e.life;c.save();c.globalAlpha=1-k;
      if(e.type==='darkBreath'){const g=c.createRadialGradient(p.x,p.y,40,p.x,p.y,1100);g.addColorStop(0,'#b97ee477');g.addColorStop(1,'#180426dd');c.fillStyle=g;c.fillRect(this.left,this.top,this.right-this.left,this.bottom-this.top);this.label(localize("renderer.breath-of-darkness"),p.x,p.y-190,'#e9b5ff',24);}
      else if(e.type==='slash'){c.translate(e.x,e.y-30);c.scale(1,.6);c.rotate(e.dir===0?.3:e.dir===1?2.7:e.dir===2?-.8:3.9);c.strokeStyle=e.color||'#f6dfae';c.lineWidth=(1-k)*6;c.beginPath();c.arc(0,0,48+k*30,-1+k,.7+k);c.stroke();}
      else{const r=20+k*(e.type==='level'?130:65);this.ellipse(e.x,e.y-8,r,r*.4,null,e.color||'#e1d49e',3*(1-k));for(let j=0;j<12;j++){const a=j*Math.PI/6;c.fillStyle=e.color||'#e1d49e';c.fillRect(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r*.4-k*55,2,4);}}
      c.restore();
    }
    for(let i=this.texts.length-1;i>=0;i--){const t=this.texts[i];t.age+=dt;if(t.age>1.5){this.texts.splice(i,1);continue;}c.save();c.globalAlpha=Math.min(1,(1.5-t.age)*2);this.label(t.text,t.x,t.y-t.age*32,t.color,t.size||15);c.restore();}
    if(this.night){c.fillStyle='#09204655';c.fillRect(this.left,this.top,this.right-this.left,this.bottom-this.top);}
    c.restore();this.frameMs=this.frameMs*.95+(performance.now()-before)*.05;
    }finally{this.renderView=previousView;}
  }
  hudPortrait(canvas,who){const key=JSON.stringify([characterAsset(who,this.displaySettings),canvas.width,canvas.height]);if(this.hudPortraitCanvas!==canvas||this.hudPortraitKey!==key){this.portrait(canvas,who);this.hudPortraitCanvas=canvas;this.hudPortraitKey=key;}}
  portrait(canvas,who,dir=0,col=1){
    const type=typeof who==='string'?who:characterAsset(who,this.displaySettings),atlas=this.assets[type],c=canvas.getContext('2d');
    this.portraitRequests??=new WeakMap();
    const request={};this.portraitRequests.set(canvas,request);
    c.clearRect(0,0,canvas.width,canvas.height);
    if(!atlas){
      this.assetLoader?.load(type).then(()=>{
        if(canvas.isConnected&&this.portraitRequests.get(canvas)===request)this.portrait(canvas,who,dir,col);
      }).catch(error=>this.assetLoader.onError(type,error));
      return;
    }
    const f=atlas.frames[dir*6+col],s=Math.min(canvas.width/(f.w+20),canvas.height/(Math.max(atlas.baseHeight,f.h)+12));
    c.drawImage(f.image,f.x,f.y,f.w,f.h,canvas.width/2-f.ax*s,canvas.height-8-f.ay*s,f.w*s,f.h*s);
  }
}
