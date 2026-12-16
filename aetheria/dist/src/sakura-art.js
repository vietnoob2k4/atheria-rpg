import { hash } from './world.js';

export function paintSakuraLand(c, r, WORLD) {
  const x0 = 2000;
  // Base Japanese sakura petal-covered pink ground.
  r(x0, 0, WORLD.width - x0, WORLD.height, '#d98fa8');
  for (let i = 0; i < 4800; i++) {
    const x = x0 + hash(i * 7 + 11) * (WORLD.width - x0);
    const y = hash(i * 11 + 3) * 1040;
    const c1 = i % 4 === 0 ? '#f4c2d3' : i % 3 === 0 ? '#c47491' : '#e6a3ba';
    r(x, y, 4, 2, c1);
  }
  // Stone path from Ogre camp into Sakura Land and Samurai arena.
  c.strokeStyle = '#9e977d';
  c.lineWidth = 54;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(1920, 520);
  c.bezierCurveTo(2120, 520, 2320, 500, 2580, 520);
  c.stroke();
  for (let x = 1960; x < 2580; x += 26) {
    const y = 512 + Math.sin(x / 120) * 8;
    r(x, y - 10, 18, 10, '#b9b196');
    r(x + 6, y + 4, 16, 9, '#a79f84');
  }

  // Red Torii gate at entrance (x: 2045, y: 475..555).
  r(2035, 445, 10, 52, '#b8322b');
  r(2085, 445, 10, 52, '#b8322b');
  r(2025, 440, 80, 8, '#c93c34');
  r(2020, 432, 90, 7, '#2d2427');
  r(2032, 456, 66, 6, '#b8322b');

  // Zen raked gravel garden (karesansui) north of path.
  r(2180, 230, 220, 130, '#d8d2be');
  for (let y = 238; y < 355; y += 8) r(2186, y, 208, 2, '#bfb8a2');
  for (const [rx, ry] of [[2240, 285], [2330, 310]]) {
    r(rx - 14, ry - 8, 28, 18, '#5f636b');
    r(rx - 10, ry - 14, 20, 12, '#7b808a');
  }

  // Stone lanterns (toro).
  for (const [lx, ly] of [[2120, 465], [2120, 565], [2420, 465], [2420, 565], [2510, 420], [2510, 620]]) {
    r(lx - 6, ly + 10, 12, 4, '#23332944');
    r(lx - 3, ly - 16, 6, 26, '#8f938d');
    r(lx - 7, ly - 24, 14, 10, '#6c706a');
    r(lx - 4, ly - 22, 8, 6, '#ffe09a');
    r(lx - 9, ly - 28, 18, 5, '#7a7e77');
  }

  // Sakura trees (pink blossoms).
  const sakuraTree = (tx, ty, s = 1) => {
    r(tx - 16 * s, ty - 2, 32 * s, 8 * s, '#25392a44');
    r(tx - 5 * s, ty - 42 * s, 10 * s, 44 * s, '#5c3f36');
    r(tx - 12 * s, ty - 52 * s, 24 * s, 14 * s, '#5c3f36');
    const blobs = [[-22, -58, 24], [18, -56, 22], [0, -76, 28], [-14, -74, 18], [14, -74, 18]];
    for (const [dx, dy, rad] of blobs) {
      r(tx + (dx - rad) * s, ty + (dy - rad * .6) * s, rad * 2 * s, rad * 1.2 * s, '#e27b9b');
      r(tx + (dx - rad * .75) * s, ty + (dy - rad * .45) * s, rad * 1.5 * s, rad * .9 * s, '#f6a8bf');
      r(tx + (dx - rad * .4) * s, ty + (dy - rad * .3) * s, rad * .8 * s, rad * .5 * s, '#ffd7e4');
    }
  };
  for (const [tx, ty, s] of [
    [2090, 320, 1.1], [2210, 180, 1.2], [2380, 190, 1.0], [2500, 260, 1.25],
    [2110, 720, 1.15], [2280, 780, 1.2], [2440, 740, 1.05], [2680, 300, 1.2], [2690, 720, 1.2]
  ]) sakuraTree(tx, ty, s);

  // Maguu Kenki Samurai boss arena circle at (2600, 520).
  const bx = 2600, by = 520;
  for (let a = 0; a < 72; a++) {
    const t = a / 72 * Math.PI * 2;
    r(bx + Math.cos(t) * 135 - 2, by + 10 + Math.sin(t) * 65 - 1, 5, 3, a % 3 ? '#4bc8d8' : '#a970ff');
  }
  r(bx - 40, by + 4, 80, 14, '#363b4e');
}

export function drawYokai(c, e, t, r) {
  const bob = Math.round(Math.sin(t * 4 + e.phase) * 2);
  r(e.x - 14, e.y - 2, 28, 7, '#1d2b2255');
  if (e.type === 'oni') {
    const body = e.hit ? '#ffd6cc' : '#c93c34';
    r(e.x - 13, e.y - 36 + bob, 26, 24, body);
    r(e.x - 11, e.y - 48 + bob, 22, 14, body);
    r(e.x - 10, e.y - 54 + bob, 4, 7, '#f2e4b8');
    r(e.x + 6, e.y - 54 + bob, 4, 7, '#f2e4b8');
    r(e.x - 7, e.y - 43 + bob, 4, 3, '#ffe26a');
    r(e.x + 3, e.y - 43 + bob, 4, 3, '#ffe26a');
    r(e.x - 11, e.y - 16 + bob, 22, 6, '#3a2a2a');
    r(e.x + 13, e.y - 42 + bob, 5, 28, '#5b4332');
  } else {
    // Kitsune spirit fox
    const fur = e.hit ? '#ffe5f0' : '#4a3556';
    r(e.x - 14, e.y - 24 + bob, 28, 16, fur);
    r(e.x + 4, e.y - 34 + bob, 14, 14, fur);
    r(e.x + 5, e.y - 41 + bob, 4, 8, '#e8a2c8');
    r(e.x + 12, e.y - 41 + bob, 4, 8, '#e8a2c8');
    r(e.x + 10, e.y - 29 + bob, 3, 3, '#72f2ff');
    r(e.x - 24, e.y - 30 + bob, 12, 8, '#a66fd8');
    r(e.x - 26, e.y - 22 + bob, 12, 7, '#72f2ff');
  }
}

export function drawSamurai(c, e, t, r) {
  const s = e.face === -1 ? -1 : 1;
  const bob = Math.round(Math.sin(t * 2.5 + e.phase) * 2);
  const put = (dx, dy, w, h, col) => r(e.x + (s > 0 ? dx : -dx - w), e.y + dy, w, h, col);
  const armor = e.hit ? '#d8e8ff' : '#353e58';
  const trim = '#d9b55b';
  const glow = e.slashWind > 0 ? '#ff7aa8' : '#58f0e6';

  // Shadow & spectral puppet aura
  r(e.x - 36, e.y - 4, 72, 12, '#10142466');
  if (e.slashWind > 0) {
    c.strokeStyle = '#ff6d9c88';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(e.x, e.y, 175, 78, 0, 0, Math.PI * 2);
    c.stroke();
  }
  if (e.slashBurst > 0) {
    c.strokeStyle = '#58f0e6cc';
    c.lineWidth = 6;
    c.beginPath();
    c.ellipse(e.x, e.y, 180 * (1 - e.slashBurst), 80 * (1 - e.slashBurst), 0, 0, Math.PI * 2);
    c.stroke();
  }

  // Puppet strings above
  r(e.x - 14, e.y - 118, 1, 36, '#7ce8ff66');
  r(e.x + 14, e.y - 118, 1, 36, '#a970ff66');

  // Legs & Armored Robes
  put(-18, -22, 12, 22, '#22283a');
  put(6, -22, 12, 22, '#22283a');
  put(-24, -56 + bob, 48, 36, armor);
  put(-28, -54 + bob, 12, 18, '#4a5578');
  put(16, -54 + bob, 12, 18, '#4a5578');
  put(-22, -34 + bob, 44, 5, trim);
  put(-10, -52 + bob, 20, 16, '#503d75');

  // Kabuto Helmet & Oni Mask (Maguu Kenki style)
  put(-16, -80 + bob, 32, 24, '#e5dfd0');
  put(-20, -86 + bob, 40, 10, '#2a3147');
  put(-24, -96 + bob, 6, 14, trim);
  put(18, -96 + bob, 6, 14, trim);
  put(-8, -73 + bob, 5, 4, glow);
  put(4, -73 + bob, 5, 4, glow);

  // Long Katana
  const swing = e.slashBurst > 0 ? 18 : 0;
  put(22, -52 + bob + swing, 8, 6, trim);
  put(26, -86 + bob + swing, 4, 48, glow);
  put(27, -86 + bob + swing, 2, 46, '#ffffff');

  // Boss Name & Health Bar
  const bx = e.x - 62, by = e.y - 112;
  c.textAlign = 'center';
  c.font = 'bold 10px Georgia';
  c.fillStyle = '#150d20';
  c.fillText(e.name, e.x + 1, by - 5);
  c.fillStyle = '#a8f6ff';
  c.fillText(e.name, e.x, by - 6);
  r(bx - 1, by - 1, 126, 8, '#120c1a');
  r(bx, by, Math.max(0, 124 * e.hp / e.maxHp), 6, '#7a5af8');
  r(bx, by, Math.max(0, 124 * e.hp / e.maxHp), 2, '#58f0e6');
}

export function drawFemaleSamurai(c, ally, time, r) {
  const { x, y } = ally;
  const s = ally.facing === -1 ? -1 : 1;
  const step = time ? Math.round(Math.sin(time * 10) * 2) : 0;
  r(x - 10, y - 2, 20, 5, '#1d2b2255');
  r(x - 8, y - 16 + step, 6, 14, '#362e47');
  r(x + 2, y - 16 - step, 6, 14, '#362e47');
  // Sakura hakama & kimono
  r(x - 11, y - 34, 22, 20, '#d46a8e');
  r(x - 9, y - 34, 18, 6, '#f6b8cc');
  r(x - 10, y - 20, 20, 4, '#f2d98d');
  // Head & silver hair with sakura hairpin
  r(x - 8, y - 48, 16, 15, '#f6d8c3');
  r(x - 10, y - 51, 20, 7, '#e6ecf5');
  r(x - 11, y - 46, 4, 16, '#dce4f0');
  r(x + 7, y - 46, 4, 16, '#dce4f0');
  r(x + 6, y - 52, 5, 5, '#ff85b3');
  r(x + (s > 0 ? 2 : -5), y - 43, 2, 3, '#2d2438');
  // Katana
  r(x + s * 11, y - 36, 3, 28, '#9ff7ff');
  r(x + s * 10, y - 20, 5, 3, '#f2d98d');
}
