import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../dist/src/engine.js';
import {NPCS,blocked} from '../dist/src/world.js';
import {updateRiflewoman} from '../dist/src/companion.js';
import {mapAt} from '../dist/src/maps.js';
const npc=NPCS.find(n=>n.id==='snow_ranger');
test('Yuna is at the snow entrance and only recruits nearby, for free, once',()=>{
 const g=new Game();assert.equal(mapAt(npc).id,'snow');assert.equal(blocked(npc.x,npc.y),false);
 assert.equal(g.inviteRiflewoman(),false);Object.assign(g.p,{x:npc.x,y:npc.y+25});
 const gold=g.p.gold;assert.equal(g.inviteRiflewoman(),true);assert.equal(g.p.gold,gold);assert.equal(g.inviteRiflewoman(),false);
});
test('riflewoman follows, shoots targets in sight, respects cooldown and awards owner kills',()=>{
 const g=new Game();Object.assign(g.p,{x:npc.x,y:npc.y});g.inviteRiflewoman();
 const e={id:999,type:'snowWolf',x:4235,y:740,hp:42,maxHp:42,dead:0};g.enemies=[e];
 const gold=g.p.gold;updateRiflewoman(g,.1);assert.equal(e.hp,0);assert.ok(e.dead>0);assert.ok(g.p.gold>gold);
 e.hp=100;e.dead=0;updateRiflewoman(g,.1);assert.equal(e.hp,100);
 g.rifleAlly.cooldown=0;g.clearShot=()=>false;updateRiflewoman(g,.1);assert.equal(e.hp,100);
});
test('riflewoman follows map transitions and leaves after defeat',()=>{
 const g=new Game();Object.assign(g.p,{x:npc.x,y:npc.y});g.inviteRiflewoman();g.p.y=991;g.keys.add('s');g.update(.05,false);
 assert.equal(mapAt(g.p).id,'village');assert.equal(g.rifleAlly.x,g.p.x);
 g.defeatPlayer();assert.equal(g.p.rifleAlly,false);assert.equal(g.rifleAlly,null);
});
