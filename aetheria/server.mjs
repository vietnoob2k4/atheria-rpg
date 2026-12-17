import {sameMap} from './dist/src/maps.js';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { Game, freshPlayer, maxHp, maxMp, SKILLS } from './dist/src/engine.js';
import { ALLIES } from './dist/src/companion.js';
import { createClientArchive, publicGameUrl } from './lib/client-download.mjs';
import { lanUrls } from './lib/lan.mjs';
import { makeEnemies, WORLD, ARENA } from './dist/src/world.js';
import { makeGuards, updateGuards } from './dist/src/guards.js';
import { createStore, PublicError, newToken, restoreCharacter } from './lib/store.mjs';

const root = fileURLToPath(new URL('./dist/', import.meta.url));
const types = {'.png':'image/png', '.svg':'image/svg+xml', '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8'};
const allowedKeys = new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright']);
const cleanName = value => String(value || 'Lữ khách').replace(/[\x00-\x1f]/g, '').slice(0,20);
const json = (res, code, value, headers={}) => { res.writeHead(code, {'Content-Type':'application/json', 'Cache-Control':'no-store', ...headers}); res.end(JSON.stringify(value)); };
async function body(req) {
  if (!req.headers['content-type']?.startsWith('application/json')) throw new PublicError(415, 'Cần dữ liệu JSON.');
  let text = '';
  for await (const chunk of req) { text += chunk; if (Buffer.byteLength(text)>4096) throw new PublicError(413, 'Dữ liệu quá lớn.'); }
  try { const value=JSON.parse(text); if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error(); return value; }
  catch { throw new PublicError(400, 'JSON không hợp lệ.'); }
}

export function createGameServer({store, env=process.env}) {
  const sessions = new Map(), accounts = new Map(), loading = new Map(), authAttempts = new Map();
  const enemies = makeEnemies();
  const guards = makeGuards();
  const onlineWorld={enemies,guards};
  const worldStarted=performance.now();
  const publicOrigin=env.PUBLIC_ORIGIN || env.RENDER_EXTERNAL_URL || '';
  const secure = env.COOKIE_SECURE === 'true' || env.NODE_ENV === 'production';
  const capacity = 20;
  const devCheatsAllowed=env.NODE_ENV!=='production' && env.DEV_CHEATS!=='false';
  let stopping = false;
  const cookie = (token, expired=false) => `aetheria=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${expired?0:604800}${secure?'; Secure':''}`;
  const tokenFor = req => /(?:^|;\s*)aetheria=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
  const validOrigin = req => !req.headers.origin || req.headers.origin === (publicOrigin || `${secure?'https':'http'}://${req.headers.host}`);
  function createSession(token, account, name) {
    if (sessions.size >= capacity) throw new PublicError(503, 'Phòng đã đầy (20 người).');
    const events=[];
    const p=account?restoreCharacter(account.character):freshPlayer();
    if (!account) p.name=cleanName(name);
    const game=new Game(p, (type,text) => {if(events.length<100) events.push({type,text});});
    game.enemies=enemies;game.guards=guards;
    const s={token, publicId:newToken().slice(0,16), accountId:account?.id, username:account?.username, revision:account?.revision || 0,
      expires:account?new Date(account.session_expires).getTime():Date.now()+604800000,
      mode:'online',world:onlineWorld,soloWorld:null,game, events, seen:Date.now(), inputAt:0, lastAction:0, lastChat:0, socket:null,
      saving:Promise.resolve(), savedAt:null, saveError:false};
    const reward=game.rewardKill.bind(game);
    game.rewardKill=e=>{
      if(e.dead) return;
      reward(e);
      if(e.boss && s.mode==='online') for(const other of sessions.values()) {
        if(other===s || other.mode!=='online' || other.game.p.scene!=='world' || Date.now()-other.seen>30000 || !sameMap(other.game.p,e) || Math.hypot(other.game.p.x-e.x,other.game.p.y-e.y)>600) continue;
        Game.prototype.rewardKill.call(other.game,{...e,dead:0});
      }
    };
    sessions.set(token,s);
    if(account) accounts.set(account.id,s);
    return s;
  }
  function setRoom(s,mode) {
    if(!['solo','online'].includes(mode)) throw new PublicError(400,'Chế độ phòng không hợp lệ.');
    if(s.mode===mode) return;
    if(s.duel) throw new PublicError(409,'Kết thúc trận đấu trước khi đổi phòng.');
    if(mode==='solo' && !s.soloWorld) s.soloWorld={enemies:makeEnemies(),guards:makeGuards()};
    s.mode=mode;s.world=mode==='solo'?s.soloWorld:onlineWorld;
    s.game.enemies=s.world.enemies;s.game.guards=s.world.guards;
    s.game.keys.clear();s.game.analog=null;s.game.target=null;s.game.combatTargetId=null;s.game.orbitSaws=null;s.game.vfx=[];s.game.effects=[];s.duelPending=null;
    s.game.emit('toast',mode==='solo'?'Đã vào phòng đơn. Quái và nhiệm vụ được chơi riêng.':'Đã vào phòng online. Cùng đồng đội chinh phục boss!');
  }
  async function sessionFor(req) {
    const token=tokenFor(req);
    if(!token) return null;
    const cached=sessions.get(token);
    if(cached) {
      if(cached.expires>Date.now()) return cached;
      await dropSession(cached); return null;
    }
    if(!store.persistent) return null;
    if(!loading.has(token)) loading.set(token, (async()=>{
      const account=await store.getSession(token);
      if(!account) return null;
      // A current live account has exactly one controlling session.
      const existing=accounts.get(account.id);
      if(existing) return existing.token===token?existing:null;
      return createSession(token,account);
    })().finally(()=>loading.delete(token)));
    return loading.get(token);
  }
  function persist(s) {
    if(!s.accountId) return Promise.resolve();
    const serialized = JSON.stringify(s.game.p);
    if(!s.saveError && serialized === s.lastSavedJson) return s.saving;
    s.saving=s.saving.catch(()=>{}).then(async()=>{
      const snap = JSON.parse(serialized);
      s.revision=await store.saveCharacter(s.accountId, snap, s.revision);
      s.lastSavedJson = serialized;
      s.savedAt=new Date().toISOString(); s.saveError=false;
    }).catch(error=>{
      if(!s.saveError && s.events.length<100) s.events.push({type:'toast',text:'Chưa lưu được lên DB. Máy chủ sẽ thử lại; đừng đóng game lúc này.'});
      s.saveError=true;
      if(error.status===409) { s.socket?.close(4001,'Character conflict'); s.game.keys.clear(); s.game.target=null; }
      throw error;
    });
    return s.saving;
  }
  function finishDuel(winner, loser, reason) {
    if (!winner?.duel && !loser?.duel) return;
    for (const side of [winner, loser]) {
      if (!side) continue;
      side.duel = null;
      const ret = side.duelReturn || { x: WORLD.spawn.x, y: WORLD.spawn.y, scene: 'world' };
      side.duelReturn = null;
      Object.assign(side.game.p, { scene: ret.scene === 'home' ? 'home' : 'world', x: ret.x, y: ret.y, hp: maxHp(side.game.p), mp: maxMp(side.game.p) });
      side.game.target = null;
    }
    if (winner && !reason) {
      winner.game.p.gold += 100;
      if (winner.events.length < 100) winner.events.push({ type: 'toast', text: `🏆 Bạn đã chiến thắng ${loser?.game.p.name || 'đối thủ'} trong Đấu trường! +100 vàng` });
      if (loser && loser.events.length < 100) loser.events.push({ type: 'toast', text: `Bạn đã thất bại trước ${winner.game.p.name} trong Đấu trường.` });
    } else if (reason) {
      for (const side of [winner, loser]) if (side && side.events.length < 100) side.events.push({ type: 'toast', text: reason });
    }
  }
  async function dropSession(s) {
    if (s.duel) finishDuel(s.duel.vs, s, 'Đối thủ rời trận, trận đấu kết thúc.');
    s.game.dismissCompanions();
    await persist(s);
    s.socket?.close(4001,'Session ended');
    sessions.delete(s.token);
    if(s.accountId && accounts.get(s.accountId)===s) accounts.delete(s.accountId);
  }
  const lightGuards = () => guards.map(({ id, name, x, y, facing, walking, attacking }) => ({ id, name, x, y, facing, walking, attacking }));
  function snapshot(s, precomputed = null) {
    const g=s.game;
    const allActive=precomputed?.active || [...sessions.values()].filter(p=>Date.now()-p.seen<30000);
    const roomActive=allActive.filter(other=>s.mode==='solo'?other===s:other.mode==='online');
    const active=roomActive.filter(other=>g.p.scene==='home'?other===s:(other.game.p.scene||'world')===(g.p.scene||'world') && sameMap(other.game.p,g.p));
    const guardList=s.world.guards.map(({id,name,x,y,facing,walking,attacking})=>({id,name,x,y,facing,walking,attacking}));
    return {player:g.p, enemies:g.p.scene==='home'?[]:s.world.enemies.filter(e=>sameMap(g.p,e)), guards:g.p.scene==='home'?[]:guardList.filter(e=>sameMap(g.p,e)), cool:g.cool, time:g.time, worldTime:precomputed?.worldTime ?? (performance.now()-worldStarted)/1000, devCheats:g.devCheats,
      players:active.filter(p=>p!==s && (p.game.p.scene||'world')===(g.p.scene||'world')).map(p=>({...p.game.p, id:p.accountId || p.publicId, username:p.username || null})),
      events:s.events.splice(0), attackAnim:g.attackAnim, whirling:g.whirling, invulnerable:g.invulnerable,
      vfx:active.flatMap(p=>p.game.vfx.map(v=>({...v,start:g.time-(p.game.time-v.start)}))),
      companions:active.flatMap(p=>ALLIES.filter(([,key])=>p.game[key]).map(([kind,key])=>({kind,x:p.game[key].x,y:p.game[key].y,facing:p.game[key].facing,walking:p.game[key].walking,owner:p.accountId || p.publicId,own:p===s,name:p.game.p.name}))),
      petFollowers:active.filter(owner=>owner.game.petFollower).map(owner=>({kind:owner.game.p.pet,x:owner.game.petFollower.x,y:owner.game.petFollower.y,facing:owner.game.petFollower.facing,walking:owner.game.petFollower.walking,own:owner===s,owner:owner.accountId || owner.publicId,name:owner.game.p.name})),
      sawOrbits:active.filter(owner=>owner.game.orbitSaws).map(owner=>({x:owner.game.p.x,y:owner.game.p.y,elapsed:owner.game.orbitSaws.elapsed,own:owner===s})),
      effects:g.effects, walking:g.walking,
      account:s.accountId?{username:s.username}:null,
      room:{mode:s.mode,online:roomActive.length,capacity:s.mode==='solo'?1:capacity},
      persistence:{enabled:!!s.accountId, savedAt:s.savedAt, error:s.saveError}};
  }
  function input(s,data) {
    s.game.keys=new Set((Array.isArray(data.keys)?data.keys:[]).filter(k=>allowedKeys.has(k)).slice(0,4));
    const a=data.analog, n=Math.hypot(a?.x,a?.y);
    s.game.analog = Number.isFinite(n) && n>.1 ? {x:a.x/Math.max(1,n),y:a.y/Math.max(1,n)} : null;
    s.inputAt=Date.now();
    if(s.game.keys.size || s.game.analog) {s.game.target=null;return;}
    if(data.target && Number.isFinite(data.target.x) && Number.isFinite(data.target.y)) s.game.target={x:Math.max(25,Math.min(WORLD.width-25,data.target.x)),y:Math.max(40,Math.min(WORLD.height-25,data.target.y))};
    if(data.cancel) s.game.target=null;
  }
  function transact(s,action,data={}) {
    if(typeof action!=='string') throw new PublicError(400,'Kỹ năng không hợp lệ.');
    const g=s.game,p=g.p;
    if(['enter-home','enter-yuna-home','exit-home'].includes(action)) {if(!s.duel)g.changeHome(action!=='exit-home',action==='enter-yuna-home'?'yuna':'player');return;}
    if(action==='dev-cheats') {
      if(!devCheatsAllowed) throw new PublicError(403,'Chế độ phát triển đã bị tắt trên máy chủ này.');
      g.setDevCheats(!g.devCheats);return;
    }
    if(action==='buy-gear') {g.buyGear(data.gear);return;}
    if(action==='equip-gear') {g.equipGear(data.gear,data.slot);return;}
    if(action==='allocate-stat') {g.allocateStat(data.stat);return;}
    if(action==='buy-pet') {g.buyPet(data.pet);return;}
    if(action==='equip-pet') {g.equipPet(data.pet);return;}
    if(action==='rent-horse') {g.rentHorse();return;}
    if(action==='mount') {g.toggleMount();return;}
    if(action==='buy-car') {g.buyCar();return;}
    if(action==='recruit-extra') {g.recruitExtraAlly(data.id);return;}
    if(action==='teleport') {g.teleportTo(data.id);return;}
    if(action==='hire-healer') {g.hireHealer();return;}
    if(action==='hire-companion') {g.hireCompanion();return;}
    if(action==='invite-riflewoman'){g.inviteRiflewoman();return;}
    if(action==='hire-samurai') {g.hireSamurai();return;}
    if(action==='claim-shrine') {g.claimShrineSword();return;}
    if(action==='claim-demon-sword') {g.claimDemonSword();return;}
    if(action==='toggle-demon') {g.toggleDemonAlly(data.follow);return;}
    if(action==='upgrade-skill') {g.upgradeSkill(data.skill);return;}
    if(action==='toggle-spear') {g.toggleSpearAlly(data.follow);return;}
    if(action==='buy-item') {g.buyItem(data.item);return;}
    if(action==='claim-gift') {g.claimGift();return;}
    if(action==='claim-daily') {g.claimDaily();return;}
    if(action==='buy-weapon') {g.buyWeapon(data.weapon);return;}
    if(action==='equip-weapon') {g.equipWeapon(data.weapon);return;}
    if(action==='quest') {if(g.nearestNPC()?.id==='elara') g.acceptQuest(); return;}
    if(['buy-potion','buy-sword','rest'].includes(action)) {
      if(g.nearestNPC()?.id!=='merchant') return;
      if(action==='buy-potion' && g.spendGold(15)) p.potions++;
      if(action==='buy-sword') g.buyWeapon('ironSword');
      if(action==='rest') {p.hp=maxHp(p);p.mp=maxMp(p);}
      return;
    }
    if(action==='duel-invite') {
      if(s.mode==='solo') {g.emit('toast','Vào phòng online để thách đấu.');return;}
      if(p.scene==='home') {g.emit('toast','Ra khỏi nhà trước khi thách đấu.');return;}
      const target=sessions.values().find(x=>x!==s && (x.accountId || x.publicId)===data.targetId && Date.now()-x.seen<30000);
      if(!target || target.mode!==s.mode) {g.emit('toast','Người chơi không còn trực tuyến.');return;}
      if(target.game.p.scene==='home') {g.emit('toast','Người chơi đang ở trong nhà.');return;}
      if(s.duel || target.duel) {g.emit('toast','Một trong hai người đang trong trận đấu.');return;}
      target.duelPending={from:s, at:Date.now()};
      if(target.events.length<100) target.events.push({type:'duel-invite',text:JSON.stringify({fromId:s.accountId||s.publicId, fromName:p.name})});
      g.emit('toast',`Đã gửi lời mời thách đấu tới ${target.game.p.name}.`);
      return;
    }
    if(action==='duel-respond') {
      const pend=s.duelPending;
      s.duelPending=null;
      if(!pend || (pend.from.accountId || pend.from.publicId)!==data.fromId || sessions.get(pend.from.token)!==pend.from) return;
      const from=pend.from;
      if(!data.accept) {
        if(from.events.length<100) from.events.push({type:'toast',text:`${p.name} đã từ chối lời mời thách đấu.`});
        return;
      }
      if(s.mode!=='online' || from.mode!=='online' || s.duel || from.duel || p.scene==='home' || from.game.p.scene==='home') return;
      from.duelReturn={x:from.game.p.x, y:from.game.p.y, scene:from.game.p.scene||'world'};
      s.duelReturn={x:p.x, y:p.y, scene:p.scene||'world'};
      Object.assign(from.game.p, {scene:'arena', x:ARENA.spawnA.x, y:ARENA.spawnA.y, facing:1, hp:maxHp(from.game.p), mp:maxMp(from.game.p)});
      Object.assign(p, {scene:'arena', x:ARENA.spawnB.x, y:ARENA.spawnB.y, facing:-1, hp:maxHp(p), mp:maxMp(p)});
      from.game.target=null; g.target=null;
      from.duel={vs:s}; s.duel={vs:from};
      if(from.events.length<100) from.events.push({type:'toast',text:`⚔ Trận đấu với ${p.name} bắt đầu!`});
      g.emit('toast',`⚔ Trận đấu với ${from.game.p.name} bắt đầu!`);
      return;
    }
    if(action==='duel-leave') {
      if(s.duel) finishDuel(s.duel.vs, s);
      return;
    }
    if(['attack','dash','potion','mana'].includes(action) || Object.hasOwn(SKILLS,action)) {
      g.action(action,Object.hasOwn(data,'targetId')?{targetId:data.targetId}:{});
      if(s.duel && (action==='attack' || Object.hasOwn(SKILLS,action))) {
        g.pvpStrike(action, s.duel.vs.game);
        if(s.duel.vs.game.p.hp<=0) finishDuel(s, s.duel.vs);
      }
    }
    else throw new PublicError(400,'Kỹ năng không hợp lệ.');
  }
  async function command(s,type,data) {
    s.seen=Date.now();
    if(type==='input') return input(s,data);
    if(type==='action') {
      if(Date.now()-s.lastAction<80) throw new PublicError(429,'Thao tác quá nhanh.');
      s.lastAction=Date.now();transact(s,data.action,data);
    } else if(type==='name') s.game.p.name=cleanName(data.name);
    else if(type==='chat') {
      if(Date.now()-s.lastChat<1000) throw new PublicError(429,'Vui lòng đợi trước khi gửi tin tiếp.');
      s.lastChat=Date.now();
      const text=String(data.text || '').replace(/[\x00-\x1f]/g,'').slice(0,140);
      if(text.trim()) for(const p of sessions.values()) if((s.mode==='solo'?p===s:p.mode==='online') && p.events.length<100) p.events.push({type:'log',text:`${s.game.p.name}: ${text}`});
      return;
    } else throw new PublicError(404,'Không có thao tác này.');
    if (type==='action' && (data.action==='attack' || data.action==='dash' || Object.hasOwn(SKILLS, data.action))) { persist(s).catch(()=>{}); return; }
    await persist(s);
  }
  function throttleAuth(req,username) {
    const ip=req.socket.remoteAddress;
    // Hosting proxies can share an address: do not lock out the whole room
    // after ten different people sign in. Keep the stricter account limit.
    for(const [key,limit] of [[`ip:${ip}`,120],[`account:${ip}:${String(username).toLowerCase().slice(0,24)}`,10]]) {
      let entry=authAttempts.get(key);
      if(!entry || Date.now()>entry.until) {entry={count:0,until:Date.now()+60000};authAttempts.set(key,entry);}
      if(++entry.count>limit) throw new PublicError(429,'Thử đăng nhập quá nhiều. Vui lòng đợi một phút.');
    }
  }
  // Serialize login/session rotation for the same username.
  const authLocks=new Map();
  async function accountLock(key,operation) {
    const previous=authLocks.get(key) || Promise.resolve();
    const task=previous.catch(()=>{}).then(operation);
    authLocks.set(key,task);
    try {return await task;} finally {if(authLocks.get(key)===task) authLocks.delete(key);}
  }
  async function authenticate(req,data,register) {
    if(!store.persistent) throw new PublicError(503,'Chưa cấu hình database online. Hiện chỉ có chơi khách.');
    throttleAuth(req,data.username);
    const key=String(data.username).toLowerCase();
    return accountLock(key,async()=>{
      const account=await (register?store.register(data.username,data.password):store.login(data.username,data.password));
      const old=accounts.get(account.id);
      if(old) {old.game.dismissCompanions();await persist(old); account.character={...old.game.p}; account.revision=old.revision;}
      // Check capacity before replacing any existing session.
      const guest=tokenFor(req) && sessions.get(tokenFor(req));
      if(!old && !guest && sessions.size>=capacity) throw new PublicError(503,'Phòng đã đầy.');
      const token=newToken();
      await store.issueSession(account.id,token);
      account.session_expires=new Date(Date.now()+604800000);
      if(old) {old.socket?.close(4001,'Signed in elsewhere');sessions.delete(old.token);accounts.delete(account.id);}
      if(guest && guest!==old) await dropSession(guest);
      const s=createSession(token,account);
      s.game.dismissCompanions();
      s.seen=Date.now();
      return s;
    });
  }
  const server=http.createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','same-origin');
    try {
      if(stopping) throw new PublicError(503,'Máy chủ đang lưu dữ liệu và khởi động lại.');
      const pathname=new URL(req.url,'http://localhost').pathname;
      if(pathname==='/download/client.zip' && ['GET','HEAD'].includes(req.method)) {
        if(!secure || !publicOrigin) throw new PublicError(503,'Chưa cấu hình máy chủ HTTPS công khai để tải bản online.');
        const archive=await createClientArchive(publicGameUrl(publicOrigin));
        res.writeHead(200,{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="aetheria-online-client.zip"','Content-Length':archive.length,'Cache-Control':'no-store'});
        return res.end(req.method==='HEAD'?undefined:archive);
      }
      if(pathname==='/healthz') {await store.health();return json(res,200,{ok:true,persistent:store.persistent});}
      if(pathname.startsWith('/api/')) {
        if(req.method==='POST' && !validOrigin(req)) throw new PublicError(403,'Origin refused');
        if(pathname==='/api/config' && req.method==='GET') return json(res,200,{multiplayer:true,capacity,persistent:store.persistent,transport:'websocket',tickRate:20,devCheats:devCheatsAllowed,lanUrls:!secure && !publicOrigin?lanUrls(server.address().port):[],publicUrl:secure?publicOrigin:''});
        if(['/api/auth/register','/api/auth/login'].includes(pathname) && req.method==='POST') {
          const s=await authenticate(req,await body(req),pathname.endsWith('register'));
          return json(res,200,snapshot(s),{'Set-Cookie':cookie(s.token)});
        }
        let s=await sessionFor(req);
        if(pathname==='/api/join' && req.method==='POST') {
          const data=await body(req);
          if(!s) s=createSession(newToken(),null,data.name);
          if(data.mode!==undefined) setRoom(s,data.mode);
          s.seen=Date.now();
          return json(res,200,snapshot(s),{'Set-Cookie':cookie(s.token)});
        }
        if(!s) throw new PublicError(401,'Phiên hết hạn. Vui lòng đăng nhập lại.');
        s.seen=Date.now();
        if(pathname==='/api/state' && req.method==='GET') return json(res,200,snapshot(s));
        if(pathname==='/api/auth/me' && req.method==='GET') return json(res,200,{account:s.accountId?{username:s.username}:null,persistent:store.persistent});
        if(pathname==='/api/friends' && req.method==='GET') {
          if(!s.accountId || !store.persistent) throw new PublicError(401,'Đăng nhập tài khoản để dùng danh sách bạn bè.');
          const data=await store.listFriends(s.accountId);
          const mark=list=>list.map(f=>({...f, online:accounts.has(f.id)}));
          return json(res,200,{friends:mark(data.friends), incoming:mark(data.incoming), outgoing:mark(data.outgoing)});
        }
        if(req.method!=='POST') throw new PublicError(405,'Method not allowed');
        const data=await body(req);
        if(pathname==='/api/auth/password') {
          if(!s.accountId || !store.persistent) throw new PublicError(401,'Đăng nhập tài khoản để đổi mật khẩu.');
          throttleAuth(req,s.username);
          await accountLock(s.username,()=>store.changePassword(s.username,data.currentPassword,data.newPassword,s.token));
          return json(res,200,{ok:true});
        }
        if(pathname==='/api/auth/logout') {
          s.game.dismissCompanions();
          await persist(s);
          if(s.accountId) await store.revokeSession(s.token);
          await dropSession(s);
          return json(res,200,{ok:true},{'Set-Cookie':cookie('',true)});
        }
        if(pathname==='/api/friends/request') {
          if(!s.accountId || !store.persistent) throw new PublicError(401,'Đăng nhập tài khoản để kết bạn.');
          const result=await store.sendFriendRequest(s.accountId,data.username);
          const target=accounts.get(result.id);
          if(target && target.events.length<100) target.events.push({type:'toast',text:result.status==='accepted'?`${s.username} đã trở thành bạn bè của bạn.`:`${s.username} đã gửi lời mời kết bạn.`});
          return json(res,200,result);
        }
        if(pathname==='/api/friends/respond') {
          if(!s.accountId || !store.persistent) throw new PublicError(401,'Đăng nhập tài khoản để phản hồi lời mời.');
          await store.respondFriendRequest(s.accountId,data.id,!!data.accept);
          const target=data.accept && accounts.get(data.id);
          if(target && target.events.length<100) target.events.push({type:'toast',text:`${s.username} đã chấp nhận lời mời kết bạn.`});
          return json(res,200,{ok:true});
        }
        if(pathname==='/api/friends/remove') {
          if(!s.accountId || !store.persistent) throw new PublicError(401,'Đăng nhập tài khoản để xóa bạn.');
          await store.removeFriend(s.accountId,data.id);
          return json(res,200,{ok:true});
        }
        await command(s,pathname.slice(5),data);
        return json(res,200,{ok:true});
      }
      if(req.method!=='GET' && req.method!=='HEAD') throw new PublicError(405,'Method not allowed');
      const decoded=decodeURIComponent(pathname);
      const file=path.resolve(root,'.'+(decoded==='/'?'/index.html':decoded));
      if(!file.startsWith(root)) throw new PublicError(403,'Forbidden');
      const data=await readFile(file);
      res.writeHead(200,{'Content-Type':types[path.extname(file)] || 'application/octet-stream','Cache-Control':'no-cache'});
      res.end(req.method==='HEAD'?undefined:data);
    } catch(error) {
      const code=error.status || (error.code==='ENOENT'?404:503);
      if(!res.headersSent) json(res,code,{error:error.status?error.message:'Máy chủ hoặc database tạm thời chưa sẵn sàng.'});
      else res.end();
    }
  });
  const wss=new WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:false});
  server.on('upgrade',async(req,socket,head)=>{
    socket.on('error',()=>{});
    try {
      if(stopping || req.url!=='/ws' || !req.headers.origin || !validOrigin(req)) throw new PublicError(403,'Forbidden');
      const s=await sessionFor(req);
      if(!s) throw new PublicError(401,'Unauthorized');
      if(socket.destroyed) return;
      wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,s));
    } catch(error) {socket.end(`HTTP/1.1 ${error.status || 503} Rejected\r\nConnection: close\r\n\r\n`);}
  });
  function send(ws,data) {
    if(ws.readyState!==WebSocket.OPEN) return;
    if(ws.bufferedAmount>256*1024) {ws.close(1013,'Connection too slow');return;}
    ws.send(JSON.stringify(data));
  }
  wss.on('connection',(ws,s)=>{
    const old=s.socket;
    s.socket=ws;
    old?.close(4001,'Opened in another tab');
    s.seen=Date.now();
    let count=0,windowStart=Date.now();
    send(ws,{type:'state',state:snapshot(s)});
    ws.on('error',()=>{});
    ws.on('message',async(raw,binary)=>{
      if(s.socket!==ws || sessions.get(s.token)!==s) return;
      let data;
      try {
        if(binary) throw new PublicError(400,'Chỉ hỗ trợ JSON.');
        if(Date.now()-windowStart>=1000) {count=0;windowStart=Date.now();}
        if(++count>80) {ws.close(1008,'Rate limit');return;}
        data=JSON.parse(raw.toString());
        if(!data || typeof data!=='object' || !['input','action','name','chat'].includes(data.type)) throw new PublicError(400,'Thông điệp không hợp lệ.');
        if(s.expires<Date.now()) {ws.close(4001,'Session expired');return;}
        await command(s,data.type,data);
        if(data.type!=='input') send(ws,{type:'ack',id:data.id,state:snapshot(s)});
      } catch(error) {send(ws,{type:'error',id:data?.id,message:error.status?error.message:'Chưa lưu được lên DB. Máy chủ sẽ thử lại.'});}
    });
    ws.on('close',()=>{
      if(s.socket!==ws) return;
      s.socket=null;s.game.keys.clear();s.game.analog=null;s.game.target=null;
      // A replaced login was already saved before the new session was created.
      // Saving it again would advance the DB revision behind the new session.
      if(sessions.get(s.token)===s) persist(s).catch(()=>{});
    });
  });
  let last=performance.now();
  const tick=setInterval(()=>{
    const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
    if(!sessions.size) return;
    const nowMs=Date.now();
    const active=[...sessions.values()].filter(s=>nowMs-s.seen<30000 && s.expires>nowMs);
    if(!active.length) return;
    for(const s of active) {
      if(nowMs-s.inputAt>400) {s.game.keys.clear();s.game.analog=null;s.game.target=null;}
      s.game.update(dt,false);
    }
    const worlds=new Set(active.map(s=>s.world));
    for(const world of worlds) {
      const outdoors=active.filter(s=>s.world===world && (s.game.p.scene||'world')==='world');
      for(const enemy of world.enemies) {
        const nearest=outdoors.filter(s=>sameMap(s.game.p,enemy)).reduce((best,s)=>!best || Math.hypot(s.game.p.x-enemy.x,s.game.p.y-enemy.y)<Math.hypot(best.game.p.x-enemy.x,best.game.p.y-enemy.y)?s:best,null);
        if(nearest) nearest.game.updateCombatAI(dt,[enemy]);
        if(enemy.type==='frostKing' && enemy.frostPulse){for(const s of outdoors)if(s!==nearest)s.game.frostImpact(enemy);enemy.frostPulse=false;}
        if(enemy.type==='ogre' && enemy.slamPulse) {for(const s of outdoors) if(s!==nearest)s.game.ogreImpact(enemy);enemy.slamPulse=false;}
      }
      updateGuards(world.guards,world.enemies,dt);
    }
    const shared={active, guards:lightGuards(), worldTime:(performance.now()-worldStarted)/1000};
    for(const s of active) if(s.socket?.readyState===WebSocket.OPEN) send(s.socket,{type:'state',state:snapshot(s,shared)});
  },50);
  const autosave=setInterval(()=>{
    for(const s of sessions.values()) {
      if(Date.now()-s.seen>30*60000 || s.expires<Date.now()) dropSession(s).catch(()=>{});
      else if(s.accountId && !s.saveQueued) {
        s.saveQueued=true;
        persist(s).catch(()=>{}).finally(()=>{s.saveQueued=false;});
      }
    }
    for(const [ip,value] of authAttempts) if(value.until<Date.now()) authAttempts.delete(ip);
  },5000);
  async function close() {
    if(stopping) return;
    stopping=true;clearInterval(tick);clearInterval(autosave);
    for(const ws of wss.clients) ws.terminate();
    await new Promise(resolve=>server.close(resolve));
    const results=await Promise.allSettled([...sessions.values()].map(persist));
    await store.close();
    if(results.some(r=>r.status==='rejected')) throw Error('Could not save all players');
  }
  return {server,close,sessions};
}

if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  try {
    const store=await createStore();
    const app=createGameServer({store});
    app.server.listen(Number(process.env.PORT)||4173,'0.0.0.0',()=>{
      const port=app.server.address().port;
      console.log(`Aetheria: http://localhost:${port} · WebSocket 20 Hz · ${store.persistent?'PostgreSQL enabled':'guest mode (no database)'}`);
      if(process.env.COOKIE_SECURE!=='true' && process.env.NODE_ENV!=='production' && !process.env.PUBLIC_ORIGIN) {
        for(const url of lanUrls(port)) console.log(`LAN: ${url} — cac may cung Wi-Fi mo dia chi nay.`);
      }
    });
    app.server.on('error',()=>{console.error('Cannot start server. Check PORT.');process.exit(1);});
    let closing=false;
    for(const signal of ['SIGTERM','SIGINT']) process.on(signal,async()=>{
      if(closing) return;closing=true;
      const timeout=setTimeout(()=>process.exit(1),12000);timeout.unref();
      try {await app.close();clearTimeout(timeout);process.exitCode=0;}
      catch {console.error('Shutdown save failed; check database connectivity.');process.exitCode=1;}
    });
  } catch {console.error('Cannot initialize database. Check DATABASE_URL, TLS and schema permissions.');process.exitCode=1;}
}
