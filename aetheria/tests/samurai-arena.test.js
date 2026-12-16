import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/src/engine.js';
import {WORLD,OGRE_CAMP,SAMURAI_ARENA,makeEnemies,blocked} from '../dist/src/world.js';
test('Samurai court is separated from Ogre, inside the map and reachable along the eastern road',()=>{
 const boss=makeEnemies().find(e=>e.type==='samurai');
 assert.equal(boss.x,SAMURAI_ARENA.x);assert.equal(boss.homeX,boss.x);
 assert.ok(boss.x-OGRE_CAMP.boss.x>1500);assert.ok(boss.x+180<WORLD.width);
 for(let x=2000;x<=boss.x;x+=20) assert.equal(blocked(x,520),false);
});
test('Samurai stays in its own arena and returns home when pulled west',()=>{
 const g=new Game(),e=g.enemies.find(e=>e.type==='samurai');
 g.p.x=SAMURAI_ARENA.x-100;g.p.y=SAMURAI_ARENA.y;
 let plan=g.samuraiPlan(e,.05,g.p,100);assert.equal(plan.tx,g.p.x);
 g.p.x=2200;e.x=SAMURAI_ARENA.x-200;e.hp=100;e.slashWind=.5;
 plan=g.samuraiPlan(e,.05,g.p,Math.abs(e.x-g.p.x));
 assert.deepEqual(plan,{tx:e.homeX,ty:e.homeY});assert.equal(e.slashWind,0);assert.ok(e.hp>100);
});
