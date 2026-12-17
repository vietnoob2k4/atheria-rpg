import { gearDefense } from './equipment.js';
import { attributeBonus } from './attributes.js';
import { OGRE_CAMP, SAMURAI_ARENA, blocked } from './world.js';

function hitPlayer(game, p, rawDamage, color) {
  if (game.invulnerable > 0) return;
  const damage = Math.max(1, rawDamage - gearDefense(p) - attributeBonus(p, 'defense'));
  p.hp -= damage;
  game.invulnerable = .45;
  game.effects.push({ x: p.x, y: p.y - 35, text: `−${damage}`, color, life: .9 });
  if (p.hp <= 0) game.defeatPlayer();
}

export function bossPlan(game, e, dt, p, distance) {
  e.breathCd = Math.max(0, (e.breathCd || 0) - dt);
  e.fire = Math.max(0, (e.fire || 0) - dt);
  const engaged = p.y > 1200 && distance < 520 && p.hp > 0;
  if (!engaged) {
    e.breathWind = 0;
    e.hp = Math.min(e.maxHp, e.hp + 40 * dt);
    return { tx: e.homeX, ty: e.homeY };
  }
  if (e.breathWind > 0) {
    e.breathWind -= dt;
    if (e.breathWind <= 0) {
      e.fire = .7;
      const dx = p.x - e.x, dy = p.y - (e.y - 40);
      const diff = Math.abs(Math.atan2(dy, dx) - e.aim);
      if (Math.hypot(dx, dy) <= 340 && Math.min(diff, Math.PI * 2 - diff) < .32) {
        hitPlayer(game, p, 38, '#ffb36b');
      }
    }
    return { tx: e.x, ty: e.y };
  }
  e.face = p.x >= e.x ? 1 : -1;
  if (e.breathCd <= 0 && distance < 340) {
    e.breathWind = 1.1;
    e.breathCd = 6.5;
    e.aim = Math.atan2(p.y - (e.y - 40), p.x - e.x);
    return { tx: e.x, ty: e.y };
  }
  return distance > 60 ? { tx: p.x, ty: p.y } : { tx: e.x, ty: e.y };
}

export function ogreImpact(game, e) {
  if (Math.hypot(game.p.x - e.slamX, game.p.y - e.slamY) <= 125) {
    hitPlayer(game, game.p, 42, '#ffb36b');
  }
}

export function ogrePlan(game, e, dt, p, distance) {
  e.slamPulse = false;
  e.slamBurst = Math.max(0, (e.slamBurst || 0) - dt);
  e.slamCd = Math.max(0, (e.slamCd || 0) - dt);
  if (Math.hypot(p.x - OGRE_CAMP.x, p.y - OGRE_CAMP.y) > 380 || distance > 440) {
    e.returning = true; e.slamWind = 0; e.slamCd = Math.max(e.slamCd, 2);
    e.hp = Math.min(e.maxHp, e.hp + 30 * dt);
    return { tx: e.homeX, ty: e.homeY };
  }
  e.returning = false; e.face = p.x >= e.x ? 1 : -1;
  if (e.slamWind > 0) {
    e.slamWind = Math.max(0, e.slamWind - dt);
    if (e.slamWind === 0) { e.slamBurst = .65; e.slamPulse = true; ogreImpact(game, e); }
    return { tx: e.x, ty: e.y };
  }
  if (e.slamCd <= 0 && distance < 190) {
    e.slamWind = 1.2; e.slamCd = 7; e.slamX = e.x; e.slamY = e.y;
    return { tx: e.x, ty: e.y };
  }
  return distance > 50 ? { tx: p.x, ty: p.y } : { tx: e.x, ty: e.y };
}

export function samuraiPlan(game, e, dt, p, distance) {
  e.slashCd = Math.max(0, (e.slashCd || 0) - dt);
  e.slashBurst = Math.max(0, (e.slashBurst || 0) - dt);
  e.dashCd = Math.max(0, (e.dashCd || 0) - dt);
  const engaged = Math.hypot(p.x - SAMURAI_ARENA.x, p.y - SAMURAI_ARENA.y) < SAMURAI_ARENA.radius
    && Math.hypot(e.x - e.homeX, e.y - e.homeY) < 420 && distance < 480 && p.hp > 0;
  if (!engaged) {
    e.slashWind = 0; e.slashBurst = 0; e.dashCd = Math.max(e.dashCd, 1);
    e.hp = Math.min(e.maxHp, e.hp + 60 * dt);
    return { tx: e.homeX, ty: e.homeY };
  }
  e.face = p.x >= e.x ? 1 : -1;
  if (e.slashWind > 0) {
    e.slashWind -= dt;
    if (e.slashWind <= 0) {
      e.slashBurst = .6;
      if (distance <= 180) hitPlayer(game, p, 50, '#58f0e6');
    }
    return { tx: e.x, ty: e.y };
  }
  if (e.slashCd <= 0 && distance < 175) {
    e.slashWind = 1.0; e.slashCd = 5.0;
    return { tx: e.x, ty: e.y };
  }
  if (e.dashCd <= 0 && distance > 120 && distance < 340) {
    e.dashCd = 4.2;
    const k = 110 / distance;
    const nx = e.x + (p.x - e.x) * k, ny = e.y + (p.y - e.y) * k;
    if (!blocked(nx, ny)) { e.x = nx; e.y = ny; }
  }
  return distance > 55 ? { tx: p.x, ty: p.y } : { tx: e.x, ty: e.y };
}

export function frostImpact(game,e) {
 if(Math.hypot(game.p.x-e.frostX,game.p.y-e.frostY)<=155) hitPlayer(game,game.p,48,'#9ae4ff');
}
export function frostPlan(game,e,dt,p,distance) {
 e.frostPulse=false;e.frostCd=Math.max(0,(e.frostCd||0)-dt);
 if(distance>460 || Math.hypot(p.x-e.homeX,p.y-e.homeY)>470){e.returning=true;e.frostWind=0;e.hp=Math.min(e.maxHp,e.hp+25*dt);return {tx:e.homeX,ty:e.homeY};}
 e.returning=false;
 if(e.frostWind>0){e.frostWind=Math.max(0,e.frostWind-dt);if(!e.frostWind){e.frostPulse=true;frostImpact(game,e);game.vfx.push({type:'frost',x:e.frostX,y:e.frostY,radius:155,start:game.time,duration:1,color:'#9ae4ff'});}return {tx:e.x,ty:e.y};}
 if(e.frostCd<=0 && distance<240){e.frostWind=1.3;e.frostCd=7;e.frostX=e.x;e.frostY=e.y;return {tx:e.x,ty:e.y};}
 return distance>60?{tx:p.x,ty:p.y}:{tx:e.x,ty:e.y};
}
