import {SNOW,snowBlocked,snowEnemies} from './snow.js';
import { HOME, VILLAGE_HOUSES } from './home.js';
export const WORLD = {
  width: 8400,
  height: 3100,
  spawn: {
    x: 520,
    y: 530
  }
};
export const SAMURAI_ARENA = Object.freeze({ x: 3300, y: 520, radius: 320 });
export const OGRE_CAMP = Object.freeze({ x: 1710, y: 580, radius: 270, boss: { x: 1740, y: 570 }, fires: [{ x: 1560, y: 430 }, { x: 1870, y: 700 }], rocks: [{ x: 1470, y: 320, r: 24 }, { x: 1690, y: 290, r: 30 }, { x: 1910, y: 410, r: 26 }, { x: 1930, y: 790, r: 30 }, { x: 1620, y: 850, r: 25 }, { x: 1460, y: 770, r: 21 }] });
export const WAYPOINTS = Object.freeze([
  { id: 'village', name: 'Làng Ánh Dương', x: 505, y: 520 },
  { id: 'forest', name: 'Đồng Sói · Bờ Đông', x: 1020, y: 510 },
  { id: 'ogre', name: 'Trại Nanh Đá', x: 1520, y: 520 },
  { id: 'sakura', name: 'Đền Anh Đào', x: 2320, y: 480 },
  { id: 'snow', name: 'Bắc Phong · Rừng Tuyết', x: 4200, y: 900 },
  { id: 'cave', name: 'Hang Rồng', x: 610, y: 1120 },
  { id: 'beach', name: 'Bãi Biển Kraken', x: 4920, y: 520 },
  { id: 'dojo', name: 'Võ Đường Phương Đông', x: 6120, y: 520 },
  { id: 'nier', name: 'Thành Phố Hậu Tận Thế', x: 7320, y: 520 }
]);
export const NPCS = [{id:'snow_ranger',name:'Yuna',role:'Nữ xạ thủ Bắc Phong · Đồng hành miễn phí',x:4235,y:905,color:'#638da7'}, { id: 'petkeeper', name: 'An', role: 'Thú cưng · Mua và đồng hành', x: 680, y: 740, color: '#a99ec7' }, { id: 'stable', name: 'Dũng', role: 'Giữ ngựa · Thuê 200 vàng', x: 170, y: 480, color: '#bda070' }, { id: 'healer', name: 'Linh', role: 'Nữ pháp sư hồi máu · 100 vàng', x: 520, y: 710, color: '#b69acf' }, { id: 'mercenary', name: 'Bình', role: 'Lính thuê AK · 100 vàng', x: 640, y: 610, color: '#798b4e' }, { id: 'sakura_samurai', name: 'Ayaka', role: 'Nữ Samurai · Đồng hành miễn phí', x: 2075, y: 545, color: '#e8a2c8' }, { id: 'sakura_shrine', name: 'Đền Anh Đào', role: 'Thần kiếm · Nhấn E nhận kiếm', x: 2320, y: 420, color: '#ff96c5' }, { id: 'demon_queen', name: 'Kassy', role: 'Nữ Quỷ Hỏa Ngục · Kiếm lửa & Đồng hành', x: 720, y: 2845, color: '#d93842' }, { id: 'pham_duc', name: 'Phạm Đức Thi', role: 'Thương thủ · Đồng hành miễn phí', x: 1120, y: 850, color: '#3a6896' },
{ id: 'bulma', name: 'Bulma', role: 'Siêu xe Dodge Challenger · 500 vàng', x: 240, y: 490, color: '#58b4e8' },
{ id: 'a18', name: 'Android 18', role: 'Chiến binh · Đồng hành & Bunny', x: 620, y: 540, color: '#6ba0d6' },
{ id: 'luffy', name: 'Luffy', role: 'Thuyền trưởng · Đồng hành miễn phí', x: 4980, y: 500, color: '#d9483b' },
{ id: 'yamato', name: 'Yamato', role: 'Chiến binh · Đồng hành miễn phí', x: 5060, y: 580, color: '#e6e0f0' },
{ id: 'perona', name: 'Perona', role: 'Công chúa ma · Đồng hành miễn phí', x: 4940, y: 630, color: '#e895c8' },
{ id: 'sadichan', name: 'Sadi-Chan', role: 'Cai ngục · Đồng hành miễn phí', x: 5120, y: 440, color: '#c94c86' },
{ id: 'chunli', name: 'Chun-Li', role: 'Võ sư · Đồng hành miễn phí', x: 6200, y: 490, color: '#4c80d6' },
{ id: 'cammy', name: 'Cammy', role: 'Đặc nhiệm · Đồng hành miễn phí', x: 6270, y: 570, color: '#68b058' },
{ id: 'mai', name: 'Mai Shiranui', role: 'Nhẫn giả · Đồng hành miễn phí', x: 6160, y: 610, color: '#d94040' },
{ id: 'gojo', name: 'Gojo Satoru', role: 'Chú thuật sư · Phe đồng minh (Hư Thức Tử)', x: 6320, y: 510, color: '#3b4a7a' },
{ id: 'nier2b', name: '2B', role: 'YoRHa · Đồng hành miễn phí', x: 7400, y: 500, color: '#2b2b35' },
{ id: 'niera2', name: 'A2', role: 'YoRHa · Đồng hành miễn phí', x: 7470, y: 570, color: '#5c5466' }, {
  id: 'alchemist',
  name: 'Mira',
  role: 'Nhà giả kim · Bình máu/mana',
  x: 350,
  y: 520,
  color: '#7fb9a0'
}, {
  id: 'smith',
  name: 'Gorn',
  role: 'Thợ rèn · Bán giáp',
  x: 180,
  y: 620,
  color: '#a8694f'
}, {
  id: 'gifter',
  name: 'Tom',
  role: 'Quà tân thủ',
  x: 570,
  y: 425,
  color: '#e0b66a'
}, {
  id: 'daily',
  name: 'Sera',
  role: 'Thưởng hằng ngày',
  x: 460,
  y: 650,
  color: '#d98aa0'
}, {
  id: 'elara',
  name: 'Elara',
  role: 'Trưởng làng',
  x: 420,
  y: 450,
  color: '#d5b8dd'
}, {
  id: 'merchant',
  name: 'Orin',
  role: 'Nhà buôn',
  x: 280,
  y: 620,
  color: '#dfa75b'
}];
export const TREES = Array.from({
  length: 95
}, (_, i) => ({
  x: 35 + hash(i * 13) * 1370,
  y: 35 + hash(i * 17 + 5) * 960,
  size: 0.8 + hash(i + 14) * .6
})).filter(t => !(t.x > 50 && t.x < 245 && t.y > 90 && t.y < 300) && !(t.x > 150 && t.x < 710 && t.y > 230 && t.y < 770) && !(t.x > 880 && t.x < 1120 && t.y > 260 && t.y < 790) && !(t.y > 760 && t.x > 470 && t.x < 730));
// The original forest stays in place; eastern trees frame the new arena.
TREES.push(...Array.from({ length: 35 }, (_, i) => ({ x: 1440 + hash(i + 501) * 510, y: 70 + hash(i + 603) * 900, size: .9 + hash(i + 707) * .55 }))
  .filter(t => Math.hypot(t.x - OGRE_CAMP.x, t.y - OGRE_CAMP.y) > 310 && !(t.y > 470 && t.y < 650)));
export function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
export function riverX(y) {
  return 785 + Math.sin(y / 180) * 36;
}
const inEllipse = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
// Far-south dragon cave: entrance corridor, crystal hall and the boss arena.
export const CAVE = Object.freeze({
  top: 1050,
  boss: { x: 720, y: 1410 },
  pools: [{ kind: 'water', x: 420, y: 1415, rx: 85, ry: 32 }, { kind: 'lava', x: 1030, y: 1415, rx: 80, ry: 30 }]
});
export const DEMON_CHAMBER = Object.freeze({ x: 720, y: 2880, npcX: 720, npcY: 2845 });
export const KASSY_GATE_Y = 2680;
export function inCave(x, y) {
  return x >= 570 && x <= 650 && y >= 1040 && y <= 1200
    || inEllipse(x, y, 650, 1265, 320, 90)
    || inEllipse(x, y, 720, 1415, 470, 105)
    || (x >= 685 && x <= 755 && y >= 1490 && y <= 2755)
    || inEllipse(x, y, 720, 2880, 340, 140);
}
export const ARENA = Object.freeze({
  width: 760,
  height: 520,
  spawnA: { x: 170, y: 270 },
  spawnB: { x: 590, y: 270 }
});
export function arenaBlocked(x, y) {
  return x < 65 || x > 695 || y < 95 || y > 445;
}
export function blocked(x, y) {
  if(x>=SNOW.x && x<SNOW.x+SNOW.w && y>=0 && y<SNOW.h) return snowBlocked(x,y);
  if(VILLAGE_HOUSES.some(h=>x>h.x+7 && x<h.x+h.width-7 && y>h.y+36 && y<h.y+h.height)) return true;
  const home = HOME.building; if (x > home.x && x < home.x + home.width && y > home.y + 30 && y < home.y + home.height) return true;
  if (y >= CAVE.top && (!inCave(x, y) || CAVE.pools.some(p => inEllipse(x, y, p.x, p.y, p.rx, p.ry)))) return true;
  if (x < 25 || x > WORLD.width - 25 || y < 40 || y > WORLD.height - 25) return true;
  if (y < 1040 && Math.abs(x - riverX(y)) < 40 && !(y > 465 && y < 555)) return true;
  if (x > 220 && x < 378 && y > 280 && y < 400) return true;
  if (x > 455 && x < 596 && y > 265 && y < 365) return true;
  if (OGRE_CAMP.rocks.some(r => Math.hypot(x - r.x, y - r.y) < r.r)) return true;
  return TREES.some(t => Math.hypot(t.x - x, t.y - y) < 14 * t.size);
}
export function makeEnemies() {
  const enemies = Array.from({
    length: 11
  }, (_, i) => ({
    id: i,
    x: 980 + hash(i + 7) * 360,
    y: 265 + hash(i + 9) * 550,
    homeX: 980 + hash(i + 7) * 360,
    homeY: 265 + hash(i + 9) * 550,
    type: i < 8 ? 'slime' : 'wolf',
    hp: i < 8 ? 45 : 85,
    maxHp: i < 8 ? 45 : 85,
    dead: 0,
    hit: 0,
    attackTimer: 0,
    phase: hash(i) * 6.28
  }));
  enemies.push({
    id: 14, type: 'ogre', boss: true, name: 'Grom · Chúa Nanh Đá', x: OGRE_CAMP.boss.x, y: OGRE_CAMP.boss.y, homeX: OGRE_CAMP.boss.x, homeY: OGRE_CAMP.boss.y,
    hp: 1800, maxHp: 1800, dead: 0, hit: 0, attackTimer: 0, phase: 0, reach: 58, face: -1, slamCd: 3, slamWind: 0, slamBurst: 0, slamPulse: false, slamX: OGRE_CAMP.boss.x, slamY: OGRE_CAMP.boss.y
  });
  // Sakura Land yokai & strongest boss: Maguu Kenki Samurai
  for (let i = 0; i < 4; i++) enemies.push({
    id: 18 + i, type: 'oni', x: 2140 + i * 95, y: 390 + (i % 2) * 230, homeX: 2140 + i * 95, homeY: 390 + (i % 2) * 230,
    hp: 160, maxHp: 160, dead: 0, hit: 0, attackTimer: 0, phase: hash(i + 21) * 6.28
  });
  for (let i = 0; i < 3; i++) enemies.push({
    id: 22 + i, type: 'kitsune', x: 2210 + i * 110, y: 520 + (i % 2 ? -110 : 120), homeX: 2210 + i * 110, homeY: 520 + (i % 2 ? -110 : 120),
    hp: 120, maxHp: 120, dead: 0, hit: 0, attackTimer: 0, phase: hash(i + 31) * 6.28
  });
  enemies.push({
    id: 17, type: 'samurai', boss: true, name: 'Maguu Kenki · Rối Samurai',
    x: SAMURAI_ARENA.x, y: SAMURAI_ARENA.y, homeX: SAMURAI_ARENA.x, homeY: SAMURAI_ARENA.y,
    hp: 5500, maxHp: 5500, dead: 0, hit: 0, attackTimer: 0, phase: 0, reach: 75, face: -1,
    slashCd: 5, slashWind: 0, slashBurst: 0, dashCd: 4
  });
  // Raiders cross the bridge now and then; town guards intercept them.
  enemies.push({
    id: 13, type: 'dragon', boss: true, name: 'Hỏa Long Vorgath', x: CAVE.boss.x, y: CAVE.boss.y, homeX: CAVE.boss.x, homeY: CAVE.boss.y,
    hp: 2600, maxHp: 2600, dead: 0, hit: 0, attackTimer: 0, phase: 0, reach: 70, face: -1, breathCd: 4, breathWind: 0, fire: 0
  });
  for (const [i, type] of [[11, 'slime'], [12, 'wolf']]) enemies.push({
    id: i, x: 900, y: 505 + (i - 11) * 20, homeX: 900, homeY: 505 + (i - 11) * 20, type,
    hp: type === 'slime' ? 45 : 85, maxHp: type === 'slime' ? 45 : 85,
    dead: 25 + (i - 11) * 20, hit: 0, attackTimer: 0, phase: hash(i) * 6.28, raider: true
  });
  enemies.push({
    id: 99, type: 'kassyBoss', boss: true, name: 'Nữ Quỷ Kassy',
    x: DEMON_CHAMBER.npcX, y: DEMON_CHAMBER.npcY, homeX: DEMON_CHAMBER.npcX, homeY: DEMON_CHAMBER.npcY,
    hp: 4500, maxHp: 4500, dead: 0, hit: 0, attackTimer: 0, phase: 0, reach: 75, facing: 1
  });
  enemies.push({
    id: 101, type: 'kraken', boss: true, name: 'Thủy Quái Kraken',
    x: 5620, y: 520, homeX: 5620, homeY: 520,
    hp: 4200, maxHp: 4200, dead: 0, hit: 0, attackTimer: 0, phase: 0, reach: 85, speed: 58, damage: 52, goldReward: 1200, xpReward: 3000
  }, {
    id: 102, type: 'mahoraga', boss: true, name: 'Ma Tướng Mahoraga',
    x: 6820, y: 520, homeX: 6820, homeY: 520,
    hp: 3800, maxHp: 3800, dead: 0, hit: 0, attackTimer: 0, phase: 0, reach: 75, speed: 74, damage: 48, goldReward: 1000, xpReward: 2500
  }, {
    id: 104, type: 'sukuna', boss: true, faction: 'curses', name: 'Ryomen Sukuna',
    x: 6900, y: 460, homeX: 6900, homeY: 460,
    hp: 4800, maxHp: 4800, dead: 0, hit: 0, attackTimer: 0, phase: 1.5, reach: 80, speed: 80, damage: 56, goldReward: 1400, xpReward: 3200
  }, {
    id: 103, type: 'goliath', boss: true, name: 'Goliath Machina G01',
    x: 8020, y: 520, homeX: 8020, homeY: 520,
    hp: 5200, maxHp: 5200, dead: 0, hit: 0, attackTimer: 0, phase: 0, reach: 90, speed: 54, damage: 58, goldReward: 1500, xpReward: 3500
  });
  enemies.push(...snowEnemies());
  return enemies;
}

// One shared patrol position for rendering, proximity checks and recruitment.
export function npcPosition(n,time=0) {
 if(n.id!=='pham_duc') return n;
 const phase=time*.22;return {...n,x:n.x+65*Math.sin(phase),y:n.y+30*Math.sin(phase*2),facing:Math.cos(phase)>=0?1:-1};
}
// Keep doors, village lanes and the spearman's patrol free of trunks.
for(let i=TREES.length-1;i>=0;i--) {
 const t=TREES[i];
 if((t.x>1020 && t.x<1220 && t.y>790 && t.y<910) || VILLAGE_HOUSES.some(h=>t.x>h.x-20 && t.x<h.x+h.width+20 && t.y>h.y-10 && t.y<h.y+h.height+50)) TREES.splice(i,1);
}

for(let i=TREES.length-1;i>=0;i--) if(Math.abs(TREES[i].x-260)<65 && TREES[i].y<115) TREES.splice(i,1);
