import{t as localize,localeTag}from'./language/index.mjs';
import{actorDisplayName}from'./hero-appearance.mjs';
import{historicalItemName}from'./epic-history-ui.mjs';
import{tournamentFormatName}from'./tournament-rules.mjs';
import{ITEMS,marketItem}from'./rules.mjs';
import{auctionFunds}from'./wallet.mjs';
import{escapeHtml as esc}from'./ui-presentation.mjs';
import{EPIC_ORIGINS}from'./epic-history.mjs';
import{epicAuctionReport}from'./epic-auction-ui.mjs';

const origins={goldStag:localize("clan-ledger-ui.giant-golden-stag-beetle"),shadowKing:localize("clan-ledger-ui.king-s-shadow"),ellieSue:localize("clan-ledger-ui.ellie-sue"),spiderKing:localize("app.giant-spider"),lichKing:localize("app.lich"),darkQueen:localize("app.dark-queen"),tournament:localize("app.clan-tournament")};
const gold=n=>Number(n||0).toLocaleString(localeTag())+' ◉';
const itemName=e=>historicalItemName(e.baseId||e.item,e.name,e.enchant);
export const clanFunds=members=>members.reduce((total,actor)=>total+auctionFunds(actor),0);

const ledgerIndexes=new WeakMap(),emptyEntries=[];
function ledgerIndex(entries){
 let index=ledgerIndexes.get(entries);
 if(!index||index.count>entries.length){index={active:[],legacy:[],count:0};ledgerIndexes.set(entries,index);}
 for(;index.count<entries.length;index.count++){
  const entry=entries[index.count],legacy=entry.kind==='gift'||entry.kind==='giftChain'&&!entry.sourceEpic&&!entry.manual&&!entry.classChange;
  index[legacy?'legacy':'active'].push(index.count);
 }
 return index;
}

export function clanLedgerMarkup(clan,{funds,page,clock,button,actorName,legacy=false}){
 const ledger=clan.ledger,entries=ledger?.entries||emptyEntries,index=ledgerIndex(entries),visible=legacy?index.legacy:index.active,pageSize=20;
 const pages=Math.max(1,Math.ceil(visible.length/pageSize));
 page=Math.min(Math.max(0,page),pages-1);
 const actor=(id,name)=>{
  const currentName=id&&actorName(id),label=actorDisplayName({id,name:name||currentName});
  return currentName?button(label,'inspect',id):esc(label||id||localize("clan-ledger-ui.member"));
 };
 const summaries=[
  [localize("clan-ledger-ui.current-treasury"),clan.gold],[localize("clan-ledger-ui.member-savings"),funds],[localize("clan-ledger-ui.opening-treasury-balance"),ledger?.openingGold],
  [localize("clan-ledger-ui.total-receipts"),(ledger?.tax||0)+(ledger?.auction||0)+(ledger?.inheritance||0)+(ledger?.event||0)],[localize("clan-ledger-ui.loot-taxes"),ledger?.tax],[localize("clan-ledger-ui.golden-eggs"),ledger?.event],[localize("clan-ledger-ui.epic-payments"),ledger?.auction],[localize("clan-ledger-ui.payouts-to-lower-level-members"),ledger?.paid],
  [localize("app.clan-bank-2"),clan.bank],[localize("clan-ledger-ui.bank-deposits"),ledger?.bankIncome],[localize("clan-ledger-ui.recruitment-paid-from-bank"),ledger?.recruitmentPaid],
  [localize('clan-enhancements.expenses'),ledger?.enhancementsPaid],
  ...(ledger?.enhancementsPersonalPaid?[[localize('clan-enhancements.personal-expenses'),ledger.enhancementsPersonalPaid]]:[]),
  [localize('junior-officers.upkeep-total'),ledger?.juniorOfficerUpkeep],
  [localize('class-change.bank-expenses'),ledger?.classChangePaid]
 ];
 let html=("<p class=\"muted\">" + localize("clan-ledger-ui.treasury-tracked-from") + " ")+clock(ledger?.startedAt||0)+(" " + localize("clan-ledger-ui.world-time-member-savings-include-their") + "</p><dl class=\"clan-ledger-totals\">")+summaries.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+gold(value)+'</dd></div>').join('')+'</dl>';
 if(ledger?.partialHistory)html+=("<p class=\"notification\">" + localize("clan-ledger-ui.past-auctions-are-shown-from-saved") + "</p>");
 const pending=[...(clan.itemVault||[]).map(e=>({name:marketItem(e)?.name||e.item,who:e.fromActorName})),
  ...Object.entries(clan.epicVault||{}).filter(([,n])=>n>0).map(([item,n])=>({name:itemName({item})+' ×'+n}))];
 if(pending.length)html+=("<details data-disclosure=\"ledger-vault\"><summary>" + localize("clan-ledger-ui.in-storage") + " ")+pending.length+'</summary><ul>'+pending.map(e=>'<li>'+esc(e.name)+(e.who?(" " + localize("clan-ledger-ui.transferred-by") + " ")+esc(e.who):'')+'</li>').join('')+'</ul></details>';
 html+=("<h3>" + localize("clan-ledger-ui.transaction-history") + "</h3>");
 if(index.legacy.length||legacy)html+='<div class="toolbar">'+button(legacy?localize("clan-ledger-ui.back-to-recent-transactions"):(localize("clan-ledger-ui.earlier-transfers") + " ")+index.legacy.length,'clanLedgerLegacy',legacy?'0':'1')+'</div>';
 if(!visible.length)return html+("<p class=\"muted\">" + localize("clan-ledger-ui.no-transactions-yet") + "</p>");
 const pager='<div class="toolbar">'+button(localize("app.newer"),'clanLedgerPage',page-1,page===0)+("<span>" + localize("app.page") + " ")+(page+1)+' / '+pages+' · '+visible.length+(" " + localize("clan-ledger-ui.entries") + "</span>")+button(localize("app.older"),'clanLedgerPage',page+1,page===pages-1)+'</div>';
 html+=pager+'<ol class="clan-ledger-entries">';
 for(let pos=visible.length-1-page*pageSize;pos>=Math.max(0,visible.length-(page+1)*pageSize);pos--){
  const i=visible[pos];
  const e=entries[i],time=clock(e.at)+(e.recovered?(" " + localize("clan-ledger-ui.older-entry")):'');
  let row;
  if(e.kind==='dividend'){
   row=("<strong>" + localize("clan-ledger-ui.treasury-payout") + " ")+gold(e.amount)+'</strong><p>'+gold(e.share)+(" " + localize("clan-ledger-ui.per-member") + " ")+e.members.length+(" " + localize("clan-ledger-ui.recipients-remaining") + " ")+gold(e.balance)+'</p><details data-disclosure="dividend-'+i+("\"><summary>" + localize("clan-ledger-ui.recipients") + "</summary><div class=\"ledger-recipients\">")+e.members.map(a=>actor(a.id,a.name)).join('')+'</div></details>';
  }else if(e.kind==='enhancement'){
   row='<strong>'+esc(localize('clan-enhancements.paid'))+' · '+gold(e.cost)+'</strong><p>'+esc(localize(['clan-enhancements',e.id,'name'].join('.')))+' · '+e.rank+'</p>';
   row+='<p>'+esc(localize(e.paymentSource==='player'?'clan-enhancements.source-player':'clan-enhancements.source-bank'))+(e.paymentSource==='player'?' · '+actor(e.payerId,e.payerName):'')+'</p>';
  }else if(e.kind==='juniorAppointment'){
   row='<strong>'+esc(localize('junior-officers.appointment-log'))+' · '+gold(e.cost)+'</strong><p>'+actor(e.actorId,e.actorName)+'</p><p>'+esc(localize('junior-officers.payer'))+' · '+actor(e.payerId,e.payerName)+'</p>';
  }else if(e.kind==='juniorLoyalty'){
   row='<strong>'+esc(localize('junior-officers.check-log'))+' · −'+gold(e.cost)+'</strong><p>'+actor(e.actorId,e.actorName)+' · '+esc(localize(e.stayed?'junior-officers.stayed':'junior-officers.left'))+'</p><p>'+esc(localize('junior-officers.bank-balance'))+' · '+gold(e.balance)+'</p>';
  }else if(e.kind==='classChange'){
   row='<strong>'+esc(localize('class-change.log'))+' · '+gold(e.cost)+'</strong><p>'+actor(e.actorId,e.actorName)+' · '+esc(localize(['class-change','class-'+e.from].join('.')))+' → '+esc(localize(['class-change','class-'+e.to].join('.')))+'</p><p>'+esc(localize('app.clan-bank'))+' · '+gold(e.bankContribution)+' · '+esc(localize('app.hero-s-cash'))+' · '+gold(e.playerContribution)+'</p><p>'+esc(localize('class-change.remainder'))+' · '+gold(e.remainder)+'</p>';
  }else if(e.kind==='recruitment'){
   row=("<strong>" + localize("clan-ledger-ui.recruitment-auction") + " ")+gold(e.amount)+'</strong><p>'+actor(e.actorId,e.actorName)+' ['+e.level+localize("clan-ledger-ui.joined-the-clan-and-received-the")+(e.replacedId?(" " + localize("clan-ledger-ui.replaced") + " ")+actor(e.replacedId,e.replacedName):'')+'</p>';
   if(e.recruiterId)row+=("<p>" + localize("clan-ledger-ui.invited-by") + " ")+actor(e.recruiterId,e.recruiterName)+(" " + localize("clan-ledger-ui.bank") + " ")+gold(e.bankContribution)+(" " + localize("clan-ledger-ui.personal-contribution") + " ")+gold(e.playerContribution)+'</p>';
  }else if(e.kind==='inheritance'){
   row=("<strong>" + localize("clan-ledger-ui.inheritance") + " ")+actor(e.actorId,e.actorName)+'</strong>';
   if(e.amount)row+=("<p>" + localize("clan-ledger-ui.to-treasury") + " ")+gold(e.amount-e.bankShare)+(" " + localize("clan-ledger-ui.to-recruitment-bank") + " ")+gold(e.bankShare)+'</p>';
   if(e.transfers.length)row+='<details data-disclosure="inheritance-'+i+("\"><summary>" + localize("clan-ledger-ui.items-transferred") + " ")+e.transfers.length+'</summary><ul>'+e.transfers.map(step=>'<li>'+actor(step.actorId,step.actorName)+(" " + localize("app.received") + " ")+esc(itemName(step))+'</li>').join('')+'</ul></details>';
  }else{
   const origin=e.fromActorId||e.fromActorName?actor(e.fromActorId,e.fromActorName):esc([origins[EPIC_ORIGINS[e.baseId||e.item]?.boss]||localize("clan-ledger-ui.clan-reward"),tournamentFormatName(e.tournamentFormat)].filter(Boolean).join(' · '));
   const source=e.automatic===true?localize("clan-ledger-ui.automatic-transfer"):e.automatic===false?localize("clan-ledger-ui.transferred-by-2"):localize("clan-ledger-ui.source");
   if(e.kind==='deposit')row=("<strong>" + localize("clan-ledger-ui.moved-to-storage") + " ")+esc(itemName(e))+'</strong><p>'+source+' · '+origin+(" " + localize("clan-ledger-ui.awaiting-an-eligible-recipient") + "</p>");
   else if(e.kind==='giftChain'){
    const trigger=e.sourceEpic?(localize("clan-ledger-ui.after-the-reward") + " ")+esc(itemName({item:e.sourceEpic})):source;
    row=("<strong>" + localize("clan-ledger-ui.clan-transfer") + " ")+esc(itemName(e))+'</strong><p>'+trigger+' · '+origin+(e.fromVault?(" " + localize("clan-ledger-ui.from-storage")):'')+'</p>';
    if(e.transfers.length)row+='<ul>'+e.transfers.map(step=>("<li>" + localize("clan-ledger-ui.player") + " ")+actor(step.actorId,step.actorName)+(" " + localize("app.received") + " ")+esc(itemName(step))+'</li>').join('')+'</ul>';
    if(e.listing)row+='<p>'+esc(itemName(e.listing))+' · '+(e.listing.discarded?esc(localize('class-change.discarded')):esc(localize(e.listing.offered?'clan-ledger-ui.listed-on-the-market':'clan-ledger-ui.stayed-with-its-owner'))+' '+actor(e.listing.actorId,e.listing.actorName))+'</p>';
    if(e.liquidation)row+='<p>'+esc(itemName(e.liquidation))+(" " + localize("clan-ledger-ui.bought-by-a-vendor") + " ")+actor(e.liquidation.actorId,e.liquidation.actorName)+(" " + localize("app.received") + " ")+gold(e.liquidation.amount)+'</p>';
   }
   else if(e.kind==='gift'){
    const recipient=actor(e.actorId,e.actorName),vault=e.fromVault?(" " + localize("clan-ledger-ui.from-storage")):'';
    if(e.amount!=null)row=("<strong>" + localize("clan-ledger-ui.sale-at-vendor-price") + " ")+esc(itemName(e))+'</strong><p>'+recipient+(" " + localize("app.received") + " ")+gold(e.amount)+vault+'</p>';
    else row=("<strong>" + localize("clan-ledger-ui.free-transfer") + " ")+esc(itemName(e))+'</strong><p>'+origin+' → '+recipient+vault+'</p>';
   }
   else{
    row=("<p><strong>" + localize("clan-ledger-ui.auction") + " ")+esc(itemName(e))+'</strong> · '+origin+' → '+actor(e.actorId,e.actorName)+(e.fromVault?(" " + localize("clan-ledger-ui.from-storage")):'')+'</p>'+
     epicAuctionReport(e,a=>actor(a.id,a.name),'clan-auction-'+i,e.actorId);
   }
  }
  html+='<li data-ui-key="clan-transaction-'+i+'"><small>'+time+'</small>'+row+'</li>';
 }
 return html+'</ol>';
}
