import{localeTag}from'./language/index.mjs';
export const painValue=a=>Math.max(0,Number(a.deathPain)||0);
export const formatPain=value=>(Math.round(value*100)/100).toLocaleString(localeTag(),{maximumFractionDigits:2});
export function clanPainRanking(sim){
 const totals=new Map(sim.clans.map(c=>[c.id,{clan:c,members:0,total:0,max:0}]));
 for(const a of sim.allActors){const r=totals.get(a.clanId);if(r){const n=painValue(a);r.members++;r.total+=n;r.max=Math.max(r.max,n);}}
 return [...totals.values()].map(r=>({...r,average:r.members?r.total/r.members:0})).sort((a,b)=>b.average-a.average||b.total-a.total||b.max-a.max||a.clan.id-b.clan.id);
}
