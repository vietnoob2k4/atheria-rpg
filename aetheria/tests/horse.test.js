import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, maxHp, moveSpeed, readSave } from '../dist/src/engine.js';
import { NPCS, blocked } from '../dist/src/world.js';
import { restoreCharacter } from '../lib/store.mjs';
const nearStable=g=>Object.assign(g.p,{x:NPCS.find(n=>n.id==='stable').x,y:NPCS.find(n=>n.id==='stable').y});
test('horse requires nearby stable and 200 gold, cannot charge or stack twice',()=>{
 const g=new Game();assert.equal(g.toggleMount(),false);assert.equal(g.rentHorse(),false);assert.equal(g.p.gold,1000);
 nearStable(g);g.p.gold=199;assert.equal(g.rentHorse(),false);assert.equal(g.p.gold,199);
 g.p.gold=200;assert.equal(g.rentHorse(),true);assert.equal(g.p.gold,0);assert.equal(g.p.horse,true);assert.equal(g.p.mounted,true);
 assert.equal(maxHp(g.p),200);assert.equal(moveSpeed(g.p),210);assert.equal(g.p.hp,200);
 g.p.gold=300;assert.equal(g.rentHorse(),false);assert.equal(g.p.gold,300);assert.equal(maxHp(g.p),200);
});
test('mounting preserves health ratio and cannot repeatedly heal a damaged player',()=>{
 const g=new Game();nearStable(g);g.p.hp=60;g.rentHorse();assert.equal(g.p.hp,100);
 g.p.hp=73;const ratio=g.p.hp/maxHp(g.p);
 for(let i=0;i<100;i++) {g.toggleMount();assert.ok(Math.abs(g.p.hp/maxHp(g.p)-ratio)<1e-9);}
 assert.ok(Math.abs(g.p.hp-73)<1e-9);
 g.toggleMount();assert.equal(maxHp(g.p),120);assert.equal(moveSpeed(g.p),140);
 assert.equal(maxHp({level:1,mounted:true,horse:false}),120);
});
test('horse ownership and mount survive local and DB restore, old saves are unmounted',()=>{
 const g=new Game();nearStable(g);g.rentHorse();g.p.hp=173;
 let data;const storage={setItem:(_,v)=>data=v,getItem:()=>data};g.save(storage);
 const local=readSave(storage),db=restoreCharacter(JSON.parse(data).player);
 assert.equal(local.horse,true);assert.equal(local.mounted,true);assert.equal(maxHp(local),200);
 assert.equal(db.horse,true);assert.equal(db.mounted,true);assert.equal(db.hp,173);
 assert.equal(restoreCharacter({level:1,gold:50,mounted:true}).mounted,false);
 assert.equal(restoreCharacter({horse:'true',mounted:true}).horse,false);
});
test('mounted movement is 50 percent faster and respects collisions',()=>{
 const walk=new Game(),ride=new Game();walk.enemies=[];ride.enemies=[];ride.p.horse=true;ride.p.mounted=true;
 walk.keys.add('d');ride.keys.add('d');const x=walk.p.x;
 for(let i=0;i<10;i++) {walk.update(.05,false);ride.update(.05,false);}
 assert.equal((ride.p.x-x)/(walk.p.x-x),1.5);
 Object.assign(ride.p,{x:700,y:650});
 for(let i=0;i<100;i++) {ride.update(.05,false);assert.equal(blocked(ride.p.x,ride.p.y),false);}
 assert.ok(ride.p.x<800);
});
