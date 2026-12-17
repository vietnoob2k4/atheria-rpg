import {sameMap} from './maps.js';
import { MOVEMENT_KEYS } from './controls.js';
/** Authoritative 20 Hz WebSocket transport. PostgreSQL identity stays in an HttpOnly cookie. */
export class Network {
  constructor(game,onStatus) {
    this.game=game;this.onStatus=onStatus;
    this.online=false;this.managed=false;this.phase='local';this.sessionChecked=false;
    this.pending=new Map();this.sequence=0;this.retry=0;
  }
  status(phase) {this.phase=phase;this.online=phase==='online';this.onStatus(this.online,this);}
  async http(path,data) {
    const response=await fetch(`/api/${path}`,{method:data?'POST':'GET',headers:data?{'Content-Type':'application/json'}:{},
      body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(12000)});
    const result=await response.json();
    if(!response.ok) throw Error(result.error || 'Máy chủ chưa sẵn sàng.');
    return result;
  }
  request(path,data) {
    if(['name','chat'].includes(path)) return this.rpc(path,data);
    return this.http(path,data);
  }
  apply(state) {
    // Keep an immutable snapshot for presentation interpolation only.
    this.previous={player:{...this.game.p},enemies:(this.game.enemies || []).map(e=>({...e})),players:(this.game.others || []).map(p=>({...p}))};
    if((this.game.p.scene||'world')!==(state.player.scene||'world') || !sameMap(this.game.p,state.player)) {
      this.previous.player={...state.player};this.game.keys.clear();this.game.analog=null;this.game.target=null;
    }
    Object.assign(this.game.p,state.player);
    Object.assign(this.game.cool,state.cool);
    if(this.game.combatTargetId!==null && !(state.enemies || []).some(e=>e.id===this.game.combatTargetId && !e.dead && e.hp>0 && Math.hypot(e.x-state.player.x,e.y-state.player.y)<=600)) this.game.combatTargetId=null;
    this.game.enemies=state.enemies;this.game.time=state.time;this.game.others=state.players;
    this.game.attackAnim=state.attackAnim;this.game.whirling=state.whirling;
    this.game.invulnerable=Math.max(0,Number.isFinite(state.invulnerable)?state.invulnerable:0);
    this.game.effects=state.effects;this.game.vfx=state.vfx || [];this.game.walking=state.walking;
    this.game.devCheats=state.devCheats===true;
    this.game.sawOrbits=state.sawOrbits || [];
    this.game.petFollowers=state.petFollowers || [];
    this.game.companions=state.companions || [];this.game.guards=state.guards || [];
    this.game.worldTime=Number.isFinite(state.worldTime)?state.worldTime:0;
    this.game.snapshotAt=performance.now();
    this.sessionChecked=true;
    this.account=state.account;this.persistence=state.persistence;this.room=state.room;
    for(const e of state.events) this.game.emit(e.type,e.text);
  }
  async connect() {
    try {
      this.config=await this.http('config');
      if(!this.config.multiplayer) return;
    } catch {this.status('local');return;}
    this.managed=true;
    this.status('connecting');
    try {await this.join();} catch {if(this.phase!=='signed-out') this.reconnect();}
  }
  async changeRoom(mode) {
    if(!['solo','online'].includes(mode)) throw Error('Chế độ phòng không hợp lệ.');
    if(!this.managed) {if(mode==='online')throw Error('Cần kết nối máy chủ để chơi online.');this.room={mode:'solo',online:1,capacity:1};return;}
    const state=await this.http('join',{name:this.game.p.name,mode});
    this.game.keys.clear();this.game.analog=null;this.game.target=null;
    this.apply(state);this.previous=null;
  }
  async join() {
    const previousAccount=this.account;
    const state=await this.http('join',{name:this.game.p.name});
    this.apply(state);
    if(previousAccount && !state.account) {
      this.status('signed-out');
      this.game.emit('toast','Phiên đăng nhập đã hết hạn. Đăng nhập lại để tải nhân vật DB.');
      throw Error('Session expired');
    }
    await this.openSocket();
  }
  openSocket() {
    return new Promise((resolve,reject)=>{
      const url=new URL('/ws',location.href);url.protocol=location.protocol==='https:'?'wss:':'ws:';
      const ws=new WebSocket(url);this.socket=ws;
      let opened=false;
      const timeout=setTimeout(()=>{ws.close();reject(Error('Không mở được kết nối thời gian thực.'));},10000);
      ws.onopen=()=>{
        if(this.socket!==ws) return;
        opened=true;clearTimeout(timeout);this.retry=0;this.lastMessage=performance.now();
        this.status('online');
        clearInterval(this.inputTimer);
        this.tick();this.inputTimer=setInterval(()=>this.tick(),50);
        resolve();
      };
      ws.onmessage=event=>{
        if(this.socket!==ws) return;
        try {
          const data=JSON.parse(event.data);
          this.lastMessage=performance.now();
          if(data.type==='state') this.apply(data.state);
          else if(data.type==='ack' || data.type==='error') {
            if(data.state) this.apply(data.state);
            const pending=this.pending.get(data.id);
            if(pending) {clearTimeout(pending.timeout);this.pending.delete(data.id);
              if(data.type==='error') pending.reject(Error(data.message));else pending.resolve({ok:true});}
            else if(data.type==='error') this.game.emit('toast',data.message);
          }
        } catch { /* An invalid snapshot does not alter the local save. */ }
      };
      ws.onerror=()=>{};
      ws.onclose=event=>{
        clearTimeout(timeout);
        if(this.socket!==ws) return;
        this.socket=null;clearInterval(this.inputTimer);
        this.game.keys.clear();this.game.analog=null;this.game.target=null;
        this.rejectPending();
        if(!opened) reject(Error('Không kết nối được WebSocket.'));
        if(this.changingIdentity) return;
        if(event.code===4001) {this.status('signed-out');this.game.emit('toast','Phiên đã mở ở nơi khác hoặc hết hạn. Hãy đăng nhập lại.');return;}
        if(opened) this.reconnect();
      };
    });
  }
  rejectPending() {
    for(const pending of this.pending.values()) {clearTimeout(pending.timeout);pending.reject(Error('Mất kết nối. Hãy kiểm tra trạng thái rồi thử lại.'));}
    this.pending.clear();
  }
  reconnect() {
    clearTimeout(this.retryTimer);
    const changed=this.phase!=='reconnecting';
    this.status('reconnecting');
    if(changed) this.game.emit('toast','Mất kết nối. Đang kết nối lại; nhân vật online tạm dừng nhận lệnh.');
    this.retryTimer=setTimeout(async()=>{try {await this.join();} catch {if(this.phase!=='signed-out') this.reconnect();}},Math.min(15000,500*2**Math.min(this.retry++,5)));
  }
  disconnect() {
    clearTimeout(this.retryTimer);clearInterval(this.inputTimer);
    const ws=this.socket;this.socket=null;ws?.close();this.rejectPending();
    this.game.keys.clear();this.game.analog=null;this.game.target=null;
  }
  async authenticate(mode,username,password) {
    this.changingIdentity=true;
    try {
      const state=await this.http(`auth/${mode}`,{username,password});
      this.disconnect();this.apply(state);this.managed=true;this.status('connecting');
      try {await this.openSocket();} catch {this.reconnect();}
    } finally {this.changingIdentity=false;}
  }
  async logout() {
    this.changingIdentity=true;
    try {
      await this.http('auth/logout',{});
      this.disconnect();this.account=null;this.persistence=null;this.status('connecting');
      try {await this.join();} catch {if(this.phase!=='signed-out') this.reconnect();}
    } finally {this.changingIdentity=false;}
  }
  rpc(type,data) {
    if(!this.online || this.socket?.readyState!==WebSocket.OPEN) return Promise.reject(Error('Đang mất kết nối với máy chủ.'));
    const id=++this.sequence;
    return new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>{this.pending.delete(id);reject(Error('Chưa nhận được xác nhận. Kiểm tra trạng thái trước khi thử lại.'));},12000);
      this.pending.set(id,{resolve,reject,timeout});
      this.socket.send(JSON.stringify({type,...data,id}));
    });
  }
  async send(action,data={}) {
    try {await this.rpc('action',{...data,action});} catch(error) {this.game.emit('toast',error.message);}
  }
  tick() {
    if(!this.online || this.socket?.readyState!==WebSocket.OPEN) return;
    if(performance.now()-this.lastMessage>8000) {this.disconnect();this.reconnect();return;}
    if(this.socket.bufferedAmount>8192) return;
    if([...this.game.keys].some(k=>MOVEMENT_KEYS.has(k))) this.game.target=null;
    const target=this.game.paused?null:this.game.target;
    this.socket.send(JSON.stringify({type:'input',keys:this.game.paused?[]:[...this.game.keys],analog:this.game.paused?null:this.game.analog,target,cancel:!target}));
  }
  renderState() {
    // 50 ms interpolation smooths display only; combat always uses server positions.
    if(!this.online || !this.previous) return this.game;
    const t=Math.min(1,Math.max(0,(performance.now()-this.game.snapshotAt)/50));
    const blend=(current,previous)=>{
      if(!previous || Math.hypot(current.x-previous.x,current.y-previous.y)>80) return current;
      return {...current,x:previous.x+(current.x-previous.x)*t,y:previous.y+(current.y-previous.y)*t};
    };
    const oldEnemies=new Map(this.previous.enemies.map(e=>[e.id,e]));
    const oldPlayers=new Map(this.previous.players.map(p=>[p.id,p]));
    const view=Object.create(this.game);
    view.p=blend(this.game.p,this.previous.player);
    view.enemies=this.game.enemies.map(e=>blend(e,oldEnemies.get(e.id)));
    view.others=(this.game.others || []).map(p=>blend(p,oldPlayers.get(p.id)));
    return view;
  }
}
