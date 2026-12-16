import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { PostgresStore } from '../lib/store.mjs';

async function makeStore() {
  const db = new PGlite();
  const store = new PostgresStore({ query: (text, params) => params ? db.query(text, params) : db.exec(text), end: () => db.close() });
  await store.init();
  return store;
}

test('friend requests, acceptance, mutual auto-accept, and removal', async () => {
  const store = await makeStore();
  try {
    const alice = await store.register('alice_1', 'password1234');
    const bob = await store.register('bob_2', 'password1234');
    const carol = await store.register('carol_3', 'password1234');

    await assert.rejects(() => store.sendFriendRequest(alice.id, 'alice_1'), /chính mình/);
    await assert.rejects(() => store.sendFriendRequest(alice.id, 'nobody_99'), /Không tìm thấy/);

    const r1 = await store.sendFriendRequest(alice.id, 'bob_2');
    assert.equal(r1.status, 'pending');
    assert.equal((await store.listFriends(alice.id)).outgoing.length, 1);
    assert.equal((await store.listFriends(bob.id)).incoming.length, 1);

    await store.respondFriendRequest(bob.id, alice.id, true);
    assert.equal((await store.listFriends(alice.id)).friends[0].username, 'bob_2');
    assert.equal((await store.listFriends(bob.id)).friends[0].username, 'alice_1');

    // Mutual request auto-accepts.
    await store.sendFriendRequest(alice.id, 'carol_3');
    const r2 = await store.sendFriendRequest(carol.id, 'alice_1');
    assert.equal(r2.status, 'accepted');
    assert.equal((await store.listFriends(alice.id)).friends.length, 2);

    await store.removeFriend(alice.id, bob.id);
    assert.equal((await store.listFriends(alice.id)).friends.length, 1);
    assert.equal((await store.listFriends(bob.id)).friends.length, 0);
  } finally {
    await store.close();
  }
});
