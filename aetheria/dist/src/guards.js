import { blocked } from './world.js';

// Town guards never leave the western bank; they patrol fixed routes and attack monsters they see.
export const GUARD_ZONE = Object.freeze({ x1: 60, x2: 735, y1: 215, y2: 810 });
export const GUARD_SIGHT = 260;
const ROUTES = [
  [[470, 470], [570, 470], [570, 590], [470, 590]],
  [[330, 440], [420, 520], [330, 560], [250, 520]],
  [[600, 430], [700, 500], [700, 540], [610, 600]],
  [[300, 720], [420, 790], [560, 790], [440, 700]]
];
export function makeGuards() {
  return ROUTES.map((route, i) => ({
    id: i, name: 'Vệ binh', x: route[0][0], y: route[0][1], facing: 1, walking: false, attacking: 0,
    cooldown: 0, wait: 0, stop: 0, route
  }));
}
export const inGuardZone = (x, y) => x >= GUARD_ZONE.x1 && x <= GUARD_ZONE.x2 && y >= GUARD_ZONE.y1 && y <= GUARD_ZONE.y2;
function step(g, tx, ty, speed, dt) {
  const dx = tx - g.x, dy = ty - g.y, n = Math.hypot(dx, dy);
  if (n < 1) return n;
  const k = Math.min(n, speed * dt) / n, x = g.x + dx * k, y = g.y + dy * k;
  let moved = false;
  if (inGuardZone(x, g.y) && !blocked(x, g.y)) { g.x = x; moved = true; }
  if (inGuardZone(g.x, y) && !blocked(g.x, y)) { g.y = y; moved = true; }
  if (moved) { g.walking = true; if (Math.abs(dx) > 1) g.facing = dx > 0 ? 1 : -1; }
  return n;
}
export function updateGuards(guards, enemies, dt) {
  for (const g of guards) {
    g.cooldown = Math.max(0, g.cooldown - dt);
    g.attacking = Math.max(0, g.attacking - dt);
    g.walking = false;
    let target = null, best = GUARD_SIGHT;
    for (const e of enemies) {
      if (e.dead || e.hp <= 0 || !inGuardZone(e.x, e.y)) continue;
      const d = Math.hypot(e.x - g.x, e.y - g.y);
      if (d < best) { best = d; target = e; }
    }
    if (target) {
      g.stop = 0;
      if (best > 30) step(g, target.x, target.y, 120, dt);
      else {
        g.facing = target.x >= g.x ? 1 : -1;
        if (g.cooldown <= 0) {
          g.cooldown = .7;
          g.attacking = .25;
          target.hp -= 24;
          target.hit = .2;
          if (target.hp <= 0) { target.hp = 0; target.dead = target.raider ? 45 : 12; target.guardKill = true; }
        }
      }
      continue;
    }
    if (g.wait > 0) { g.wait -= dt; continue; }
    const [tx, ty] = g.route[g.stop % g.route.length];
    const dist = step(g, tx, ty, 48, dt);
    if (dist < 6 || !g.walking) { g.stop = (g.stop + 1) % g.route.length; g.wait = dist < 6 ? 1.2 : 0; }
  }
}
