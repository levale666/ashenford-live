import{t as localize}from'./language/index.mjs';
import {MOB_TYPES} from './rules.mjs';
import {HERO_VARIANTS,LEGACY_REST_CLASSES,NEW_HERO_ASSETS,heroAsset,genderFor,DEFAULT_GENDER} from './hero-appearance.mjs';
import {EQUIPMENT_ASSETS,equipmentAsset,equipmentAssetTier} from './equipment-appearance.mjs';

const heroes=LEGACY_REST_CLASSES,variants=heroes.map(type=>HERO_VARIANTS[type]);
export const COMMON_ASSETS=['ground','road','scenery',...heroes,...variants,'rest','rest_alternate'];
const ADVANCED_COMMON=['ground','road','scenery','warrior','greatsword','crossbow','mage','priestess'];
export const commonAssetKeys=settings=>settings?.simplifiedCharacters===false?ADVANCED_COMMON:COMMON_ASSETS;

const sources=new Map();
function register(keys,version,kind='atlas',cols=6,rows=4){
 for(const key of keys)sources.set(key,{src:'assets/'+version+'/'+key+'.png',kind,cols,rows});
}
register(['ground','road'],'v2','texture');
register(['scenery'],'v2','scenery');
register([...heroes,'keltir'],'v2');
register([...variants,'rest_alternate'],'v6');
register(['wolf','goblin','orc','fungus','rest'],'v3');
register(NEW_HERO_ASSETS,'v12');
register(['rest_new'],'v12','atlas',4,4);
register(EQUIPMENT_ASSETS,'v13','character',6,5);
// Same local paths, a new browser-cache entry only for the replaced artwork.
for(const key of EQUIPMENT_ASSETS)sources.get(key).src+='?art='+(key.endsWith('_gear0')?'099c':'103');
register(['village'],'v3','atlas',3,2);
register(['marbleVillage'],'v7','atlas',3,2);
for(const [key,mob] of Object.entries(MOB_TYPES)){
 if(mob.assetVersion&&!mob.atlas)register([key],mob.assetVersion,'atlas',mob.singleFrame?1:6,mob.singleFrame?1:4);
}
register(Array.from({length:6},(_,kind)=>'building_traden_'+kind),'v8','atlas',1,1);

export function mobAssetKey(type){
 const key=MOB_TYPES[type]?.atlas||type;
 return sources.has(key)?key:'keltir';
}
export function buildingAssetKey(biome,kind){
 if(biome==='fortress')return 'building_traden_'+kind;
 return biome==='marble'?'marbleVillage':'village';
}
export function sceneAssetKeys(scene,settings){
 const {terrain,mobs}=scene;
 const keys=new Set(terrain.buildings.map(b=>buildingAssetKey(terrain.biome,b.kind)));
 if(terrain.npcs?.some(n=>n.shop==='bardServices'))keys.add('bard');
 for(const mob of mobs)if(mob.alive||mob.dead>12)keys.add(mobAssetKey(mob.type));
 for(const actor of scene.actors||[]){
  if(settings?.simplifiedCharacters===false){
   const key=equipmentAsset(actor);keys.add(key);
   if(key===heroAsset(actor)&&actor.resting)keys.add(NEW_HERO_ASSETS.includes(key)?'rest_new':
    genderFor(actor)===DEFAULT_GENDER[actor.type]?'rest':'rest_alternate');
   continue;
  }
  if(actor.type!=='bard'&&actor.type!=='necromage')continue;
  keys.add(heroAsset(actor));
  if(actor.resting)keys.add('rest_new');
 }
 return [...keys];
}

const LOAD_SLOTS=4,RETRY_AFTER_MS=30000;
const yieldToBrowser=ms=>new Promise(resolve=>setTimeout(resolve,ms));

export class SceneAssetLoader{
 assets=Object.create(null);
 #pending=new Map();
 #retryAfter=new Map();
 #queue=[];
 #running=0;
 #preparation=Promise.resolve();
 #backgroundPending=0;
 #backgroundTotal=0;

 constructor({loadImage,prepare,onBackgroundProgress=()=>{},onError=()=>{}}){
  this.loadImage=loadImage;
  this.prepare=prepare;
  this.onBackgroundProgress=onBackgroundProgress;
  this.onError=onError;
 }

 load(key){
  if(this.assets[key])return Promise.resolve(this.assets[key]);
  return this.#pending.get(key)||this.#enqueue(key,false);
 }

 request(key){
  if(!sources.has(key)||this.assets[key]||this.#pending.has(key)||this.#retryAfter.get(key)>Date.now())return;
  this.#enqueue(key,true).catch(error=>this.onError(key,error));
 }

 releaseEquipmentBelow(tier,keep=new Set()){
  const removed=[];
  for(const key of EQUIPMENT_ASSETS){
   const asset=this.assets[key];
   if(!asset||equipmentAssetTier(key)>=tier||keep.has(key))continue;
   // Advanced atlases own their cropped canvases. Portraits hold copied pixels.
   const images=new Set([...(asset.frames||[]),...(asset.rest?.frames||[])].map(f=>f.image));
   for(const image of images)if(image?.getContext){image.width=0;image.height=0;}
   delete this.assets[key];
   removed.push(key);
  }
  return removed;
 }

 #enqueue(key,background){
  const spec=sources.get(key);
  if(!spec)return Promise.reject(new Error((localize("scene-assets.unknown-resource") + " ")+key));
  const job={key,spec,background};
  const promise=new Promise((resolve,reject)=>Object.assign(job,{resolve,reject}));
  this.#pending.set(key,promise);
  this.#queue.push(job);
  if(background){
   this.#backgroundPending++;
   this.#backgroundTotal++;
   this.#reportBackground();
  }
  this.#pump();
  return promise;
 }

 #pump(){
  while(this.#running<LOAD_SLOTS&&this.#queue.length){
   this.#running++;
   void this.#run(this.#queue.shift());
  }
 }

 async #run(job){
  try{
   const image=await this.loadImage(job.spec.src);
   const preparation=this.#preparation.then(async()=>{
    // Leave a browser task between atlases, with more room for the game loop after startup.
    await yieldToBrowser(job.background?16:0);
    return this.prepare(image,job.spec);
   });
   this.#preparation=preparation.then(()=>{},()=>{});
   const asset=await preparation;
   this.assets[job.key]=asset;
   this.#retryAfter.delete(job.key);
   job.resolve(asset);
  }catch(error){
   this.#retryAfter.set(job.key,Date.now()+RETRY_AFTER_MS);
   job.reject(error);
  }finally{
   this.#pending.delete(job.key);
   this.#running--;
   if(job.background){
    this.#backgroundPending--;
    this.#reportBackground();
    if(!this.#backgroundPending)this.#backgroundTotal=0;
   }
   this.#pump();
  }
 }

 #reportBackground(){
  this.onBackgroundProgress(this.#backgroundTotal-this.#backgroundPending,this.#backgroundTotal);
 }
}
