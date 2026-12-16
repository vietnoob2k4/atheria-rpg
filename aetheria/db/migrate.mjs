import { createStore } from '../lib/store.mjs';
try {
  const store = await createStore({...process.env, REQUIRE_DATABASE:'true'});
  console.log('Database schema ready.');
  await store.close();
} catch (error) {
  const messages = {
    '42501': 'Database migration requires the schema owner. Run db/schema.sql with the owner connection, including inventory table grants.',
    '28P01': 'Database authentication failed. Check the configured credentials.',
    'ENOTFOUND': 'Database hostname could not be resolved.',
    'ECONNREFUSED': 'Database connection refused.'
  };
  console.error(messages[error.code] || 'Database migration failed. Check DATABASE_URL, TLS and database permissions.');
  process.exitCode = 1;
}
