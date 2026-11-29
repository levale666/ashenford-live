import{stats}from'./rules.mjs';
export const hasImmortal=a=>!a.isMob&&a.type==='warrior'&&(a.skills?.immortalWarrior||0)>0;
export function armImmortal(a){if(hasImmortal(a))a.immortalReady=true;}
export function preventWarriorDeath(sim,a){
 if(!hasImmortal(a)||!a.immortalReady)return false;
 const rank=Math.min(3,a.skills.immortalWarrior),max=stats(a).maxHp;
 a.immortalReady=false;a.maxHp=max;a.hp=Math.max(1,Math.round(max*.3*rank));
 sim.emit('immortalWarrior',{actor:a,rank,restored:a.hp});return true;
}
