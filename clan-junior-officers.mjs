import{t as localize}from'./language/index.mjs';
import{isClanOfficer,isJuniorOfficer}from'./clan-policy.mjs';
import{clanLedger}from'./clan-ledger.mjs';
import{tournamentActionReason}from'./tournament-rules.mjs';

export const JUNIOR_OFFICER_COST=1000000,JUNIOR_OFFICER_UPKEEP=1000000;
export const juniorOfficerCount=(sim,clan)=>sim.members(clan).filter(actor=>isJuniorOfficer(actor,clan)).length;

export function juniorOfficerPlan(sim,actor){
 const hero=sim.player,clan=sim.clans.find(c=>c.id===hero.clanId);
 const manager=!!(clan&&hero.alive&&!hero.eliminated&&!hero.awaitingClass&&(clan.leader===hero.id||isClanOfficer(hero,clan)));
 const visible=!!(manager&&actor&&!actor.isPlayer&&!actor.retiredLife&&!actor.eliminated&&
  sim.allActors.includes(actor)&&actor.clanId===clan.id&&actor.id!==clan.leader&&!isClanOfficer(actor,clan)&&!isJuniorOfficer(actor,clan));
 const count=clan?juniorOfficerCount(sim,clan):0,cost=(count+1)*JUNIOR_OFFICER_COST,bank=clan?.bank||0,cash=hero.coins;
 const reason=!manager?localize('junior-officers.only-managers'):!visible?localize('junior-officers.invalid-member'):
  tournamentActionReason(sim)|| (bank<0?localize('junior-officers.bank-debt'):cash<cost?localize('junior-officers.insufficient-coins'):'');
 return{actor,clan,count,cost,bank,cash,visible,reason};
}

export function appointJuniorOfficer(sim,actor,quote){
 const plan=juniorOfficerPlan(sim,actor);
 const reason=plan.reason||(!quote||quote.actor!==actor||quote.clan!==plan.clan||quote.count!==plan.count||quote.cost!==plan.cost?
  localize('junior-officers.conditions-changed'):'');
 if(reason){sim.player.actionError=reason;return false;}
 const ledger=clanLedger(plan.clan,sim.time);
 sim.player.coins-=plan.cost;
 actor.clanJuniorOfficerId=plan.clan.id;
 ledger.entries.push({kind:'juniorAppointment',at:sim.time,actorId:actor.id,actorName:actor.name,
  payerId:sim.player.id,payerName:sim.player.name,cost:plan.cost});
 return true;
}

export function chargeJuniorOfficerLoyalty(sim,actor,stayed){
 const clan=sim.clans.find(c=>c.id===actor.clanId);
 if(!isJuniorOfficer(actor,clan))return;
 const ledger=clanLedger(clan,sim.time);
 clan.bank=(clan.bank||0)-JUNIOR_OFFICER_UPKEEP;
 ledger.juniorOfficerUpkeep=(ledger.juniorOfficerUpkeep||0)+JUNIOR_OFFICER_UPKEEP;
 ledger.entries.push({kind:'juniorLoyalty',at:sim.time,actorId:actor.id,actorName:actor.name,
  cost:JUNIOR_OFFICER_UPKEEP,balance:clan.bank,stayed});
}

export function restoreJuniorOfficers(sim){
 const clans=new Map(sim.clans.map(clan=>[clan.id,clan]));
 for(const actor of sim.allActors)if(actor.clanJuniorOfficerId!=null&&!isJuniorOfficer(actor,clans.get(actor.clanId)))delete actor.clanJuniorOfficerId;
}
