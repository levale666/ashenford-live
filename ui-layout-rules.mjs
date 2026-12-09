export const HUD_LAYOUT_UNITS=Object.freeze([
 ['heroPanel','hero'],['playerBuffs','buffs'],['alliesHud','allies'],['worldJournalHud','journal'],
 ['mapHud','minimap'],['spiderEntryStatus','entry'],['assistHud','assist'],['eventAlerts','events'],
 ['tutorialHud','guide'],['dungeonMeter','meter'],['dungeonRoomStatus','room'],['dungeonAnnouncement','announcement'],
 ['target','target'],['bossHealthHUD','boss'],['clashStatus','clash'],['toast','messages'],
 ['observerBanner','observer'],['tournamentHUD','tournament'],['tournamentStandings','standings'],
 ['tournamentWinner','tournament'],['tournamentCountdown','tournament'],['actionbarDock','actions'],
 ['weaponPanel','weapons'],['worldControls','controls'],['performanceHud','performance'],['locationTitle','location']
]);
export const HUD_NAV_IDS=Object.freeze(['clansButton','ratingsButton','masteryButton','serverButton','atlasButton','pauseButton','helpButton','soundButton','resetButton']);
export const HUD_DIALOG_IDS=Object.freeze(['panelDialog','mapDialog','classDialog','allianceDecisionDialog','dungeonRouteDialog','dungeonExitDialog','leaderTravelDialog','worldWelcomeDialog','quickWorldResetDialog','tutorialHideDialog','worldClanWarningDialog','worldSetupDialog','displaySettingsDialog','tournamentRosterDialog']);
const keys=new Set([...HUD_LAYOUT_UNITS.map(([id])=>id),...HUD_NAV_IDS,...HUD_DIALOG_IDS]);
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function normalizeHudPositions(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return{};
 return Object.fromEntries(Object.entries(value).filter(([id,p])=>keys.has(id)&&p&&Number.isFinite(p.x)&&Number.isFinite(p.y))
  .map(([id,p])=>[id,{x:clamp(p.x,0,1),y:clamp(p.y,0,1)}]));
}
export function hudLayoutPoint(point,size,viewport){
 const margin=14,rangeX=Math.max(0,viewport.width-size.width-margin*2),rangeY=Math.max(0,viewport.height-size.height-margin*2);
 return{x:margin+clamp(point.x,0,1)*rangeX,y:margin+clamp(point.y,0,1)*rangeY};
}
export function hudLayoutFraction(point,size,viewport){
 const margin=14;
 return{x:clamp((point.x-margin)/Math.max(1,viewport.width-size.width-margin*2),0,1),
  y:clamp((point.y-margin)/Math.max(1,viewport.height-size.height-margin*2),0,1)};
}
