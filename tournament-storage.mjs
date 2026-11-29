import{t as localize}from'./language/index.mjs';
import{createWorldStorage}from'./world-storage.mjs';

export const TOURNAMENT_SAVE_KEY='ashenford-tournament-v1';

function done(transaction){
 return new Promise((resolve,reject)=>{
  transaction.oncomplete=()=>resolve();
  transaction.onabort=()=>reject(transaction.error||Error(localize("tournament-storage.tournament-save-interrupted")));
 });
}

export function createTournamentStorage({idb=globalThis.indexedDB,local,dbName='ashenford-tournament'}={}){
 const fallback=createWorldStorage({idb:null,local,key:TOURNAMENT_SAVE_KEY});
 let connection,opening,persisted=0;
 function database(){
  if(!opening)opening=new Promise((resolve,reject)=>{
   const request=idb.open(dbName,1);
   request.onupgradeneeded=()=>{
    request.result.createObjectStore('session');
    request.result.createObjectStore('eliminations');
   };
   request.onerror=()=>reject(request.error);
   request.onblocked=()=>reject(Error(localize("tournament-storage.the-tournament-save-is-in-use")));
   request.onsuccess=()=>{
    connection=request.result;
    connection.onversionchange=()=>{connection.close();connection=opening=null;};
    resolve(connection);
   };
  }).catch(error=>{opening=null;throw error;});
  return opening;
 }

 return{
  async load(){
   if(!idb)return fallback.load();
   const db=connection||await database();
   const transaction=db.transaction(['session','eliminations'],'readonly');
   const state=transaction.objectStore('session').get('current');
   const eliminations=transaction.objectStore('eliminations').getAll();
   await done(transaction);
   persisted=eliminations.result.length;
   return state.result?{...state.result,eliminations:eliminations.result}:null;
  },
  async save(state,eliminations){
   if(!idb)return fallback.save({...state,eliminations});
   const db=connection||await database();
   const transaction=db.transaction(['session','eliminations'],'readwrite');
   const archive=transaction.objectStore('eliminations');
   transaction.objectStore('session').put(state,'current');
   for(let i=persisted;i<eliminations.length;i++)archive.put(eliminations[i],i);
   const count=eliminations.length;
   await done(transaction);
   persisted=Math.max(persisted,count);
  },
  async clear(){
   if(!idb)return fallback.clear();
   const db=connection||await database();
   const transaction=db.transaction(['session','eliminations'],'readwrite');
   transaction.objectStore('session').clear();
   transaction.objectStore('eliminations').clear();
   await done(transaction);
   persisted=0;
  }
 };
}
