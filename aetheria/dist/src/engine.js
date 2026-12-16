import { HOME, homeBlocked, homePortal } from './home.js';
import { GEAR, normalizeGear, gearDefense } from './equipment.js';
import { ATTRIBUTES, normalizeAttributes, attributeBonus } from './attributes.js';
import { SAW_ORBIT, updateSawOrbit } from './saw-orbit.js';
import { PETS, normalizePets, updatePet } from './pets.js';
import { WEAPONS, equippedWeapon, weaponId, ownedWeapons, normalizeEquipment, attackDamage, WORLD_UNITS_PER_METRE } from './weapons.js';
import { updateCompanion, updateHealer, updateSamuraiAlly, updateSpearAlly, updateDemonAlly } from './companion.js';
import { WORLD, NPCS, OGRE_CAMP, SAMURAI_ARENA, ARENA, arenaBlocked, blocked, makeEnemies } from './world.js';
import { makeGuards, updateGuards } from './guards.js';
export const dayKey = (now = Date.now()) => Math.floor((now + 7 * 3600000) / 86400000);
export const SHOP = Object.freeze({
  potion5: { npc: 'alchemist', price: 65, name: '5 bình máu' },
  mana: { npc: 'alchemist', price: 12, name: 'Bình mana' },
  mana5: { npc: 'alchemist', price: 55, name: '5 bình mana' },
  armor1: { npc: 'smith', price: 120, name: 'Giáp da', armor: 1 },
  armor2: { npc: 'smith', price: 320, name: 'Giáp xích', armor: 2 },
  armor3: { npc: 'smith', price: 700, name: 'Giáp thép', armor: 3 }
});
export const SKILLS = Object.freeze({
  whirl: { name: 'Lốc kiếm', key: '1', icon: '✧', mp: 18, cooldown: 5, damage: 36, radius: 115, color: '#ffe598', duration: .65 },
  flame: { name: 'Hỏa long', key: '3', icon: '♨', mp: 16, cooldown: 4, damage: 42, radius: 85, color: '#ff9361', duration: .9 },
  frost: { name: 'Băng liên', key: '4', icon: '❄', mp: 20, cooldown: 7, damage: 28, radius: 130, color: '#92efff', duration: 1.1 },
  thunder: { name: 'Thiên lôi', key: '5', icon: 'ϟ', mp: 24, cooldown: 8, damage: 58, radius: 80, color: '#c9a1ff', duration: .95 },
  nova: { name: 'Tinh tú bộc phá', key: '6', icon: '✺', mp: 40, cooldown: 16, damage: 76, radius: 180, color: '#ffb5ed', duration: 1.3 },
  radiance: { name: 'Hào quang đỏ vàng', key: '7', icon: '☭', mp: 30, cooldown: 12, damage: 52, radius: 10 * WORLD_UNITS_PER_METRE, color: '#ffd65c', duration: 1.6, weapon: 'hammerSickle' },
  tramKich: { name: 'Trảm kích', key: '9', icon: '⚡', mp: 22, cooldown: 3, damage: 68, radius: 340, color: '#ff8cc8', duration: .45, weapon: 'sakuraKatana', selfCast: true },
  hellSlash: { name: 'Hỏa Ngục Liên Trảm', key: '0', icon: '🔥', mp: 24, cooldown: 3.5, damage: 95, radius: 220, color: '#ff5a1f', duration: .75, weapon: 'infernoBlade', selfCast: true },
  meteorRain: { name: 'Thiên Hỏa Giáng Thế', key: 'f', icon: '☄', mp: 35, cooldown: 6, damage: 145, radius: 260, color: '#ff9d2e', duration: 1.15, weapon: 'infernoBlade', selfCast: true },
  orbitSaw:{name:'Vòng cưa hộ thể',key:'8',icon:'⚙',mp:28,cooldown:14,damage:18,radius:85,color:'#cce7e3',duration:6,selfCast:true},
});
export const SAVE_KEY = 'aetheria-save-v1';
export function freshPlayer() {
  return {
    name: 'Lữ khách',
    scene:'world',
    attributes:{attack:0,defense:0,mana:0,health:0},
    statPoints:0,
    x: WORLD.spawn.x,
    y: WORLD.spawn.y,
    map: 'world',
    level: 1,
    xp: 0,
    gold: 1000,
    hp: 120,
    mp: 60,
    potions: 5,
    mpPotions: 0,
    armor: 0,
    gift: false,
    daily: { day: 0, streak: 0 },
    kills: 0,
    quest: 0,
    facing: 1,
    weapon: 'unarmed',
    gear:[],equippedGear:{armor:null,helmet:null,cape:null,boots:null},
    companion: false,
    healer: false,
    samuraiAlly: false,
    spearAlly: false,
    demonAlly: false,
    skillLevels: {},
    pets: [],
    pet: null,
    horse: false,
    mounted: false,
    weapons: ['sword']
  };
}
export function maxHp(p) {
  return 100 + p.level * 20 + attributeBonus(p,'health')*10 + (p.horse===true && p.mounted===true?80:0);
}
export function moveSpeed(p) { return p.horse===true && p.mounted===true?210:140; }
export function maxMp(p) {
  return (50 + p.level * 10 + attributeBonus(p,'mana')*10) * (p.demonAlly ? 10 : 1);
}
export function nextXp(p) {
  return p.level * 100;
}
export function readSave(storage) {
  try {
    const s = JSON.parse(storage.getItem(SAVE_KEY));
    if (!s || s.version !== 1) return freshPlayer();
    const p = freshPlayer();
    for (const k of ['level', 'xp', 'gold', 'potions', 'mpPotions', 'kills', 'quest']) if (Number.isFinite(s.player[k])) p[k] = Math.max(0, Math.floor(s.player[k]));
    p.level = Math.min(99, Math.max(1, p.level));
    Object.assign(p,normalizeAttributes({...s.player,level:p.level}));
    p.quest = Math.min(3, p.quest);
    p.armor = Math.min(3, Math.max(0, Math.floor(Number(s.player.armor)) || 0));
    p.gift = s.player.gift === true;
    const d = s.player.daily;
    if (d && Number.isFinite(d.day) && Number.isFinite(d.streak)) p.daily = { day: Math.max(0, Math.floor(d.day)), streak: Math.min(7, Math.max(0, Math.floor(d.streak))) };
    p.companion = s.player.companion === true;
    p.healer = s.player.healer === true;
    p.samuraiAlly = s.player.samuraiAlly === true;
    p.spearAlly = s.player.spearAlly === true;
    p.demonAlly = s.player.demonAlly === true;
    const sl = s.player.skillLevels;
    if (sl && typeof sl === 'object' && !Array.isArray(sl)) {
      for (const k of Object.keys(SKILLS)) if (Number.isFinite(sl[k])) p.skillLevels[k] = Math.min(20, Math.max(0, Math.floor(sl[k])));
    }
    p.horse = s.player.horse === true;
    p.mounted = p.horse && s.player.mounted === true;
    Object.assign(p, normalizeEquipment(s.player),normalizePets(s.player),normalizeGear(s.player));
    p.scene=s.player.scene==='home'?'home':'world';
    if(p.scene==='home') Object.assign(p,HOME.spawn);
    p.name = String(s.player.name || p.name).slice(0, 20);
    if (Number.isFinite(s.player.x) && Number.isFinite(s.player.y) && !(p.scene==='home'?homeBlocked(s.player.x,s.player.y):blocked(s.player.x,s.player.y))) {
      p.x = s.player.x;
      p.y = s.player.y;
    }
    p.hp = maxHp(p);
    p.mp = maxMp(p);
    return p;
  } catch {
    return freshPlayer();
  }
}
export class Game {
  constructor(player = freshPlayer(), events = () => {}) {
    this.p = player;
    Object.assign(player,normalizeAttributes(player),normalizeGear(player));
    this.events = events;
    this.enemies = makeEnemies();
    this.effects = [];
    this.vfx = [];
    this.keys = new Set();
    this.target = null;
    this.combatTargetId = null;
    this.cool = {
      attack: 0,
      whirl: 0,
      dash: 0,
      potion: 0,
      mana: 0,
      ...Object.fromEntries(Object.keys(SKILLS).map(key => [key, 0]))
    };
    this.time = 0;
    this.worldStarted = performance.now();
    this.worldTime = 0;
    this.orbitSaws=null;
    this.attackAnim = 0;
    this.invulnerable = 0;
    this.walking = false;
    this.paused = false;
    this.weaponCombo = 0;
    this.devCheats = false;
    Object.assign(this.p,normalizePets(this.p));
    this.petCooldown=0;
    this.petFollower=this.p.pet?{kind:this.p.pet,x:player.x,y:player.y,facing:player.facing || 1,cooldown:0}:null;
    this.guards = makeGuards();
    this.healer = player.healer ? {x:player.x, y:player.y, facing:player.facing || 1, cooldown:0} : null;
    this.companion = player.companion ? {x:player.x, y:player.y, facing:player.facing || 1, cooldown:0} : null;
    this.samuraiAlly = player.samuraiAlly ? {x:player.x, y:player.y, facing:player.facing || 1, cooldown:0} : null;
    this.spearAlly = player.spearAlly ? {x:player.x, y:player.y, facing:player.facing || 1, cooldown:0} : null;
    this.demonAlly = player.demonAlly ? {x:player.x, y:player.y, facing:player.facing || 1, cooldown:0} : null;
  }
  allocateStat(key) {
    if(!Object.hasOwn(ATTRIBUTES,key) || this.p.statPoints<1) return false;
    this.p.attributes[key]++;this.p.statPoints--;
    return true;
  }
  dismissCompanions() {
    this.p.companion=false;this.p.healer=false;this.p.samuraiAlly=false;this.p.spearAlly=false;this.p.demonAlly=false;
    this.p.mp=Math.min(maxMp(this.p),this.p.mp);
    this.companion=null;this.healer=null;this.samuraiAlly=null;this.spearAlly=null;this.demonAlly=null;
    if(this.companions) this.companions=this.companions.filter(ally=>!ally.own);
  }
  setDevCheats(enabled) {
    this.devCheats=enabled===true;
    this.emit('toast',this.devCheats?'DEV: Đã bật vàng và mana vô hạn.':'DEV: Đã tắt vàng và mana vô hạn.');
  }
  canSpendGold(amount) { return this.devCheats || this.p.gold>=amount; }
  spendGold(amount) {
    if(!this.canSpendGold(amount)) return false;
    if(!this.devCheats) this.p.gold-=amount;
    return true;
  }
  emit(type, text) {
    this.events(type, text);
  }
  save(storage) {
    try {
      storage.setItem(SAVE_KEY, JSON.stringify({
        version: 1,
        player: this.p
      }));
      return true;
    } catch {
      this.emit('log', 'Không thể lưu trên trình duyệt này.');
      return false;
    }
  }
  gainXp(amount) {
    const p = this.p;
    p.xp += amount;
    while (p.xp >= nextXp(p)) {
      p.xp -= nextXp(p);
      p.level++;
      p.statPoints+=10;
      p.hp = maxHp(p);
      p.mp = maxMp(p);
      this.emit('toast', `Lên cấp ${p.level}! +10 điểm chỉ số! Sinh lực và năng lượng đã hồi phục.`);
      this.effects.push({
        x: p.x,
        y: p.y - 35,
        text: 'LÊN CẤP!',
        color: '#ffe697',
        life: 2
      });
    }
  }
  combatTarget() {
    if(this.p.scene==='home') return null;
    return this.enemies.find(e=>e.id===this.combatTargetId && !e.dead && e.hp>0 && Math.hypot(e.x-this.p.x,e.y-this.p.y)<=600) || null;
  }
  selectTarget(id) {
    if(id===null) {this.combatTargetId=null;return true;}
    const enemy=this.enemies.find(e=>e.id===id && !e.dead && e.hp>0 && Math.hypot(e.x-this.p.x,e.y-this.p.y)<=600);
    if(!enemy) return false;
    this.combatTargetId=id;return true;
  }
  cycleTarget() {
    const enemies=this.enemies.filter(e=>!e.dead && e.hp>0 && Math.hypot(e.x-this.p.x,e.y-this.p.y)<=400)
      .sort((a,b)=>Math.hypot(a.x-this.p.x,a.y-this.p.y)-Math.hypot(b.x-this.p.x,b.y-this.p.y));
    if(!enemies.length) {this.combatTargetId=null;return;}
    const index=enemies.findIndex(e=>e.id===this.combatTargetId);
    this.selectTarget(enemies[(index+1)%enemies.length].id);
  }
  action(type, options={}) {
    if (this.paused) return;
    const p = this.p;
    if(p.scene==='home' && !['potion','mana'].includes(type)) return;
    if (type === 'potion') {
      if (this.cool.potion > 0) return;
      if (p.potions <= 0) return this.emit('toast', 'Hết bình máu. Hãy ghé nhà buôn Orin.');
      if (p.hp >= maxHp(p)) return this.emit('toast', 'Sinh lực đã đầy.');
      p.potions--;
      p.hp = Math.min(maxHp(p), p.hp + 80);
      this.cool.potion = 1;
      this.emit('log', 'Đã uống bình máu: +80 sinh lực.');
      return;
    }
    if (type === 'mana') {
      if (this.cool.mana > 0) return;
      if (p.mpPotions <= 0) return this.emit('toast', 'Hết bình mana. Hãy ghé nhà giả kim Mira.');
      if (p.mp >= maxMp(p)) return this.emit('toast', 'Năng lượng đã đầy.');
      p.mpPotions--;
      p.mp = Math.min(maxMp(p), p.mp + 60);
      this.cool.mana = 1;
      this.emit('log', 'Đã uống bình mana: +60 năng lượng.');
      return;
    }
    if (type === 'dash') {
      if (!p.demonAlly && this.cool.dash > 0) return;
      if (!this.devCheats && p.mp < 10) return this.emit('toast', 'Cần 10 năng lượng để lướt.');
      if(!this.devCheats) p.mp -= 10;
      if (!p.demonAlly) this.cool.dash = 3;
      let dx = (this.keys.has('d') || this.keys.has('arrowright') ? 1 : 0) - (this.keys.has('a') || this.keys.has('arrowleft') ? 1 : 0),
        dy = (this.keys.has('s') || this.keys.has('arrowdown') ? 1 : 0) - (this.keys.has('w') || this.keys.has('arrowup') ? 1 : 0);
      if (!dx && !dy && this.analog) { dx = this.analog.x; dy = this.analog.y; }
      if (!dx && !dy) dx = p.facing;
      const n = Math.hypot(dx, dy);
      for (let i = 0; i < 20; i++) {
        const x = p.x + dx / n * 6,
          y = p.y + dy / n * 6;
        if (!this.isBlocked(x, y)) {
          p.x = x;
          p.y = y;
        }
      }
      this.effects.push({
        x: p.x,
        y: p.y,
        text: 'LƯỚT',
        color: '#a5ecf0',
        life: .6
      });
      return;
    }
    const weapon=equippedWeapon(p);
    const skill = Object.hasOwn(SKILLS, type) ? SKILLS[type] : null;
    if (type !== 'attack' && !skill) return;
    if (skill?.weapon && weaponId(p)!==skill.weapon) return this.emit('toast', `Trang bị ${WEAPONS[skill.weapon].name} để dùng ${skill.name}.`);
    if (!p.demonAlly && this.cool[type] > 0) return;
    if (skill && !this.devCheats && p.mp < skill.mp) return this.emit('toast', `Cần ${skill.mp} MP để dùng ${skill.name}.`);
    let locked=null;
    if (type==='attack' && (!Object.hasOwn(options,'targetId') || options.targetId==null)) {
      const near = this.enemies.filter(e=>!e.dead && e.hp>0 && Math.hypot(e.x-p.x,e.y-p.y)<=Math.max(weapon.range, 200))
        .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
      if (near) { this.combatTargetId=near.id; if(near.x!==p.x) p.facing=near.x>p.x?1:-1; }
    }
    // Explicit target requests are checked against server-owned enemies. Legacy
    // clients without this field keep their existing untargeted casts.
    if(Object.hasOwn(options,'targetId') && options.targetId!=null && (skill || type==='attack') && !skill?.selfCast) {
      locked=this.enemies.find(e=>e.id===options.targetId && !e.dead && e.hp>0);
      if(!locked) return this.emit('toast','Chọn mục tiêu sống bằng chuột hoặc Tab trước khi dùng kỹ năng.');
      const range=skill?(type==='flame'?230:type==='thunder'?240:skill.radius):weapon.range;
      if(Math.hypot(locked.x-p.x,locked.y-p.y)>range) return this.emit('toast','Mục tiêu ngoài tầm. Hãy đến gần hơn.');
      if((['flame','thunder'].includes(type) || (!skill && ['ranged','shotgun'].includes(weapon.style))) && !this.clearShot(p,locked)) return this.emit('toast','Mục tiêu bị vật cản che khuất.');
      this.combatTargetId=locked.id;
      if(locked.x!==p.x) p.facing=locked.x>p.x?1:-1;
    }
    const center = { x: p.x, y: p.y };
    if (type === 'flame') center.x += p.facing * 90;
    if (type === 'thunder') {
      const target = this.enemies.filter(e => !e.dead && Math.hypot(e.x - p.x, e.y - p.y) <= 240)
        .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      center.x = target ? target.x : p.x + p.facing * 140;
      center.y = target ? target.y : p.y;
    }
    if(locked && ['flame','thunder'].includes(type)) {center.x=locked.x;center.y=locked.y;}
    const aim=locked?Math.atan2(locked.y-p.y,locked.x-p.x):p.facing>0?0:Math.PI;
    const skillLv = skill ? (p.skillLevels?.[type] || 0) : 0;
    if (skill) {
      if(!this.devCheats) p.mp -= skill.mp;
      if(!p.demonAlly) this.cool[type]=skill.cooldown;
      if(type==='orbitSaw') {
        this.orbitSaws={x:p.x,y:p.y,elapsed:0,damage:skill.damage+p.level*2+skillLv*12+weapon.skillBonus+attributeBonus(p,'attack'),hits:new Map()};
        this.emit('sound','attack');return;
      }
      this.vfx.push({ type, x: center.x, y: center.y, facing: p.facing, aim,
        radius: skill.radius, start: this.time, duration: skill.duration });
    } else {
      this.cool.attack = weapon.cooldown;
      this.weaponCombo++;
    }
    this.attackAnim = type === 'whirl' ? .45 : Math.min(.25, weapon.cooldown);
    this.whirling = type === 'whirl';
    this.emit('sound', 'attack');
    let candidates=this.enemies.filter(e=>!e.dead && Math.hypot(e.x-center.x,e.y-center.y)<=(skill?skill.radius:weapon.range));
    if (type==='tramKich') {
      const ca=Math.cos(aim), sa=Math.sin(aim);
      candidates=candidates.filter(e=>{
        const dx=e.x-p.x, dy=e.y-p.y, proj=dx*ca+dy*sa, perp=Math.abs(-dx*sa+dy*ca);
        return proj>=-16 && proj<=skill.radius && perp<=48;
      });
    }
    candidates.sort((a,b)=>Math.hypot(a.x-center.x,a.y-center.y)-Math.hypot(b.x-center.x,b.y-center.y));
    if(locked && !skill) candidates.sort((a,b)=>(a.id===locked.id?-1:b.id===locked.id?1:0));
    if(!skill) {
      if(weapon.style==='shotgun') candidates=candidates.filter(e=>{
        const a=Math.atan2(e.y-p.y,e.x-p.x)-aim;
        return Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<=weapon.spread && this.clearShot(p,e);
      });
      if(weapon.style==='ranged') candidates=candidates.filter(e=>this.clearShot(p,e));
      if(weapon.style==='pierce') candidates=candidates.filter(e=>(e.x-p.x)*p.facing>=0 && Math.abs(e.y-p.y)<=23);
      candidates=candidates.slice(0,weapon.targets);
      const target=candidates[0];
      this.vfx.push({type:'weapon',weapon:weaponId(p),x:p.x,y:p.y,facing:p.facing,
        tx:target?target.x:p.x+p.facing*weapon.range,ty:target?target.y:p.y,aim:weapon.style==='shotgun'?aim:undefined,
        start:this.time,duration:Math.min(.4,weapon.cooldown),radius:weapon.range});
    }
    let hits = 0;
    for (const e of candidates) {
      hits++;
      const critical=!skill && weapon.kind==='dagger' && this.weaponCombo%3===0;
      const damage=skill ? skill.damage+p.level*4+skillLv*12+weapon.skillBonus+attributeBonus(p,'attack') : Math.max(1,Math.round(attackDamage(p)*(critical?2:1)*(weapon.style==='shotgun'?1-.5*Math.hypot(e.x-p.x,e.y-p.y)/weapon.range:1)));
      const actualDamage=Math.min(Math.max(0,e.hp),damage);
      e.hp -= damage;
      e.hit = .2;
      if (type === 'frost') e.slow = 3;
      if (!skill && weapon.kind==='hammer') e.stun=.6;
      if (!skill && weapon.kind==='hammerSickle') p.hp=Math.min(maxHp(p),p.hp+actualDamage*.15);
      this.effects.push({
        x: e.x,
        y: e.y - 30,
        text: `${damage}${critical?'!':''}`,
        color: skill ? skill.color : weapon.color,
        life: .8
      });
      if (e.hp <= 0) this.rewardKill(e);
    }
    if (!hits && skill) this.emit('log', `${skill.name}: không có mục tiêu trong tầm.`);
  }
  rewardKill(e) {
    if(e.dead) return;
    const p=this.p;
    e.dead = e.type === 'samurai' ? 240 : e.boss ? 180 : e.raider ? 45 : 12;
    const gold = e.type === 'samurai' ? 1200 : e.boss ? 500 : e.type === 'oni' ? 35 : e.type === 'kitsune' ? 28 : e.type === 'slime' ? 8 : 18;
    const xp = e.type === 'samurai' ? 3000 : e.boss ? 1200 : e.type === 'oni' ? 90 : e.type === 'kitsune' ? 70 : e.type === 'slime' ? 24 : 45;
    p.gold += gold;
    this.gainXp(xp);
    if (e.type === 'slime' && p.quest === 1) p.kills++;
    const label = e.type === 'oni' ? 'Quỷ Oni' : e.type === 'kitsune' ? 'Hồ ly' : e.type === 'slime' ? 'Slime xanh' : 'Sói rừng';
    if (e.boss) this.emit('toast', `Bạn đã hạ ${e.name}! +${gold} vàng · +${xp} EXP`);
    else this.emit('log', `Hạ ${label} · +${gold} vàng`);
    if (p.quest === 1 && p.kills === 5) this.emit('toast', 'Đã hạ đủ 5 Slime! Trở về gặp Elara.');
  }
  hireCompanion() {
    const npc=NPCS.find(n=>n.id==='mercenary');
    if(Math.hypot(this.p.x-npc.x,this.p.y-npc.y)>=80) {this.emit('toast','Đến gần Bình để thuê đồng đội.');return false;}
    if(this.p.companion) {this.emit('toast','Bình đã là đồng đội của bạn.');return false;}
    if(!this.spendGold(100)) {this.emit('toast','Cần 100 vàng để thuê Bình.');return false;}
    this.p.companion=true;
    this.companion={x:npc.x,y:npc.y,facing:1,cooldown:0};
    this.emit('toast','Đã thuê Bình! Đồng đội sẽ đi theo và tự bắn quái.');
    return true;
  }
  buyPet(id) {
    if(typeof id!=='string' || !Object.hasOwn(PETS,id)) return false;
    const npc=NPCS.find(n=>n.id==='petkeeper');
    if(Math.hypot(this.p.x-npc.x,this.p.y-npc.y)>=80) {this.emit('toast','Đến gặp An ở góc đông nam làng để mua thú cưng.');return false;}
    if(this.p.pets.includes(id)) {this.emit('toast','Bạn đã sở hữu thú cưng này.');return false;}
    if(!this.spendGold(PETS[id].price)) {this.emit('toast',`Cần ${PETS[id].price} vàng.`);return false;}
    this.p.pets.push(id);this.emit('toast',`Đã mua ${PETS[id].name}! Mở túi đồ B để trang bị.`);return true;
  }
  equipPet(id) {
    if(id!==null && (typeof id!=='string' || !this.p.pets.includes(id) || !Object.hasOwn(PETS,id))) return false;
    if(this.p.pet===id) return true;
    this.p.pet=id;
    this.petFollower=id?{kind:id,x:this.p.x,y:this.p.y,facing:this.p.facing,cooldown:0}:null;
    this.petCooldown=Math.max(this.petCooldown,4);
    this.emit('toast',id?`${PETS[id].name} đang đồng hành.`:'Đã cất thú cưng vào kho.');return true;
  }
  rentHorse() {
    const npc=NPCS.find(n=>n.id==='stable');
    if(Math.hypot(this.p.x-npc.x,this.p.y-npc.y)>=80) {this.emit('toast','Đến gần người giữ ngựa để thuê.');return false;}
    if(this.p.horse) {this.emit('toast','Bạn đã thuê ngựa. Nhấn H để lên/xuống ngựa.');return false;}
    if(!this.spendGold(200)) {this.emit('toast','Cần 200 vàng để thuê ngựa.');return false;}
    this.p.horse=true;this.toggleMount();
    this.emit('toast','Đã thuê ngựa! Khi cưỡi: +80 máu tối đa, +50% tốc độ. H để lên/xuống.');
    return true;
  }
  toggleMount() {
    if(!this.p.horse) {this.emit('toast','Hãy thuê ngựa tại chuồng ngựa phía tây làng.');return false;}
    const fraction=Math.max(0,Math.min(1,this.p.hp/maxHp(this.p)));
    this.p.mounted=!this.p.mounted;
    // Preserve health percentage so repeated mounting cannot heal the player.
    this.p.hp=fraction*maxHp(this.p);
    this.emit('toast',this.p.mounted?'Đã lên ngựa.':'Đã xuống ngựa.');
    return true;
  }
  hireHealer() {
    const npc=NPCS.find(n=>n.id==='healer');
    if(Math.hypot(this.p.x-npc.x,this.p.y-npc.y)>=80) {this.emit('toast','Đến gần Linh để thuê người hồi máu.');return false;}
    if(this.p.healer) {this.emit('toast','Linh đã là đồng đội của bạn.');return false;}
    if(!this.spendGold(100)) {this.emit('toast','Cần 100 vàng để thuê Linh.');return false;}
    this.p.healer=true;
    this.healer={x:npc.x,y:npc.y,facing:1,cooldown:0};
    this.emit('toast','Đã thuê Linh! Cô ấy sẽ đi theo và tự hồi máu cho bạn.');
    return true;
  }
  hireSamurai() {
    const npc=NPCS.find(n=>n.id==='sakura_samurai');
    if(Math.hypot(this.p.x-npc.x,this.p.y-npc.y)>=80) {this.emit('toast','Đến gần Ayaka để nhận đồng hành.');return false;}
    if(this.p.samuraiAlly) {this.emit('toast','Ayaka đã là đồng đội của bạn.');return false;}
    this.p.samuraiAlly=true;
    this.samuraiAlly={x:npc.x,y:npc.y,facing:1,cooldown:0};
    this.emit('toast','Ayaka đã đồng hành cùng bạn! Cô ấy sẽ theo sau và chém quái.');
    return true;
  }
  toggleSpearAlly(follow = !this.p.spearAlly) {
    const npc = NPCS.find(n => n.id === 'pham_duc');
    if (Math.hypot(this.p.x - npc.x, this.p.y - npc.y) >= 80) { this.emit('toast', 'Đến gần Phạm Đức để tương tác.'); return false; }
    this.p.spearAlly = !!follow;
    this.spearAlly = this.p.spearAlly ? { x: npc.x, y: npc.y, facing: 1, cooldown: 0 } : null;
    this.emit('toast', this.p.spearAlly ? 'Phạm Đức đã đồng hành cùng bạn!' : 'Phạm Đức đã ở lại làng luyện tập.');
    return true;
  }
  nearNpc(id, label) {
    if (this.nearestNPC()?.id === id) return true;
    this.emit('toast', `Đến gần ${label} trước.`);
    return false;
  }
  buyGear(id) {
    if(!Object.hasOwn(GEAR,id) || !this.nearNpc('smith','Gorn')) return false;
    if(this.p.gear.includes(id)) {this.emit('toast','Bạn đã sở hữu món này.');return false;}
    if(!this.spendGold(GEAR[id].price)) {this.emit('toast',`Cần ${GEAR[id].price} vàng.`);return false;}
    this.p.gear.push(id);this.emit('toast',`Đã mua ${GEAR[id].name}. Trang bị trong kho đồ.`);return true;
  }
  equipGear(id,slot) {
    if(id===null) {if(!Object.hasOwn(this.p.equippedGear,slot)) return false;this.p.equippedGear[slot]=null;}
    else {if(!Object.hasOwn(GEAR,id) || !this.p.gear.includes(id)) return false;slot=GEAR[id].slot;this.p.equippedGear[slot]=id;}
    this.p.armor=GEAR[this.p.equippedGear.armor]?.tier || 0;return true;
  }
  buyItem(id) {
    if (typeof id !== 'string' || !Object.hasOwn(SHOP, id)) return false;
    const item = SHOP[id], p = this.p;
    if (!this.nearNpc(item.npc, item.npc === 'smith' ? 'Gorn' : 'Mira')) return false;
    if (item.armor) {
      if ((p.armor || 0) >= item.armor) {this.emit('toast', 'Bạn đã có giáp này hoặc tốt hơn.'); return false;}
      if (item.armor !== (p.armor || 0) + 1) {this.emit('toast', 'Hãy mua giáp theo thứ tự: da, xích, thép.'); return false;}
    }
    if (!this.spendGold(item.price)) {this.emit('toast', `Cần ${item.price} vàng để mua ${item.name}.`); return false;}
    if (id === 'potion5') p.potions += 5;
    else if (id === 'mana') p.mpPotions++;
    else if (id === 'mana5') p.mpPotions += 5;
    else {p.armor=item.armor;const id=['leather','chain','plate'][item.armor-1];if(!p.gear.includes(id))p.gear.push(id);p.equippedGear.armor=id;}
    this.emit('toast', `Đã mua ${item.name}.`);
    return true;
  }
  claimGift() {
    if (!this.nearNpc('gifter', 'Tom')) return false;
    const p = this.p;
    if (p.gift) {this.emit('toast', 'Bạn đã nhận quà tân thủ rồi.'); return false;}
    p.gift = true;
    p.gold += 50;
    p.potions += 3;
    p.mpPotions += 2;
    this.emit('toast', 'Tom tặng bạn quà tân thủ: 50 vàng, 3 bình máu, 2 bình mana!');
    return true;
  }
  claimDaily(now = Date.now()) {
    if (!this.nearNpc('daily', 'Sera')) return false;
    const p = this.p, today = dayKey(now);
    if (p.daily?.day === today) {this.emit('toast', 'Hôm nay bạn đã nhận thưởng. Hãy quay lại vào ngày mai.'); return false;}
    const streak = p.daily?.day === today - 1 ? p.daily.streak % 7 + 1 : 1;
    const gold = 30 + streak * 10 + (streak === 7 ? 100 : 0), potions = streak === 7 ? 3 : 1, mana = streak >= 3 ? (streak === 7 ? 3 : 1) : 0;
    p.daily = { day: today, streak };
    p.gold += gold;
    p.potions += potions;
    p.mpPotions += mana;
    this.emit('toast', `Thưởng ngày ${streak}/7: +${gold} vàng, +${potions} bình máu${mana ? `, +${mana} bình mana` : ''}.`);
    return true;
  }
  skillPoints() {
    const spent = Object.values(this.p.skillLevels || {}).reduce((s, n) => s + (Number(n) || 0), 0);
    return Math.max(0, (this.p.level - 1) * 2 - spent);
  }
  upgradeSkill(id) {
    if (typeof id !== 'string' || !Object.hasOwn(SKILLS, id)) return false;
    if (this.skillPoints() <= 0) { this.emit('toast', 'Không đủ điểm nâng cấp kỹ năng.'); return false; }
    this.p.skillLevels = { ...(this.p.skillLevels || {}) };
    this.p.skillLevels[id] = (this.p.skillLevels[id] || 0) + 1;
    this.emit('toast', `Đã nâng cấp ${SKILLS[id].name} lên cấp ${this.p.skillLevels[id]} (+12 sát thương)!`);
    return true;
  }
  claimShrineSword() {
    if (!this.nearNpc('sakura_shrine', 'Đền Anh Đào')) return false;
    const owned = ownedWeapons(this.p);
    if (owned.includes('sakuraKatana')) { this.emit('toast', 'Bạn đã nhận Anh Đào Thần Kiếm rồi.'); return false; }
    this.p.weapons = [...owned, 'sakuraKatana'];
    this.p.weapon = 'sakuraKatana';
    this.emit('toast', 'Đã nhận và trang bị Anh Đào Thần Kiếm! Mở khóa kỹ năng 9 — Trảm kích.');
    return true;
  }
  claimDemonSword() {
    if (!this.nearNpc('demon_queen', 'Kassy')) return false;
    const owned = ownedWeapons(this.p);
    if (owned.includes('infernoBlade')) { this.emit('toast', 'Bạn đã nhận Hỏa Ngục Thần Kiếm rồi.'); return false; }
    this.p.weapons = [...owned, 'infernoBlade'];
    this.p.weapon = 'infernoBlade';
    this.emit('toast', 'Kassy trao tặng Hỏa Ngục Thần Kiếm! Mở khóa phím 0 (Hỏa Ngục Liên Trảm) & phím F (Thiên Hỏa Giáng Thế).');
    return true;
  }
  toggleDemonAlly(follow = !this.p.demonAlly) {
    const npc = NPCS.find(n => n.id === 'demon_queen');
    if (Math.hypot(this.p.x - npc.x, this.p.y - npc.y) >= 85) { this.emit('toast', 'Đến gần Kassy để tương tác.'); return false; }
    this.p.demonAlly = !!follow;
    this.demonAlly = this.p.demonAlly ? { x: npc.x, y: npc.y, facing: 1, cooldown: 0 } : null;
    if (this.p.demonAlly) {
      this.p.mp = Math.min(maxMp(this.p), Math.max(this.p.mp * 10, maxMp(this.p)));
      for (const k of Object.keys(this.cool)) if (k !== 'attack') this.cool[k] = 0;
    } else {
      this.p.mp = Math.min(maxMp(this.p), this.p.mp);
    }
    this.emit('toast', this.p.demonAlly ? 'Kassy đã đồng hành! MP tối đa ×10 và kỹ năng không cần hồi chiêu.' : 'Kassy đã quay về điện Hỏa Ngục.');
    return true;
  }
  buyWeapon(id) {
    if (typeof id!=='string' || !Object.hasOwn(WEAPONS,id) || WEAPONS[id].price<=0) return false;
    if (this.nearestNPC()?.id!=='merchant') {this.emit('toast','Đến gần Orin để mua vũ khí.');return false;}
    const owned=ownedWeapons(this.p), weapon=WEAPONS[id];
    if (owned.includes(id)) {this.emit('toast','Bạn đã sở hữu vũ khí này.');return false;}
    if (!this.canSpendGold(weapon.price)) {this.emit('toast',`Cần ${weapon.price} vàng để mua ${weapon.name}.`);return false;}
    this.spendGold(weapon.price);
    this.p.weapons=[...owned,id];
    // Buying never changes the current weapon mid-attack.
    this.emit('toast',`Đã mua ${weapon.name}. Mở túi đồ để trang bị.`);
    return true;
  }
  equipWeapon(id) {
    if (typeof id!=='string' || !Object.hasOwn(WEAPONS,id) || (id!=='unarmed' && !ownedWeapons(this.p).includes(id))) return false;
    if (this.cool.attack>0 || this.attackAnim>0) {this.emit('toast','Chờ kết thúc đòn đánh trước khi đổi vũ khí.');return false;}
    const owned=ownedWeapons(this.p);
    this.p.weapon=id;
    this.p.weapons=owned;
    this.weaponCombo=0;
    this.emit('toast',`Đang dùng ${WEAPONS[id].name}.`);
    return true;
  }
  clearShot(from, to) {
    const distance=Math.hypot(to.x-from.x,to.y-from.y);
    for(let step=8;step<distance;step+=6) {
      if(this.isBlocked(from.x+(to.x-from.x)*step/distance,from.y+(to.y-from.y)*step/distance)) return false;
    }
    return true;
  }
  isBlocked(x,y) {return this.p.scene==='arena'?arenaBlocked(x,y):this.p.scene==='home'?homeBlocked(x,y):blocked(x,y);}
  pvpStrike(type, opponentGame) {
    if (this.p.scene !== 'arena' || opponentGame?.p.scene !== 'arena') return false;
    const p = this.p, op = opponentGame.p;
    const skill = Object.hasOwn(SKILLS, type) ? SKILLS[type] : null;
    if (type !== 'attack' && !skill) return false;
    const weapon = equippedWeapon(p);
    const range = skill ? skill.radius : weapon.range;
    const cx = type === 'flame' ? p.x + p.facing * 90 : p.x;
    const dist = Math.hypot(op.x - cx, op.y - p.y);
    if (dist > range + 16) return false;
    const raw = skill ? skill.damage + p.level * 4 + weapon.skillBonus + attributeBonus(p, 'attack') : attackDamage(p);
    const dmg = Math.max(2, Math.round(raw - (op.armor || 0) * 2 - attributeBonus(op, 'defense')));
    op.hp = Math.max(0, op.hp - dmg);
    const fx = { x: op.x, y: op.y - 32, text: `−${dmg}`, color: skill ? skill.color : '#ff9a85', life: .85 };
    this.effects.push(fx);
    opponentGame.effects.push({ ...fx });
    return true;
  }
  changeHome(enter) {
    if((this.p.scene==='home')===enter || homePortal(this.p)?.id!==(enter?'home-entry':'home-exit')) return false;
    if(enter && this.p.mounted) this.toggleMount();
    this.p.scene=enter?'home':'world';Object.assign(this.p,enter?HOME.spawn:HOME.outside);
    this.keys.clear();this.analog=null;this.target=null;this.combatTargetId=null;
    this.orbitSaws=null;this.vfx=[];this.effects=[];this.attackAnim=0;
    for(const ally of [this.companion,this.healer,this.samuraiAlly,this.petFollower]) if(ally) {ally.x=this.p.x;ally.y=this.p.y;ally.path=[];}
    this.emit('toast',enter?'Chào mừng về nhà!':'Bạn đã trở lại làng Ánh Dương.');return true;
  }
  nearestNPC() {
    const portal=homePortal(this.p);if(portal) return portal;
    if(this.p.scene==='home') return null;
    let best = null, bestD = 80;
    for (const n of NPCS) {
      const d = Math.hypot(n.x - this.p.x, n.y - this.p.y);
      if (d < bestD) {best = n; bestD = d;}
    }
    return best;
  }
  interact() {
    const npc = this.nearestNPC();
    if (npc) this.emit('npc', npc.id);else this.emit('toast', 'Đứng gần NPC rồi nhấn E.');
  }
  acceptQuest() {
    if (this.p.quest === 0) {
      this.p.quest = 1;
      this.p.kills = 0;
      this.emit('log', 'Nhận nhiệm vụ: hạ 5 Slime ở bờ đông.');
    } else if (this.p.quest === 1 && this.p.kills >= 5) {
      this.p.quest = 2;
      this.p.gold += 80;
      this.gainXp(120);
      this.emit('toast', 'Hoàn thành nhiệm vụ! +80 vàng · +120 EXP');
    }
  }
  update(dt, simulateEnemies = true) {
    this.worldTime = (performance.now()-this.worldStarted)/1000;
    if (this.paused) return;
    dt = Math.min(dt, .05);
    this.time += dt;
    this.vfx = this.vfx.filter(v => this.time - v.start < v.duration);
    const p = this.p;
    if(!this.combatTarget()) this.combatTargetId=null;
    for (const k of Object.keys(this.cool)) this.cool[k] = Math.max(0, this.cool[k] - dt);
    this.attackAnim = Math.max(0, this.attackAnim - dt);
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    if (p.mp < maxMp(p)) p.mp = Math.min(maxMp(p), p.mp + dt * 2.5);
    let dx = (this.keys.has('d') || this.keys.has('arrowright') ? 1 : 0) - (this.keys.has('a') || this.keys.has('arrowleft') ? 1 : 0),
      dy = (this.keys.has('s') || this.keys.has('arrowdown') ? 1 : 0) - (this.keys.has('w') || this.keys.has('arrowup') ? 1 : 0);
    if (!dx && !dy && this.analog) { dx = this.analog.x; dy = this.analog.y; }
    if (dx || dy) this.target = null;else if (this.target) {
      dx = this.target.x - p.x;
      dy = this.target.y - p.y;
      if (Math.hypot(dx, dy) < 5) {
        this.target = null;
        dx = dy = 0;
      }
    }
    this.walking = !!(dx || dy);
    if (this.walking) {
      const n = Math.hypot(dx, dy),
        step = moveSpeed(p) * dt * (this.analog && !this.keys.size && !this.target ? Math.min(1, n) : 1);
      if (dx) p.facing = dx > 0 ? 1 : -1;
      const x = p.x + dx / n * step,
        y = p.y + dy / n * step;
      if (!this.isBlocked(x, p.y)) p.x = x;
      if (!this.isBlocked(p.x, y)) p.y = y;
    }
    if(p.scene==='home') {this.effects=[];return;}
    updateSawOrbit(this,dt);
    updateCompanion(this,dt);
    updateHealer(this,dt,maxHp(p));
    updateSamuraiAlly(this,dt);
    updateSpearAlly(this,dt);
    updateDemonAlly(this,dt);
    updatePet(this,dt,maxHp(p),maxMp(p));
    if (simulateEnemies) {
      this.updateCombatAI(dt);
      updateGuards(this.guards, this.enemies, dt);
    }
    for (const f of this.effects) {
      f.life -= dt;
      f.y -= dt * 23;
    }
    this.effects = this.effects.filter(f => f.life > 0);
  }
  // The dragon only fights inside its cave, telegraphs a fire cone, then resets when nobody is near.
  bossPlan(e, dt, p, distance) {
    e.breathCd = Math.max(0, (e.breathCd || 0) - dt);
    e.fire = Math.max(0, (e.fire || 0) - dt);
    const engaged = p.y > 1200 && distance < 520 && p.hp > 0;
    if (!engaged) {
      e.breathWind = 0;
      e.hp = Math.min(e.maxHp, e.hp + 40 * dt);
      return { tx: e.homeX, ty: e.homeY };
    }
    if (e.breathWind > 0) {
      e.breathWind -= dt;
      if (e.breathWind <= 0) {
        e.fire = .7;
        const dx = p.x - e.x, dy = p.y - (e.y - 40);
        const diff = Math.abs(Math.atan2(dy, dx) - e.aim);
        if (Math.hypot(dx, dy) <= 340 && Math.min(diff, Math.PI * 2 - diff) < .32 && this.invulnerable <= 0) {
          const damage = Math.max(1, 38 - gearDefense(p) - attributeBonus(p,'defense'));
          p.hp -= damage;
          this.invulnerable = .45;
          this.effects.push({ x: p.x, y: p.y - 35, text: `−${damage}`, color: '#ffb36b', life: .9 });
          if (p.hp <= 0) this.defeatPlayer();
        }
      }
      return { tx: e.x, ty: e.y };
    }
    e.face = p.x >= e.x ? 1 : -1;
    if (e.breathCd <= 0 && distance < 340) {
      e.breathWind = 1.1;
      e.breathCd = 6.5;
      e.aim = Math.atan2(p.y - (e.y - 40), p.x - e.x);
      return { tx: e.x, ty: e.y };
    }
    return distance > 60 ? { tx: p.x, ty: p.y } : { tx: e.x, ty: e.y };
  }
  ogreImpact(e) {
    if(this.invulnerable>0 || Math.hypot(this.p.x-e.slamX,this.p.y-e.slamY)>125) return;
    const damage=Math.max(1,42-gearDefense(this.p)-attributeBonus(this.p,'defense'));
    this.p.hp-=damage;this.invulnerable=.45;
    this.effects.push({x:this.p.x,y:this.p.y-35,text:`−${damage}`,color:'#ffb36b',life:.9});
    if(this.p.hp<=0) this.defeatPlayer();
  }
  ogrePlan(e,dt,p,distance) {
    e.slamPulse=false;e.slamBurst=Math.max(0,(e.slamBurst || 0)-dt);e.slamCd=Math.max(0,(e.slamCd || 0)-dt);
    if(Math.hypot(p.x-OGRE_CAMP.x,p.y-OGRE_CAMP.y)>380 || distance>440) {
      e.returning=true;e.slamWind=0;e.slamCd=Math.max(e.slamCd,2);e.hp=Math.min(e.maxHp,e.hp+30*dt);
      return {tx:e.homeX,ty:e.homeY};
    }
    e.returning=false;e.face=p.x>=e.x?1:-1;
    if(e.slamWind>0) {
      e.slamWind=Math.max(0,e.slamWind-dt);
      if(e.slamWind===0) {e.slamBurst=.65;e.slamPulse=true;this.ogreImpact(e);}
      return {tx:e.x,ty:e.y};
    }
    if(e.slamCd<=0 && distance<190) {
      e.slamWind=1.2;e.slamCd=7;e.slamX=e.x;e.slamY=e.y;
      return {tx:e.x,ty:e.y};
    }
    return distance>50?{tx:p.x,ty:p.y}:{tx:e.x,ty:e.y};
  }
  defeatPlayer() {
    this.dismissCompanions();
    const p = this.p;
    p.hp = maxHp(p);
    p.x = WORLD.spawn.x;
    p.y = WORLD.spawn.y;
    p.gold = Math.max(0, p.gold - 10);
    this.target = null;
    this.orbitSaws=null;
    this.emit('toast', 'Bạn đã được cứu về làng. Mất tối đa 10 vàng.');
  }
  samuraiPlan(e, dt, p, distance) {
    e.slashCd = Math.max(0, (e.slashCd || 0) - dt);
    e.slashBurst = Math.max(0, (e.slashBurst || 0) - dt);
    e.dashCd = Math.max(0, (e.dashCd || 0) - dt);
    const engaged = Math.hypot(p.x-SAMURAI_ARENA.x,p.y-SAMURAI_ARENA.y)<SAMURAI_ARENA.radius && Math.hypot(e.x-e.homeX,e.y-e.homeY)<420 && distance<480 && p.hp>0;
    if (!engaged) {
      e.slashWind = 0;e.slashBurst=0;e.dashCd=Math.max(e.dashCd,1);
      e.hp = Math.min(e.maxHp, e.hp + 60 * dt);
      return { tx: e.homeX, ty: e.homeY };
    }
    e.face = p.x >= e.x ? 1 : -1;
    if (e.slashWind > 0) {
      e.slashWind -= dt;
      if (e.slashWind <= 0) {
        e.slashBurst = .6;
        if (distance <= 180 && this.invulnerable <= 0) {
          const damage = Math.max(1, 50 - gearDefense(p) - attributeBonus(p, 'defense'));
          p.hp -= damage;
          this.invulnerable = .45;
          this.effects.push({ x: p.x, y: p.y - 35, text: `−${damage}`, color: '#58f0e6', life: .9 });
          if (p.hp <= 0) this.defeatPlayer();
        }
      }
      return { tx: e.x, ty: e.y };
    }
    if (e.slashCd <= 0 && distance < 175) {
      e.slashWind = 1.0;
      e.slashCd = 5.0;
      return { tx: e.x, ty: e.y };
    }
    if (e.dashCd <= 0 && distance > 120 && distance < 340) {
      e.dashCd = 4.2;
      const k = 110 / distance;
      const nx = e.x + (p.x - e.x) * k, ny = e.y + (p.y - e.y) * k;
      if (!blocked(nx, ny)) { e.x = nx; e.y = ny; }
    }
    return distance > 55 ? { tx: p.x, ty: p.y } : { tx: e.x, ty: e.y };
  }
  updateCombatAI(dt, enemies = this.enemies) {
    if(this.p.scene==='home') return;
    const p = this.p;
    for (const e of enemies) {
      e.hit = Math.max(0, e.hit - dt);
      e.slow = Math.max(0, (e.slow || 0) - dt);
      e.stun = Math.max(0, (e.stun || 0) - dt);
      if (e.dead) {
        e.dead -= dt;
        if (e.dead <= 0) {
          e.dead = 0;
          e.hp = e.maxHp;
          e.guardKill = false;
          e.slamWind=0;e.slamBurst=0;e.slamPulse=false;e.slamCd=3;
          e.breathWind = 0;
          e.fire = 0;
          e.breathCd = 4;
          e.slow = 0;
          e.stun = 0;
          e.x = e.homeX;
          e.y = e.homeY;
        }
        continue;
      }
      if (e.boss) e.stun = 0;
      if(e.stun>0) continue;
      const distance = Math.hypot(e.x - p.x, e.y - p.y);
      let tx = e.homeX + Math.sin(this.time * .5 + e.phase) * 35,
        ty = e.homeY + Math.cos(this.time * .4 + e.phase) * 30;
      if (e.raider) {
        tx = 500 + Math.sin(this.time * .5 + e.phase) * 40;
        ty = 520 + Math.cos(this.time * .4 + e.phase) * 30;
      }
      if (distance < 175 && (p.x > 875 || e.raider)) {
        tx = p.x;
        ty = p.y;
      }
      if (e.boss) ({tx,ty}=e.type==='ogre'?this.ogrePlan(e,dt,p,distance):e.type==='samurai'?this.samuraiPlan(e,dt,p,distance):this.bossPlan(e,dt,p,distance));
      const d = Math.hypot(tx - e.x, ty - e.y);
      if (d > 20) {
        const speed = (e.type==='samurai'?64:e.type==='ogre'?58:e.type === 'dragon' ? 52 : e.type === 'kitsune' ? 72 : e.type === 'oni' ? 56 : e.type === 'wolf' ? 65 : 38) * (e.slow > 0 ? .4 : 1);
        const nx = e.x + (tx - e.x) / d * dt * speed,
          ny = e.y + (ty - e.y) / d * dt * speed;
        if (!blocked(nx, ny)) {
          e.x = nx;
          e.y = ny;
        }
      }
      e.attackTimer -= dt;
      if(e.type==='ogre' && (e.slamWind>0 || e.slamPulse || e.returning)) continue;
      if (distance < (e.reach || 31) && e.attackTimer <= 0 && this.invulnerable <= 0) {
        const damage = Math.max(1, (e.type==='samurai'?42:e.type==='ogre'?22:e.type === 'dragon' ? 30 : e.type === 'oni' ? 24 : e.type === 'kitsune' ? 20 : e.type === 'wolf' ? 14 : 8) - gearDefense(p) - attributeBonus(p,'defense'));
        p.hp -= damage;
        e.attackTimer = 1.2;
        this.invulnerable = .45;
        this.effects.push({
          x: p.x,
          y: p.y - 35,
          text: `−${damage}`,
          color: '#ff9a85',
          life: .8
        });
        if (p.hp <= 0) this.defeatPlayer();
      }
    }
  }
}
