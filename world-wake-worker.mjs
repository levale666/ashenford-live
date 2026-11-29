let timer;
self.onmessage=({data})=>{
 clearTimeout(timer);
 if(!data)return;
 const {generation,delay}=data;
 timer=setTimeout(()=>self.postMessage(generation),delay);
};
