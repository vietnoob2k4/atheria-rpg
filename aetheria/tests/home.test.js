import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, freshPlayer, readSave, SAVE_KEY } from '../dist/src/engine.js';
import { HOME, homeBlocked } from '../dist/src/home.js';

test('player can enter and exit their house in the village and save persists scene', () => {
  const g = new Game(freshPlayer());
  g.p.x = HOME.outside.x;
  g.p.y = HOME.outside.y;
  assert.equal(g.changeHome(true), true);
  assert.equal(g.p.scene, 'home');
  assert.equal(homeBlocked(g.p.x, g.p.y), false);

  const store = new Map();
  g.save({ setItem: (k, v) => store.set(k, v) });
  const loaded = readSave({ getItem: k => store.get(k) });
  assert.equal(loaded.scene, 'home');

  g.p.x = HOME.exit.x;
  g.p.y = HOME.exit.y;
  assert.equal(g.changeHome(false), true);
  assert.equal(g.p.scene, 'world');
});

test('house transition requires its door and never allows entry from arena', () => {
  const g=new Game();
  Object.assign(g.p,{x:900,y:900});assert.equal(g.changeHome(true),false);
  Object.assign(g.p,{...HOME.outside,scene:'arena'});assert.equal(g.changeHome(true),false);
  g.p.scene='world';g.keys.add('w');g.target={x:100,y:100};
  assert.equal(g.changeHome(true),true);assert.equal(g.keys.size,0);assert.equal(g.target,null);
  Object.assign(g.p,{x:400,y:300});assert.equal(g.changeHome(false),false);
});

test('home walls and furniture block movement, and outdoor combat cannot target residents', () => {
  const g=new Game();Object.assign(g.p,HOME.outside);g.changeHome(true);
  assert.equal(homeBlocked(20,300),true);assert.equal(homeBlocked(150,180),true);
  const enemy=g.enemies[0];Object.assign(enemy,{x:g.p.x,y:g.p.y,dead:false,hp:100});
  assert.equal(g.selectTarget(enemy.id),false);
  const hp=g.p.hp,enemyHp=enemy.hp;g.action('attack');g.updateCombatAI(.1,[enemy]);
  assert.equal(g.p.hp,hp);assert.equal(enemy.hp,enemyHp);
});

test('Yuna cabin has its own door, saved interior identity and return location',async()=>{
 const {YUNA_CABIN}=await import('../dist/src/snow.js');const {blocked}=await import('../dist/src/world.js');
 const g=new Game();assert.equal(g.changeHome(true,'yuna'),false);
 Object.assign(g.p,YUNA_CABIN.outside);assert.equal(g.nearestNPC().id,'yuna-home-entry');
 assert.equal(g.changeHome(true),false);assert.equal(g.changeHome(true,'yuna'),true);assert.equal(g.p.homeId,'yuna');
 const data=new Map();g.save({setItem:(k,v)=>data.set(k,v)});const restored=readSave({getItem:k=>data.get(k)});
 assert.equal(restored.scene,'home');assert.equal(restored.homeId,'yuna');
 Object.assign(g.p,HOME.exit);assert.equal(g.changeHome(false),true);assert.equal(g.p.scene,'world');
 assert.equal(g.p.x,YUNA_CABIN.outside.x);assert.equal(g.p.y,YUNA_CABIN.outside.y);
 assert.equal(blocked(g.p.x,g.p.y),false);assert.equal(blocked(YUNA_CABIN.x+60,YUNA_CABIN.y+80),true);
 assert.equal(blocked(YUNA_CABIN.fire.x,YUNA_CABIN.fire.y),true);
});
