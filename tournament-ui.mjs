import{t as localize,legacyLabel}from'./language/index.mjs';
import{TOURNAMENT,tournamentFormatName,tournamentLocked,currentTournamentMatch,tournamentPrizeIds,tournamentStandings}from'./tournament-rules.mjs';
import{ITEMS}from'./rules.mjs';
import{heroName}from'./hero-appearance.mjs';
import{escapeHtml as esc,clanChartColor}from'./ui-presentation.mjs';
import{itemIcon}from'./icons.mjs';
import{tournamentNextMarkup}from'./world-cycle-ui.mjs';
const clock=s=>{const n=Math.max(0,Math.ceil(s||0));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');};
const clanName=(sim,id)=>sim.clans.find(c=>c.id===id)?.name||'—';
const clanLink=(sim,id)=>'<button class="tournament-link" data-do="eventClan" data-value="'+esc(id)+'">'+esc(clanName(sim,id))+'</button>';
export const stageName=round=>({qualification:localize("tournament-ui.round-1-qualifying"),playoff:localize("tournament-ui.round-1-tiebreakers"),semifinal:localize("tournament-ui.round-2-semifinals"),final:localize("tournament-ui.round-3-final")})[round.stage]||(round.matches.length===1&&round.bye===null?localize("tournament-simulator.final"):(localize("tournament-ui.round") + " ")+round.number);
export function tournamentView(sim){
 const e=sim.tournament;if(!e||e.phase==='idle')return null;
 if(e.phase==='preparation'){const left=Math.max(0,e.startsAt-sim.time);return{label:(localize("tournament-ui.tournament-preparation") + " ")+clock(left),detail:[tournamentFormatName(e.format),localize("tournament-ui.clan-changes-are-allowed")].filter(Boolean).join(' · '),countdown:left>0&&left<=60?Math.ceil(left):null,locked:false};}
 if(e.phase==='finished')return{label:e.winner?(localize("tournament-ui.tournament-complete") + " ")+clanName(sim,e.winner):localize("tournament-ui.tournament-canceled"),detail:[tournamentFormatName(e.format),legacyLabel(e.reason)||localize("tournament-ui.first-and-second-place-rewards")].filter(Boolean).join(' · '),countdown:null,locked:false};
 const m=currentTournamentMatch(sim),round=e.rounds.at(-1),arena=sim.tournamentArena;
 const teams=m?[m.left,m.right].map(id=>({name:clanName(sim,id),alive:0,total:e.squads[id]?.length||0})):[];
 if(m&&arena)for(const a of arena.allActors)if(a.alive)teams[a.clanId===m.left?0:1].alive++;
 const remaining=Math.max(0,e.phaseUntil-e.elapsed);
 return{
  label:round?stageName(round)+(" " + localize("tournament-ui.bout") + " ")+(e.matchIndex+1)+'/'+round.matches.length:localize("tournament-history-ui.tournament"),
  detail:teams.map(t=>t.name+' '+t.alive+'/'+t.total).join(' — '),teams,format:tournamentFormatName(e.format),
  countdown:e.phase==='countdown'?Math.max(1,Math.ceil(remaining)):null,locked:true,
  winner:e.phase==='interval'&&remaining<=TOURNAMENT.winnerDisplay?clanName(sim,m?.winner):null,
  stage:e.phase==='fighting'?(localize("tournament-ui.fight") + " ")+clock(Math.min(arena?.time??0,TOURNAMENT.fightTimeLimit))+' / '+clock(TOURNAMENT.fightTimeLimit):e.phase==='interval'?(localize("tournament-ui.winner") + " ")+clanName(sim,m?.winner):localize("app.before-the-fight")
 };
}
export function tournamentStandingsMarkup(sim,{compact=false}={}){
 const e=sim.tournament;
 const rows=tournamentStandings(e).map(row=>{
  const clan=compact?esc(clanName(sim,row.clanId)):clanLink(sim,row.clanId)+(e.seeds?.includes(row.clanId)?(" " + localize("tournament-ui.advanced")):'');
  return '<tr><td>'+clan+'</td><td>'+row.played+'</td><td>'+row.wins+'</td></tr>';
 }).join('');
 return '<table class="'+(compact?'tournament-standing-table':'rating-table')+("\"><thead><tr><th scope=\"col\">" + localize("app.clan") + "</th><th scope=\"col\">" + localize("tournament-ui.appearances") + "</th><th scope=\"col\">" + localize("tournament-ui.points") + "</th></tr></thead><tbody>")+rows+'</tbody></table>';
}
function prizeDetails(item){return[item.defense?(localize("app.defense-2") + " ")+item.defense:'',item.attackBonus?localize("app.attack")+Math.round(item.attackBonus*100)+'%':'',item.defenseBonus?localize("app.defense")+Math.round(item.defenseBonus*100)+'%':'',item.hpPercent?'HP +'+Math.round(item.hpPercent*100)+'%':'',item.mpPercent?'MP +'+Math.round(item.mpPercent*100)+'%':'',item.attackSpeedBonus?localize("app.attack-speed")+Math.round(item.attackSpeedBonus*100)+'%':''].filter(Boolean).join(' · ');}
export function tournamentMarkup(sim){
 const e=sim.tournament,v=tournamentView(sim);if(!v)return("<p class=\"notification\">" + localize("tournament-ui.the-tournament-begins-after-the-next") + "</p>");
 let html='<section class="tournament-summary"><h3>'+esc(v.label)+'</h3><p>'+esc(v.detail)+'</p>'+(v.stage?'<p>'+esc([v.stage,v.format].filter(Boolean).join(' · '))+'</p>':'')+'<p class="muted">'+(v.locked?localize("tournament-ui.the-world-and-its-timers-are"):e.phase==='finished'?localize("tournament-ui.the-world-has-resumed-the-next"):''+(TOURNAMENT.preparation/60)+(" " + localize("tournament-ui.minutes-of-preparation-after-the-dark")))+'</p></section>';
 if(e.phase==='finished')html+=tournamentNextMarkup(sim);
 html+='<div class="tournament-prizes">'+tournamentPrizeIds(e.cycle).map((id,index)=>'<article>'+itemIcon(ITEMS[id])+'<div><small>'+(!index?localize("tournament-history-ui.winner"):localize("tournament-history-ui.runner-up"))+'</small><strong>'+esc(ITEMS[id].name)+'</strong><p>'+esc(prizeDetails(ITEMS[id]))+'</p></div></article>').join('')+'</div>';
 if(e.rewards.length)html+=("<section class=\"tournament-awards\"><h3>" + localize("tournament-ui.reward-recipients") + "</h3>")+e.rewards.map(r=>'<p>'+esc(r.place)+(" " + localize("tournament-ui.place") + " ")+clanLink(sim,r.clanId)+' · '+esc(ITEMS[r.item].name)+' → '+(r.actorId?'<button class="tournament-link" data-do="inspect" data-value="'+esc(r.actorId)+'">'+esc(r.actorName)+'</button>':localize("tournament-ui.in-clan-storage-awaiting-recipient"))+'</p>').join('')+'</section>';
 if(e.rounds.length){html+=("<h3>" + localize("tournament-ui.tournament-bracket") + "</h3>");
 if(e.rounds.some(round=>round.stage==='qualification')){
  html+='<div class="rating-table-scroll">'+tournamentStandingsMarkup(sim)+'</div>';
 }
 html+='<div class="tournament-bracket">';
 for(const [index,round] of e.rounds.entries()){
  const active=tournamentLocked(sim)&&round===e.rounds.at(-1);
  html+='<details class="tournament-round" data-disclosure="tournament-stage-'+index+'" '+(active||!tournamentLocked(sim)&&round===e.rounds.at(-1)?'open':'')+'><summary>'+esc(stageName(round))+' · '+round.matches.filter(m=>m.winner!==null).length+'/'+round.matches.length+'</summary>';
  if(round.bye!==null)html+='<div class="tournament-bye">'+clanLink(sim,round.bye)+("<small>" + localize("tournament-ui.advances-with-a-bye") + "</small></div>");
  for(const [i,match] of round.matches.entries()){
   html+='<article class="tournament-pair '+(active&&e.matchIndex===i?'is-current':'')+("\"><strong>" + localize("app.combat") + " ")+(i+1)+'/'+round.matches.length+'</strong>';
   html+=[match.left,match.right].map((id,side)=>{
    const squad=e.squads[id],participation=match.appearances?.[side];
    return '<div class="tournament-team '+(match.winner===id?'is-winner':'')+'" style="--team-color:'+clanChartColor(id)+'">'+clanLink(sim,id)+'<span>'+squad.length+(" " + localize("app.fighters-2"))+(squad.includes(sim.player.id)?(" " + localize("tournament-ui.you-are-on-the-roster")):'')+(participation?(" " + localize("tournament-ui.clan-bout") + " ")+esc(participation.number)+'/'+esc(participation.total):'')+'</span>'+(match.winner===id?("<b>" + localize("tournament-ui.victory") + "</b>"):'')+'</div>';
   }).join('')+(match.winner!==null?("<small>" + localize("tournament-ui.duration") + " ")+clock(match.duration)+(match.timedOut?(" " + localize("tournament-ui.time-limit-reached")):'')+'</small>':'')+'</article>';
  }
  html+='</details>';
 }html+=("</div><h3>" + localize("tournament-ui.tournament-rosters") + "</h3>");
 for(const id of e.clanIds){html+='<details class="tournament-roster" data-disclosure="tournament-clan-'+esc(id)+'"><summary>'+esc(clanName(sim,id))+' · '+e.squads[id].length+(" " + localize("app.fighters-2") + "</summary><div class=\"rating-table-scroll\"><table class=\"rating-table\"><thead><tr><th>" + localize("dungeon-ui.character") + "</th><th>" + localize("app.class") + "</th><th>" + localize("app.level") + "</th><th>" + localize("tournament-ui.inspect") + "</th></tr></thead><tbody>");
  for(const actorId of e.squads[id]){const a=sim.scene.allActors.find(a=>a.id===actorId)||sim.allActors.find(a=>a.id===actorId);if(!a)continue;html+='<tr class="'+(a.isPlayer?'own-player':'')+'"><td>'+esc(a.name)+(a.isPlayer?(" " + localize("tournament-ui.you")):'')+'</td><td>'+esc(heroName(a))+'</td><td>'+a.level+'</td><td><button data-do="inspect" data-value="'+esc(a.id)+("\">" + localize("app.inspect-2") + "</button></td></tr>");}
  html+='</tbody></table></div></details>';
 }}
 return html+("<section class=\"event-rules\"><h3>" + localize("tournament-ui.rules") + "</h3><p>" + localize("tournament-ui.when-preparation-starts-unaffiliated-bots-get") + "</p><p>" + localize("tournament-ui.the-format-is-chosen-at-random") + " ")+(e.rounds.length&&!e.bracketVersion?localize("tournament-ui.this-tournament-uses-the-previous-elimination"):localize("tournament-ui.in-qualifying-each-clan-meets-three"))+("</p><p>" + localize("tournament-ui.before-each-match-fighters-receive-full") + " ")+TOURNAMENT.fightTimeLimit/60+(" " + localize("tournament-ui.minutes-at-the-limit-compare-the") + "</p><p>" + localize("tournament-ui.light-goes-to-the-winner-and") + "</p><p>" + localize("tournament-ui.the-world-resumes-after-the-final") + "</p></section>");
}
