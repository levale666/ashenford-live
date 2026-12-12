// Player preferences only. Bots keep the established recovery policy.
export const RECOVERY_DEFAULTS=Object.freeze({restHp:25,restMp:25,safeHp:95,safeMp:0,optimal:false});
export function normalizeRecoveryPreferences(saved){
 const result={optimal:saved?.optimal===true};
 for(const key of ['restHp','restMp','safeHp','safeMp'])result[key]=Number.isFinite(saved?.[key])?
  Math.max(0,Math.min(100,Math.round(saved[key]))):RECOVERY_DEFAULTS[key];
 return result;
}
export const recoveryPreferences=(sim,a)=>a.isPlayer?sim.recoveryPreferences||RECOVERY_DEFAULTS:RECOVERY_DEFAULTS;
export const healthRestStart=(sim,a)=>recoveryPreferences(sim,a).restHp/100;
export const healthRestGoal=(sim,a)=>Math.max(.9,healthRestStart(sim,a));
export const manaRestStart=(sim,a)=>recoveryPreferences(sim,a).restMp/100;
export const manaRestGoal=(sim,a)=>Math.max(.8,manaRestStart(sim,a));
export function safeRecoveryNeeded(sim,a,finishing=false){
 const p=recoveryPreferences(sim,a);
 return p.safeHp>0&&a.hp<a.maxHp*(finishing?Math.max(.95,p.safeHp/100):p.safeHp/100)||
  a.isPlayer&&p.safeMp>0&&a.mp<a.maxMp*(finishing?Math.max(.8,p.safeMp/100):p.safeMp/100);
}
