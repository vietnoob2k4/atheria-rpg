import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createGameServer} from '../server.mjs';
import {createStore} from '../lib/store.mjs';
test('solo rooms isolate enemies and players; online rooms share boss health and nearby rewards',async()=>{
 const app=createGameServer({store:await createStore({}),env:{}});
 app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
 const origin=`http://127.0.0.1:${app.server.address().port}`;
 async function join(cookie,mode){const r=await fetch(origin+'/api/join',{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify({mode})});return {status:r.status,state:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]||cookie};}
 try{
  const a=await join(null,'solo'),b=await join(null,'solo'),c=await join(null,'solo');
  const live=x=>app.sessions.get(x.cookie.split('=')[1]);const sa=live(a),sb=live(b),sc=live(c);
  assert.equal(a.state.room.mode,'solo');assert.equal(a.state.room.capacity,1);assert.equal(a.state.players.length,0);
  assert.notEqual(sa.game.enemies,sb.game.enemies);
  sa.game.enemies[0].hp=1;assert.notEqual(sb.game.enemies[0].hp,1);
  sa.game.p.kills=2;const gold=sa.game.p.gold;
  const online=await join(a.cookie,'online');await join(b.cookie,'online');
  assert.equal(online.state.room.mode,'online');assert.equal(sa.game.p.kills,2);assert.equal(sa.game.p.gold,gold);
  assert.equal(sa.game.enemies,sb.game.enemies);assert.notEqual(sa.game.enemies,sc.game.enemies);
  const boss=sa.game.enemies.find(e=>e.type==='ogre');
  for(const s of [sa,sb,sc]) Object.assign(s.game.p,{x:boss.x,y:boss.y,scene:'world'});
  const bGold=sb.game.p.gold,cGold=sc.game.p.gold;
  boss.hp=0;sa.game.rewardKill(boss);
  assert.ok(boss.dead>0);assert.equal(sb.game.p.gold,bGold+500);assert.equal(sc.game.p.gold,cGold);
  const state=await join(b.cookie,'online');assert.equal(state.state.players.length,1);assert.equal(state.state.enemies.find(e=>e.id===boss.id).hp,0);
  assert.equal((await join(a.cookie,'invalid')).status,400);
  const soloAgain=await join(a.cookie,'solo');assert.equal(soloAgain.state.players.length,0);assert.equal(sa.game.enemies[0].hp,1);
 }finally{await app.close();}
});
