import{t}from'./language/index.mjs';
import{MAPS,distance}from'./world.mjs';
import{fieldEffect}from'./rules.mjs';
import{creditCoins}from'./wallet.mjs';
import{tournamentActionReason}from'./tournament-rules.mjs';
import{BARD_NPC,BARD_SERVICE_SKILLS,BARD_SERVICE_DURATION}from'./bard-service-rules.mjs';
export * from './bard-service-rules.mjs';

function providers(sim,buyer,id,source){
 const skill=BARD_SERVICE_SKILLS[id],candidates=[];let best=0;
 for(const bard of sim.allActors){
  if(bard.type!=='bard'||bard.retiredLife||bard.eliminated||bard.awaitingClass)continue;
  if(source==='clan'?(!buyer.clanId||bard.clanId!==buyer.clanId):buyer.clanId&&bard.clanId===buyer.clanId)continue;
  const rank=Math.min(30,Math.max(0,Math.floor(bard.skills?.[skill]||0)));
  if(rank<best||!rank)continue;
  if(rank>best){best=rank;candidates.length=0;}
  candidates.push(bard);
 }
 return {rank:best,candidates};
}

export function bardServiceOffer(sim,buyer,id,source='clan',{automatic=false}={}){
 if(!Object.hasOwn(BARD_SERVICE_SKILLS,id)||!['clan','world'].includes(source))return {reason:t('bard-services.unavailable')};
 const {rank,candidates}=providers(sim,buyer,id,source),provider=candidates[0],cost=rank*(source==='clan'?10:100);
 const reason=!provider?t('bard-services.no-bard'):buyer.coins<cost?t('bard-services.insufficient-cash'):
  automatic&&cost>buyer.coins*.1?t('bard-services.budget'):
  id==='wind'&&(buyer.bardServices?.wind||0)>=rank?t('bard-services.wind-ready'):
  buyer.isPlayer&&id==='revival'&&buyer.hp>=buyer.maxHp&&buyer.mp>=buyer.maxMp?t('bard-services.resources-full'):'';
 return {id,source,rank,provider,cost,reason};
}

function payForService(sim,buyer,offer){
 const {candidates}=providers(sim,buyer,offer.id,offer.source);
 if(!candidates.length)return false;
 const provider=candidates.length===1?candidates[0]:candidates[Math.min(candidates.length-1,Math.floor(sim.rng()*candidates.length))];
 if(provider!==buyer){buyer.coins-=offer.cost;creditCoins(provider,offer.cost);}
 (buyer.bardServices??={})[offer.id]=offer.rank;
 return true;
}

export function buyBotBardServices(sim,buyer){
 if(buyer.isPlayer||!buyer.alive||!MAPS[buyer.mapId]?.city)return;
 buyer.bardServices={};
 for(const id of Object.keys(BARD_SERVICE_SKILLS)){
  const own=bardServiceOffer(sim,buyer,id,'clan',{automatic:true}),world=bardServiceOffer(sim,buyer,id,'world',{automatic:true});
  const offer=!world.reason&&world.rank>(own.rank||0)?world:!own.reason?own:null;
  if(offer)payForService(sim,buyer,offer);
 }
}

export function bardNpcReason(sim,buyer=sim.player){
 return tournamentActionReason(sim)||!buyer.alive||buyer.retiredLife||buyer.eliminated||buyer.awaitingClass?t('bard-services.unavailable'):
  !MAPS[buyer.mapId]?.city||buyer.journey||distance(buyer,BARD_NPC)>130?t('bard-services.approach'):'';
}

export function buyHeroBardService(sim,id,source='clan'){
 const buyer=sim.player,reason=bardNpcReason(sim);
 if(reason)return {ok:false,reason};
 if(!['wind','revival'].includes(id))return {ok:false,reason:t('bard-services.unavailable')};
 const offer=bardServiceOffer(sim,buyer,id,source);
 if(offer.reason)return {ok:false,...offer};
 if(!payForService(sim,buyer,offer))return {ok:false,reason:t('bard-services.no-bard')};
 if(id==='revival'){
  const fraction=offer.rank/30;
  buyer.hp=Math.min(buyer.maxHp,buyer.hp+buyer.maxHp*fraction);
  buyer.mp=Math.min(buyer.maxMp,buyer.mp+buyer.maxMp*fraction);
 }
 if(id==='wind')buyer.bardWindSource=source;
 return {ok:true,...offer};
}

export function prepareHeroBardWind(sim,buyer){
 if(!buyer.isPlayer||!buyer.bardAutoWind||buyer.bardServices?.wind)return false;
 const offer=bardServiceOffer(sim,buyer,'wind',buyer.bardWindSource||'clan');
 return !offer.reason&&payForService(sim,buyer,offer);
}

function windBuff(sim,actor,rank,duration=BARD_SERVICE_DURATION){
 const previous=fieldEffect(actor,'songWind',sim.time),remaining=previous?Number.isFinite(previous.endsAt)?previous.endsAt-sim.time:previous.left:0;
 const effective=Math.max(rank,previous?.rank||0),left=Math.max(0,remaining)+duration;
 actor.buffs.songWind={rank:effective,value:(49+effective)/100,left,startsAt:sim.time,endsAt:sim.time+left,purchased:true};
}

export function applyBardEntryWind(sim,actor){
 const rank=actor.bardServices?.wind||0;
 if(!rank)return false;
 delete actor.bardServices.wind;
 windBuff(sim,actor,rank);return true;
}

export function consumeBardTravel(actor){
 const rank=actor.bardServices?.travel||0;
 if(rank)delete actor.bardServices.travel;
 return rank;
}

export function carryBardWindToArena(world,source,fighter,arena){
 const pending=source.bardServices?.wind||0,buff=fieldEffect(source,'songWind',world.time);
 const active=buff?.purchased&&!buff.arenaCarried?buff:null;
 if(!pending&&!active)return;
 if(pending){delete source.bardServices.wind;delete fighter.bardServices?.wind;windBuff(arena,fighter,pending);}
 if(active){
  const remaining=Number.isFinite(active.endsAt)?active.endsAt-world.time:active.left;
  active.arenaCarried=true;windBuff(arena,fighter,active.rank,Math.max(0,remaining));
 }
}
