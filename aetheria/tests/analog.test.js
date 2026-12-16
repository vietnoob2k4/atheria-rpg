import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, freshPlayer } from '../dist/src/engine.js';

test('analog preserves direction and scales movement by stick distance', () => {
  const make = analog => { const g = new Game(freshPlayer()); g.analog = analog; return g; };
  const full = make({x:1,y:0}), half = make({x:.5,y:0});
  const start = full.p.x;
  full.update(.1); half.update(.1);
  assert.ok(full.p.x > start);
  assert.ok(Math.abs((half.p.x-start)*2-(full.p.x-start)) < .001);
  half.analog = null;
  const stopped = half.p.x;
  half.update(.1);
  assert.equal(half.p.x, stopped);
});
