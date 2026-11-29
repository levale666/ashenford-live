import{actorDisplayName,archivedClassName}from'./hero-appearance.mjs';
import{t as localize,legacyLabel}from'./language/index.mjs';
import{tournamentFormatName}from'./tournament-rules.mjs';
import{stageName}from'./tournament-ui.mjs';
import{EPIC_ORIGINS}from'./epic-history.mjs';
import{epicAwardTable,worldTimestamp}from'./epic-history-ui.mjs';
import{escapeHtml as esc}from'./ui-presentation.mjs';

function clanName(sim,event,id){
 if(id==null)return '—';
 const clan=sim.clans.find(value=>value.id===id);
 const name=esc(event.clanNames?.[id]||event.rewards?.find(value=>value.clanId===id)?.clanName||clan?.name||(localize("app.clan") + " ")+id);
 return clan?'<button class="history-link" data-do="eventClan" data-value="'+clan.id+'">'+name+'</button>':name;
}

function bracketMarkup(sim,event){
 if(!event.rounds?.length)return ("<p class=\"muted\">" + localize("tournament-history-ui.the-bracket-for-this-tournament-is") + "</p>");
 return event.rounds.map(round=>{
  const matches=round.matches.map((match,index)=>'<tr><td>'+(index+1)+'</td><td>'+clanName(sim,event,match.left)+'</td><td>'+clanName(sim,event,match.right)+'</td><td>'+clanName(sim,event,match.winner)+'</td></tr>').join('');
  const bye=round.bye!=null?("<p>" + localize("tournament-history-ui.bye") + " ")+clanName(sim,event,round.bye)+'</p>':'';
  return '<section class="world-tournament-stage"><h4>'+esc(stageName(round))+'</h4>'+bye+("<div class=\"rating-table-scroll\"><table class=\"rating-table\"><thead><tr><th>" + localize("app.combat") + "</th><th>" + localize("app.clan") + "</th><th>" + localize("tournament-history-ui.opponent") + "</th><th>" + localize("tournament-history-ui.winner") + "</th></tr></thead><tbody>")+matches+'</tbody></table></div></section>';
 }).join('');
}

function rostersMarkup(sim,event,actorIds){
 const rosters=Object.entries(event.rosters||{});
 if(!rosters.length)return ("<p class=\"muted\">" + localize("tournament-history-ui.this-tournament-s-lineups-are-missing") + "</p>");
 return rosters.map(([id,roster])=>{
  const rows=roster.map(actor=>{
   const name=esc(actorDisplayName(actor)),metrics='<td>'+esc(archivedClassName(actor))+'</td><td>'+actor.level+'</td><td>'+actor.gear+(actor.epics?("<small>" + localize("tournament-history-ui.including"))+actor.epics+(" " + localize("tournament-history-ui.from-epics") + "</small>"):'')+'</td><td>'+actor.skills+' / '+actor.skillCap+'</td>';
   const link=actorIds.has(actor.id)?'<button class="history-link" data-do="inspect" data-value="'+esc(actor.id)+'">'+name+'</button>':
    '<details class="tournament-departed-fighter" data-disclosure="retired-fighter-'+event.cycle+'-'+esc(actor.id)+'"><summary>'+name+("</summary><small>" + localize("tournament-history-ui.archived-participant") + "</small></details>");
   return '<tr><td>'+link+'</td>'+metrics+'</tr>';
  }).join('');
  return '<section class="world-tournament-team"><h4>'+clanName(sim,event,Number(id))+' <small>'+roster.length+(" " + localize("app.fighters-2") + "</small></h4><div class=\"rating-table-scroll\"><table class=\"rating-table\"><thead><tr><th>" + localize("rating-export.name") + "</th><th>" + localize("app.class") + "</th><th>" + localize("app.level") + "</th><th>" + localize("app.gear-score") + "</th><th>" + localize("tournament-history-ui.skill-ranks") + "</th></tr></thead><tbody>")+rows+'</tbody></table></div></section>';
 }).join('');
}

export function tournamentHistoryMarkup(sim,cycle){
 const results=sim.tournament.history||[];
 if(!results.length)return ("<p class=\"notification\">" + localize("tournament-history-ui.no-tournaments-have-finished-yet") + "</p>");
 const selected=results.find(event=>event.cycle===cycle);
 if(!selected){
  const rows=[...results].reverse().map(event=>'<tr><td><button class="history-link" data-do="historyTournament" data-value="'+esc(event.cycle)+'">№'+esc(event.cycle)+'</button></td><td>'+
   esc(tournamentFormatName(event.format)||'—')+'</td><td>'+clanName(sim,event,event.winner)+'</td><td>'+clanName(sim,event,event.runnerUp)+'</td><td>'+(event.at==null?'—':worldTimestamp(event.at))+'</td></tr>').join('');
  return ("<div class=\"rating-table-scroll\"><table class=\"rating-table\"><thead><tr><th>" + localize("tournament-history-ui.tournament") + "</th><th>" + localize("tournament-history-ui.format") + "</th><th>" + localize("tournament-history-ui.winner") + "</th><th>" + localize("tournament-history-ui.runner-up") + "</th><th>" + localize("app.world-time") + "</th></tr></thead><tbody>")+rows+'</tbody></table></div>';
 }
 const actors=new Set(sim.allActors.map(actor=>actor.id));
 const event=selected,format=tournamentFormatName(event.format)||localize("tournament-history-ui.format-not-recorded"),key='history-tournament-'+esc(event.cycle);
 const awards=sim.epicHistory.filter(reward=>reward.boss==='tournament'&&reward.tournamentCycle===event.cycle);
 const rewards=(awards.length?awards:event.rewards?.map(reward=>({...EPIC_ORIGINS[reward.item],...reward,at:event.at,tournamentFormat:event.format,status:reward.actorId?'awarded':'vault'}))||[]).sort((a,b)=>a.place-b.place);
 return ("<div class=\"toolbar\"><button data-do=\"historyTournament\" data-value=\"\">" + localize("tournament-history-ui.all-tournaments") + "</button></div>")+
  '<details class="world-tournament-record" data-disclosure="'+key+("\" open><summary><strong>" + localize("epic-history-ui.tournament-number"))+esc(event.cycle)+' · '+esc(format)+'</strong><time>'+(event.at==null?'—':worldTimestamp(event.at))+'</time></summary>'+
   ("<div class=\"world-tournament-record-body\"><div class=\"world-tournament-places\"><span>" + localize("tournament-history-ui.winner") + " ")+clanName(sim,event,event.winner)+("</span><span>" + localize("tournament-history-ui.runner-up") + " ")+clanName(sim,event,event.runnerUp)+'</span></div>'+
   (event.reason?'<p>'+esc(legacyLabel(event.reason))+'</p>':'')+(rewards.length?epicAwardTable(sim,rewards):'')+
   '<details data-disclosure="'+key+("-bracket\"><summary>" + localize("tournament-history-ui.clan-bracket") + "</summary>")+bracketMarkup(sim,event)+'</details>'+
   '<details data-disclosure="'+key+("-rosters\"><summary>" + localize("tournament-history-ui.team-lineups") + "</summary>")+rostersMarkup(sim,event,actors)+'</details></div></details>';
}
