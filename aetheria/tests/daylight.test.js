import test from 'node:test';
import assert from 'node:assert/strict';
import { daylight, PHASE_SECONDS, CYCLE_SECONDS } from '../dist/src/daylight.js';
import { Game } from '../dist/src/engine.js';

test('each phase lasts exactly ten minutes and days repeat every twenty minutes',()=>{
 assert.equal(PHASE_SECONDS,600);assert.equal(CYCLE_SECONDS,1200);
 for(const [time,night,day] of [[0,false,1],[599.999,false,1],[600,true,1],[1199.999,true,1],[1200,false,2],[1800,true,2],[12000,false,11]]) {
  const state=daylight(time);assert.equal(state.night,night);assert.equal(state.day,day);
  assert.ok(state.remaining>0 && state.remaining<=600);
 }
 assert.equal(daylight(0).countdown,'10:00');assert.equal(daylight(599).countdown,'0:01');assert.equal(daylight(600).countdown,'10:00');
});
test('dusk and dawn fade smoothly and invalid times are safe',()=>{
 assert.equal(daylight(570).nightAmount,0);assert.equal(daylight(585).nightAmount,.5);
 assert.equal(daylight(600).nightAmount,1);assert.equal(daylight(1185).nightAmount,.5);assert.equal(daylight(1200).nightAmount,0);
 assert.equal(daylight(585).label,'Hoàng hôn');assert.equal(daylight(1185).label,'Bình minh');
 for(const time of [-10,NaN,Infinity,undefined]) assert.deepEqual(daylight(time),daylight(0));
});
test('offline world clock uses elapsed real time even when simulation pauses',()=>{
 const g=new Game();g.worldStarted-=601000;g.paused=true;g.update(.05);
 assert.equal(daylight(g.worldTime).night,true);assert.equal(g.time,0);
 g.paused=false;g.update(.05);assert.ok(g.worldTime>=601);assert.equal(g.time,.05);
});
