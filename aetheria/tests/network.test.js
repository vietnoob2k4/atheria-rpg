import test from 'node:test';
import assert from 'node:assert/strict';
import { Network } from '../dist/src/network.js';
import { Game } from '../dist/src/engine.js';

function state(game,extra={}) {
  return {player:{...game.p},cool:{...game.cool},enemies:[],players:[],events:[],effects:[],vfx:[],time:1,walking:false,attackAnim:0,account:null,...extra};
}
test('a detected backend stays authoritative when join fails',async()=>{
  const game=new Game(),network=new Network(game,()=>{});
  network.http=async path=>{if(path==='config') return {multiplayer:true};throw Error('Unavailable');};
  let retry=false;network.reconnect=()=>{retry=true;};
  await network.connect();
  assert.equal(network.managed,true);assert.equal(network.online,false);assert.equal(retry,true);
  assert.equal(game.p.gold,1000);
});
test('an expired cloud account cannot silently reconnect as a guest',async()=>{
  const game=new Game(),network=new Network(game,()=>{});
  network.account={username:'knight'};
  network.http=async()=>state(game);
  await assert.rejects(()=>network.join(),/Session expired/);
  assert.equal(network.phase,'signed-out');
  assert.equal(network.online,false);
});
test('render interpolation never mutates authoritative player state or save data',()=>{
  const game=new Game(),network=new Network(game,()=>{});
  const start=game.p.x;
  network.apply(state(game,{player:{...game.p,x:start+20}}));
  network.online=true;
  const view=network.renderState();
  assert.equal(game.p.x,start+20);
  assert.ok(view.p.x>=start && view.p.x<=start+20);
  assert.notEqual(view.p,game.p);
  network.apply(state(game,{player:{...game.p,x:start+500}}));
  assert.equal(network.renderState().p.x,start+500,'teleports must snap rather than interpolate through walls');
});
test('intentional logout clears cloud identity before joining as guest',async()=>{
  const game=new Game(),network=new Network(game,()=>{});
  network.account={username:'knight'};
  network.persistence={enabled:true};
  network.http=async()=>({ok:true});
  let joined=false;
  network.join=async()=>{
    assert.equal(network.account,null);
    assert.equal(network.persistence,null);
    joined=true;
    network.status('online');
  };
  await network.logout();
  assert.equal(joined,true);
  assert.equal(network.online,true);
  assert.equal(network.changingIdentity,false);
});

test('damage protection indicator follows the authoritative snapshot and clears',()=>{
 const game=new Game(),network=new Network(game,()=>{});
 network.apply(state(game,{invulnerable:.45}));assert.equal(game.invulnerable,.45);
 network.apply(state(game,{invulnerable:0}));assert.equal(game.invulnerable,0);
 network.apply(state(game,{invulnerable:NaN}));assert.equal(game.invulnerable,0);
});

test('online input discards stale click destination when movement keys are held',()=>{
 const game=new Game(),network=new Network(game,()=>{}),sent=[];
 network.online=true;network.lastMessage=performance.now();network.socket={readyState:WebSocket.OPEN,bufferedAmount:0,send:data=>sent.push(JSON.parse(data))};
 game.target={x:450,y:530};game.keys.add('d');network.tick();assert.equal(game.target,null);assert.equal(sent[0].target,null);assert.equal(sent[0].cancel,true);
 game.keys.clear();network.tick();assert.equal(sent[1].target,null);assert.deepEqual(sent[1].keys,[]);
});

test('login state stays unknown until the server verifies the session',()=>{
 const game=new Game(),network=new Network(game,()=>{});
 assert.equal(network.sessionChecked,false);
 network.apply(state(game,{account:{username:'knight'}}));
 assert.equal(network.sessionChecked,true);assert.equal(network.account.username,'knight');
 network.apply(state(game,{account:null}));
 assert.equal(network.sessionChecked,true);assert.equal(network.account,null);
});
