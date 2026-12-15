// Opt-in cloud test: creates one random test account, verifies restart, then removes only that account.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import pg from 'pg';
import { createStore } from '../lib/store.mjs';
import { createGameServer } from '../server.mjs';

const username='smoke_'+randomBytes(6).toString('hex');
const password=randomBytes(24).toString('hex');
let app, accountId, cleanup;
let stage="connect";
async function start() {
  const store=await createStore({...process.env,REQUIRE_DATABASE:'true'});
  app=createGameServer({store,env:{}});
  app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
  return `http://127.0.0.1:${app.server.address().port}`;
}
async function request(origin,path,data,cookie) {
  const response=await fetch(origin+'/api/'+path,{method:data?'POST':'GET',headers:{...(data?{'Content-Type':'application/json'}:{}),...(cookie?{cookie}:{})},body:data?JSON.stringify(data):undefined});
  assert.equal(response.status,200);
  return {data:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};
}
try {
  let origin=await start();
  stage='register';
  const registered=await request(origin,'auth/register',{username,password});
  const session=[...app.sessions.values()].find(s=>s.username===username);
  accountId=session.accountId;
  Object.assign(session.game.p,{gold:123,quest:1,kills:3,weapon:'ak',weapons:['sword','ak','hammerSickle']});
  stage='save';
  await request(origin,'name',{name:'Cloud smoke knight'},registered.cookie);
  await app.close();app=null;
  origin=await start();
  stage='restore after restart';
  const restored=await request(origin,'join',{name:'Must not replace DB name'},registered.cookie);
  assert.equal(restored.data.player.gold,123);
  assert.equal(restored.data.player.weapon,'ak');
  assert.deepEqual(restored.data.player.weapons,['sword','ak','hammerSickle']);
  assert.equal(restored.data.player.kills,3);
  assert.equal(restored.data.player.name,'Cloud smoke knight');
  stage='login';
  const login=await request(origin,'auth/login',{username,password});
  assert.equal(login.data.player.gold,123);
  await request(origin,'auth/logout',{},login.cookie);
  console.log('Cloud smoke passed: Neon account, save, server restart, restore, login and logout.');
} catch (error) {
  console.error(`Cloud smoke failed at ${stage} (${error.code || error.name}). Check database access and server configuration.`);
  process.exitCode=1;
} finally {
  if(app) await app.close().catch(()=>{process.exitCode=1;});
  if(accountId) {
    cleanup=new pg.Pool({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:10000,query_timeout:10000});
    try {await cleanup.query('DELETE FROM aetheria.accounts WHERE id=$1 AND username=$2',[accountId,username]);console.log('Temporary smoke-test account removed.');}
    catch {console.error('Could not remove the temporary smoke-test account.');process.exitCode=1;}
    finally {await cleanup.end();}
  }
}
