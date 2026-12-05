import{t as localize}from'./language/index.mjs';
export const WORLD_KEY='ashenford-world-v3';
export function storageErrorMessage(error){
 if(error?.name==='QuotaExceededError')return localize("world-storage.browser-storage-is-full-free-up");
 if(error?.name==='SecurityError'||error?.name==='InvalidStateError')return localize("world-storage.the-browser-blocked-saving-allow-data");
 return(localize("world-storage.could-not-write-the-browser-save") + " ")+(error?.message||error?.name||localize("world-storage.unknown-error"));
}
export function createWorldStorage({idb=globalThis.indexedDB,local=()=>globalThis.localStorage,key=WORLD_KEY,dbName='ashenford-world'}={}){
 let opened,lastStamp=0,tail=Promise.resolve();const pending=new Set();
 function enqueue(operation){
  const task=tail.then(operation);tail=task.catch(()=>{});
  pending.add(task);task.then(()=>pending.delete(task),()=>pending.delete(task));return task;
 }
 function database(){
  if(!idb)return Promise.reject(new Error(localize("world-storage.indexeddb-is-unavailable")));
  if(!opened)opened=new Promise((resolve,reject)=>{
   const r=idb.open(dbName,1);let rejected=false;
   r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('worlds'))r.result.createObjectStore('worlds');};
   r.onsuccess=()=>{if(rejected){r.result.close();return;}r.result.onversionchange=()=>{r.result.close();opened=null;};resolve(r.result);};
   r.onerror=()=>{rejected=true;reject(r.error);};r.onblocked=()=>{rejected=true;reject(new Error(localize("world-storage.storage-is-busy-in-another-tab")));};
  }).catch(e=>{opened=null;throw e;});
  return opened;
 }
 async function readDb(){const db=await database();return new Promise((resolve,reject)=>{
  const tx=db.transaction('worlds','readonly'),r=tx.objectStore('worlds').get(key);let value;
  r.onsuccess=()=>{value=r.result;};tx.oncomplete=()=>resolve(value);tx.onabort=()=>reject(tx.error||r.error);tx.onerror=()=>{};
 });}
 async function writeDb(value){const db=await database();return new Promise((resolve,reject)=>{
  const tx=db.transaction('worlds','readwrite');tx.objectStore('worlds').put(value,key);
  tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error||new Error(localize("world-storage.save-interrupted")));tx.onerror=()=>{};
 });}
 return{
  async flush(){return Promise.allSettled([...pending]);},
  async load(){
   let legacy=null,current=null,readError,databaseError;
   try{const raw=local().getItem(key);if(raw)legacy=JSON.parse(raw);}catch(e){readError=e;}
   try{current=await readDb();}catch(e){if(idb)databaseError=e;}
   const state=current&&(!legacy||(current.savedAt||0)>=(legacy.savedAt||0))?current:legacy;
   if(!state){
    if(databaseError)throw databaseError;
    if(readError)throw readError;
   }
   lastStamp=state?.savedAt||0;return state;
  },
  save(state){
   const value=structuredClone({...state,savedAt:lastStamp=Math.max(Date.now(),lastStamp+1)});
   return enqueue(()=>writeDb(value).then(()=>{
    // Remove the old full-size copy only after the new transaction commits.
    // A newer local fallback from another failed write must remain readable.
    try{const raw=local().getItem(key);if(raw&&(JSON.parse(raw).savedAt||0)<=value.savedAt)local().removeItem(key);}catch{}
    return{backend:'indexedDB',savedAt:value.savedAt};
   }).catch(error=>{
    try{local().setItem(key,JSON.stringify(value));}catch(fallback){
     const failure=new Error(fallback?.message||String(fallback));failure.name=fallback?.name||'Error';failure.storageCauses=[error,fallback].map(e=>({name:e?.name,message:e?.message,stack:String(e?.stack||'').slice(0,2000)}));throw failure;
    }
    return{backend:'localStorage',savedAt:value.savedAt,fallbackReason:{name:error?.name,message:error?.message}};
   }));
  },
  clear(){
   const stamp=lastStamp;
   return enqueue(async()=>{let dbError;
   try{const db=await database();await new Promise((resolve,reject)=>{const tx=db.transaction('worlds','readwrite');tx.objectStore('worlds').delete(key);tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);tx.onerror=()=>{};});}catch(e){if(idb)dbError=e;}
   if(dbError)throw dbError;local().removeItem(key);if(lastStamp===stamp)lastStamp=0;
   });
  }
 };
}
