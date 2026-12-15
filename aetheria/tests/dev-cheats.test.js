import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, readSave } from '../dist/src/engine.js';

test('development resources are unlimited without Infinity values or bypassing combat rules',()=>{
  const g=new Game();
  Object.assign(g.p,{mp:0,gold:0,x:280,y:620});g.enemies=[];
  g.setDevCheats(true);
  g.action('nova');assert.equal(g.p.mp,0);assert.equal(g.cool.nova,16);
  g.action('nova');assert.equal(g.vfx.length,1,'cooldown is still enforced');
  g.action('radiance');assert.equal(g.cool.radiance,0,'weapon requirement remains enforced');
  g.action('dash');assert.equal(g.p.mp,0);assert.equal(g.cool.dash,3);
  assert.equal(g.equipWeapon('ak'),false,'ownership remains enforced');
  g.p.x=280;g.p.y=620;
  assert.equal(g.buyWeapon('ak'),true);assert.equal(g.p.gold,0);
  assert.equal(g.spendGold(15),true);assert.equal(g.p.gold,0);
  const storage={value:null,setItem(_k,value){this.value=value;},getItem(){return this.value;}};
  g.save(storage);
  const saved=JSON.parse(storage.value);
  assert.equal(saved.player.gold,0);assert.equal(saved.player.mp,0);
  assert.equal('devCheats' in saved.player,false);
  const restored=new Game(readSave(storage));assert.equal(restored.devCheats,false);
  g.setDevCheats(false);
  assert.equal(g.canSpendGold(15),false);assert.equal(g.spendGold(15),false);
  g.cool.nova=0;g.action('nova');assert.equal(g.cool.nova,0);
});
