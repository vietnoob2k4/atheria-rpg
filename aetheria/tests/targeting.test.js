import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../dist/src/engine.js';
import { pressControl,controlKey } from '../dist/src/controls.js';
const setup=()=>{const g=new Game();g.enemies=[{id:0,x:620,y:530,hp:1000,maxHp:1000,type:'slime',dead:0},{id:1,x:550,y:530,hp:1000,maxHp:1000,type:'slime',dead:0}];return g;};
test('physical keyboard movement cancels old mouse destination despite IME key values',()=>{
 const g=setup();g.target={x:450,y:530};assert.equal(controlKey({code:'KeyW',key:'ư'}),'w');
 assert.equal(controlKey({code:'Digit3',key:'#'}),'3');
 pressControl(g,'d');assert.equal(g.target,null);const start=g.p.x;
 for(let i=0;i<10;i++) g.update(.05,false);
 assert.ok(g.p.x>start);g.keys.clear();const end=g.p.x;for(let i=0;i<10;i++) g.update(.05,false);assert.equal(g.p.x,end);
});
test('lock cycles living enemies and clears on death or distance',()=>{
 const g=setup();g.cycleTarget();assert.equal(g.combatTargetId,1);g.cycleTarget();assert.equal(g.combatTargetId,0);
 assert.equal(g.selectTarget(999),false);assert.equal(g.combatTargetId,0);
 g.enemies[0].dead=12;g.update(.05,false);assert.equal(g.combatTargetId,null);
 g.selectTarget(1);g.enemies[1].x=1300;g.update(.05,false);assert.equal(g.combatTargetId,null);
});
test('explicit skills require valid in-range target and consume nothing on rejection',()=>{
 const g=setup(),mp=g.p.mp;
 for(const targetId of [null,999,{},'0']) {g.action('thunder',{targetId});assert.equal(g.p.mp,mp);assert.equal(g.cool.thunder,0);}
 g.enemies[0].x=900;g.action('thunder',{targetId:0});assert.equal(g.p.mp,mp);assert.equal(g.cool.thunder,0);
 g.enemies[0].x=620;g.action('thunder',{targetId:0});assert.equal(g.p.mp,mp-24);assert.equal(g.vfx.at(-1).x,620);assert.equal(g.vfx.at(-1).y,530);
});
test('targeted projectile spells respect walls and self AoE keeps original center',()=>{
 const g=setup();Object.assign(g.p,{x:730,y:650});Object.assign(g.enemies[0],{x:840,y:650});
 g.action('flame',{targetId:0});assert.equal(g.p.mp,60);assert.equal(g.cool.flame,0);
 Object.assign(g.p,{x:520,y:530});Object.assign(g.enemies[0],{x:620,y:530});
 g.action('frost',{targetId:0});assert.equal(g.vfx.at(-1).x,520);assert.equal(g.enemies[0].slow,3);
});
