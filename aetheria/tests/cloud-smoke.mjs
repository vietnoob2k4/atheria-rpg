// Opt-in cloud test: creates one random test account, verifies restart, then removes only that account.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import pg from 'pg';
import { WebSocket } from 'ws';
import { createStore } from '../lib/store.mjs';
import { createGameServer } from '../server.mjs';

const username='smoke_'+randomBytes(6).toString('hex');
const password=randomBytes(24).toString('hex');
let app, accountId, cleanup;
const created=[], sockets=[];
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
  assert.equal(registered.data.player.gold,1000);
  const session=[...app.sessions.values()].find(s=>s.username===username);
  accountId=session.accountId;
  created.push({id:accountId,username});
  stage='two real online accounts';
  const friendName='smoke_'+randomBytes(6).toString('hex');
  const friend=await request(origin,'auth/register',{username:friendName,password:randomBytes(24).toString('hex')});
  created.push({id:[...app.sessions.values()].find(s=>s.username===friendName).accountId,username:friendName});
  const messages=[];
  for(const [cookie,observe] of [[registered.cookie,false],[friend.cookie,true]]) {
    const ws=new WebSocket(origin.replace('http:','ws:')+'/ws',{headers:{Origin:origin,Cookie:cookie}});
    sockets.push(ws);ws.on('error',()=>{});
    if(observe) ws.on('message',raw=>messages.push(JSON.parse(raw.toString())));
    await once(ws,'open');
  }
  sockets[0].send(JSON.stringify({type:'chat',id:1,text:'cloud-room-proof'}));
  const deadline=Date.now()+5000;
  while(!messages.some(m=>m.state?.events?.some(e=>e.text.includes('cloud-room-proof'))) && Date.now()<deadline) await new Promise(resolve=>setTimeout(resolve,50));
  assert.ok(messages.some(m=>m.state?.events?.some(e=>e.text.includes('cloud-room-proof'))));
  assert.ok(messages.some(m=>m.state?.players?.some(p=>p.name===username)));
  Object.assign(session.game.p,{gold:123,quest:1,kills:3,weapon:'ak',weapons:['sword','ak','hammerSickle'],companion:true,healer:true,pets:['wolf','sprite','drake'],pet:'drake'});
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
  assert.deepEqual(restored.data.player.pets,['wolf','sprite','drake']);assert.equal(restored.data.player.pet,'drake');
  assert.ok(restored.data.petFollowers.some(p=>p.kind==='drake'));
  assert.equal(restored.data.player.companion,true);assert.equal(restored.data.player.healer,true);
  assert.equal(restored.data.player.name,'Cloud smoke knight');
  stage='login';
  const login=await request(origin,'auth/login',{username,password});
  assert.equal(login.data.player.gold,123);
  stage='change password';
  const updatedPassword=randomBytes(24).toString('hex');
  await request(origin,'auth/password',{currentPassword:password,newPassword:updatedPassword},login.cookie);
  const rejected=await fetch(origin+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password})});
  assert.equal(rejected.status,401);
  const updated=await request(origin,'auth/login',{username,password:updatedPassword});
  assert.equal(updated.data.player.gold,123);
  await request(origin,'auth/logout',{},updated.cookie);
  console.log('Cloud smoke passed: Neon registration, two-player WebSocket room/chat, save, restart, restore, password change, login and logout.');
} catch (error) {
  console.error(`Cloud smoke failed at ${stage} (${error.code || error.name}). Check database access and server configuration.`);
  process.exitCode=1;
} finally {
  if(app) await app.close().catch(()=>{process.exitCode=1;});
  for(const socket of sockets) socket.terminate();
  if(created.length) {
    cleanup=new pg.Pool({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:10000,query_timeout:10000});
    try {
      for(const account of created) await cleanup.query('DELETE FROM aetheria.accounts WHERE id=$1 AND username=$2',[account.id,account.username]);
      console.log('Temporary smoke-test accounts removed.');
    }
    catch {console.error('Could not remove the temporary smoke-test accounts.');process.exitCode=1;}
    finally {await cleanup.end();}
  }
}
