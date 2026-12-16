import test from 'node:test';
import assert from 'node:assert/strict';
// Integration check against an explicitly running development server.
const origin = process.env.TEST_SERVER;
test('two sessions share players and chat, reject remote shopping and foreign origins', {skip: !origin}, async () => {
  async function request(path, body, cookie, extra={}) {
    return fetch(origin+'/api/'+path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(cookie?{cookie}:{}),...extra},body:body?JSON.stringify(body):undefined});
  }
  const a = await request('join',{name:'Kiểm thử A'}), ac=a.headers.get('set-cookie').split(';')[0];
  const b = await request('join',{name:'Kiểm thử B'}), bc=b.headers.get('set-cookie').split(';')[0];
  const bs = await b.json(); assert.ok(bs.players.some(p=>p.name==='Kiểm thử A'));
  await request('chat',{text:'Xin chào phòng'},ac);
  const state=await (await request('state',null,bc)).json();
  assert.ok(state.events.some(e=>e.text.includes('Xin chào phòng')));
  await request('action',{action:'buy-sword'},ac);
  const as=await (await request('state',null,ac)).json();assert.equal(as.player.weapon,'sword');assert.equal(as.player.gold,1000);
  const bad=await request('action',{action:'attack'},ac,{Origin:'https://foreign.invalid'});assert.equal(bad.status,403);
  const noAuth=await request('state');assert.equal(noAuth.status,401);
  await request('input',{keys:['d']},ac);
  await new Promise(r=>setTimeout(r,180));
  await request('input',{keys:[]},ac);
  const moved=await (await request('state',null,ac)).json();assert.ok(moved.player.x>as.player.x);
});

test('server validates spell costs and broadcasts spell effects to another player', {skip: !origin}, async () => {
  async function join(name) {
    const response = await fetch(origin + '/api/join', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({name})});
    assert.equal(response.status, 200);
    return response.headers.get('set-cookie').split(';')[0];
  }
  const caster = await join('Pháp sư kiểm thử'), observer = await join('Người xem kiểm thử');
  const action = () => fetch(origin + '/api/action', {method:'POST', headers:{'Content-Type':'application/json', cookie:caster}, body:JSON.stringify({action:'nova'})});
  assert.equal((await action()).status, 200);
  const state = await (await fetch(origin + '/api/state', {headers:{cookie:caster}})).json();
  assert.ok(state.player.mp >= 20 && state.player.mp < 23);
  assert.ok(state.cool.nova > 0);
  const seen = await (await fetch(origin + '/api/state', {headers:{cookie:observer}})).json();
  assert.ok(seen.vfx.some(v => v.type === 'nova'));
  await new Promise(resolve => setTimeout(resolve, 100));
  await action();
  const again = await (await fetch(origin + '/api/state', {headers:{cookie:caster}})).json();
  assert.ok(again.player.mp < 24, 'recasting on cooldown must not spend more MP');
  assert.equal(again.vfx.filter(v => v.type === 'nova').length, 1);
});
