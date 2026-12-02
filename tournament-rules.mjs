import{t as localize}from'./language/index.mjs';
import{compareLevelRank}from'./progression-limits.mjs';

export const TOURNAMENT = { preparation: 600, countdown: 10, fightTimeLimit: 600, interval: 8, winnerDisplay: 3 };
export const TOURNAMENT_FORMATS = {
  full:localize("tournament-rules.entire-clan"),
  top5:localize("tournament-rules.top-5"),top10:localize("tournament-rules.top-10"),top20:localize("tournament-rules.top-20"),
  random5:localize("tournament-rules.random-5"),random10:localize("tournament-rules.random-10"),random20:localize("tournament-rules.random-20"),
  bottom5:localize("tournament-rules.lowest-5"),bottom10:localize("tournament-rules.lowest-10"),bottom20:localize("tournament-rules.lowest-20")
};
export const tournamentFormatName = format => Object.hasOwn(TOURNAMENT_FORMATS,format)?TOURNAMENT_FORMATS[format]:'';
export const tournamentLocked = sim => ['roster', 'countdown', 'fighting', 'interval'].includes(sim.tournament?.phase);
export const tournamentActionReason = sim => !sim.isTournamentArena && tournamentLocked(sim) ? localize("tournament-rules.tournament-you-can-spectate-and-inspect") : '';
export function newTournament() {
  return { cycle: 0, phase: 'idle', startsAt: null, elapsed: 0, round: 0, rounds: [], squads: {}, rosters: {}, clanNames: {}, previousBye: null, history: [], rewards: [] };
}
export function tournamentRandom(state) {
  state.rngState = ((state.rngState || 1) * 1664525 + 1013904223) >>> 0;
  return state.rngState / 4294967296;
}
export function shuffleTournament(values, state) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(tournamentRandom(state) * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
}
export const tournamentRank = (a, b) => b.level - a.level || (b.xp || 0) - (a.xp || 0) || a.id.localeCompare(b.id);
export function tournamentSquad(members, format, state) {
  const [,order,size]=/^(top|random|bottom)(5|10|20)$/.exec(format)??[];
  const rank=order==='top'||order==='bottom'?compareLevelRank:tournamentRank;
  const ordered=[...members].sort(rank);
  if(!order)return ordered.map(a=>a.id);
  const count=Number(size);
  if(order==='random')return shuffleTournament(ordered,state).slice(0,count).map(a=>a.id);
  if(order==='bottom')ordered.reverse();
  return ordered.slice(0,count).map(a=>a.id);
}
export function drawTournamentRound(state, clanIds) {
  const draw = shuffleTournament(clanIds, state), round = { number: state.rounds.length + 1, bye: null, matches: [] };
  if (draw.length % 2) {
    const candidates = draw.filter(id => id !== state.previousBye), bye = candidates[Math.floor(tournamentRandom(state) * candidates.length)];
    round.bye = bye; state.previousBye = bye; draw.splice(draw.indexOf(bye), 1);
  }
  for (let i = 0; i < draw.length; i += 2) round.matches.push({ id: round.number + '-' + (i / 2 + 1), left: draw[i], right: draw[i + 1], winner: null, loser: null, duration: 0 });
  state.rounds.push(round); state.round = round.number; state.matchIndex = 0;
  return round;
}
function addStage(state, number, stage, pairs, bye = null) {
  const matches = pairs.map(([left, right], i) => ({
    id: state.rounds.length + 1 + '-' + (i + 1), left, right, winner: null, loser: null, duration: 0
  }));
  const round = { number, stage, bye, matches };
  state.rounds.push(round);
  state.round = number;
  state.matchIndex = 0;
  return round;
}
export function startTournamentBracket(state) {
  state.bracketVersion = 2;
  const ids = shuffleTournament(state.clanIds, state);
  state.qualificationOrder = ids;
  if (ids.length === 2) return drawTournamentFinal(state, ids);

  const pairs = [];
  if (ids.length % 2) {
    // An odd number of clans cannot all have exactly three matches. A cycle gives each two.
    for (let i = 0; i < ids.length; i++) pairs.push([ids[i], ids[(i + 1) % ids.length]]);
  } else {
    // Circle method: each pass is a perfect matching and never repeats a pair.
    const ring = [...ids];
    for (let round = 0; round < 3; round++) {
      for (let i = 0; i < ring.length / 2; i++) pairs.push([ring[i], ring[ring.length - 1 - i]]);
      ring.splice(1, 0, ring.pop());
    }
  }
  const draw = shuffleTournament(pairs, state).map(pair => shuffleTournament(pair, state));
  const appearances = {};
  for (const [left, right] of draw) for (const id of [left, right]) appearances[id] = (appearances[id] || 0) + 1;
  const round = addStage(state, 1, 'qualification', draw);
  const played = {};
  for (const match of round.matches) {
    match.appearances = [match.left, match.right].map(id => ({
      number: (played[id] = (played[id] || 0) + 1), total: appearances[id]
    }));
  }
  return round;
}
export function tournamentStandings(state) {
  const table = state.qualificationOrder.map(clanId => ({ clanId, wins: 0, played: 0 }));
  const byId = new Map(table.map(row => [row.clanId, row]));
  for (const match of state.rounds.find(round => round.stage === 'qualification')?.matches || []) {
    if (match.winner === null) continue;
    byId.get(match.left).played++;
    byId.get(match.right).played++;
    byId.get(match.winner).wins++;
  }
  return table.sort((a, b) => b.wins - a.wins);
}
export function drawTournamentSemifinal(state, seeds) {
  state.seeds = seeds;
  const [first, second, third, fourth] = seeds;
  if (seeds.length === 3) return addStage(state, 2, 'semifinal', [[second, third]], first);
  return addStage(state, 2, 'semifinal', [[first, third], [second, fourth]]);
}
export function advanceTournamentQualification(state) {
  const ranked = tournamentStandings(state);
  const cutoff = ranked[3]?.wins;
  if (cutoff === undefined) return drawTournamentSemifinal(state, ranked.map(row => row.clanId));
  const secured = ranked.filter(row => row.wins > cutoff).map(row => row.clanId);
  const eliminated = new Set(state.rounds.filter(round => round.stage === 'playoff')
    .flatMap(round => round.matches.map(match => match.loser)));
  const tied = ranked.filter(row => row.wins === cutoff && !eliminated.has(row.clanId)).map(row => row.clanId);
  const slots = 4 - secured.length;
  if (tied.length === slots) return drawTournamentSemifinal(state, [...secured, ...tied]);

  return addStage(state, 1, 'playoff', tournamentPlayoffPairs(state, tied, slots));
}
export function tournamentPlayoffPairs(state, tied, slots) {
  const draw = shuffleTournament(tied, state);
  const count = Math.min(Math.floor(draw.length / 2), draw.length - slots);
  const pairs = [];
  for (let i = 0; i < count * 2; i += 2) pairs.push([draw[i], draw[i + 1]]);
  return pairs;
}
export function drawTournamentFinal(state, [first, second]) {
  const pair = shuffleTournament([first, second], state);
  return addStage(state, 3, 'final', [pair, [...pair].reverse(), pair]);
}
export const currentTournamentMatch = sim => sim.tournament?.rounds.at(-1)?.matches[sim.tournament.matchIndex] || null;
export const tournamentPreparationDestination = (sim, a) => sim.tournament?.phase === 'preparation' && !a.isPlayer && a.level >= 101 ? 'mines' : null;
export const tournamentPrizeIds = cycle => cycle % 2 ? ['lightRing', 'painRing'] : ['lightEarring', 'painEarring'];
