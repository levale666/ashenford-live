import{t as localize,localeTag}from'./language/index.mjs';
import{tournamentFormatName}from'./tournament-rules.mjs';
import{historicalItemName}from'./epic-history-ui.mjs';
import{actorDisplayName,heroName}from'./hero-appearance.mjs';
import{escapeHtml as esc}from'./ui-presentation.mjs';
import{epicAuctionReport}from'./epic-auction-ui.mjs';

export const journalEpicCountMarkup=count=>count>0?'<strong class="journal-epic-count">'+localize('journal-alerts.epic-count',{count})+'</strong>':'';

function actorMarkup(actor,link,at){
 const name=link?link(actor,at):esc(actorDisplayName(actor));
 return name+' ['+actor.level+']'+(actor.clanName?' ('+esc(actor.clanName)+')':'')+(actor.epicCount>0?' · '+journalEpicCountMarkup(actor.epicCount):'');
}

export function journalMessage(entry,link,{full=false,findAuction,clanAlertLink=link}={}){
 if(entry.kind==='level'){
  const scope=entry.scope==='world'?localize("world-journal-ui.world-first"):
   localize('world-journal-ui.class-first',{className:esc(heroName(entry.actor))});
  return actorMarkup(entry.actor,link)+' · '+scope+(" " + localize("world-journal-ui.level") + " ")+entry.actor.level;
 }
 if(entry.kind==='leader'){
  const label=entry.ranking==='pvp'?(localize("world-journal-ui.pvp-leader") + " "):(localize("world-journal-ui.pve-leader") + " ");
  const score=entry.score.toLocaleString(localeTag())+(entry.ranking==='pvp'?(" " + localize("world-journal-ui.points")):(" " + localize("world-journal-ui.monster-kills")));
  return label+actorMarkup(entry.actor,link)+' · '+score;
 }
 if(entry.kind==='clanAlert'){
  const details=[actorMarkup(entry.actor,clanAlertLink,entry.at)];
  if(entry.leftClan)details.push((localize("world-journal-ui.clan-departure") + " ")+esc(entry.leftClan));
  if(entry.keyDeparture)details.push(localize('journal-alerts.key-class',{className:esc(heroName(entry.actor))}));
  if(entry.free)details.push(localize("index.free-agents"));
  if(entry.top)details.push(localize('world-journal-ui.top-ranked',{limit:entry.top.limit,rank:entry.top.rank}));
  return details.join(' · ')+(" " + localize("world-journal-ui.loyalty") + " ")+(entry.loyalty??'—')+')';
 }
 if(entry.kind==='clanAlchemy'){
  return (localize("world-journal-ui.clan-alchemy") + " ")+actorMarkup(entry.actor,link)+(" " + localize("world-journal-ui.your-items-were-enchanted-to"))+entry.enchant+' · '+entry.count.toLocaleString(localeTag())+(" " + localize("world-journal-ui.items"));
 }
 if(entry.kind==='dungeonGather')return esc(entry.clanName)+(" " + localize("world-journal-ui.dungeon-gathering-parties") + " ")+entry.count;
 const format=tournamentFormatName(entry.awards[0]?.tournamentFormat);
 const awards=entry.awards.map((award,index)=>{
  const item=esc(historicalItemName(award.item,award.itemName)),clan=esc(award.clanName);
  const origin=!entry.tournament&&award.tournamentFormat?' · '+esc(tournamentFormatName(award.tournamentFormat)):'';
  if(!award.actor)return clan+' · '+item+(" " + localize("world-journal-ui.awaiting-recipient-in-storage"))+origin;
  const donor=award.fromActorName?(" " + localize("clan-ledger-ui.transferred-by") + " ")+esc(actorDisplayName({id:award.fromActorId,name:award.fromActorName})):'';
  const summary=clan+' · '+item+' '+(award.fromVault?(localize("world-journal-ui.from-storage") + " "):'')+(localize("world-journal-ui.received-by") + " ")+actorMarkup(award.actor,link)+origin+donor;
  if(!full)return summary;
  const selection=award.selection??findAuction?.(award,entry.at);
  const key='world-auction-'+entry.at+'-'+award.actor.id+'-'+award.item+'-'+index;
  const report=epicAuctionReport(selection,link??(a=>esc(actorDisplayName(a)||a.id)),key,award.actor.id);
  return '<div class="journal-award">'+summary+report+'</div>';
 });
 return (entry.tournament?("<strong>" + localize("world-journal-ui.tournament-rewards"))+(format?' · '+esc(format):'')+'</strong><br>':'')+awards.join(full?'':'<br>');
}

export function journalRows(entries,clock,link,options){
 if(!entries.length)return ("<li class=\"journal-empty\">" + localize("world-journal-ui.no-events-yet") + "</li>");
 return entries.map(entry=>'<li'+(entry.kind==='clanAlert'?' class="journal-alert"':'')+'><time>'+clock(entry.at)+'</time><div class="journal-entry">'+journalMessage(entry,link,options)+'</div></li>').join('');
}
