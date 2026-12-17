import test from 'node:test';import assert from 'node:assert/strict';
import {Game,freshPlayer,readSave,SAVE_KEY} from '../dist/src/engine.js';
import {gearDefense} from '../dist/src/equipment.js';
import {restoreCharacter} from '../lib/store.mjs';
test('new adventurer is unarmed with no armor, hat, cloak or boots',()=>{
 const p=freshPlayer();assert.equal(p.weapon,'unarmed');assert.equal(p.armor,0);
 assert.deepEqual(p.gear,[]);assert.ok(Object.values(p.equippedGear).every(v=>v===null));
 const g=new Game(p);assert.equal(g.equipWeapon('sword'),true);assert.equal(g.equipWeapon('unarmed'),true);
});
test('gear purchase checks NPC, cost, ownership and explicit equipping; slots replace rather than stack',()=>{
 const g=new Game();g.p.gold=3000;
 assert.equal(g.buyGear('plate'),false);Object.assign(g.p,{x:180,y:620});
 assert.equal(g.buyGear('plate'),true);assert.equal(g.p.armor,0);
 const gold=g.p.gold;assert.equal(g.buyGear('plate'),false);assert.equal(g.p.gold,gold);
 assert.equal(g.equipGear('ironHelm'),false);assert.equal(g.equipGear('plate'),true);assert.equal(gearDefense(g.p),6);
 g.buyGear('ironHelm');g.equipGear('ironHelm');assert.equal(gearDefense(g.p),8);
 g.buyGear('rangerHat');g.equipGear('rangerHat');assert.equal(gearDefense(g.p),7);
 assert.equal(g.equipGear(null,'helmet'),true);assert.equal(gearDefense(g.p),6);
 assert.equal(g.equipGear(null,'__proto__'),false);assert.equal(g.buyGear('__proto__'),false);
});
test('legacy armor migrates, new slots survive saves and forged selections are discarded',()=>{
 const old=restoreCharacter({...freshPlayer(),gear:undefined,equippedGear:undefined,armor:2,weapon:'sword'});
 assert.equal(old.equippedGear.armor,'chain');assert.equal(gearDefense(old),4);
 const g=new Game();g.p.gold=3000;Object.assign(g.p,{x:180,y:620});
 for(const id of ['plate','royalHelm','redCape','steelBoots']) {g.buyGear(id);g.equipGear(id);}
 const restored=restoreCharacter(g.p);assert.deepEqual(restored.equippedGear,g.p.equippedGear);assert.deepEqual(restored.gear,g.p.gear);assert.equal(gearDefense(restored),13);
 const invalid=restoreCharacter({...g.p,gear:[],armor:0,equippedGear:{armor:'plate',helmet:'royalHelm'}});
 assert.equal(gearDefense(invalid),0);
 g.equipGear(null,'armor');assert.equal(restoreCharacter(g.p).equippedGear.armor,null);
});

test('shields add defense only while equipped, replace each other and persist',()=>{
 const g=new Game();Object.assign(g.p,{x:180,y:620,gold:2000});
 assert.equal(g.equipGear('guardianShield'),false);
 assert.equal(g.buyGear('woodenShield'),true);assert.equal(gearDefense(g.p),0);
 assert.equal(g.equipGear('woodenShield'),true);assert.equal(gearDefense(g.p),2);
 assert.equal(g.buyGear('guardianShield'),true);g.equipGear('guardianShield');
 assert.equal(gearDefense(g.p),7);assert.equal(g.p.equippedGear.shield,'guardianShield');
 assert.equal(restoreCharacter(g.p).equippedGear.shield,'guardianShield');
 g.p.scene='home';assert.equal(g.equipGear(null,'shield'),true);assert.equal(gearDefense(g.p),0);
 assert.equal(restoreCharacter({...g.p,gear:[],equippedGear:{shield:'guardianShield'}}).equippedGear.shield,null);
});
