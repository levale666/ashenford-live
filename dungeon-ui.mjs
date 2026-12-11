import{t as localize,localeTag}from'./language/index.mjs';
import{heroName,actorDisplayName,archivedClassName}from'./hero-appearance.mjs';
import{compareLevelRank}from'./progression-limits.mjs';
import{escapeHtml as esc}from'./ui-presentation.mjs';
import{icon}from'./icons.mjs';
import{historicalActor,worldTimestamp}from'./epic-history-ui.mjs';
import{MOB_TYPES}from'./rules.mjs';
import{allianceClanOptions}from'./alliances.mjs';
import{DUNGEON_MAP,DUNGEON_PARTY_SIZE,DUNGEON_ROOMS,DUNGEON_ROOM_TYPES,dungeonFloorOf}from'./dungeon-rules.mjs';
import{DUNGEON_UPGRADES,dungeonTrainingReason,dungeonUpgradeOffer,dungeonUpgradeRank}from'./dungeon-upgrades.mjs';
import{
 atDungeonEntrance,canExitHeroDungeon,canLaunchDungeon,canManageHeroDungeon,canReplaceInDungeon,canTakeDungeonLeadership,dungeonMembers,dungeonParties,
 dungeonPartyOf,dungeonRecruitPool,dungeonWindow,dungeonsEnabled
}from'./dungeons.mjs';

export const DUNGEON_TABS=Object.freeze({own:localize("dungeon-ui.our-party"),parties:localize("dungeon-ui.parties"),leaders:localize("dungeon-ui.leaders"),records:localize("dungeon-ui.records")});

const duration=seconds=>{
 const whole=Math.max(0,Math.ceil(seconds));
 return Math.floor(whole/60)+':'+String(whole%60).padStart(2,'0');
};
const floorFor=(sim,party)=>party.floor??dungeonFloorOf(sim.allActors.find(a=>a.id===party.leaderId));
const canPlay=hero=>hero.alive&&!hero.eliminated&&!hero.awaitingClass;
const availableRecruits=(sim,party,window,alliance=false)=>window.open&&canManageHeroDungeon(sim,party)&&party.members.length<DUNGEON_PARTY_SIZE?
 dungeonRecruitPool(sim,party,{alliance}).sort(compareLevelRank):[];
const actorLabel=a=>actorDisplayName(a)+' · '+a.level+(" " + localize("app.lv"));
const leaders=sim=>sim.allActors.filter(a=>dungeonFloorOf(a)>1)
 .sort((a,b)=>dungeonFloorOf(b)-dungeonFloorOf(a)||compareLevelRank(a,b));

export function dungeonPanelState(sim,tab='own'){
 if(tab==='leaders')return JSON.stringify([tab,leaders(sim).map(a=>[a.id,a.name,a.level,a.clanId,dungeonFloorOf(a)]),
  sim.clans.map(c=>[c.id,c.name])]);
 if(tab==='records')return JSON.stringify([tab,sim.dungeons.record,sim.dungeons.firstClears,sim.retiredBots,sim.botDeaths,
  sim.allActors.length,sim.player.createdAt,sim.player.eliminated,sim.player.awaitingClass]);
 const hero=sim.player,own=dungeonPartyOf(sim,hero),window=dungeonWindow(sim);
 const groups=tab==='own'?(own?[own]:[]):dungeonParties(sim);
 const parties=groups.map(party=>[party.id,party.phase,party.manual,party.room,party.remaining,party.leaderId,party.leaderName,floorFor(sim,party),party.startFloor,party.attempt,
  party.startsAt===null?null:Math.ceil(party.startsAt-sim.time),
  dungeonMembers(sim,party).map(a=>[a.id,a.name,a.type,a.gender,a.level,a.alive,a.mapId,!!a.journey,atDungeonEntrance(a)])]);
 const applicants=tab==='own'?[...availableRecruits(sim,own,window),...availableRecruits(sim,own,window,true)]
  .map(a=>[a.id,a.name,a.type,a.gender,a.level,a.clanId,a.dungeonPartyId,dungeonPartyOf(sim,a)?.leaderName,atDungeonEntrance(a)]):null;
 return JSON.stringify([tab,window.open,window.closing,Math.ceil(window.remaining),hero.clanId,hero.alive,
  hero.level,hero.mapId,hero.dungeonAutoTravel,hero.dungeonPartyId,atDungeonEntrance(hero),dungeonFloorOf(hero),parties,applicants,
  tab==='own'?sim.alliances:null]);
}

function rosterTable(rows,button){
 const actions=rows.some(row=>row.control);
 const body=rows.map(({actor,organizer,status,ready,origin,control,clanName})=>
  '<tr data-ui-key="dungeon-member-'+esc(actor.id)+'"><td class="dungeon-character">'+button(actorLabel(actor),'inspect',actor.id)+
  (organizer?("<small class=\"dungeon-member-note\">" + localize("dungeon-ui.organizer") + "</small>"):'')+
  (clanName?'<small class="dungeon-member-note">'+esc(clanName)+'</small>':'')+'</td><td>'+esc(heroName(actor))+'</td>'+
  '<td class="dungeon-member-status'+(ready?' is-ready':'')+'">'+esc(status)+
  (origin?'<small class="dungeon-member-note">'+esc(origin)+'</small>':'')+'</td>'+
  (actions?'<td class="dungeon-member-action">'+(control||'')+'</td>':'')+'</tr>').join('');
 return '<table class="dungeon-roster"><colgroup><col><col class="dungeon-class-column"><col class="dungeon-status-column">'+
  (actions?'<col class="dungeon-action-column">':'')+("</colgroup><thead><tr><th scope=\"col\">" + localize("dungeon-ui.character") + "</th><th scope=\"col\">" + localize("app.class") + "</th>")+
  ("<th scope=\"col\">" + localize("dungeon-ui.status") + "</th>")+(actions?("<th scope=\"col\" aria-label=\"" + localize("app.action") + "\"></th>"):'')+
  '</tr></thead><tbody>'+body+'</tbody></table>';
}

function attemptMarkup(party){
 const run=party.startFloor==null?'':
  ("<span>" + localize("dungeon-ui.starting-floor") + " ")+party.startFloor+("</span><span>" + localize("dungeon-ui.floors-cleared") + " ")+(party.floor-party.startFloor)+'</span>';
 return '<span class="dungeon-attempt">'+run+("<span>" + localize("dungeon-ui.attempt-number"))+party.attempt+'</span></span>';
}

function partyMarkup(sim,party,button,{own=false,open=false,editing=false,joining=false,highlightShortage=false}={}){
 const active=party.phase==='active',members=dungeonMembers(sim,party);
 const ready=members.filter(a=>active?a.alive&&a.mapId===DUNGEON_MAP:atDungeonEntrance(a)).length;
 const count='<span class="dungeon-arrival-count'+(highlightShortage&&ready<DUNGEON_PARTY_SIZE?' is-incomplete':'')+'">'+
  ready+'/'+DUNGEON_PARTY_SIZE+'</span>';
 const phase=active?(localize("dungeon-ui.room") + " ")+party.room+(" " + localize("app.of") + " ")+DUNGEON_ROOMS.length+(" " + localize("dungeon-ui.enemies") + " ")+party.remaining:
  party.startsAt===null?localize("dungeon-ui.manual-start"):party.startsAt>sim.time?(localize("dungeon-ui.starts-in") + " ")+duration(party.startsAt-sim.time):localize("dungeon-ui.waiting-at-entrance");
 const rows=members.map(a=>{
  const atGate=atDungeonEntrance(a);
  const status=active?!a.alive?localize("app.unconscious"):a.mapId===DUNGEON_MAP?localize("dungeon-ui.in-room"):atGate?localize("dungeon-ui.at-entrance-waiting-for-next-floor"):localize("dungeon-ui.outside-dungeon"):
   atGate?localize("dungeon-ui.at-entrance"):a.journey?localize("dungeon-ui.traveling"):localize("dungeon-ui.gathering");
  let control='';
  if(editing&&!a.isPlayer)control=button(localize("dungeon-ui.remove"),'dungeonRemove',a.id);
  else if(joining&&canReplaceInDungeon(sim,party,a))control=button(localize("dungeon-ui.take-slot"),'dungeonJoin',a.id);
  return {actor:a,organizer:a.id===party.leaderId,status,ready:atGate,control};
 });
 return '<details class="dungeon-party'+(own?' is-own':'')+'" data-disclosure="dungeon-'+party.id+'-'+party.phase+'"'+(open?' open':'')+
  '><summary><span class="dungeon-party-heading"><strong>'+esc(party.clanName)+' · '+esc(actorDisplayName({id:party.leaderId,name:party.leaderName}))+
  ("</strong><span class=\"dungeon-party-progress\">" + localize("app.floor") + " ")+floorFor(sim,party)+' · '+phase+' · '+count+' '+
  (active?localize("dungeon-ui.in-room-2"):localize("dungeon-ui.at-entrance-2"))+(active?attemptMarkup(party):'')+'</span></span></summary>'+rosterTable(rows,button)+'</details>';
}

function ownPartyMarkup(sim,button,expandOwn){
 if(!dungeonsEnabled(sim))return ("<p>" + localize("dungeon-ui.dungeons-were-disabled-when-this-world") + "</p>");
 const hero=sim.player,own=dungeonPartyOf(sim,hero),window=dungeonWindow(sim);
 const actions=[];
 if(window.open&&canPlay(hero)&&hero.mapId!==DUNGEON_MAP){
  if(hero.dungeonAutoTravel)actions.push(button(localize("dungeon-ui.cancel-travel"),'dungeonTravel','0'));
  else if(!atDungeonEntrance(hero))actions.push(button(localize("dungeon-ui.go-to-entrance"),'dungeonTravel','1'));
 }
 if(window.open&&canPlay(hero)&&!own&&hero.clanId){
  actions.push(button(localize("dungeon-ui.your-party-automatic-recruitment"),'dungeonCreate','auto'));
  actions.push(button(localize("dungeon-ui.your-party-manual-recruitment"),'dungeonCreate','manual'));
 }
 if(own?.phase==='gathering'){
  if(canTakeDungeonLeadership(sim,own))actions.push(button(localize("dungeon-ui.take-leadership"),'dungeonTakeLead'));
  actions.push(button(localize("dungeon-ui.leave-party"),'dungeonLeave'));
 }
 if(canExitHeroDungeon(sim,own)&&own.phase==='active')actions.push(button(localize("dungeon-ui.leave-dungeon"),'dungeonExit'));
 const timing=window.open?(localize("dungeon-ui.entrance-closes-in") + " ")+duration(window.remaining):window.closing?
  (localize("dungeon-ui.entrance-closed-exit-in") + " ")+duration(window.remaining):localize("dungeon-ui.entrance-closed");
 const gate=atDungeonEntrance(hero)?localize("dungeon-ui.you-are-at-the-cave"):localize("dungeon-ui.entrance-in-northern-trayden");
 let html='<div class="dungeon-intro"><div><strong>'+timing+'</strong><p>'+gate+(" " + localize("dungeon-ui.your-floor") + " ")+dungeonFloorOf(hero)+'</p></div></div>';
 if(actions.length)html+='<div class="dungeon-actions">'+actions.join('')+'</div>';
 if(!own)return html+'<p>'+(window.open&&!hero.clanId?localize("dungeon-ui.you-need-a-clan-to-form"):localize("dungeon-ui.you-have-no-party-yet"))+'</p>';
 html+=partyMarkup(sim,own,button,{own:true,open:own.phase==='gathering'||expandOwn,editing:window.open&&canManageHeroDungeon(sim,own),highlightShortage:own.phase==='gathering'});
 const rows=availableRecruits(sim,own,window).map(a=>{
  const source=dungeonPartyOf(sim,a),ready=atDungeonEntrance(a);
  const origin=source?(localize("dungeon-ui.from-party") + " ")+actorDisplayName({id:source.leaderId,name:source.leaderName}):'';
  return {actor:a,ready,status:ready?localize("dungeon-ui.at-entrance"):origin||localize("dungeon-ui.available"),origin:ready?origin:'',
   control:button(source?localize("dungeon-ui.move-over"):localize("dungeon-ui.add"),'dungeonAdd',a.id)};
 });
 if(rows.length)html+=("<details class=\"dungeon-party\" data-disclosure=\"dungeon-recruits\" open><summary><strong>" + localize("dungeon-ui.available-clanmates") + "</strong></summary>")+
  rosterTable(rows,button)+'</details>';
 if(allianceClanOptions(sim).jointDungeons&&canManageHeroDungeon(sim,own)&&window.open){
  const allied=availableRecruits(sim,own,window,true).map(a=>{
   const source=dungeonPartyOf(sim,a),ready=atDungeonEntrance(a);
   return {actor:a,ready,clanName:sim.clans.find(c=>c.id===a.clanId)?.name,
    status:ready?localize('dungeon-ui.at-entrance'):localize('dungeon-ui.available'),
    origin:source?localize('dungeon-ui.from-party')+' '+actorDisplayName({id:source.leaderId,name:source.leaderName}):'',
    control:button(source?localize('dungeon-ui.move-over'):localize('dungeon-ui.add'),'dungeonAdd',a.id)};
  });
  html+='<details class="dungeon-party dungeon-alliance-recruits" data-disclosure="dungeon-alliance-recruits" open><summary><strong>'+localize('alliance-options.recruits')+'</strong></summary>'+
   (allied.length?rosterTable(allied,button):'<p>'+localize('alliance-options.no-recruits')+'</p>')+'</details>';
 }
 if(own.phase==='gathering'&&own.manual&&own.leaderId===hero.id){
  const ready=canLaunchDungeon(sim,own),incomplete=own.members.length<DUNGEON_PARTY_SIZE;
  html+='<div class="dungeon-launch'+(incomplete?' is-incomplete':'')+'" data-ui-key="dungeon-launch">'+
   button(localize("dungeon-ui.begin-run")+' · '+localize('dungeon-ui.party-count',{count:own.members.length,total:DUNGEON_PARTY_SIZE}),'dungeonLaunch','',!ready,ready?'':localize('dungeon-ui.launch-requirement'))+
   (ready&&incomplete?'<p>'+esc(localize('dungeon-ui.incomplete-warning'))+'</p>':'')+'</div>';
 }
 return html;
}

function partiesMarkup(sim,button,expandOwn){
 const hero=sim.player,own=dungeonPartyOf(sim,hero),window=dungeonWindow(sim);
 const parties=dungeonParties(sim).sort((a,b)=>Number(b.phase==='active')-Number(a.phase==='active')||
  floorFor(sim,b)-floorFor(sim,a)||(b.room||0)-(a.room||0)||a.id-b.id);
 const hint=window.open&&!own&&hero.clanId&&parties.some(p=>p.clanId===hero.clanId&&p.phase==='gathering'&&!p.manual)?
  ("<p>" + localize("dungeon-ui.in-an-automatic-party-you-can") + "</p>"):'';
 return hint+(parties.map(party=>partyMarkup(sim,party,button,{own:party===own,
  open:party===own&&(party.phase==='gathering'||expandOwn),joining:window.open&&!own,highlightShortage:true})).join('')||("<p>" + localize("dungeon-ui.no-parties-yet") + "</p>"));
}

function leadersMarkup(sim,button){
 const ranked=leaders(sim);
 if(!ranked.length)return ("<p>" + localize("dungeon-ui.no-one-has-unlocked-floor-2") + "</p>");
 const clans=new Map(sim.clans.map(c=>[c.id,c.name]));
 const rows=ranked.map((a,index)=>'<tr data-ui-key="dungeon-leader-'+esc(a.id)+'"'+(a.isPlayer?' class="is-player"':'')+
  '><td>'+(index+1)+'</td><td class="dungeon-character">'+button(actorLabel(a),'inspect',a.id)+'</td><td>'+
  esc(clans.get(a.clanId)??'—')+'</td><td class="dungeon-metric">'+dungeonFloorOf(a)+'</td></tr>').join('');
 return ("<table class=\"dungeon-table\" aria-label=\"" + localize("dungeon-ui.dungeon-organizer-rankings") + "\"><thead><tr>")+
  ("<th scope=\"col\">№</th><th scope=\"col\">" + localize("dungeon-ui.organizer") + "</th><th scope=\"col\">" + localize("app.clan") + "</th>")+
  ("<th scope=\"col\" class=\"dungeon-metric\" aria-sort=\"descending\">" + localize("dungeon-ui.unlocked-floor") + "</th></tr></thead><tbody>")+rows+'</tbody></table>';
}

export function dungeonTrainingMarkup(sim,button){
 const hero=sim.player,blocked=dungeonTrainingReason(sim,hero);
 const cards=Object.entries(DUNGEON_UPGRADES).map(([id,spec])=>{
  const {rank,cost,reason}=dungeonUpgradeOffer(hero,id);
  const effect=rank?' · +'+rank*spec.step+spec.unit:'';
  const next=cost===null?localize("app.maximum-rank"):localize("dungeon-ui.next-rank")+(rank+1)*spec.step+spec.unit;
  const action=cost===null?'':button((rank?localize("app.upgrade"):localize("app.learn"))+' · '+cost.toLocaleString(localeTag())+' ◉',
   'learnDungeonUpgrade',id,!!(blocked||reason),blocked||reason);
  return '<article class="skill-card '+(rank?'learned':'unlearned')+'">'+icon(spec.icon)+
   '<div class="card-copy"><strong>'+spec.name+("</strong><span class=\"skill-state\">" + localize("dungeon-ui.rank") + " ")+rank+'/'+spec.cap+effect+'</span>'+
   '<small>'+next+'</small></div><div class="card-actions">'+action+'</div></article>';
 }).join('');
 return ("<p>" + localize("dungeon-ui.available-coins") + " <strong>")+hero.coins.toLocaleString(localeTag())+' ◉</strong></p>'+
  (blocked?'<p class="notification">'+esc(blocked)+'</p>':'')+'<div class="skill-grid">'+cards+'</div>';
}

export function dungeonProfileUpgradesMarkup(actor){
 return '<div class="bot-skills">'+Object.entries(DUNGEON_UPGRADES).map(([id,spec])=>{
  const rank=dungeonUpgradeRank(actor,id),effect=rank?' · +'+rank*spec.step+spec.unit:'';
  return '<div class="bot-skill">'+icon(spec.icon)+'<span>'+spec.name+
   ("<strong>" + localize("dungeon-ui.rank") + " ")+rank+' / '+spec.cap+effect+'</strong></span></div>';
 }).join('')+'</div>';
}

const passageNames=[localize("dungeon-ui.left-passage"),localize("dungeon-ui.center-passage"),localize("dungeon-ui.right-passage")];

export function dungeonRoomChoiceMarkup(choice){
 if(choice.options===null)return '<button type="button" data-dungeon-route="auto">'+localize("dungeon-ui.continue-run")+'</button>';
 return choice.options.map((types,index)=>{
  const counts=new Map();
  for(const type of types)counts.set(type,(counts.get(type)||0)+1);
  const enemies=DUNGEON_ROOM_TYPES.filter(type=>counts.has(type)).map(type=>
   '<span class="dungeon-route-enemy"><span>'+MOB_TYPES[type].name+'</span><span>×'+counts.get(type)+'</span></span>').join('');
  return '<button type="button" data-dungeon-route="'+index+'"><strong>'+passageNames[index]+'</strong>'+
   ("<span class=\"dungeon-route-count\">" + localize("dungeon-ui.enemies-2") + " ")+types.length+'</span>'+enemies+'</button>';
 }).join('');
}

function recordActorLinks(sim){
 const byId=new Map(sim.allActors.map(a=>[a.id,a])),byName=new Map(sim.allActors.map(a=>[a.name,a]));
 return (name,id,createdAt)=>{
  const actor=id==null?byName.get(name):byId.get(id);
  const sameLife=actor&&!actor.retiredLife&&(createdAt==null?actor.name===name:(actor.createdAt??0)===createdAt);
  return historicalActor(sameLife?actor:null,name,undefined,createdAt,id);
 };
}

function recordRoster(record,actorLink){
 const rows=record.roster.map(a=>{
  const upgrades=Object.entries(DUNGEON_UPGRADES).map(([id,spec])=>[spec.name,dungeonUpgradeRank(a,id)]);
  const ranks=upgrades.map(([,rank])=>rank);
  const progression=ranks.some(Boolean)?'<span title="'+esc(upgrades.map(([name,rank])=>name+' '+rank).join(' · '))+'">'+
   ranks.join('/')+'</span>':a.level;
  return '<tr><td class="dungeon-character">'+actorLink(a.name,a.actorId,a.createdAt)+'</td><td>'+esc(archivedClassName(a))+
   '</td><td class="dungeon-metric">'+progression+'</td><td class="dungeon-metric">'+
   a.gear.toLocaleString(localeTag(),{maximumFractionDigits:1})+'</td></tr>';
 }).join('');
 return ("<table class=\"dungeon-table\" aria-label=\"" + localize("dungeon-ui.roster-at-the-time-of-the") + "\"><thead><tr>")+
  ("<th scope=\"col\">" + localize("dungeon-ui.character") + "</th><th scope=\"col\">" + localize("app.class") + "</th><th scope=\"col\" class=\"dungeon-metric\">" + localize("dungeon-ui.level-upgrades") + "</th>")+
  ("<th scope=\"col\" class=\"dungeon-metric\">" + localize("app.gear-score") + "</th></tr></thead><tbody>")+rows+'</tbody></table>';
}

function recordMarkup(record,actorLink){
 if(!record)return ("<p>" + localize("dungeon-ui.the-record-appears-when-the-first") + "</p>");
 const attempt=record.attempt?(" " + localize("dungeon-ui.attempt-number-2"))+record.attempt:'';
 return ("<div class=\"dungeon-record\"><strong>" + localize("app.floor") + " ")+record.floor+(" " + localize("app.room") + " ")+record.room+(" " + localize("app.of") + " ")+DUNGEON_ROOMS.length+attempt+
  (record.at!=null?(" " + localize("dungeon-ui.world-time") + " ")+worldTimestamp(record.at):'')+
  ("</strong><span>" + localize("dungeon-ui.organizer") + " ")+actorLink(record.leaderName,record.leaderId,record.leaderCreatedAt)+' · '+esc(record.clanName)+'</span></div>'+
  ("<details class=\"dungeon-party\" data-disclosure=\"dungeon-record-roster\"><summary>" + localize("dungeon-ui.roster-at-the-time-of-the") + "</summary>")+
  recordRoster(record,actorLink)+'</details>';
}

function firstClearsMarkup(clears={},actorLink){
 const records=Object.values(clears).sort((a,b)=>b.floor-a.floor);
 return ("<h3>" + localize("dungeon-ui.first-floor-clears") + "</h3>")+(records.map(record=>
  '<details class="dungeon-party" data-disclosure="dungeon-first-clear-'+record.floor+'">'+
  ("<summary><span class=\"dungeon-party-heading\"><strong>" + localize("app.floor") + " ")+record.floor+(" " + localize("app.room") + " ")+record.room+
  (record.at!=null?(" " + localize("dungeon-ui.world-time") + " ")+worldTimestamp(record.at):'')+
  '</strong><span class="dungeon-party-progress">'+esc(record.clanName)+' · '+actorLink(record.leaderName,record.leaderId,record.leaderCreatedAt)+
  '</span></span></summary>'+recordRoster(record,actorLink)+'</details>').join('')||
  ("<p>" + localize("dungeon-ui.the-first-record-appears-when-a") + "</p>"));
}

export function dungeonPanelMarkup(sim,button,tab='own',expandOwn=false){
 const nav=("<div class=\"category-tabs dungeon-tabs\" role=\"group\" aria-label=\"" + localize("app.dungeons") + "\">")+Object.entries(DUNGEON_TABS).map(([id,label])=>
  '<button type="button" data-do="dungeonTab" data-value="'+id+'" aria-pressed="'+(id===tab)+'"'+
  (id===tab?' class="active"':'')+'>'+label+'</button>').join('')+'</div>';
 if(tab==='leaders')return nav+leadersMarkup(sim,button);
 if(tab==='records'){
  const actorLink=recordActorLinks(sim);
  return nav+recordMarkup(sim.dungeons.record,actorLink)+firstClearsMarkup(sim.dungeons.firstClears,actorLink);
 }
 return nav+(tab==='parties'?partiesMarkup(sim,button,expandOwn):ownPartyMarkup(sim,button,expandOwn));
}

export function dungeonExitCountdown(sim,window=dungeonWindow(sim)){
 return localize('dungeon-ui.exit-in')+' '+duration(window.exitRemaining);
}

export function dungeonHud(sim){
 const viewer=sim.viewActor,watchingRoom=viewer.mapId===DUNGEON_MAP,party=watchingRoom?dungeonPartyOf(sim,viewer):null;
 const window=dungeonWindow(sim),notice=sim.dungeons.notice;
 let announcement='';
 if(party&&window.closing)announcement=(localize("dungeon-ui.leaving-the-dungeon-in") + " ")+Math.ceil(window.remaining)+(" " + localize("app.s"));
 else if(window.open&&notice?.until>sim.time&&notice.clanId===sim.player.clanId)announcement=localize("dungeon-ui.your-clan-is-forming-a-dungeon");
 return {announcement,status:party?(localize("app.floor") + " ")+party.floor+(" " + localize("app.room") + " ")+party.room+(localize("dungeon-ui.5-enemies") + " ")+party.remaining+' · '+dungeonExitCountdown(sim,window):''};
}
