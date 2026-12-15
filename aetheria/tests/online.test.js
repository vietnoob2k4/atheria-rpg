import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { WebSocket } from 'ws';
import { PGlite } from '@electric-sql/pglite';
import { createGameServer } from '../server.mjs';
import { PostgresStore, createStore, credentials, tokenHash } from '../lib/store.mjs';

async function request(origin,path,data,cookie,headers={}) {
  const response=await fetch(origin+'/api/'+path,{method:data?'POST':'GET',headers:{...(data?{'Content-Type':'application/json'}:{}),...(cookie?{cookie}:{}),...headers},body:data?JSON.stringify(data):undefined});
  return {status:response.status,data:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0],raw:response};
}
async function start(store) {
  const app=createGameServer({store,env:{}});
  app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
  return {...app,origin:`http://127.0.0.1:${app.server.address().port}`};
}
async function connect(origin,cookie) {
  const ws=new WebSocket(origin.replace('http:','ws:')+'/ws',{headers:{Origin:origin,Cookie:cookie}});
  const queue=[],waiters=[];
  ws.on('message',raw=>{
    const data=JSON.parse(raw);
    const index=waiters.findIndex(w=>w.predicate(data));
    if(index>=0) {const [w]=waiters.splice(index,1);clearTimeout(w.timer);w.resolve(data);}
    else {queue.push(data);if(queue.length>100) queue.shift();}
  });
  ws.on('error',()=>{});
  await once(ws,'open');
  const next=(predicate)=>{
    const index=queue.findIndex(predicate);
    if(index>=0) return Promise.resolve(queue.splice(index,1)[0]);
    return new Promise((resolve,reject)=>{
      const w={predicate,resolve};
      w.timer=setTimeout(()=>{const i=waiters.indexOf(w);if(i>=0) waiters.splice(i,1);reject(Error('WebSocket message timeout'));},5000);
      waiters.push(w);
    });
  };
  return {ws,next,send:data=>ws.send(JSON.stringify(data))};
}
async function rejectedSocket(origin,cookie,foreignOrigin=origin) {
  return new Promise((resolve,reject)=>{
    const ws=new WebSocket(origin.replace('http:','ws:')+'/ws',{headers:{Origin:foreignOrigin,...(cookie?{Cookie:cookie}:{})}});
    ws.on('unexpected-response',(_req,res)=>{resolve(res.statusCode);res.resume();ws.terminate();});
    ws.on('error',()=>{});ws.on('open',()=>{ws.terminate();reject(Error('Unexpected accepted socket'));});
  });
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));

test('WebSocket pushes states, shares spells/chat, rejects forgery and expires stuck input', async()=>{
  const store=await createStore({});const app=await start(store);
  try {
    const a=await request(app.origin,'join',{name:'A'}), b=await request(app.origin,'join',{name:'B'});
    const first=await connect(app.origin,a.cookie),second=await connect(app.origin,b.cookie);
    const initial=await first.next(m=>m.type==='state');
    assert.ok(initial.state.players.some(p=>p.name==='B'));
    const publicId=initial.state.players.find(p=>p.name==='B').id;
    assert.notEqual(publicId,b.cookie.split('=')[1].slice(0,16),'public identity must not contain the session token');
    await first.next(m=>m.type==='state' && m.state.time>initial.state.time);
    first.send({type:'input',keys:['d'],cancel:true,player:{gold:999999,hp:999999}});
    const moved=await first.next(m=>m.type==='state' && m.state.player.x>initial.state.player.x+2);
    assert.equal(moved.state.player.gold,0);assert.equal(moved.state.player.hp,120);
    await sleep(550);
    const stopped=await request(app.origin,'state',null,a.cookie);
    await sleep(150);
    const still=await request(app.origin,'state',null,a.cookie);
    assert.equal(still.data.player.x,stopped.data.player.x);
    first.send({type:'action',action:'nova',id:1});
    const ack=await first.next(m=>m.type==='ack' && m.id===1);
    assert.ok(ack.state.player.mp>=20 && ack.state.player.mp<22);
    const effect=await second.next(m=>m.type==='state' && m.state.vfx.some(v=>v.type==='nova'));
    assert.ok(effect.state.vfx.length>0);
    first.send({type:'chat',text:'Xin chào realtime',id:2});
    await first.next(m=>m.type==='ack' && m.id===2);
    await second.next(m=>m.type==='state' && m.state.events.some(e=>e.text.includes('Xin chào realtime')));
    assert.equal(await rejectedSocket(app.origin,null),401);
    assert.equal(await rejectedSocket(app.origin,a.cookie,'https://evil.invalid'),403);
    assert.equal((await request(app.origin,'action',{action:'attack'},a.cookie,{Origin:'https://evil.invalid'})).status,403);
    const oldClosed=once(first.ws,'close');
    const replacement=await connect(app.origin,a.cookie);
    assert.equal((await oldClosed)[0],4001);
    await replacement.next(m=>m.type==='state');
  } finally {await app.close();}
});

test('PostgreSQL accounts survive server restart, rotate sessions, and reject stale writes', async()=>{
  const db=new PGlite();
  const pool={query:(sql,params)=>params?db.query(sql,params):sql.includes(';')?db.exec(sql).then(r=>r.at(-1)):db.query(sql),end:async()=>{}};
  const store=new PostgresStore(pool);await store.init();
  let app=await start(store);
  try {
    const registered=await request(app.origin,'auth/register',{username:'Knight_Test',password:'test-password-123'});
    assert.equal(registered.status,200);
    assert.match(registered.raw.headers.get('set-cookie'),/HttpOnly; SameSite=Strict/);
    assert.equal(registered.data.account.username,'knight_test');
    const savedRow=(await pool.query('SELECT * FROM aetheria.accounts')).rows[0];
    assert.notEqual(savedRow.password_hash,'test-password-123');
    assert.equal(savedRow.session_hash,tokenHash(registered.cookie.split('=')[1]));
    assert.equal((await request(app.origin,'auth/register',{username:'KNIGHT_TEST',password:'test-password-123'})).status,409);
    assert.equal((await request(app.origin,'auth/login',{username:'Knight_Test',password:'wrong-password'})).status,401);
    const live=[...app.sessions.values()][0];
    Object.assign(live.game.p,{gold:77,xp:13,hp:92,mp:12,quest:1,kills:3,weapon:1});
    const client=await connect(app.origin,registered.cookie);
    client.send({type:'name',name:'Hiệp sĩ bền vững',id:7});
    await client.next(m=>m.type==='ack' && m.id===7);
    const realSave=store.saveCharacter.bind(store);
    store.saveCharacter=async()=>{throw Error('Temporary database outage');};
    client.send({type:'name',name:'Đợi lưu DB',id:8});
    await client.next(m=>m.type==='error' && m.id===8);
    const outage=await request(app.origin,'state',null,registered.cookie);
    assert.equal(outage.data.persistence.error,true);
    store.saveCharacter=realSave;
    client.send({type:'name',name:'Hiệp sĩ bền vững',id:9});
    const recovered=await client.next(m=>m.type==='ack' && m.id===9);
    assert.equal(recovered.state.persistence.error,false);
    const row=(await pool.query('SELECT * FROM aetheria.accounts')).rows[0];
    assert.equal(row.character.gold,77);assert.equal(row.character.kills,3);assert.equal(row.character.name,'Hiệp sĩ bền vững');
    await assert.rejects(()=>store.saveCharacter(row.id,{gold:999999},0),{status:409});
    await app.close();
    app=await start(new PostgresStore(pool));
    const restored=await request(app.origin,'join',{name:'Cannot overwrite'},registered.cookie);
    assert.equal(restored.data.player.gold,77);assert.equal(restored.data.player.weapon,1);
    assert.equal(restored.data.player.quest,1);assert.equal(restored.data.player.name,'Hiệp sĩ bền vững');
    assert.equal(restored.data.player.hp,92);
    assert.ok(restored.data.player.mp>=12 && restored.data.player.mp<16);
    const login=await request(app.origin,'auth/login',{username:'knight_test',password:'test-password-123'});
    assert.equal(login.status,200);assert.notEqual(login.cookie,registered.cookie);
    assert.equal((await request(app.origin,'state',null,registered.cookie)).status,401);
    assert.equal(login.data.player.gold,77);
    const logout=await request(app.origin,'auth/logout',{},login.cookie);
    assert.equal(logout.status,200);
    assert.equal((await request(app.origin,'state',null,login.cookie)).status,401);
    const again=await request(app.origin,'auth/login',{username:'knight_test',password:'test-password-123'});
    assert.equal(again.data.player.gold,77);
    assert.equal((await request(app.origin,'auth/register',{username:'bad name',password:'short'})).status,400);
  } finally {await app.close();await db.close();}
});

test('production refuses volatile fallback and validates credentials',async()=>{
  await assert.rejects(()=>createStore({NODE_ENV:'production'}));
  await assert.rejects(()=>createStore({REQUIRE_DATABASE:'true'}));
  assert.throws(()=>credentials('abc','short'),{status:400});
  assert.throws(()=>credentials('abc','x'.repeat(129)),{status:400});
  assert.equal(credentials('Knight_1','test-password-123'),'knight_1');
});
