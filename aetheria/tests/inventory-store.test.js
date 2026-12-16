import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { PostgresStore } from '../lib/store.mjs';

test('inventories are isolated, restored, and unchanged on stale saves', async () => {
  const db = new PGlite();
  const pool = { query: (sql, params) => params ? db.query(sql, params) : sql.includes(';') ? db.exec(sql).then(r => r.at(-1)) : db.query(sql) };
  try {
    const store = new PostgresStore(pool);
    await store.init();
    const a = await store.register('inventory_a', 'password-test-123');
    const b = await store.register('inventory_b', 'password-test-123');
    await store.issueSession(a.id, 'inventory-token');
    await store.saveCharacter(a.id, {...a.character, potions: 17, weapons: ['sword', 'ak'], weapon: 'ak', gear:['plate','ironHelm'],equippedGear:{armor:'plate',helmet:'ironHelm',cape:null,boots:null},armor:3}, 0);
    await assert.rejects(store.saveCharacter(a.id, {...a.character, potions: 999}, 0), {status: 409});
    const restored = await store.getSession('inventory-token');
    assert.equal(restored.character.potions, 17);
    assert.equal(restored.character.weapon, 'ak');
    assert.deepEqual(restored.character.gear,['plate','ironHelm']);
    assert.equal(restored.character.equippedGear.helmet,'ironHelm');
    const rows = (await db.query('SELECT account_id,items FROM aetheria.account_inventory')).rows;
    assert.equal(rows.find(r => r.account_id === a.id).items.potions, 17);
    assert.equal(rows.find(r=>r.account_id===a.id).items.equippedGear.armor,'plate');
    assert.equal(rows.find(r => r.account_id === b.id).items.potions, 5);
    await store.init();
    assert.equal((await store.getSession('inventory-token')).character.potions, 17);
  } finally { await db.close(); }
});

test('migration backfills legacy inventories and is repeatable', async () => {
  const db = new PGlite();
  try {
    const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');
    await db.exec(schema.split('-- One private inventory')[0]);
    const id = '00000000-0000-0000-0000-000000000001';
    await db.query('INSERT INTO aetheria.accounts(id,username,password_hash,character) VALUES ($1,$2,$3,$4)',
      [id,'legacy','unused',JSON.stringify({weapons:['sword','ak'],weapon:'ak',potions:12})]);
    await db.exec(schema);
    const items = (await db.query('SELECT items FROM aetheria.account_inventory WHERE account_id=$1',[id])).rows[0].items;
    assert.equal(items.potions,12);
    assert.equal(items.weapon,'ak');
    await db.query("UPDATE aetheria.account_inventory SET items=items || '{\"potions\":7}'::jsonb WHERE account_id=$1",[id]);
    await db.exec(schema);
    assert.equal((await db.query('SELECT items FROM aetheria.account_inventory WHERE account_id=$1',[id])).rows[0].items.potions,7);
  } finally { await db.close(); }
});
