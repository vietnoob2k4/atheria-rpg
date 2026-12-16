export function isTetSeason(now = new Date()) {
  if (globalThis.location?.search?.includes('tet=1')) return true;
  const m = now.getMonth() + 1;
  return m >= 1 && m <= 3;
}

export function drawTetDecorations(c, r, t = 0) {
  // 1. Cành đào (Peach blossom pots) placed generously around the village
  const peachPot = (x, y, s = 1) => {
    r(x - 10 * s, y - 2, 20 * s, 5 * s, '#1f2e2844');
    r(x - 7 * s, y - 14 * s, 14 * s, 14 * s, '#b8292f');
    r(x - 8 * s, y - 16 * s, 16 * s, 3 * s, '#f2c85b');
    // Branches
    r(x - 2 * s, y - 38 * s, 4 * s, 24 * s, '#5c3b2e');
    r(x - 14 * s, y - 34 * s, 14 * s, 3 * s, '#5c3b2e');
    r(x + 1 * s, y - 42 * s, 13 * s, 3 * s, '#5c3b2e');
    // Blossoms
    for (const [dx, dy, col] of [
      [-14, -36, '#ff6fa3'], [-8, -44, '#ffb3cd'], [0, -48, '#ff7da8'],
      [10, -44, '#ffd4e3'], [14, -36, '#ff6fa3'], [-4, -30, '#ffb3cd'], [6, -33, '#ff7da8']
    ]) {
      r(x + dx * s - 4 * s, y + dy * s - 4 * s, 8 * s, 8 * s, col);
      r(x + dx * s - 1 * s, y + dy * s - 1 * s, 3 * s, 3 * s, '#fff0b3');
    }
  };

  // 2. Cây quất (Kumquat trees with bright orange fruits)
  const kumquat = (x, y, s = 1) => {
    r(x - 11 * s, y - 2, 22 * s, 5 * s, '#1f2e2844');
    r(x - 8 * s, y - 14 * s, 16 * s, 14 * s, '#d98a2b');
    r(x - 9 * s, y - 16 * s, 18 * s, 3 * s, '#c8232c');
    r(x - 2 * s, y - 24 * s, 4 * s, 10 * s, '#5c3b2e');
    r(x - 14 * s, y - 42 * s, 28 * s, 22 * s, '#326e38');
    r(x - 11 * s, y - 48 * s, 22 * s, 16 * s, '#46914a');
    for (const [dx, dy] of [[-8, -42], [6, -44], [0, -36], [-10, -30], [9, -31], [-2, -26]]) {
      r(x + dx * s - 2 * s, y + dy * s - 2 * s, 5 * s, 5 * s, '#ff8f1c');
      r(x + dx * s - 1 * s, y + dy * s - 1 * s, 2 * s, 2 * s, '#ffd24d');
    }
  };

  // 3. Câu đối đỏ (Red couplets with gold calligraphy)
  const couplet = (x, y, h = 34) => {
    r(x - 1, y - 2, 10, 3, '#f2c85b');
    r(x, y, 8, h, '#c8232c');
    r(x + 1, y + 2, 6, h - 4, '#de3138');
    for (let yy = y + 5; yy < y + h - 5; yy += 6) r(x + 2, yy, 4, 3, '#ffe07d');
    r(x - 1, y + h, 10, 3, '#f2c85b');
  };

  // 4. Bánh chưng (Square sticky rice cakes on red/wooden trays)
  const banhChung = (x, y) => {
    r(x - 14, y - 4, 28, 10, '#8b4528');
    r(x - 12, y - 6, 24, 4, '#d94c3d');
    for (const [bx, by] of [[-10, -14], [1, -13], [-4, -19]]) {
      r(x + bx, y + by, 10, 9, '#3e8240');
      r(x + bx + 1, y + by + 1, 8, 7, '#58a856');
      r(x + bx + 4, y + by, 2, 9, '#ebd28f');
      r(x + bx, y + by + 4, 10, 2, '#ebd28f');
    }
  };

  // 5. Đèn lồng đỏ (Red lanterns)
  const lantern = (x, y, sway = 0) => {
    const sx = x + Math.round(Math.sin(t * 2.5 + sway) * 2);
    r(sx, y - 6, 2, 6, '#f2c85b');
    r(sx - 5, y, 12, 14, '#d92626');
    r(sx - 3, y + 2, 8, 10, '#ff4d4d');
    r(sx - 4, y - 1, 10, 2, '#ffe07d');
    r(sx - 4, y + 13, 10, 2, '#ffe07d');
    r(sx, y + 15, 2, 5, '#ffe07d');
  };

  // Place peach trees & kumquats across the entire village
  for (const [px, py, s] of [
    [205, 412, 1.1], [385, 412, 1.1], [448, 372, 1.0], [608, 372, 1.15],
    [182, 786, 1.1], [330, 786, 1.0], [568, 578, 1.15], [688, 492, 1.2], [452, 505, 1.0]
  ]) peachPot(px, py, s);

  for (const [kx, ky, s] of [
    [262, 414, 1.05], [335, 414, 1.0], [492, 374, 1.1], [562, 374, 1.05],
    [292, 636, 1.1], [442, 614, 1.0], [584, 576, 1.05], [688, 558, 1.15], [398, 768, 1.1]
  ]) kumquat(kx, ky, s);

  // Red couplets on houses, notice board & village gate
  for (const [cx, cy] of [
    [258, 344], [326, 344], [492, 314], [548, 314],
    [224, 728], [278, 728], [386, 500], [442, 500], [612, 444], [662, 444]
  ]) couplet(cx, cy);

  // Banh Chung trays in plaza, market stall & houses
  for (const [bx, by] of [
    [480, 560], [534, 560], [344, 594], [435, 472], [295, 414], [552, 608], [622, 488]
  ]) banhChung(bx, by);

  // Red lanterns strung along village paths & roofs
  for (let i = 0; i < 8; i++) lantern(398 + i * 28, 382 + Math.sin(i / 7 * Math.PI) * 10, i);
  for (const [lx, ly] of [[240, 326], [350, 326], [472, 298], [574, 298], [630, 448], [660, 448], [340, 554], [372, 554]]) {
    lantern(lx, ly, lx * .1);
  }

  // 6. Múa Lân (Animated Lion Dance parading in the village plaza)
  const lx = 508 + Math.sin(t * 1.4) * 58;
  const ly = 548 + Math.cos(t * 2.8) * 14;
  const dir = Math.cos(t * 1.4) >= 0 ? 1 : -1;
  const bounce = Math.abs(Math.sin(t * 7)) * 7;
  // Shadow
  r(lx - 26, ly - 2, 52, 8, '#1a2b2455');
  // Tail dancer & colorful silk body
  const tx = lx - dir * 24;
  r(tx - 6, ly - 16 - bounce * .5, 12, 16, '#c8232c');
  r(tx - 5, ly - 26 - bounce * .5, 10, 11, '#f2c85b');
  r(Math.min(lx, tx), ly - 28 - bounce * .7, Math.abs(lx - tx) + 10, 14, '#e63535');
  r(Math.min(lx, tx) + 4, ly - 24 - bounce * .7, Math.abs(lx - tx) + 2, 5, '#ffd966');
  // Lion head dancer legs & ornate red-gold Lion Head
  r(lx - 7, ly - 14 - bounce * .3, 6, 14, '#ffe07d');
  r(lx + 2, ly - 14 - bounce * .3, 6, 14, '#ffe07d');
  const hx = lx + dir * 4, hy = ly - 32 - bounce;
  r(hx - 14, hy - 14, 28, 22, '#d92626');
  r(hx - 12, hy - 18, 24, 6, '#ffe07d');
  r(hx - 16, hy - 8, 32, 6, '#ffffff'); // fluffy white beard/trim
  r(hx - 4, hy - 22, 8, 6, '#6be0ff'); // forehead mirror
  // Blinking big lion eyes
  r(hx - 9, hy - 10, 6, 5, '#ffffff');
  r(hx + 3, hy - 10, 6, 5, '#ffffff');
  if (Math.sin(t * 5) > -0.8) {
    r(hx - 7, hy - 9, 3, 3, '#1e1b24');
    r(hx + 5, hy - 9, 3, 3, '#1e1b24');
  }
}
