import{t as localize}from'./language/index.mjs';
export const LATE_EVENTS = [
 {id:'gold',name:localize("late-event-policy.golden-beetle"),map:'beetlePit',reward:'goldStagRing'},
 {id:'shadow',name:localize("clan-ledger-ui.king-s-shadow"),map:'shadowApproach',reward:'betrayedAmulet'},
 {id:'ellie',name:localize("clan-ledger-ui.ellie-sue"),map:'exiles',reward:'ellieEarring'}
];

export const ELLIE_WOUND = 'ellieWound';
export const lateEvent = sim => sim.lateEvents?.event;
export const lateEventMap = event => event.phase === 'lastClan' || event.phase === 'shadowKing'
 ? 'shadowArena' : LATE_EVENTS.find(spec => spec.id === event.kind).map;
export const lateMapActive = (sim, map) => {
 const event = lateEvent(sim);
 return !!event && lateEventMap(event) === map;
};
export const lateDetailedMap = sim => {
 const event = lateEvent(sim);
 return event && event.phase !== 'eggs' ? lateEventMap(event) : null;
};
export const lateForcedMap = (sim,map) => map === lateDetailedMap(sim) && (map === 'beetlePit' || map === 'shadowArena');
export const isEllieMap = (sim, map) => map === 'exiles' && lateEvent(sim)?.phase === 'ellie';

export function lateGatherDestination(sim,actor){
 const event=lateEvent(sim),participation=actor.lateParticipation;
 if(!event||actor.isPlayer||!actor.alive||actor.retiredLife||actor.awaitingClass||actor.eliminated||
    !participation?.accepted||participation.run!==event.run)return null;
 if(event.phase==='shadowWave')return 'shadowApproach';
 if(event.phase==='ellie'&&!(actor.ellieLockUntil>sim.time))return 'exiles';
 return null;
}

// Admission is checked on arrival as well as before setting out.
export function lateEntryReason(sim,actor,to){
 if(to === 'beetlePit' && !lateMapActive(sim,to))return localize("late-event-policy.beetle-pit-is-closed");
 if(to === 'shadowApproach' && !lateMapActive(sim,to))return localize("late-event-policy.shadow-antechamber-is-closed");
 if(to === 'shadowArena')return localize("late-event-policy.only-battle-participants-may-enter-the");
 if(isEllieMap(sim,to) && actor.ellieLockUntil > sim.time)return (localize("late-event-policy.city-of-exiles-entry-opens-in") + " ")+Math.ceil(actor.ellieLockUntil-sim.time)+(" " + localize("app.s"));
 return '';
}

export function lateMobRespawn(m){
 if(['goldHatchling','goldStag','shadowGuard','shadowKing','ellieSue'].includes(m.type))return false;
 return null;
}
