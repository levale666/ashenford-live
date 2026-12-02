// Stable identifiers are gameplay data. Labels belong to the language packs.
const threshold=(metric,target,label,values={})=>({metric,target,label,values});
const flag=metric=>threshold(metric,1,metric);
const visit=id=>flag('visit.'+id);
const boss=(id,own=false)=>flag((own?'own.':'boss.')+id);
export const MASTERY_RANKS=['wood','copper','silver','gold','diamond'];
export const EPIC_PAIRS=[['beetleKingRing','goldStagRing'],['deadAmulet','betrayedAmulet'],['villainEarring','ellieEarring'],['painRing','lightRing'],['painEarring','lightEarring']];
export const WORLD_BOSSES=['spiderKing','lichKing','darkQueen','goldStag','shadowKing','ellieSue'];
const mob=n=>threshold('monsterLevel',n,'monster',{level:n});
const pvp=n=>threshold('clanPvp',n,'pvp',{count:n});
const tax=n=>threshold('tax',n,'tax',{count:n});
const followers=n=>threshold('followers',n,'followers',{count:n});
const floor=n=>threshold('dungeonFloor',n,'floor',{floor:n});
export const MASTERY_PATHS=Object.freeze([
 {id:'wanderer',scope:'hero',ranks:[
  [mob(10),visit('mored')],[mob(30),visit('spiders'),visit('crypt')],
  [mob(50),visit('traden')],[mob(100),visit('castle')],
  [mob(150),visit('mines'),visit('exiles'),visit('ashes')]]},
 {id:'perfection',scope:'hero',ranks:[1,2,3,4,5].map((grade,i)=>[
  threshold('grade',grade,'grade',{grade:['D','C','B','A','S'][i]}),
  threshold('enchant',[1,3,5,7,10][i],'enchant',{rank:[1,3,5,7,10][i]})])},
 {id:'leader',scope:'hero',requires:'clans',ranks:[
  [flag('joined'),flag('leaderMode')],[pvp(1),flag('levelTop10')],
  [followers(10),pvp(100),tax(5000)],[followers(20),pvp(500),tax(20000)],
  [followers(30),pvp(1000),tax(100000)]]},
 {id:'epic',scope:'hero',requires:'clans',ranks:[
  [threshold('epics',1,'epics',{count:1})],[threshold('epics',3,'epics',{count:3})],
  EPIC_PAIRS.map(([first,second])=>({any:['epic.'+first,'epic.'+second],target:1,label:'pair.'+first,values:{}})),
  [threshold('tierTwo',1,'tierTwo')],EPIC_PAIRS.map(([,id])=>flag('epic.'+id))]},
 {id:'confrontation',scope:'hero',requires:'clans',ranks:[
  [flag('tournament')],[flag('tournamentPlace')],[flag('tournamentReward')],
  [threshold('formats',2,'formats',{count:2})],['full','random','top','bottom'].map(id=>flag('format.'+id))]},
 {id:'dungeon',scope:'hero',requires:'dungeons',ranks:[
  [flag('dungeonEnter')],[floor(1)],[floor(5)],
  [floor(10),threshold('talents',1,'talents',{rank:1})],
  [floor(20),threshold('talents',4,'talents',{rank:4})]]},
 {id:'officer',scope:'hero',requires:'clans',ranks:[
  [flag('officer')],[flag('alerts')],[flag('hired')],[flag('hireTop50')],[flag('hire150')]]},
 {id:'throne',scope:'hero',requires:'clans',ranks:[
  [threshold('bosses',1,'bosses')],[boss('spiderKing'),boss('lichKing')],
  [boss('spiderKing'),boss('lichKing'),boss('darkQueen')],[boss('goldStag',true)],
  WORLD_BOSSES.map(id=>boss(id,true))]},
 {id:'knowledge',scope:'hero',ranks:[2,5,10,20,30].map(rank=>[
  threshold('skillRank',rank,'skill',{rank})])}
]);
export const masteryPath=id=>MASTERY_PATHS.find(path=>path.id===id);
export const masteryAvailable=(sim,path)=>path.requires==='dungeons'?sim.worldSettings?.dungeons!==false:
 path.requires==='clans'?sim.worldSettings?.maxClans!==0:true;
export const MASTERY_CONDITIONS=MASTERY_PATHS.flatMap(path=>path.ranks.flat());
