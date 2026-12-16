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
async function start(store,env={}) {
  const app=createGameServer({store,env});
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
    assert.equal(moved.state.player.gold,1000);assert.equal(moved.state.player.hp,120);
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
    const live=app.sessions.get(a.cookie.split('=')[1]);
    Object.assign(live.game.p,{x:280,y:620,gold:500});
    await sleep(90);
    replacement.send({type:'action',action:'equip-weapon',weapon:'ak',id:20});
    const unowned=await replacement.next(m=>m.type==='ack' && m.id===20);
    assert.equal(unowned.state.player.weapon,'unarmed');
    await sleep(90);
    replacement.send({type:'action',action:'buy-weapon',weapon:'ak',price:0,gold:999999,id:21});
    const purchased=await replacement.next(m=>m.type==='ack' && m.id===21);
    assert.equal(purchased.state.player.gold,280);
    assert.ok(purchased.state.player.weapons.includes('ak'));
    assert.equal(purchased.state.player.weapon,'unarmed');
    await sleep(90);
    replacement.send({type:'action',action:'equip-weapon',weapon:'ak',id:22});
    const equipped=await replacement.next(m=>m.type==='ack' && m.id===22);
    assert.equal(equipped.state.player.weapon,'ak');
    await second.next(m=>m.type==='state' && m.state.players.some(p=>p.name==='A' && p.weapon==='ak'));
    live.game.p.mp=60;
    live.game.p.weapons.push('hammerSickle');
    await sleep(90);
    replacement.send({type:'action',action:'radiance',id:23});
    const locked=await replacement.next(m=>m.type==='ack' && m.id===23);
    assert.equal(locked.state.player.mp,60);
    assert.equal(locked.state.cool.radiance,0);
    await sleep(90);
    replacement.send({type:'action',action:'equip-weapon',weapon:'hammerSickle',id:24});
    await replacement.next(m=>m.type==='ack' && m.id===24);
    await sleep(90);
    replacement.send({type:'action',action:'radiance',id:25});
    const radiance=await replacement.next(m=>m.type==='ack' && m.id===25);
    assert.ok(radiance.state.player.mp>=30 && radiance.state.player.mp<32);
    assert.ok(radiance.state.cool.radiance>0);
    const shared=await second.next(m=>m.type==='state' && m.state.vfx.some(v=>v.type==='radiance'));
    assert.equal(shared.state.vfx.find(v=>v.type==='radiance').radius,200);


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
    assert.equal(registered.data.player.gold,1000);
    const savedRow=(await pool.query('SELECT * FROM aetheria.accounts')).rows[0];
    assert.equal(savedRow.character.gold,1000);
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
    assert.equal(restored.data.player.gold,77);assert.equal(restored.data.player.weapon,'ironSword');
    assert.equal(restored.data.player.quest,1);assert.equal(restored.data.player.name,'Hiệp sĩ bền vững');
    assert.equal(restored.data.player.hp,92);
    assert.ok(restored.data.player.mp>=12 && restored.data.player.mp<16);
    const login=await request(app.origin,'auth/login',{username:'knight_test',password:'test-password-123'});
    assert.equal(login.status,200);assert.notEqual(login.cookie,registered.cookie);
    assert.equal((await request(app.origin,'state',null,registered.cookie)).status,401);
    assert.equal(login.data.player.gold,77);
    const equippedSession=[...app.sessions.values()].find(s=>s.username==='knight_test');
    equippedSession.game.p.weapons=['sword','ak','hammerSickle'];
    await request(app.origin,'action',{action:'equip-weapon',weapon:'hammerSickle'},login.cookie);
    await app.close();
    app=await start(new PostgresStore(pool));
    const arsenal=await request(app.origin,'join',{},login.cookie);
    assert.equal(arsenal.data.player.weapon,'hammerSickle');
    assert.deepEqual(arsenal.data.player.weapons,['sword','ak','hammerSickle']);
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


test('development cheat is session-only and production rejects it even with the flag enabled',async()=>{
  for(const [env,allowed] of [
    [{NODE_ENV:'production',DEV_CHEATS:'true'},false],
    [{NODE_ENV:'development',DEV_CHEATS:'false'},false],
    [{NODE_ENV:'development'},true]
  ]) {
    const app=await start(await createStore({}),env);
    try {
      const config=await request(app.origin,'config');assert.equal(config.data.devCheats,allowed);
      const a=await request(app.origin,'join',{name:'Dev A'}),b=await request(app.origin,'join',{name:'Dev B'});
      const result=await request(app.origin,'action',{action:'dev-cheats'},a.cookie);
      assert.equal(result.status,allowed?200:403);
      const self=await request(app.origin,'state',null,a.cookie);
      const other=await request(app.origin,'state',null,b.cookie);
      assert.equal(self.data.devCheats,allowed);assert.equal(other.data.devCheats,false);
      assert.equal(self.data.player.gold,1000);
      if(allowed) {
        const live=app.sessions.get(a.cookie.split('=')[1]);
        Object.assign(live.game.p,{mp:0,gold:0,x:280,y:620});
        const socket=await connect(app.origin,a.cookie);
        await sleep(90);
        socket.send({type:'action',action:'buy-weapon',weapon:'ak',id:80});
        const bought=await socket.next(m=>m.type==='ack' && m.id===80);
        assert.ok(bought.state.player.weapons.includes('ak'));assert.equal(bought.state.player.gold,0);
        await sleep(90);
        socket.send({type:'action',action:'nova',id:81});
        const cast=await socket.next(m=>m.type==='ack' && m.id===81);
        assert.ok(cast.state.cool.nova>0);assert.ok(cast.state.player.mp<5);
        await sleep(90);
        socket.send({type:'action',action:'dev-cheats',id:82});
        const off=await socket.next(m=>m.type==='ack' && m.id===82);
        assert.equal(off.state.devCheats,false);
      }
    } finally {await app.close();}
  }
});

test('server owns hiring and broadcasts each companion to other players',async()=>{
  const app=await start(await createStore({}));
  try {
    const a=await request(app.origin,'join',{name:'Chủ lính'}),b=await request(app.origin,'join',{name:'Người xem'});
    const live=app.sessions.get(a.cookie.split('=')[1]);live.game.p.gold=100;
    await request(app.origin,'action',{action:'hire-companion'},a.cookie);
    assert.equal(live.game.p.companion,false);assert.equal(live.game.p.gold,100);
    await sleep(90);Object.assign(live.game.p,{x:640,y:610});
    const socket=await connect(app.origin,a.cookie);
    socket.send({type:'action',action:'hire-companion',id:301});
    const hired=await socket.next(m=>m.type==='ack' && m.id===301);
    assert.equal(hired.state.player.gold,0);assert.equal(hired.state.player.companion,true);
    assert.equal(hired.state.companions.length,1);assert.equal(hired.state.companions[0].own,true);
    const observer=await request(app.origin,'state',null,b.cookie);
    assert.equal(observer.data.player.companion,false);assert.equal(observer.data.companions[0].own,false);
    assert.equal(observer.data.companions[0].name,'Chủ lính');
    await sleep(90);live.game.p.gold=100;
    await request(app.origin,'action',{action:'hire-companion'},a.cookie);
    assert.equal(live.game.p.gold,100);assert.equal(live.game.companion!==null,true);
  } finally {await app.close();}
});

test('server validates healer hire, heals authoritatively and broadcasts both allies',async()=>{
 const app=await start(await createStore({}));
 try {
   const a=await request(app.origin,'join',{name:'Chủ đồng đội'}),b=await request(app.origin,'join',{name:'Người xem'});
   const live=app.sessions.get(a.cookie.split('=')[1]);live.game.p.gold=100;
   await request(app.origin,'action',{action:'hire-healer'},a.cookie);
   assert.equal(live.game.p.healer,false);assert.equal(live.game.p.gold,100);
   Object.assign(live.game.p,{x:640,y:610});live.game.hireCompanion();
   Object.assign(live.game.p,{x:520,y:710,gold:100,hp:40});await sleep(90);
   const socket=await connect(app.origin,a.cookie);socket.send({type:'action',action:'hire-healer',id:401});
   const hired=await socket.next(m=>m.type==='ack' && m.id===401);
   assert.equal(hired.state.player.healer,true);assert.equal(hired.state.player.gold,0);
   assert.deepEqual(hired.state.companions.map(c=>c.kind).sort(),['healer','soldier']);
   await sleep(100);
   const state=await request(app.origin,'state',null,a.cookie);assert.equal(state.data.player.hp,65);
   assert.ok(state.data.vfx.some(v=>v.type==='heal'));
   const observer=await request(app.origin,'state',null,b.cookie);
   assert.equal(observer.data.player.healer,false);assert.equal(observer.data.companions.length,2);
   assert.ok(observer.data.companions.every(c=>!c.own));assert.ok(observer.data.vfx.some(v=>v.type==='heal'));
   await sleep(90);live.game.p.gold=100;await request(app.origin,'action',{action:'hire-healer'},a.cookie);assert.equal(live.game.p.gold,100);
 } finally {await app.close();}
});

test('new arrivals share the room daylight clock independently of character simulation',async()=>{
 const app=await start(await createStore({}));
 try {
  const a=await request(app.origin,'join',{name:'Người đến trước'});await sleep(120);
  const b=await request(app.origin,'join',{name:'Người đến sau'});
  const live=app.sessions.get(a.cookie.split('=')[1]);live.game.time=9999;
  const state=await request(app.origin,'state',null,a.cookie);
  assert.ok(state.data.worldTime>=.1);assert.ok(Math.abs(state.data.worldTime-b.data.worldTime)<.1);
  assert.ok(state.data.time>9000);assert.ok(state.data.worldTime<10);
  const socket=await connect(app.origin,b.cookie);
  const tick=await socket.next(m=>m.type==='state');assert.ok(tick.state.worldTime>=b.data.worldTime);
 } finally {await app.close();}
});

test('LAN accounts change password securely, preserve progress and share a real room',async()=>{
 const db=new PGlite();
 const pool={query:(sql,params)=>params?db.query(sql,params):sql.includes(';')?db.exec(sql).then(r=>r.at(-1)):db.query(sql),end:async()=>{}};
 const store=new PostgresStore(pool);await store.init();
 const app=await start(store,{DEV_CHEATS:'false'});
 try {
   const config=await request(app.origin,'config');assert.equal(config.data.persistent,true);assert.equal(config.data.devCheats,false);assert.ok(Array.isArray(config.data.lanUrls));
   const a=await request(app.origin,'auth/register',{username:'lan_player_a',password:'initial-password-123'});
   const b=await request(app.origin,'auth/register',{username:'lan_player_b',password:'initial-password-456'});
   assert.equal(a.status,200);assert.equal(b.status,200);
   assert.doesNotMatch(a.raw.headers.get('set-cookie'),/; Secure/,'LAN HTTP must accept session cookies');
   const observer=await connect(app.origin,b.cookie),client=await connect(app.origin,a.cookie);
   client.send({type:'chat',text:'Bạn chơi LAN đây!',id:501});await client.next(m=>m.type==='ack' && m.id===501);
   const shared=await observer.next(m=>m.type==='state' && m.state.events.some(e=>e.text.includes('Bạn chơi LAN đây!')));
   assert.equal(shared.state.room.online,2);assert.equal(shared.state.room.capacity,20);
   assert.ok(shared.state.players.some(p=>p.name==='lan_player_a'));
   const live=app.sessions.get(a.cookie.split('=')[1]);live.game.p.gold=147;
   assert.equal((await request(app.origin,'auth/password',{currentPassword:'wrong-password',newPassword:'updated-password-123'},a.cookie)).status,401);
   assert.equal((await request(app.origin,'auth/password',{currentPassword:'initial-password-123',newPassword:'short'},a.cookie)).status,400);
   assert.equal((await request(app.origin,'auth/password',{currentPassword:'initial-password-123',newPassword:'updated-password-123'},a.cookie,{Origin:'http://foreign.invalid'})).status,403);
   const changed=await request(app.origin,'auth/password',{currentPassword:'initial-password-123',newPassword:'updated-password-123'},a.cookie);
   assert.equal(changed.status,200);
   assert.equal((await request(app.origin,'auth/login',{username:'lan_player_a',password:'initial-password-123'})).status,401);
   const login=await request(app.origin,'auth/login',{username:'lan_player_a',password:'updated-password-123'});
   assert.equal(login.status,200);assert.equal(login.data.player.gold,147);
   assert.equal((await request(app.origin,'state',null,a.cookie)).status,401);
   const guest=await request(app.origin,'join',{name:'Khách'});
   assert.equal((await request(app.origin,'auth/password',{currentPassword:'initial-password-456',newPassword:'updated-password-456'},guest.cookie)).status,401);
 } finally {await app.close();await db.close();}
});

test('public hosting advertises its shared HTTPS URL and provides preconfigured clients',async()=>{
 const app=await start(await createStore({}),{NODE_ENV:'production',RENDER_EXTERNAL_URL:'https://aetheria.example.com'});
 try {
  const config=await request(app.origin,'config');assert.equal(config.data.publicUrl,'https://aetheria.example.com');assert.deepEqual(config.data.lanUrls,[]);assert.equal(config.data.devCheats,false);
  const download=await fetch(app.origin+'/download/client.zip');assert.equal(download.status,200);assert.equal(download.headers.get('content-type'),'application/zip');
  const archive=Buffer.from(await download.arrayBuffer());assert.equal(archive.readUInt32LE(0),0x04034b50);assert.ok(archive.includes(Buffer.from('https://aetheria.example.com')));
  const joined=await request(app.origin,'join',{name:'Public player'},undefined,{Origin:'https://aetheria.example.com'});
  assert.equal(joined.status,200);assert.match(joined.raw.headers.get('set-cookie'),/; Secure/);
  assert.equal((await request(app.origin,'join',{},undefined,{Origin:'https://other.example.com'})).status,403);
 } finally {await app.close();}
 const local=await start(await createStore({}));
 try {assert.equal((await fetch(local.origin+'/download/client.zip')).status,503);} finally {await local.close();}
});
test('shared hosting proxy permits different accounts but rate-limits repeated account guesses',async()=>{
 const store={persistent:true,async login(){throw Object.assign(Error('Wrong password'),{status:401});},async close(){},async health(){}};
 const app=await start(store);
 try {
  for(let i=0;i<12;i++) assert.equal((await request(app.origin,'auth/login',{username:`user_${i}`,password:'wrong-password'})).status,401);
  for(let i=0;i<10;i++) assert.equal((await request(app.origin,'auth/login',{username:'target_user',password:'wrong-password'})).status,401);
  assert.equal((await request(app.origin,'auth/login',{username:'TARGET_USER',password:'wrong-password'})).status,429);
 } finally {await app.close();}
});

test('keyboard input overrides mouse destination and targeted skills are server-validated',async()=>{
 const app=await start(await createStore({}));
 try {
  const a=await request(app.origin,'join',{name:'Keyboard knight'}),live=app.sessions.get(a.cookie.split('=')[1]);
  const client=await connect(app.origin,a.cookie),start=live.game.p.x;
  client.send({type:'input',keys:['d'],target:{x:start-60,y:live.game.p.y}});await sleep(180);
  assert.equal(live.game.target,null);assert.ok(live.game.p.x>start);
  client.send({type:'input',keys:[],cancel:true});await sleep(70);const stopped=live.game.p.x;await sleep(120);assert.equal(live.game.p.x,stopped);
  client.send({type:'action',action:'thunder',targetId:999,id:601});const invalid=await client.next(m=>m.type==='ack' && m.id===601);assert.equal(invalid.state.cool.thunder,0);assert.ok(invalid.state.events.some(e=>e.type==='toast'));
  const enemy=live.game.enemies[0];Object.assign(enemy,{x:live.game.p.x+80,y:live.game.p.y,hp:1000,maxHp:1000,dead:0});
  await sleep(90);client.send({type:'action',action:'thunder',targetId:enemy.id,id:602});const cast=await client.next(m=>m.type==='ack' && m.id===602);
  assert.ok(cast.state.cool.thunder>0);assert.ok(enemy.hp<1000);assert.ok(cast.state.vfx.some(v=>v.type==='thunder' && Math.abs(v.x-enemy.x)<15));
 } finally {await app.close();}
});

test('horse rent and mounting are authoritative and visible to other players',async()=>{
 const app=await start(await createStore({}));
 try {
  const a=await request(app.origin,'join',{name:'Kỵ sĩ'}),b=await request(app.origin,'join',{name:'Bạn xem'});
  const live=app.sessions.get(a.cookie.split('=')[1]);
  await request(app.origin,'action',{action:'rent-horse'},a.cookie);assert.equal(live.game.p.horse,false);
  Object.assign(live.game.p,{x:170,y:480,gold:200});await sleep(90);
  await request(app.origin,'action',{action:'rent-horse'},a.cookie);assert.equal(live.game.p.gold,0);assert.equal(live.game.p.hp,200);
  const visible=await request(app.origin,'state',null,b.cookie);const rider=visible.data.players.find(p=>p.name==='Kỵ sĩ');
  assert.equal(rider.horse,true);assert.equal(rider.mounted,true);assert.equal(visible.data.player.horse,false);
  await sleep(90);await request(app.origin,'action',{action:'mount'},a.cookie);assert.equal(live.game.p.mounted,false);assert.equal(live.game.p.hp,120);
  await sleep(90);const socket=await connect(app.origin,a.cookie);socket.send({type:'action',action:'mount',id:701});
  const mounted=await socket.next(m=>m.type==='ack' && m.id===701);assert.equal(mounted.state.player.mounted,true);assert.equal(mounted.state.player.hp,200);
 } finally {await app.close();}
});

test('eastern expanded world accepts movement coordinates and Ogre impact hits all nearby players',async()=>{
 const app=await start(await createStore({}));
 try {
  const a=await request(app.origin,'join',{name:'Ogre tank'}),b=await request(app.origin,'join',{name:'Ogre friend'});
  const first=app.sessions.get(a.cookie.split('=')[1]),second=app.sessions.get(b.cookie.split('=')[1]);
  const boss=first.game.enemies.find(e=>e.type==='ogre');assert.ok(boss && boss.x>1440);
  const socket=await connect(app.origin,a.cookie);socket.send({type:'input',keys:[],target:{x:1850,y:600}});await sleep(70);assert.equal(first.game.target.x,1850);
  first.game.target=null;
  for(const s of [first,second]) Object.assign(s.game.p,{x:boss.x+70,y:boss.y,level:20,hp:500});
  boss.attackTimer=100;boss.slamCd=7;boss.slamWind=.05;boss.slamX=boss.x;boss.slamY=boss.y;
  await sleep(140);assert.equal(first.game.p.hp,458);assert.equal(second.game.p.hp,458);
  const snapshot=await request(app.origin,'state',null,a.cookie);assert.ok(snapshot.data.enemies.some(e=>e.type==='ogre' && e.slamBurst>0));
 } finally {await app.close();}
});

test('pets are bought/equipped by server, support owner and appear for other players',async()=>{
 const app=await start(await createStore({}));
 try {
  const a=await request(app.origin,'join',{name:'Chủ thú'}),b=await request(app.origin,'join',{name:'Bạn thú'}),live=app.sessions.get(a.cookie.split('=')[1]);
  await request(app.origin,'action',{action:'buy-pet',pet:'sprite'},a.cookie);assert.deepEqual(live.game.p.pets,[]);
  Object.assign(live.game.p,{x:680,y:740});await sleep(90);
  await request(app.origin,'action',{action:'buy-pet',pet:'sprite',price:0},a.cookie);assert.equal(live.game.p.gold,750);assert.deepEqual(live.game.p.pets,['sprite']);assert.equal(live.game.p.pet,null);
  await sleep(90);await request(app.origin,'action',{action:'equip-pet',pet:'drake'},a.cookie);assert.equal(live.game.p.pet,null);
  await sleep(90);await request(app.origin,'action',{action:'equip-pet',pet:'sprite'},a.cookie);live.game.petCooldown=0;live.game.p.hp=40;await sleep(100);assert.equal(live.game.p.hp,58);
  const observer=await request(app.origin,'state',null,b.cookie);assert.equal(observer.data.petFollowers.length,1);assert.equal(observer.data.petFollowers[0].own,false);assert.equal(observer.data.petFollowers[0].kind,'sprite');assert.equal(observer.data.player.hp,120);
  const socket=await connect(app.origin,a.cookie);await sleep(90);socket.send({type:'action',action:'equip-pet',pet:null,id:801});const unequipped=await socket.next(m=>m.type==='ack' && m.id===801);assert.equal(unequipped.state.player.pet,null);assert.deepEqual(unequipped.state.player.pets,['sprite']);assert.deepEqual(unequipped.state.petFollowers,[]);
 } finally {await app.close();}
});

test('shotgun ownership and live orbit saws are server-owned and broadcast without trusting damage fields',async()=>{
 const app=await start(await createStore({}));
 try {
  const a=await request(app.origin,'join',{name:'Cưa xoay'}),b=await request(app.origin,'join',{name:'Người xem cưa'}),live=app.sessions.get(a.cookie.split('=')[1]);
  Object.assign(live.game.p,{x:280,y:620});await request(app.origin,'action',{action:'buy-weapon',weapon:'shotgun'},a.cookie);assert.equal(live.game.p.gold,700);assert.ok(live.game.p.weapons.includes('shotgun'));
  await sleep(90);await request(app.origin,'action',{action:'equip-weapon',weapon:'shotgun'},a.cookie);assert.equal(live.game.p.weapon,'shotgun');
  const enemy=live.game.enemies[0];Object.assign(enemy,{x:live.game.p.x+85,y:live.game.p.y+4,hp:1000,maxHp:1000,dead:0});
  await sleep(90);const socket=await connect(app.origin,a.cookie);socket.send({type:'action',action:'orbitSaw',damage:999999,duration:9999,id:901});const cast=await socket.next(m=>m.type==='ack' && m.id===901);assert.ok(cast.state.cool.orbitSaw>0);assert.ok(cast.state.sawOrbits.some(v=>v.own));
  await sleep(80);assert.ok(enemy.hp<1000 && enemy.hp>900);
  const observer=await request(app.origin,'state',null,b.cookie);assert.ok(observer.data.sawOrbits.some(v=>!v.own && v.elapsed>0));assert.equal(observer.data.player.mp,60);
 } finally {await app.close();}
});


test('allocated stats persist online and logout dismisses hired followers',async()=>{
 const db=new PGlite();
 const pool={query:(sql,params)=>params?db.query(sql,params):sql.includes(';')?db.exec(sql).then(r=>r.at(-1)):db.query(sql),end:async()=>{}};
 const store=new PostgresStore(pool);await store.init();const app=await start(store);
 try {
  const registered=await request(app.origin,'auth/register',{username:'stat_knight',password:'test-password-123'});
  const s=[...app.sessions.values()][0];s.game.gainXp(100);
  const client=await connect(app.origin,registered.cookie);
  client.send({type:'action',action:'allocate-stat',stat:'attack',id:901});
  const ack=await client.next(m=>m.type==='ack' && m.id===901);
  assert.equal(ack.state.player.attributes.attack,1);assert.equal(ack.state.player.statPoints,9);
  Object.assign(s.game.p,{companion:true,healer:true,pets:['wolf'],pet:'wolf'});
  s.game.companion={x:s.game.p.x,y:s.game.p.y};s.game.healer={x:s.game.p.x,y:s.game.p.y};
  assert.equal((await request(app.origin,'auth/logout',{},registered.cookie)).status,200);
  const row=(await pool.query('SELECT character FROM aetheria.accounts')).rows[0].character;
  assert.equal(row.companion,false);assert.equal(row.healer,false);assert.equal(row.attributes.attack,1);
  const login=await request(app.origin,'auth/login',{username:'stat_knight',password:'test-password-123'});
  assert.equal(login.data.player.attributes.attack,1);assert.equal(login.data.player.statPoints,9);
  assert.equal(login.data.player.companion,false);assert.equal(login.data.player.healer,false);assert.equal(login.data.player.pet,'wolf');
 } finally {await app.close();await db.close();}
});
