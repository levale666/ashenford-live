import{gearRatingPower,itemFor,ITEMS,SKILLS,skillMatches,skillLevel}from'./rules.mjs';
import{canonicalHeroName}from'./hero-appearance.mjs';
import{skillTotal}from'./ui-policy.mjs';

const record=value=>value&&typeof value==='object'&&!Array.isArray(value);
const count=value=>Number.isSafeInteger(value)&&value>=0;
const number=value=>Number.isFinite(value)&&value>=0;
const clanId=value=>value==null||count(value);
export function validTournamentHistory(history){
 return Array.isArray(history)&&history.every(event=>{
  if(!record(event)||!count(event.cycle)||event.at!=null&&!number(event.at)||!clanId(event.winner)||!clanId(event.runnerUp))return false;
  if(event.rewards!=null&&(!Array.isArray(event.rewards)||!event.rewards.every(reward=>record(reward)&&
   typeof reward.item==='string'&&Object.hasOwn(ITEMS,reward.item)&&count(reward.clanId)&&count(reward.place)&&
   (reward.actorId==null||typeof reward.actorId==='string'))))return false;
  if(event.clanNames!=null&&(!record(event.clanNames)||Object.values(event.clanNames).some(name=>typeof name!=='string')))return false;
  if(event.rounds!=null&&(!Array.isArray(event.rounds)||!event.rounds.every(round=>record(round)&&count(round.number)&&clanId(round.bye)&&
   Array.isArray(round.matches)&&round.matches.every(match=>record(match)&&count(match.left)&&count(match.right)&&clanId(match.winner)))))return false;
  return event.rosters==null||record(event.rosters)&&Object.values(event.rosters).every(roster=>Array.isArray(roster)&&roster.every(actor=>
   record(actor)&&typeof actor.id==='string'&&typeof actor.name==='string'&&typeof actor.className==='string'&&
   count(actor.level)&&number(actor.gear)&&count(actor.epics)&&count(actor.skills)&&count(actor.skillCap)));
 });
}

function skillCap(actor){
 let total=0;
 for(const [id,skill]of Object.entries(SKILLS)){
  if(skill.universal||!skillMatches(actor,skill))continue;
  for(let rank=1;rank<=(skill.maxRank||30)&&skillLevel(id,rank)<=actor.level;rank++)total++;
 }
 return total;
}

export function captureTournamentRosters(sim){
 const tournament=sim.tournament,actors=new Map(sim.allActors.map(actor=>[actor.id,actor]));
 tournament.clanNames=Object.fromEntries(sim.clans.map(clan=>[clan.id,clan.name]));
 tournament.rosters=Object.fromEntries(Object.entries(tournament.squads).map(([clanId,squad])=>[
  clanId,squad.flatMap(id=>{
   const actor=actors.get(id);
   if(!actor)return [];
   const epics=Object.values(actor.equipment).filter(item=>itemFor(actor,item)?.epic).length;
   return [{id,name:actor.name,classId:actor.type,gender:actor.gender,className:canonicalHeroName(actor),level:actor.level,gear:gearRatingPower(actor),epics,
    skills:skillTotal(actor),skillCap:skillCap(actor)}];
  })
 ]));
}
