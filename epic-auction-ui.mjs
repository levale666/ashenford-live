import{localeTag}from'./language/index.mjs';
import{t as localize}from'./language/index.mjs';
import{escapeHtml as esc}from'./ui-presentation.mjs';

const number=new Intl.NumberFormat(localeTag(),{maximumFractionDigits:1});
const format=value=>Number.isFinite(value)?number.format(value):'—';
const money=value=>format(value)+' ◉';
const reasons={
 twoVotes:localize("epic-auction-ui.both-votes"),level:localize("epic-auction-ui.character-level"),pvpPoints:localize("epic-auction-ui.lifetime-pvp-points"),
 gearPower:localize("app.gear-score"),random:localize("epic-auction-ui.50-50-draw")
};

export function epicAuctionReport(selection,link,key,winnerId){
 if(!selection)return '';
 const candidates=Array.isArray(selection.candidates)?selection.candidates.filter(a=>a&&typeof a.id==='string'):[];
 const leader=(id,score)=>{
  if(typeof id!=='string'||!id)return '';
  const candidate=candidates.find(a=>a.id===id);
  return link({id,name:candidate?.name})+(candidate?' · '+score(candidate):'');
 };
 const facts=[
  [localize("epic-auction-ui.highest-bidder"),leader(selection.moneyLeader,a=>money(a.funds))],
  [localize("epic-auction-ui.clan-pvp-leader"),leader(selection.pvpLeader,a=>format(a.clanPvpPoints))],
  [localize("epic-auction-ui.deciding-factor"),typeof selection.tieBreak==='string'&&Object.hasOwn(reasons,selection.tieBreak)?reasons[selection.tieBreak]:''],
  [localize("epic-auction-ui.winner-s-votes"),Number.isFinite(selection.votes)?format(selection.votes):''],
  [localize("epic-auction-ui.paid-to-clan"),Number.isFinite(selection.paid)?money(selection.paid):''],
  [localize("epic-auction-ui.clan-pvp-points-spent"),Number.isFinite(selection.pvpSpent)?format(selection.pvpSpent):'']
 ];
 const rows=facts.filter(([,value])=>value).map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>');
 if(!rows.length&&!candidates.length)return '';
 let html='<dl class="epic-auction-facts">'+rows.join('')+'</dl>';
 if(!candidates.length)return html;
 const ranked=[...candidates].sort((a,b)=>Number(b.id===winnerId)-Number(a.id===winnerId)||(b.votes||0)-(a.votes||0));
 html+='<details class="epic-auction-participants" data-disclosure="'+esc(key)+("\"><summary>" + localize("epic-auction-ui.auction-participants") + " ")+ranked.length+'</summary>'+
  '<div class="rating-table-scroll"><table class="rating-table epic-auction-table"><thead><tr>'+
  [localize("dungeon-ui.character"),localize("epic-auction-ui.votes"),localize("epic-auction-ui.funds"),localize("app.clan-pvp"),localize("app.level"),localize("epic-auction-ui.lifetime-pvp"),localize("app.equipment")].map(label=>'<th scope="col">'+label+'</th>').join('')+
  '</tr></thead><tbody>';
 for(const a of ranked){
  html+='<tr'+(a.id===winnerId?' class="epic-auction-winner"':'')+'>'+
   [link(a),format(a.votes),money(a.funds),format(a.clanPvpPoints),format(a.level),format(a.pvpPoints),format(a.gearPower)]
    .map(value=>'<td>'+value+'</td>').join('')+'</tr>';
 }
 return html+'</tbody></table></div></details>';
}
