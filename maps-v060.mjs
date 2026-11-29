import{t as localize}from'./language/index.mjs';
export function extendBeetlePit(maps){
 maps.beetlePit={name:localize("maps-v060.beetle-pit"),range:'100+ · PvE',minLevel:100,maxLevel:150,tier:3,pvp:false,biome:'beetlePit',width:15360,height:10240,home:{x:7680,y:400},seed:60001,mobs:0,persistentPopulation:true,townId:'mored',mobTypes:['goldEgg','goldHatchling'],mobLevels:{goldEgg:[150,150],goldHatchling:[150,150]},portals:[{id:'to_spiders',name:maps.spiders.name,to:'spiders',x:7680,y:180,arrival:{x:7680,y:9840,entryEdge:'south'}}]};
 maps.spiders.portals.push({id:'to_beetlePit',name:maps.beetlePit.name,to:'beetlePit',x:7680,y:10060,arrival:{x:7680,y:400,entryEdge:'north'},unlock:'beetlePit'});
 const shadowMap=(name,seed,portals,width=15360,height=10240)=>({
  name,range:'100+ · PvP',minLevel:100,maxLevel:150,tier:3,pvp:true,biome:'crypt',
  width,height,home:{x:width/2,y:height/2},seed,mobs:0,mobTypes:['shadowGuard'],townId:'traden',portals
 });
 maps.shadowApproach=shadowMap(localize("late-event-ui.shadow-antechamber"),86021,[
  {id:'to_ashes',name:maps.ashes.name,to:'ashes',x:180,y:5200,arrival:{x:14960,y:5200}}
 ]);
 maps.ashes.portals.push({id:'to_shadowApproach',name:maps.shadowApproach.name,to:'shadowApproach',x:15180,y:5200,arrival:{x:400,y:5200},unlock:'shadowApproach'});
 maps.shadowArena={...shadowMap(localize("maps-v060.throne-of-shadows"),86022,[],5200,3900),arena:true};
}
