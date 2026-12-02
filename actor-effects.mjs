import{stats,invalidateStats}from'./rules.mjs';

// Bonus HP is an extra pool, not a proportional heal. Taking it away removes
// the same number of current HP, preserving damage to the real health pool.
export function changeBuffs(a,change){
 const before=stats(a).healthBonus;change();invalidateStats(a);const after=stats(a);
 a.maxHp=after.maxHp;a.maxMp=after.maxMp;
 a.mp=Math.min(a.mp,a.maxMp);
 a.hp=a.alive?Math.max(1,Math.min(after.maxHp,a.hp+after.healthBonus-before)):0;
}
export function tickBuffs(a,seconds,at){
 const health=a.buffs.health;
 const tick=()=>{
  for(const id in a.buffs){
   const effect=a.buffs[id];
   if(Number.isFinite(effect.endsAt)&&Number.isFinite(at)){
    // Hidden fights advance each character through a different part of the timeline.
    if(at<effect.startsAt){effect.left=0;continue;}
    effect.left=effect.endsAt-at;
   }else effect.left-=seconds;
   if(effect.left<=0)delete a.buffs[id];
  }
 };
 if(health&&health.left<=seconds)changeBuffs(a,tick);else tick();
}
