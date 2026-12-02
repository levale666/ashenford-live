export class PerformanceMonitor {
 constructor(limit=600){this.limit=limit;this.samples=[];this.cursor=0;}
 record(sample){
  if(this.samples.length<this.limit)this.samples.push(sample);
  else{this.samples[this.cursor]=sample;this.cursor=(this.cursor+1)%this.limit;}
  this.latest=sample;
 }
 summary(){
  const latest=this.latest;
  if(!latest)return null;
  const samples=this.samples.filter(s=>s.mode===latest.mode&&latest.at-s.at<=10000);
  const realMs=samples.reduce((sum,s)=>sum+s.realMs,0);
  const mean=key=>samples.reduce((sum,s)=>sum+s[key],0)/Math.max(1,samples.length);
  const percentile=key=>{
   const values=samples.map(s=>s[key]).sort((a,b)=>a-b);
   return values[Math.min(values.length-1,Math.floor(values.length*.95))]||0;
  };
  return {mode:latest.mode,samples:samples.length,
   fps:realMs?samples.filter(s=>s.visible).length*1000/realMs:0,
   speed:realMs?samples.reduce((sum,s)=>sum+s.gameSeconds,0)*1000/realMs:0,
   updateMs:mean('updateMs'),updateP95:percentile('updateMs'),
   renderMs:mean('renderMs'),frameMs:mean('frameMs'),frameP95:percentile('frameMs'),
   lostSeconds:samples.reduce((sum,s)=>sum+s.lostMs,0)/1000};
 }
}
