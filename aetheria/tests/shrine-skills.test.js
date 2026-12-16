import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, freshPlayer, SKILLS } from '../dist/src/engine.js';
import { NPCS } from '../dist/src/world.js';

test('attack auto-targets nearest living enemy if no target is locked', () => {
  const g = new Game(freshPlayer());
  g.p.x = 1000; g.p.y = 520;
  g.enemies[0].x = 1045; g.enemies[0].y = 520; g.enemies[0].hp = 100; g.enemies[0].dead = 0;
  assert.equal(g.combatTargetId, null);
  g.action('attack');
  assert.equal(g.combatTargetId, g.enemies[0].id);
  assert.ok(g.enemies[0].hp < 100);
});

test('sakura shrine grants sakuraKatana and unlocks ranged tramKich', () => {
  const g = new Game(freshPlayer());
  const shrine = NPCS.find(n => n.id === 'sakura_shrine');
  g.p.x = shrine.x; g.p.y = shrine.y;
  assert.equal(g.claimShrineSword(), true);
  assert.equal(g.p.weapon, 'sakuraKatana');
  g.p.x = 1000; g.p.y = 520; g.p.facing = 1; g.p.mp = 100;
  g.enemies[0].x = 1280; g.enemies[0].y = 525; g.enemies[0].hp = 500; g.enemies[0].dead = 0;
  g.action('tramKich');
  assert.ok(g.enemies[0].hp < 500);
});

test('each level grants 2 skill points and upgrading increases skill damage', () => {
  const g = new Game(freshPlayer());
  assert.equal(g.skillPoints(), 0);
  g.p.level = 3;
  assert.equal(g.skillPoints(), 4);
  assert.equal(g.upgradeSkill('whirl'), true);
  assert.equal(g.skillPoints(), 3);
  assert.equal(g.p.skillLevels.whirl, 1);

  const base = new Game(freshPlayer());
  base.p.level = 3; base.p.mp = 100; base.p.x = 1000; base.p.y = 520;
  base.enemies[0].x = 1040; base.enemies[0].y = 520; base.enemies[0].hp = 500; base.enemies[0].dead = 0;
  base.action('whirl');
  const dmgBase = 500 - base.enemies[0].hp;

  g.p.mp = 100; g.p.x = 1000; g.p.y = 520;
  g.enemies[0].x = 1040; g.enemies[0].y = 520; g.enemies[0].hp = 500; g.enemies[0].dead = 0;
  g.action('whirl');
  const dmgUp = 500 - g.enemies[0].hp;
  assert.equal(dmgUp - dmgBase, 12);
});
