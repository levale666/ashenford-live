import{t as localize,legacyLabel}from'./language/index.mjs';
import{actorDisplayName}from'./hero-appearance.mjs';
import{tournamentFormatName}from'./tournament-rules.mjs';
import{ITEMS,MOB_TYPES,GRADES,QUALITIES}from'./rules.mjs';import{itemIcon}from'./icons.mjs';import{escapeHtml as esc}from'./ui-presentation.mjs';
import{ALLIANCE_LABELS}from'./alliances.mjs';
import{epicHistoryRevision}from'./epic-history.mjs';
const orderedHistory=new WeakMap();
export function epicHistoryPage(sim,kind='awards',page=0){
 const source=(kind==='inheritance'?sim.epicInheritance:sim.epicHistory)||[];
 const revision=epicHistoryRevision(sim);
 let cached=orderedHistory.get(source);
 if(!cached||cached.revision!==revision||cached.length!==source.length){
  const records=kind==='inheritance'?[...source].reverse().sort((a,b)=>b.at-a.at):[...source].sort((a,b)=>b.at-a.at||b.id-a.id);
  cached={revision,length:source.length,records,vault:records.filter(e=>e.status==='vault').length};
  orderedHistory.set(source,cached);
 }
 const pageSize=40,pages=Math.max(1,Math.ceil(source.length/pageSize));
 page=Math.max(0,Math.min(pages-1,Math.floor(page)||0));
 return {...cached,records:cached.records.slice(page*pageSize,(page+1)*pageSize),page,pages};
}
function historyPaging(view){
 if(view.pages===1)return'';
 const button=(label,page,disabled)=>'<button data-do="epicPage" data-value="'+page+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
 return '<div class="toolbar">'+button(localize("app.newer"),view.page-1,view.page===0)+
  '<span>'+localize("app.page")+' '+(view.page+1)+' / '+view.pages+'</span>'+
  button(localize("app.older"),view.page+1,view.page===view.pages-1)+'</div>';
}
export function worldTimestamp(time){const n=Math.max(0,Math.floor(time||0));return[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(v=>String(v).padStart(2,'0')).join(':');}
const departureLabels={oldAge:localize("epic-history-ui.died-of-old-age"),pvp:localize("epic-history-ui.killed-in-pvp")};
const historyLink=(name,action,id,born)=>'<button class="history-link" data-do="'+action+'" data-value="'+esc(id)+'"'+
 (Number.isFinite(born)?' data-history-birth="'+born+'"':'')+'>'+esc(name)+'</button>';
const unavailable=(name,reason)=>'<span class="epic-unavailable">'+esc(name)+'<small>'+esc(reason)+'</small></span>';

export function historicalActor(actor,name,departure,at,id=actor?.id){
 const sameLife=actor&&!(Number.isFinite(at)&&actor.createdAt>at);
 const reason=departure||(sameLife&&(actor.eliminated||actor.awaitingClass)?'pvp':null);
 const label=actorDisplayName({id,name:name||actor?.name});
 if(sameLife&&!reason)return historyLink(label,'inspect',actor.id,actor.createdAt??0);
 return unavailable(label||localize("dungeon-ui.character"),departureLabels[reason]||localize("epic-history-ui.left-the-world"));
}

export function historicalItemName(item,storedName,enchant){
 const spec=ITEMS[item],recorded=typeof storedName==='string'?storedName:'';
 const suffix=recorded.match(/ \+(\d+)$/);
 const label=suffix?recorded.slice(0,suffix.index):recorded;
 const grade=spec&&!spec.epic&&spec.tier?' '+GRADES[spec.grade]+'-'+QUALITIES[spec.tier]:'';
 const base=label&&!(grade&&label.endsWith(grade))?legacyLabel(label):legacyLabel(spec?.name)||item;
 const rank=enchant??Number(suffix?.[1]);
 return rank>0?base+' +'+rank:base;
}

function historicalClan(clan,id,name){
 if(clan)return historyLink(name||clan.name,'eventClan',clan.id);
 return id==null?localize("app.no-clan"):unavailable(name||localize("app.clan"),localize("epic-history-ui.clan-dissolved"));
}

export function epicHistoryMarkup(sim,page=0){
 const view=epicHistoryPage(sim,'awards',page),records=view.records;
 const note=("<p class=\"epic-history-note\">" + localize("epic-history-ui.drop-and-recipient-history-times-are") + "</p>");
 if(!records.length)return note+("<p class=\"notification\">" + localize("epic-history-ui.no-epic-drops-yet") + "</p>");
 const cycles=new Set(sim.tournament?.history?.map(result=>result.cycle));
 return note+'<p>'+view.length+(" " + localize("epic-history-ui.entries-in-storage") + " ")+view.vault+'</p>'+historyPaging(view)+epicAwardTable(sim,records,cycles);
}
export function epicAwardTable(sim,records,tournamentLinks=new Set()){
 const actors=new Map(sim.allActors.map(actor=>[actor.id,actor])),clans=new Map(sim.clans.map(clan=>[clan.id,clan]));
 let html=("<div class=\"rating-table-scroll\"><table class=\"rating-table epic-history-table\"><thead><tr><th>" + localize("app.world-time") + "</th><th>" + localize("epic-history-ui.item") + "</th><th>" + localize("epic-history-ui.clan-at-drop") + "</th><th>" + localize("epic-history-ui.recipient") + "</th><th>" + localize("epic-history-ui.current-clan") + "</th></tr></thead><tbody>");
 for(const e of records){
  const actor=actors.get(e.actorId),clan=clans.get(e.clanId),receivedAt=e.awardedAt??e.at;
  const available=actor&&!e.actorDeparture&&!actor.eliminated&&!actor.awaitingClass&&!(actor.createdAt>receivedAt);
  const recipient=e.status==='vault'?(clan?("<span class=\"muted\">" + localize("epic-history-ui.in-storage-awaiting-recipient") + "</span>"):("<span class=\"muted\">" + localize("epic-history-ui.storage-closed") + "</span>")):
   historicalActor(actor,e.actorName,e.actorDeparture,receivedAt,e.actorId);
  const currentClan=available?historicalClan(clans.get(actor.clanId),actor.clanId):'—';
  const tournament=e.boss==='tournament',source=tournament?[localize("app.clan-tournament"),tournamentFormatName(e.tournamentFormat),e.place+(" " + localize("epic-history-ui.place"))]:[MOB_TYPES[e.boss]?.name,ALLIANCE_LABELS[e.allianceId]];
  if(e.fromVault)source.push(localize("epic-history-ui.awarded-from-storage"));
  const link=tournament&&tournamentLinks.has(e.tournamentCycle)?'<button class="history-link" data-do="historyTournament" data-value="'+e.tournamentCycle+("\">" + localize("epic-history-ui.tournament-number"))+e.tournamentCycle+'</button>':'';
  html+='<tr><td class="epic-time">'+worldTimestamp(e.at)+'</td><td><div class="epic-item">'+itemIcon(ITEMS[e.item])+'<span>'+esc(ITEMS[e.item]?.name||e.item)+'<small>'+esc(source.filter(Boolean).join(' · ')||localize("epic-history-ui.awarded-from-storage"))+'</small>'+link+'</span></div></td><td>'+historicalClan(clan,e.clanId,e.clanName)+'</td><td>'+recipient+(e.awardedAt!==null&&e.awardedAt>e.at?("<small>" + localize("epic-history-ui.awarded") + " ")+worldTimestamp(e.awardedAt)+'</small>':'')+'</td><td>'+currentClan+'</td></tr>';
 }
 return html+'</tbody></table></div>';
}

export function epicInheritanceMarkup(sim,page=0){
 if(!sim.epicInheritance.length)return ("<p class=\"notification\">" + localize("epic-history-ui.no-epic-inheritance-records-yet") + "</p>");
 const actors=new Map(sim.allActors.map(actor=>[actor.id,actor])),clans=new Map(sim.clans.map(clan=>[clan.id,clan]));
 const view=epicHistoryPage(sim,'inheritance',page),records=view.records;
 const rows=records.map(e=>{
  const item=esc(historicalItemName(e.baseId,e.name,e.enchant))+(e.count>1?' ×'+e.count:'');
  const recipient=e.actorId?historicalActor(actors.get(e.actorId),e.actorName,e.actorDeparture,e.at,e.actorId):("<span class=\"muted\">" + localize("epic-history-ui.item-lost") + "</span>");
  return '<tr><td class="epic-time">'+worldTimestamp(e.at)+'</td><td><div class="epic-item">'+itemIcon(ITEMS[e.baseId])+'<span>'+item+'</span></div></td><td>'+
   historicalClan(clans.get(e.clanId),e.clanId,e.clanName)+'</td><td>'+unavailable(actorDisplayName({id:e.fromActorId,name:e.fromActorName}),departureLabels.oldAge)+'</td><td>'+
   recipient+(e.officerPromoted?("<small>" + localize("epic-history-ui.promoted-to-officer") + "</small>"):'')+'</td></tr>';
 }).join('');
 return historyPaging(view)+("<div class=\"rating-table-scroll\"><table class=\"rating-table epic-history-table\"><thead><tr><th>" + localize("app.world-time") + "</th><th>" + localize("epic-history-ui.item") + "</th><th>" + localize("app.clan") + "</th><th>" + localize("epic-history-ui.from") + "</th><th>" + localize("epic-history-ui.recipient") + "</th></tr></thead><tbody>")+rows+'</tbody></table></div>';
}
