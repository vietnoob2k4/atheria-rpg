import { WORLD, CAVE, inCave, hash } from './world.js';

export const CAVE_CRYSTALS = [
  [330, 1380, 1.2, 1], [300, 1440, 1, 0], [510, 1320, 1.1, 0], [560, 1490, 1.3, 1],
  [880, 1330, 1, 1], [960, 1480, 1.3, 0], [1100, 1380, 1.2, 1], [1130, 1450, 1, 0],
  [800, 1495, .9, 1], [400, 1240, 1, 1], [900, 1250, 1.1, 0], [840, 1290, .8, 1],
  [500, 1210, .8, 0], [615, 1160, .8, 1], [720, 1330, .7, 0]
];

export function buildCave(c, r) {
  const R = { deep: '#14101f', rock: '#211b30', mid: '#2c2540', hi: '#3d3456', lip: '#54496f' };
  const inC = (x, y) => y >= CAVE.top && inCave(x, y) && !CAVE.pools.some(p => ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 <= 1);
  r(0, CAVE.top, WORLD.width, WORLD.height - CAVE.top, R.rock);
  for (let i = 0; i < 5200; i++) {
    const x = hash(i * 7 + 1) * WORLD.width, y = CAVE.top + hash(i * 11 + 3) * (WORLD.height - CAVE.top), t = hash(i);
    r(x, y, 4 + t * 14, 2 + t * 5, t < .4 ? R.deep : t < .8 ? R.mid : R.hi);
  }
  for (let x = 0; x < WORLD.width; x += 12) {
    const top = CAVE.top - 6 - hash(x * .37) * 22 - Math.sin(x / 90) * 8;
    r(x, top, 14, CAVE.top - top + 18, R.mid);
    r(x, top, 14, 3, '#6a6082');
    r(x + 3, top + 3, 5, 14, R.hi);
    if (hash(x + 9) > .78) r(x + 2, top - 4, 6, 5, '#7b7194');
  }
  for (let y = CAVE.top - 16; y < WORLD.height; y += 8) for (let x = 240; x < 1210; x += 8) {
    const cx = x + 4, cy = y + 4;
    if (inC(cx, cy)) {
      const n = hash(x * .13 + y * .71);
      const edge = !inC(cx - 14, cy) || !inC(cx + 14, cy) || !inC(cx, cy - 14) || !inC(cx, cy + 14);
      r(x, y, 8, 8, edge ? (n < .5 ? '#1f1a2c' : '#251f33') : n < .3 ? '#2d2640' : n < .65 ? '#342c49' : n < .9 ? '#3b3253' : '#463b62');
      if (!edge && hash(x * 3 + y) > .93) r(x + 2, y + 3, 4, 2, '#5b4f7a');
    }
  }
  for (let y = CAVE.top - 16; y < WORLD.height; y += 8) for (let x = 240; x < 1210; x += 8) {
    const cx = x + 4, cy = y + 4;
    if (inC(cx, cy) && !inC(cx, cy - 12) && y > CAVE.top + 6) {
      r(x, y - 14, 8, 14, '#4a3f66');
      r(x, y - 14, 8, 3, R.lip);
      r(x + 1 + (x / 8 % 3), y - 11, 2, 10, '#392f51');
      r(x, y - 2, 8, 2, '#17121f');
    } else if (inC(cx, cy) && (!inC(cx - 12, cy) || !inC(cx + 12, cy))) r(x, y + 5, 8, 3, '#17121f55');
  }
  for (let x = 250; x < 1200; x += 14) for (let y = CAVE.top + 10; y < WORLD.height; y += 4) {
    if (inC(x, y) && !inC(x, y - 6) && hash(x * .9 + y * .3) > .35) {
      const len = 7 + Math.floor(hash(x + y) * 16);
      for (let i = 0; i < len; i += 3) r(x - (len - i) / 5, y - 6 + i, Math.max(2, Math.round((len - i) / 2.5)), 3, i < 6 ? '#54496f' : '#3a3152');
      break;
    }
  }
  r(548, 1030, 22, 56, '#4a3f66'); r(650, 1030, 22, 56, '#4a3f66');
  r(540, 1020, 140, 18, '#54496f'); r(548, 1034, 124, 8, '#2c2540');
  for (let i = 0; i < 9; i++) r(552 + i * 14, 1020 + (i % 2) * 3, 10, 6, '#6a6082');
  r(470, 990, 5, 38, '#765f43'); r(442, 972, 64, 22, '#8b6650'); r(446, 976, 56, 14, '#d9cba0');
  c.fillStyle = '#5a1d25'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center';
  c.fillText('HANG HỎA LONG', 474, 986);
  for (const [x, y] of [[548, 1110], [662, 1110], [548, 1185], [662, 1185], [420, 1260], [880, 1260]]) {
    r(x - 7, y + 12, 14, 4, '#17121f88'); r(x - 2, y - 8, 4, 22, '#6c5232');
    r(x - 7, y - 14, 14, 8, '#45382a'); r(x - 5, y - 24, 10, 11, '#ff8a2b'); r(x - 3, y - 29, 6, 10, '#ffd05a'); r(x - 1, y - 24, 2, 6, '#fff3b0');
  }
  for (const [x, y, s, k] of CAVE_CRYSTALS) {
    const a = k ? '#2fb7d6' : '#a24fd8', b = k ? '#7ff3ff' : '#e9a8ff';
    r(x - 7 * s, y + 2, 16 * s, 4, '#17121f88');
    for (const [dx, h, w] of [[-5, 20, 5], [0, 32, 6], [5, 15, 5], [-9, 11, 4]]) {
      r(x + dx * s, y - h * s, w * s, h * s, a);
      r(x + dx * s + 1, y - h * s, Math.max(1, w * s * .4), h * s, b);
      r(x + dx * s + 1, y - h * s - 3, Math.max(2, w * s - 2), 3, '#e8fdff');
    }
  }
  for (let i = 0; i < 46; i++) {
    const x = 250 + hash(i * 5) * 950, y = 1070 + hash(i * 9 + 2) * 440;
    if (!inC(x, y) || Math.hypot(x - CAVE.boss.x, y - CAVE.boss.y) < 150 || (x > 560 && x < 660 && y < 1210)) continue;
    const h = 8 + hash(i) * 16;
    r(x - 5, y + 1, 12, 4, '#17121f88'); r(x - 4, y - h * .4, 9, h * .4 + 2, '#3a3152'); r(x - 2, y - h * .8, 5, h * .5, '#4a3f66'); r(x - 1, y - h, 3, 4, '#6a6082');
  }
  for (const [x, y] of [[690, 1204], [600, 1230], [820, 1312], [540, 1330], [900, 1360]]) {
    r(x, y, 14, 3, '#d9d2b8'); r(x + 2, y - 4, 6, 5, '#e8e2cc'); r(x + 3, y - 3, 1, 2, '#2c2540'); r(x + 6, y - 3, 1, 2, '#2c2540');
    r(x + 10, y - 8, 2, 12, '#9a9a9f'); r(x + 8, y - 8, 6, 2, '#6c5232');
  }
  for (let i = 0; i < 26; i++) {
    const x = 400 + hash(i * 3) * 500, y = 1200 + hash(i * 7) * 120;
    if (!inC(x, y)) continue;
    const col = i % 2 ? '#5df0c0' : '#7ab8ff';
    r(x, y - 4, 2, 6, '#c9d8e0'); r(x - 3, y - 8, 8, 4, col); r(x - 1, y - 10, 4, 2, '#e6fff6');
  }
  const ring = CAVE.boss;
  for (let a = 0; a < 64; a++) {
    const t = a / 64 * Math.PI * 2;
    r(ring.x + Math.cos(t) * 128 - 2, ring.y + 20 + Math.sin(t) * 46 - 1, 5, 3, a % 4 ? '#d6422a' : '#ffb347');
  }
  for (let a = 0; a < 8; a++) {
    const t = a / 8 * Math.PI * 2 + .2;
    r(ring.x + Math.cos(t) * 100 - 3, ring.y + 20 + Math.sin(t) * 36 - 3, 7, 7, '#ffb347');
  }
  for (let i = 0; i < 160; i++) {
    const x = 630 + hash(i) * 180 - Math.abs(hash(i * 2) - .5) * 40, y = 1472 + hash(i + 40) * 34 - hash(i) * 10;
    if (!inC(x, y)) continue;
    r(x, y, 7, 4, ['#f2c94c', '#ffe27a', '#d19a2c', '#b87a1c'][i % 4]);
    if (i % 9 === 0) r(x + 2, y - 5, 4, 5, ['#ff5d73', '#6ff0ff', '#a6ff8b'][i % 3]);
  }
  r(700, 1458, 40, 22, '#6c5232'); r(700, 1458, 40, 5, '#a37a4b'); r(716, 1466, 8, 7, '#e8c067');
  for (const p of CAVE.pools) {
    const lava = p.kind === 'lava';
    for (let yy = -p.ry; yy <= p.ry; yy += 3) {
      const half = Math.floor(p.rx * Math.sqrt(1 - (yy / p.ry) ** 2));
      r(p.x - half - 4, p.y + yy, half * 2 + 8, 3, lava ? '#4a1812' : '#1b3b52');
      r(p.x - half, p.y + yy, half * 2, 3, lava ? (yy % 6 ? '#d6422a' : '#ff7a2b') : (yy % 6 ? '#1f5a7a' : '#2a7a9a'));
      if (hash(yy * 3 + p.x) > .5) r(p.x - half * .5, p.y + yy, half * .8, 1, lava ? '#ffd05a' : '#8ae0ef');
    }
  }
  // Long south corridor crimson carpet & hellfire braziers leading to Demon Queen Kassy
  r(708, 1515, 24, 1250, '#781925');
  r(712, 1515, 16, 1250, '#a62634');
  r(710, 1515, 2, 1250, '#d9a441');
  r(728, 1515, 2, 1250, '#d9a441');
  for (let y = 1580; y <= 2720; y += 120) {
    for (const x of [688, 750]) {
      r(x - 4, y - 6, 8, 12, '#3d2a24');
      r(x - 3, y - 14, 6, 8, '#ff6e26');
      r(x - 2, y - 17, 4, 5, '#ffe07d');
    }
  }
  // Demon Sanctuary sigil & obsidian throne altar at (720, 2880)
  for (let a = 0; a < 72; a++) {
    const ang = a / 72 * Math.PI * 2;
    r(720 + Math.cos(ang) * 165 - 2, 2880 + Math.sin(ang) * 68 - 1, 5, 3, a % 3 ? '#c82b3a' : '#ff9d2e');
  }
  r(680, 2780, 80, 42, '#2a1622');
  r(690, 2766, 60, 16, '#4a1b2a');
  r(700, 2772, 40, 10, '#ff6e26');
}

export function drawCaveAmbience(c, game, w, h, cam) {
  const p = game.p, depth = Math.max(0, Math.min(1, (p.y - 1030) / 90));
  if (depth <= 0) return;
  const t = game.time, ox = Math.floor(cam.x), oy = Math.floor(cam.y);
  c.save();
  c.fillStyle = `rgba(6,4,18,${depth * .5})`;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'screen';
  const glow = (wx, wy, rad, rgb, a) => {
    const x = wx - ox, y = wy - oy;
    if (x < -rad || y < -rad || x > w + rad || y > h + rad) return;
    const g = c.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, `rgba(${rgb},${a * depth})`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  glow(p.x, p.y - 20, 130, '190,200,255', .32);
  for (const [x, y] of [[548, 1110], [662, 1110], [548, 1185], [662, 1185], [420, 1260], [880, 1260]]) glow(x, y - 16, 95 + Math.sin(t * 9 + x) * 6, '255,160,70', .5);
  CAVE_CRYSTALS.forEach(([x, y, s, k], i) => glow(x, y - 16 * s, (70 + Math.sin(t * 2 + i) * 10) * s, k ? '70,220,255' : '200,110,255', .38));
  for (const pool of CAVE.pools) if (pool.kind === 'lava') glow(pool.x, pool.y, 140 + Math.sin(t * 5) * 10, '255,100,40', .55); else glow(pool.x, pool.y, 110, '60,150,220', .22);
  glow(CAVE.boss.x, CAVE.boss.y + 20, 190 + Math.sin(t * 3) * 12, '255,110,50', .28);
  glow(720, 1480, 120, '255,210,90', .35);
  for (let y = 1580; y <= 2720; y += 120) { glow(688, y - 10, 75, '255,95,40', .45); glow(750, y - 10, 75, '255,95,40', .45); }
  glow(720, 2865, 240 + Math.sin(t * 3) * 16, '255,70,50', .45);
  for (const e of game.enemies) if (e.boss && e.fire > 0) glow(e.x + Math.cos(e.aim || 0) * 160, e.y - 40 + Math.sin(e.aim || 0) * 160, 190, '255,150,50', .6);
  for (let i = 0; i < 40; i++) {
    const ex = 300 + hash(i * 3) * 880, ey = 1090 + ((hash(i * 5) * 440 - t * (8 + hash(i) * 14)) % 440 + 440) % 440;
    if (!inCave(ex, ey)) continue;
    const lava = i % 3 === 0, tw = .5 + .5 * Math.sin(t * 3 + i);
    c.fillStyle = lava ? `rgba(255,${120 + (i % 5) * 20},60,${.7 * tw * depth})` : `rgba(180,230,255,${.5 * tw * depth})`;
    c.fillRect(Math.round(ex + Math.sin(t + i) * 6 - ox), Math.round(ey - oy), 2, 2);
  }
  c.restore();
}
