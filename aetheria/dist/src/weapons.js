import { attributeBonus } from './attributes.js';
export const WORLD_UNITS_PER_METRE = 20;
// Shared by client and authoritative server. One equipped id, separate ownership list.
export const WEAPONS = Object.freeze({
  unarmed:{name:'Tay không',kind:'unarmed',icon:'✊',damage:5,scaling:2,cooldown:.5,range:42,targets:1,skillBonus:0,price:0,color:'#e7bb92',strength:'Đấm mục tiêu ở sát bên. Trang bị vũ khí trong hành trang để chiến đấu hiệu quả hơn.',style:'duel'},
  shotgun:{name:'Shotgun tán xạ',kind:'shotgun',icon:'⌐',damage:38,scaling:4,cooldown:1.05,range:190,targets:5,skillBonus:5,price:300,color:'#ffc58a',strength:'Bắn tỏa hình quạt 55 độ, tối đa 5 quái. Càng gần càng mạnh; sát thương giảm còn 50% ở cuối tầm.',style:'shotgun',spread:.48},
  sword: { name:'Kiếm tập sự', kind:'sword', icon:'⚔', damage:19, scaling:4, cooldown:.42, range:75, targets:3, skillBonus:0, price:0, color:'#e7dfad', strength:'Cân bằng tốc độ và sát thương; chém tối đa 3 quái gần.', style:'sweep' },
  ironSword: { name:'Kiếm sắt', kind:'sword', icon:'⚔', damage:31, scaling:4, cooldown:.42, range:75, targets:3, skillBonus:12, price:100, color:'#dceeff', strength:'Bản nâng cấp của kiếm: +12 sát thương đòn thường và skill.', style:'sweep' },
  spear: { name:'Thương phong hành', kind:'spear', icon:'➶', damage:27, scaling:4, cooldown:.65, range:135, targets:4, skillBonus:7, price:90, color:'#8cf4cd', strength:'Đâm xa, xuyên tối đa 4 quái trên một đường hẹp phía trước.', style:'pierce' },
  dagger: { name:'Dao ảnh nguyệt', kind:'dagger', icon:'†', damage:12, scaling:3, cooldown:.24, range:48, targets:1, skillBonus:4, price:60, color:'#e2b4ff', strength:'Đánh rất nhanh; mỗi đòn thứ 3 gây gấp đôi sát thương.', style:'duel' },
  bow: { name:'Cung tinh linh', kind:'bow', icon:'⌁', damage:34, scaling:4, cooldown:.85, range:310, targets:1, skillBonus:6, price:120, color:'#b3f399', strength:'Tầm xa nhất; tự ngắm quái gần nhất có đường bắn thông thoáng.', style:'ranged' },
  axe: { name:'Rìu cuồng chiến', kind:'axe', icon:'⚒', damage:43, scaling:5, cooldown:.95, range:90, targets:5, skillBonus:10, price:140, color:'#ffb075', strength:'Sát thương lớn, chém lan tối đa 5 quái gần.', style:'sweep' },
  hammer: { name:'Búa địa chấn', kind:'hammer', icon:'✚', damage:37, scaling:4, cooldown:1.15, range:85, targets:6, skillBonus:9, price:150, color:'#ffd87a', strength:'Đập diện rộng, làm choáng quái trúng đòn trong 0,6 giây.', style:'slam' },
  chainsaw: { name:'Máy cưa lốc xoáy', kind:'chainsaw', icon:'▰', damage:11, scaling:2, cooldown:.2, range:58, targets:2, skillBonus:4, price:180, color:'#ffad68', strength:'Giữ Space/nút đánh để cưa liên tục; đánh tối đa 2 quái ở sát bên.', style:'saw', auto:true },
  hammerSickle: { name:'Cặp búa liềm', kind:'hammerSickle', icon:'☭', damage:23, scaling:3, cooldown:.55, range:90, targets:3, skillBonus:7, price:160, color:'#ffd66b', strength:'Đánh lan, hút 15% máu. Phím 7: Ánh sáng của Đảng, sát thương bán kính 16m.', style:'drain' },
  ak: { name:'Súng AK', kind:'ak', icon:'⌐', damage:8, scaling:2, cooldown:.16, range:235, targets:1, skillBonus:3, price:220, color:'#ffe39b', strength:'Giữ Space/nút đánh để bắn liên tục; tự ngắm, tầm trung. Không cần đạn trong bản thử.', style:'ranged', auto:true },
  sakuraKatana: { name:'Anh Đào Thần Kiếm', kind:'sakuraKatana', icon:'⛩', damage:44, scaling:5, cooldown:.4, range:140, targets:4, skillBonus:14, price:0, color:'#ff96c5', strength:'Thần kiếm đền Hoa Anh Đào. Mở khóa phím 9 — Trảm kích chém kiếm khí từ xa.', style:'sweep' },
  infernoBlade: { name:'Rìu Hai Đầu Hỏa Ngục', kind:'infernoBlade', icon:'🪓', damage:58, scaling:6, cooldown:.42, range:135, targets:5, skillBonus:20, price:0, color:'#ff5e2b', strength:'Rìu 2 đầu của Nữ Quỷ Kassy. Mở khóa 3 skill lửa: phím 0 (Liên Trảm), phím F (Thiên Hỏa) & phím G (Địa Ngục Bộc Phát).', style:'sweep' }
});
export function weaponId(player) {
  if (player.weapon === 1) return 'ironSword';
  return typeof player.weapon==='string' && Object.hasOwn(WEAPONS,player.weapon) ? player.weapon : 'sword';
}
export const equippedWeapon = player => WEAPONS[weaponId(player)];
export function ownedWeapons(player) {
  const owned = Array.isArray(player.weapons) ? player.weapons.filter(id=>typeof id==='string' && Object.hasOwn(WEAPONS,id)) : [];
  // Upgrade pre-arsenal saves without losing their iron sword.
  if (player.weapon===1) owned.push('ironSword');
  return [...new Set(['sword',...owned])];
}
export function normalizeEquipment(data) {
  const weapons=ownedWeapons(data);
  const id=weaponId(data);
  return {weapons,weapon:id==='unarmed'||weapons.includes(id)?id:'sword'};
}
export const attackDamage = player => equippedWeapon(player).damage + equippedWeapon(player).scaling * player.level + attributeBonus(player,'attack');
