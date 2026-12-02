import{generateBotName}from'./names.mjs';
import{reservedBotNames}from'./world-survival.mjs';
import{genderFor}from'./hero-appearance.mjs';

export const normalizePlayerName=value=>String(value??'').normalize('NFC').trim().replace(/\s+/gu,' ');
export function playerNameError(sim,value){
 const name=normalizePlayerName(value);
 if(!name||Array.from(name).length>32||!/^[\p{L}\p{M}\p{N} _'’\-]+$/u.test(name))return 'customization.invalid-name';
 const key=name.toLowerCase();
 if(sim.allActors.some(a=>a!==sim.player&&normalizePlayerName(a.name).toLowerCase()===key)||
  sim.pendingRebirths?.some(a=>a.identity&&normalizePlayerName(a.identity.name).toLowerCase()===key)||
  (sim.issuedBotNames?.has(key)&&key!==normalizePlayerName(sim.player.name).toLowerCase()))return 'customization.name-taken';
 return null;
}
export function suggestPlayerName(sim,rng=Math.random){
 return generateBotName(genderFor(sim.player),rng,reservedBotNames(sim));
}
export function renamePlayer(sim,value){
 const error=playerNameError(sim,value);
 if(error)return {error};
 const name=normalizePlayerName(value);
 sim.player.name=name;sim.player.customName=true;
 const fighter=sim.tournamentArena?.allActors.find(a=>a.id===sim.player.id);
 if(fighter){fighter.name=name;fighter.customName=true;}
 return {name};
}
