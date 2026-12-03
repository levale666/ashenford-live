import{DUNGEON_MAP,DUNGEON_PARTY_SIZE}from'./dungeon-rules.mjs';
import{actorById}from'./actor-lookup.mjs';

const ownsMeter=(sim,party)=>party?.phase==='active'&&party.members.includes(sim.player?.id);

export function startDungeonFloorMeter(sim,party){
 if(!ownsMeter(sim,party)){delete party.floorMeter;return;}
 party.floorMeter={floor:party.floor,startedAt:sim.time,rows:party.members.map(id=>({
  id,name:actorById(sim,id)?.name||id,damage:0,healing:0,
 }))};
}

export function restoreDungeonFloorMeter(sim,party){
 if(!ownsMeter(sim,party)){delete party.floorMeter;return;}
 const meter=party.floorMeter;
 if(!meter||meter.floor!==party.floor||!Number.isFinite(meter.startedAt)||meter.startedAt<0||meter.startedAt>sim.time||
    !Array.isArray(meter.rows)||meter.rows.length>DUNGEON_PARTY_SIZE||new Set(meter.rows.map(row=>row?.id)).size!==meter.rows.length||
    meter.rows.some(row=>!row||!party.members.includes(row.id)||typeof row.name!=='string'||
     !Number.isFinite(row.damage)||row.damage<0||!Number.isFinite(row.healing)||row.healing<0))startDungeonFloorMeter(sim,party);
}

function meterRow(sim,source,target){
 if(!source||source.isMob||source.mapId!==DUNGEON_MAP||target?.mapId!==DUNGEON_MAP||
    source.dungeonPartyId!==target.dungeonPartyId)return null;
 const party=sim.dungeons?.parties[source.dungeonPartyId];
 return party?.floorMeter&&party.floorMeter.floor===party.floor&&ownsMeter(sim,party)?party.floorMeter.rows.find(row=>row.id===source.id):null;
}

export function recordDungeonDamage(sim,source,target,amount){
 if(!(amount>0)||!target?.isMob)return;
 const row=meterRow(sim,source,target);
 if(row)row.damage+=amount;
}

export function recordDungeonHealing(sim,source,target,amount){
 if(!(amount>0)||target?.isMob)return;
 const row=meterRow(sim,source,target);
 if(row)row.healing+=amount;
}

export function dungeonMeterView(sim,kind='damage'){
 const party=sim.dungeons?.parties[sim.player?.dungeonPartyId],meter=party?.floorMeter;
 if(!ownsMeter(sim,party)||!meter)return null;
 const elapsed=Math.max(0,sim.time-meter.startedAt),key=kind==='healing'?'healing':'damage';
 const rows=meter.rows.map(row=>({...row,value:row[key],rate:elapsed>0?row[key]/elapsed:0}));
 rows.sort((a,b)=>b.value-a.value||a.id.localeCompare(b.id));
 return {floor:meter.floor,elapsed,rows,total:rows.reduce((sum,row)=>sum+row.value,0)};
}
