import{t as localize}from'./language/index.mjs';
import{stats}from'./rules.mjs';
export const PVP_REST_DELAY=30,SEATED_REGEN=.02;
export const restRemaining=(a,at)=>a.pvpRestUntil>0?Math.max(0,a.pvpRestUntil-at):0;
export const canRest=(a,at)=>!(a.cocooned>0)&&!(a.stunned>0)&&restRemaining(a,at)<=0;
export const restBlockReason=(a,at)=>a.cocooned>0?localize("rest-policy.cannot-sit-under-spider-cocoon"):a.stunned>0?localize("rest-policy.cannot-sit-while-stunned"):restRemaining(a,at)>0?(localize("rest-policy.pvp-flag-can-rest-in") + " ")+Math.ceil(restRemaining(a,at))+(" " + localize("app.s")):'';
export function markPvp(source,target,at){
 if(!source||!target||source.isMob||target.isMob||source===target)return;
 for(const a of [source,target]){a.pvpRestUntil=Math.max(a.pvpRestUntil||0,at+PVP_REST_DELAY);a.resting=false;a.restReason='';}
}
// at is the end of this interval; a flag expiring halfway cannot grant a full interval of seated healing.
export function recoverResources(a,seconds,{combat=false,resting=false,at=0}={}){
 if(!a.alive||seconds<=0)return;
 const st=stats(a);a.maxHp=st.maxHp;a.maxMp=st.maxMp;
 const blocked=restRemaining(a,at-seconds),controlled=a.cocooned>0||a.stunned>0,seated=resting&&!controlled?Math.max(0,seconds-Math.min(seconds,blocked)):0,idle=seconds-seated;
 const mpBase=100+10*(a.level-1),hpRegen=combat?Math.min(1,st.maxHp*.0003):Math.min(6,st.maxHp*.002),mpRegen=combat?Math.min(1.5,mpBase*.0008):Math.min(6,mpBase*.003);
 const wound=Math.min(seconds,Math.max(0,a.wounded||0)),healingTime=(start,length)=>length-.5*Math.max(0,Math.min(length,wound-start));
 a.hp=Math.min(st.maxHp,a.hp+healingTime(idle,seated)*st.maxHp*SEATED_REGEN+healingTime(0,idle)*hpRegen);
 a.wounded=Math.max(0,(a.wounded||0)-seconds);
 a.mp=Math.min(st.maxMp,a.mp+seated*st.maxMp*SEATED_REGEN+idle*mpRegen);
}
