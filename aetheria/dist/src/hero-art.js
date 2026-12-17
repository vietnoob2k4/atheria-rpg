import {drawWeapon} from './weapon-art.js';
import {WEAPONS} from './weapons.js';
import {GEAR} from './equipment.js';
const GEAR_SHEET_IDX = {
  woodenShield: 0, ironShield: 1, guardianShield: 2, leather: 3, chain: 4, plate: 5,
  rangerHat: 6, ironHelm: 7, royalHelm: 8, blueCape: 9, redCape: 10, leatherBoots: 11, steelBoots: 12
};
const gearImg = typeof Image !== 'undefined' ? Object.assign(new Image(), { src: 'assets/gear.png' }) : null;
export function drawKnight(c,x,y,time=0,facing=1,weapon='unarmed',color='#518ca3',appearance={}) {
 const equipped=appearance.equippedGear || {};
 const armor=GEAR[equipped.armor] || (appearance.armor?GEAR[['leather','chain','plate'][appearance.armor-1]]:null);
 const helmet=GEAR[equipped.helmet],cape=GEAR[equipped.cape],boots=GEAR[equipped.boots];
 const walk=time?Math.sin(time*12)*2:0;
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(facing,1);
 const r=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(Math.round(x),Math.round(y),w,h);};
 c.fillStyle='#102a3570';c.beginPath();c.ellipse(0,2,20,6,0,0,Math.PI*2);c.fill();
 if(cape) {
  c.fillStyle=cape.color;c.strokeStyle='#26313a';c.lineWidth=3;c.beginPath();c.moveTo(-11,-43);c.lineTo(11,-40);c.lineTo(15,-5);c.lineTo(-20,-8+walk);c.closePath();c.fill();c.stroke();r(-16,-11,29,2,'#d3b27a');
 }
 for(const [lx,step] of [[-9,walk],[3,-walk]]) {
  r(lx-1,-19,9,18+step,'#24313b');r(lx,-18,6,15+step,'#415264');
  r(lx-2,-3+step,11,6,boots?boots.color:'#4a3933');r(lx,-3+step,7,2,boots?.slot==='boots'?'#b4b9aa':'#8b7762');
 }
 // Ordinary linen shirt; armor only appears when actually equipped.
 r(-13,-43,27,27,'#26333a');r(-11,-41,23,23,armor?armor.color:'#d7c8a5');
 r(-8,-39,16,17,armor?armor.slot==='armor'&&armor.tier===1?'#b18b64':'#c8dbd5':'#e8ddc1');
 r(-7,-38,3,15,armor?'#edf0d5':'#f3e9d0');r(8,-37,3,15,armor?'#6d8c93':'#b8a484');
 if(armor?.tier===2) for(let y=-37;y<-23;y+=4) for(let x=-5;x<8;x+=4)r(x,y,2,2,'#71888f');
 if(armor?.tier===3) {r(-17,-43,9,9,'#c3d5d4');r(10,-43,9,9,'#c3d5d4');r(-16,-43,7,2,'#f4efd6');r(11,-43,7,2,'#f4efd6');}
 r(-16,-39,6,11,armor?armor.color:'#d8caa9');r(-16,-29,5,12,'#dfae87');r(-17,-20,6,5,'#edc19b');
 // Bent sword arm: shoulder -> elbow -> wrist -> grip, without a floating weapon.
 r(12,-39,6,12,armor?armor.color:'#d8caa9');r(13,-29,6,9,'#dfae87');r(16,-24,7,5,'#eac09a');
 r(-12,-21,25,5,'#76533b');r(-2,-21,6,5,'#c8ac6d');
 // Bare face, black hair, visible eye and jaw line.
 r(-10,-62,22,22,'#23181c');r(-8,-60,18,20,'#e8b88e');r(-6,-55,15,12,'#f2caa4');
 r(-9,-63,20,6,'#1a1721');r(-7,-65,15,4,'#252130');r(-10,-59,4,7,'#1a1721');r(8,-59,3,5,'#1a1721');r(-6,-60,5,3,'#1a1721');r(-4,-64,10,1,'#474259');
 r(1,-52,3,4,'#1b212c');r(1,-52,1,1,'#ffffff');r(7,-52,2,4,'#1b212c');r(7,-52,1,1,'#ffffff');r(2,-45,5,1,'#b0725c');
 if(helmet) {
  const hat=equipped.helmet==='rangerHat';
  r(-12,-65,25,10,helmet.color);r(-10,-68,20,5,hat?'#b5936e':'#d4dfd7');
  if(hat)r(-16,-57,33,4,'#785538');
  else {r(-12,-57,4,15,'#7c969d');r(10,-57,4,15,'#7c969d');r(-11,-64,21,2,'#f1e9c8');}
  if(equipped.helmet==='royalHelm') {r(-4,-77,7,10,'#a94253');r(-3,-77,3,8,'#e68478');r(-13,-57,27,2,'#e7c779');}
 }
 if(weapon && weapon!=='unarmed') {
  const style=WEAPONS[weapon]?.style;
  const ranged=['ranged','shotgun'].includes(style),gripX=20,gripY=-22;
  c.save();c.translate(gripX,gripY);
  const kind=WEAPONS[weapon]?.kind;
  const idle=['sword','dagger'].includes(kind)?2.12:kind==='spear'?.18:.35;
  const angle=ranged?0:appearance.attackAnim>0?idle-Math.min(1,appearance.attackAnim/.25)*2.9:idle;
  c.rotate(angle);drawWeapon(c,weapon,-19,-7,1,1);c.restore();
  // Fingers overlap the handle rather than the blade.
  r(18,-24,6,5,'#f0c39e');r(20,-23,4,1,'#b58464');
  if(ranged) {r(-3,-31,17,5,'#e7b48d');r(9,-30,7,5,'#f0c39e');}
 }
 if(GEAR[equipped.shield]) {
  c.save();c.translate(-16,-26);c.rotate(-.1+walk*.025);
  drawShield(c,GEAR[equipped.shield],equipped.shield,0,0,1);c.restore();
 }
 c.restore();
}
export function drawShield(c,item,id,x=0,y=0,scale=1) {
 c.save();c.translate(x,y);c.scale(scale,scale);
 c.beginPath();
 if(id==='woodenShield') c.arc(0,0,14,0,Math.PI*2);
 else {c.moveTo(-14,-16);c.lineTo(14,-16);c.lineTo(13,4);c.quadraticCurveTo(10,14,0,19);c.quadraticCurveTo(-10,14,-13,4);c.closePath();}
 c.fillStyle=item.color;c.fill();c.strokeStyle=id==='guardianShield'?'#e5c67b':'#344852';c.lineWidth=3;c.stroke();
 c.fillStyle='#d3dce0';c.fillRect(-2,-11,4,23);c.fillRect(-8,-3,16,4);
 c.beginPath();c.arc(0,0,4,0,Math.PI*2);c.fillStyle=id==='guardianShield'?'#f6dc8c':'#718997';c.fill();c.restore();
}
export function drawGearIcon(canvas,id) {
 const item=GEAR[id];if(!item)return;
 const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);c.imageSmoothingEnabled=false;
 const idx = GEAR_SHEET_IDX[id];
 if (idx !== undefined && gearImg?.complete && gearImg.naturalWidth > 0) {
  c.drawImage(gearImg, idx * 64, 0, 64, 64, 0, 0, canvas.width, canvas.height);
  return;
 }
 c.save();c.scale(canvas.width/64,canvas.height/64);
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const base=item.color,edge='#1a2b35',shine='#e4deba';
 if(item.slot==='shield') {drawShield(c,item,id,32,30,1.35);}
 else if(item.slot==='armor') {
  r(13,15,38,37,edge);r(9,16,13,17,edge);r(42,16,13,17,edge);
  r(16,17,32,31,base);r(11,18,12,11,base);r(42,18,11,11,base);r(21,17,22,4,shine);r(29,20,4,26,'#67858b');
  if(item.tier===2) for(let y=24;y<46;y+=5) for(let x=20;x<46;x+=5)r(x,y,2,2,'#cbd8cb');
  if(item.tier===3) {r(10,14,15,8,'#d5e1d8');r(40,14,15,8,'#d5e1d8');r(20,24,6,18,'#edf0d8');}
  r(16,45,32,5,'#624533');r(28,44,9,7,'#dcbd79');
 } else if(item.slot==='helmet') {
  r(14,19,36,31,edge);r(17,15,30,32,base);r(20,13,23,7,shine);r(20,28,25,15,'#253e46');r(27,28,5,12,base);
  if(id==='rangerHat')r(8,34,48,6,base);else {r(16,31,6,19,base);r(44,31,6,19,base);}
  if(id==='royalHelm') {r(28,3,8,12,'#c25e68');r(28,24,20,3,'#e5c77d');}
 } else if(item.slot==='cape') {
  c.beginPath();c.moveTo(23,12);c.lineTo(43,12);c.lineTo(54,51);c.lineTo(12,51);c.closePath();c.fillStyle=edge;c.fill();
  c.beginPath();c.moveTo(25,15);c.lineTo(40,15);c.lineTo(50,48);c.lineTo(16,48);c.closePath();c.fillStyle=base;c.fill();r(21,45,25,3,shine);r(25,15,14,3,'#dfc58b');r(29,23,4,20,'#ffffff22');
 } else {for(const x of [12,35]) {r(x,17,15,35,edge);r(x+2,20,11,24,base);r(x+2,42,18,9,base);r(x+3,22,9,3,shine);r(x,50,21,3,'#172830');}}
 c.restore();
}

export function drawHudPortrait(canvas,p) {
 const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);c.save();c.scale(canvas.width/48,canvas.height/60);
 c.fillStyle='#1b3440';c.fillRect(0,0,48,60);c.translate(23,96);c.scale(1.3,1.3);
 drawKnight(c,0,0,0,1,'unarmed','#518ca3',p);c.restore();
}
