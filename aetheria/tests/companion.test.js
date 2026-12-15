import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, readSave } from '../dist/src/engine.js';
import { NPCS, blocked, riverX } from '../dist/src/world.js';
import { restoreCharacter } from '../lib/store.mjs';
const recruit=()=>{const g=new Game();Object.assign(g.p,{x:640,y:610,gold:100});assert.equal(g.hireCompanion(),true);return g;};
test('hire costs 100, requires proximity and never charges twice',()=>{
 const g=new Game();g.p.gold=100;assert.equal(g.hireCompanion(),false);assert.equal(g.p.gold,100);
 Object.assign(g.p,{x:640,y:610,gold:99});assert.equal(g.hireCompanion(),false);assert.equal(g.p.gold,99);
 g.p.gold=100;assert.equal(g.hireCompanion(),true);assert.equal(g.p.gold,0);
 g.p.gold=100;assert.equal(g.hireCompanion(),false);assert.equal(g.p.gold,100);
});
test('hired companion survives local and DB character restoration',()=>{
 const g=recruit();let data;const storage={setItem:(_,v)=>data=v,getItem:()=>data};g.save(storage);
 for(const p of [readSave(storage),restoreCharacter(JSON.parse(data).player)]) {assert.equal(p.companion,true);assert.ok(new Game(p).companion);assert.equal(p.gold,0);}
 assert.equal(new Game().companion,null);assert.equal(restoreCharacter({companion:'true'}).companion,false);
});
test('AK shots respect range, walls, cooldown and award kill credit once',()=>{
 const g=recruit();g.p.quest=1;const a=g.companion,e={id:0,x:a.x+80,y:a.y,hp:12,maxHp:45,type:'slime',dead:0};g.enemies=[e];
 g.update(.05,false);assert.equal(e.dead,12);assert.equal(g.p.gold,8);assert.equal(g.p.xp,24);assert.equal(g.p.kills,1);
 g.update(.05,false);assert.equal(g.p.gold,8);e.dead=0;e.hp=45;g.update(.05,false);assert.equal(e.hp,45);
 a.cooldown=0;e.x=a.x+261;g.update(.05,false);assert.equal(e.hp,45);
 a.x=730;a.y=650;g.p.x=730;g.p.y=650;e.x=840;e.y=650;g.update(.05,false);assert.equal(e.hp,45);
});
test('follower crosses the bridge without walking through river or buildings',()=>{
 const g=recruit();g.enemies=[];Object.assign(g.p,{x:1020,y:650});let crossed=false;
 for(let i=0;i<500;i++) {g.update(.05,false);const a=g.companion;assert.equal(blocked(a.x,a.y),false);if(Math.abs(a.x-riverX(a.y))<40) {crossed=true;assert.ok(a.y>465 && a.y<555);}}
 assert.equal(crossed,true);assert.ok(Math.hypot(g.p.x-g.companion.x,g.p.y-g.companion.y)<55);
});

test('healer requires 100 gold nearby, coexists with soldier and persists',()=>{
 const g=recruit();g.p.gold=100;assert.equal(g.hireHealer(),false);
 Object.assign(g.p,{x:520,y:710,gold:99});assert.equal(g.hireHealer(),false);assert.equal(g.p.gold,99);
 g.p.gold=100;assert.equal(g.hireHealer(),true);assert.equal(g.p.gold,0);
 assert.ok(g.companion);assert.ok(g.healer);
 g.p.gold=100;assert.equal(g.hireHealer(),false);assert.equal(g.p.gold,100);
 let data;const storage={setItem:(_,v)=>data=v,getItem:()=>data};g.save(storage);
 for(const p of [readSave(storage),restoreCharacter(JSON.parse(data).player)]) {
   const restored=new Game(p);assert.equal(p.healer,true);assert.ok(restored.healer);assert.ok(restored.companion);
 }
 assert.equal(restoreCharacter({healer:'true'}).healer,false);assert.equal(new Game().healer,null);
});
test('healer restores 25 HP with cooldown, caps HP and skips full or dead owner',()=>{
 const g=new Game();Object.assign(g.p,{x:520,y:710,gold:100});g.hireHealer();g.enemies=[];
 g.update(.05,false);assert.equal(g.healer.cooldown,0);assert.equal(g.vfx.length,0);
 g.p.hp=40;g.update(.05,false);assert.equal(g.p.hp,65);assert.equal(g.healer.cooldown,3);assert.equal(g.vfx[0].type,'heal');
 g.update(.05,false);assert.equal(g.p.hp,65);
 for(let i=0;i<61;i++) g.update(.05,false);assert.equal(g.p.hp,90);
 g.healer.cooldown=0;g.p.hp=119;g.update(.05,false);assert.equal(g.p.hp,120);
 g.healer.cooldown=0;g.p.hp=0;g.update(.05,false);assert.equal(g.p.hp,0);
});
test('healer respects healing range and obstacles and follows over bridge',()=>{
 const g=new Game();Object.assign(g.p,{x:520,y:710,gold:100});g.hireHealer();g.enemies=[];
 Object.assign(g.p,{x:730,y:650,hp:30});Object.assign(g.healer,{x:840,y:650});
 g.update(.05,false);assert.equal(g.p.hp,30);
 Object.assign(g.p,{x:500,y:650});Object.assign(g.healer,{x:700,y:650});
 g.update(.05,false);assert.equal(g.p.hp,30);
 Object.assign(g.p,{x:1020,y:650,hp:120});Object.assign(g.healer,{x:640,y:610});
 for(let i=0;i<500;i++) {g.update(.05,false);assert.equal(blocked(g.healer.x,g.healer.y),false);}
 assert.ok(Math.hypot(g.p.x-g.healer.x,g.p.y-g.healer.y)<80);
});
