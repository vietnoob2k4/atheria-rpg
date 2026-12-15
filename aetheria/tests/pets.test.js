import test from 'node:test';
import assert from 'node:assert/strict';
import { Game,freshPlayer,readSave,maxHp,maxMp } from '../dist/src/engine.js';
import { PETS,normalizePets } from '../dist/src/pets.js';
import { restoreCharacter } from '../lib/store.mjs';
import { blocked } from '../dist/src/world.js';
const petGame=id=>{const g=new Game({...freshPlayer(),pets:[id],pet:id});g.enemies=[];return g;};
test('pet shop validates location, funds, ownership and one equipped slot',()=>{
 const g=new Game();assert.equal(g.buyPet('wolf'),false);assert.equal(g.p.gold,1000);
 Object.assign(g.p,{x:680,y:740,gold:199});assert.equal(g.buyPet('wolf'),false);
 g.p.gold=1000;assert.equal(g.buyPet('wolf'),true);assert.equal(g.p.gold,800);assert.equal(g.p.pet,null);
 assert.equal(g.buyPet('wolf'),false);assert.equal(g.p.gold,800);assert.equal(g.buyPet('__proto__'),false);
 assert.equal(g.equipPet('drake'),false);assert.equal(g.equipPet('wolf'),true);assert.equal(g.petFollower.kind,'wolf');
 assert.equal(g.buyPet('sprite'),true);assert.equal(g.equipPet('sprite'),true);assert.equal(g.petFollower.kind,'sprite');assert.equal(g.p.pet,'sprite');assert.equal(g.p.pets.length,2);
 assert.equal(g.equipPet(null),true);assert.equal(g.petFollower,null);assert.equal(g.p.pets.length,2);
});
test('pet inventory survives local and DB restore and rejects forged equipped or unknown pets',()=>{
 const g=petGame('drake');let data;const storage={setItem:(_,v)=>data=v,getItem:()=>data};g.save(storage);
 for(const p of [readSave(storage),restoreCharacter(JSON.parse(data).player)]) {assert.deepEqual(p.pets,['drake']);assert.equal(p.pet,'drake');assert.equal(new Game(p).petFollower.kind,'drake');}
 assert.deepEqual(normalizePets({pets:['wolf','wolf',{},'__proto__','fake'],pet:'drake'}),{pets:['wolf'],pet:null});
 assert.deepEqual(normalizePets({}),{pets:[],pet:null});
});
test('damage pet prefers locked targets, awards kill once, and respects cooldown and walls',()=>{
 const g=petGame('drake'),pet=g.petFollower;
 g.enemies=[{id:0,x:pet.x+40,y:pet.y,hp:100,maxHp:100,type:'slime',dead:0},{id:1,x:pet.x+100,y:pet.y,hp:20,maxHp:100,type:'slime',dead:0}];
 g.selectTarget(1);const gold=g.p.gold;g.update(.05,false);assert.equal(g.enemies[1].dead,12);assert.equal(g.p.gold-gold,8);assert.equal(g.enemies[0].hp,100);
 g.update(.05,false);assert.equal(g.p.gold-gold,8);assert.equal(g.enemies[0].hp,100);
 g.petCooldown=0;Object.assign(g.p,{x:700,y:650});Object.assign(pet,{x:700,y:650});Object.assign(g.enemies[0],{x:840,y:650});g.update(.05,false);assert.equal(g.enemies[0].hp,100);
});
test('healing and mana pets support only their owner, cap values and cannot bypass cooldown by swapping',()=>{
 const heal=petGame('sprite');heal.p.hp=40;heal.update(.05,false);assert.equal(heal.p.hp,58);heal.update(.05,false);assert.equal(heal.p.hp,58);
 heal.petCooldown=0;heal.p.hp=maxHp(heal.p)-1;heal.update(.05,false);assert.equal(heal.p.hp,maxHp(heal.p));
 heal.petCooldown=0;heal.equipPet(null);heal.equipPet('sprite');heal.p.hp=40;heal.update(.05,false);assert.equal(heal.p.hp,40);assert.ok(heal.petCooldown>3);
 const fox=petGame('fox');fox.p.mp=0;fox.update(.05,false);assert.ok(fox.p.mp>=10 && fox.p.mp<11);const mp=fox.p.mp;fox.update(.05,false);assert.ok(fox.p.mp-mp<1);
 fox.petCooldown=0;fox.p.mp=maxMp(fox.p)-1;fox.update(.05,false);assert.equal(fox.p.mp,maxMp(fox.p));
});
test('equipped pet follows safely across bridge and returns after owner respawn',()=>{
 const g=petGame('wolf');g.p.x=1020;g.p.y=650;
 for(let i=0;i<500;i++) {g.update(.05,false);assert.equal(blocked(g.petFollower.x,g.petFollower.y),false);}
 assert.ok(Math.hypot(g.p.x-g.petFollower.x,g.p.y-g.petFollower.y)<45);
 g.petFollower.x=1740;g.petFollower.y=570;g.defeatPlayer();g.update(.05,false);assert.ok(Math.hypot(g.p.x-g.petFollower.x,g.p.y-g.petFollower.y)<45);assert.equal(g.p.pet,'wolf');
});
