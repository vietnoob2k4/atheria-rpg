import test from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { createGameServer } from '../server.mjs';
import { ARENA, arenaBlocked } from '../dist/src/world.js';
import { Game, freshPlayer } from '../dist/src/engine.js';

test('arena bounds and pvpStrike work in arena scene only', () => {
  assert.equal(arenaBlocked(ARENA.spawnA.x, ARENA.spawnA.y), false);
  assert.equal(arenaBlocked(10, 10), true);
  const a = new Game(freshPlayer()), b = new Game(freshPlayer());
  assert.equal(a.pvpStrike('attack', b), false);
  a.p.scene = 'arena'; b.p.scene = 'arena';
  a.p.x = 300; a.p.y = 260; b.p.x = 340; b.p.y = 260;
  const hp0 = b.p.hp;
  assert.equal(a.pvpStrike('attack', b), true);
  assert.ok(b.p.hp < hp0);
});

test('online duel invite, acceptance, arena combat and return to world', async () => {
  const app = createGameServer({ store: { persistent: false, async init() {}, async close() {}, async health() {} }, env: {} });
  await new Promise(r => app.server.listen(0, '127.0.0.1', r));
  const port = app.server.address().port;
  const join = async name => {
    const res = await fetch(`http://127.0.0.1:${port}/api/join`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name })
    });
    const cookie = res.headers.get('set-cookie').split(';')[0];
    const data = await res.json();
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`, { headers: { Cookie: cookie } });
    const msgs = [];
    ws.on('message', raw => msgs.push(JSON.parse(raw.toString())));
    await new Promise(r => ws.once('open', r));
    const waitFor = async pred => {
      for (let i = 0; i < 60; i++) {
        const hit = msgs.find(pred);
        if (hit) return hit;
        await new Promise(r => setTimeout(r, 30));
      }
      throw Error('timeout');
    };
    await waitFor(m => m.type === 'state');
    return { ws, msgs, waitFor, send: (action, extra = {}) => ws.send(JSON.stringify({ type: 'action', action, id: Math.random(), ...extra })), data };
  };
  try {
    const a = await join('Alice'), b = await join('Bob');
    const seenB = await a.waitFor(m => m.type === 'state' && m.state.players?.length > 0);
    const bState = seenB.state.players[0];
    a.send('duel-invite', { targetId: bState.id });
    const inviteMsg = await b.waitFor(m => m.type === 'state' && m.state.events?.some(e => e.type === 'duel-invite'));
    const inv = JSON.parse(inviteMsg.state.events.find(e => e.type === 'duel-invite').text);
    assert.equal(inv.fromName, 'Alice');

    b.send('duel-respond', { fromId: inv.fromId, accept: true });
    const inArena = await a.waitFor(m => m.type === 'state' && m.state.player.scene === 'arena');
    assert.equal(inArena.state.player.x, ARENA.spawnA.x);

    // Move close and finish duel
    const sessA = [...app.sessions.values()].find(s => s.game.p.name === 'Alice');
    const sessB = [...app.sessions.values()].find(s => s.game.p.name === 'Bob');
    sessA.game.p.x = 300; sessB.game.p.x = 320; sessB.game.p.hp = 5;
    a.send('attack');
    const won = await a.waitFor(m => m.type === 'state' && m.state.player.scene === 'world' && m.state.player.gold >= 1100);
    assert.equal(won.state.player.scene, 'world');
    assert.equal(sessB.game.p.scene, 'world');
    a.ws.close(); b.ws.close();
  } finally {
    await app.close();
  }
});
