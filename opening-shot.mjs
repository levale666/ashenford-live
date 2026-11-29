export const hasOpeningShot=a=>a.type==='crossbow'&&a.skills?.openingShot>0;
export const OPENING_SHOT_COOLDOWN=15;
export function openingShotState(a){
 const remaining=a.cooldowns?.openingShot||0;
 const left=remaining>1e-9?remaining:0;
 return{ready:left===0,left};
}
