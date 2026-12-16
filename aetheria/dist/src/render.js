import { drawKnight } from './hero-art.js';
import { drawSawOrbits } from './saw-orbit.js';
import { drawPet } from './pet-art.js';
import { PETS } from './pets.js';
import { paintOgreCamp, drawOgre, campAmbience } from './ogre-art.js';
import { paintSakuraLand, drawYokai, drawSamurai, drawFemaleSamurai } from './sakura-art.js';
import { isTetSeason, drawTetDecorations } from './tet-art.js';
import { drawWeapon, drawCrossedHammerSickle } from './weapon-art.js';
import { weaponId, WEAPONS } from './weapons.js';
import { daylight, worldSeconds } from './daylight.js';
import { SKILLS, dayKey } from './engine.js';
import { WORLD, TREES, NPCS, OGRE_CAMP, ARENA, hash, riverX, CAVE, inCave } from './world.js';
const CAVE_CRYSTALS = [[330, 1380, 1.2, 1], [300, 1440, 1, 0], [510, 1320, 1.1, 0], [560, 1490, 1.3, 1], [880, 1330, 1, 1], [960, 1480, 1.3, 0], [1100, 1380, 1.2, 1], [1130, 1450, 1, 0], [800, 1495, .9, 1], [400, 1240, 1, 1], [900, 1250, 1.1, 0], [840, 1290, .8, 1], [500, 1210, .8, 0], [615, 1160, .8, 1], [720, 1330, .7, 0]];
const C = {
  grass: '#66894e',
  dark: '#567b43',
  light: '#819d58',
  path: '#b6ad77'
};
export class Renderer {
  constructor(canvas, mini) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.mini = mini;
    this.cam = {
      x: 0,
      y: 0
    };
    this.scale = 1;
    this.terrain = document.createElement('canvas');
    this.terrain.width = WORLD.width;
    this.terrain.height = WORLD.height;
    this.buildTerrain();
    this.treeSprites = new Map();
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
  }
  rect(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  buildTerrain() {
    const c = this.terrain.getContext('2d'),
      r = (x, y, w, h, color) => this.rect(c, x, y, w, h, color);
    r(0, 0, WORLD.width, WORLD.height, C.grass);
    for (let i = 0; i < 16000; i++) {
      const x = hash(i * 3) * WORLD.width,
        y = hash(i * 5 + 2) * WORLD.height;
      r(x, y, hash(i) > 0.5 ? 3 : 2, 2, i % 3 === 0 ? C.dark : C.light);
    }
    c.strokeStyle = '#9b9d68';
    c.lineWidth = 83;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(70, 610);
    c.bezierCurveTo(290, 700, 390, 480, 550, 510);
    c.bezierCurveTo(700, 510, 1000, 495, 1335, 600);
    c.stroke();
    c.strokeStyle = C.path;
    c.lineWidth = 65;
    c.stroke();
    c.beginPath();
    c.moveTo(350, 590);
    c.lineTo(350, 365);
    c.moveTo(540, 510);
    c.lineTo(540, 340);
    c.stroke();
    // Dirt road from the village down to the far-south dragon cave.
    c.beginPath();
    c.moveTo(540, 760);
    c.bezierCurveTo(500, 860, 680, 930, 610, 1045);
    c.strokeStyle = '#9b9d68';
    c.lineWidth = 62;
    c.stroke();
    c.strokeStyle = C.path;
    c.lineWidth = 46;
    c.stroke();
    for (let i = 0; i < 900; i++) {
      let x = hash(i * 4) * 1440,
        y = 460 + hash(i + 12) * 190;
      if (Math.abs(y - (540 + Math.sin(x / 140) * 35)) < 27) r(x, y, 3, 2, '#d2c28c');
    }
    for (let y = 0; y < 1040; y += 6) {
      const x = riverX(y);
      r(x - 52, y, 104, 7, '#597d69');
      r(x - 43, y, 86, 7, '#5eacb5');
      r(x - 34, y, 65, 7, '#6bbec1');
      for (let j = 0; j < 3; j++) r(x - 30 + hash(y + j) * 58, y + 2, 9, 2, '#9cd2c4');
    }
    r(722, 475, 150, 72, '#514b38');
    for (let x = 725; x < 871; x += 12) {
      r(x, 478, 10, 64, '#aa8859');
      r(x + 1, 481, 3, 59, '#c2a06b');
    }
    r(717, 475, 161, 5, '#6c573c');
    r(717, 536, 161, 5, '#6c573c');
    for (const x of [724, 862]) for (const y of [468, 534]) {
      r(x, y, 6, 17, '#655139');
      r(x - 1, y, 8, 4, '#c5aa77');
    }
    for (let i = 0; i < 170; i++) {
      const x = hash(i * 8) * 1400 + 20,
        y = hash(i + 30) * 1000;
      if (Math.abs(x - riverX(y)) < 65 || x < 650 && y > 220 && y < 780) continue;
      const col = i % 3 === 0 ? '#f3d89b' : i % 3 === 1 ? '#c3b5d0' : '#e8e6b1';
      r(x, y, 2, 6, '#4d794a');
      r(x - 2, y, 6, 3, col);
    }
    this.house(c, 215, 267, 170, 135, '#965b49');
    this.house(c, 455, 240, 145, 125, '#5d7884');
    this.house(c, 190, 677, 130, 103, '#87704b');
    for (let i = 0; i < 11; i++) {
      const x = 115 + i * 40;
      r(x, 755, 4, 25, '#6c6846');
      r(x + 1, 755, 2, 4, '#c0b686');
      if (i < 10) {
        r(x, 761, 41, 4, '#a39765');
        r(x, 771, 41, 4, '#a39765');
      }
    }
    for (const [x, y] of [[640, 430], [370, 720], [1300, 730], [1140, 240], [880, 830]]) {
      r(x - 9, y - 4, 20, 12, '#556b62');
      r(x - 6, y - 10, 14, 12, '#9ba696');
      r(x - 3, y - 12, 8, 4, '#bac1a4');
    }
    // Baked details keep the animated scene inexpensive.
    for (let i = 0; i < 700; i++) {
      const x = 20 + hash(i * 19) * 1400, y = 20 + hash(i * 23) * 1000;
      if (Math.abs(x - riverX(y)) < 65 || (x > 130 && x < 680 && y > 230 && y < 790)) continue;
      r(x, y, 1, 5, '#395f4380');
      r(x - 2, y + 1, 2, 2, '#a6b96b');
      if (i % 7 === 0) {
        r(x + 4, y + 3, 5, 3, '#465e51');
        r(x + 4, y + 2, 3, 1, '#a4b39a');
      }
    }
    for (const [x, y] of [[390, 405], [610, 375], [685, 555], [900, 550]]) {
      r(x + 3, y + 3, 22, 6, '#233a3440');
      r(x, y - 28, 5, 34, '#4e4035');
      r(x - 6, y - 34, 17, 18, '#343e3b');
      r(x - 3, y - 31, 11, 12, '#ffe1a0');
      r(x + 1, y - 31, 2, 12, '#af7645');
      r(x - 8, y - 36, 21, 4, '#676449');
    }
    this.decorateVillage(c);
    paintOgreCamp(c,(...args)=>this.rect(c,...args));
    paintSakuraLand(c,(...args)=>this.rect(c,...args),WORLD);
    this.buildCave(c, r);
    // Village well and garden.
    r(585, 622, 45, 25, '#425951');
    r(581, 616, 52, 15, '#b8b29a');
    r(589, 619, 36, 8, '#3b7177');
    r(581, 597, 4, 30, '#765f43');
    r(628, 597, 4, 30, '#765f43');
    r(575, 592, 65, 8, '#8b6650');
    for (let i = 0; i < 5; i++) {
      r(145 + i * 17, 470, 12, 90, '#695f42');
      for (let j = 0; j < 5; j++) {
        r(148 + i * 17, 475 + j * 17, 6, 8, '#abc277');
        r(145 + i * 17, 479 + j * 17, 12, 3, '#627b45');
      }
    }
  }
  decorateVillage(c) {
    const r = (a, b, d, e, col) => this.rect(c, a, b, d, e, col);
    const cobble = (x, y, w, h) => {
      r(x - 3, y - 3, w + 6, h + 6, '#7b7157');
      r(x, y, w, h, '#b3a883');
      for (let yy = y; yy < y + h; yy += 8) for (let xx = x + (yy / 8 % 2) * 6; xx < x + w; xx += 12) {
        const s = hash(xx * 3 + yy * 7);
        r(xx, yy, 10, 6, s < .33 ? '#a79c78' : s < .66 ? '#c4b992' : '#9c926f');
        r(xx, yy + 5, 10, 1, '#7b7157');
      }
    };
    // Cobbled plaza and paths (decorative; walkable).
    cobble(430, 482, 150, 98);
    cobble(508, 368, 30, 114);
    cobble(508, 580, 30, 170);
    cobble(580, 497, 142, 26);
    cobble(286, 404, 28, 40);
    cobble(286, 444, 144, 26);
    // Plaza centrepiece: small stone fountain with water.
    r(480, 515, 54, 30, '#6a6a5c');
    r(484, 510, 46, 28, '#8f9484');
    r(489, 514, 36, 18, '#5eacb5');
    r(494, 517, 14, 3, '#9cd2c4');
    r(502, 496, 6, 18, '#8f9484');
    r(500, 492, 10, 6, '#bac1a4');
    r(504, 484, 2, 8, '#9cd2c4');
    // Flower beds and pots along houses.
    const bed = (x, y, w, cols) => {
      r(x, y + 4, w, 12, '#5a4632');
      r(x, y + 2, w, 3, '#7b6246');
      for (let i = 0; i < w; i += 8) {
        r(x + i + 2, y - 3, 2, 8, '#4d794a');
        r(x + i, y - 6, 6, 5, cols[(i / 8) % cols.length]);
        r(x + i + 2, y - 4, 2, 1, '#fff2b8');
      }
    };
    bed(226, 410, 50, ['#e07a8f', '#f3d89b', '#c3b5d0']);
    bed(322, 410, 50, ['#f3d89b', '#e07a8f', '#d99a5b']);
    bed(456, 372, 48, ['#c3b5d0', '#e07a8f', '#f3d89b']);
    bed(542, 372, 48, ['#e07a8f', '#f3d89b', '#c3b5d0']);
    bed(200, 788, 110, ['#d99a5b', '#e07a8f', '#c3b5d0', '#f3d89b']);
    // Market stall with striped awning next to the merchant.
    r(305, 590, 82, 12, '#3b51384d');
    r(309, 570, 4, 30, '#765f43');
    r(379, 570, 4, 30, '#765f43');
    for (let i = 0; i < 6; i++) {
      r(305 + i * 14, 556, 14, 14, i % 2 ? '#e8e0c6' : '#b5483e');
      r(305 + i * 14, 568, 14, 4, i % 2 ? '#c9bfa0' : '#8f3a33');
    }
    r(308, 584, 76, 14, '#8b6650');
    r(308, 584, 76, 3, '#b08b51');
    for (const [x, col] of [[314, '#cf5f4d'], [330, '#e0b04c'], [346, '#7fae5a'], [362, '#cf5f4d']]) {
      r(x, 578, 10, 7, col);
      r(x + 2, 576, 4, 2, '#f1d68a');
    }
    // Barrels, crates and sacks.
    const barrel = (x, y) => {
      r(x + 2, y + 18, 20, 4, '#233a3440');
      r(x, y, 18, 20, '#7a5636');
      r(x + 2, y, 3, 20, '#a37a4b');
      r(x, y + 4, 18, 2, '#4b3a2a');
      r(x, y + 14, 18, 2, '#4b3a2a');
    };
    const crate = (x, y) => {
      r(x + 2, y + 17, 22, 4, '#233a3440');
      r(x, y, 22, 18, '#9a7648');
      r(x + 2, y + 2, 18, 14, '#b88d57');
      r(x, y, 22, 2, '#6c5232');
      r(x + 10, y, 2, 18, '#6c5232');
    };
    barrel(402, 606); barrel(422, 610); crate(398, 580);
    barrel(330, 680); crate(325, 705);
    r(224, 646, 16, 14, '#d4c9a0'); r(228, 642, 8, 6, '#c2b78c');
    // Notice board near the plaza.
    r(396, 506, 4, 36, '#6c5232'); r(432, 506, 4, 36, '#6c5232');
    r(392, 496, 48, 30, '#8b6650');
    r(396, 500, 40, 22, '#d9cba0');
    r(400, 504, 12, 8, '#f4ecd0'); r(416, 506, 14, 6, '#f4ecd0'); r(402, 514, 10, 5, '#f4ecd0');
    r(404, 505, 2, 2, '#b5483e'); r(420, 507, 2, 2, '#b5483e');
    // Benches by the plaza.
    for (const [x, y] of [[440, 588], [540, 588], [588, 462]]) {
      r(x, y + 12, 36, 4, '#233a3440');
      r(x, y, 36, 5, '#a37a4b');
      r(x, y + 6, 36, 4, '#8b6650');
      r(x + 3, y + 10, 4, 6, '#4b3a2a');
      r(x + 29, y + 10, 4, 6, '#4b3a2a');
    }
    // Festival bunting between the two lamp posts.
    for (let i = 0; i < 20; i++) {
      const x = 395 + i * 11, y = 376 + Math.sin(i / 19 * Math.PI) * 12;
      r(x, y, 12, 2, '#5b4a38');
      r(x + 2, y + 2, 7, 7, ['#e07a8f', '#f3d89b', '#7fb5c8', '#a4c777'][i % 4]);
      r(x + 4, y + 8, 3, 2, ['#e07a8f', '#f3d89b', '#7fb5c8', '#a4c777'][i % 4]);
    }
    // Village welcome sign and tall banners at the east entrance.
    r(640, 466, 4, 30, '#6c5232');
    r(626, 456, 32, 14, '#8b6650');
    r(629, 459, 26, 8, '#d9cba0');
    r(633, 462, 18, 2, '#6c5232');
    for (const x of [570, 680]) {
      r(x, 440, 3, 42, '#765f43');
      r(x + 3, 442, 16, 24, '#3f6d86');
      r(x + 3, 462, 8, 6, '#3f6d86');
      r(x + 7, 449, 8, 8, '#f3d89b');
    }
  }
  buildCave(c, r) {
    const R = { deep: '#14101f', rock: '#211b30', mid: '#2c2540', hi: '#3d3456', lip: '#54496f' };
    const inC = (x, y) => y >= CAVE.top && inCave(x, y) && !CAVE.pools.some(p => ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 <= 1);
    // Mountain mass with a jagged ridge above the cave mouth.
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
      if (hash(x + 9) > .78) {r(x + 2, top - 4, 6, 5, '#7b7194');}
    }
    // Floor, rim shading and cliff faces, sampled on an 8px grid.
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
    // Stalactites hanging from the back wall.
    for (let x = 250; x < 1200; x += 14) for (let y = CAVE.top + 10; y < WORLD.height; y += 4) {
      if (inC(x, y) && !inC(x, y - 6) && hash(x * .9 + y * .3) > .35) {
        const len = 7 + Math.floor(hash(x + y) * 16);
        for (let i = 0; i < len; i += 3) r(x - (len - i) / 5, y - 6 + i, Math.max(2, Math.round((len - i) / 2.5)), 3, i < 6 ? '#54496f' : '#3a3152');
        break;
      }
    }
    // Entrance arch, sign and braziers.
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
    // Crystals.
    const crystal = (x, y, s, a, b) => {
      r(x - 7 * s, y + 2, 16 * s, 4, '#17121f88');
      for (const [dx, h, w] of [[-5, 20, 5], [0, 32, 6], [5, 15, 5], [-9, 11, 4]]) {
        r(x + dx * s, y - h * s, w * s, h * s, a);
        r(x + dx * s + 1, y - h * s, Math.max(1, w * s * .4), h * s, b);
        r(x + dx * s + 1, y - h * s - 3, Math.max(2, w * s - 2), 3, '#e8fdff');
      }
    };
    for (const [x, y, s, k] of CAVE_CRYSTALS) crystal(x, y, s, k ? '#2fb7d6' : '#a24fd8', k ? '#7ff3ff' : '#e9a8ff');
    // Stalagmites, bones, mushrooms, hoard and rune circle.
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
    // Pools.
    for (const p of CAVE.pools) {
      const lava = p.kind === 'lava';
      for (let yy = -p.ry; yy <= p.ry; yy += 3) {
        const half = Math.floor(p.rx * Math.sqrt(1 - (yy / p.ry) ** 2));
        r(p.x - half - 4, p.y + yy, half * 2 + 8, 3, lava ? '#4a1812' : '#1b3b52');
        r(p.x - half, p.y + yy, half * 2, 3, lava ? (yy % 6 ? '#d6422a' : '#ff7a2b') : (yy % 6 ? '#1f5a7a' : '#2a7a9a'));
        if (hash(yy * 3 + p.x) > .5) r(p.x - half * .5, p.y + yy, half * .8, 1, lava ? '#ffd05a' : '#8ae0ef');
      }
    }
    // Long south corridor crimson carpet & hellfire braziers leading to Demon Queen Lilith
    r(708, 1515, 24, 370, '#781925');
    r(712, 1515, 16, 370, '#a62634');
    r(710, 1515, 2, 370, '#d9a441');
    r(728, 1515, 2, 370, '#d9a441');
    for (const y of [1580, 1675, 1770, 1850]) {
      for (const x of [688, 750]) {
        r(x - 4, y - 6, 8, 12, '#3d2a24');
        r(x - 3, y - 14, 6, 8, '#ff6e26');
        r(x - 2, y - 17, 4, 5, '#ffe07d');
      }
    }
    // Demon Sanctuary sigil & obsidian throne altar at (720, 1980)
    for (let a = 0; a < 72; a++) {
      const ang = a / 72 * Math.PI * 2;
      r(720 + Math.cos(ang) * 145 - 2, 1980 + Math.sin(ang) * 58 - 1, 5, 3, a % 3 ? '#c82b3a' : '#ff9d2e');
    }
    r(680, 1890, 80, 42, '#2a1622');
    r(690, 1876, 60, 16, '#4a1b2a');
    r(700, 1882, 40, 10, '#ff6e26');
  }
  drawDemoness(c, entity, time) {
    const { x, y } = entity;
    const s = entity.facing === -1 ? -1 : 1;
    const bob = Math.round(Math.sin(time * 3.5) * 2);
    const flap = Math.round(Math.sin(time * 5) * 5);
    c.save();
    c.fillStyle = 'rgba(25, 8, 14, 0.45)';
    c.beginPath(); c.ellipse(x, y + 2, 18, 6, 0, 0, Math.PI * 2); c.fill();
    c.translate(x, y + bob);
    c.scale(s, 1);
    // Bat wings
    c.fillStyle = '#3b1522';
    c.beginPath();
    c.moveTo(-6, -34); c.lineTo(-34, -54 - flap); c.lineTo(-26, -24 - flap * .4); c.lineTo(-14, -22); c.closePath();
    c.moveTo(6, -34); c.lineTo(34, -54 - flap); c.lineTo(26, -24 - flap * .4); c.lineTo(14, -22); c.closePath();
    c.fill();
    c.strokeStyle = '#9e2638'; c.lineWidth = 1.5; c.stroke();
    // Satyr / horse-like digitigrade legs & hooves
    const step = time ? Math.sin(time * 10) * 3 : 0;
    c.fillStyle = '#7a1f2b';
    c.beginPath();
    c.moveTo(-8, -18); c.lineTo(-12, -9 + step * .4); c.lineTo(-6, -1 + step * .4); c.lineTo(-3, -10); c.closePath();
    c.moveTo(5, -18); c.lineTo(9, -9 - step * .4); c.lineTo(6, -1 - step * .4); c.lineTo(2, -10); c.closePath();
    c.fill();
    c.fillStyle = '#1b1116';
    c.fillRect(-9, -3 + step * .4, 6, 4);
    c.fillRect(3, -3 - step * .4, 6, 4);
    // Red-skinned torso & crimson-gold armor
    c.fillStyle = '#d93842';
    c.beginPath(); c.roundRect(-9, -36, 18, 18, 5); c.fill();
    c.fillStyle = '#3b121b';
    c.fillRect(-8, -28, 16, 10);
    c.fillStyle = '#f2c45a';
    c.fillRect(-8, -22, 16, 2);
    // Head, horns, fiery hair & glowing eyes
    c.fillStyle = '#d93842';
    c.beginPath(); c.arc(0, -45, 8.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1e1318';
    c.beginPath(); c.arc(0, -47, 9.5, Math.PI * .9, Math.PI * 2.1); c.fill();
    // Curved demon horns
    c.strokeStyle = '#26141b'; c.lineWidth = 3.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-5, -51); c.quadraticCurveTo(-13, -62, -9, -66); c.moveTo(5, -51); c.quadraticCurveTo(13, -62, 9, -66); c.stroke();
    c.fillStyle = '#ffd24d';
    c.fillRect(2, -45, 3, 2); c.fillRect(-4, -45, 3, 2);
    c.restore();
    drawWeapon(c, 'infernoBlade', x, y - 14, .9, s);
  }
  house(c, x, y, w, h, roof) {
    c.save();
    // Soft ground shadow
    c.fillStyle = 'rgba(20, 34, 28, 0.28)';
    c.beginPath();
    c.roundRect(x + 8, y + h - 8, w, 18, 8);
    c.fill();
    // Timber-framed wall with gradient
    const wg = c.createLinearGradient(0, y + 36, 0, y + h);
    wg.addColorStop(0, '#dfd2ab');
    wg.addColorStop(1, '#b8a880');
    c.fillStyle = wg;
    c.beginPath();
    c.roundRect(x + 7, y + 36, w - 14, h - 36, 4);
    c.fill();
    // Stone foundation
    c.fillStyle = '#7d7660';
    c.fillRect(x + 7, y + h - 14, w - 14, 14);
    // Wooden door
    c.fillStyle = '#5e442f';
    c.beginPath();
    c.roundRect(x + w * .42, y + h - 48, 29, 48, [12, 12, 0, 0]);
    c.fill();
    c.fillStyle = '#8a6745';
    c.beginPath();
    c.roundRect(x + w * .44, y + h - 44, 23, 44, [10, 10, 0, 0]);
    c.fill();
    c.fillStyle = '#f0cf7b';
    c.beginPath();
    c.arc(x + w * .54, y + h - 22, 2.5, 0, Math.PI * 2);
    c.fill();
    // Warm glowing windows
    for (const xx of [x + 25, x + w - 48]) {
      c.fillStyle = '#524938';
      c.beginPath();
      c.roundRect(xx, y + h - 51, 23, 27, 4);
      c.fill();
      const win = c.createRadialGradient(xx + 11, y + h - 38, 2, xx + 11, y + h - 38, 14);
      win.addColorStop(0, '#fff0b3');
      win.addColorStop(1, '#689aa0');
      c.fillStyle = win;
      c.fillRect(xx + 3, y + h - 48, 17, 20);
      c.fillStyle = '#c0b68c';
      c.fillRect(xx + 11, y + h - 48, 2, 20);
      c.fillRect(xx + 3, y + h - 39, 17, 2);
    }
    // Pitched shingled roof
    const rg = c.createLinearGradient(0, y, 0, y + 56);
    rg.addColorStop(0, roof);
    rg.addColorStop(1, '#2c2224');
    c.fillStyle = rg;
    c.beginPath();
    c.moveTo(x + 26, y);
    c.lineTo(x + w - 26, y);
    c.lineTo(x + w + 6, y + 54);
    c.lineTo(x - 6, y + 54);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.16)';
    c.lineWidth = 1.5;
    c.stroke();
    // Chimney
    c.fillStyle = '#7c7b6a';
    c.fillRect(x + 18, y + 2, 19, 23);
    c.fillStyle = '#aaa28b';
    c.fillRect(x + 15, y - 2, 24, 7);
    c.restore();
  }
  tree(c, t) {
    const x = t.x,
      y = t.y,
      s = t.size,
      r = (a, b, w, h, col) => this.rect(c, x + a * s, y + b * s, Math.ceil(w * s), Math.ceil(h * s), col);
    // Reuse a small set of layered pixel canopies at every tree scale.
    const variant = Math.floor(hash(Math.floor(x + y)) * 4);
    if (!this.treeSprites.has(variant)) {
      const sprite = document.createElement('canvas');
      sprite.width = 100;
      sprite.height = 124;
      const sc = sprite.getContext('2d');
      const block = (a, b, w, h, col) => this.rect(sc, a + 50, b + 112, w, h, col);
      block(-7, -47, 15, 49, '#354335');
      block(-4, -43, 7, 44, '#795b3d');
      block(-2, -39, 3, 39, '#b08b51');
      block(-12, -1, 10, 4, '#4a5135');
      block(5, -2, 10, 5, '#4a5135');
      const colors = ['#213f39', '#2c5440', '#396b45', '#4b8050', '#639451', '#8eae62'];
      for (const [cx, cy, radius] of [[-19, -49, 23], [19, -53, 25], [0, -78, 28], [-19, -73, 20], [8, -96, 17]]) {
        for (let row = -radius; row <= radius; row += 4) {
          const half = Math.floor(Math.sqrt(radius * radius - row * row) / 4) * 4;
          block(cx - half, cy + row, half * 2 + 4, 4, colors[1]);
        }
        for (let j = 0; j < 46; j++) {
          const dx = (hash(j * 7 + cx + variant) - .5) * radius * 1.7;
          const dy = (hash(j * 11 + cy + variant) - .5) * radius * 1.6;
          if (dx * dx + dy * dy > radius * radius * .7) continue;
          const shade = Math.max(0, Math.min(5, Math.floor(3 - dy / radius * 2 - dx / radius)));
          block(cx + Math.round(dx / 3) * 3, cy + Math.round(dy / 3) * 3, 7, 4, colors[shade]);
        }
      }
      this.treeSprites.set(variant, sprite);
    }
    c.fillStyle = '#1c38313d';
    c.beginPath();
    c.ellipse(x + 12 * s, y + 3, 35 * s, 12 * s, -.2, 0, Math.PI * 2);
    c.fill();
    c.drawImage(this.treeSprites.get(variant), Math.round(x - 50 * s), Math.round(y - 112 * s), Math.round(100 * s), Math.round(124 * s));
  }
  person(c, x, y, color, time = 0, facing = 1, hero = false, weapon = 'sword', appearance = {}) {
    if(hero) return drawKnight(c,x,y,time,facing,weapon,color,appearance);
    const walk = Math.sin(time * 12) * 3;
    const bob = time ? Math.abs(Math.sin(time * 12)) * -1.5 : 0;
    c.save();
    // Soft ground shadow
    c.fillStyle = 'rgba(14, 24, 22, 0.35)';
    c.beginPath();
    c.ellipse(x, y + 1, 14, 5, 0, 0, Math.PI * 2);
    c.fill();
    c.translate(x, y + bob);
    c.scale(facing, 1);

    // Legs & boots
    c.fillStyle = '#2d3442';
    c.beginPath();
    c.roundRect(-7, -14, 5, 13 + walk * .4, 2.5);
    c.roundRect(2, -14, 5, 13 - walk * .4, 2.5);
    c.fill();
    c.fillStyle = '#4e4237';
    c.beginPath();
    c.ellipse(-4.5, -1 + walk * .4, 4.5, 2.5, 0, 0, Math.PI * 2);
    c.ellipse(4.5, -1 - walk * .4, 4.5, 2.5, 0, 0, Math.PI * 2);
    c.fill();

    // Flowing cape for hero
    if (hero) {
      const flutter = Math.sin(time * 8) * 3;
      const cg = c.createLinearGradient(-14, -32, -6, -4);
      cg.addColorStop(0, '#2c5375');
      cg.addColorStop(1, '#1b344d');
      c.fillStyle = cg;
      c.beginPath();
      c.moveTo(-6, -31);
      c.quadraticCurveTo(-18 + flutter, -18, -15 + flutter, -4);
      c.lineTo(4, -5);
      c.closePath();
      c.fill();
    }

    // Torso / tunic with shading
    const tg = c.createLinearGradient(0, -32, 0, -12);
    tg.addColorStop(0, color);
    tg.addColorStop(1, '#26303d');
    c.fillStyle = tg;
    c.beginPath();
    c.roundRect(-10, -31, 20, 19, 6);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.18)';
    c.lineWidth = 1;
    c.stroke();

    // Belt & buckle
    c.fillStyle = '#5a4632';
    c.fillRect(-9, -17, 18, 3.5);
    c.fillStyle = '#e8c872';
    c.fillRect(-2, -17.5, 4, 4.5);

    // Shoulders
    c.fillStyle = hero ? '#b8c7c9' : '#c9b489';
    c.beginPath();
    c.ellipse(-10, -28, 4.5, 3.5, 0, 0, Math.PI * 2);
    c.ellipse(10, -28, 4.5, 3.5, 0, 0, Math.PI * 2);
    c.fill();

    // Head
    c.fillStyle = '#ebcaa0';
    c.beginPath();
    c.arc(0, -39, 8.5, 0, Math.PI * 2);
    c.fill();

    // Hair / Helmet
    c.fillStyle = hero ? '#cad2cc' : '#5e4b36';
    c.beginPath();
    c.arc(0, -41, 9.2, Math.PI * .95, Math.PI * 2.05);
    c.fill();

    // Eye
    c.fillStyle = '#253138';
    c.beginPath();
    c.ellipse(4, -38.5, 1.4, 2, 0, 0, Math.PI * 2);
    c.fill();

    if (hero) {
      // Knight plume
      c.fillStyle = '#c94c4c';
      c.beginPath();
      c.ellipse(-1, -52, 4, 5, -0.3, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    if (hero) drawWeapon(c, weapon, x, y - 12, 1, facing);
  }
  healer(c, ally, time) {
    const {x,y}=ally;
    this.person(c,x,y,'#b99bd4',time);
    const r=(dx,dy,w,h,color)=>this.rect(c,x+dx,y+dy,w,h,color);
    // Long hair, lilac robe and a crystal-tipped staff.
    r(-10,-48,22,8,'#633e69');r(-12,-42,5,23,'#754777');
    r(9,-42,5,23,'#754777');r(-7,-47,16,3,'#d7a7ce');
    r(-12,-22,26,16,'#9d79bc');r(-15,-10,32,7,'#bba1d6');
    r(-13,-5,28,2,'#f1db9c');r(-2,-28,4,22,'#eee2b6');
    const side=ally.facing===-1?-1:1;
    r(side*22,-44,3,44,'#b48a60');r(side*22,-43,1,41,'#edd19c');
    r(side*22-4,-51,11,9,'#6acdb7');r(side*22-2,-54,7,14,'#a8f7df');
    r(side*22,-53,3,9,'#e2fff3');r(side*22-4,-40,11,3,'#e5cb83');
  }
  horse(c,x,y,time=0,facing=1) {
    c.save();c.translate(x,y);c.scale(facing,1);
    const r=(x,y,w,h,color)=>this.rect(c,x,y,w,h,color);
    const stride=Math.round(Math.sin(time*12)*4);
    r(-30,-2,61,8,'#172b3560');
    for(const [leg,shift] of [[-22,stride],[-12,-stride],[12,-stride],[22,stride]]) {
      r(leg,-12,6,17+shift,'#68432f');r(leg-1,2+shift,8,4,'#352f2a');
    }
    r(-29,-31,53,23,'#a8794b');r(-24,-33,42,9,'#c0925c');
    r(17,-44,15,29,'#9a6b41');r(23,-51,21,16,'#b98955');
    r(25,-58,5,11,'#ae7e49');r(34,-57,5,9,'#ae7e49');
    r(32,-47,3,3,'#211f24');r(38,-40,11,7,'#d2ad7c');
    r(16,-48,6,22,'#473429');r(-32,-29,6,22,'#473429');
    r(-13,-31,26,6,'#354a54');r(-11,-27,22,8,'#b94940');
    r(28,-37,17,2,'#ead0a0');r(15,-30,17,2,'#d7c2a0');
    c.restore();
  }
  rider(c,p,color,time) {
    if(p.horse && p.mounted) this.horse(c,p.x,p.y,time,p.facing);
    this.person(c,p.x,p.y-(p.horse && p.mounted?24:0),color,time,p.facing,true,weaponId(p),p);
  }
  soldier(c, ally, time) {
    const {x,y}=ally;
    this.person(c,x,y,'#788c4c',time);
    const r=(dx,dy,w,h,color)=>this.rect(c,x+dx,y+dy,w,h,color);
    r(-10,-47,22,8,'#4d633b');r(-7,-52,16,7,'#71834c');
    r(-4,-54,10,3,'#879b5a');r(-14,-44,29,4,'#586e3e');
    r(-9,-45,18,2,'#a1ac68');r(-7,-28,4,13,'#596c3e');
    r(-9,-14,19,3,'#574b35');
    drawWeapon(c,'ak',x,y-12,.8,ally.facing || 1);
  }
  npcProp(c, n) {
    const r = (dx, dy, w, h, color) => this.rect(c, n.x + dx, n.y + dy, w, h, color);
    if (n.id === 'alchemist') {
      r(-11, -52, 24, 5, '#355f55'); r(-7, -62, 16, 11, '#4a7f70'); r(-7, -53, 16, 2, '#e0c36a');
      r(13, -28, 8, 12, '#6acdb7'); r(15, -32, 4, 5, '#c8f2e4'); r(14, -22, 6, 4, '#e07a8f');
    } else if (n.id === 'smith') {
      r(-9, -26, 20, 20, '#4b3a2a'); r(-9, -26, 20, 3, '#6c5232');
      r(15, -34, 4, 28, '#765f43'); r(10, -40, 16, 9, '#8d939a'); r(10, -40, 16, 2, '#c9ced3');
    } else if (n.id === 'gifter') {
      r(-12, -50, 24, 5, '#b5483e'); r(-8, -58, 16, 9, '#c9574a');
      r(12, -22, 14, 12, '#d9cba0'); r(12, -17, 14, 2, '#b5483e'); r(18, -22, 2, 12, '#b5483e');
    } else if (n.id === 'daily') {
      r(-9, -26, 20, 6, '#f3d89b'); r(-11, -52, 24, 4, '#8a5a8f');
      r(14, -30, 12, 15, '#efe3b8'); r(16, -27, 8, 1, '#a38a5a'); r(16, -23, 8, 1, '#a38a5a');
    }
  }
  guard(c, g, time) {
    const {x,y}=g;
    this.person(c,x,y,'#5b7fb0',time);
    const r=(dx,dy,w,h,color)=>this.rect(c,x+dx,y+dy,w,h,color);
    r(-10,-49,22,9,'#3b5a85');r(-7,-54,16,7,'#6f90bf');r(-2,-58,5,5,'#d8c070');
    r(-9,-30,20,16,'#6d8fc0');r(-9,-30,20,3,'#c9d4e6');r(-3,-28,6,14,'#d8c070');
    const side=g.facing===-1?-1:1,swing=g.attacking>0?(.25-g.attacking)*60:0;
    r(side*20+swing*side,-52,3,46,'#b9bfc7');r(side*20-3+swing*side,-56,9,7,'#e5e9ee');
    r(side*14,-30,10,18,'#3f5f90');
  }
  dragon(c, e, t) {
    const s = e.face === 1 ? 1 : -1, hit = e.hit > 0, winding = e.breathWind > 0;
    const r = (dx, dy, w, h, col) => this.rect(c, e.x + (s > 0 ? dx : -dx - w), e.y + dy, w, h, col);
    const body = hit ? '#f2b9a8' : '#8e2432', dark = hit ? '#e19a8c' : '#5e1822', mid = hit ? '#f6c9bb' : '#a02d3b', gold = '#e8c067';
    const bob = Math.round(Math.sin(t * 2 + e.phase) * 2), flap = Math.round(Math.sin(t * 3) * 7);
    r(-62, -4, 124, 12, '#0a081566');
    // Tail with a bone spike.
    r(-80, -30 + bob, 34, 10, dark); r(-96, -38 + bob, 22, 9, body); r(-110, -48 + bob, 18, 8, dark); r(-118, -58 + bob, 12, 8, body); r(-124, -66 + bob, 9, 9, gold);
    // Wings behind the body.
    r(-30, -112 - flap + bob, 6, 64, dark); r(-4, -122 - flap + bob, 6, 74, dark); r(22, -108 - flap + bob, 6, 60, dark);
    for (let i = 0; i < 6; i++) r(-24 + i * 9, -104 - flap + bob + i * 3, 9, 54 - i * 3, i % 2 ? '#b83a4a' : '#9a2a3a');
    r(-30, -112 - flap + bob, 62, 4, gold);
    // Legs, body, belly plates and spikes.
    r(-34, -18, 16, 18, dark); r(20, -18, 16, 18, dark); r(-36, -4, 22, 5, '#2c1018'); r(18, -4, 22, 5, '#2c1018');
    r(-52, -56 + bob, 104, 40, body); r(-46, -60 + bob, 92, 8, mid); r(-42, -30 + bob, 84, 14, '#e0b062');
    for (let i = 0; i < 6; i++) r(-40 + i * 14, -28 + bob, 10, 2, '#b07a38');
    for (let x = -46; x <= 38; x += 14) r(x, -70 + bob, 8, 12, gold);
    // Neck and head.
    r(34, -80 + bob, 22, 34, body); r(30, -74 + bob, 14, 8, mid);
    r(48, -96 + bob, 44, 28, mid); r(84, -90 + bob, 20, 16, body); r(52, -100 + bob, 38, 6, dark);
    r(52, -112 + bob, 6, 18, gold); r(66, -116 + bob, 6, 20, gold);
    r(78, -76 + bob + (winding ? 8 : 0), 28, 8, dark);
    r(92, -78 + bob + (winding ? 7 : 0), 3, 4, '#fff'); r(98, -78 + bob + (winding ? 7 : 0), 3, 4, '#fff'); r(90, -83 + bob, 3, 4, '#fff');
    r(68, -90 + bob, 8, 7, '#ffd34a'); r(71, -90 + bob, 3, 7, '#2c1018'); r(98, -88 + bob, 3, 3, '#2c1018');
    if (winding) {
      const k = 1 - e.breathWind / 1.1;
      r(100, -84 + bob, 6 + k * 8, 6 + k * 8, '#ffb040'); r(102, -82 + bob, 3 + k * 5, 3 + k * 5, '#fff0a0');
    }
    if (e.fire > 0) {
      const ang = e.aim || 0, o = { x: e.x + s * 0 + Math.cos(ang) * 100, y: e.y - 76 + Math.sin(ang) * 100 };
      for (let i = 0; i < 26; i++) {
        const d = 10 + i * 12, w = 5 + i * .9, jitter = (hash(i * 7 + Math.floor(t * 20)) - .5) * (4 + i);
        const x = e.x + Math.cos(ang) * d - Math.sin(ang) * jitter, y = e.y - 40 + Math.sin(ang) * d + Math.cos(ang) * jitter;
        this.rect(c, x - w / 2, y - w / 2, w, w, i % 3 === 0 ? '#ffe27a' : i % 3 === 1 ? '#ff8a2b' : '#d6422a');
        if (i % 2) this.rect(c, x - w / 4, y - w / 4, w / 2, w / 2, '#fff3b0');
      }
    }
    // Name and health bar.
    const bx = e.x - 60, by = e.y - 138;
    c.textAlign = 'center'; c.font = 'bold 10px Georgia'; c.fillStyle = '#271018'; c.fillText(e.name || 'Hỏa Long', e.x + 1, by - 5); c.fillStyle = '#ffd98a'; c.fillText(e.name || 'Hỏa Long', e.x, by - 6);
    this.rect(c, bx - 1, by - 1, 122, 8, '#150a10'); this.rect(c, bx, by, Math.max(0, 120 * e.hp / e.maxHp), 6, '#d6422a'); this.rect(c, bx, by, Math.max(0, 120 * e.hp / e.maxHp), 2, '#ff8a6b');
  }
  drawCaveAmbience(c, game, w, h) {
    const p = game.p, depth = Math.max(0, Math.min(1, (p.y - 1030) / 90));
    if (depth <= 0) return;
    const t = game.time, ox = Math.floor(this.cam.x), oy = Math.floor(this.cam.y);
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
    for (const y of [1580, 1675, 1770, 1850]) { glow(688, y - 10, 75, '255,95,40', .45); glow(750, y - 10, 75, '255,95,40', .45); }
    glow(720, 1965, 220 + Math.sin(t * 3) * 16, '255,70,50', .42);
    for (const e of game.enemies) if (e.boss && e.fire > 0) glow(e.x + Math.cos(e.aim || 0) * 160, e.y - 40 + Math.sin(e.aim || 0) * 160, 190, '255,150,50', .6);
    // Sparkles, embers and drifting dust.
    for (let i = 0; i < 40; i++) {
      const ex = 300 + hash(i * 3) * 880, ey = 1090 + ((hash(i * 5) * 440 - t * (8 + hash(i) * 14)) % 440 + 440) % 440;
      if (!inCave(ex, ey)) continue;
      const lava = i % 3 === 0, tw = .5 + .5 * Math.sin(t * 3 + i);
      c.fillStyle = lava ? `rgba(255,${120 + (i % 5) * 20},60,${.7 * tw * depth})` : `rgba(180,230,255,${.5 * tw * depth})`;
      c.fillRect(Math.round(ex + Math.sin(t + i) * 6 - ox), Math.round(ey - oy), 2, 2);
    }
    c.restore();
  }
  enemy(c, e, t) {
    if(e.type==='ogre') return drawOgre(c,e,t,(...args)=>this.rect(c,...args));
    if(e.type==='samurai') return drawSamurai(c,e,t,(...args)=>this.rect(c,...args));
    if (e.type === 'dragon') return this.dragon(c, e, t);
    const r = (x, y, w, h, col) => this.rect(c, e.x + x, e.y + y, w, h, col);
    if (e.type === 'oni' || e.type === 'kitsune') { drawYokai(c, e, t, (...args) => this.rect(c, ...args)); } else {
    r(-17, -2, 35, 8, '#244a3655');
    if (e.type === 'slime') {
      let b = Math.round(Math.sin(t * 4 + e.phase) * 2);
      r(-17, -17 + b, 34, 16 - b, e.hit ? '#f1e1a4' : '#5b9e65');
      r(-13, -26 + b, 26, 20, e.hit ? '#fff4d1' : '#89c47b');
      r(-8, -29 + b, 15, 8, '#b8db8e');
      r(-9, -16 + b, 4, 5, '#233f40');
      r(6, -16 + b, 4, 5, '#233f40');
      r(-3, -7 + b, 6, 2, '#467551');
      r(-12, -23 + b, 6, 4, '#e6f4c7');
      r(9, -10 + b, 4, 4, '#68a477');
      r(-11, -2, 23, 2, '#356a59');
      r(-7, -15 + b, 1, 2, '#ffffff');
      r(7, -15 + b, 1, 2, '#ffffff');
    } else {
      r(-22, -25, 36, 20, e.hit ? '#c6d7d3' : '#87958d');
      r(8, -32, 18, 20, '#a2aaa0');
      r(10, -38, 6, 12, '#657b75');
      r(21, -37, 5, 11, '#657b75');
      r(17, -25, 3, 3, '#e2c878');
      r(22, -19, 9, 5, '#4c625e');
      r(-21, -10, 6, 13, '#5c716e');
      r(4, -10, 6, 13, '#5c716e');
      r(-30, -30, 13, 8, '#a7b1a4');
    }
    }
    if (e.slow > 0) {
      c.strokeStyle = '#99eeff';
      c.lineWidth = 1;
      c.beginPath();
      c.ellipse(e.x, e.y, 22, 7, 0, 0, Math.PI * 2);
      c.stroke();
      r(-20, -20, 3, 8, '#b5f6ff');
      r(17, -12, 3, 9, '#b5f6ff');
    }
    if (e.hp < e.maxHp) {
      r(-20, -43, 40, 4, '#273e36');
      r(-20, -43, Math.ceil(40 * e.hp / e.maxHp), 4, '#d3a66a');
    }
    if (Math.hypot(e.x - this.player.x, e.y - this.player.y) < 140) {
      c.font = '9px sans-serif';
      c.textAlign = 'center';
      c.fillStyle = '#f1efd5';
      c.fillText(e.type === 'slime' ? 'Slime xanh · 1' : 'Sói rừng · 3', e.x, e.y - 51);
    }
  }
  render(game) {
    const box = this.canvas.getBoundingClientRect();
    const w = Math.round(box.width),
      h = Math.round(box.height),
      dpr = Math.min(1.5, globalThis.window?.devicePixelRatio || 1);
    this.viewW = w;
    this.viewH = h;
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
    const c = this.ctx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.imageSmoothingEnabled = false;
    c.imageSmoothingQuality = 'high';
    this.player = game.p;
    const p = game.p;
    if (p.scene === 'arena') return this.renderArena(c, game, w, h);
    this.cam.x = Math.max(0, Math.min(WORLD.width - w, p.x - w * .48));
    this.cam.y = Math.max(0, Math.min(WORLD.height - h, p.y - h * .56));
    const cx = Math.floor(this.cam.x), cy = Math.floor(this.cam.y);
    c.clearRect(0, 0, w, h);
    c.save();
    c.translate(-cx, -cy);
    const sw = Math.min(w, WORLD.width - cx), sh = Math.min(h, WORLD.height - cy);
    if (sw > 0 && sh > 0) c.drawImage(this.terrain, cx, cy, sw, sh, cx, cy, sw, sh);
    // Animated water sparkles.
    for (let i = 0; i < 35; i++) {
      let y = (i * 33 + game.time * 10) % 1040,
        x = riverX(y) + Math.sin(i * 8) * 25;
      if (y > 470 && y < 548) continue;
      this.rect(c, x, y, 8, 1, '#bce5cb80');
    }
    campAmbience(c,game.time,(...args)=>this.rect(c,...args));
    if (isTetSeason() && cx < 850 && cy < 950) {
      drawTetDecorations(c, (...args) => this.rect(c, ...args), game.time);
    }
    const vis = (x, y) => x >= cx - 90 && x <= cx + w + 90 && y >= cy - 40 && y <= cy + h + 140;
    const entities = [...TREES.filter(t => vis(t.x, t.y)).map(t => ({
      y: t.y,
      draw: () => this.tree(c, t)
    })), ...NPCS.filter(n => vis(n.x, n.y)).map(n => ({
      y: n.y,
      draw: () => {
        if(n.id==='healer') this.healer(c,n,0);
        else if(n.id==='mercenary') this.soldier(c,n,0);
        else if(n.id==='sakura_samurai') drawFemaleSamurai(c,n,0,(...args)=>this.rect(c,...args));
        else if(n.id==='demon_queen') this.drawDemoness(c,n,game.time);
        else if(n.id==='sakura_shrine') {
          c.save();c.strokeStyle='#ff9ac888';c.lineWidth=2;c.beginPath();c.ellipse(n.x,n.y-12,18+Math.sin(game.time*3)*3,7,0,0,Math.PI*2);c.stroke();c.restore();
        }
        else if(n.id==='pham_duc') { this.person(c,n.x,n.y,n.color,0,1,false); drawWeapon(c,'spear',n.x,n.y-12,1,1); }
        else {
          if(n.id==='petkeeper') drawPet(c,{kind:'wolf',x:n.x+35,y:n.y+12,facing:1},game.time,(...args)=>this.rect(c,...args));
          if(n.id==='stable') this.horse(c,n.x+45,n.y+14,0,1);
          this.person(c, n.x, n.y, n.color);
          this.npcProp(c, n);
        }
        c.textAlign = 'center';
        c.font = '9px sans-serif';
        c.fillStyle = '#e7dda7';
        c.fillText(n.name, n.x, n.y - 62);
        c.font = '7px sans-serif';
        c.fillStyle = '#e7e9d7';
        c.fillText(n.role, n.x, n.y - 52);
        const mark = n.id === 'gifter' && !p.gift ? '🎁' : n.id === 'daily' && p.daily?.day !== dayKey() ? '★' : '';
        if (mark) {
          c.font = 'bold 16px Georgia';
          c.fillStyle = '#ffe29a';
          c.fillText(mark, n.x, n.y - 72 + Math.round(Math.sin(game.time * 4)) * 2);
        }
        if (n.id === 'elara' && p.quest < 2) {
          c.font = 'bold 18px Georgia';
          c.fillStyle = '#ffe29a';
          c.fillText(p.quest === 0 ? '!' : p.kills >= 5 ? '?' : '!', n.x, n.y - 77);
        }
      }
    })), ...game.enemies.filter(e => !e.dead && (e.boss || vis(e.x, e.y))).map(e => ({
      y: e.y,
      draw: () => this.enemy(c, e, game.time)
    })), {
      y: p.y,
      draw: () => {
        // Damage feedback must never hide the character on alternating frames.
        if (game.invulnerable > 0) {
          c.save();
          c.strokeStyle = '#ffd7a6';
          c.lineWidth = 2;
          c.beginPath();
          c.ellipse(p.x, p.y - 2, 20, 8, 0, 0, Math.PI * 2);
          c.stroke();
          c.restore();
        }
        c.save();c.strokeStyle='#d5ead0cc';c.lineWidth=1.5;c.fillStyle='#122b3c55';
        c.beginPath();c.ellipse(p.x,p.y+3,p.mounted?28:23,9,0,0,Math.PI*2);c.fill();c.stroke();c.restore();
        this.rider(c,{...p,attackAnim:game.attackAnim},'#518ca3',game.walking?game.time:0);
        c.font = 'bold 11px sans-serif';
        c.textAlign = 'center';
        c.lineWidth=3;c.strokeStyle='#10232d';
        c.strokeText(p.name,p.x,p.y-(p.mounted?98:88));
        c.fillStyle = '#fff5d1';
        c.fillText(p.name, p.x, p.y - (p.mounted?98:88));
        c.fillStyle = '#b6cc8b';
        c.font = '7px sans-serif';
        c.fillText(`KIẾM SĨ · ${p.level}${p.mounted?' · CƯỠI NGỰA':''}`,p.x,p.y-(p.mounted?86:77));
      }
    }];
    for (const other of (game.others || []).filter(o => (o.scene || 'world') === (p.scene || 'world'))) entities.push({
      y: other.y,
      draw: () => {
        this.rider(c,other,'#c69aab',game.time);
        c.font = '9px sans-serif';
        c.textAlign = 'center';
        c.fillStyle = '#f2dfad';
        c.fillText(other.name, other.x, other.y - (other.mounted?82:58));
      }
    });
    for (const g of game.guards || []) entities.push({y:g.y,draw:()=>{
      this.guard(c,g,g.walking?game.time:0);
      c.textAlign='center';c.font='8px sans-serif';c.fillStyle='#9fc8ff';
      c.fillText(g.name,g.x,g.y-62);
    }});
    const companions=game.companions || [...(game.companion?[{...game.companion,kind:'soldier',own:true}]:[]),...(game.healer?[{...game.healer,kind:'healer',own:true}]:[]),...(game.samuraiAlly?[{...game.samuraiAlly,kind:'samurai',own:true}]:[]),...(game.spearAlly?[{...game.spearAlly,kind:'spear',own:true}]:[]),...(game.demonAlly?[{...game.demonAlly,kind:'demon',own:true}]:[])];
    for(const ally of companions) entities.push({y:ally.y,draw:()=>{
      if(ally.kind==='healer') this.healer(c,ally,ally.walking?game.time:0);
      else if(ally.kind==='samurai') drawFemaleSamurai(c,ally,ally.walking?game.time:0,(...args)=>this.rect(c,...args));
      else if(ally.kind==='demon') this.drawDemoness(c,ally,game.time);
      else if(ally.kind==='spear') { this.person(c,ally.x,ally.y,'#3a6896',ally.walking?game.time:0,ally.facing,false); drawWeapon(c,'spear',ally.x,ally.y-12,1,ally.facing||1); }
      else this.soldier(c,ally,ally.walking?game.time:0);
      c.textAlign='center';c.font='8px sans-serif';c.fillStyle='#b6ed9e';
      const name=ally.kind==='healer'?'Linh':ally.kind==='samurai'?'Ayaka':ally.kind==='demon'?'Kassy':ally.kind==='spear'?'Phạm Đức':'Bình';
      c.fillText(ally.own?`${name} · Đồng đội`:`${name} · ${ally.name}`,ally.x,ally.y-62);
    }});
    const pets=game.petFollowers || (game.petFollower?[{...game.petFollower,own:true}]:[]);
    for(const pet of pets) if(Object.hasOwn(PETS,pet.kind)) entities.push({y:pet.y,draw:()=>{
      drawPet(c,pet,game.time,(...args)=>this.rect(c,...args));
      c.textAlign='center';c.font='7px sans-serif';c.fillStyle=PETS[pet.kind].color;
      c.fillText(`${PETS[pet.kind].name}${pet.own?' · Của bạn':''}`,pet.x,pet.y-51);
    }});
    entities.sort((a, b) => a.y - b.y);
    for (const e of entities) e.draw();
    const locked=game.enemies.find(e=>e.id===game.combatTargetId && !e.dead && e.hp>0);
    if(locked) {
      c.save();c.strokeStyle='#ffe394';c.lineWidth=2;
      c.beginPath();c.ellipse(locked.x,locked.y+2,locked.boss?48:26,locked.boss?17:10,0,0,Math.PI*2);c.stroke();
      c.fillStyle='#ffe394';c.beginPath();c.moveTo(locked.x-6,locked.y-(locked.boss?115:65));c.lineTo(locked.x+6,locked.y-(locked.boss?115:65));c.lineTo(locked.x,locked.y-(locked.boss?105:55));c.fill();c.restore();
    }
    if (game.target) {
      c.strokeStyle = '#e9daa2';
      c.lineWidth = 1;
      c.beginPath();
      c.ellipse(game.target.x, game.target.y, 10, 4, 0, 0, Math.PI * 2);
      c.stroke();
    }
    if (game.attackAnim > 0 && game.whirling) {
      c.strokeStyle = game.whirling ? '#fff1b1' : '#dfefde';
      c.lineWidth = game.whirling ? 5 : 3;
      c.beginPath();
      c.arc(p.x, p.y - 15, game.whirling ? 68 : 40, game.whirling ? game.time * 20 : p.facing > 0 ? -1.3 : 1.7, game.whirling ? game.time * 20 + 5 : p.facing > 0 ? 1.3 : 4.6);
      c.stroke();
      c.strokeStyle = '#e8c87f66';
      c.lineWidth = 9;
      c.stroke();
    }
    const orbits=game.sawOrbits || (game.orbitSaws?[{...game.orbitSaws,x:p.x,y:p.y}]:[]);
    drawSawOrbits(c,orbits,game.snapshotAt===undefined?0:Math.min(.15,(performance.now()-game.snapshotAt)/1000));
    this.drawSkillEffects(c, game);
    for (const f of game.effects) {
      c.globalAlpha = Math.min(1, f.life * 2);
      c.font = 'bold 14px Georgia';
      c.textAlign = 'center';
      c.fillStyle = '#273b38';
      c.fillText(f.text, f.x + 1, f.y + 1);
      c.fillStyle = f.color;
      c.fillText(f.text, f.x, f.y);
    }
    c.globalAlpha = 1;
    // Fireflies, falling leaves and quiet environmental movement.
    for (let i = 0; i < 20; i++) {
      let x = hash(i + 77) * 1440 + Math.sin(game.time * .4 + i) * 16,
        y = (hash(i + 88) * 1040 + game.time * 4) % 1040;
      this.rect(c, x, y, 2, 2, '#e5df9b88');
    }
    c.restore();
    // Soft morning light and edge shading, independent of camera position.
    if (!this.screenGrads || this.screenGrads.w !== w || this.screenGrads.h !== h) {
      const light = c.createLinearGradient(0, 0, w, h);
      light.addColorStop(0, '#ffe5a219');
      light.addColorStop(.5, '#ffe5a200');
      light.addColorStop(1, '#143c4920');
      const vignette = c.createRadialGradient(w / 2, h / 2, h * .25, w / 2, h / 2, Math.max(w, h) * .7);
      vignette.addColorStop(0, '#071e2200');
      vignette.addColorStop(1, '#071e2255');
      this.screenGrads = { w, h, light, vignette };
    }
    c.fillStyle = this.screenGrads.light;
    c.fillRect(0, 0, w, h);
    c.fillStyle = this.screenGrads.vignette;
    c.fillRect(0, 0, w, h);
    this.drawCaveAmbience(c, game, w, h);
    this.drawDaylight(c,game,w,h);
    // Global rain & falling sakura petals in the eastern cherry blossom region.
    if (!this.reducedMotion) {
      c.save();
      if ((worldSeconds(game) % 90) < 25) {
        c.strokeStyle = '#a8d8f055';
        c.lineWidth = 1;
        c.beginPath();
        for (let i = 0; i < 65; i++) {
          const rx = ((hash(i * 13) * w + game.time * 90) % w + w) % w;
          const ry = ((hash(i * 17) * h + game.time * 420) % h + h) % h;
          c.moveTo(rx, ry);
          c.lineTo(rx - 4, ry + 11);
        }
        c.stroke();
      }
      if (this.cam.x + w > 1950) {
        for (let i = 0; i < 28; i++) {
          const px = ((hash(i * 19 + 5) * w + Math.sin(game.time * 1.4 + i) * 28 - game.time * 24) % w + w) % w;
          const py = ((hash(i * 23 + 9) * h + game.time * (28 + (i % 4) * 8)) % h + h) % h;
          this.rect(c, px, py, 4, 3, i % 2 ? '#f8b4c8' : '#ffdbe6');
        }
      }
      c.restore();
    }
    this.drawMini(game);
  }
  renderArena(c, game, w, h) {
    const p = game.p;
    this.cam.x = Math.max(0, Math.min(ARENA.width - w, p.x - w * .5));
    this.cam.y = Math.max(0, Math.min(ARENA.height - h, p.y - h * .55));
    const cx = Math.floor(this.cam.x), cy = Math.floor(this.cam.y);
    c.fillStyle = '#18141e';
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(-cx, -cy);
    // Colosseum stone walls & floor
    c.fillStyle = '#2b2433';
    c.fillRect(30, 50, 700, 420);
    const fg = c.createRadialGradient(380, 270, 40, 380, 270, 340);
    fg.addColorStop(0, '#5a4a42');
    fg.addColorStop(1, '#362c32');
    c.fillStyle = fg;
    c.fillRect(60, 90, 640, 360);
    c.strokeStyle = '#d4af37';
    c.lineWidth = 4;
    c.strokeRect(60, 90, 640, 360);
    // Battle ring
    c.strokeStyle = 'rgba(218, 78, 72, 0.55)';
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(380, 270, 220, 120, 0, 0, Math.PI * 2);
    c.stroke();
    // Corner torches
    for (const [tx, ty] of [[75, 105], [685, 105], [75, 435], [685, 435]]) {
      c.fillStyle = '#4e3f35';
      c.fillRect(tx - 6, ty - 16, 12, 20);
      c.fillStyle = '#ff9838';
      c.beginPath();
      c.arc(tx, ty - 20, 7 + Math.sin(game.time * 12 + tx) * 1.5, 0, Math.PI * 2);
      c.fill();
    }
    const fighters = [{ ...p, self: true }, ...(game.others || []).filter(o => o.scene === 'arena')];
    fighters.sort((a, b) => a.y - b.y);
    for (const f of fighters) {
      this.person(c, f.x, f.y, f.self ? '#81b5bc' : '#d66b78', f.self ? (game.walking ? game.time : 0) : game.time, f.facing || 1, true, weaponId(f));
      c.textAlign = 'center';
      c.font = 'bold 10px sans-serif';
      c.fillStyle = f.self ? '#ffffd6' : '#ffb4bc';
      c.fillText(f.name, f.x, f.y - 62);
      const max = 100 + (f.level || 1) * 20;
      c.fillStyle = '#150c14';
      c.fillRect(f.x - 24, f.y - 56, 48, 5);
      c.fillStyle = f.self ? '#77d98b' : '#e05858';
      c.fillRect(f.x - 24, f.y - 56, Math.max(0, 48 * Math.min(1, f.hp / max)), 5);
    }
    this.drawSkillEffects(c, game);
    for (const f of game.effects) {
      c.globalAlpha = Math.min(1, f.life * 2);
      c.font = 'bold 14px Georgia';
      c.textAlign = 'center';
      c.fillStyle = f.color;
      c.fillText(f.text, f.x, f.y);
    }
    c.globalAlpha = 1;
    c.restore();
    this.drawMini(game);
  }
  drawDaylight(c,game,w,h) {
    const sky=daylight(worldSeconds(game)), darkness=sky.nightAmount;
    if(darkness<=0) return;
    c.save();
    c.fillStyle=`rgba(12,20,57,${darkness*.46})`;c.fillRect(0,0,w,h);
    // Village lamps and a small pool of light keep paths and characters readable.
    c.globalCompositeOperation='screen';
    const lights=[[game.p.x,game.p.y-20,100,'172,203,240'],[300,365,115,'255,191,103'],[525,330,100,'255,202,119'],[725,505,65,'255,212,128'],[865,505,65,'255,212,128']];
    for(const [wx,wy,rgbRadius,color] of lights) {
      const x=wx-Math.floor(this.cam.x),y=wy-Math.floor(this.cam.y);
      const glow=c.createRadialGradient(x,y,3,x,y,rgbRadius);
      glow.addColorStop(0,`rgba(${color},${darkness*.25})`);glow.addColorStop(1,`rgba(${color},0)`);
      c.fillStyle=glow;c.fillRect(x-rgbRadius,y-rgbRadius,rgbRadius*2,rgbRadius*2);
    }
    c.restore();
  }
  drawWeaponEffect(c,v,t) {
    const weapon=WEAPONS[v.weapon];
    if(!weapon) return;
    c.save();c.translate(v.x,v.y-15);c.globalAlpha=(1-t)*.9;
    c.strokeStyle=weapon.color;c.fillStyle=weapon.color;c.lineWidth=3;
    const dx=v.tx-v.x,dy=v.ty-v.y;
    if(weapon.style==='shotgun') {
      const aim=v.aim ?? Math.atan2(dy,dx);
      for(let i=-3;i<=3;i++) {
        const angle=aim+i*weapon.spread/3,length=weapon.range*(.55+.45*t);
        c.strokeStyle=i%2?'#fff1c0':'#ffbc72';c.lineWidth=2;c.beginPath();
        c.moveTo(Math.cos(aim)*22,Math.sin(aim)*22);c.lineTo(Math.cos(angle)*length,Math.sin(angle)*length);c.stroke();
      }
      this.rect(c,Math.cos(aim)*27-6,Math.sin(aim)*27-5,12,10,'#fff1ae');
    } else if(weapon.style==='ranged') {
      c.beginPath();
      const start=weapon.kind==='ak'?0:Math.max(0,t-.2),end=weapon.kind==='ak'?1:t;
      c.moveTo(dx*start,dy*start);c.lineTo(dx*end,dy*end);c.stroke();
      if(weapon.kind==='bow') {
        const length=Math.hypot(dx,dy)||1,ux=dx/length,uy=dy/length;
        c.beginPath();c.moveTo(dx*t-ux*6-uy*4,dy*t-uy*6+ux*4);c.lineTo(dx*t,dy*t);c.lineTo(dx*t-ux*6+uy*4,dy*t-uy*6-ux*4);c.stroke();
      } else {
        this.rect(c,22*v.facing,-4,12,8,'#fff0a5');
        this.rect(c,27*v.facing,-8,4,16,'#ffb354');
      }
    } else if(weapon.style==='pierce') {
      c.beginPath();c.moveTo(v.facing*20,0);c.lineTo(v.facing*v.radius*(.4+t*.6),0);c.stroke();
      c.lineWidth=7;c.globalAlpha*=.4;c.stroke();
    } else if(weapon.style==='slam') {
      c.beginPath();c.ellipse(0,12,Math.max(1,v.radius*t),Math.max(1,v.radius*t*.55),0,0,Math.PI*2);c.stroke();
      for(let i=0;i<8;i++) {const a=i*Math.PI/4;this.rect(c,Math.cos(a)*v.radius*t,12+Math.sin(a)*v.radius*t*.55,4,7,weapon.color);}
    } else {
      const reach=weapon.kind==='chainsaw'?v.radius:weapon.range*.75;
      const startA=v.facing>0?-1.35:1.75, endA=startA+2.6;
      c.lineCap='round';
      c.lineWidth=10;c.strokeStyle=weapon.color+'55';
      c.beginPath();c.ellipse(0,0,reach,reach*.65,0,startA,endA);c.stroke();
      c.lineWidth=4;c.strokeStyle=weapon.color;
      c.beginPath();c.ellipse(0,0,reach*.95,reach*.62,0,startA+.15,endA-.1);c.stroke();
      c.lineWidth=2;c.strokeStyle='#ffffff';
      c.beginPath();c.ellipse(0,0,reach*.92,reach*.6,0,startA+.3,endA-.2);c.stroke();
      if(weapon.kind==='hammerSickle') {c.strokeStyle='#ffd65c';c.lineWidth=3;c.beginPath();c.arc(0,0,reach*.7,t*7,t*7+3);c.stroke();}
      if(weapon.kind==='chainsaw') for(let i=0;i<8;i++) this.rect(c,v.facing*(20+i*4),Math.sin(i*4+t*12)*20,3,3,i%2?'#fff0aa':'#ffaf73');
    }
    c.restore();
  }
  drawSkillEffects(c, game) {
    const now = game.time + (game.snapshotAt ? Math.min(.15, (performance.now() - game.snapshotAt) / 1000) : 0);
    for (const v of game.vfx || []) {
      const progress = Math.max(0, (now - v.start) / v.duration);
      if (progress >= 1) continue;
      if(v.type==='pet-attack') {
        c.save();c.globalAlpha=1-progress;c.strokeStyle=v.color;c.lineWidth=v.kind==='drake'?4:2;
        c.beginPath();c.moveTo(v.x,v.y-12);c.lineTo(v.tx,v.ty-15);c.stroke();
        if(v.kind==='drake') {this.rect(c,v.tx-5,v.ty-25,10,14,'#ffb36b');this.rect(c,v.tx-2,v.ty-30,4,17,'#fff0ad');}
        c.restore();continue;
      }
      if (v.type === 'heal') {
        c.save();c.globalAlpha=1-progress;c.strokeStyle='#adffd0';c.lineWidth=3;
        c.beginPath();c.moveTo(v.x,v.y-40);c.quadraticCurveTo((v.x+v.tx)/2,Math.min(v.y,v.ty)-75,v.tx,v.ty-20);c.stroke();
        c.strokeStyle='#d4ffe4';c.beginPath();c.ellipse(v.tx,v.ty-3,18+progress*24,7+progress*8,0,0,Math.PI*2);c.stroke();
        for(let i=0;i<5;i++) {
          const x=v.tx+Math.cos(i*2.4)*22,y=v.ty-18-progress*35+Math.sin(i*2.4)*12;
          this.rect(c,x-4,y,9,3,'#c4ffdc');this.rect(c,x-1,y-3,3,9,'#c4ffdc');
        }
        c.restore();continue;
      }
      if (v.type === 'hellfire') {
        c.save(); c.globalAlpha = 1 - progress;
        const bx = v.x + (v.tx - v.x) * progress, by = v.y + (v.ty - v.y) * progress;
        const fg = c.createRadialGradient(bx, by, 2, bx, by, 18);
        fg.addColorStop(0, '#fff4b0'); fg.addColorStop(.5, '#ff5a1f'); fg.addColorStop(1, 'rgba(200,30,10,0)');
        c.fillStyle = fg; c.beginPath(); c.arc(bx, by, 18, 0, Math.PI * 2); c.fill();
        c.restore(); continue;
      }
      if (v.type === 'hellSlash') {
        c.save(); c.globalAlpha = Math.min(1, (1 - progress) * 2);
        const rad = v.radius * (.35 + .65 * progress);
        const rg = c.createRadialGradient(v.x, v.y - 12, rad * .2, v.x, v.y - 12, rad);
        rg.addColorStop(0, 'rgba(255,220,120,0)'); rg.addColorStop(.65, 'rgba(255,90,30,0.48)'); rg.addColorStop(1, 'rgba(180,20,10,0)');
        c.fillStyle = rg; c.beginPath(); c.arc(v.x, v.y - 12, rad, 0, Math.PI * 2); c.fill();
        for (let k = 0; k < 3; k++) {
          const rot = progress * 10 + k * Math.PI * 2 / 3;
          c.strokeStyle = k === 0 ? '#fff2a8' : '#ff5e2b'; c.lineWidth = k === 0 ? 5 : 8; c.lineCap = 'round';
          c.beginPath(); c.arc(v.x, v.y - 12, rad * .85, rot, rot + 1.45); c.stroke();
        }
        c.restore(); continue;
      }
      if (v.type === 'meteorRain') {
        c.save(); c.globalAlpha = Math.min(1, (1 - progress) * 2.2);
        for (let i = 0; i < 6; i++) {
          const mx = v.x + Math.cos(i * 1.15) * (v.radius * .58), my = v.y + Math.sin(i * 1.15) * (v.radius * .35);
          const fall = Math.max(0, 1 - progress * 2.2);
          if (fall > 0) {
            c.strokeStyle = '#ff9d2e'; c.lineWidth = 10; c.beginPath(); c.moveTo(mx + 60 * fall, my - 220 * fall); c.lineTo(mx, my); c.stroke();
            c.fillStyle = '#fff0a0'; c.beginPath(); c.arc(mx + 60 * fall, my - 220 * fall, 12, 0, Math.PI * 2); c.fill();
          } else {
            const exp = (progress - .45) / .55;
            const mg = c.createRadialGradient(mx, my, 4, mx, my, 95 * exp);
            mg.addColorStop(0, '#fff7bd'); mg.addColorStop(.4, '#ff5a1f'); mg.addColorStop(1, 'rgba(160,20,10,0)');
            c.fillStyle = mg; c.beginPath(); c.arc(mx, my, 95 * exp, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#ff7b29'; c.fillRect(mx - 14 * (1 - exp), my - 130 * (1 - exp), 28 * (1 - exp), 130 * (1 - exp));
          }
        }
        c.restore(); continue;
      }
      if (v.type === 'weapon') { this.drawWeaponEffect(c,v,progress); continue; }
      if (v.type === 'tramKich') {
        const ang = v.aim ?? (v.facing > 0 ? 0 : Math.PI);
        const dist = 24 + progress * (v.radius - 24);
        c.save();
        c.translate(v.x + Math.cos(ang) * dist, v.y - 16 + Math.sin(ang) * dist);
        c.rotate(ang);
        c.globalAlpha = Math.min(1, (1 - progress) * 2.2);
        // Trailing energy streak
        const grad = c.createLinearGradient(-90, 0, 12, 0);
        grad.addColorStop(0, 'rgba(255,140,200,0)');
        grad.addColorStop(1, 'rgba(255,150,210,0.45)');
        c.fillStyle = grad;
        c.fillRect(-90, -34, 102, 68);
        // Outer pink crescent wave + glowing white blade edge
        c.lineCap = 'round';
        c.strokeStyle = '#ff6eb4';
        c.lineWidth = 12;
        c.beginPath(); c.arc(-18, 0, 44, -1.05, 1.05); c.stroke();
        c.strokeStyle = '#ffd6eb';
        c.lineWidth = 5;
        c.beginPath(); c.arc(-16, 0, 44, -0.95, 0.95); c.stroke();
        c.strokeStyle = '#ffffff';
        c.lineWidth = 2;
        c.beginPath(); c.arc(-14, 0, 44, -0.8, 0.8); c.stroke();
        for (let i = 0; i < 6; i++) {
          this.rect(c, -25 - i * 11, Math.sin(i * 2.3 + progress * 10) * 26, 4, 3, i % 2 ? '#ffd9ec' : '#ff85b3');
        }
        c.restore();
        continue;
      }
      if (!SKILLS[v.type]) continue;
      const t = this.reducedMotion ? .45 : progress;
      const fade = Math.min(1, (1 - progress) * 3);
      const radius = v.radius;
      const color = SKILLS[v.type].color;
      c.save();
      c.translate(v.x, v.y - 8);
      c.globalAlpha = fade * (this.reducedMotion ? .55 : 1);
      const ring = (r, col, width = 2, squash = .7) => {
        c.strokeStyle = col;
        c.lineWidth = width;
        c.beginPath();
        c.ellipse(0, 0, Math.max(1, r), Math.max(1, r * squash), 0, 0, Math.PI * 2);
        c.stroke();
      };
      if(v.type!=='radiance') {
      // The ground sigil marks the exact damage radius at activation.
      c.fillStyle = color + '15';
      c.beginPath();
      c.ellipse(0, 0, radius, radius * .7, 0, 0, Math.PI * 2);
      c.fill();
      ring(radius, color + '77', 1);
      c.globalCompositeOperation = 'source-over';
      ring(radius * (.25 + t * .75), color, 3);
      ring(radius * (.2 + t * .6), '#ffffff88', 1);
      }
      if (v.type === 'radiance') {
        // The actual 10 m damage radius is shown without perspective compression.
        c.globalAlpha=fade*(this.reducedMotion ? .45 : 1);
        const glow=c.createRadialGradient(0,0,5,0,0,radius);
        glow.addColorStop(0,'#fff1a066');glow.addColorStop(.55,'#ffbc3c33');glow.addColorStop(1,'#ef394000');
        c.fillStyle=glow;c.fillRect(-radius,-radius,radius*2,radius*2);
        ring(radius,'#ff615caa',2,1);
        ring(radius*(.25+t*.75),'#ffe478',4,1);
        ring(radius*(.12+t*.7),'#ff615c',3,1);
        drawCrossedHammerSickle(c,0,-35,2.2);
        for(let i=0;i<16;i++) {
          const angle=i*Math.PI/8+(this.reducedMotion?0:t*.3);
          const r=radius*(.35+t*.6),x=Math.cos(angle)*r,y=Math.sin(angle)*r;
          c.strokeStyle=i%2?'#ff605a':'#ffe88d';c.lineWidth=2;
          c.beginPath();c.moveTo(x-4,y);c.lineTo(x+4,y);c.moveTo(x,y-4);c.lineTo(x,y+4);c.stroke();
        }
      } else if (v.type === 'flame') {
        for (let i = 0; i < 15; i++) {
          const a = i * 2.399, spread = radius * (.25 + t * .65) * Math.sqrt((i + 1) / 15);
          const x = Math.cos(a) * spread, y = Math.sin(a) * spread * .55;
          const height = (20 + hash(i) * 38) * (1 - t * .7);
          c.fillStyle = i % 2 ? '#ff603e99' : '#ffac4699';
          c.beginPath();
          c.moveTo(x - 8, y);
          c.quadraticCurveTo(x - 13, y - height * .5, x + Math.sin(t * 8 + i) * 10, y - height);
          c.quadraticCurveTo(x + 15, y - height * .4, x + 8, y);
          c.fill();
          this.rect(c, x - 3, y - height * .35, 5, 10, '#fff3aa');
        }
      } else if (v.type === 'frost') {
        for (let i = 0; i < 12; i++) {
          const a = i * Math.PI / 6, r = radius * (.4 + t * .5);
          const x = Math.cos(a) * r, y = Math.sin(a) * r * .7;
          const height = 20 + Math.sin(Math.PI * t) * 28;
          c.fillStyle = '#69bdedaa';
          c.strokeStyle = '#d8ffff';
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(x - 7, y);
          c.lineTo(x - 3, y - height * .7);
          c.lineTo(x + 4, y - height);
          c.lineTo(x + 9, y - 7);
          c.closePath();
          c.fill();
          c.stroke();
          c.beginPath(); c.moveTo(x + 4, y - height); c.lineTo(x + 1, y); c.stroke();
        }
      } else if (v.type === 'thunder') {
        // Deterministic forks avoid flickering randomness every frame.
        for (let bolt = 0; bolt < 3; bolt++) {
          c.beginPath();
          for (let j = 0; j <= 8; j++) {
            const x = j === 8 ? 0 : (hash(j * 13 + bolt * 7) - .5) * 55 + (bolt - 1) * 24;
            const y = -180 + j * 22.5;
            if (!j) c.moveTo(x, y); else c.lineTo(x, y);
          }
          c.strokeStyle = '#9c65ff77'; c.lineWidth = 10; c.stroke();
          c.strokeStyle = '#d7baff'; c.lineWidth = 4; c.stroke();
          c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.stroke();
        }
        ring(radius * (.5 + t * .5), '#b6a1ff', 4);
      } else if (v.type === 'nova') {
        const colors = ['#ff8fbf', '#ffd576', '#b4f796', '#82f4ff', '#b9a1ff', '#f1a2ff'];
        for (let i = 0; i < 18; i++) {
          const a = i * Math.PI / 9 + t * .8;
          const r = radius * (.2 + t * .8);
          c.strokeStyle = colors[i % colors.length];
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(Math.cos(a) * r * .35, Math.sin(a) * r * .35 * .7);
          c.lineTo(Math.cos(a) * r, Math.sin(a) * r * .7);
          c.stroke();
        }
        for (let i = 0; i < 3; i++) ring(radius * Math.max(.05, t - i * .12), colors[i * 2], 3);
        c.save();
        c.scale(1, .7);
        c.rotate(t * 1.2);
        c.strokeStyle = '#fff0cd'; c.lineWidth = 1;
        c.beginPath();
        for (let i = 0; i <= 10; i++) {
          const a = i * Math.PI / 5 - Math.PI / 2, r = radius * (i % 2 ? .28 : .65);
          if (!i) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        c.stroke(); c.restore();
      } else {
        for (let i = 0; i < 3; i++) {
          c.strokeStyle = i % 2 ? '#e0ffff' : '#ffe598';
          c.lineWidth = 3;
          c.beginPath();
          c.ellipse(0, -8, radius * .85, radius * .5, 0, t * 9 + i * 2, t * 9 + i * 2 + 1.5);
          c.stroke();
        }
      }
      // Bounded, reproducible sparkles for all spell types.
      if (!this.reducedMotion) for (let i = 0; i < 26; i++) {
        const a = hash(i * 17) * Math.PI * 2, r = radius * t * ( .5 + hash(i * 23) * .6);
        const x = Math.cos(a) * r, y = Math.sin(a) * r * .65 - Math.sin(t * Math.PI) * 25;
        this.rect(c, x, y, i % 3 ? 2 : 4, 2, i % 2 ? color : '#fff6de');
      }
      c.restore();
    }
  }
  drawMini(game) {
    const c = this.mini.getContext('2d'),
      w = this.mini.width,
      h = this.mini.height;
    if (!this.miniBase || this.miniBase.width !== w || this.miniBase.height !== h) {
      this.miniBase = document.createElement('canvas');
      this.miniBase.width = w;
      this.miniBase.height = h;
      const mc = this.miniBase.getContext('2d');
      mc.imageSmoothingEnabled = false;
      mc.drawImage(this.terrain, 0, 0, w, h);
      mc.fillStyle = '#264d35';
      for (const t of TREES) mc.fillRect(t.x / WORLD.width * w - 2, t.y / WORLD.height * h - 2, 4, 4);
      mc.fillStyle = '#f4d58c';
      for (const n of NPCS) mc.fillRect(n.x / WORLD.width * w - 1, n.y / WORLD.height * h - 1, 3, 3);
    }
    c.imageSmoothingEnabled = false;
    c.drawImage(this.miniBase, 0, 0);
    c.fillStyle = '#7fb0ff';
    for (const g of game.guards || []) c.fillRect(g.x / WORLD.width * w - 1, g.y / WORLD.height * h - 1, 3, 3);
    for(const boss of game.enemies.filter(e=>e.boss && !e.dead)) {c.fillStyle=boss.type==='ogre'?'#ffc36d':'#ff7666';c.fillRect(boss.x/WORLD.width*w-2,boss.y/WORLD.height*h-2,5,5);}
    c.fillStyle = '#f6edbc';
    c.strokeStyle = '#314c40';
    c.lineWidth = 1;
    c.beginPath();
    c.arc(game.p.x / WORLD.width * w, game.p.y / WORLD.height * h, 3, 0, 7);
    c.fill();
    c.stroke();
  }
  screenToWorld(x, y) {
    const box = this.canvas.getBoundingClientRect();
    return {
      x: (x - box.left) * (this.viewW || this.canvas.width) / box.width + this.cam.x,
      y: (y - box.top) * (this.viewH || this.canvas.height) / box.height + this.cam.y
    };
  }
}
