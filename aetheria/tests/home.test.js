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
