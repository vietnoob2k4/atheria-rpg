import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { Game, freshPlayer, maxHp, maxMp, SKILLS } from './dist/src/engine.js';
import { makeEnemies } from './dist/src/world.js';

const root = path.resolve('dist');
const port = Number(process.env.PORT) || 4173;
const sessions = new Map();
const enemies = makeEnemies();
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const allowedKeys = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
const json = (res, code, value, headers = {}) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers }); res.end(JSON.stringify(value)); };

function sessionFor(req) {
  const id = /(?:^|;\s*)aetheria=([^;]+)/.exec(req.headers.cookie || '')?.[1];
  return sessions.get(id);
}
async function body(req) {
  let text = '';
  for await (const chunk of req) { text += chunk; if (text.length > 4096) throw Error('Body too large'); }
  return text ? JSON.parse(text) : {};
}
function snapshot(session) {
  const g = session.game;
  return { player: g.p, enemies, cool: g.cool, time: g.time,
    players: [...sessions.values()].filter(s => s !== session && Date.now() - s.seen < 30000).map(s => s.game.p),
    events: session.events.splice(0), attackAnim: g.attackAnim, whirling: g.whirling,
    vfx: [...sessions.values()].filter(s => Date.now() - s.seen < 30000).flatMap(s => s.game.vfx.map(v => ({ ...v, start: g.time - (s.game.time - v.start) }))),
    effects: g.effects, walking: g.walking };
}
function transact(s, action) {
  const g = s.game, p = g.p;
  if (action === 'quest') {
    if (g.nearestNPC()?.id === 'elara') g.acceptQuest();
    return;
  }
  if (['buy-potion', 'buy-sword', 'rest'].includes(action)) {
    if (g.nearestNPC()?.id !== 'merchant') return;
    if (action === 'buy-potion' && p.gold >= 15) { p.gold -= 15; p.potions++; }
    if (action === 'buy-sword' && p.gold >= 100 && !p.weapon) { p.gold -= 100; p.weapon = 1; }
    if (action === 'rest') { p.hp = maxHp(p); p.mp = maxMp(p); }
    return;
  }
  if (['attack', 'dash', 'potion'].includes(action) || Object.hasOwn(SKILLS, action)) g.action(action);
}

const server = http.createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    if (pathname.startsWith('/api/')) {
      // Browser mutations must come from this origin; no cross-origin CORS access.
      if (req.method === 'POST' && req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return json(res, 403, { error: 'Origin refused' });
      if (pathname === '/api/config' && req.method === 'GET') return json(res, 200, { multiplayer: true, capacity: 20, persistent: false });
      let s = sessionFor(req);
      if (pathname === '/api/join' && req.method === 'POST') {
        const data = await body(req);
        if (!s) {
          if (sessions.size >= 20) return json(res, 503, { error: 'Phòng đã đầy (20 người).' });
          const id = randomUUID(), events = [];
          const p = freshPlayer(); p.name = String(data.name || 'Lữ khách').replace(/[\x00-\x1f]/g, '').slice(0, 20);
          const game = new Game(p, (type, text) => { if (events.length < 100) events.push({ type, text }); });
          game.enemies = enemies;
          s = { id, game, events, seen: Date.now(), inputAt: 0, lastAction: 0, lastChat: 0 };
          sessions.set(id, s);
        }
        s.seen = Date.now();
        return json(res, 200, snapshot(s), { 'Set-Cookie': `aetheria=${s.id}; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400` });
      }
      if (!s) return json(res, 401, { error: 'Session expired' });
      s.seen = Date.now();
      if (pathname === '/api/state' && req.method === 'GET') return json(res, 200, snapshot(s));
      if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });
      const data = await body(req);
      if (pathname === '/api/input') {
        s.game.keys = new Set((Array.isArray(data.keys) ? data.keys : []).filter(k => allowedKeys.has(k)).slice(0, 4));
        s.inputAt = Date.now();
        if (data.target && Number.isFinite(data.target.x) && Number.isFinite(data.target.y)) s.game.target = { x: Math.max(25, Math.min(1415, data.target.x)), y: Math.max(40, Math.min(1015, data.target.y)) };
        if (data.cancel) s.game.target = null;
      } else if (pathname === '/api/action') {
        if (Date.now() - s.lastAction < 80) return json(res, 429, { error: 'Too many actions' });
        s.lastAction = Date.now();
        transact(s, data.action);
      } else if (pathname === '/api/name') {
        s.game.p.name = String(data.name || 'Lữ khách').replace(/[\x00-\x1f]/g, '').slice(0, 20);
      } else if (pathname === '/api/chat') {
        if (Date.now() - s.lastChat < 1000) return json(res, 429, { error: 'Chat cooldown' });
        s.lastChat = Date.now();
        const text = String(data.text || '').replace(/[\x00-\x1f]/g, '').slice(0, 140);
        if (text.trim()) for (const player of sessions.values()) if (player.events.length < 100) player.events.push({ type: 'log', text: `${s.game.p.name}: ${text}` });
      } else return json(res, 404, { error: 'Not found' });
      return json(res, 200, { ok: true });
    }
    const decoded = decodeURIComponent(pathname);
    const file = path.resolve(root, '.' + (decoded === '/' ? '/index.html' : decoded));
    if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }); res.end(data);
  } catch { if (!res.headersSent) res.writeHead(400); res.end('Bad request'); }
});
let last = performance.now();
setInterval(() => {
  const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now;
  const active = [...sessions.values()].filter(s => Date.now() - s.seen < 30000);
  for (const s of sessions.values()) {
    if (Date.now() - s.seen > 30 * 60 * 1000) { sessions.delete(s.id); continue; }
    if (Date.now() - s.inputAt > 400) s.game.keys.clear();
    if (active.includes(s)) s.game.update(dt, false);
  }
  // Each monster is simulated once per tick, against its nearest connected player.
  for (const enemy of enemies) {
    const nearest = active.reduce((best, s) => !best || Math.hypot(s.game.p.x - enemy.x, s.game.p.y - enemy.y) < Math.hypot(best.game.p.x - enemy.x, best.game.p.y - enemy.y) ? s : best, null);
    if (nearest) nearest.game.updateCombatAI(dt, [enemy]);
  }
}, 50);
server.listen(port, '0.0.0.0', () => console.log(`Local: http://localhost:${port} · multiplayer room, max 20 players`));
