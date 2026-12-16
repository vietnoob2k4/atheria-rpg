import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, readSave, SAVE_KEY, maxHp } from '../dist/src/engine.js';
import { WEAPONS, attackDamage, ownedWeapons } from '../dist/src/weapons.js';

function arena(id,points) {
  const g=new Game();
  Object.assign(g.p,{x:1000,y:520,weapon:id,weapons:Object.keys(WEAPONS)});
  g.enemies=points.map(([x,y],i)=>({...g.enemies[i%g.enemies.length],id:i,x:1000+x,y:520+y,hp:2000,maxHp:2000}));
  return g;
}
function recover(g) {g.cool.attack=0;g.attackAnim=0;}
test('weapon classes and unarmed combat have finite distinct combat properties',()=>{
  assert.equal(new Set(Object.values(WEAPONS).map(w=>w.kind)).size,11);
  for(const [id,w] of Object.entries(WEAPONS)) {
    const g=arena(id,[[10,0]]);g.action('attack');
    assert.ok(g.enemies[0].hp<2000,id);
    assert.equal(g.cool.attack,w.cooldown);
    const hp=g.enemies[0].hp;g.action('attack');assert.equal(g.enemies[0].hp,hp);
  }
});
test('buying requires Orin and enough gold, duplicate/unknown purchases never spend gold',()=>{
  const g=new Game();g.p.gold=500;
  assert.equal(g.buyWeapon('bow'),false);assert.equal(g.p.gold,500);
  g.p.x=280;g.p.y=620;
  g.p.gold=WEAPONS.bow.price-1;
  assert.equal(g.buyWeapon('bow'),false);
  g.p.gold=500;
  assert.equal(g.buyWeapon('bow'),true);
  assert.equal(g.p.gold,500-WEAPONS.bow.price);
  assert.equal(g.p.weapon,'unarmed','purchase does not equip automatically');
  assert.equal(g.buyWeapon('bow'),false);
  assert.equal(g.buyWeapon('__proto__'),false);
  assert.equal(g.p.gold,500-WEAPONS.bow.price);
  assert.equal(g.p.weapons.filter(id=>id==='bow').length,1);
});
test('one equipped slot, only owned items, no switching to bypass cooldown or stack stats',()=>{
  const g=arena('axe',[[10,0]]);
  g.p.weapons=['sword','axe','dagger','hammerSickle'];
  assert.equal(g.equipWeapon('ak'),false);
  assert.equal(g.equipWeapon(['axe','dagger']),false);
  g.action('attack');
  assert.equal(g.equipWeapon('dagger'),false);
  recover(g);assert.equal(g.equipWeapon('dagger'),true);
  assert.equal(g.p.weapon,'dagger');assert.equal(attackDamage(g.p),15);
  assert.equal(g.equipWeapon('hammerSickle'),true);
  assert.equal(g.p.weapon,'hammerSickle');assert.equal(typeof g.p.weapon,'string');
});
test('old numeric saves migrate; new equipment and ownership survive roundtrip',()=>{
  const read=player=>readSave({getItem:()=>JSON.stringify({version:1,player})});
  const old=read({weapon:1});assert.equal(old.weapon,'ironSword');assert.ok(old.weapons.includes('ironSword'));
  const fresh=read({weapon:0});assert.equal(fresh.weapon,'sword');
  const g=arena('ak',[]),storage={value:null,getItem(){return this.value;},setItem(k,v){assert.equal(k,SAVE_KEY);this.value=v;}};
  g.save(storage);assert.equal(readSave(storage).weapon,'ak');assert.deepEqual([...readSave(storage).weapons].sort(),Object.keys(WEAPONS).sort());
  const unsafe=read({weapon:'ak',weapons:['__proto__','unknown','sword','sword']});
  assert.equal(unsafe.weapon,'sword');assert.deepEqual(unsafe.weapons,['sword']);
  const pair=read({weapon:['axe','ak'],weapons:['axe','ak']});assert.equal(pair.weapon,'sword');
});
test('spear pierces a narrow forward line and axe has a higher target cap than sword',()=>{
  const spear=arena('spear',[[50,0],[120,0],[-30,0],[70,30],[136,0]]);
  spear.action('attack');
  assert.ok(spear.enemies[0].hp<2000);assert.ok(spear.enemies[1].hp<2000);
  for(const i of [2,3,4]) assert.equal(spear.enemies[i].hp,2000);
  const points=Array.from({length:6},(_,i)=>[10+i*5,0]);
  const sword=arena('sword',points),axe=arena('axe',points);
  sword.action('attack');axe.action('attack');
  assert.equal(sword.enemies.filter(e=>e.hp<2000).length,3);
  assert.equal(axe.enemies.filter(e=>e.hp<2000).length,5);
});
test('dagger crits every third swing and resets combo on equipment change',()=>{
  const g=arena('dagger',[[10,0]]),damage=attackDamage(g.p);
  for(let i=0;i<3;i++) {recover(g);g.action('attack');}
  assert.equal(g.enemies[0].hp,2000-damage*4);
  recover(g);g.equipWeapon('sword');g.equipWeapon('dagger');g.action('attack');
  assert.equal(g.enemies[0].hp,2000-damage*5);
});
test('hammer stun stops movement and attacks, then expires',()=>{
  const g=arena('hammer',[[10,0]]);g.action('attack');
  const e=g.enemies[0],hp=g.p.hp,x=e.x,y=e.y;
  assert.equal(e.stun,.6);g.updateCombatAI(.1);
  assert.equal(g.p.hp,hp);assert.equal(e.x,x);assert.equal(e.y,y);
  for(let i=0;i<7;i++) g.updateCombatAI(.1);
  assert.equal(e.stun,0);assert.ok(g.p.hp<hp);
});
test('hammer-sickle lifesteal uses actual damage, excludes dead targets and caps max HP',()=>{
  const g=arena('hammerSickle',[[10,0],[20,0]]);
  g.p.hp=50;g.enemies[0].hp=1;g.enemies[1].dead=12;
  g.action('attack');assert.equal(g.p.hp,50.15);
  recover(g);g.enemies[0].dead=0;g.enemies[0].hp=2000;g.p.hp=119.9;
  g.action('attack');assert.equal(g.p.hp,maxHp(g.p));
});
test('bow/AK auto-target one visible enemy and cannot shoot through river or beyond range',()=>{
  for(const id of ['bow','ak']) {
    const g=arena(id,[[120,0],[160,0],[WEAPONS[id].range+1,0]]);
    g.action('attack');assert.ok(g.enemies[0].hp<2000);
    assert.equal(g.enemies[1].hp,2000);assert.equal(g.enemies[2].hp,2000);
    const across=arena(id,[]);across.p.x=710;across.p.y=150;
    across.enemies=[{...g.enemies[0],hp:2000,x:890,y:150}];
    across.action('attack');assert.equal(across.enemies[0].hp,2000);
  }
});

test('red-gold radiance requires equipped hammer-sickle, costs mana and respects cooldown',()=>{
  for(const id of ['sword','ak']) {
    const g=arena(id,[[10,0]]);
    g.action('radiance');
    assert.equal(g.p.mp,60);assert.equal(g.cool.radiance,0);assert.equal(g.vfx.length,0);
    assert.equal(g.enemies[0].hp,2000);
  }
  const g=arena('hammerSickle',[[10,0]]);
  g.p.mp=29;g.action('radiance');
  assert.equal(g.p.mp,29);assert.equal(g.cool.radiance,0);assert.equal(g.vfx.length,0);
  g.p.mp=60;g.action('radiance');
  assert.equal(g.p.mp,30);assert.equal(g.cool.radiance,12);
  const hp=g.enemies[0].hp;
  g.action('radiance');assert.equal(g.enemies[0].hp,hp);assert.equal(g.p.mp,30);
  g.attackAnim=0;g.equipWeapon('sword');g.equipWeapon('hammerSickle');
  g.action('radiance');assert.equal(g.enemies[0].hp,hp);
});

test('radiance hits every monster in a true 10 metre circle, including the boundary',()=>{
  const g=arena('hammerSickle',[[0,0],[200,0],[0,200],[-200,0],[0,-200],[141,141],[201,0],[150,150]]);
  g.action('radiance');
  for(let i=0;i<6;i++) assert.equal(g.enemies[i].hp,1937,`inside target ${i}`);
  for(const i of [6,7]) assert.equal(g.enemies[i].hp,2000,`outside target ${i}`);
  const effect=g.vfx.find(v=>v.type==='radiance');
  assert.equal(effect.radius,200);assert.equal(effect.x,g.p.x);assert.equal(effect.y,g.p.y);
  for(let i=0;i<34;i++) g.update(.05,false);
  assert.equal(g.vfx.some(v=>v.type==='radiance'),false);
});
