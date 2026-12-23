import{ensureCurrentClient,showStartupFailure,finishClientLoad}from'./client-startup.mjs';
import{t as localize,currentLanguage,localeTag}from'./language/index.mjs';
import{mountLanguageSettings}from'./language/browser.mjs';
import{bindSettingsTabs,mountAbout}from'./settings-ui.mjs';
import{TournamentSimulator,TOURNAMENT_SIM_STAGES,tournamentSimStageLabel,
 qualificationRoundKey,qualificationScore}from'./tournament-simulator.mjs';
import{tournamentSimSettings,generatedFighterCount,importFighterRoster,exportFighterRoster}from'./tournament-sim-roster.mjs';
import{CLASSES,GRADES,QUALITIES}from'./rules.mjs';
import{heroName}from'./hero-appearance.mjs';
import{DISPLAY_LABELS,normalizeDisplaySettings}from'./display-settings.mjs';
let characterDisplay=normalizeDisplaySettings();
try{characterDisplay=normalizeDisplaySettings(JSON.parse(localStorage.getItem('ashenford-display-settings')));}catch{}
import{escapeHtml}from'./ui-presentation.mjs';
import{WARP_STEP}from'./world-warp.mjs';
import{WorldWakeups}from'./world-loop.mjs';
import{Soundscape}from'./audio.mjs';
import{storageErrorMessage}from'./world-storage.mjs';
import{format,winRate,outcomes,teamStatus,teamLink,fighterLink,membersMarkup,meetingMarkup,meetingDetails,teamCardMarkup,fighterCardMarkup,effectsMarkup}from'./tournament-sim-reports.mjs';

import {phoneMode} from './screen-mode.mjs';
await ensureCurrentClient();
if(phoneMode){
 const link=document.createElement('link');
 link.rel='stylesheet';link.href=new URL('./phone-arena.css'+new URL(import.meta.url).search,import.meta.url);
 document.head.append(link);
}
const $=id=>document.getElementById(id);
const form=$('simForm'),fields=form.elements;
const canvas=$('arenaCanvas'),panels=$('simPanels'),exitDialog=$('simExit'),repeatDialog=$('simNextTournament');
const clock=seconds=>[Math.floor(seconds/3600),Math.floor(seconds/60)%60,Math.floor(seconds)%60]
 .map(value=>String(value).padStart(2,'0')).join(':');
const checkpointIds={semifinal:'pauseSemifinal',final:'pauseFinal'};
const checkpointLabel=()=>checkpoint?localize('tournament-sim-app.paused-before-stage',{stage:TOURNAMENT_SIM_STAGES[checkpoint]}):'';
const panelTitles={progress:localize("tournament-history-ui.tournament"),teams:localize("tournament-sim-app.team-statistics"),fighters:localize("tournament-sim-app.fighter-statistics"),warp:localize("tournament-sim-app.fast-forward"),teamCard:localize("tournament-sim-app.team"),fighterCard:localize("tournament-sim-app.fighter")};
const sound=new Soundscape(),pageSize=30,saveInterval=5000;
let storage;
const wakeups=new WorldWakeups(tick),deferredMessages=new Map();
const averageNumbers=new Intl.NumberFormat(localeTag(),{maximumFractionDigits:2});
let imported=null,selection=null,fileRead=0,run=null,view='watch',paused=false,checkpoint='',seenStage=0;
let customEvolutionCadence=false;
let renderer=null,graphics=null,graphicsReady=false,graphicsError='',paintNeeded=true;
let previousWall=0,previousMeter=0,previousElapsed=0,previousUi=0,debt=0,achieved=0;
let tablePage=0,tableRevision='',tableRows=[],panelRevision='',drag=null,pendingExit=null;
let selectedFighter=null,panelTarget=null,panelBack=[],saveTask=null,lastSaveAttempt=0,lastSavedElapsed=-1,lastSavedAt=0;
let ending=false,leaving=false,pageFrozen=false;

function message(id,text){
 if((id==='saveError'||id==='runError')&&document.hidden){deferredMessages.set(id,text);return;}
 deferredMessages.delete(id);
 const box=$(id);
 box.textContent=text;
 box.hidden=!text;
}

for(const [value,label] of GRADES.entries())fields.grade.add(new Option(label,value,false,value===GRADES.length-1));
for(const [type,spec] of Object.entries(CLASSES))$('filterClass').add(new Option(heroName({type})||spec.name,type));

function saveTournament(force=false,language=currentLanguage()){
 if(!run||ending||leaving)return Promise.resolve(true);
 if(!force&&(saveTask||run.elapsed===lastSavedElapsed||performance.now()-lastSaveAttempt<saveInterval))return saveTask;
 lastSaveAttempt=performance.now();
 const now=Date.now(),elapsed=run.elapsed;
 const ui={view,paused,checkpoint,seenStage,language,speed:Number($('simSpeed').value),
  sound:$('checkpointSound').checked,semifinal:$('pauseSemifinal').checked,final:$('pauseFinal').checked};
 let task;
 try{
  task=storage.save({savedAt:now,tournament:run.snapshot({archive:false}),ui},run.eliminations);
 }catch(error){task=Promise.reject(error);}
 const write=task.then(()=>{
  lastSavedAt=now;lastSavedElapsed=elapsed;
  message('saveError','');
  return true;
 },error=>{
  message('saveError',(localize("tournament-sim-app.the-tournament-could-not-be-saved") + " ")+storageErrorMessage(error));
  return false;
 }).finally(()=>{if(saveTask===write)saveTask=null;});
 saveTask=write;
 return write;
}

function settings(){
 const number=name=>Number(fields[name].value);
 const mode=fields.mode.value;
 return tournamentSimSettings({
  population:number('population'),level:number('level'),grade:number('grade'),tier:number('tier'),enchant:number('enchant'),
  teamSize:number('teamSize'),qualifierMeetings:number('qualifierMeetings'),roundFights:number('roundFights'),finalFights:number('finalFights'),
  fightTimeout:number('fightTimeout'),eloEven:fields.eloEven.checked,
  generation:fields.generation.value,focus:fields.focus.value,elo:mode==='elo',knockout:mode==='knockout',rotate:fields.rotate.checked,
  evolve:fields.evolve.checked,replacementPercent:number('replacementPercent'),
  eloEvolutionMeetings:customEvolutionCadence?fields.eloEvolutionMeetings.valueAsNumber:undefined
 },selection?.size);
}

function drawCadenceAverage(id,field,population,config){
 const average=field.valueAsNumber*2*config.teamSize/population;
 const valid=field.validity.valid&&Number.isFinite(average)&&population>=2*config.teamSize;
 message(id,valid?(localize("tournament-sim-app.average-per-fighter-series") + " ")+averageNumbers.format(average)+
  (" " + localize("tournament-sim-app.bouts") + " ")+averageNumbers.format(average*config.roundFights):'');
}

function drawSetup(){
 const config=settings();
 const count=selection?.size??generatedFighterCount(config);
 const teams=Math.floor(count/config.teamSize),reserve=count-teams*config.teamSize;
 const meetings=Math.min(config.qualifierMeetings,teams-1);
 const points=!config.elo&&!config.knockout;
 const format=config.elo?localize("tournament-sim-app.two-new-lineups-per-series"):teams+(" " + localize("tournament-sim-app.full-teams"));
 let plan=teams<2?(localize("tournament-sim-app.at-least") + " ")+(2*config.teamSize)+(" " + localize("tournament-sim-app.fighters-required-to-start")):count+(" " + localize("tournament-sim-app.fighters") + " ")+format;
 if(teams>=2&&reserve&&!config.elo)plan+=' · '+reserve+(" " + localize("tournament-sim-app.in-reserve"));
 if(!config.elo&&teams===2)plan+=(" " + localize("tournament-sim-app.starts-in-the-final"));
 if(!config.elo&&teams>=3&&teams<=4)plan+=(" " + localize("tournament-sim-app.starts-in-the-semifinals"));
 if(points&&teams>4)plan+=(" " + localize("tournament-sim-app.up-to") + " ")+meetings+(" " + localize("tournament-sim-app.opponents-per-round-half-the-teams"));
 if(config.knockout&&teams>4)plan+=(" " + localize("tournament-sim-app.series-winners-advance-to-the-next"));
 $('simPlan').textContent=plan;
 for(const button of form.querySelectorAll('button[name=launch]'))button.disabled=teams<2;
 fields.population.disabled=!!imported;
 for(const name of ['level','grade','tier','enchant','generation'])fields[name].disabled=!!imported&&!config.evolve;
 $('qualifierField').hidden=fields.qualifierMeetings.disabled=!points;
 $('finalFightsField').hidden=fields.finalFights.disabled=config.elo;
 $('rotationField').hidden=fields.rotate.disabled=config.elo;
 $('eloEvenField').hidden=!config.elo;
 fields.eloEven.disabled=!config.elo||config.evolve;
 if(config.elo&&config.evolve)fields.eloEven.checked=false;
 $('eloEvenHint').textContent=config.evolve?localize("tournament-sim-app.available-without-evolution"):localize("tournament-sim-app.prioritizes-fighters-with-fewer-series-played");
 fields.replacementPercent.disabled=!config.evolve;
 fields.eloEvolutionMeetings.disabled=!config.evolve||!config.elo;
 if(!customEvolutionCadence)fields.eloEvolutionMeetings.value=config.eloEvolutionMeetings;
 drawCadenceAverage('setupCadenceAverage',fields.eloEvolutionMeetings,count,config);
 $('evolutionFields').hidden=!config.evolve;
 $('eloCadence').hidden=!config.elo;
 $('evolutionDetails').textContent=config.elo?localize("tournament-sim-app.replace-the-lowest-elo-fighters-after"):localize("tournament-sim-app.after-the-final-replace-fighters-from");
 $('clearRoster').hidden=$('rosterPicker').hidden=!imported;
 if(imported)message('importStatus',(localize("tournament-sim-app.selected") + " ")+selection.size+(" " + localize("app.of") + " ")+imported.length+(" " + localize("tournament-sim-app.fighters-with-gear-from-the-snapshot"))+
  (config.evolve?(" " + localize("tournament-sim-app.generation-settings-apply-to-new-fighters")):''));
}

function renderRosterPicker(){
 const list=$('rosterList'),fragment=document.createDocumentFragment();
 for(const [index,actor] of imported?.entries()??[]){
  const label=document.createElement('label'),box=document.createElement('input');
  label.className='check';box.type='checkbox';box.checked=selection.has(index);box.value=index;
  label.append(box,actor.name+' · '+heroName(actor)+' · '+actor.level+(" " + localize("app.lv")));
  fragment.append(label);
 }
 list.replaceChildren(fragment);
}

form.addEventListener('input',event=>{
 if(event.target===fields.eloEvolutionMeetings)customEvolutionCadence=true;
 if(event.target.closest('#rosterList')){
  const index=Number(event.target.value);
  if(event.target.checked)selection.add(index);else selection.delete(index);
 }
 drawSetup();
 message('simError','');
});
$('chooseRoster').onclick=()=>$('rosterFile').click();
$('rosterFile').onchange=async event=>{
 const file=event.target.files[0],request=++fileRead;
 event.target.value='';
 if(!file)return;
 try{
  if(file.size>50*1024*1024)throw Error(localize("tournament-sim-app.this-file-exceeds-50-mb"));
  const data=JSON.parse(await file.text());
  if(request!==fileRead)return;
  imported=importFighterRoster(data.roster??data);
  selection=new Set(imported.keys());
  renderRosterPicker();
  drawSetup();
  message('simError','');
 }catch(error){
  if(request===fileRead)message('simError',error.message);
 }
};
$('clearRoster').onclick=()=>{
 fileRead++;imported=selection=null;
 renderRosterPicker();drawSetup();message('importStatus','');
};
function setRosterSelection(all){
 if(!imported)return;
 selection=new Set(all?imported.keys():[]);
 renderRosterPicker();drawSetup();
}
$('selectRoster').onclick=()=>setRosterSelection(true);
$('deselectRoster').onclick=()=>setRosterSelection(false);
function armAudio(){
 if(!$('checkpointSound').checked)return;
 try{
  sound.ctx??=new AudioContext();
  sound.enabled=true;
  void sound.ctx.resume().catch(()=>{});
 }catch{}
}

function playCheckpoint(){
 if(!$('checkpointSound').checked)return;
 sound.tone(523.25,.45,.035);
 sound.tone(783.99,.6,.022);
}

async function loadGraphics(){
 if(graphics)return graphics;
 graphicsError='';
 graphics=(async()=>{
  const [{Renderer,loadImage,buildAtlas,buildCharacterAtlas,sceneryAtlas},{commonAssetKeys,SceneAssetLoader}]=await Promise.all([
   import('./renderer.mjs'),import('./scene-assets.mjs')
  ]);
  const loader=new SceneAssetLoader({loadImage,prepare(image,{kind,cols,rows}){
   if(kind==='texture')return image;
   if(kind==='character')return buildCharacterAtlas(image);
   return kind==='scenery'?sceneryAtlas(image):buildAtlas(image,cols,rows);
  }});
  await Promise.all(commonAssetKeys(characterDisplay).map(key=>loader.load(key)));
  graphicsReady=true;paintNeeded=true;
  return {Renderer,loader};
 })().catch(error=>{
  graphics=null;
  graphicsError=localize("tournament-sim-app.could-not-load-the-arena-simulation");
  console.error(error);
  return null;
 });
 return graphics;
}

async function ensureRenderer(){
 const assets=await loadGraphics();
 if(!assets||!run||view!=='watch')return;
 const {Renderer,loader}=assets;
 if(!renderer){
  renderer=new Renderer(canvas,run.arena,loader.assets,loader);
  renderer.followCamera=false;
  if(phoneMode){renderer.phoneLayout=true;renderer.resize();}
   renderer.names=true;
   renderer.showTeamLabels=true;
  renderer.displaySettings=characterDisplay;
  $('arenaZoom').textContent='100%';
 }else renderer.resize();
 paintNeeded=true;
}

function moveCamera(dx,dy){
 renderer.camera.x+=dx;
 renderer.camera.y+=dy;
 renderer.layout();
 paintNeeded=true;
}

function zoomCamera(delta,point){
 if(!renderer)return;
 const before=point&&renderer.worldPoint(point.x,point.y);
 renderer.setZoom(Math.round((renderer.zoom+delta)*100)/100);
 if(before){
  const after=renderer.worldPoint(point.x,point.y);
  moveCamera(before.x-after.x,before.y-after.y);
 }
 $('arenaZoom').textContent=Math.round(renderer.zoom*100)+'%';
 paintNeeded=true;
}

$('arenaZoomOut').onclick=()=>zoomCamera(-.1);
$('arenaZoomIn').onclick=()=>zoomCamera(.1);
$('arenaCenter').onclick=()=>{
 if(!renderer)return;
 moveCamera(run.arena.camera.x-renderer.camera.x,run.arena.camera.y-renderer.camera.y);
};
canvas.addEventListener('wheel',event=>{
 if(!renderer||!event.deltaY)return;
 event.preventDefault();
 const rect=canvas.getBoundingClientRect();
 zoomCamera(-Math.sign(event.deltaY)*.1,{x:event.clientX-rect.left,y:event.clientY-rect.top});
},{passive:false});
canvas.onpointerdown=event=>{
 if(!renderer||!event.isPrimary||event.button!==0)return;
 drag={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
 canvas.setPointerCapture(event.pointerId);
 canvas.classList.add('dragging');
};
canvas.onpointermove=event=>{
 if(!renderer||drag?.id!==event.pointerId)return;
 if(!drag.moved&&Math.hypot(drag.x-event.clientX,drag.y-event.clientY)<5)return;
 drag.moved=true;
 moveCamera((drag.x-event.clientX)/renderer.scale,(drag.y-event.clientY)/renderer.scale);
 drag.x=event.clientX;drag.y=event.clientY;
};
canvas.onpointerup=event=>{
 if(!renderer||drag?.id!==event.pointerId||drag.moved)return;
 const rect=canvas.getBoundingClientRect(),point=renderer.worldPoint(event.clientX-rect.left,event.clientY-rect.top);
 const fighter=run.arena.allActors.filter(a=>a.alive&&Math.abs(a.x-point.x)<38&&point.y>a.y-116&&point.y<a.y+15)
  .sort((a,b)=>b.y-a.y)[0];
 selectArenaFighter(fighter?.id??null);
};
canvas.ondblclick=()=>{
 if(selectedFighter)openPanel('fighterCard',selectedFighter);
};
canvas.onlostpointercapture=()=>{
 drag=null;
 canvas.classList.remove('dragging');
};
const cameraKeys={ArrowLeft:[-64,0],ArrowRight:[64,0],ArrowUp:[0,-64],ArrowDown:[0,64]};
canvas.onkeydown=event=>{
 const direction=cameraKeys[event.key];
 if(!renderer||!direction)return;
 event.preventDefault();
 moveCamera(...direction);
};

new ResizeObserver(()=>{
 if(renderer&&run&&view==='watch'&&!$('simRun').hidden){renderer.resize();paintNeeded=true;}
}).observe($('simArena'));

function selectArenaFighter(id){
 selectedFighter=id;
 paintNeeded=true;
 drawArenaFighter();
}

function drawArenaFighter(){
 if(!selectedFighter)return $('arenaFighter').hidden=true;
 const actor=run.arena.allActors.find(a=>a.id===selectedFighter);
 if(!actor){
  selectedFighter=null;$('arenaFighter').hidden=true;return;
 }
 $('arenaFighter').hidden=false;
 $('arenaFighterName').textContent=actor.name;
 $('arenaFighterClass').textContent=heroName(actor)+' · '+actor.level+(" " + localize("app.lv"));
 for(const [label,value,limit] of [['Hp',actor.hp,actor.maxHp],['Mp',actor.mp,actor.maxMp]]){
  const bar=$('arenaFighter'+label);
  bar.max=Math.max(1,limit);bar.value=Math.max(0,value);
  $('arenaFighter'+label+'Value').textContent=format(Math.max(0,value))+' / '+format(limit);
 }
 $('arenaFighterEffects').innerHTML=effectsMarkup(actor,run.arena.time);
}
$('clearArenaFighter').onclick=()=>selectArenaFighter(null);
$('openArenaFighter').onclick=()=>{if(selectedFighter)openPanel('fighterCard',selectedFighter);};

function paintArena(dt){
 if(!renderer)return;
 if(renderer.sim!==run.arena){
  renderer.sim=run.arena;
  renderer.texts=[];renderer.effects=[];
  paintNeeded=true;
 }
 renderer.selected=selectedFighter?run.arena.allActors.find(actor=>actor.id===selectedFighter):null;
 for(const event of run.visualEvents.splice(0)){
  if(event.type==='damage'&&event.amount>0){
   const target=event.target;
   if(renderer.texts.length<180)renderer.texts.push({x:target.x,y:target.y-97,text:format(event.amount),color:'#f4d39e',age:0});
  }else if(event.type==='heal')renderer.effects.push({type:'heal',x:event.actor.x,y:event.actor.y,age:0,life:.8,color:'#b8e2b0'});
  else if(event.type==='shot'&&event.projectile?.speed===0){
   const a=event.projectile.source;
   renderer.effects.push({type:'slash',x:a.x,y:a.y,dir:a.dir,age:0,life:.27});
  }
 }
 if(paintNeeded||(!paused&&!run.finished)){
  renderer.render(paused?0:dt);
  paintNeeded=false;
 }
}

function checkStage(){
 if(seenStage===run.stageEpoch)return;
 seenStage=run.stageEpoch;
 const id=checkpointIds[run.stage];
 if(view!=='warp'||!id||!$(id).checked)return;
 paused=true;checkpoint=run.stage;
 playCheckpoint();
 void saveTournament(true);
}

function resetClock(){
 previousWall=previousMeter=performance.now();
 previousElapsed=run?.elapsed||0;
 debt=achieved=0;
}

function pump(now){
 const delta=Math.max(0,Math.min(.25,(now-previousWall)/1000));
 previousWall=now;
 if(paused||ending||run.finished||view==='watch'&&(!renderer||!graphicsReady))return delta;
 const speed=view==='warp'?Number($('simSpeed').value):1;
 debt=Math.min(.25*speed,debt+delta*speed);
 const deadline=performance.now()+10;
 for(let n=0;debt+1e-9>=WARP_STEP&&n<750&&performance.now()<deadline&&!paused&&!run.finished;n++){
  run.update(WARP_STEP,view==='watch');
  debt-=WARP_STEP;
  checkStage();
 }
 if(run.finished)void saveTournament(true);
 const meterSeconds=(now-previousMeter)/1000;
 if(meterSeconds>=.5){
  achieved=(run.elapsed-previousElapsed)/meterSeconds;
  previousElapsed=run.elapsed;previousMeter=now;
 }
 return delta;
}

function tick(visible,now){
 if(!run||ending||leaving||pageFrozen)return;
 if(visible===document.hidden){syncVisibility();return;}
 try{
  const delta=pump(now);
  if(visible&&view==='watch')paintArena(Math.min(.05,delta));
  if(visible&&now-previousUi>=240){
   previousUi=now;
   drawRun();
  }
  void saveTournament();
 }catch(error){
  paused=true;
  message('runError',(localize("tournament-sim-app.simulation-stopped") + " ")+error.message);
  console.error(error);drawRun();
 }finally{
  if(!visible&&(paused||run.finished))schedule();
 }
}

function schedule(){
 if(!run||ending||leaving||pageFrozen){wakeups.setMode(null);return;}
 if(!document.hidden){wakeups.setMode('visible');return;}
 wakeups.setMode(view==='warp'&&!paused&&!run.finished?'hidden':null);
}
function syncVisibility(){
 if(leaving||pageFrozen)return;
 resetClock();schedule();
 if(document.hidden)void saveTournament(true);
 else{previousUi=-Infinity;paintNeeded=true;}
}
document.addEventListener('visibilitychange',syncVisibility);
document.addEventListener('freeze',()=>{
 if(leaving)return;
 pageFrozen=true;schedule();
 void saveTournament(true);
});
document.addEventListener('resume',()=>{
 pageFrozen=false;syncVisibility();
});
function closeTournamentSession(){
 wakeups.dispose();
 renderer?.dispose();renderer=null;
 const saved=ending||leaving?saveTask:saveTournament(true);
 leaving=true;
 return saved;
}
window.addEventListener('pageshow',event=>{
 if(event.persisted)location.reload();
});

function changeView(mode){
 view=mode;
 $('simArena').hidden=mode!=='watch';
 $('simWarp').hidden=mode!=='warp';
 $('watchMode').setAttribute('aria-pressed',String(mode==='watch'));
 $('warpMode').setAttribute('aria-pressed',String(mode==='warp'));
 if(mode==='watch')void ensureRenderer();
 else run.visualEvents.length=0;
 checkStage();resetClock();paintNeeded=true;
 drawRun();schedule();
}

function renderFighters(){
 const elo=run.settings.elo,importedGear=run.source==='imported';
 const eliminated=$('filterRoster').value==='eliminated';
 const generationMenu=$('filterGeneration');
 if(generationMenu.dataset.generation!==String(run.generation)){
  const previous=generationMenu.value;
  generationMenu.replaceChildren(new Option(localize("tournament-sim-app.all-generations"),''),...run.eliminations.map(batch=>new Option((localize("tournament-sim-app.generation") + " ")+batch.generation,batch.generation)));
  generationMenu.value=previous;
  generationMenu.dataset.generation=String(run.generation);
 }
 const generation=Number(generationMenu.value);
 const key=eliminated?'archive/'+run.generation+'/'+generation:
  [run.completedFights,run.completedMeetings,run.stageEpoch,run.generation].join('/');
 if(tableRevision!==key){
  tableRevision=key;
  tableRows=eliminated?(generation?run.eliminations.find(batch=>batch.generation===generation)?.fighters??[]:[...run.archivedById.values()]):run.fighterRows();
 }
 $('rosterScope').hidden=!run.eliminations.length;
 $('generationScope').hidden=!eliminated;
 const scope=$('filterStatScope');
 scope.options[0].textContent=eliminated?localize("tournament-sim-app.this-elimination-period"):elo?localize("tournament-sim-app.current-generation"):localize("tournament-sim-app.current-tournament");
 const local=scope.value==='current',statsOf=actor=>local?actor.current:actor;
 const order=$('sortFighters').value,type=$('filterClass').value,name=$('filterName').value.trim().toLowerCase();
 const value=actor=>order==='winRate'?winRate(statsOf(actor)):order==='elo'||order==='gear'?actor[order]:statsOf(actor)[order];
 const rows=tableRows.filter(a=>(!type||a.type===type)&&(!name||a.name.toLowerCase().includes(name)));
 rows.sort((a,b)=>value(b)-value(a)||statsOf(b).fights-statsOf(a).fights||a.name.localeCompare(b.name,localeTag())||a.id.localeCompare(b.id));
 const teams=new Map();
 if(!eliminated&&!(elo&&run.settings.rotate)){
  for(const team of run.teams)for(const actor of team.members)teams.set(actor.id,team);
 }
 const pages=Math.max(1,Math.ceil(rows.length/pageSize));
 tablePage=Math.min(tablePage,pages-1);
 $('fighterTable').innerHTML=rows.slice(tablePage*pageSize,(tablePage+1)*pageSize).map(a=>{
  const row=statsOf(a),team=teams.get(a.id);
  const values=[...(importedGear?[a.level,a.gear]:[]),elo?a.elo:a.tournamentsSurvived+' / '+a.tournamentsPlayed,
   row.fights,outcomes(row.wins,row.losses,row.draws),row.fights?format(winRate(row)*100)+'%':'—',
   row.knockouts,row.damage,row.damageTaken,row.healing];
  return '<tr><td>'+fighterLink(a)+'<span>'+escapeHtml(heroName(a))+(team?' · '+teamLink(team):'')+'</span></td>'+
   values.map(val=>'<td>'+(typeof val==='number'?format(val):val)+'</td>').join('')+'</tr>';
 }).join('')||'<tr><td colspan="'+(importedGear?11:9)+("\">" + localize("tournament-sim-app.no-fighters-match-these-filters") + "</td></tr>");
 $('fighterPage').textContent=String(tablePage+1)+(" " + localize("app.of") + " ")+pages+' · '+rows.length+(" " + localize("app.fighters-2"));
 $('prevFighters').disabled=tablePage===0;
 $('nextFighters').disabled=tablePage+1>=pages;
}

function renderProgress(){
 const {settings,finished}=run,previous=run.tournamentHistory.at(-1);
 const meetings=settings.elo?run.completedMeetings:finished?previous.meetings:run.completedMeetings-(previous?.finalMeeting??0);
 const fights=settings.elo?run.completedFights:finished?previous.fights:run.completedFights-(previous?.finalFight??0);
 $('runNumber').textContent=(settings.elo?localize("tournament-sim-app.endless-elo"):localize("epic-history-ui.tournament-number")+run.edition)+
  (settings.evolve?(" " + localize("tournament-sim-app.generation-2") + " ")+run.generation:'');
 $('runStage').textContent=tournamentSimStageLabel(run.stage,run.roundNumber);
 $('runMeetings').textContent=format(meetings);
 $('runFights').textContent=format(fights);
 $('runTime').textContent=clock(run.elapsed);
 $('runTotals').textContent=(localize("tournament-sim-app.entire-session") + " ")+format(run.completedMeetings)+(" " + localize("tournament-sim-app.series") + " ")+format(run.completedFights)+(" " + localize("tournament-sim-app.bouts-2"))+
  (settings.elo?'':(" " + localize("tournament-sim-app.tournaments-completed") + " ")+run.tournamentHistory.length);
 $('runSaved').textContent=lastSavedAt?(localize("tournament-sim-app.saved-in-browser") + " ")+new Date(lastSavedAt).toLocaleTimeString(localeTag()):localize("tournament-sim-app.awaiting-first-save");
 $('simRepeat').hidden=!finished;
 const evolution=settings.elo&&settings.evolve;
 $('eloEvolutionForm').hidden=!evolution;
 if(evolution)$('eloEvolutionProgress').textContent=(localize("tournament-sim-app.replace-after") + " ")+settings.eloEvolutionMeetings+(" " + localize("tournament-sim-app.series-completed") + " ")+
  run.meetingsSinceEvolution+(" " + localize("tournament-sim-app.replace") + " ")+run.replacementCount+(" " + localize("tournament-sim-app.fighters-2"))+settings.replacementPercent+'%)';
}

function renderFormat(){
 const {settings}=run;
 const gear=run.source==='imported'?localize("tournament-sim-app.initial-roster-from-snapshot"):settings.level+(" " + localize("app.lv-3") + " ")+GRADES[settings.grade]+'-'+
  QUALITIES[settings.tier]+' +'+settings.enchant;
 const teams=settings.elo?localize("tournament-sim-app.new-lineups-for-each-series"):run.teams.length+(" " + localize("tournament-sim-app.teams"));
 const mode=settings.elo?(settings.eloEven?localize("tournament-sim-app.elo-balanced-participation"):localize("tournament-sim-app.elo-random-selection")):settings.knockout?localize("tournament-sim-app.elimination"):localize("tournament-sim-app.points");
 const opponents=!settings.elo&&!settings.knockout&&run.teams.length>4?(localize("tournament-sim-app.up-to-2") + " ")+settings.qualifierMeetings+(" " + localize("tournament-sim-app.opponents-per-round")):'';
 $('tournamentFormat').textContent=[mode,gear,run.roster.length+(" " + localize("app.fighters-2")),teams,settings.teamSize+(" " + localize("tournament-sim-app.per-team")),opponents,
  settings.roundFights+(" " + localize("tournament-sim-app.bouts-per-series")),settings.elo?'':settings.finalFights+(" " + localize("tournament-sim-app.bouts-in-the-final")),(localize("tournament-sim-app.bout-time-limit") + " ")+settings.fightTimeout+(" " + localize("app.s")),
  settings.focus==='assist'?localize("tournament-sim-app.assist-focus"):localize("tournament-sim-app.classic-focus")].filter(Boolean).join(' · ');
}

function renderMeetings(){
 const champion=run.lastChampion;
 const winner=$('lastWinner'),list=$('meetingList');
 winner.hidden=!champion;
 if(champion)winner.innerHTML=localize("epic-history-ui.tournament-number")+champion.edition+(" " + localize("tournament-sim-app.won") + " ")+
  (run.teamCard(champion.ref)?teamLink({id:champion.team,ref:champion.ref},(localize("tournament-sim-app.team-2") + " ")+champion.team):(localize("tournament-sim-app.team-2") + " ")+champion.team);
 const open=new Set([...list.querySelectorAll('details[open]')].map(details=>Number(details.dataset.meeting)));
 if(panelTarget!=null)open.add(panelTarget);
 list.innerHTML=run.recentMeetings.map(row=>meetingMarkup(row,open.has(row.number))).join('')||("<li>" + localize("tournament-sim-app.the-first-series-is-still-in") + "</li>");
 if(panelTarget!=null){
  list.querySelector('[data-meeting="'+panelTarget+'"]')?.scrollIntoView({block:'nearest'});
  panelTarget=null;
 }
}

$('meetingList').addEventListener('toggle',event=>{
 const details=event.target;
 if(!details.matches('details[data-meeting]'))return;
 const body=details.querySelector('.meeting-detail');
 if(!details.open){body.replaceChildren();return;}
 if(body.childElementCount)return;
 const row=run?.recentMeetings.find(row=>row.number===Number(details.dataset.meeting));
 if(row)body.innerHTML=meetingDetails(row);
},true);

function teamLabel(id){
 if(run.settings.elo)return id===run.battle.left?localize("tournament-sim-app.left-team"):localize("tournament-sim-app.right-team");
 return (localize("tournament-sim-app.team") + " ")+id;
}

function renderTeams(){
 const {elo,knockout}=run.settings;
 const list=$('teamTable');
 const open=new Set([...list.querySelectorAll('details[open]')].map(details=>details.dataset.team));
 const rows=run.teamRows();
 const qualifying=run.stage==='qualification'||run.stage==='playoff';
 const key=qualificationRoundKey(run.roundNumber);
 const score=team=>qualificationScore(team.rounds[key]);
 const eliminated=team=>Number(team.status?.startsWith('out')??false);
 const share=row=>(row.wins+row.draws/2)/Math.max(1,row.played);
 if(elo)rows.sort((a,b)=>Number(b.id===run.battle.left)-Number(a.id===run.battle.left));
 else if(qualifying)rows.sort((a,b)=>eliminated(a)-eliminated(b)||score(b)-score(a));
 else rows.sort((a,b)=>eliminated(a)-eliminated(b)||share(b)-share(a)||b.fightShare-a.fightShare||a.id-b.id);
 message('teamScope',elo?localize("tournament-sim-app.current-elo-lineups"):
  knockout?localize("tournament-sim-app.the-series-winner-advances"):
  localize("tournament-sim-app.a-series-win-is-worth-one"));
 list.innerHTML=rows.map(team=>{
  const series=elo?'':(localize("tournament-sim-app.series-2") + " ")+team.played+(" " + localize("tournament-sim-app.wins") + " ")+team.wins+(" " + localize("tournament-sim-app.losses") + " ")+team.losses+(" " + localize("tournament-sim-app.draws") + " ")+team.draws+' · ';
  const fights=(localize("tournament-sim-app.bouts-3") + " ")+team.fights+' / '+Object.values(team.rounds).reduce((sum,round)=>sum+round.plannedFights,0);
  const rating=elo?' · Elo '+format(team.elo):
   qualifying&&team.rounds[key]?.played?(" " + localize("tournament-sim-app.round-points") + " ")+format(score(team)*100)+'%':'';
  const lead=run.arena.assistLeaders?.get(team.id);
  const status=teamStatus(team);
  return '<details data-team="'+team.id+'"'+(open.has(String(team.id))?' open':'')+'><summary>'+
   teamLabel(team.id)+(status?'<small class="team-result">'+status+'</small>':'')+'<span>'+series+fights+rating+'</span></summary>'+
   '<p class="team-open">'+teamLink(team,localize("tournament-sim-app.team-profile"))+'</p>'+
   (lead?.alive?("<p class=\"hint\">" + localize("tournament-sim-app.assist-leader") + " ")+escapeHtml(lead.name)+'</p>':'')+
   membersMarkup(team.members)+'</details>';
 }).join('');
}

function renderWarp(){
 $('simSpeedValue').textContent='×'+$('simSpeed').value;
 $('simActualSpeed').textContent=run.finished?localize("tournament-sim-app.simulation-complete"):view==='watch'?localize("tournament-sim-app.arena-normal-speed"):
  paused?checkpointLabel()||localize("tournament-sim-app.fast-forward-paused"):localize("tournament-sim-app.actual-speed")+achieved.toFixed(1);
 $('warpCheckpoints').hidden=run.settings.elo;
}

function drawPanel(){
 if(!panels.open)return;
 const panel=panels.dataset.panel;
 if(panel==='warp'){renderWarp();return;}
 if(panel==='progress')renderProgress();
 const leaders=panel==='teams'&&run.arena.assistLeaders?
  [...run.arena.assistLeaders.values()].map(actor=>actor?.alive?actor.id:'').join(','):'';
 const archived=panel==='fighters'&&$('filterRoster').value==='eliminated';
 const revision=[panel,run.generation,panel==='progress'||archived?'':run.completedFights,
  archived?'':run.completedMeetings,archived?'':run.stageEpoch,leaders].join('/');
 if(panelRevision===revision)return;
 panelRevision=revision;
 if(panel==='progress'){renderFormat();renderMeetings();}
 else if(panel==='teams')renderTeams();
 else if(panel==='fighters')renderFighters();
 else if(panel==='teamCard'){
  const team=run.teamCard(panelTarget);
  $('simPanelTitle').textContent=team?(localize("tournament-sim-app.team") + " ")+team.id:localize("tournament-sim-app.team");
  $('teamCardPanel').innerHTML=team?teamCardMarkup(team,run.recentMeetings.filter(row=>
   row.lineups.some(lineup=>lineup.ref===team.ref))):("<p>" + localize("tournament-sim-app.this-team-is-no-longer-in") + "</p>");
 }else{
  const fighter=run.fighterCard(panelTarget),body=$('fighterCardPanel');
  const details=[...body.querySelectorAll('details')].map(element=>element.open);
  $('simPanelTitle').textContent=fighter?.name??localize("tournament-sim-app.fighter");
  body.innerHTML=fighter?fighterCardMarkup(fighter,{elo:run.settings.elo,edition:run.edition}):("<p>" + localize("tournament-sim-app.fighter-profile-unavailable") + "</p>");
  [...body.querySelectorAll('details')].forEach((element,i)=>{if(details[i]!=null)element.open=details[i];});
 }
}

function showPanel(panel,target){
 if(!run)return;
 panels.dataset.panel=panel;
 panelTarget=target;
 $('simPanelTitle').textContent=panelTitles[panel];
 for(const id of Object.keys(panelTitles))$(id+'Panel').hidden=id!==panel;
 $('backSimPanel').hidden=!panelBack.length;
 panelRevision='';
 if(panel==='progress'){
  const fields=$('eloEvolutionForm').elements;
  fields.replacementPercent.value=run.settings.replacementPercent;
  fields.eloEvolutionMeetings.value=run.settings.eloEvolutionMeetings;
  drawCadenceAverage('liveCadenceAverage',fields.eloEvolutionMeetings,run.roster.length,run.settings);
  message('eloEvolutionNotice','');
 }
 if(!panels.open)panels.showModal();
 panels.scrollTop=0;
 drawPanel();
}

function openPanel(panel,target=null){
 if(panels.open)panelBack.push({panel:panels.dataset.panel,target:panelTarget,scroll:panels.scrollTop});
 else panelBack=[];
 showPanel(panel,target);
}
$('backSimPanel').onclick=()=>{
 const previous=panelBack.pop();
 if(!previous)return;
 showPanel(previous.panel,previous.target);
 panels.scrollTop=previous.scroll;
};
panels.addEventListener('click',event=>{
 const button=event.target.closest('button[data-fighter],button[data-team-ref],button[data-show-meeting]');
 if(!button)return;
 if(button.dataset.fighter)openPanel('fighterCard',button.dataset.fighter);
 else if(button.dataset.teamRef)openPanel('teamCard',button.dataset.teamRef);
 else openPanel('progress',Number(button.dataset.showMeeting));
});
$('liveCadence').oninput=event=>drawCadenceAverage('liveCadenceAverage',event.target,run.roster.length,run.settings);
$('eloEvolutionForm').onsubmit=event=>{
 event.preventDefault();
 const fields=event.currentTarget.elements;
 if(!run?.setEloEvolution(fields.replacementPercent.valueAsNumber,fields.eloEvolutionMeetings.valueAsNumber))return;
 message('eloEvolutionNotice',localize("tournament-sim-app.applies-to-the-next-completed-series"));
 renderProgress();
 void saveTournament(true);
};

function drawRun(){
 if(!run||document.hidden)return;
 for(const [id,text] of deferredMessages)message(id,text);
 const {arena,battle,meeting}=run,stage=tournamentSimStageLabel(run.stage,run.roundNumber);
 const match=run.settings.elo?(localize("tournament-sim-app.series-3") + " ")+(run.completedMeetings+1):run.pairs.length>1?
  (localize("tournament-sim-app.series-3") + " ")+run.pairIndex+(" " + localize("app.of") + " ")+run.pairs.length:'';
 $('roundTitle').textContent=[run.settings.elo?'':localize("epic-history-ui.tournament-number")+run.edition,stage,match].filter(Boolean).join(' · ');
 $('simPause').textContent=paused?localize("app.resume"):localize("app.pause");
 $('simPause').setAttribute('aria-pressed',String(paused));
 $('simPause').disabled=run.finished;
 const [leftIndex,rightIndex]=meeting.teams[0].id===battle.left?[0,1]:[1,0];
 const counts=[battle.left,battle.right].map(id=>arena.allActors.filter(a=>a.clanId===id&&a.alive).length);
 for(const [index,side] of ['left','right'].entries()){
  const id=battle[side];
  $(side+'Team').textContent=teamLabel(id);
  $(side+'Count').textContent=counts[index]+' / '+run.settings.teamSize+(" " + localize("tournament-sim-app.alive"));
 }
 const total=counts[0]+counts[1];
 $('seriesBalanceFill').style.width=(total?100*counts[0]/total:50)+'%';
 $('seriesBalance').setAttribute('aria-label',(localize("tournament-sim-app.fighters-alive") + " ")+counts.join(' : '));
 $('seriesScore').textContent=meeting.wins[leftIndex]+' : '+meeting.wins[rightIndex];
 const fight=run.fightEndIn>0||run.finished?meeting.fights:meeting.fights+1;
 $('seriesProgress').textContent=(localize("tournament-sim-app.bout") + " ")+fight+(" " + localize("app.of") + " ")+meeting.limit+(meeting.draws?(" " + localize("tournament-sim-app.draws-2") + " ")+meeting.draws:'');
 message('arenaNotice',graphicsError||(!renderer?localize("tournament-sim-app.loading-arena"):paused?checkpointLabel()||localize("app.pause"):run.finished?localize("tournament-sim-app.tournament-complete"):run.readyIn>0?localize("tournament-sim-app.fighters-preparing"):''));
 $('warpStatus').textContent=run.finished?localize("tournament-sim-app.tournament-complete"):paused?localize("tournament-sim-app.fast-forward-paused"):localize("tournament-sim-app.fast-forward-2")+$('simSpeed').value;
 message('warpCheckpoint',checkpointLabel());
 if(view==='watch')drawArenaFighter();
 drawPanel();
}

function activateRun(mode){
 message('simLoading','');message('simError','');message('runError','');message('saveError','');
 selectedFighter=null;tablePage=0;tableRevision=panelRevision='';
 $('simRun').hidden=false;$('simSetup').hidden=true;
 $('simNav').hidden=false;document.body.classList.add('live');
 $('filterName').value='';$('filterClass').value='';$('filterRoster').value='active';$('filterStatScope').value='current';
 $('filterGeneration').dataset.generation='';$('filterGeneration').value='';
 const elo=run.settings.elo,importedGear=run.source==='imported',sort=$('sortFighters');
 sort.querySelector('[value="elo"]')?.remove();
 sort.querySelector('[value="gear"]')?.remove();
 if(elo)sort.prepend(new Option(localize("tournament-sim-app.elo-rating"),'elo'));
 if(importedGear)sort.add(new Option(localize("app.equipment"),'gear'));
 sort.value=elo?'elo':'wins';
 $('eloColumn').hidden=!elo;
 $('tournamentsColumn').hidden=elo;
 $('fighterLevelColumn').hidden=$('fighterGearColumn').hidden=!importedGear;
 changeView(mode);
}

form.onsubmit=event=>{
 event.preventDefault();
 const fighters=imported?.filter((_,i)=>selection.has(i));
 try{run=new TournamentSimulator(settings(),{imported:fighters});}
 catch(error){message('simError',error.message);return;}
 armAudio();
 paused=false;checkpoint='';seenStage=0;lastSavedAt=0;lastSavedElapsed=-1;
 activateRun(event.submitter?.value==='warp'?'warp':'watch');
 if(!$('simPause').disabled)$('simPause').focus();
 void saveTournament(true);
};

async function backToSetup(){
 ending=true;schedule();
 await saveTask;
 try{await storage.clear();}
 catch(error){
  ending=false;resetClock();schedule();
  message('saveError',(localize("tournament-sim-app.could-not-delete-the-tournament-save") + " ")+storageErrorMessage(error));
  return;
 }
 run=null;schedule();renderer?.dispose();renderer=null;
 ending=false;
 $('simRun').hidden=true;$('simSetup').hidden=false;
 $('simNav').hidden=true;document.body.classList.remove('live');
 drawSetup();form.querySelector('button[name=launch]').focus();
}
async function returnToWorld(){
 const saved=saveTournament(true);
 ending=true;schedule();
 if(!await saved){ending=false;resetClock();schedule();return;}
 leaving=true;
 location.assign($('simReturnWorld').href);
}
async function saveTournamentLanguage(language){
 if(ending||leaving)return false;
 if(!run)return undefined;
 const saved=saveTournament(true,language);
 ending=true;schedule();
 if(await saved){leaving=true;return true;}
 ending=false;resetClock();schedule();
 return false;
}
const settingsDialog=$('simSettingsDialog');
const simulationLabels={...DISPLAY_LABELS,allyClan:localize('display-settings.ally-team'),enemyClan:localize('display-settings.enemy-team')};
$('simLabelSettings').innerHTML=Object.entries(simulationLabels).map(([key,label])=>'<label class="check"><input type="checkbox" name="'+key+'"> '+label+'</label>').join('');
$('simOpenSettings').onclick=()=>{
 $('simSimplifiedCharacters').checked=characterDisplay.simplifiedCharacters;
 for(const input of $('simLabelSettings').querySelectorAll('input'))input.checked=characterDisplay[input.name];
 settingsDialog.showModal();
};
function updateCharacterDisplay(patch){
 let saved;try{saved=JSON.parse(localStorage.getItem('ashenford-display-settings'));}catch{}
 characterDisplay=normalizeDisplaySettings({...saved,...patch});
 try{localStorage.setItem('ashenford-display-settings',JSON.stringify(characterDisplay));}catch{}
 if(renderer)renderer.displaySettings=characterDisplay;paintNeeded=true;
}
$('simSimplifiedCharacters').onchange=event=>updateCharacterDisplay({simplifiedCharacters:event.target.checked});
$('simLabelSettings').onchange=event=>{
 const input=event.target;if(!Object.hasOwn(DISPLAY_LABELS,input.name))return;
 updateCharacterDisplay({[input.name]:input.checked});
 if(input.checked&&renderer)renderer.names=true;
};
$('simCloseSettings').onclick=()=>settingsDialog.close();
bindSettingsTabs($('simSettingsTabs'));
mountLanguageSettings($('simLanguageForm'),saveTournamentLanguage);
mountAbout($('simAboutSettings'));
function confirmExit(action,title,warning,label){
 if(ending)return;
 pendingExit=action;
 $('simExitTitle').textContent=title;
 $('simExitWarning').textContent=warning;
 $('confirmSimExit').textContent=label;
 exitDialog.returnValue='';
 exitDialog.showModal();
}
exitDialog.onclose=()=>{
 const action=pendingExit;
 pendingExit=null;
 if(exitDialog.returnValue==='confirm')action?.();
};
$('simBack').onclick=()=>confirmExit(backToSetup,localize("tournament-sim-app.start-a-new-tournament"),
 localize("tournament-sim-app.the-current-tournament-its-accumulated-statistics"),localize("tournament-sim-app.delete-and-open-setup"));
$('simReturnWorld').onclick=event=>{
 if(!run)return;
 event.preventDefault();
 confirmExit(returnToWorld,localize("tournament-sim-app.return-to-the-world"),localize("tournament-sim-app.your-tournament-will-be-saved-you"),localize("tournament-sim-app.save-and-return-to-world"));
};
for(const button of $('simNav').querySelectorAll('[data-panel]'))button.onclick=()=>openPanel(button.dataset.panel);
$('closeSimPanel').onclick=()=>panels.close();
$('simPause').onclick=()=>{
 if(!run||run.finished)return;
 paused=!paused;
 if(!paused){checkpoint='';armAudio();}
 resetClock();paintNeeded=true;schedule();drawRun();
 void saveTournament(true);
};
$('simRepeat').onclick=()=>{
 repeatDialog.returnValue='';
 repeatDialog.showModal();
};
repeatDialog.onclose=()=>{
 const choice=repeatDialog.returnValue;
 if((choice!=='keep'&&choice!=='shuffle')||!run.repeat(choice==='shuffle'))return;
 panels.close();
 paused=false;checkpoint='';checkStage();resetClock();paintNeeded=true;schedule();drawRun();
 void saveTournament(true);
};
$('watchMode').onclick=()=>{panels.close();changeView('watch');void saveTournament(true);};
$('warpMode').onclick=()=>{panels.close();armAudio();changeView('warp');void saveTournament(true);};
$('returnArena').onclick=()=>{changeView('watch');void saveTournament(true);};
$('checkpointSound').onchange=()=>{armAudio();void saveTournament(true);};
for(const id of ['pauseSemifinal','pauseFinal','simSpeed'])$(id).onchange=()=>{void saveTournament(true);};
$('simSpeed').oninput=()=>{resetClock();drawRun();};
for(const id of ['sortFighters','filterClass','filterName','filterRoster','filterGeneration','filterStatScope']){
 $(id).oninput=()=>{tablePage=0;renderFighters();};
}
$('prevFighters').onclick=()=>{tablePage=Math.max(0,tablePage-1);renderFighters();};
$('nextFighters').onclick=()=>{tablePage++;renderFighters();};
function download(data,name){
 const href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
 const link=document.createElement('a');
 link.href=href;link.download=name;link.click();
 setTimeout(()=>URL.revokeObjectURL(href),1000);
}
$('exportRoster').onclick=()=>download(exportFighterRoster(run.roster),'ashenford-tournament-fighters.json');
$('exportResults').onclick=()=>download(run.exportResults(),'ashenford-tournament-results.json');

function loadSession(state){
 if(leaving)return;
 if(!state){
  message('simLoading','');$('simSetup').hidden=false;drawSetup();return;
 }
 run=TournamentSimulator.restore(state.tournament,state.eliminations);
 lastSavedElapsed=run.elapsed;lastSavedAt=state.savedAt;
 const ui=state.ui??{};
 paused=ui.paused===true;
 // An old save stored the translated label, but its paused stage is recorded separately.
 checkpoint=paused&&ui.checkpoint&&Object.hasOwn(checkpointIds,run.stage)?run.stage:'';
 seenStage=ui.seenStage??run.stageEpoch;
 $('simSpeed').value=Math.min(200,Math.max(1,Number(ui.speed)||20));
 $('checkpointSound').checked=ui.sound!==false;
 $('pauseSemifinal').checked=ui.semifinal===true;$('pauseFinal').checked=ui.final===true;
 activateRun(ui.view==='warp'?'warp':'watch');
}

export function startTournamentSession(repository,session){
 storage=repository;
 session.onDeparture(closeTournamentSession);
 try{
  if(session.error)throw session.error;
  loadSession(session.saved);finishClientLoad();
 }catch(error){
  console.error(error);
  void showStartupFailure(error);
  return false;
 }
}
