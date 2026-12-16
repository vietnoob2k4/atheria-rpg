import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,freshPlayer,maxHp,maxMp,readSave,SAVE_KEY} from '../dist/src/engine.js';
import {attackDamage} from '../dist/src/weapons.js';

test('each level awards ten allocatable points alongside fixed growth',()=>{
 const g=new Game();g.gainXp(300);
 assert.equal(g.p.level,3);assert.equal(g.p.statPoints,20);
 assert.equal(maxHp(g.p),160);assert.equal(maxMp(g.p),80);
 const damage=attackDamage(g.p);
 for(const key of ['attack','defense','mana','health']) assert.equal(g.allocateStat(key),true);
 assert.equal(attackDamage(g.p),damage+1);assert.equal(maxHp(g.p),170);assert.equal(maxMp(g.p),90);
 assert.equal(g.p.statPoints,16);assert.equal(g.allocateStat('__proto__'),false);
 while(g.allocateStat('health')) {}
 assert.equal(g.allocateStat('attack'),false);assert.equal(g.p.statPoints,0);
});
test('old saves receive level points; allocated points survive reload without duplication',()=>{
 const load=p=>readSave({getItem:()=>JSON.stringify({version:1,player:p})});
 assert.equal(load({...freshPlayer(),level:5}).statPoints,40);
 const g=new Game({...freshPlayer(),level:5});g.allocateStat('attack');g.allocateStat('mana');
 const p=load(g.p);assert.equal(p.statPoints,38);assert.equal(p.attributes.attack,1);assert.equal(p.attributes.mana,1);
 const invalid=load({...g.p,attributes:{attack:Infinity,defense:-1,mana:999999},statPoints:99999});
 assert.equal(Object.values(invalid.attributes).reduce((a,b)=>a+b,0)+invalid.statPoints,40);
});
test('death dismisses hired followers and retains permanent pets and allocated stats',()=>{
 const g=new Game({...freshPlayer(),level:2,companion:true,healer:true,pets:['wolf'],pet:'wolf'});
 g.allocateStat('health');g.defeatPlayer();
 assert.equal(g.p.companion,false);assert.equal(g.p.healer,false);assert.equal(g.companion,null);assert.equal(g.healer,null);
 assert.equal(g.p.pet,'wolf');assert.deepEqual(g.p.pets,['wolf']);
 assert.equal(g.p.attributes.health,1);assert.equal(g.p.hp,maxHp(g.p));
});
