import{t as localize}from'./language/index.mjs';
import{actorById}from'./actor-lookup.mjs';
import{allianceAllies}from'./alliances.mjs';
import{DUNGEON_MAP,sameDungeonInstance}from'./dungeon-rules.mjs';
export const MAP_COLORS={self:'#fff2ba',ally:'#c6ffd8',alliance:'#64e2d5',clanEnemy:'#df39ff',other:'#ff514f',neutral:'#88c6d3'};
export function mapRelation(viewer,actor,pvp=false,sim=null){
 if(actor.id===viewer.id||viewer.isTournamentCamera&&actor.isPlayer)return'self';
 if(viewer.isTournamentCamera)return actor.clanId===viewer.tournamentLeftClanId?'ally':'clanEnemy';
 if(viewer.mapId===DUNGEON_MAP&&actor.mapId===DUNGEON_MAP&&sameDungeonInstance(viewer,actor))return'ally';
 if(viewer.clanId&&actor.clanId===viewer.clanId)return'ally';
 if(pvp&&sim&&allianceAllies(sim,viewer,actor))return'alliance';
 if(pvp)return actor.clanId?'clanEnemy':'other';
 return'neutral';
}
export const mapActors=sim=>sim.actors.filter(a=>a.alive&&Number.isFinite(a.x)&&Number.isFinite(a.y));
export function inSquad(viewer,actor){
 const group=viewer.clash;
 return !!group&&(group.field?actor.clash===group:group.allies.includes(actor.id));
}
export function actorNameColor(viewer,actor,pvp=false,sim=null){if(pvp&&sim&&allianceAllies(sim,viewer,actor))return MAP_COLORS.alliance;if(viewer.isTournamentCamera)return actor.isPlayer?'#ffe49d':actor.clanId===viewer.tournamentLeftClanId?'#a4d3ff':'#ff9f94';const friendly=actor.id===viewer.id||!!viewer.clanId&&actor.clanId===viewer.clanId;return pvp?(friendly?'#a5ef9e':'#ff8178'):(friendly?'#e0dfc0':'#9fc6d2');}
export const clanColor=(viewer,actor,pvp=true,sim=null)=>actorNameColor(viewer,actor,pvp,sim);
export function actorHealthColor(viewer,actor,pvp=false,sim=null){if(actor.isMob)return'#bb715d';const relation=mapRelation(viewer,actor,pvp,sim);if(relation==='alliance')return MAP_COLORS.alliance;return relation==='clanEnemy'||relation==='other'?actorNameColor(viewer,actor,pvp):'#99b37e';}
export function clashSummary(sim,actor){
 const group=actor.clash;if(!group)return'';
 const present=id=>actorById(sim,id,a=>a.alive&&!a.journey&&a.mapId===actor.mapId);
 const ours=group.allies.filter(id=>{
  const member=present(id);
  return member&&(!group.field||member.clash===group&&member.clanId===group.clanId);
 }).length,foes=group.enemies.map(present).filter(a=>a&&sim.canAttack(actor,a));
 if(!foes.length)return'';
 const enemy=present(group.enemyLeader)||foes[0],clan=sim.clans.find(c=>c.id===enemy.clanId),name=clan?.name||enemy.name;
 const stage=group.resting?localize("map-presentation.recovering-mana"):sim.time<group.rallyUntil?(localize("map-presentation.rallying") + " ")+Math.ceil(group.rallyUntil-sim.time)+(" " + localize("app.s")):localize("map-presentation.fighting");
 return(group.side==='attack'?(localize("map-presentation.attacking") + " "):(localize("map-presentation.defending-against") + " "))+name+(" " + localize("map-presentation.us") + " ")+ours+(" " + localize("map-presentation.enemies") + " ")+foes.length+' · '+stage;
}
