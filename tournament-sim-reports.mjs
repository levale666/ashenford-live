import{localeTag}from'./language/index.mjs';
import{t as localize}from'./language/index.mjs';
import{heroName}from'./hero-appearance.mjs';
import{escapeHtml,heroEffects}from'./ui-presentation.mjs';
import{SKILLS,SLOTS,instanceItem}from'./rules.mjs';
import{tournamentSimStageLabel,qualificationScore}from'./tournament-simulator.mjs';

const numbers=new Intl.NumberFormat(localeTag(),{maximumFractionDigits:0});
export const format=n=>numbers.format(n);
export const winRate=row=>row.fights?row.wins/row.fights:0;
const percent=(wins,total)=>total?format(wins/total*100)+'%':'—';
export const outcomes=(wins,losses,draws)=>[wins,losses,draws].join(' / ');
const statuses={semifinal:localize("tournament-sim-reports.reached-semifinals"),finalist:localize("tournament-sim-reports.finalist"),outQualification:localize("tournament-sim-reports.eliminated-in-qualifying"),
 outPlayoff:localize("tournament-sim-reports.eliminated-in-tiebreaker"),outKnockout:localize("tournament-sim-reports.eliminated"),outSemifinal:localize("tournament-sim-reports.eliminated-in-semifinals"),champion:localize("tournament-history-ui.winner"),runnerUp:localize("tournament-history-ui.runner-up")};

export function teamStatus(team){
 return [statuses[team.status],team.eliminatedRound?(localize("tournament-sim-reports.round") + " ")+team.eliminatedRound:'',
  team.qualifierRank?localize("tournament-sim-reports.semifinal-seed-number")+team.qualifierRank:''].filter(Boolean).join(' · ');
}

export function fighterLink(fighter){
 return '<button class="card-link" type="button" data-fighter="'+escapeHtml(fighter.id)+'">'+escapeHtml(fighter.name)+'</button>';
}

export function teamLink(team,label=(localize("tournament-sim-app.team") + " ")+team.id){
 return '<button class="card-link" type="button" data-team-ref="'+escapeHtml(team.ref)+'">'+escapeHtml(label)+'</button>';
}

export function membersMarkup(members){
 return '<ol class="team-members">'+members.map(actor=>'<li>'+fighterLink(actor)+'<small>'+
  escapeHtml(heroName(actor))+' · '+actor.level+(" " + localize("app.lv") + "</small></li>")).join('')+'</ol>';
}

const decisions={fights:localize("tournament-sim-reports.more-bout-wins"),knockouts:localize("tournament-sim-reports.more-knockouts-at-a-tied-score"),lot:localize("tournament-sim-reports.random-draw-after-a-tie-in")};

export function meetingDetails(row){
 const winner=row.lineups.find(team=>team.id===row.winner);
 const sides=row.lineups.map(team=>'<section><h4>'+teamLink(team)+'</h4>'+membersMarkup(team.members)+'</section>').join('');
 const knockouts=row.decision==='knockouts'||row.decision==='lot'?(localize("tournament-sim-reports.knockouts") + " ")+row.knockouts.join(' : '):'';
 return '<p>'+[winner?(localize("tournament-sim-reports.winner") + " ")+winner.id:localize("tournament-sim-reports.draw"),decisions[row.decision],row.fights+' / '+row.limit+(" " + localize("tournament-sim-app.bouts-2")),
  knockouts,row.timeouts?row.timeouts+(" " + localize("tournament-sim-reports.at-time-limit")):''].filter(Boolean).join(' · ')+'</p>'+
  '<div class="meeting-sides">'+sides+'</div>';
}

export function meetingMarkup(row,open){
 return '<li><details class="meeting" data-meeting="'+row.number+'"'+(open?' open':'')+'><summary><span>'+
  tournamentSimStageLabel(row.stage,row.roundNumber)+' · '+row.teams.join(' — ')+(row.stage==='elo'?'':' · №'+row.edition)+
  '</span><strong>'+row.wins.join(' : ')+(row.draws?(" " + localize("tournament-sim-app.draws-2") + " ")+row.draws:'')+'</strong></summary>'+
  '<div class="meeting-detail">'+(open?meetingDetails(row):'')+'</div></details></li>';
}

function roundResults(team){
 const rounds=Object.entries(team.rounds);
 const qualifying=rounds.some(([id])=>id.startsWith('qualification'));
 const rows=rounds.map(([id,row])=>{
  const [stage,number='1']=id.split(':');
  const score=stage==='qualification'&&row.played?format(qualificationScore(row)*100)+'%':'—';
  return '<tr><th scope="row">'+tournamentSimStageLabel(stage,Number(number))+'</th><td>'+
   row.played+' / '+row.plannedMeetings+'</td><td>'+outcomes(row.wins,row.played-row.wins-row.draws,row.draws)+
   '</td><td>'+row.fights+' / '+row.plannedFights+'</td><td>'+
   outcomes(row.fightWins,row.fights-row.fightWins-row.fightDraws,row.fightDraws)+'</td>'+
   (qualifying?'<td>'+score+'</td>':'')+'</tr>';
 }).join('');
 return ("<div class=\"table-shell\"><table class=\"detail-table\"><thead><tr><th>" + localize("tournament-sim-reports.stage") + "</th><th>" + localize("tournament-sim-app.series-2") + "</th>")+
  ("<th>" + localize("tournament-sim-reports.w-l-d") + "</th><th>" + localize("tournament-sim-app.bouts-3") + "</th><th>" + localize("tournament-sim-reports.w-l-d") + "</th>")+
  (qualifying?("<th>" + localize("tournament-sim-reports.round-points") + "</th>"):'')+'</tr></thead><tbody>'+rows+'</tbody></table></div>';
}

export function teamCardMarkup(team,recent){
 const status=teamStatus(team);
 return '<p class="hint">'+[status,team.elo==null?localize("epic-history-ui.tournament-number")+team.edition:(localize("tournament-sim-app.generation") + " ")+team.generation,
  team.elo==null?'':'Elo '+format(team.elo)].filter(Boolean).join(' · ')+'</p>'+
  ("<p>" + localize("tournament-sim-reports.series-win-rate") + " ")+percent(team.wins,team.played)+(" " + localize("tournament-sim-reports.in-bouts") + " ")+percent(team.fightWins,team.fights)+'</p>'+
  roundResults(team)+("<h3>" + localize("tournament-sim-reports.roster") + "</h3>")+membersMarkup(team.members)+
  (recent.length?("<h3>" + localize("tournament-sim-reports.team-series-in-history") + "</h3><ul class=\"card-meetings\">")+recent.map(row=>
   '<li><button class="card-link" type="button" data-show-meeting="'+row.number+'">'+
    tournamentSimStageLabel(row.stage,row.roundNumber)+' · '+row.teams.join(' — ')+' · '+row.wins.join(' : ')+'</button></li>').join('')+'</ul>':'');
}

export function effectsMarkup(actor,time){
 const effects=heroEffects(actor,time).filter(effect=>effect.id!=='pvp');
 return effects.length?effects.map(effect=>{
  const duration=effect.left>0?' · '+Math.ceil(effect.left)+(" " + localize("app.s")):'';
  return '<span class="effect-chip" title="'+escapeHtml(effect.description)+'">'+escapeHtml(effect.name)+duration+'</span>';
 }).join(''):("<span class=\"hint\">" + localize("tournament-sim-reports.no-active-effects") + "</span>");
}

function fighterResultRow(label,row){
 return '<tr><th scope="row">'+label+'</th><td>'+format(row.meetings)+'</td><td>'+
  outcomes(row.meetingWins,row.meetingLosses,row.meetingDraws)+'</td><td>'+format(row.fights)+'</td><td>'+
  outcomes(row.wins,row.losses,row.draws)+'</td><td>'+percent(row.wins,row.fights)+'</td><td>'+
  format(row.knockouts)+'</td><td>'+format(row.damage)+'</td><td>'+format(row.damageTaken)+'</td><td>'+format(row.healing)+'</td></tr>';
}

export function fighterCardMarkup(fighter,context){
 const {profile}=fighter;
 const equipment=Object.entries(profile.loadout).map(([slot,record])=>
  '<li><span>'+SLOTS[slot]+'</span> '+escapeHtml(instanceItem(record)?.name)+'</li>').join('');
 const skills=Object.entries(profile.skills).map(([id,rank])=>'<li>'+escapeHtml(SKILLS[id].name)+' · '+rank+'</li>').join('');
 const local=fighter.eliminatedGeneration?(context.elo?(localize("tournament-sim-app.generation") + " ")+fighter.eliminatedGeneration:localize("epic-history-ui.tournament-number")+fighter.eliminatedEdition):
  context.elo?localize("tournament-sim-reports.current-generation"):localize("epic-history-ui.tournament-number")+context.edition;
 const counts=context.elo?'Elo '+format(fighter.elo):
  (localize("tournament-sim-reports.tournaments-played") + " ")+fighter.tournamentsPlayed+(" " + localize("tournament-sim-reports.survived") + " ")+fighter.tournamentsSurvived;
 return '<p class="hint">'+escapeHtml(heroName(fighter))+' · '+fighter.level+(" " + localize("tournament-sim-reports.lv-gear") + " ")+format(fighter.gear)+
  (fighter.eliminatedGeneration?(" " + localize("tournament-sim-reports.eliminated-in-generation") + " ")+fighter.eliminatedGeneration:'')+'</p>'+
  ("<p>" + localize("app.attack-2") + " ")+format(fighter.attack)+(" " + localize("tournament-sim-reports.defense") + " ")+format(fighter.defense)+' · HP '+format(fighter.maxHp)+
  ' · MP '+format(fighter.maxMp)+' · '+counts+'</p>'+
  (fighter.teamRef?'<p>'+teamLink({ref:fighter.teamRef,id:fighter.teamId})+'</p>':'')+
  ("<div class=\"table-shell\"><table class=\"detail-table\"><thead><tr><th>" + localize("tournament-sim-reports.period") + "</th><th>" + localize("tournament-sim-app.series-2") + "</th><th>" + localize("tournament-sim-reports.w-l-d") + "</th>")+
  ("<th>" + localize("tournament-sim-app.bouts-3") + "</th><th>" + localize("tournament-sim-reports.w-l-d") + "</th><th>" + localize("tournament-sim-reports.bout-win-rate") + "</th><th>" + localize("tournament-sim-reports.knockouts") + "</th><th>" + localize("tournament-sim-reports.damage") + "</th><th>" + localize("tournament-sim-reports.damage-taken") + "</th>")+
  ("<th>" + localize("tournament-sim-reports.healing") + "</th></tr></thead><tbody>")+fighterResultRow(local,fighter.current)+fighterResultRow(localize("tournament-sim-reports.entire-session"),fighter)+'</tbody></table></div>'+
  (equipment?("<details open><summary>" + localize("app.equipment") + "</summary><ul class=\"card-grid\">")+equipment+'</ul></details>':'')+
  (skills?("<details><summary>" + localize("rating-export.skills") + "</summary><ul class=\"card-grid\">")+skills+'</ul></details>':'');
}
