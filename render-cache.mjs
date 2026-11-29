// Owned raster surfaces only. Eviction releases Canvas backing stores as well.
export class RasterCache{
 constructor(maxBytes){this.maxBytes=maxBytes;this.bytes=0;this.entries=new Map();this.hits=0;this.misses=0;this.evictions=0;}
 get(key){const entry=this.entries.get(key);if(!entry){this.misses++;return null;}this.entries.delete(key);this.entries.set(key,entry);this.hits++;return entry.value;}
 put(key,value){const canvas=value.canvas,bytes=canvas.width*canvas.height*4;if(bytes>this.maxBytes)return false;
  if(this.entries.has(key))this.remove(key);
  while(this.bytes+bytes>this.maxBytes&&this.entries.size)this.remove(this.entries.keys().next().value);
  this.entries.set(key,{value,bytes});this.bytes+=bytes;return true;
 }
 remove(key){const e=this.entries.get(key);if(!e)return;this.entries.delete(key);this.bytes-=e.bytes;e.value.canvas.width=0;e.value.canvas.height=0;this.evictions++;}
 clear(){for(const key of this.entries.keys())this.remove(key);}
 stats(){return{bytes:this.bytes,limit:this.maxBytes,entries:this.entries.size,hits:this.hits,misses:this.misses,evictions:this.evictions};}
}
