import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, freshPlayer } from '../dist/src/engine.js';
import { CAVE, WORLD, blocked, inCave, makeEnemies } from '../dist/src/world.js';
import { companionPath } from '../dist/src/companion.js';

const boss = g => g.enemies.find(e => e.type === 'dragon');

test('dragon cave is reachable by land from the village and the boss stands inside it', () => {
  assert.ok(WORLD.height >= 1500);
  assert.equal(blocked(CAVE.boss.x, CAVE.boss.y), false);
  assert.equal(blocked(300, 1300), true);
  assert.ok(inCave(610, 1100));
  const g = new Game(freshPlayer());
  const path = companionPath(g, { x: WORLD.spawn.x, y: WORLD.spawn.y }, { x: CAVE.boss.x, y: CAVE.boss.y + 60 });
  assert.ok(path.length > 20);
});

test('dragon telegraphs fire, hurts the player and rewards the kill', () => {
  const g = new Game(freshPlayer()); const d = boss(g);
  g.p.x = d.x - 200; g.p.y = d.y; g.p.hp = 500; g.p.level = 20;
  let wind = false, hurt = false;
  for (let i = 0; i < 400; i++) { g.update(.05); wind ||= d.breathWind > 0; hurt ||= g.p.hp < 500; g.p.hp = Math.max(g.p.hp, 1); if (hurt && wind) break; }
  assert.ok(wind && hurt);
  const gold = g.p.gold; d.hp = 1; g.rewardKill(d);
  assert.equal(g.p.gold - gold, 500); assert.equal(d.dead, 180);
});

test('dragon leashes and heals when nobody is in the cave', () => {
  const g = new Game(freshPlayer()); const d = boss(g);
  d.hp = 100; g.p.x = 520; g.p.y = 530;
  for (let i = 0; i < 100; i++) g.update(.05);
  assert.ok(d.hp > 100);
});
