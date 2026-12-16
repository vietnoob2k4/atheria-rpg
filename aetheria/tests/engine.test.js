import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, freshPlayer, maxHp, readSave, SAVE_KEY } from '../dist/src/engine.js';
import { blocked } from '../dist/src/world.js';
test('quest can only award once after five kills', () => {
  const g = new Game();
  g.acceptQuest();
  g.acceptQuest();
  assert.equal(g.p.gold, 1000);
  g.p.kills = 5;
  g.acceptQuest();
  assert.equal(g.p.gold, 1080);
  assert.equal(g.p.level, 2);
  assert.equal(g.p.xp, 20);
  g.acceptQuest();
  assert.equal(g.p.gold, 1080);
});
test('combat awards one kill and observes cooldown', () => {
  const g = new Game();g.equipWeapon('sword');
  g.acceptQuest();
  const e = g.enemies[0];
  g.p.x = e.x;
  g.p.y = e.y;
  g.enemies = g.enemies.slice(0, 1);
  g.action('attack');
  const hp = e.hp;
  g.action('attack');
  assert.equal(e.hp, hp);
  g.update(.05);
  g.cool.attack = 0;
  g.action('attack');
  assert.equal(g.p.kills, 1);
  const gold = g.p.gold;
  g.cool.attack = 0;
  g.action('attack');
  assert.equal(g.p.gold, gold);
});
test('level-up carries xp and restores stats', () => {
  const g = new Game();
  g.gainXp(350);
  assert.equal(g.p.level, 3);
  assert.equal(g.p.xp, 50);
  assert.equal(g.p.hp, maxHp(g.p));
});
test('potions cannot be consumed at full health or with empty inventory', () => {
  const g = new Game();
  g.action('potion');
  assert.equal(g.p.potions, 5);
  g.p.hp = 1;
  g.action('potion');
  assert.equal(g.p.hp, 81);
  assert.equal(g.p.potions, 4);
  g.cool.potion = 0;
  g.p.potions = 0;
  g.action('potion');
  assert.equal(g.p.hp, 81);
});
test('save roundtrip, corruption and unsafe coordinates', () => {
  const map = new Map(),
    storage = {
      getItem: k => map.get(k),
      setItem: (k, v) => map.set(k, v)
    };
  const g = new Game();
  g.p.name = 'Minh';
  g.p.gold = 80;
  g.save(storage);
  assert.equal(readSave(storage).name, 'Minh');
  assert.equal(readSave(storage).gold, 80);
  storage.setItem(SAVE_KEY, 'broken');
  assert.deepEqual(readSave(storage), freshPlayer());
  storage.setItem(SAVE_KEY, JSON.stringify({
    version: 1,
    player: {
      x: -100,
      y: 1,
      level: 0
    }
  }));
  assert.equal(readSave(storage).x, freshPlayer().x);
});
test('river blocks passage except bridge and limits movement', () => {
  assert.ok(blocked(0, 0));
  assert.ok(blocked(785 + Math.sin(100 / 180) * 36, 100));
  assert.equal(blocked(785 + Math.sin(510 / 180) * 36, 510), false);
});
test('skill costs and cooldown prevent repeated casting', () => {
  const g = new Game();
  g.action('whirl');
  assert.equal(g.p.mp, 42);
  g.action('whirl');
  assert.equal(g.p.mp, 42);
  g.p.mp = 0;
  g.action('dash');
  assert.equal(g.cool.dash, 0);
});

test('elemental spells enforce mana, cooldown, pause and known actions', () => {
  for (const [id, cost] of [['flame', 16], ['frost', 20], ['thunder', 24], ['nova', 40]]) {
    const g = new Game();
    g.enemies = [];
    g.p.mp = cost - 1;
    g.action(id);
    assert.equal(g.cool[id], 0);
    assert.equal(g.vfx.length, 0);
    g.p.mp = 60;
    g.paused = true;
    g.action(id);
    assert.equal(g.p.mp, 60);
    g.paused = false;
    g.action(id);
    assert.equal(g.p.mp, 60 - cost);
    assert.ok(g.cool[id] > 0);
    assert.equal(g.vfx.length, 1);
    g.action(id);
    assert.equal(g.p.mp, 60 - cost);
    for (let i = 0; i < 40; i++) g.update(.05);
    assert.equal(g.vfx.length, 0);
  }
  const g = new Game();
  g.action('unknown');
  assert.equal(g.cool.attack, 0);
});

function spellArena(points) {
  const g = new Game();
  g.p.x = 1000; g.p.y = 520;
  g.enemies = points.map(([dx, dy], i) => ({...g.enemies[i], x: 1000 + dx, y: 520 + dy, hp: 500, maxHp: 500}));
  return g;
}
test('flame follows facing and excludes monsters outside its blast', () => {
  for (const facing of [-1, 1]) {
    const g = spellArena([[100 * facing, 0], [-100 * facing, 0], [180 * facing, 0]]);
    g.p.facing = facing;
    g.action('flame');
    assert.ok(g.enemies[0].hp < 500);
    assert.equal(g.enemies[1].hp, 500);
    assert.equal(g.enemies[2].hp, 500);
    assert.equal(g.vfx[0].x, 1000 + 90 * facing);
  }
});
test('thunder selects nearest living enemy in range and splashes nearby enemies', () => {
  const g = spellArena([[150, 0], [200, 0], [-200, 0], [241, 0], [0, 0]]);
  g.enemies[4].dead = 12;
  g.action('thunder');
  assert.equal(g.vfx[0].x, 1150);
  assert.ok(g.enemies[0].hp < 500);
  assert.ok(g.enemies[1].hp < 500);
  assert.equal(g.enemies[2].hp, 500);
  assert.equal(g.enemies[3].hp, 500);
  assert.equal(g.enemies[4].hp, 500);
});
test('frost slow expires and reduces AI movement; nova respects radius', () => {
  const frozen = spellArena([[90, 0], [131, 0]]);
  const normal = spellArena([[90, 0]]);
  frozen.action('frost');
  assert.equal(frozen.enemies[0].slow, 3);
  assert.equal(frozen.enemies[1].slow, undefined);
  frozen.updateCombatAI(.05);
  normal.updateCombatAI(.05);
  const frozenStep = Math.abs(frozen.enemies[0].x - 1090);
  const normalStep = Math.abs(normal.enemies[0].x - 1090);
  assert.ok(Math.abs(frozenStep / normalStep - .4) < .001);
  for (let i = 0; i < 65; i++) frozen.updateCombatAI(.05);
  assert.equal(frozen.enemies[0].slow, 0);
  const nova = spellArena([[179, 0], [181, 0]]);
  nova.action('nova');
  assert.ok(nova.enemies[0].hp < 500);
  assert.equal(nova.enemies[1].hp, 500);
});
test('spell kills award gold and quest credit exactly once', () => {
  const g = spellArena([[10, 0]]);
  g.acceptQuest();
  g.enemies[0].hp = 1;
  g.action('nova');
  assert.equal(g.p.gold, 1008);
  assert.equal(g.p.kills, 1);
  g.action('frost');
  assert.equal(g.p.gold, 1008);
  assert.equal(g.p.kills, 1);
});

test('new characters start with 1000 gold while existing balances stay unchanged on reload',()=>{
 assert.equal(freshPlayer().gold,1000);
 assert.equal(readSave({getItem:()=>null}).gold,1000);
 for(const gold of [0,45,9999]) {
   const storage={getItem:()=>JSON.stringify({version:1,player:{...freshPlayer(),gold}})};
   assert.equal(readSave(storage).gold,gold);
 }
});
