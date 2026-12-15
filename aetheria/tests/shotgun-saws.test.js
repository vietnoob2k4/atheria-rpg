import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../dist/src/engine.js';
import { WEAPONS } from '../dist/src/weapons.js';
import { orbitBladePositions,SAW_ORBIT } from '../dist/src/saw-orbit.js';
const arena=points=>{const g=new Game();Object.assign(g.p,{x:1000,y:520,weapon:'shotgun',weapons:['sword','shotgun']});g.enemies=points.map(([x,y],id)=>({id,x:g.p.x+x,y:g.p.y+y,hp:1000,maxHp:1000,type:'slime',dead:0}));return g;};
test('shotgun hits a front cone with falloff, target cap, cooldown and blocked shots',()=>{
 const g=arena([[25,0],[185,0],[70,70],[-40,0],[150,55],[70,0],[80,0],[90,0]]);g.action('attack');
 assert.ok(1000-g.enemies[0].hp>1000-g.enemies[1].hp);assert.equal(g.enemies[2].hp,1000);assert.equal(g.enemies[3].hp,1000);
 assert.ok(g.enemies.filter(e=>e.hp<1000).length<=5);assert.equal(g.cool.attack,WEAPONS.shotgun.cooldown);
 const hp=g.enemies[0].hp;g.action('attack');assert.equal(g.enemies[0].hp,hp);
 const walls=arena([[140,0]]);walls.p.x=700;walls.p.y=650;walls.enemies[0].x=840;walls.enemies[0].y=650;walls.action('attack');assert.equal(walls.enemies[0].hp,1000);
 const aim=arena([[0,100],[80,0]]);aim.action('attack',{targetId:0});assert.ok(aim.enemies[0].hp<1000);assert.equal(aim.enemies[1].hp,1000);
});
test('saw orbit is timed contact damage, not immediate damage to every nearby monster',()=>{
 const g=arena([[85,4],[0,0],[170,0]]);g.action('orbitSaw');assert.equal(g.p.mp,32);assert.equal(g.cool.orbitSaw,14);assert.ok(g.orbitSaws);
 assert.ok(g.enemies.every(e=>e.hp===1000));g.update(.05,false);assert.ok(g.enemies[0].hp<1000);assert.equal(g.enemies[1].hp,1000);assert.equal(g.enemies[2].hp,1000);
 const hp=g.enemies[0].hp;for(let i=0;i<6;i++) {const blade=orbitBladePositions(g.orbitSaws)[0];Object.assign(g.enemies[0],{x:blade.x,y:blade.y});g.update(.05,false);}assert.equal(g.enemies[0].hp,hp);
 const active=g.orbitSaws;g.action('orbitSaw');assert.equal(g.orbitSaws,active);
 for(let i=0;i<120;i++) g.update(.05,false);assert.equal(g.orbitSaws,null);const final=g.enemies.map(e=>e.hp);g.update(.05,false);assert.deepEqual(g.enemies.map(e=>e.hp),final);
});
test('orbit follows movement, respects walls, pays once, awards kills once and stops on defeat',()=>{
 const g=arena([[85,4]]);g.enemies[0].hp=1;const gold=g.p.gold;g.action('orbitSaw',{targetId:null});g.update(.05,false);assert.equal(g.p.gold-gold,8);g.update(.05,false);assert.equal(g.p.gold-gold,8);
 g.keys.add('d');g.update(.05,false);assert.equal(g.orbitSaws.x,g.p.x);g.defeatPlayer();assert.equal(g.orbitSaws,null);
 const poor=arena([]);poor.p.mp=0;poor.action('orbitSaw');assert.equal(poor.orbitSaws,null);assert.equal(poor.cool.orbitSaw,0);
 const wall=arena([]);Object.assign(wall.p,{x:700,y:650});wall.action('orbitSaw');const blade=orbitBladePositions({...wall.orbitSaws,x:700,y:650},.02)[0];wall.enemies=[{id:1,x:blade.x,y:blade.y,hp:1000,type:'slime',dead:0}];wall.update(.05,false);assert.equal(wall.enemies[0].hp,1000);
 assert.equal(SAW_ORBIT.blades,3);
});
