import test from 'node:test';
import assert from 'node:assert/strict';
import {NPCS,npcPosition,blocked} from '../dist/src/world.js';
import {Game} from '../dist/src/engine.js';
test('Phạm Đức Thi patrols the wolf field along an unobstructed route',()=>{
 const npc=NPCS.find(n=>n.id==='pham_duc');
 assert.equal(npc.name,'Phạm Đức Thi');assert.ok(npc.x>1000);
 const positions=Array.from({length:200},(_,i)=>npcPosition(npc,i));
 assert.ok(positions.some(p=>Math.abs(p.x-npc.x)>50));
 for(const p of positions) assert.equal(blocked(p.x,p.y),false);
});
test('recruitment and interaction follow the moving spearman',()=>{
 const g=new Game();g.time=18;
 const n=npcPosition(NPCS.find(n=>n.id==='pham_duc'),g.time);
 Object.assign(g.p,{x:520,y:400});assert.equal(g.toggleSpearAlly(true),false);
 Object.assign(g.p,{x:n.x,y:n.y+20});assert.equal(g.nearestNPC().id,'pham_duc');
 assert.equal(g.toggleSpearAlly(true),true);assert.equal(g.spearAlly.x,n.x);
});
