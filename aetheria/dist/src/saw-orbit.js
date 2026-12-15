export const SAW_ORBIT=Object.freeze({radius:85,bladeRadius:18,blades:3,speed:3.3,duration:6,hitInterval:.45});
export function orbitBladePositions(orbit,elapsed=orbit.elapsed) {
 return Array.from({length:SAW_ORBIT.blades},(_,i)=>{
   const angle=elapsed*SAW_ORBIT.speed+i*Math.PI*2/SAW_ORBIT.blades;
   return {x:orbit.x+Math.cos(angle)*SAW_ORBIT.radius,y:orbit.y+Math.sin(angle)*SAW_ORBIT.radius,angle};
 });
}
export function updateSawOrbit(game,dt) {
 const orbit=game.orbitSaws;if(!orbit) return;
 const active=Math.min(dt,SAW_ORBIT.duration-orbit.elapsed);
 if(active<=0) {game.orbitSaws=null;return;}
 const p=game.p;
 // Sample fast rotations; a dash/respawn must not sweep damage across the map.
 const continuous=Math.hypot(p.x-orbit.x,p.y-orbit.y)<=60;
 const startX=continuous?orbit.x:p.x,startY=continuous?orbit.y:p.y;
 for(let i=1;i<=3;i++) {
   const elapsed=orbit.elapsed+active*i/3,center={x:startX+(p.x-startX)*i/3,y:startY+(p.y-startY)*i/3};
   const blades=orbitBladePositions(center,elapsed);
   for(const enemy of game.enemies) {
     if(enemy.dead || enemy.hp<=0 || elapsed-(orbit.hits.get(enemy.id) ?? -Infinity)<SAW_ORBIT.hitInterval) continue;
     if(!blades.some(b=>Math.hypot(enemy.x-b.x,enemy.y-b.y)<=SAW_ORBIT.bladeRadius+(enemy.boss?32:14)) || !game.clearShot(center,enemy)) continue;
     orbit.hits.set(enemy.id,elapsed);enemy.hp-=orbit.damage;enemy.hit=.2;
     game.effects.push({x:enemy.x,y:enemy.y-30,text:String(orbit.damage),color:'#d6f0ec',life:.65});
     if(enemy.hp<=0) game.rewardKill(enemy);
   }
 }
 orbit.elapsed+=active;orbit.x=p.x;orbit.y=p.y;
 if(orbit.elapsed>=SAW_ORBIT.duration) game.orbitSaws=null;
}
export function drawSawOrbits(c,orbits,age=0) {
 for(const orbit of orbits) {
   const elapsed=Math.min(SAW_ORBIT.duration,orbit.elapsed+age);
   c.save();c.strokeStyle='#c9ece833';c.lineWidth=1;c.beginPath();c.arc(orbit.x,orbit.y,SAW_ORBIT.radius,0,Math.PI*2);c.stroke();c.restore();
   for(const b of orbitBladePositions(orbit,elapsed)) {
     c.save();c.translate(b.x,b.y);c.rotate(elapsed*9);
     c.fillStyle='#45606c';c.beginPath();
     for(let i=0;i<40;i++) {const a=i*Math.PI/20,r=i%2?14:18;const x=Math.cos(a)*r,y=Math.sin(a)*r;if(!i)c.moveTo(x,y);else c.lineTo(x,y);}
     c.closePath();c.fill();c.strokeStyle='#e6f4e9';c.lineWidth=2;c.stroke();
     c.fillStyle='#a5c2c8';c.beginPath();c.arc(0,0,11,0,Math.PI*2);c.fill();
     c.strokeStyle='#607f8c';c.beginPath();c.arc(0,0,7,0,Math.PI*2);c.stroke();
     c.fillStyle='#f6d58d';c.fillRect(-3,-3,6,6);c.restore();
   }
 }
}
