const patterns=new WeakMap();
function stonePattern(ctx){
 const tile=document.createElement('canvas');tile.width=464;tile.height=260;
 const c=tile.getContext('2d');
 c.fillStyle='#4a4848';c.fillRect(0,0,tile.width,tile.height);
 const stone=['#686562','#6d6965','#716c66','#655f5d','#746f69','#6a6561'];
 for(let row=0;row<4;row++){
  for(let col=0;col<=4;col++){
   const x=col*116-(row%2)*58,y=row*65,tone=((row*1319)^((col%4)*2053))%stone.length;
   c.fillStyle=stone[tone];c.fillRect(x+1,y+1,114,63);
   c.fillStyle='#fff1d51c';c.fillRect(x+2,y+2,112,2);
   c.fillStyle='#201b2025';c.fillRect(x+2,y+61,112,2);
  }
 }
 const pattern=ctx.createPattern(tile,'repeat');patterns.set(ctx,pattern);return pattern;
}
export function drawTournamentFloor(renderer){
 const c=renderer.ctx,t=renderer.sim.terrain;
 c.fillStyle='#252830';c.fillRect(renderer.left,renderer.top,renderer.right-renderer.left,renderer.bottom-renderer.top);
 c.fillStyle=patterns.get(c)||stonePattern(c);c.fillRect(90,90,t.width-180,t.height-180);
 c.strokeStyle='#a2967a';c.lineWidth=3;c.strokeRect(91.5,91.5,t.width-183,t.height-183);
}
