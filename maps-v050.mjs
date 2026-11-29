import{t as localize}from'./language/index.mjs';
import{lateMapActive}from'./late-event-policy.mjs';
import{extendBeetlePit}from'./maps-v060.mjs';
import{DUNGEON_MAP,DUNGEON_TOWN,DUNGEON_MIN_LEVEL,DUNGEON_BOSS,DUNGEON_ROOM_TYPES}from'./dungeon-rules.mjs';
// Final continent. The Ash Fields gate is visible only after the first queen victory.
export function extendFinalMaps(maps){
 maps.lakes.persistentPopulation=true;
 const field=(name,min,max,pvp,biome,seed,types,levels,mobs)=>({name,minLevel:min,maxLevel:max,tier:3,pvp,biome,range:min+'–'+max+(pvp?' · PvP':' · PvE'),width:15360,height:10240,home:{x:430,y:5200},seed,mobs,portals:[],townId:'traden',mobTypes:types,mobLevels:Object.fromEntries(types.map((type,i)=>[type,levels[i]]))});
 maps.demons=field(localize("maps-v050.lesser-demon-refuge"),80,100,true,'demons',50001,['waterKnight','earthKnight','windKnight','fireKnight','lesserDemon'],[[80,90],[85,95],[90,100],[95,105],[100,100]],200);
 maps.demons.persistentPopulation=true;
 maps.traden={name:localize("maps-v050.trayden"),range:localize("app.town-2"),city:true,tier:3,biome:'fortress',width:3072,height:2048,home:{x:1550,y:1100},seed:50002,mobs:0,portals:[]};
 maps.castle=field(localize("app.bride-s-castle"),90,100,true,'castle',50003,['succubus','darkNun','darkAttendant','hornedDemon','dragonRider'],[[90,100],[95,100],[100,100],[105,105],[110,110]],0);
 maps.castle.persistentPopulation=true;
 maps.mines=field(localize("maps-v050.golden-mines"),100,115,true,'mines',50004,['greedyDraconid','dwarfKeeper','chestMimic','goldenDragon'],[[100,100],[105,105],[110,110],[115,115]],160);
 maps.mines.goldUnrestricted=true;
 maps.mines.randomEntryEdge=true;
 maps.mines.range='100+ · PvP';
 maps.ashes=field(localize("maps-v050.ashen-fields"),100,150,true,'ashes',50005,['fallenSoldier','fallenAngel','witch','fallenLordShadow','doppelganger'],[[100,110],[110,120],[120,130],[130,150],[100,100]],200);maps.ashes.persistentPopulation=true;
 maps.exiles=field(localize("maps-v050.city-of-exiles"),110,110,false,'exiles',50006,['exileMan','exileWoman'],[[110,110],[110,110]],200);maps.exiles.range='110+ · PvE';maps.exiles.persistentPopulation=true;
 for(const id of ['mines','ashes','exiles'])maps[id].rewardsUnrestricted=true;
 const connect=(a,b,pa,pb,unlock)=>{maps[a].portals.push({id:'to_'+b,name:maps[b].name,x:pa.x,y:pa.y,to:b,arrival:{x:pb.x+(pb.x<1000?220:-220),y:pb.y},...(unlock?{unlock}: {})});maps[b].portals.push({id:'to_'+a,name:maps[a].name,x:pb.x,y:pb.y,to:a,arrival:{x:pa.x+(pa.x<1000?220:-220),y:pa.y},...(unlock?{unlock}: {})});};
 connect('crypt','demons',{x:15180,y:5200},{x:180,y:5200});
 connect('demons','traden',{x:15180,y:5200},{x:180,y:1024});
 connect('traden','castle',{x:1536,y:1868},{x:180,y:5200});
 connect('traden','mines',{x:2890,y:1024},{x:180,y:5200});
 connect('castle','ashes',{x:15180,y:5200},{x:180,y:5200},'darkQueen');
 connect('mines','exiles',{x:15180,y:5200},{x:180,y:5200});
 extendBeetlePit(maps);
 maps[DUNGEON_MAP]={name:localize("dungeon-art.dungeon"),range:localize("maps-v050.group-pve"),minLevel:DUNGEON_MIN_LEVEL,maxLevel:150,
  biome:'dungeon',arena:true,pvp:false,width:3072,height:2048,home:{x:1536,y:1710},seed:91001,
  mobs:0,mobTypes:[...DUNGEON_ROOM_TYPES,DUNGEON_BOSS],portals:[],townId:DUNGEON_TOWN};
}
export const portalAvailable=(sim,gate)=>['beetlePit','shadowApproach'].includes(gate.unlock)?lateMapActive(sim,gate.unlock):!gate.unlock||!!sim.castleEvent?.ashesUnlocked;
