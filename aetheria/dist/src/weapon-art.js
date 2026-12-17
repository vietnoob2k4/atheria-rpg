import { WEAPONS } from './weapons.js';
const WEAPON_SHEET_IDX = {
  sword: 0, ironSword: 1, spear: 2, dagger: 3, bow: 4, axe: 5, hammer: 6,
  chainsaw: 7, hammerSickle: 8, ak: 9, shotgun: 10, sakuraKatana: 11, infernoBlade: 12
};
const weaponImg = typeof Image !== 'undefined' ? Object.assign(new Image(), { src: 'assets/weapons.png' }) : null;
export function drawWeapon(c,id,x,y,scale=1,facing=1) {
  const idx = WEAPON_SHEET_IDX[id];
  if (idx !== undefined && weaponImg?.complete && weaponImg.naturalWidth > 0) {
    c.save(); c.translate(x, y); c.scale(scale * facing, scale);
    c.drawImage(weaponImg, idx * 96, 0, 96, 96, -12, -48, 56, 56);
    c.restore();
    return;
  }
  const kind=(WEAPONS[id] || WEAPONS.sword).kind;
  c.save();c.translate(x,y);c.scale(scale*facing,scale);
  const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  const steel='#d5e8e8',shade='#688a9a',wood='#956b45',gold='#e7bf72';
  if(kind==='unarmed') {r(12,-20,16,14,'#e7b891');r(10,-17,5,8,'#ba8b6c');r(13,-22,3,5,'#f0cba5');r(17,-22,3,5,'#f0cba5');r(21,-22,3,5,'#f0cba5');}
  else if(kind==='sword' || kind==='dagger') {
    const length=kind==='dagger'?15:32;
    r(17,-length,4,length,shade);r(18,-length,2,length-3,steel);
    r(18,-length-3,2,3,'#f1ffff');r(13,0,12,3,gold);r(17,3,4,9,wood);
  } else if(kind==='spear') {
    r(18,-40,3,57,wood);r(18,-40,1,44,gold);
    r(16,-45,7,12,shade);r(18,-54,3,16,steel);r(17,-49,5,7,steel);
    r(15,-34,10,3,'#66d1a7');
  } else if(kind==='bow') {
    r(17,-25,3,30,wood);r(20,-30,3,6,wood);r(23,-24,3,9,gold);
    r(26,-15,3,13,wood);r(23,-2,3,9,gold);r(20,6,3,6,wood);
    r(19,-27,1,36,'#d4edb0');r(13,-10,26,2,steel);r(36,-12,5,6,gold);
  } else if(kind==='axe') {
    r(17,-30,4,42,wood);r(18,-27,1,31,gold);
    r(10,-30,22,16,shade);r(26,-32,9,20,steel);r(31,-30,5,16,'#f0ffff');
  } else if(kind==='hammer') {
    r(18,-24,4,38,wood);r(17,-30,6,8,gold);
    r(6,-36,31,16,shade);r(8,-34,27,5,steel);r(5,-36,4,16,gold);r(34,-36,4,16,gold);
  } else if(kind==='chainsaw') {
    r(12,-11,18,16,'#d8833c');r(12,-10,5,10,'#f8c85d');r(16,-17,12,5,'#354852');
    r(28,-10,29,13,shade);r(30,-8,25,8,steel);r(31,-6,21,3,'#556471');
    for(let i=29;i<57;i+=5) {r(i,-12,3,3,'#e8edf0');r(i,3,3,3,'#e8edf0');}
    r(9,-4,4,14,'#3b4954');
  } else if(kind==='hammerSickle') {
    drawCrossedHammerSickle(c,18,-8);
  } else if(kind==='shotgun') {
    r(6,-8,15,9,wood);r(5,-2,7,7,wood);r(18,-12,18,9,'#485b63');
    r(32,-13,28,4,steel);r(32,-8,28,3,shade);r(36,-5,15,5,wood);
    r(22,-4,5,8,'#36434c');r(54,-16,4,4,'#aabfc2');r(59,-13,3,9,'#2c3943');
  } else if(kind==='sakuraKatana') {
    r(18,-42,3,44,'#ff9ac8');r(19,-42,2,42,'#fff0f7');r(18,-46,2,5,'#ffffff');
    r(13,1,12,3,'#e7bf72');r(17,4,4,10,'#8c385a');r(17,13,4,3,'#ff85b3');
  } else if(kind==='infernoBlade') {
    // Double-headed fiery battleaxe
    r(18,-44,4,58,'#42161b');r(19,-42,2,54,'#ffd24d');
    r(4,-42,14,18,'#b8241e');r(2,-40,6,14,'#ff6e26');r(1,-38,3,10,'#ffe48f');
    r(22,-42,14,18,'#b8241e');r(32,-40,6,14,'#ff6e26');r(36,-38,3,10,'#ffe48f');
    r(15,-37,10,8,'#ffd24d');
  } else if(kind==='ak') {
    r(10,-15,26,8,'#3b4b4e');r(28,-14,17,6,wood);r(44,-13,15,3,steel);
    r(8,-12,10,11,wood);r(7,-6,5,7,wood);r(19,-7,5,11,'#36434c');
    r(28,-6,7,11,'#6e8184');r(31,3,6,5,'#4f636c');r(24,-18,14,3,'#83969a');
  }
  c.restore();
}

// The two tools form one red-and-gold crossed weapon, in hand and in its sigil.
export function drawCrossedHammerSickle(c,x,y,scale=1) {
  c.save();c.translate(x,y);c.scale(scale,scale);
  const line=(x1,y1,x2,y2,color,width)=>{
    c.strokeStyle=color;c.lineWidth=width;c.lineCap='square';
    c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
  };
  // Gold sickle runs from upper-left to lower-right.
  line(-10,-14,15,17,'#a53538',6);
  line(-10,-14,10,11,'#ffd65c',3);
  c.strokeStyle='#ffd65c';c.lineWidth=5;c.lineCap='butt';
  c.beginPath();c.arc(-7,-16,13,Math.PI*.72,Math.PI*1.94);c.stroke();
  c.strokeStyle='#fff0a2';c.lineWidth=1;
  c.beginPath();c.arc(-7,-16,15,Math.PI*.75,Math.PI*1.92);c.stroke();
  // Red hammer crosses the sickle at the centre.
  line(-15,17,12,-17,'#7f242d',6);
  line(-15,17,12,-17,'#f34d47',3);
  c.save();c.translate(12,-17);c.rotate(Math.PI/4);
  c.fillStyle='#ffcf52';c.fillRect(-13,-6,26,12);
  c.fillStyle='#dc383f';c.fillRect(-10,-4,20,9);
  c.fillStyle='#ff8270';c.fillRect(-9,-4,18,2);
  c.restore();
  c.fillStyle='#ffe69a';c.fillRect(-2,-2,4,4);
  c.restore();
}
