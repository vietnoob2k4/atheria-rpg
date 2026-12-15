import { createStore } from '../lib/store.mjs';
try {
  const store = await createStore({...process.env, REQUIRE_DATABASE:'true'});
  console.log('Database schema ready.');
  await store.close();
} catch {
  console.error('Database migration failed. Check DATABASE_URL, TLS and database permissions.');
  process.exitCode = 1;
}
