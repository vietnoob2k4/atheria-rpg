import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, freshPlayer, readSave, SAVE_KEY, dayKey } from '../dist/src/engine.js';
import { NPCS, blocked, makeEnemies } from '../dist/src/world.js';
import { makeGuards, updateGuards, inGuardZone } from '../dist/src/guards.js';

const near = (g, id) => { const n = NPCS.find(x => x.id === id); g.p.x = n.x; g.p.y = n.y + 10; };

test('NPC spots and guard routes are walkable', () => {
  for (const n of NPCS) assert.equal(blocked(n.x, n.y + 10), false, n.id);
  for (const g of makeGuards()) for (const [x, y] of g.route) { assert.equal(blocked(x, y), false, `${g.id}:${x},${y}`); assert.ok(inGuardZone(x, y)); }
});

test('shops need the right NPC, gold and armor order', () => {
  const g = new Game(freshPlayer()); g.p.gold = 2000;
  assert.equal(g.buyItem('mana'), false);
  near(g, 'alchemist'); assert.equal(g.buyItem('mana'), true); assert.equal(g.p.mpPotions, 1); assert.equal(g.p.gold, 1988);
  near(g, 'smith'); assert.equal(g.buyItem('armor2'), false);
  assert.equal(g.buyItem('armor1'), true); assert.equal(g.buyItem('armor1'), false); assert.equal(g.buyItem('armor2'), true);
  assert.equal(g.buyItem('nope'), false);
  g.p.mp = 0; g.action('mana'); assert.equal(g.p.mp, 60); assert.equal(g.p.mpPotions, 0);
});

test('gift is one time and daily reward keeps a streak', () => {
  const g = new Game(freshPlayer()); const now = Date.UTC(2026, 0, 10, 5);
  near(g, 'gifter'); assert.equal(g.claimGift(), true); assert.equal(g.claimGift(), false); assert.equal(g.p.gold, 1050);
  near(g, 'daily');
  assert.equal(g.claimDaily(now), true); assert.equal(g.claimDaily(now), false); assert.equal(g.p.daily.streak, 1);
  assert.equal(g.claimDaily(now + 86400000), true); assert.equal(g.p.daily.streak, 2);
  assert.equal(g.claimDaily(now + 4 * 86400000), true); assert.equal(g.p.daily.streak, 1);
  assert.equal(dayKey(now + 86400000), dayKey(now) + 1);
});

test('new fields survive saving and are sanitized', () => {
  const g = new Game(freshPlayer()); Object.assign(g.p, { armor: 2, gear:['chain'],equippedGear:{armor:'chain',helmet:null,cape:null,boots:null},mpPotions: 3, gift: true, daily: { day: 5, streak: 3 } });
  const store = new Map(); g.save({ setItem: (k, v) => store.set(k, v) });
  const p = readSave({ getItem: k => store.get(k) });
  assert.deepEqual([p.armor, p.mpPotions, p.gift, p.daily], [2, 3, true, { day: 5, streak: 3 }]);
  const bad = readSave({ getItem: () => JSON.stringify({ version: 1, player: { armor: 99, daily: { day: 'x' } } }) });
  assert.equal(bad.armor, 3); assert.deepEqual(bad.daily, { day: 0, streak: 0 });
});

test('guards kill a raider in town and stay inside the zone', () => {
  const guards = makeGuards(), enemies = makeEnemies();
  const raider = enemies.find(e => e.raider); raider.dead = 0; raider.x = 520; raider.y = 520; raider.hp = 85;
  for (let i = 0; i < 400 && !raider.dead; i++) updateGuards(guards, enemies, .05);
  assert.ok(raider.dead > 0);
  const far = enemies[0]; far.x = 1100; far.y = 500; const hp = far.hp;
  for (let i = 0; i < 400; i++) updateGuards(guards, enemies, .05);
  assert.equal(far.hp, hp);
  for (const g of guards) assert.ok(inGuardZone(g.x, g.y));
});

test('raiders reach the plaza and take damage from guards in a full game', () => {
  const g = new Game(freshPlayer()); g.p.x = 100; g.p.y = 300;
  const raider = g.enemies.find(e => e.raider && e.type === 'slime'); raider.dead = .1;
  for (let i = 0; i < 20 * 120 && raider.dead >= 0 && !(raider.hp < raider.maxHp || raider.dead > 1); i++) g.update(.05);
  assert.ok(raider.hp < raider.maxHp || raider.dead > 1, 'guards engaged the raider');
});
