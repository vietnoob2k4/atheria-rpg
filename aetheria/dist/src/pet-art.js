import { PETS } from './pets.js';
const PET_SHEET = { wolf: [0, 3], sprite: [1, 3], fox: [2, 3], drake: [3, 2] };
const petImg = typeof Image !== 'undefined' ? Object.assign(new Image(), { src: 'assets/pets.png' }) : null;
export function drawPet(c,pet,time,r) {
 const id=pet.kind;if(!Object.hasOwn(PETS,id)) return;
 if (petImg?.complete && petImg.naturalWidth > 0 && PET_SHEET[id]) {
  const [row, frames] = PET_SHEET[id];
  const col = pet.walking ? (frames > 1 ? 1 : 0) : (Math.floor(time * 2) % frames);
  c.save();
  c.fillStyle = '#223b3d55';
  c.beginPath(); c.ellipse(pet.x, pet.y + 1, 15, 5, 0, 0, Math.PI * 2); c.fill();
  c.translate(Math.round(pet.x), Math.round(pet.y));
  c.scale(pet.facing === -1 ? -1 : 1, 1);
  c.drawImage(petImg, col * 96, row * 96, 96, 96, -24, -46, 48, 48);
  c.restore();
  return;
 }
 const x=pet.x,y=pet.y,bob=Math.round(Math.sin(time*(pet.walking?10:3))*2),face=pet.facing===-1?-1:1;
 const p=(dx,dy,w,h,col)=>r(x+(face===1?dx:-dx-w),y+dy+bob,w,h,col);
 p(-16,-1,32,5,'#223b3d55');
 if(id==='wolf') {
  p(-16,-17,29,13,'#8299a4');p(-12,-22,23,10,'#bdcfd3');p(7,-28,16,15,'#b4cad0');
  p(9,-34,5,9,'#8199a4');p(19,-33,5,8,'#8199a4');p(18,-20,12,6,'#dbe7de');p(28,-21,3,4,'#31424c');
  p(15,-25,3,3,'#e8d47b');p(-25,-26,13,8,'#a9c1cb');p(-29,-31,8,7,'#e2eae0');
  for(const dx of [-13,4]) p(dx,-7,5,9,'#718894');p(7,-15,7,3,'#659baa');
 } else if(id==='fox') {
  p(-20,-20,17,17,'#7b80b1');p(-26,-27,13,14,'#bac5f4');p(-28,-30,7,8,'#e8e4ff');
  p(-12,-17,26,14,'#b5bdec');p(6,-25,18,17,'#cad0ef');p(7,-36,6,14,'#c6d1f4');p(19,-36,6,14,'#c6d1f4');
  p(9,-33,2,8,'#a981bc');p(21,-33,2,8,'#a981bc');p(11,-19,3,3,'#5e648e');p(21,-19,3,3,'#5e648e');
  p(17,-14,8,5,'#f1edff');p(22,-14,3,3,'#505476');p(-9,-4,5,6,'#7c85b1');p(7,-4,5,6,'#7c85b1');
  p(0,-17,5,5,'#e6e4ff');
 } else if(id==='sprite') {
  p(-21,-34,16,15,'#91d7cb99');p(8,-34,16,15,'#b7efdaaa');p(-16,-18,30,9,'#73bf9899');
  p(-7,-34,16,14,'#ffe0ba');p(-9,-38,19,7,'#83b876');p(-5,-43,10,8,'#b9db8c');p(3,-45,8,5,'#83b876');
  p(-7,-20,16,15,'#86c28b');p(-12,-9,25,5,'#c4e6a4');p(-2,-30,2,2,'#46604a');p(5,-30,2,2,'#46604a');
  p(15,-24,3,21,'#a58e61');p(12,-29,9,7,'#dcf4b1');p(15,-32,3,13,'#ecffd8');
 } else {
  p(-17,-24,12,19,'#b6584f');p(-25,-29,10,15,'#df8565');p(8,-27,14,18,'#b6584f');p(19,-33,10,19,'#df8565');
  p(-13,-22,29,20,'#dc835a');p(-6,-16,17,12,'#efc783');p(4,-36,21,19,'#eb9e68');p(18,-27,13,9,'#eeb77d');
  p(8,-44,4,11,'#f4d995');p(20,-44,4,11,'#f4d995');p(16,-32,4,4,'#482e30');p(17,-32,2,2,'#ffe18b');
  p(-25,-15,15,6,'#c9714e');p(-30,-20,9,7,'#e5b66b');p(-12,-4,6,7,'#9e5643');p(8,-4,6,7,'#9e5643');
 }
}
