import test from 'node:test';
import assert from 'node:assert/strict';
import {mapAt,mapCamera,transitionPoint,MAPS} from '../dist/src/maps.js';
import {Game,readSave,SAVE_KEY} from '../dist/src/engine.js';
import {blocked} from '../dist/src/world.js';
test('existing landmarks resolve to distinct maps without changing saved coordinates',()=>{
 for(const [x,y,id] of [[520,530,'village'],[1120,850,'forest'],[1740,570,'ogre'],[3300,520,'sakura'],[720,1410,'cave']]){
  assert.equal(mapAt({x,y}).id,id);
  const p=readSave({getItem:k=>k===SAVE_KEY?JSON.stringify({version:1,player:{...new Game().p,x,y}}):null});
  assert.equal(mapAt(p).id,id);
 }
});
test('walking across a region edge changes map and brings companions to a safe arrival',()=>{
 const g=new Game();Object.assign(g.p,{x:879,y:510});g.keys.add('d');g.target={x:1100,y:510};g.companion={x:860,y:510,path:[]};
 g.update(.05,false);
 assert.equal(mapAt(g.p).id,'forest');assert.equal(blocked(g.p.x,g.p.y),false);
 assert.equal(g.target,null);assert.equal(g.companion.x,g.p.x);assert.equal(g.combatTargetId,null);
 g.p.x=881;g.keys.clear();g.keys.add('a');g.update(.05,false);
 assert.equal(mapAt(g.p).id,'village');assert.equal(blocked(g.p.x,g.p.y),false);
});
test('cave entrance and camera stay confined to the current map',()=>{
 const g=new Game();Object.assign(g.p,{x:610,y:1039});g.keys.add('s');g.update(.05,false);
 assert.equal(mapAt(g.p).id,'cave');assert.equal(blocked(g.p.x,g.p.y),false);
 const forest=MAPS[1],camera=mapCamera(forest,{x:900,y:500},300,400);
 assert.ok(camera.x>=forest.x);assert.ok(camera.x+300<=forest.x+forest.w);
 assert.equal(transitionPoint(MAPS[0],forest,{x:881,y:510},()=>true),null);
});
test('targets in the neighboring map cannot be selected or damaged',()=>{
 const g=new Game();Object.assign(g.p,{x:879,y:510});const e=g.enemies[0];Object.assign(e,{x:900,y:510,hp:45,dead:0});
 assert.equal(g.selectTarget(e.id),false);g.equipWeapon('sword');g.action('attack');assert.equal(e.hp,45);
});

test('every map fills landscape, portrait and ultrawide screens without stretching',async()=>{
 const {mapViewport}=await import('../dist/src/maps.js');
 for(const m of [...MAPS,{w:800,h:600},{w:760,h:520}]) for(const [width,height] of [[1280,720],[390,844],[2560,1080]]) {
  const v=mapViewport(m,width,height);
  assert.ok(v.w<=m.w+1e-8);assert.ok(v.h<=m.h+1e-8);
  assert.ok(Math.abs(v.w*v.zoom-width)<1e-8);assert.ok(Math.abs(v.h*v.zoom-height)<1e-8);
 }
});
