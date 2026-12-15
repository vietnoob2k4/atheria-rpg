export const WORLD = {
  width: 1440,
  height: 1560,
  spawn: {
    x: 520,
    y: 530
  }
};
export const NPCS = [{id:'stable',name:'Dũng',role:'Giữ ngựa · Thuê 200 vàng',x:170,y:480,color:'#bda070'}, {id:'healer', name:'Linh', role:'Nữ pháp sư hồi máu · 100 vàng', x:520, y:710, color:'#b69acf'}, {id:'mercenary', name:'Bình', role:'Lính thuê AK · 100 vàng', x:640, y:610, color:'#798b4e'}, {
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
})).filter(t => !(t.x > 150 && t.x < 710 && t.y > 230 && t.y < 770) && !(t.x > 880 && t.x < 1120 && t.y > 260 && t.y < 790) && !(t.y > 760 && t.x > 470 && t.x < 730));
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
export function inCave(x, y) {
  return x >= 570 && x <= 650 && y >= 1040 && y <= 1200 || inEllipse(x, y, 650, 1265, 320, 90) || inEllipse(x, y, 720, 1415, 470, 105);
}
export function blocked(x, y) {
  if (y >= CAVE.top && (!inCave(x, y) || CAVE.pools.some(p => inEllipse(x, y, p.x, p.y, p.rx, p.ry)))) return true;
  if (x < 25 || x > WORLD.width - 25 || y < 40 || y > WORLD.height - 25) return true;
  if (y < 1040 && Math.abs(x - riverX(y)) < 40 && !(y > 465 && y < 555)) return true;
  if (x > 220 && x < 378 && y > 280 && y < 400) return true;
  if (x > 455 && x < 596 && y > 265 && y < 365) return true;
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
  return enemies;
}
