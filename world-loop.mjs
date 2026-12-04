const BACKGROUND_INTERVAL=1000/60;

export function frameSeconds(previous,now){
 return Math.max(0,Math.min((now-previous)/1000,.06));
}

// The worker only wakes the page. The world stays in the same realm as the UI.
export class WorldWakeups{
 constructor(tick,platform=globalThis){
  this.tick=tick;
  this.platform=platform;
  this.mode=null;
  this.generation=0;
 }
 setMode(mode){
  if(mode===this.mode)return;
  this.mode=mode;
  const generation=++this.generation;
  if(this.frame!=null)this.platform.cancelAnimationFrame(this.frame);
  if(this.timer!=null)this.platform.clearTimeout(this.timer);
  this.frame=this.timer=null;
  this.worker?.postMessage(null);
  this.schedule(generation);
 }
 dispose(){
  this.setMode(null);
  this.worker?.terminate();
  this.worker=null;
 }
 schedule(generation,delay=BACKGROUND_INTERVAL){
  if(!this.mode||generation!==this.generation)return;
  if(this.mode==='visible'){
   this.frame=this.platform.requestAnimationFrame(time=>this.run(generation,true,time));
   return;
  }
  if(!this.worker&&!this.workerFailed){
   try{
    const workerUrl=new URL('./world-wake-worker.mjs',import.meta.url);workerUrl.search=new URL(import.meta.url).search;
    const worker=new this.platform.Worker(workerUrl,{type:'module'});
    this.worker=worker;
    worker.onmessage=e=>{
     if(this.worker===worker&&e.data===this.generation)this.run(e.data,false);
    };
    worker.onerror=e=>{
     if(this.worker!==worker)return;
     e.preventDefault();
     worker.terminate();
     this.worker=null;
     this.workerFailed=true;
     if(this.mode==='hidden')this.schedule(this.generation);
    };
   }catch{this.workerFailed=true;}
  }
  if(this.worker)this.worker.postMessage({generation,delay});
  else this.timer=this.platform.setTimeout(()=>this.run(generation,false),Math.max(1,delay));
 }
 run(generation,visible,frameTime){
  if(generation!==this.generation||this.mode!==(visible?'visible':'hidden'))return;
  this.frame=this.timer=null;
  const at=visible?frameTime:this.platform.performance.now();
  this.tick(visible,at);
  const delay=visible?BACKGROUND_INTERVAL:Math.max(1,BACKGROUND_INTERVAL-(this.platform.performance.now()-at));
  this.schedule(generation,delay);
 }
}
