import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, freshPlayer, readSave, SAVE_KEY } from '../dist/src/engine.js';
import { HOME, homeBlocked } from '../dist/src/home.js';

test('player can enter and exit their house in the village and save persists scene', () => {
  const g = new Game(freshPlayer());
  g.p.x = HOME.outside.x;
  g.p.y = HOME.outside.y;
  assert.equal(g.changeHome(true), true);
  assert.equal(g.p.scene, 'home');
  assert.equal(homeBlocked(g.p.x, g.p.y), false);

  const store = new Map();
  g.save({ setItem: (k, v) => store.set(k, v) });
  const loaded = readSave({ getItem: k => store.get(k) });
  assert.equal(loaded.scene, 'home');

  g.p.x = HOME.exit.x;
  g.p.y = HOME.exit.y;
  assert.equal(g.changeHome(false), true);
  assert.equal(g.p.scene, 'world');
});

test('house transition requires its door and never allows entry from arena', () => {
  const g=new Game();
  Object.assign(g.p,{x:900,y:900});assert.equal(g.changeHome(true),false);
  Object.assign(g.p,{...HOME.outside,scene:'arena'});assert.equal(g.changeHome(true),false);
  g.p.scene='world';g.keys.add('w');g.target={x:100,y:100};
  assert.equal(g.changeHome(true),true);assert.equal(g.keys.size,0);assert.equal(g.target,null);
  Object.assign(g.p,{x:400,y:300});assert.equal(g.changeHome(false),false);
});

test('home walls and furniture block movement, and outdoor combat cannot target residents', () => {
  const g=new Game();Object.assign(g.p,HOME.outside);g.changeHome(true);
  assert.equal(homeBlocked(20,300),true);assert.equal(homeBlocked(150,180),true);
  const enemy=g.enemies[0];Object.assign(enemy,{x:g.p.x,y:g.p.y,dead:false,hp:100});
  assert.equal(g.selectTarget(enemy.id),false);
  const hp=g.p.hp,enemyHp=enemy.hp;g.action('attack');g.updateCombatAI(.1,[enemy]);
  assert.equal(g.p.hp,hp);assert.equal(enemy.hp,enemyHp);
});
