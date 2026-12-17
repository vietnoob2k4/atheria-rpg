import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,readSave,SAVE_KEY} from '../dist/src/engine.js';
import {SNOW,SNOW_PINES,snowEnemies,snowBlocked} from '../dist/src/snow.js';
import {mapAt} from '../dist/src/maps.js';
import {blocked} from '../dist/src/world.js';
test('northern village exit reaches snow and the southern snow exit returns safely',()=>{
 const g=new Game();Object.assign(g.p,{x:260,y:46});g.keys.add('w');g.companion={x:260,y:60};g.update(.05,false);
 assert.equal(mapAt(g.p).id,'snow');assert.equal(blocked(g.p.x,g.p.y),false);assert.equal(g.companion.x,g.p.x);
 const saved=readSave({getItem:k=>k===SAVE_KEY?JSON.stringify({version:1,player:g.p}):null});assert.equal(mapAt(saved).id,'snow');
 g.p.y=991;g.keys.clear();g.keys.add('s');g.update(.05,false);assert.equal(mapAt(g.p).id,'village');assert.equal(blocked(g.p.x,g.p.y),false);
});
test('snow pine trunks collide and every monster spawn is clear with unique IDs',()=>{
 assert.ok(SNOW_PINES.length>30);assert.equal(snowBlocked(SNOW_PINES[0].x,SNOW_PINES[0].y),true);
 const g=new Game();assert.equal(new Set(g.enemies.map(e=>e.id)).size,g.enemies.length);
 for(const e of snowEnemies()){assert.equal(mapAt(e).id,'snow');assert.equal(blocked(e.x,e.y),false);}
});
test('frost boss warns before its area attack and can be dodged',()=>{
 const g=new Game(),boss=g.enemies.find(e=>e.type==='frostKing');Object.assign(g.p,{x:boss.x+100,y:boss.y});boss.frostCd=0;
 const hp=g.p.hp;g.updateCombatAI(.05,[boss]);assert.ok(boss.frostWind>1);assert.equal(g.p.hp,hp);
 Object.assign(g.p,{x:boss.x+220,y:boss.y});for(let i=0;i<28;i++)g.updateCombatAI(.05,[boss]);assert.equal(g.p.hp,hp);
 Object.assign(g.p,{x:boss.x+100,y:boss.y});boss.frostWind=.01;boss.frostX=boss.x;boss.frostY=boss.y;g.invulnerable=0;g.updateCombatAI(.05,[boss]);assert.ok(g.p.hp<hp);
 const gold=g.p.gold;boss.hp=0;g.rewardKill(boss);assert.equal(g.p.gold,gold+900);
});
test('snow has no unintended east-west passage into Sakura',()=>{
 const g=new Game();Object.assign(g.p,{x:3599,y:600});g.keys.add('d');g.update(.05,false);assert.equal(mapAt(g.p).id,'sakura');
});
