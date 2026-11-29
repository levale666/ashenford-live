// Both the ordinary world and tournament use this same real projectile flight.
export function tickProjectiles(sim, secondsFor) {
  const batch = sim.projectiles;
  for (let i = batch.length - 1; i >= 0; i--) {
    const p = batch[i];
    const active = sim.projectiles;
    // A hit can close a map and replace the live queue while this batch is being processed.
    const index = active === batch ? i : active.indexOf(p);
    if (index < 0) continue;
    const dt = typeof secondsFor === 'function' ? secondsFor(p) : secondsFor;
    if (!dt) continue;
    p.delay -= dt; if (p.delay > 0) continue;
    if (!sim.canAttack(p.source,p.target) || p.target.generation !== p.generation || p.source.mapId !== p.mapId) { active.splice(index,1); continue; }
    if (!p.launched) { p.launched = true; sim.emit('release',{projectile:p}); }
    p.tx = p.target.x; p.ty = p.target.y - 23;
    if (!p.speed) {
      active.splice(index,1);
      const dx=p.source.x-p.target.x,dy=p.source.y-p.target.y,reach=p.range+35;
      if(dx*dx+dy*dy<reach*reach)sim.hit(p.source,p.target,p.damage,p.generation,p.pierce,false,sim.time,p);
      continue;
    }
    const dx=p.tx-p.x,dy=p.ty-p.y,distanceSq=dx*dx+dy*dy,step=p.speed*dt,reach=step+8;
    if(distanceSq<reach*reach){
      active.splice(index,1);
      sim.hit(p.source,p.target,p.damage,p.generation,p.pierce,false,sim.time,p);
    }else{
      const fraction=step/Math.sqrt(distanceSq);
      p.x+=dx*fraction;p.y+=dy*fraction;
    }
  }
}
