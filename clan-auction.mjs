// Two votes win outright. Equal-level finalists with one vote each draw lots.
export function auctionWinner(sim,moneyLeader,pvpLeader){
 if(moneyLeader===pvpLeader)return{recipient:moneyLeader,tieBreak:'twoVotes'};
 const level=moneyLeader.level-pvpLeader.level;
 if(level)return{recipient:level>0?moneyLeader:pvpLeader,tieBreak:'level'};
 return{recipient:sim.rng()<.5?moneyLeader:pvpLeader,tieBreak:'random'};
}
