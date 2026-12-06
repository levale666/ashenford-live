import{t as localize}from'./language/index.mjs';
import{compactInventory}from'./inventory-counts.mjs';
import{CLASSES,SKILLS,stats,beginStatReads,endStatReads}from'./rules.mjs';
import{distance,clamp}from'./world.mjs';
import{autoHeal,grantClanBuffs}from'./support.mjs';
import{tickCombatResources}from'./combat-math.mjs';
import{preventWarriorDeath,armImmortal}from'./immortal-warrior.mjs';
import{resetOnKill}from'./advanced-combat.mjs';
import{tickProjectiles}from'./combat-projectiles.mjs';
import{shuffleTournament}from'./tournament-rules.mjs';
import{autoFieldAbility,availableLifeSong,reviveBySong}from'./class-abilities.mjs';
import{bindArenaPuppets}from'./necromancy.mjs';
import{refreshEquipmentAppearance}from'./equipment-appearance.mjs';
import{prepareHeroBardWind,carryBardWindToArena}from'./bard-services.mjs';

export const ARENA_ID = 'tournamentArena';
const heroMatch=phase=>phase==='countdown'||phase==='fighting';
export function tournamentHeroArena(world) {
  const arena=world.tournamentArena;
  return arena?.hero?.alive&&heroMatch(world.tournament?.phase)?arena:null;
}
export function controlledTournamentArena(world) {
  const arena=tournamentHeroArena(world);
  return arena&&arena.player===arena.hero?arena:null;
}
export function setArenaHeroControl(arena,enabled) {
  const hero=arena.hero;
  if(!hero||enabled&&!hero.alive)return false;
  if((arena.player===hero)===enabled)return true;
  arena.player=enabled?hero:arena.camera;
  arena.observedId=null;
  if(!enabled){
    Object.assign(hero,{leaderMode:false,manualTarget:null,queuedSkill:null,target:null,path:[]});
    arena.heroMovement=null;
  }
  return true;
}
export function createTournamentTerrain() {
  const width=3072,height=2048,home={x:1536,y:1050};
  const walkable=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>90&&y>90&&x<width-90&&y<height-90;
  const nearest=(x,y)=>({x:clamp(x,100,width-100),y:clamp(y,100,height-100)});
  return {mapId:ARENA_ID,name:localize("app.clan-tournament-arena"),range:localize("tournament-arena.tournament-pvp"),pvp:true,biome:'arena',width,height,home,regions:[{...home,name:localize("tournament-arena.arena"),color:'#b2afac',level:1}],roads:[],props:[],buildings:[],npcs:[],portals:[],cols:39,rows:26,blocked:new Uint8Array(39*26),walkable,nearest,clearLine:(a,b)=>walkable(a.x,a.y)&&walkable(b.x,b.y),connected:(a,b)=>walkable(a.x,a.y)&&walkable(b.x,b.y),path:(a,b)=>walkable(a.x,a.y)?[nearest(b.x,b.y)]:[]};
}
const cleanActor = a => {
  const {target,contributors,clash,selfDefense,hiddenFarm,navigation,unreachableTargets,...plain}=a;
  return {...structuredClone({...plain,...compactInventory(a)}),selfDefense:structuredClone(selfDefense||null),targetId:target?.id||null,contributors:[...(contributors||[])]};
};
function fighter(a, side, index) {
  const result=cleanActor(a);
  delete result.targetId;
  delete result.pendingSongDeath;
  delete result.puppetMasterId;
  delete result.songLifeSpent;
  delete result.nextSongCheckAt;
  delete result.nextManaTransferCheckAt;
  result.leaderMode=false;
  delete result.tournamentAssistTarget;
  Object.assign(result,{mapId:ARENA_ID,x:side===0?1050-Math.floor(index/10)*65:2022+Math.floor(index/10)*65,y:900+(index%10)*65,alive:true,dead:0,auto:true,autoTargetMode:'pvp',joinClanEvents:false,safeFarm:false,restoreMana:false,manaRestGoal:null,autonomous:false,needsRecovery:false,moving:false,resting:false,restReason:'',journey:null,destination:null,returnCast:null,queuedSkill:null,manualTarget:null,selfDefense:null,clash:null,hiddenFarm:null,farmProfile:null,enchantJob:null,path:[],target:null,contributors:new Map(),buffs:{},cooldowns:{},cooldown:0,attackTime:0,combat:0,hitFlash:0,repath:0,think:0,rooted:0,rootDuration:0,cocooned:0,stunned:0,silenced:0,wounded:0,woundRank:null,pvpRestUntil:0,mode:localize("app.tournament-preparing"),generation:(a.generation||0)+1,lastHelp:{}});
  return result;
}
function wideFormation(actor,side,index,count){
  const rows=Math.ceil(Math.sqrt(count*1.6)),columns=Math.ceil(count/rows);
  actor.x=(side===0?1050:2022)+(side===0?-1:1)*Math.floor(index/rows)*Math.min(65,900/Math.max(1,columns-1));
  actor.y=1050+(index%rows-(rows-1)/2)*Math.min(65,1250/(rows-1));
}

function trackArenaCombat(arena,saved){
  const combat=saved?new Map(structuredClone(saved)):new Map(arena.allActors.map(a=>[a.id,{damage:0,damageTaken:0,healing:0}]));
  const {hit,emit}=arena;
  arena.combatReport=combat;
  arena.hit=function(source,...args){
    const dealt=hit.call(this,source,...args),row=combat.get(source.id);
    if(row&&dealt>0)row.damage+=dealt;
    return dealt;
  };
  arena.emit=function(type,data){
    if(type==='damage'){
      const row=combat.get(data.target.id);
      if(row)row.damageTaken+=data.amount;
    }
    emit.call(this,type,data);
  };
  arena.trackHealing=(source,healed)=>{
    const row=combat.get(source.id);
    if(row)row.healing+=healed;
  };
}

export function createTournamentArena(world, match, saved=null, {standalone=false,assist=false}={}) {
  // Inherit the real combat methods without constructing or ticking another world.
  const arena=Object.create(Object.getPrototypeOf(world)),terrain=createTournamentTerrain();
  Object.assign(arena,{isTournamentArena:true,tournament:null,tournamentArena:null,time:0,rngState:world.tournament.matchSeed||world.tournament.rngState,background:false,journeys:false,paused:false,observedId:null,terrains:{[ARENA_ID]:terrain},clans:world.clans,allMobs:[],allActors:[],projectiles:[],events:[],nextShot:0,nextClash:0,metrics:{visibleClashes:0},spiderEvent:{phase:'waiting'},cryptEvent:{phase:'waiting'},castleEvent:{phase:'empty'},ghostHunt:{active:false},killLog:[]});
  arena.rng=()=>{arena.rngState=(arena.rngState*1664525+1013904223)>>>0;return arena.rngState/4294967296;};
  arena.safe=()=>false;
  arena.isDetailed=()=>true;
  arena.isVisibleMap=()=>true;
  arena.canAttack=(a,b)=>!!(a?.alive&&b?.alive&&a!==b&&a.mapId===ARENA_ID&&b.mapId===ARENA_ID&&a.clanId!==b.clanId);
  arena.canSupport=(a,b)=>!!(a?.alive&&b?.alive&&a.mapId===ARENA_ID&&b.mapId===ARENA_ID&&(a===b||a.clanId===b.clanId));
  arena.awardXp=()=>{};
  arena.kill=(target,killer,at=arena.time)=>{
    if(!target.alive||preventWarriorDeath(arena,target))return false;
    const bard=availableLifeSong(arena,target,at);
    if(bard){reviveBySong(arena,target,bard);return false;}
    resetOnKill(killer);target.hp=0;target.alive=false;target.dead=1e9;target.path=[];target.target=null;target.moving=false;target.buffs={};target.queuedSkill=null;
    if(target===arena.hero)setArenaHeroControl(arena,false);
    arena.killLog.push({victim:target.id,killer:killer.id,at:arena.time});arena.emit('tournamentKnockout',{actor:target,killer});return true;
  };
  // Reserves supply their clan's strongest learned buffs without gaining XP.
  if(!saved){
    const teams=new Map();
    if(standalone)for(const id of [match.left,match.right])for(const actorId of world.tournament.squads[id])teams.set(actorId,id);
    const sources=world.allActors.filter(a=>!standalone||teams.has(a.id))
      .map(a=>({...a,clanId:standalone?teams.get(a.id):a.clanId,lastHelp:{}}));
    const sourcesById=new Map(sources.map(a=>[a.id,a])),buffContext={allActors:sources,clans:world.clans,awardXp(){}};
    const placement={rngState:arena.rngState};
    for(const[side,clanId]of[match.left,match.right].entries()){
      const squad=shuffleTournament(world.tournament.squads[clanId]||[],placement);
      for(const[index,id]of squad.entries()){
        const original=sourcesById.get(id);if(!original)continue;
        const a=fighter(original,side,index);
        if(!standalone){
          const source=world.allActors.find(actor=>actor.id===id);
          if(source){
            if(world.terrains[source.mapId]?.city)prepareHeroBardWind(world,source);
            carryBardWindToArena(world,source,a,arena);
          }
        }
        if(standalone&&squad.length>40)wideFormation(a,side,index,squad.length);
        grantClanBuffs(buffContext,a);
        const currentStats=stats(a);a.hp=a.maxHp=currentStats.maxHp;a.mp=a.maxMp=currentStats.maxMp;armImmortal(a);arena.allActors.push(a);
      }
    }
    arena.combatOrder=shuffleTournament(arena.allActors,placement);
  }
  arena.camera=arena.player={...fighter(world.player,0,0),id:'tournament-camera',isTournamentCamera:true,tournamentLeftClanId:match.left,name:localize("tournament-arena.arena-overview"),isPlayer:false,x:1536,y:1100,path:[],target:null};
  if(saved){
    arena.time=saved.time;arena.rngState=saved.rngState;arena.nextShot=saved.nextShot;arena.killLog=structuredClone(saved.killLog||[]);arena.observedId=saved.observedId||null;
    arena.allActors=saved.actors.map(({navigation,unreachableTargets,...a})=>({...structuredClone({...a,...compactInventory(a)}),contributors:new Map(a.contributors||[]),target:null}));
    for(const actor of arena.allActors)refreshEquipmentAppearance(actor);
    const byId=new Map(arena.allActors.map(a=>[a.id,a])),find=id=>byId.get(id);
    const order=Array.isArray(saved.combatOrder)?new Set(saved.combatOrder.map(find)):null;
    arena.combatOrder=order?.size===arena.allActors.length&&!order.has(undefined)?[...order]:arena.allActors.slice();
    for(const a of arena.allActors){
      a.target=find(a.targetId)||null;delete a.targetId;
      if(a.cooldowns.manaTransfer>SKILLS.manaTransfer.cd)a.cooldowns.manaTransfer=SKILLS.manaTransfer.cd;
    }
    arena.projectiles=(saved.projectiles||[]).map(p=>({...structuredClone(p),source:find(p.sourceId),target:find(p.targetId)})).filter(p=>p.source&&p.target);
  }
  arena.hero=world.tournament.heroInfluence===true?arena.allActors.find(a=>a.id===world.player.id):null;
  if(saved?.heroControlled&&arena.hero?.alive&&heroMatch(world.tournament.phase))arena.player=arena.hero;
  bindArenaPuppets(arena);
  if(standalone){
    terrain.name=localize("tournament-arena.tournament-arena");
    trackArenaCombat(arena,saved?.combatReport);
  }
  if(assist){
    const leaders=new Map(saved?.assistLeaders);
    arena.assistLeaders=new Map([match.left,match.right].map(side=>[
      side,arena.allActors.find(a=>a.id===leaders.get(side))||arena.allActors.find(a=>a.clanId===side)
    ]));
  }
  return arena;
}
export function snapshotTournamentArena(arena) {
  if(!arena)return null;
  return{time:arena.time,rngState:arena.rngState,nextShot:arena.nextShot,killLog:structuredClone(arena.killLog),observedId:arena.observedId,heroControlled:arena.player===arena.hero,actors:arena.allActors.map(cleanActor),projectiles:arena.projectiles.map(p=>{const{source,target,...plain}=p;return{...structuredClone(plain),sourceId:source.id,targetId:target.id};}),
    combatOrder:arena.combatOrder.map(a=>a.id),
    ...(arena.combatReport?{combatReport:structuredClone([...arena.combatReport])}:{}),
    ...(arena.assistLeaders?{assistLeaders:[...arena.assistLeaders].map(([side,actor])=>[side,actor?.id])}:{})};
}
export function compareArenaSurvivors(left,right){
  const remainingHp=side=>side.reduce((sum,a)=>sum+a.hp/a.maxHp,0);
  return left.length-right.length||Math.round(1000*(remainingHp(left)-remainingHp(right)));
}
function nearestArenaOpponent(arena,actor){
  let best=null,bestDistance=Infinity;
  for(const candidate of arena.allActors){
    if(!arena.canAttack(actor,candidate))continue;
    const d=distance(actor,candidate);
    if(d<bestDistance||d===bestDistance&&candidate.id.localeCompare(best.id)<0){
      best=candidate;bestDistance=d;
    }
  }
  return best;
}

function arenaAssistTargets(arena){
  if(!arena.assistLeaders)return null;
  const targets=new Map();
  for(const [side,previous] of arena.assistLeaders){
    const leader=previous?.alive?previous:arena.allActors.find(a=>a.alive&&a.clanId===side);
    if(!leader)continue;
    arena.assistLeaders.set(side,leader);
    if(!arena.canAttack(leader,leader.target)){
      leader.target=nearestArenaOpponent(arena,leader);
      leader.path=[];leader.queuedSkill=null;
    }
    if(leader.target)targets.set(side,leader.target);
  }
  return targets;
}

export function tickTournamentArena(arena,dt) {
  const statScope=beginStatReads();
  try{
  arena.time+=dt;
  const hero=arena.player===arena.hero?arena.hero:null,movement=arena.heroMovement;
  const movingHero=hero&&movement&&(movement.dx||movement.dy)&&!hero.rooted&&!hero.stunned;
  const focus=!movingHero&&hero?.leaderMode&&arena.canAttack(hero,hero.target)?hero.target:null;
  const assistTargets=arenaAssistTargets(arena);
  for(const a of arena.combatOrder){
    if(!a.alive)continue;
    tickCombatResources(a,dt,{combat:a.combat>0,at:arena.time});a.repath=Math.max(0,a.repath-dt);a.think=Math.max(0,a.think-dt);{const currentStats=stats(a);a.maxHp=currentStats.maxHp;a.maxMp=currentStats.maxMp;}
    a.resting=false;a.moving=false;
    if(a.stunned>0)continue;
    if(a===hero){
      if(movingHero){
        arena.manualMove(movement.dx,movement.dy,dt);
        Object.assign(a,arena.terrain.nearest(a.x,a.y));
        a.auto=true;
        continue;
      }
      if(!a.target&&a.path.length){arena.move(a,dt,stats(a).speed);continue;}
    }
    const sharedTarget=assistTargets?.get(a.clanId)||(a!==hero&&a.clanId===hero?.clanId?focus:null);
    if(sharedTarget&&arena.canAttack(a,sharedTarget)){
      if(a.target!==sharedTarget){
        arena.targetMob(a,sharedTarget);
        a.tournamentAssistTarget=sharedTarget.id;
      }
    }else if(a.tournamentAssistTarget){
      if(a.target?.id===a.tournamentAssistTarget){a.target=null;a.path=[];a.queuedSkill=null;}
      delete a.tournamentAssistTarget;
    }
    if(!arena.canAttack(a,a.target)){a.target=nearestArenaOpponent(arena,a);a.path=[];a.queuedSkill=null;}
    if(autoFieldAbility(arena,a))continue;
    if(autoHeal(arena,a))continue;
    if(!a.target)continue;
    if(a.think<=0){for(const id of['might','shield','windwalk','health'])arena.skill(id,a,a);arena.skill('root',a,a.target);a.think=.7+arena.rng()*.5;}
    arena.validateQueue(a);
    const longshot=!arena.skillReason('longshot',a,a.target)?'longshot':null,range=CLASSES[a.type].range*(SKILLS[a.queuedSkill?.id||longshot]?.range||1);
    if(arena.chase(a,a.target,range))arena.resolveAttack(a);
    arena.move(a,dt,stats(a).speed);a.mode=localize("tournament-arena.tournament-fighting");
  }
  tickProjectiles(arena,dt);
  }finally{endStatReads(statScope);}
}
