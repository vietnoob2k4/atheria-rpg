import test from 'node:test';
import assert from 'node:assert/strict';
import { Renderer } from '../dist/src/render.js';
import { Game } from '../dist/src/engine.js';

// Exercise the real render loop across the old alternating visibility boundary.
test('player and name remain visible on every frame while protected after damage',()=>{
 const labels=[],gradient={addColorStop(){}};
 const ctx=new Proxy({}, {get(target,key){
   if(key==='createLinearGradient' || key==='createRadialGradient') return ()=>gradient;
   if(key==='fillText') return text=>labels.push(text);
   return target[key] ?? (()=>{});
 },set(target,key,value){target[key]=value;return true;}});
 const r=Object.create(Renderer.prototype);
 Object.assign(r,{canvas:{width:400,height:300,getBoundingClientRect:()=>({width:660,height:495})},ctx,cam:{x:0,y:0},terrain:{}});
 for(const method of ['tree','healer','soldier','guard','npcProp','enemy','drawSkillEffects','drawCaveAmbience','drawDaylight','drawMini']) r[method]=()=>{};
 let heroDraws=0;r.person=(c,x,y,color,time,facing,hero)=>{if(hero) heroDraws++;};
 const game=new Game();game.enemies=[];game.guards=[];game.invulnerable=.45;
 for(let frame=0;frame<60;frame++) {
   game.time=frame/60;labels.length=0;
   const before=heroDraws;r.render(game);
   assert.equal(heroDraws-before,1,`hero must be drawn at frame ${frame}`);
   assert.ok(labels.includes(game.p.name),`name must be drawn at frame ${frame}`);
 }
 game.invulnerable=0;const before=heroDraws;r.render(game);assert.equal(heroDraws-before,1);
});

test('pointer coordinates account for the fitted map zoom and canvas offset',()=>{
 const r=Object.create(Renderer.prototype);
 r.canvas={width:2560,height:1440,getBoundingClientRect:()=>({left:20,top:30,width:1280,height:720})};
 r.viewW=640;r.viewH=360;r.cam={x:880,y:200};
 assert.deepEqual(r.screenToWorld(660,390),{x:1200,y:380});
 assert.deepEqual(r.screenToWorld(20,30),{x:880,y:200});
});
