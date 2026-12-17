import { WEAPONS } from './weapons.js';
import { drawCrossedHammerSickle } from './weapon-art.js';
import { SKILLS } from './engine.js';
import { hash } from './world.js';
const SKILL_VFX_SHEET = {
  whirl: [0, 6], flame: [1, 4], frost: [2, 6], thunder: [3, 6], nova: [4, 6],
  radiance: [5, 6], orbitSaw: [6, 6], tramKich: [7, 6], hellSlash: [8, 7], meteorRain: [9, 7], infernoNova: [10, 7]
};
const vfxImg = typeof Image !== 'undefined' ? Object.assign(new Image(), { src: 'assets/skill-vfx.png' }) : null;

export function drawWeaponEffect(c, v, t, r) {
  const weapon = WEAPONS[v.weapon];
  if (!weapon) return;
  c.save(); c.translate(v.x, v.y - 15); c.globalAlpha = (1 - t) * .9;
  c.strokeStyle = weapon.color; c.fillStyle = weapon.color; c.lineWidth = 3;
  const dx = v.tx - v.x, dy = v.ty - v.y;
  if (weapon.style === 'shotgun') {
    const aim = v.aim ?? Math.atan2(dy, dx);
    for (let i = -3; i <= 3; i++) {
      const angle = aim + i * weapon.spread / 3, length = weapon.range * (.55 + .45 * t);
      c.strokeStyle = i % 2 ? '#fff1c0' : '#ffbc72'; c.lineWidth = 2; c.beginPath();
      c.moveTo(Math.cos(aim) * 22, Math.sin(aim) * 22); c.lineTo(Math.cos(angle) * length, Math.sin(angle) * length); c.stroke();
    }
    r(c, Math.cos(aim) * 27 - 6, Math.sin(aim) * 27 - 5, 12, 10, '#fff1ae');
  } else if (weapon.style === 'ranged') {
    c.beginPath();
    const start = weapon.kind === 'ak' ? 0 : Math.max(0, t - .2), end = weapon.kind === 'ak' ? 1 : t;
    c.moveTo(dx * start, dy * start); c.lineTo(dx * end, dy * end); c.stroke();
    if (weapon.kind === 'bow') {
      const length = Math.hypot(dx, dy) || 1, ux = dx / length, uy = dy / length;
      c.beginPath(); c.moveTo(dx * t - ux * 6 - uy * 4, dy * t - uy * 6 + ux * 4); c.lineTo(dx * t, dy * t); c.lineTo(dx * t - ux * 6 + uy * 4, dy * t - uy * 6 - ux * 4); c.stroke();
    } else {
      r(c, 22 * v.facing, -4, 12, 8, '#fff0a5');
      r(c, 27 * v.facing, -8, 4, 16, '#ffb354');
    }
  } else if (weapon.style === 'pierce') {
    c.beginPath(); c.moveTo(v.facing * 20, 0); c.lineTo(v.facing * v.radius * (.4 + t * .6), 0); c.stroke();
    c.lineWidth = 7; c.globalAlpha *= .4; c.stroke();
  } else if (weapon.style === 'slam') {
    c.beginPath(); c.ellipse(0, 12, Math.max(1, v.radius * t), Math.max(1, v.radius * t * .55), 0, 0, Math.PI * 2); c.stroke();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; r(c, Math.cos(a) * v.radius * t, 12 + Math.sin(a) * v.radius * t * .55, 4, 7, weapon.color); }
  } else {
    const reach = weapon.kind === 'chainsaw' ? v.radius : weapon.range * .75;
    const startA = v.facing > 0 ? -1.35 : 1.75, endA = startA + 2.6;
    c.lineCap = 'round';
    c.lineWidth = 10; c.strokeStyle = weapon.color + '55';
    c.beginPath(); c.ellipse(0, 0, reach, reach * .65, 0, startA, endA); c.stroke();
    c.lineWidth = 4; c.strokeStyle = weapon.color;
    c.beginPath(); c.ellipse(0, 0, reach * .95, reach * .62, 0, startA + .15, endA - .1); c.stroke();
    c.lineWidth = 2; c.strokeStyle = '#ffffff';
    c.beginPath(); c.ellipse(0, 0, reach * .92, reach * .6, 0, startA + .3, endA - .2); c.stroke();
    if (weapon.kind === 'hammerSickle') { c.strokeStyle = '#ffd65c'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, reach * .7, t * 7, t * 7 + 3); c.stroke(); }
    if (weapon.kind === 'chainsaw') for (let i = 0; i < 8; i++) r(c, v.facing * (20 + i * 4), Math.sin(i * 4 + t * 12) * 20, 3, 3, i % 2 ? '#fff0aa' : '#ffaf73');
  }
  c.restore();
}

export function drawSkillEffects(c, game, reducedMotion, r) {
  const now = game.time + (game.snapshotAt ? Math.min(.15, (performance.now() - game.snapshotAt) / 1000) : 0);
  for (const v of game.vfx || []) {
    const progress = Math.max(0, (now - v.start) / v.duration);
    if (progress >= 1) continue;
    if (v.type === 'radiance') {
      const rad = v.radius || 320, fade = Math.min(1, (1 - progress) * 2.8);
      c.save(); c.translate(v.x, v.y - 8); c.globalAlpha = fade;
      // Full-radius crimson & gold aura
      const glow = c.createRadialGradient(0, 0, 8, 0, 0, rad);
      glow.addColorStop(0, '#fff7b2cc'); glow.addColorStop(.35, '#ffd24d88'); glow.addColorStop(.7, '#e62e2d55'); glow.addColorStop(1, '#b8141400');
      c.fillStyle = glow; c.fillRect(-rad, -rad, rad * 2, rad * 2);
      // Towering golden pillar of light
      const beam = c.createLinearGradient(0, -280, 0, 20);
      beam.addColorStop(0, 'rgba(255,235,130,0)'); beam.addColorStop(.45, 'rgba(255,215,90,0.45)'); beam.addColorStop(1, 'rgba(235,45,45,0.65)');
      c.fillStyle = beam; c.fillRect(-52, -280, 104, 300);
      if (vfxImg?.complete && vfxImg.naturalWidth > 0) {
        const col = Math.min(5, Math.floor(progress * 6));
        c.drawImage(vfxImg, col * 144, 5 * 128, 144, 128, -135, -130, 270, 240);
      }
      // 3 expanding crimson-gold shockwave rings
      for (const [k, col, lw] of [[progress, '#ff3b30', 6], [Math.max(.05, progress - .12), '#ffe066', 4], [Math.max(.05, progress - .25), '#fff5b8', 2]]) {
        c.strokeStyle = col; c.lineWidth = lw;
        c.beginPath(); c.ellipse(0, 0, rad * k, rad * k * .72, 0, 0, Math.PI * 2); c.stroke();
      }
      // 24 rotating sunbeams & golden star sparkles
      for (let i = 0; i < 24; i++) {
        const a = i * Math.PI / 12 + progress * .7, r1 = rad * .22, r2 = rad * (.55 + progress * .45);
        c.strokeStyle = i % 2 ? '#ffe478' : '#ff4d42'; c.lineWidth = i % 2 ? 3 : 2;
        c.beginPath(); c.moveTo(Math.cos(a) * r1, Math.sin(a) * r1 * .72); c.lineTo(Math.cos(a) * r2, Math.sin(a) * r2 * .72); c.stroke();
      }
      // Giant rising Hammer & Sickle crest
      drawCrossedHammerSickle(c, 0, -48 - progress * 24, 3.2);
      c.restore();
      continue;
    }
    const sheetSpec = SKILL_VFX_SHEET[v.type];
    if (v.type === 'hellSlash') {
      const hasSheet = vfxImg?.complete && vfxImg.naturalWidth > 0;
      c.save();
      c.globalAlpha = Math.min(1, (1 - progress) * 2.5);
      // Expanding crimson shockwave ring
      c.strokeStyle = '#ff6229'; c.lineWidth = 4;
      c.beginPath(); c.ellipse(v.x, v.y - 8, 30 + progress * (v.radius - 30), (30 + progress * (v.radius - 30)) * .68, 0, 0, Math.PI * 2); c.stroke();
      // 3 staggered fiery cross-slashes
      for (const [idx, ox, oy, ang, delay] of [[0, 0, 0, 0, 0], [1, 48, -18, .45, .14], [2, -48, 12, -.45, .28]]) {
        const local = (progress - delay) / (1 - delay);
        if (local <= 0 || local >= 1) continue;
        c.save();
        c.translate(Math.round(v.x + ox), Math.round(v.y - 20 + oy));
        c.rotate(ang);
        if (hasSheet) {
          const col = Math.min(6, Math.floor(local * 7));
          c.drawImage(vfxImg, col * 144, 8 * 128, 144, 128, -90, -80, 180, 160);
        } else {
          c.strokeStyle = '#ff5a1f'; c.lineWidth = 10; c.beginPath(); c.arc(0, 0, 70, -1, 1); c.stroke();
        }
        c.restore();
      }
      c.restore();
      continue;
    }
    if (v.type === 'meteorRain') {
      const hasSheet = vfxImg?.complete && vfxImg.naturalWidth > 0;
      c.save();
      const rad = v.radius || 260;
      c.fillStyle = '#ff4d1a18';
      c.beginPath(); c.ellipse(v.x, v.y - 6, rad, rad * .68, 0, 0, Math.PI * 2); c.fill();
      for (let i = 0; i < 6; i++) {
        const delay = i * .09, local = Math.min(1, Math.max(0, (progress - delay) / .55));
        if (local <= 0) continue;
        const a = i * 2.1 + 0.4, dist = (i === 0 ? 0 : .42 + (i % 3) * .2) * rad;
        const tx = v.x + Math.cos(a) * dist, ty = v.y - 8 + Math.sin(a) * dist * .68;
        // Ground target warning ring
        c.globalAlpha = local < .85 ? .65 : (1 - local) * 4;
        c.strokeStyle = '#ff8b33'; c.lineWidth = 2;
        c.beginPath(); c.ellipse(tx, ty, 38 * local, 24 * local, 0, 0, Math.PI * 2); c.stroke();
        // Falling meteor -> impact eruption
        c.globalAlpha = Math.min(1, (1 - Math.max(0, progress - delay - .45)) * 2.5);
        if (hasSheet) {
          const col = Math.min(6, Math.floor(local * 7));
          const fallY = local < .55 ? (1 - local / .55) * -170 : 0;
          c.drawImage(vfxImg, col * 144, 9 * 128, 144, 128, Math.round(tx - 64), Math.round(ty - 78 + fallY), 128, 114);
        }
      }
      c.restore();
      continue;
    }
    if (v.type === 'infernoNova') {
      const hasSheet = vfxImg?.complete && vfxImg.naturalWidth > 0;
      const rad = v.radius || 300;
      c.save();
      c.globalAlpha = Math.min(1, (1 - progress) * 2.6);
      // Lava glow & twin expanding shockwaves
      const glow = c.createRadialGradient(v.x, v.y - 8, 8, v.x, v.y - 8, rad);
      glow.addColorStop(0, '#ffae4266'); glow.addColorStop(.5, '#ff3b1f33'); glow.addColorStop(1, '#ff1e0000');
      c.fillStyle = glow; c.fillRect(v.x - rad, v.y - 8 - rad, rad * 2, rad * 2);
      for (const [scale, col, lw] of [[progress, '#ff4820', 6], [Math.max(.1, progress - .15), '#ffd26a', 3]]) {
        c.strokeStyle = col; c.lineWidth = lw;
        c.beginPath(); c.ellipse(v.x, v.y - 8, rad * scale, rad * scale * .68, 0, 0, Math.PI * 2); c.stroke();
      }
      if (hasSheet) {
        const col = Math.min(6, Math.floor(progress * 7));
        c.drawImage(vfxImg, col * 144, 10 * 128, 144, 128, Math.round(v.x - 115), Math.round(v.y - 125), 230, 205);
        for (let i = 0; i < 4; i++) {
          const a = i * Math.PI / 2 + .4, gx = v.x + Math.cos(a) * rad * .55, gy = v.y - 8 + Math.sin(a) * rad * .38;
          const scol = Math.min(6, Math.floor(Math.max(0, progress - .12) * 7));
          c.drawImage(vfxImg, scol * 144, 10 * 128, 144, 128, Math.round(gx - 56), Math.round(gy - 66), 112, 100);
        }
      }
      c.restore();
      continue;
    }
    if (sheetSpec && vfxImg?.complete && vfxImg.naturalWidth > 0) {
      const [row, frames] = sheetSpec;
      const col = Math.min(frames - 1, Math.floor(progress * frames));
      c.save();
      c.globalAlpha = progress > .8 ? (1 - progress) * 5 : 1;
      if (v.type === 'tramKich') {
        const ang = v.aim ?? (v.facing > 0 ? 0 : Math.PI);
        const dist = 24 + progress * ((v.radius || 340) - 24);
        c.translate(Math.round(v.x + Math.cos(ang) * dist), Math.round(v.y - 16 + Math.sin(ang) * dist));
        c.rotate(ang);
        c.drawImage(vfxImg, col * 144, row * 128, 144, 128, -56, -50, 112, 100);
      } else {
        const size = Math.min(260, Math.max(96, (v.radius || 90) * 1.4));
        c.translate(Math.round(v.x), Math.round(v.y - 16));
        if (v.facing === -1 && v.type === 'flame') c.scale(-1, 1);
        c.drawImage(vfxImg, col * 144, row * 128, 144, 128, -size / 2, -size / 2, size, size * (128 / 144));
      }
      c.restore();
      continue;
    }
    if (v.type === 'pet-attack') {
      c.save(); c.globalAlpha = 1 - progress; c.strokeStyle = v.color; c.lineWidth = v.kind === 'drake' ? 4 : 2;
      c.beginPath(); c.moveTo(v.x, v.y - 12); c.lineTo(v.tx, v.ty - 15); c.stroke();
      if (v.kind === 'drake') { r(c, v.tx - 5, v.ty - 25, 10, 14, '#ffb36b'); r(c, v.tx - 2, v.ty - 30, 4, 17, '#fff0ad'); }
      c.restore(); continue;
    }
    if (v.type === 'heal') {
      c.save(); c.globalAlpha = 1 - progress; c.strokeStyle = '#adffd0'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(v.x, v.y - 40); c.quadraticCurveTo((v.x + v.tx) / 2, Math.min(v.y, v.ty) - 75, v.tx, v.ty - 20); c.stroke();
      c.strokeStyle = '#d4ffe4'; c.beginPath(); c.ellipse(v.tx, v.ty - 3, 18 + progress * 24, 7 + progress * 8, 0, 0, Math.PI * 2); c.stroke();
      for (let i = 0; i < 5; i++) {
        const x = v.tx + Math.cos(i * 2.4) * 22, y = v.ty - 18 - progress * 35 + Math.sin(i * 2.4) * 12;
        r(c, x - 4, y, 9, 3, '#c4ffdc'); r(c, x - 1, y - 3, 3, 9, '#c4ffdc');
      }
      c.restore(); continue;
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
    if (v.type === 'infernoNova') {
      c.save(); c.globalAlpha = Math.min(1, (1 - progress) * 2.2);
      const rad = v.radius * (.25 + .75 * progress);
      const ig = c.createRadialGradient(v.x, v.y, rad * .1, v.x, v.y, rad);
      ig.addColorStop(0, 'rgba(255,245,170,0.85)'); ig.addColorStop(.45, 'rgba(255,75,20,0.55)'); ig.addColorStop(1, 'rgba(140,10,5,0)');
      c.fillStyle = ig; c.beginPath(); c.ellipse(v.x, v.y, rad, rad * .65, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#ffd24d'; c.lineWidth = 4;
      c.beginPath(); c.ellipse(v.x, v.y, rad, rad * .65, 0, 0, Math.PI * 2); c.stroke();
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + progress * 2.5, px = v.x + Math.cos(a) * rad * .75, py = v.y + Math.sin(a) * rad * .48;
        c.fillStyle = i % 2 ? '#ff4a1f' : '#ffb838';
        c.fillRect(px - 10, py - 95 * (1 - progress), 20, 95 * (1 - progress));
      }
      c.restore(); continue;
    }
    if (v.type === 'weapon') { drawWeaponEffect(c, v, progress, r); continue; }
    if (v.type === 'tramKich') {
      const ang = v.aim ?? (v.facing > 0 ? 0 : Math.PI);
      const dist = 24 + progress * (v.radius - 24);
      c.save();
      c.translate(v.x + Math.cos(ang) * dist, v.y - 16 + Math.sin(ang) * dist);
      c.rotate(ang);
      c.globalAlpha = Math.min(1, (1 - progress) * 2.2);
      const grad = c.createLinearGradient(-90, 0, 12, 0);
      grad.addColorStop(0, 'rgba(255,140,200,0)'); grad.addColorStop(1, 'rgba(255,150,210,0.45)');
      c.fillStyle = grad; c.fillRect(-90, -34, 102, 68);
      c.lineCap = 'round';
      c.strokeStyle = '#ff6eb4'; c.lineWidth = 12; c.beginPath(); c.arc(-18, 0, 44, -1.05, 1.05); c.stroke();
      c.strokeStyle = '#ffd6eb'; c.lineWidth = 5; c.beginPath(); c.arc(-16, 0, 44, -0.95, 0.95); c.stroke();
      c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.arc(-14, 0, 44, -0.8, 0.8); c.stroke();
      for (let i = 0; i < 6; i++) r(c, -25 - i * 11, Math.sin(i * 2.3 + progress * 10) * 26, 4, 3, i % 2 ? '#ffd9ec' : '#ff85b3');
      c.restore(); continue;
    }
    if (!SKILLS[v.type]) continue;
    const t = reducedMotion ? .45 : progress;
    const fade = Math.min(1, (1 - progress) * 3);
    const radius = v.radius, color = SKILLS[v.type].color;
    c.save(); c.translate(v.x, v.y - 8); c.globalAlpha = fade * (reducedMotion ? .55 : 1);
    const ring = (rad, col, width = 2, squash = .7) => {
      c.strokeStyle = col; c.lineWidth = width; c.beginPath();
      c.ellipse(0, 0, Math.max(1, rad), Math.max(1, rad * squash), 0, 0, Math.PI * 2); c.stroke();
    };
    if (v.type !== 'radiance') {
      c.fillStyle = color + '15'; c.beginPath();
      c.ellipse(0, 0, radius, radius * .7, 0, 0, Math.PI * 2); c.fill();
      ring(radius, color + '77', 1);
      ring(radius * (.25 + t * .75), color, 3);
      ring(radius * (.2 + t * .6), '#ffffff88', 1);
    }
    if (v.type === 'radiance') {
      c.globalAlpha = fade * (reducedMotion ? .45 : 1);
      const glow = c.createRadialGradient(0, 0, 5, 0, 0, radius);
      glow.addColorStop(0, '#fff1a066'); glow.addColorStop(.55, '#ffbc3c33'); glow.addColorStop(1, '#ef394000');
      c.fillStyle = glow; c.fillRect(-radius, -radius, radius * 2, radius * 2);
      ring(radius, '#ff615caa', 2, 1); ring(radius * (.25 + t * .75), '#ffe478', 4, 1); ring(radius * (.12 + t * .7), '#ff615c', 3, 1);
      drawCrossedHammerSickle(c, 0, -35, 2.2);
      for (let i = 0; i < 16; i++) {
        const angle = i * Math.PI / 8 + (reducedMotion ? 0 : t * .3);
        const rad = radius * (.35 + t * .6), x = Math.cos(angle) * rad, y = Math.sin(angle) * rad;
        c.strokeStyle = i % 2 ? '#ff605a' : '#ffe88d'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x + 4, y); c.moveTo(x, y - 4); c.lineTo(x, y + 4); c.stroke();
      }
    } else if (v.type === 'flame') {
      for (let i = 0; i < 15; i++) {
        const a = i * 2.399, spread = radius * (.25 + t * .65) * Math.sqrt((i + 1) / 15);
        const x = Math.cos(a) * spread, y = Math.sin(a) * spread * .55;
        const height = (20 + hash(i) * 38) * (1 - t * .7);
        c.fillStyle = i % 2 ? '#ff603e99' : '#ffac4699';
        c.beginPath(); c.moveTo(x - 8, y);
        c.quadraticCurveTo(x - 13, y - height * .5, x + Math.sin(t * 8 + i) * 10, y - height);
        c.quadraticCurveTo(x + 15, y - height * .4, x + 8, y); c.fill();
        r(c, x - 3, y - height * .35, 5, 10, '#fff3aa');
      }
    } else if (v.type === 'frost') {
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6, rad = radius * (.4 + t * .5);
        const x = Math.cos(a) * rad, y = Math.sin(a) * rad * .7, height = 20 + Math.sin(Math.PI * t) * 28;
        c.fillStyle = '#69bdedaa'; c.strokeStyle = '#d8ffff'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(x - 7, y); c.lineTo(x - 3, y - height * .7); c.lineTo(x + 4, y - height); c.lineTo(x + 9, y - 7); c.closePath();
        c.fill(); c.stroke(); c.beginPath(); c.moveTo(x + 4, y - height); c.lineTo(x + 1, y); c.stroke();
      }
    } else if (v.type === 'thunder') {
      for (let bolt = 0; bolt < 3; bolt++) {
        c.beginPath();
        for (let j = 0; j <= 8; j++) {
          const x = j === 8 ? 0 : (hash(j * 13 + bolt * 7) - .5) * 55 + (bolt - 1) * 24, y = -180 + j * 22.5;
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
        const a = i * Math.PI / 9 + t * .8, rad = radius * (.2 + t * .8);
        c.strokeStyle = colors[i % colors.length]; c.lineWidth = 3;
        c.beginPath(); c.moveTo(Math.cos(a) * rad * .35, Math.sin(a) * rad * .35 * .7); c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad * .7); c.stroke();
      }
      for (let i = 0; i < 3; i++) ring(radius * Math.max(.05, t - i * .12), colors[i * 2], 3);
      c.save(); c.scale(1, .7); c.rotate(t * 1.2); c.strokeStyle = '#fff0cd'; c.lineWidth = 1;
      c.beginPath();
      for (let i = 0; i <= 10; i++) {
        const a = i * Math.PI / 5 - Math.PI / 2, rad = radius * (i % 2 ? .28 : .65);
        if (!i) c.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); else c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      c.stroke(); c.restore();
    } else {
      for (let i = 0; i < 3; i++) {
        c.strokeStyle = i % 2 ? '#e0ffff' : '#ffe598'; c.lineWidth = 3;
        c.beginPath(); c.ellipse(0, -8, radius * .85, radius * .5, 0, t * 9 + i * 2, t * 9 + i * 2 + 1.5); c.stroke();
      }
    }
    if (!reducedMotion) for (let i = 0; i < 26; i++) {
      const a = hash(i * 17) * Math.PI * 2, rad = radius * t * (.5 + hash(i * 23) * .6);
      const x = Math.cos(a) * rad, y = Math.sin(a) * rad * .65 - Math.sin(t * Math.PI) * 25;
      r(c, x, y, i % 3 ? 2 : 4, 2, i % 2 ? color : '#fff6de');
    }
    c.restore();
  }
}
