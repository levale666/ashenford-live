import{equipmentAsset,appearanceTierForGrade}from'./equipment-appearance.mjs';

// The market already checks levels and actual worn equipment every 30 world
// minutes. Rendering only compares this marker, never rescans equipment.
export function appearanceCacheMaintenance(loader){
 let previousWorld,previousDeadline,previousGrade,previousHero;
 return sim=>{
  if(sim.worldSettings?.mode!=='classic'||sim.worldSettings.aging)return [];
  const grade=sim.marketMinimumGrade??0,hero=equipmentAsset(sim.player);
  if(sim===previousWorld&&sim.marketCleanupAt===previousDeadline&&grade===previousGrade&&hero===previousHero)return [];
  previousWorld=sim;previousDeadline=sim.marketCleanupAt;previousGrade=grade;previousHero=hero;
  const tier=appearanceTierForGrade(grade);
  if(!tier)return [];
  const keep=new Set(sim.allActors.map(equipmentAsset));
  for(const actor of sim.tournamentArena?.allActors||[])keep.add(equipmentAsset(actor));
  return loader.releaseEquipmentBelow(tier,keep);
 };
}
