// Equivalent to trying +1, +3, +6, +9 ... without an unbounded loop when
// a growing monster is far above the actor's level.
export function preyBand(a,candidates,levelOf=m=>m.level){
 if(!candidates.length)return{tolerance:1,candidates:[]};
 let gap=Infinity;for(const m of candidates)gap=Math.min(gap,levelOf(m)-a.level);
 const tolerance=gap<=1?1:gap<=3?3:Math.ceil(gap/3)*3;
 return{tolerance,candidates:candidates.filter(m=>levelOf(m)<=a.level+tolerance)};
}
