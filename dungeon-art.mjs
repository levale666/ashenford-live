import{t as localize}from'./language/index.mjs';
import{DUNGEON_ENTRANCE}from'./dungeon-rules.mjs';
import{drawTournamentFloor}from'./tournament-art.mjs';

export function dungeonGateHit(point){
 return Math.abs(point.x-DUNGEON_ENTRANCE.x)<=150&&point.y>=DUNGEON_ENTRANCE.y-132&&point.y<=DUNGEON_ENTRANCE.y+35;
}

export function drawDungeonGate(renderer,open){
 const {x,y}=DUNGEON_ENTRANCE;
 if(!renderer.visible(x,y,220))return;
 const c=renderer.ctx;
 c.save();
 c.translate(x,y);
 const shade=c.createRadialGradient(0,0,22,0,0,155);
 shade.addColorStop(0,'#21182cce');shade.addColorStop(1,'#21182c00');
 c.save();c.scale(1,.34);c.fillStyle=shade;c.fillRect(-155,-155,310,310);c.restore();
 const rock=c.createLinearGradient(-122,-126,104,12);
 rock.addColorStop(0,'#a29888');rock.addColorStop(.36,'#685f64');rock.addColorStop(1,'#32313d');
 polygon(c,[[-144,2],[-133,-36],[-114,-57],[-94,-91],[-56,-123],[-13,-136],[43,-125],[77,-106],[105,-74],[121,-37],[147,3],[79,22],[-67,21]],rock,'#34313a');
 polygon(c,[[-130,-1],[-113,-59],[-94,-91],[-77,-63],[-84,-27],[-71,15]],'#60595e','#3d3944');
 polygon(c,[[-56,-122],[-12,-135],[42,-124],[36,-99],[-26,-93],[-57,-75],[-76,-65]],'#88808a','#5b535e');
 polygon(c,[[43,-124],[76,-106],[106,-75],[122,-39],[146,3],[78,19],[80,-43],[56,-74],[33,-98]],'#4f4b57','#3e3948');
 const hollow=c.createLinearGradient(0,-91,0,18);
 hollow.addColorStop(0,'#150f21');hollow.addColorStop(.73,'#21152e');hollow.addColorStop(1,open?'#684e8a':'#302539');
 polygon(c,[[-80,8],[-77,-27],[-60,-61],[-28,-88],[7,-95],[41,-83],[66,-56],[78,-25],[78,11],[30,21],[-32,19]],hollow,'#242131');
 polygon(c,[[-93,9],[-79,-29],[-61,-65],[-28,-91],[7,-98],[-26,-83],[-48,-58],[-60,-22],[-59,11]],'#6c6272','#54495d');
 polygon(c,[[7,-98],[43,-86],[69,-59],[80,-24],[80,12],[62,15],[61,-22],[52,-53],[32,-76]],'#514558','#40384c');
 if(open){
  const light=c.createRadialGradient(0,5,5,0,5,90);
  light.addColorStop(0,'#d4aaff6a');light.addColorStop(1,'#c394ff00');
  c.save();c.translate(0,9);c.scale(1,.39);c.fillStyle=light;c.fillRect(-90,-90,180,180);c.restore();
 }
 c.restore();
 renderer.label(localize("dungeon-art.dungeon"),x,y-150,open?'#e8cbff':'#b2a1bc',17);
}

function polygon(ctx,points,fill,stroke){
 ctx.beginPath();
 points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
 ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();
}

export function drawDungeonRoom(renderer){
 drawTournamentFloor(renderer);
 const c=renderer.ctx,{width,height}=renderer.sim.terrain;
 const light=c.createRadialGradient(width/2,height*.52,215,width/2,height*.52,width*.58);
 light.addColorStop(0,'#24133326');light.addColorStop(.46,'#23172980');light.addColorStop(1,'#14111df4');
 c.fillStyle=light;c.fillRect(90,90,width-180,height-180);
 c.strokeStyle='#c29ec844';c.lineWidth=3;c.strokeRect(122,122,width-244,height-244);
 for(const y of [260,height-240])for(const x of [245,width-245]){
  if(!renderer.visible(x,y,260))continue;
  const glow=c.createRadialGradient(x,y,8,x,y,230);
  glow.addColorStop(0,'#c8a3fa57');glow.addColorStop(1,'#c8a3fa00');
  c.fillStyle=glow;c.fillRect(x-230,y-230,460,460);
  renderer.ellipse(x,y,25,11,'#a98eca','#e8d5fb',2);
 }
}
