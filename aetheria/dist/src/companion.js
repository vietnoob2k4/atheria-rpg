import { blocked, WORLD } from './world.js';

export const ALLIES = Object.freeze([
  ['riflewoman', 'rifleAlly', 'Yuna'],
  ['soldier', 'companion', 'Bình'],
  ['healer', 'healer', 'Linh'],
  ['samurai', 'samuraiAlly', 'Ayaka'],
  ['spear', 'spearAlly', 'Phạm Đức'],
  ['demon', 'demonAlly', 'Kassy']
]);

// Four-way navigation keeps the follower on land and routes across the bridge.
export function companionPath(game, from, to) {
  const cell=20, cols=Math.ceil(WORLD.width/cell), rows=Math.ceil(WORLD.height/cell);
  const point=id=>({x:(id%cols)*cell+10,y:Math.floor(id/cols)*cell+10});
  const start=Math.floor(from.y/cell)*cols+Math.floor(from.x/cell);
  const queue=[start], previous=new Map([[start,null]]);
  for(let i=0;i<queue.length;i++) {
    const id=queue[i],p=i===0?from:point(id);
    if(Math.hypot(p.x-to.x,p.y-to.y)<40 && game.clearShot(p,to)) {
      const path=[{x:to.x,y:to.y}];
      for(let n=id;n!==start;n=previous.get(n)) path.unshift(point(n));
      return path;
    }
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const x=id%cols+dx,y=Math.floor(id/cols)+dy,n=y*cols+x;
      if(x<0 || x>=cols || y<0 || y>=rows || previous.has(n)) continue;
      const q=point(n);
      if(blocked(q.x,q.y) || !game.clearShot(p,q)) continue;
      previous.set(n,id);queue.push(n);
    }
  }
  return [];
}
export function followOwner(game,ally,dt,spacing=48) {
  const p=game.p;
  ally.cooldown=Math.max(0,ally.cooldown-dt);
  ally.repath=Math.max(0,(ally.repath || 0)-dt);
  const distance=Math.hypot(p.x-ally.x,p.y-ally.y);
  ally.walking=false;
  if(distance>spacing) {
    let target=p;
    if(!game.clearShot(ally,p)) {
      if(!ally.repath) {ally.path=companionPath(game,ally,p);ally.repath=.8;}
      while(ally.path?.length && Math.hypot(ally.path[0].x-ally.x,ally.path[0].y-ally.y)<4) ally.path.shift();
      target=ally.path?.[0];
    } else ally.path=[];
    if(target) {
      const dx=target.x-ally.x,dy=target.y-ally.y,n=Math.hypot(dx,dy),step=Math.min(n,(p.horse && p.mounted?245:170)*dt);
      if(n>0) {
        const x=ally.x+dx/n*step,y=ally.y+dy/n*step;
        if(!blocked(x,y) && game.clearShot(ally,{x,y})) {
          ally.x=x;ally.y=y;ally.walking=true;if(dx) ally.facing=dx>0?1:-1;
        } else ally.repath=0;
      }
    }
  }
  return distance;
}
export function updateCompanion(game,dt) {
  const ally=game.companion;
  if(!game.p.companion || !ally) return;
  const distance=followOwner(game,ally,dt);
  // Stay with the owner rather than fighting on the other side of the map.
  if(ally.cooldown>0 || distance>340) return;
  const target=game.enemies.filter(e=>!e.dead && e.hp>0 && Math.hypot(e.x-ally.x,e.y-ally.y)<=260 && game.clearShot(ally,e))
    .sort((a,b)=>Math.hypot(a.x-ally.x,a.y-ally.y)-Math.hypot(b.x-ally.x,b.y-ally.y))[0];
  if(!target) return;
  ally.facing=target.x>=ally.x?1:-1;ally.cooldown=.45;
  target.hp-=12;target.hit=.2;
  game.vfx.push({type:'weapon',weapon:'ak',x:ally.x,y:ally.y,tx:target.x,ty:target.y,facing:ally.facing,start:game.time,duration:.16,radius:260});
  game.effects.push({x:target.x,y:target.y-30,text:'12',color:'#d2ee94',life:.65});
  if(target.hp<=0) game.rewardKill(target);
}

export function updateHealer(game,dt,maxHealth) {
  const ally=game.healer,p=game.p;
  if(!p.healer || !ally) return;
  const distance=followOwner(game,ally,dt,72);
  if(ally.cooldown>0 || distance>180 || p.hp<=0 || p.hp>=maxHealth || !game.clearShot(ally,p)) return;
  const amount=Math.min(25,maxHealth-p.hp);
  p.hp+=amount;ally.cooldown=3;
  ally.facing=p.x>=ally.x?1:-1;
  game.vfx.push({type:'heal',x:ally.x,y:ally.y,tx:p.x,ty:p.y,start:game.time,duration:.9});
  game.effects.push({x:p.x,y:p.y-38,text:`+${amount} HP`,color:'#a8ffbc',life:1});
}

export function updateSamuraiAlly(game, dt) {
  const ally = game.samuraiAlly;
  if (!game.p.samuraiAlly || !ally) return;
  const distance = followOwner(game, ally, dt, 56);
  if (ally.cooldown > 0 || distance > 340) return;
  const target = game.enemies.filter(e => !e.dead && e.hp > 0 && Math.hypot(e.x - ally.x, e.y - ally.y) <= 200 && game.clearShot(ally, e))
    .sort((a, b) => Math.hypot(a.x - ally.x, a.y - ally.y) - Math.hypot(b.x - ally.x, b.y - ally.y))[0];
  if (!target) return;
  ally.facing = target.x >= ally.x ? 1 : -1;
  ally.cooldown = .55;
  target.hp -= 28;
  target.hit = .2;
  game.vfx.push({ type: 'weapon', weapon: 'sword', x: ally.x, y: ally.y, tx: target.x, ty: target.y, facing: ally.facing, start: game.time, duration: .2, radius: 200 });
  game.effects.push({ x: target.x, y: target.y - 30, text: '28', color: '#ffb8d2', life: .65 });
  if (target.hp <= 0) game.rewardKill(target);
}

export function updateSpearAlly(game, dt) {
  const ally = game.spearAlly;
  if (!game.p.spearAlly || !ally) return;
  const distance = followOwner(game, ally, dt, 52);
  if (ally.cooldown > 0 || distance > 320) return;
  const target = game.enemies.filter(e => !e.dead && e.hp > 0 && Math.hypot(e.x - ally.x, e.y - ally.y) <= 170 && game.clearShot(ally, e))
    .sort((a, b) => Math.hypot(a.x - ally.x, a.y - ally.y) - Math.hypot(b.x - ally.x, b.y - ally.y))[0];
  if (!target) return;
  ally.facing = target.x >= ally.x ? 1 : -1;
  ally.cooldown = .65;
  target.hp -= 30;
  target.hit = .2;
  game.vfx.push({ type: 'weapon', weapon: 'spear', x: ally.x, y: ally.y, tx: target.x, ty: target.y, facing: ally.facing, start: game.time, duration: .22, radius: 170 });
  game.effects.push({ x: target.x, y: target.y - 30, text: '30', color: '#8ad4ff', life: .65 });
  if (target.hp <= 0) game.rewardKill(target);
}

export function updateDemonAlly(game, dt) {
  const ally = game.demonAlly;
  if (!game.p.demonAlly || !ally) return;
  const distance = followOwner(game, ally, dt, 62);
  if (ally.cooldown > 0 || distance > 340) return;
  const target = game.enemies.filter(e => !e.dead && e.hp > 0 && Math.hypot(e.x - ally.x, e.y - ally.y) <= 250 && game.clearShot(ally, e))
    .sort((a, b) => Math.hypot(a.x - ally.x, a.y - ally.y) - Math.hypot(b.x - ally.x, b.y - ally.y))[0];
  if (!target) return;
  ally.facing = target.x >= ally.x ? 1 : -1;
  ally.cooldown = .6;
  target.hp -= 38;
  target.hit = .2;
  game.vfx.push({ type: 'hellfire', x: ally.x, y: ally.y - 18, tx: target.x, ty: target.y - 16, start: game.time, duration: .25 });
  game.effects.push({ x: target.x, y: target.y - 32, text: '38', color: '#ff7038', life: .7 });
  if (target.hp <= 0) game.rewardKill(target);
}

export function updateRiflewoman(game,dt) {
 const ally=game.rifleAlly;if(!game.p.rifleAlly || !ally)return;
 const distance=followOwner(game,ally,dt,88);
 if(ally.cooldown>0 || distance>400)return;
 const target=game.enemies.filter(e=>!e.dead && e.hp>0 && Math.hypot(e.x-ally.x,e.y-ally.y)<=420 && game.clearShot(ally,e)).sort((a,b)=>Math.hypot(a.x-ally.x,a.y-ally.y)-Math.hypot(b.x-ally.x,b.y-ally.y))[0];
 if(!target)return;
 ally.facing=target.x>=ally.x?1:-1;ally.cooldown=1.4;target.hp-=42;target.hit=.2;
 game.vfx.push({type:'weapon',weapon:'ak',x:ally.x,y:ally.y,tx:target.x,ty:target.y,facing:ally.facing,start:game.time,duration:.18,radius:420});
 game.effects.push({x:target.x,y:target.y-30,text:'42',color:'#bcecff',life:.7});
 if(target.hp<=0)game.rewardKill(target);
}

export function updateExtraAlly(game, dt) {
  const ally = game.extraAllyObj;
  if (!game.p.extraAlly || !ally) return;
  const distance = followOwner(game, ally, dt, 66);
  if (ally.cooldown > 0 || distance > 350) return;
  const target = game.enemies.filter(e => !e.dead && e.hp > 0 && Math.hypot(e.x - ally.x, e.y - ally.y) <= (ally.kind === 'gojo' ? 300 : 230) && game.clearShot(ally, e))
    .sort((a, b) => Math.hypot(a.x - ally.x, a.y - ally.y) - Math.hypot(b.x - ally.x, b.y - ally.y))[0];
  if (!target) return;
  ally.facing = target.x >= ally.x ? 1 : -1;
  const isGojo = ally.kind === 'gojo';
  ally.cooldown = isGojo ? .55 : .42;
  const dmg = isGojo ? 65 : 36;
  target.hp -= dmg;
  target.hit = .2;
  if (isGojo) game.vfx.push({ type: 'nova', x: target.x, y: target.y, start: game.time, duration: .45, radius: 65 });
  game.effects.push({ x: target.x, y: target.y - 30, text: String(dmg), color: isGojo ? '#c69cff' : '#ffe38c', life: .65 });
  if (target.hp <= 0) game.rewardKill(target);
}
