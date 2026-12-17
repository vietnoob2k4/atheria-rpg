import test from 'node:test';import assert from 'node:assert/strict';import {once} from 'node:events';
import {createGameServer} from '../server.mjs';import {createStore} from '../lib/store.mjs';import {NPCS} from '../dist/src/world.js';
test('riflewoman recruitment is authoritative and visible only in the matching room',async()=>{
 const app=createGameServer({store:await createStore({}),env:{}});app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
 const origin=`http://127.0.0.1:${app.server.address().port}`;
 async function req(path,data,cookie){const r=await fetch(origin+'/api/'+path,{method:data?'POST':'GET',headers:{...(data?{'Content-Type':'application/json'}:{}),...(cookie?{cookie}:{})},body:data?JSON.stringify(data):undefined});return {data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]||cookie};}
 try{
  const a=await req('join',{}),b=await req('join',{});const sa=app.sessions.get(a.cookie.split('=')[1]),sb=app.sessions.get(b.cookie.split('=')[1]);
  const npc=NPCS.find(n=>n.id==='snow_ranger');for(const s of [sa,sb])Object.assign(s.game.p,{x:npc.x,y:npc.y+25});
  await req('action',{action:'invite-riflewoman'},a.cookie);assert.equal(sa.game.p.rifleAlly,true);
  let state=(await req('state',null,b.cookie)).data;assert.ok(state.companions.some(c=>c.kind==='riflewoman'&&!c.own));
  await req('join',{mode:'solo'},b.cookie);state=(await req('state',null,b.cookie)).data;assert.equal(state.companions.some(c=>c.kind==='riflewoman'),false);
  sa.game.dismissCompanions();assert.equal(sa.game.rifleAlly,null);
 }finally{await app.close();}
});

test('Yuna cabin doors are server validated and isolate indoor players from outdoor combat',async()=>{
 const {YUNA_CABIN}=await import('../dist/src/snow.js');const {HOME}=await import('../dist/src/home.js');
 const app=createGameServer({store:await createStore({}),env:{}});app.server.listen(0,'127.0.0.1');await once(app.server,'listening');const origin=`http://127.0.0.1:${app.server.address().port}`;
 async function req(path,data,cookie){const r=await fetch(origin+'/api/'+path,{method:data?'POST':'GET',headers:{...(data?{'Content-Type':'application/json'}:{}),...(cookie?{cookie}:{})},body:data?JSON.stringify(data):undefined});return {data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]||cookie};}
 try {
  const a=await req('join',{}),b=await req('join',{});const sa=app.sessions.get(a.cookie.split('=')[1]),sb=app.sessions.get(b.cookie.split('=')[1]);
  await req('action',{action:'enter-yuna-home'},a.cookie);assert.equal(sa.game.p.scene,'world');
  for(const s of [sa,sb])Object.assign(s.game.p,YUNA_CABIN.outside);sa.lastAction=0;
  await req('action',{action:'enter-yuna-home'},a.cookie);assert.equal(sa.game.p.homeId,'yuna');assert.equal(sa.game.p.scene,'home');
  const inside=(await req('state',null,a.cookie)).data;assert.equal(inside.enemies.length,0);assert.equal(inside.players.length,0);
  const outside=(await req('state',null,b.cookie)).data;assert.equal(outside.players.length,0);
  Object.assign(sa.game.p,HOME.exit);sa.lastAction=0;await req('action',{action:'exit-home'},a.cookie);assert.equal(sa.game.p.x,YUNA_CABIN.outside.x);assert.equal(sa.game.p.scene,'world');
 }finally{await app.close();}
});
