import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { Game, freshPlayer, maxHp, maxMp, SKILLS } from './dist/src/engine.js';
import { makeEnemies, WORLD } from './dist/src/world.js';
import { makeGuards, updateGuards } from './dist/src/guards.js';
import { createStore, PublicError, newToken, restoreCharacter } from './lib/store.mjs';

const root = fileURLToPath(new URL('./dist/', import.meta.url));
const types = {'.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8'};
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
  const worldStarted=performance.now();
  const secure = env.COOKIE_SECURE === 'true' || env.NODE_ENV === 'production';
  const capacity = 20;
  const devCheatsAllowed=env.NODE_ENV!=='production' && env.DEV_CHEATS!=='false';
  let stopping = false;
  const cookie = (token, expired=false) => `aetheria=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${expired?0:604800}${secure?'; Secure':''}`;
  const tokenFor = req => /(?:^|;\s*)aetheria=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
  const validOrigin = req => !req.headers.origin || req.headers.origin === (env.PUBLIC_ORIGIN || `${secure?'https':'http'}://${req.headers.host}`);
  function createSession(token, account, name) {
    if (sessions.size >= capacity) throw new PublicError(503, 'Phòng đã đầy (20 người).');
    const events=[];
    const p=account?restoreCharacter(account.character):freshPlayer();
    if (!account) p.name=cleanName(name);
    const game=new Game(p, (type,text) => {if(events.length<100) events.push({type,text});});
    game.enemies=enemies;
    const s={token, publicId:newToken().slice(0,16), accountId:account?.id, username:account?.username, revision:account?.revision || 0,
      expires:account?new Date(account.session_expires).getTime():Date.now()+604800000,
      game, events, seen:Date.now(), inputAt:0, lastAction:0, lastChat:0, socket:null,
      saving:Promise.resolve(), savedAt:null, saveError:false};
    sessions.set(token,s);
    if(account) accounts.set(account.id,s);
    return s;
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
    s.saving=s.saving.catch(()=>{}).then(async()=>{
      s.revision=await store.saveCharacter(s.accountId, {...s.game.p}, s.revision);
      s.savedAt=new Date().toISOString(); s.saveError=false;
    }).catch(error=>{
      if(!s.saveError && s.events.length<100) s.events.push({type:'toast',text:'Chưa lưu được lên DB. Máy chủ sẽ thử lại; đừng đóng game lúc này.'});
      s.saveError=true;
      if(error.status===409) { s.socket?.close(4001,'Character conflict'); s.game.keys.clear(); s.game.target=null; }
      throw error;
    });
    return s.saving;
  }
  async function dropSession(s) {
    await persist(s);
    s.socket?.close(4001,'Session ended');
    sessions.delete(s.token);
    if(s.accountId && accounts.get(s.accountId)===s) accounts.delete(s.accountId);
  }
  function snapshot(s) {
    const g=s.game;
    const active=[...sessions.values()].filter(p=>Date.now()-p.seen<30000);
    return {player:g.p, enemies, guards, cool:g.cool, time:g.time, worldTime:(performance.now()-worldStarted)/1000, devCheats:g.devCheats,
      players:active.filter(p=>p!==s).map(p=>({...p.game.p, id:p.accountId || p.publicId})),
      events:s.events.splice(0), attackAnim:g.attackAnim, whirling:g.whirling,
      vfx:active.flatMap(p=>p.game.vfx.map(v=>({...v,start:g.time-(p.game.time-v.start)}))),
      companions:active.flatMap(p=>[['soldier',p.game.companion],['healer',p.game.healer]].filter(([,ally])=>ally).map(([kind,ally])=>({kind,x:ally.x,y:ally.y,facing:ally.facing,walking:ally.walking,owner:p.accountId || p.publicId,own:p===s,name:p.game.p.name}))),
      effects:g.effects, walking:g.walking,
      account:s.accountId?{username:s.username}:null,
      persistence:{enabled:!!s.accountId, savedAt:s.savedAt, error:s.saveError}};
  }
  function input(s,data) {
    s.game.keys=new Set((Array.isArray(data.keys)?data.keys:[]).filter(k=>allowedKeys.has(k)).slice(0,4));
    s.inputAt=Date.now();
    if(data.target && Number.isFinite(data.target.x) && Number.isFinite(data.target.y)) s.game.target={x:Math.max(25,Math.min(1415,data.target.x)),y:Math.max(40,Math.min(WORLD.height-25,data.target.y))};
    if(data.cancel) s.game.target=null;
  }
  function transact(s,action,data={}) {
    if(typeof action!=='string') throw new PublicError(400,'Kỹ năng không hợp lệ.');
    const g=s.game,p=g.p;
    if(action==='dev-cheats') {
      if(!devCheatsAllowed) throw new PublicError(403,'Chế độ phát triển đã bị tắt trên máy chủ này.');
      g.setDevCheats(!g.devCheats);return;
    }
    if(action==='hire-healer') {g.hireHealer();return;}
    if(action==='hire-companion') {g.hireCompanion();return;}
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
    if(['attack','dash','potion','mana'].includes(action) || Object.hasOwn(SKILLS,action)) g.action(action);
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
      if(text.trim()) for(const p of sessions.values()) if(p.events.length<100) p.events.push({type:'log',text:`${s.game.p.name}: ${text}`});
      return;
    } else throw new PublicError(404,'Không có thao tác này.');
    await persist(s);
  }
  function throttleAuth(req) {
    const key=req.socket.remoteAddress;
    let entry=authAttempts.get(key);
    if(!entry || Date.now()>entry.until) {entry={count:0,until:Date.now()+60000}; authAttempts.set(key,entry);}
    if(++entry.count>10) throw new PublicError(429,'Thử đăng nhập quá nhiều. Vui lòng đợi một phút.');
  }
  // Serialize login/session rotation for the same username.
  const authLocks=new Map();
  async function authenticate(req,data,register) {
    if(!store.persistent) throw new PublicError(503,'Chưa cấu hình database online. Hiện chỉ có chơi khách.');
    throttleAuth(req);
    const key=String(data.username).toLowerCase();
    const previous=authLocks.get(key) || Promise.resolve();
    const task=previous.catch(()=>{}).then(async()=>{
      const account=await (register?store.register(data.username,data.password):store.login(data.username,data.password));
      const old=accounts.get(account.id);
      if(old) {await persist(old); account.character={...old.game.p}; account.revision=old.revision;}
      // Check capacity before replacing any existing session.
      const guest=tokenFor(req) && sessions.get(tokenFor(req));
      if(!old && !guest && sessions.size>=capacity) throw new PublicError(503,'Phòng đã đầy.');
      const token=newToken();
      await store.issueSession(account.id,token);
      account.session_expires=new Date(Date.now()+604800000);
      if(old) {old.socket?.close(4001,'Signed in elsewhere');sessions.delete(old.token);accounts.delete(account.id);}
      if(guest && guest!==old) await dropSession(guest);
      const s=createSession(token,account);
      s.seen=Date.now();
      return s;
    });
    authLocks.set(key,task);
    try {return await task;} finally {if(authLocks.get(key)===task) authLocks.delete(key);}
  }
  const server=http.createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','same-origin');
    try {
      if(stopping) throw new PublicError(503,'Máy chủ đang lưu dữ liệu và khởi động lại.');
      const pathname=new URL(req.url,'http://localhost').pathname;
      if(pathname==='/healthz') {await store.health();return json(res,200,{ok:true,persistent:store.persistent});}
      if(pathname.startsWith('/api/')) {
        if(req.method==='POST' && !validOrigin(req)) throw new PublicError(403,'Origin refused');
        if(pathname==='/api/config' && req.method==='GET') return json(res,200,{multiplayer:true,capacity,persistent:store.persistent,transport:'websocket',tickRate:20,devCheats:devCheatsAllowed});
        if(['/api/auth/register','/api/auth/login'].includes(pathname) && req.method==='POST') {
          const s=await authenticate(req,await body(req),pathname.endsWith('register'));
          return json(res,200,snapshot(s),{'Set-Cookie':cookie(s.token)});
        }
        let s=await sessionFor(req);
        if(pathname==='/api/join' && req.method==='POST') {
          const data=await body(req);
          if(!s) s=createSession(newToken(),null,data.name);
          s.seen=Date.now();
          return json(res,200,snapshot(s),{'Set-Cookie':cookie(s.token)});
        }
        if(!s) throw new PublicError(401,'Phiên hết hạn. Vui lòng đăng nhập lại.');
        s.seen=Date.now();
        if(pathname==='/api/state' && req.method==='GET') return json(res,200,snapshot(s));
        if(pathname==='/api/auth/me' && req.method==='GET') return json(res,200,{account:s.accountId?{username:s.username}:null,persistent:store.persistent});
        if(req.method!=='POST') throw new PublicError(405,'Method not allowed');
        const data=await body(req);
        if(pathname==='/api/auth/logout') {
          await persist(s);
          if(s.accountId) await store.revokeSession(s.token);
          await dropSession(s);
          return json(res,200,{ok:true},{'Set-Cookie':cookie('',true)});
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
      s.socket=null;s.game.keys.clear();s.game.target=null;
      persist(s).catch(()=>{});
    });
  });
  let last=performance.now();
  const tick=setInterval(()=>{
    const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
    const active=[...sessions.values()].filter(s=>Date.now()-s.seen<30000 && s.expires>Date.now());
    for(const s of active) {
      if(Date.now()-s.inputAt>400) {s.game.keys.clear();s.game.target=null;}
      s.game.update(dt,false);
    }
    for(const enemy of enemies) {
      const nearest=active.reduce((best,s)=>!best || Math.hypot(s.game.p.x-enemy.x,s.game.p.y-enemy.y)<Math.hypot(best.game.p.x-enemy.x,best.game.p.y-enemy.y)?s:best,null);
      if(nearest) nearest.game.updateCombatAI(dt,[enemy]);
    }
    if(active.length) updateGuards(guards,enemies,dt);
    for(const s of active) if(s.socket?.readyState===WebSocket.OPEN) send(s.socket,{type:'state',state:snapshot(s)});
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
    app.server.listen(Number(process.env.PORT)||4173,'0.0.0.0',()=>console.log(`Aetheria: http://localhost:${app.server.address().port} · WebSocket 20 Hz · ${store.persistent?'PostgreSQL enabled':'guest mode (no database)'}`));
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
