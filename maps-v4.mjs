import{t as localize}from'./language/index.mjs';
import{extendFinalMaps}from'./maps-v050.mjs';
// Map topology is separate from terrain decoration and navigation.
export function extendMaps(maps){
 Object.assign(maps.starter,{minLevel:1,maxLevel:5,tier:1,pvp:false,townId:'town',mobTypes:['keltir','wolf','goblin']});
 Object.assign(maps.highlands,{minLevel:6,maxLevel:10,tier:1,pvp:false,townId:'town',mobTypes:['orc','scout','fungus']});
 Object.assign(maps.pvp,{minLevel:6,maxLevel:10,tier:1,pvp:true,townId:'town',mobTypes:['nightwolf','wraith','shade'],range:'6–10 · PvP'});
 maps.town.city=true;maps.town.tier=1;
 maps.starter.portals.find(g=>g.to==='town').y=maps.starter.height/2;
 const field=(name,minLevel,pvp,seed)=>({name,minLevel,maxLevel:minLevel+4,tier:2,pvp,biome:pvp?'ruins':'ancient',range:minLevel+'–'+(minLevel+4)+(pvp?' · PvP':''),width:15360,height:10240,home:{x:1400,y:5200},seed,mobs:150,portals:[],townId:'mored',mobTypes:pvp?['bonearcher','runecaster','golem']:['treant','sylph','stag']});
 maps.ancient=field(localize("maps-v4.ancient-biome-forest-edge"),11,false,40701);maps.ancientDeep=field(localize("maps-v4.ancient-biome-heart"),16,false,40702);
 maps.ruins=field(localize("maps-v4.shattered-ruins-outskirts"),11,true,40703);maps.ruinsDeep=field(localize("maps-v4.shattered-ruins-citadel"),16,true,40704);
 maps.mored={name:localize("maps-v4.mored"),range:localize("app.town-2"),city:true,tier:2,width:3072,height:2048,home:{x:1550,y:1100},seed:40705,mobs:0,portals:[]};
 const connect=(a,b,pa,pb)=>{maps[a].portals.push({id:'to_'+b,name:maps[b].name,x:pa.x,y:pa.y,to:b,arrival:{x:pb.x+(pb.x<1000?220:-220),y:pb.y}});maps[b].portals.push({id:'to_'+a,name:maps[a].name,x:pb.x,y:pb.y,to:a,arrival:{x:pa.x+(pa.x<1000?220:-220),y:pa.y}});};
 connect('highlands','ancient',{x:15180,y:5200},{x:180,y:5200});connect('pvp','ruins',{x:15180,y:5200},{x:180,y:5200});
 connect('ancient','ancientDeep',{x:15180,y:5200},{x:180,y:5200});connect('ruins','ruinsDeep',{x:15180,y:5200},{x:180,y:5200});
 connect('ancientDeep','mored',{x:15180,y:5200},{x:180,y:1024});connect('ruinsDeep','mored',{x:15180,y:5200},{x:2890,y:1024});
 const upper=(name,min,max,pvp,biome,seed,types,levels,count)=>({name,minLevel:min,maxLevel:max,tier:3,pvp,biome,range:min+'–'+max+(pvp?' · PvP':''),width:15360,height:10240,home:{x:430,y:5200},seed,mobs:count,portals:[],townId:'mored',mobTypes:types,mobLevels:Object.fromEntries(types.map((type,i)=>[type,levels[i]]))});
 maps.ogres=upper(localize("maps-v4.ogre-camp"),21,30,false,'ogres',45001,['ogreGuard','ogreArcher','ogreChief'],[[21,30],[21,30],[25,30]],150);
 maps.spiders=upper(localize("app.spider-lair"),21,30,true,'spiders',45002,['spider'],[[21,30]],100);
 maps.spiders.shared=true;
 maps.fallen=upper(localize("maps-v4.valley-of-the-fallen"),31,40,true,'fallen',45003,['skeleton','zombie','ghoul','deadWarrior'],[[31,35],[33,37],[35,39],[38,40]],160);
 maps.shadows=upper(localize("maps-v4.shadow-trail"),41,50,true,'shadows',45004,['spirit','ghost','shadow','deadPrincess'],[[41,45],[43,47],[45,49],[48,50]],160);
 connect('mored','ogres',{x:1536,y:180},{x:180,y:5200});
 connect('mored','spiders',{x:1536,y:1868},{x:180,y:5200});
 connect('spiders','fallen',{x:15180,y:5200},{x:180,y:5200});
 connect('fallen','shadows',{x:15180,y:5200},{x:180,y:5200});
 maps.stones=upper(localize("maps-v4.valley-of-whispering-stones"),51,60,false,'stones',49001,['sandWarrior','livingStone','stoneGolem','stoneGiant'],[[51,55],[53,57],[55,59],[58,60]],160);
 maps.fallenStars=upper(localize("maps-v4.valley-of-fallen-stars"),51,60,true,'stars',54003,['giantLarva','giantButterfly','giantAnt','antLancer'],[[51,55],[53,57],[55,59],[58,60]],160);
 maps.wilten={name:localize("maps-v4.wilten"),range:localize("app.town-2"),city:true,tier:3,biome:'marble',width:3072,height:2048,home:{x:1550,y:1100},seed:49002,mobs:0,portals:[]};
 maps.lakes=upper(localize("maps-v4.mourning-lakes"),61,70,true,'lakes',49003,['lakeSoul','dryad','fairy','faunKing'],[[61,65],[63,67],[65,69],[68,70]],160);
 maps.phantom=upper(localize("maps-v4.spirit-world"),61,70,true,'phantom',49004,['reflection'],[[61,70]],0);
 maps.crypt=upper(localize("app.crypt"),71,80,true,'crypt',49005,['deadSoul'],[[71,75]],50);
 for(const id of ['stones','fallenStars','lakes','phantom','crypt'])maps[id].townId='wilten';
 connect('shadows','stones',{x:15180,y:5200},{x:180,y:5200});
 connect('stones','wilten',{x:15180,y:5200},{x:180,y:1024});
 maps.stones.portals.push({id:'to_fallenStars',name:maps.fallenStars.name,x:7680,y:10060,to:'fallenStars',arrival:{x:400,y:5200}});
 maps.fallenStars.portals.push({id:'to_stones',name:maps.stones.name,x:180,y:5200,to:'stones',arrival:{x:7680,y:9840,entryEdge:'south'}});
 connect('wilten','lakes',{x:2890,y:1024},{x:180,y:5200});
 connect('wilten','phantom',{x:1536,y:1868},{x:180,y:5200});
 connect('lakes','crypt',{x:15180,y:5200},{x:180,y:5200});
 extendFinalMaps(maps);
}
export function routeMaps(maps,from,to){if(from===to)return[from];const queue=[[from]],seen=new Set([from]);while(queue.length){const route=queue.shift();for(const g of maps[route.at(-1)]?.portals||[]){if(seen.has(g.to))continue;const next=[...route,g.to];if(g.to===to)return next;seen.add(g.to);queue.push(next);}}return[];}
export function closestTown(maps,mapId){if(maps[mapId]?.city)return mapId;if(!maps[mapId]?.portals?.length&&maps[mapId]?.townId)return maps[mapId].townId;const cities=Object.keys(maps).filter(k=>maps[k].city);return cities.sort((a,b)=>routeMaps(maps,mapId,a).length-routeMaps(maps,mapId,b).length||(a===maps[mapId]?.townId?-1:b===maps[mapId]?.townId?1:0))[0]||'town';}
