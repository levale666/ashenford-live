import{t as localize}from'./language/index.mjs';
import{hasOpeningShot,openingShotState,OPENING_SHOT_COOLDOWN}from'./opening-shot.mjs';
import{ELLIE_WOUND}from'./late-event-policy.mjs';
import{activeEffects,SKILLS}from'./rules.mjs';
import{icon,songIcon}from'./icons.mjs';
import{restRemaining}from'./rest-policy.mjs';
import{DUNGEON_MAP,sameDungeonInstance}from'./dungeon-rules.mjs';
export const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const effectTime=s=>{const n=Math.max(0,Math.ceil(s));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');};
export const effectCaption=e=>e.ready?localize("ui-presentation.ready"):e.permanent?'':effectTime(e.left);
const effectIcons={openingShot:'opening',pierce:'power',immortalWarrior:'immortal',mentalProtection:'mental',wound:'wound',health:'health',silence:'silence',might:'swords',shield:'shield',windwalk:'wind',fortress:'fortress',shieldBlock:'block',absoluteDefense:'shield',rapidFire:'rapid',cocoon:'web',root:'root',stun:'stun',weaken:'weaken',pvp:'flag'};
export function heroEffects(a,time){
 const effects=activeEffects(a),flag=restRemaining(a,time);
 if(a.ellieWoundUntil>time)effects.push({id:ELLIE_WOUND,name:localize("app.ellie-sue-s-weakening"),description:localize("ui-presentation.all-outgoing-damage-is-halved"),left:a.ellieWoundUntil-time});
 if(a.alive&&hasOpeningShot(a))effects.push({id:'openingShot',name:SKILLS.openingShot.name,...openingShotState(a),description:(localize("ui-presentation.the-next-shot-deals-4-damage") + " ")+OPENING_SHOT_COOLDOWN+(" " + localize("ui-presentation.s"))});
 if(a.alive&&a.type==='crossbow'&&a.skills?.pierce>0&&!a.hotbar?.includes('pierce')){
  const left=Math.max(0,a.cooldowns?.pierce||0);
  effects.push({id:'pierce',name:SKILLS.pierce.name,rank:a.skills.pierce,left,ready:left===0,
   description:(localize("ui-presentation.the-active-shot-ignores-50-percent") + " ")+SKILLS.pierce.cd+(" " + localize("ui-presentation.s"))});
 }
 if(flag)effects.push({id:'pvp',name:localize("ui-presentation.pvp-flag"),description:localize("ui-presentation.resting-map-travel-and-return-to"),left:flag});
 return effects;
}
const heroEffectOrder=[
 ['mentalProtection','shield','might','windwalk','health'],
 ['songStone','songWind','songHeroes','songLife'],
 ['immortalWarrior','absoluteDefense','shieldBlock','fortress','rapidFire','openingShot','pierce','ghostForm','puppetMaster','puppet','songLifeSpent','pvp'],
 ['cocoon','root','stun','wound','silence','weaken',ELLIE_WOUND]
];
const heroEffectPositions=new Map(heroEffectOrder.flatMap((ids,row)=>ids.map((id,index)=>[id,{row,index}])));
const otherHeroEffect={row:2,index:heroEffectOrder[2].length};
export function heroEffectRows(effects){
 const rows=heroEffectOrder.map(()=>[]);
 for(const effect of effects)rows[(heroEffectPositions.get(effect.id)??otherHeroEffect).row].push(effect);
 return rows.filter(row=>row.length).map(row=>row.sort((a,b)=>
  (heroEffectPositions.get(a.id)??otherHeroEffect).index-(heroEffectPositions.get(b.id)??otherHeroEffect).index||a.id.localeCompare(b.id)));
}
export function buffTiles(a,time){return effectTiles(heroEffects(a,time));}
export function effectTiles(effects){
 return effects.map(e=>{
  const description=e.name+(e.rank?(" " + localize("app.rank") + " ")+e.rank:'')+' — '+e.description,song=songIcon(e.id);
  const art=song?song+'<span class="effect-note" aria-hidden="true">♪</span>':icon(effectIcons[e.id]||'magic');
  const classes='effect-tile effect-'+e.id+(song?' effect-song':'')+(e.ready===false?' effect-recharging':'');
  return '<span class="'+classes+'" tabindex="0" aria-label="'+escapeHtml(description)+'">'+
   '<span class="effect-art">'+art+(e.rank?'<b class="effect-rank">'+e.rank+'</b>':'')+'</span>'+
   '<span class="effect-time">'+effectCaption(e)+'</span>'+
   '<span class="effect-tooltip" role="tooltip"><strong>'+escapeHtml(e.name)+(e.rank?' · '+e.rank:'')+'</strong>'+escapeHtml(e.description)+'</span></span>';
 }).join('');
}
// A deterministic hue per identity, without a finite repeating palette.
export function clanChartColor(id){
 const value=String(id);let hash=2166136261;
 for(const c of value)hash=Math.imul(hash^c.codePointAt(0),16777619)>>>0;
 const hue=Number.isFinite(Number(id))?(Number(id)*137.50776405)%360:hash%360;
 return 'hsl('+hue.toFixed(3)+' 66% 64%)';
}
export function bossDamageView(boss,damage={}){
 const entries=Object.entries(damage).filter(([,d])=>Number.isFinite(d)&&d>0).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 const total=entries.reduce((sum,[,d])=>sum+d,0),maxHp=Math.max(1,boss?.maxHp||total||1);
 const remaining=boss?Math.max(0,Math.min(1,(boss.hp||0)/maxHp)):total?0:1,lost=1-remaining;
 // Older saves may contain partial attribution. Never draw more damage than
 // the depleted HP; keep uncredited damage visible as a neutral segment.
 const scale=total>maxHp*lost?maxHp*lost/total:1;
 const segments=entries.map(([id,amount])=>({id,amount,percent:100*amount*scale/maxHp,color:clanChartColor(id)}));
 return {remaining:remaining*100,segments,uncredited:Math.max(0,lost*100-segments.reduce((n,s)=>n+s.percent,0)),total};
}
export function localClanAllies(sim,viewer=sim.player){
 const roster=viewer.mapId===DUNGEON_MAP?sim.allActors.filter(a=>sameDungeonInstance(viewer,a)):
  viewer.clanId?sim.allActors.filter(a=>a.clanId===viewer.clanId):[];
 return roster.filter(a=>a!==viewer&&a.mapId===viewer.mapId&&!a.journey).sort((a,b)=>b.level-a.level||a.id.localeCompare(b.id));
}
