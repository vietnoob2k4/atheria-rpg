import {MAPS,mapAt} from './maps.js';
import { HOME } from './home.js';
import { drawGearIcon, drawHudPortrait } from './hero-art.js';
import { GEAR, GEAR_SLOTS, gearDefense } from './equipment.js';
import { inventoryView, drawPortrait, statIcon } from './profile-ui.js';
import { ATTRIBUTES, attributeBonus } from './attributes.js';
import { PETS } from './pets.js';
import { drawPet } from './pet-art.js';
import { WORLD, OGRE_CAMP, NPCS, WAYPOINTS } from './world.js';
import { controlKey, pressControl, MOVEMENT_KEYS } from './controls.js';
import { WEAPONS, equippedWeapon, weaponId, ownedWeapons, attackDamage } from './weapons.js';
import { drawWeapon } from './weapon-art.js';
import { Network } from './network.js';
import { Game, readSave, maxHp, maxMp, nextXp, SKILLS, SHOP, dayKey } from './engine.js';
import { daylight, worldSeconds } from './daylight.js';
import { Renderer } from './render.js';
import { npcPortraitHtml } from './npc-portraits.js';
const $ = id => document.getElementById(id),
  modal = $('modal'),
  modalContent = $('modal-content');
let content = modalContent;
let portraitKey='';
let npcDrawer=false, renderingShop=false, activeShopId=null;
const SHOP_NPCS={merchant:{name:"Orin",intro:"Vũ khí cho mọi phong cách chiến đấu."},smith:{name:"Gorn",intro:"Mũ, giáp, áo choàng và giày cho hành trình của bạn."},alchemist:{name:"Mira",intro:"Chuẩn bị bình máu và mana trước khi lên đường."},petkeeper:{name:"An",intro:"Tìm một người bạn nhỏ cùng khám phá thế giới."},stable:{name:"Dũng",intro:"Thuê ngựa và chuẩn bị cho những chuyến đi xa."}};
let activeScreen = 'lobby', profileTab = 'character', embeddedProfile = false;
function showScreen(name) {
  resetStick();
  document.body.classList.toggle('playing',name==='world');
  document.body.classList.toggle('in-lobby',name==='lobby');
  $('utility-menu').hidden=true;$('utility-toggle').setAttribute('aria-expanded','false');
  $('chat-drawer').hidden=true;
  activeScreen = name; heldAttack = false; game.keys.clear(); game.analog = null; game.target = null;
  game.paused = name !== 'world' || modal.open;
  for (const id of ['lobby','world','status','shop']) $(id+'-screen').hidden = id !== name;
  document.querySelectorAll('[data-screen]').forEach(b => b.classList.toggle('selected',b.dataset.screen === name));
  if(name !== 'shop') {$('shop-content').replaceChildren();activeShopId=null;}
  if(name === 'status') panel(profileTab);
  if(name !== 'status') $('profile-content').replaceChildren();
  if(network.online) network.tick();
  window.dispatchEvent(new Event('resize'));
}

let storage;
try {
  storage = window.localStorage;
} catch {
  storage = {
    getItem: () => null,
    setItem: () => {
      throw Error('unavailable');
    }
  };
}
let toastTimer,
  sound = false,
  audio;
function log(text) {
  const line = document.createElement('div');
  line.textContent = `[${new Date().toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit'
  })}] ${text}`;
  $('chat-log').append(line);
  while ($('chat-log').children.length > 50) $('chat-log').firstChild.remove();
  $('chat-log').scrollTop = 100000;
  $('message-ticker').textContent=[...$('chat-log').children].slice(-6).map(line=>line.textContent).join('     ✦     ');
}
function toast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 3400);
}
function tone() {
  if (!sound) return;
  try {
    audio ??= new AudioContext();
    const o = audio.createOscillator(),
      g = audio.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(320, audio.currentTime);
    o.frequency.exponentialRampToValueAtTime(100, audio.currentTime + .1);
    g.gain.setValueAtTime(.05, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .12);
    o.connect(g);
    g.connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + .13);
  } catch {}
}
let duelTimer;
function showDuelBanner(raw) {
  let info;
  try { info = JSON.parse(raw); } catch { return; }
  const box = $('duel-banner');
  $('duel-text').textContent = `⚔ ${info.fromName} muốn thách đấu với bạn!`;
  box.hidden = false;
  clearTimeout(duelTimer);
  duelTimer = setTimeout(() => { box.hidden = true; }, 15000);
  $('duel-accept').onclick = () => {
    clearTimeout(duelTimer);
    box.hidden = true;
    network.send('duel-respond', { fromId: info.fromId, accept: true });
  };
  $('duel-decline').onclick = () => {
    clearTimeout(duelTimer);
    box.hidden = true;
    network.send('duel-respond', { fromId: info.fromId, accept: false });
  };
}
const game = new Game(readSave(storage), (type, text) => {
  if (type === 'duel-invite') showDuelBanner(text);
  if (type === 'toast') {
    toast(text);
    log(text);
  }
  if (type === 'log') log(text);
  if (type === 'npc') npcPanel(text);
  if (type === 'waypoint') waypointPanel();
  if (type === 'sound') tone();
});
game.dismissCompanions();
// Build the expanded hotbar from the same definitions used by the server.
const skillsBar = document.querySelector('.skills');
const SKILL_ICON_IDX = { whirl:0, flame:1, frost:2, thunder:3, nova:4, radiance:5, orbitSaw:6, tramKich:7, hellSlash:8, meteorRain:9, infernoNova:10 };
for (const [id, skill] of Object.entries(SKILLS)) {
  let button = document.querySelector(`[data-action="${id}"]`);
  const iconHtml = Object.hasOwn(SKILL_ICON_IDX, id) ? `<span class="skill-icon-img" style="--i:${SKILL_ICON_IDX[id]}"></span>` : skill.icon;
  if (!button) {
    button = document.createElement('button');
    button.className = `skill ${id}`;
    button.dataset.action = id;
    button.innerHTML = `<kbd>${skill.key}</kbd>${iconHtml}<small>${skill.name}</small><span class="skill-cost">${skill.mp} MP</span><i id="cool-${id}"></i>`;
    skillsBar.insertBefore(button, document.querySelector('[data-action="potion"]'));
  } else {
    button.innerHTML = `<kbd>${skill.key}</kbd>${iconHtml}<small>${skill.name}</small><span class="skill-cost">${skill.mp} MP</span><i id="cool-${id}"></i>`;
  }
  button.title = `${skill.name} · ${skill.mp} MP · Hồi ${skill.cooldown}s${skill.weapon ? ' · Cặp búa liềm · Bán kính 10m' : ''}`;
  button.setAttribute('aria-label', `${button.title} · Phím ${skill.key}`);
}
$('viewport').appendChild(skillsBar);
function positionMessageBanner() {
  if(activeScreen!=='world') return;
  const viewport=$('viewport').getBoundingClientRect();
  const hero=document.querySelector('.hero-card').getBoundingClientRect();
  const map=document.querySelector('.map-card').getBoundingClientRect();
  const banner=$('message-banner');
  const left=hero.right-viewport.left+10;
  const right=map.left-viewport.left-10;
  banner.style.left=`${left}px`;
  banner.style.right=`${Math.max(0,viewport.width-right)}px`;
  banner.style.top=`${Math.max(hero.top,map.top)-viewport.top+18}px`;
  banner.style.width=`${Math.max(0,right-left)}px`;
}
const bannerLayout=new ResizeObserver(()=>requestAnimationFrame(positionMessageBanner));
for(const element of [$('viewport'),document.querySelector('.hero-card'),document.querySelector('.map-card')]) bannerLayout.observe(element);
window.addEventListener('resize',()=>requestAnimationFrame(positionMessageBanner));

$('chat-drawer').appendChild(document.querySelector('.chat'));
$('utility-toggle').onclick=()=>{
  const menu=$('utility-menu');menu.hidden=!menu.hidden;
  $('utility-toggle').setAttribute('aria-expanded',String(!menu.hidden));
};
$('utility-chat').onclick=()=>{
  $('chat-drawer').hidden=false;$('utility-menu').hidden=true;
  $('utility-toggle').setAttribute('aria-expanded','false');$('chat-input').focus();
};
$('close-chat').onclick=()=>{$('chat-drawer').hidden=true;$('chat-input').blur();};
document.querySelectorAll('[data-utility]').forEach(button=>button.onclick=()=>{
  $('utility-menu').hidden=true;$('utility-toggle').setAttribute('aria-expanded','false');
  $(button.dataset.utility).click();
});

const primaryAttack=document.querySelector('[data-action="attack"]');
primaryAttack.innerHTML='<kbd>SPACE / E</kbd><span class="action-icon">⚔</span><small>Tấn công</small>';
const ringPositions=[[1,5],[2,5],[1,4],[2,4],[3,3],[4,3],[1,3],[2,3],[3,2],[4,2],[1,2],[2,2],[3,1],[4,1],[1,1],[2,1]];
[...skillsBar.children].filter(b=>b!==primaryAttack).forEach((b,i)=>{
  if(!ringPositions[i]) return;
  const [row,col]=ringPositions[i];b.style.gridRow=row;b.style.gridColumn=col;
});
const renderer = new Renderer($('game'), $('minimap'));
const network = new Network(game, (online, connection) => {
  const labels = {local:'● Chơi đơn · Lưu trên thiết bị', connecting:'◌ Đang kết nối', reconnecting:'◌ Mất mạng · Đang kết nối lại', 'signed-out':'○ Cần đăng nhập lại'};
  document.querySelector('.server').textContent = online ? `● ${connection.room?.mode==='solo'?'Phòng đơn':'Phòng online'} · ${connection.account ? 'Đã đăng nhập' : 'Chơi khách'}` : labels[connection.phase];
  document.querySelector('[data-chat=local]').textContent = connection.managed ? 'Trò chuyện phòng' : 'Trò chuyện cục bộ';
  $('account-button').textContent = connection.account ? 'Tài khoản' : 'Đăng nhập';
  $('save-status').textContent = connection.persistence?.error ? 'Chưa lưu được lên DB · đang thử lại' : connection.account ? 'Nhân vật được lưu trên DB online' : connection.managed ? 'Chơi khách · chưa lưu lên DB' : 'Lưu trên trình duyệt';
  if (online) log(connection.account ? 'Đã kết nối thời gian thực. Nhân vật được tự lưu vào database online.' : 'Đã vào phòng thời gian thực ở chế độ khách. Đăng nhập để lưu nhân vật lên DB.');
});
const localAction = game.action.bind(game),
  localQuest = game.acceptQuest.bind(game),
  localSave = game.save.bind(game);
let nextAutoAttack=0, heldAttack=false;
game.action = type => {
  if(type==='attack' && !game.paused && game.nearestNPC() && !game.combatTarget()) return game.interact();
  if(game.paused || (type==='attack' && performance.now()<nextAutoAttack)) return;
  const skill = Object.hasOwn(SKILLS, type) ? SKILLS[type] : null;
  let target=game.combatTarget();
  const lockRange = skill ? Math.max(skill.radius || 0, type==='flame'?230:type==='thunder'?240:260) : Math.max(equippedWeapon(game.p).range, 260);
  if(!target || Math.hypot(target.x-game.p.x,target.y-game.p.y)>lockRange) {
    const near=game.enemies.filter(e=>!e.dead && e.hp>0 && !(e.type==='kassyBoss' && (game.p.kassyDefeated || game.p.level<40 || game.p.y<2680)) && Math.hypot(e.x-game.p.x,e.y-game.p.y)<=lockRange)
      .sort((a,b)=>Math.hypot(a.x-game.p.x,a.y-game.p.y)-Math.hypot(b.x-game.p.x,b.y-game.p.y))[0];
    if(near) { game.selectTarget(near.id); target=near; }
  }
  if(skill && !skill.selfCast && type!=='tramKich' && !target) return toast('Không có quái nào trong tầm.');
  const data=((Object.hasOwn(SKILLS,type) && !SKILLS[type].selfCast && target) || (type==='attack' && target))?{targetId:target.id}:{};
  if(type==='attack') nextAutoAttack=performance.now()+equippedWeapon(game.p).cooldown*1000;
  return network.managed?network.send(type,data):localAction(type,data);
};
game.acceptQuest = () => network.managed ? network.send('quest') : localQuest();
game.save = store => network.managed ? true : localSave(store);
let checkingSession=true;
network.connect().finally(()=>{checkingSession=false;updateLobbySession();});
function accountPanel(mode='login') {
  if (network.account) {
    open(`<div class="eyebrow">TÀI KHOẢN ONLINE</div><h2>Hiệp sĩ của bạn</h2><p id="account-name"></p><p>Nhân vật được lưu trên database online. Đăng nhập cùng tài khoản để tiếp tục; mỗi tài khoản điều khiển một nhân vật tại một thời điểm.</p><p id="account-save"></p><div class="auth-actions"><button class="primary" id="open-room">Xem phòng online</button><button class="primary" id="logout-account">Lưu và đăng xuất</button></div><details class="password-settings"><summary>Đổi mật khẩu</summary><form id="password-form"><label for="current-password">Mật khẩu hiện tại</label><input id="current-password" type="password" autocomplete="current-password" minlength="10" maxlength="128" required><label for="new-password">Mật khẩu mới</label><input id="new-password" type="password" autocomplete="new-password" minlength="10" maxlength="128" required><label for="confirm-password">Nhập lại mật khẩu mới</label><input id="confirm-password" type="password" autocomplete="new-password" minlength="10" maxlength="128" required><button class="primary" id="change-password">Lưu mật khẩu mới</button><p id="password-message" role="status"></p></form></details><p id="auth-message" role="status"></p>`);
    $('account-name').textContent = `Tài khoản: ${network.account.username}`;
    $('account-save').textContent = network.persistence?.error?'Chưa lưu được dữ liệu — máy chủ đang thử lại.':network.persistence?.savedAt ? `Lưu gần nhất: ${new Date(network.persistence.savedAt).toLocaleTimeString('vi-VN')}` : 'Tự lưu mỗi 5 giây và sau thao tác trong game.';
    $('open-room').onclick=roomPanel;
    $('password-form').onsubmit=async event=>{
      event.preventDefault();
      if($('new-password').value!==$('confirm-password').value) {$('password-message').textContent='Mật khẩu nhập lại chưa khớp.';return;}
      const form=$('password-form'),message=$('password-message'),submit=$('change-password');
      submit.disabled=true;message.textContent='Đang đổi mật khẩu…';
      try {
        await network.http('auth/password',{currentPassword:$('current-password').value,newPassword:$('new-password').value});
        form.reset();message.textContent='Đã đổi mật khẩu. Lần đăng nhập sau hãy dùng mật khẩu mới.';
      } catch(error) {message.textContent=error.message;}
      finally {submit.disabled=false;}
    };
    $('logout-account').onclick = async () => {
      $('logout-account').disabled = true;
      try { await network.logout(); close(); toast('Đã lưu và đăng xuất. Bạn đang ở chế độ khách.'); }
      catch(error) { if($('auth-message')) {$('auth-message').textContent=error.message;$('logout-account').disabled=false;} }
    };
    return;
  }
  const register=mode==='register',ready=network.config?.persistent;
  open(`<div class="auth-scene"><section class="auth-legend"><div class="game-crest" aria-label="Biểu tượng Aetheria"><img src="assets/aetheria-crest.svg" alt="Huy hiệu hiệp sĩ Aetheria"></div><div class="auth-wordmark">AETHERIA</div><div class="auth-subtitle">KỶ NGUYÊN HIỆP SĨ</div><div class="legend-caption"><span>THUNG LŨNG ĐANG CHỜ BẠN</span><h2>Mỗi huyền thoại<br>bắt đầu từ một bước chân.</h2></div></section><section class="auth-card"><div class="eyebrow">AETHERIA · TÀI KHOẢN ONLINE</div><h2>${register?'Tạo hiệp sĩ mới':'Đăng nhập vào thế giới'}</h2><div class="auth-tabs"><button id="auth-login" class="${register?'':'selected'}">Đăng nhập</button><button id="auth-register" class="${register?'selected':''}">Tạo tài khoản</button></div><p>${register?'Tài khoản mới bắt đầu với nhân vật mới. Nhân vật chơi khách không chuyển sang tài khoản.':'Tiếp tục hành trình với nhân vật và hành trang đã lưu của bạn.'}</p><form id="auth-form"><label for="auth-user">Tên tài khoản</label><input id="auth-user" name="username" autocomplete="username" placeholder="3–24 chữ, số hoặc dấu gạch dưới" pattern="[A-Za-z0-9_]{3,24}" minlength="3" maxlength="24" required autocapitalize="none" spellcheck="false"><label for="auth-password">Mật khẩu (ít nhất 10 ký tự)</label><input id="auth-password" name="password" type="password" autocomplete="${register?'new-password':'current-password'}" minlength="10" maxlength="128" required>${register?'<label for="auth-confirm">Nhập lại mật khẩu</label><input id="auth-confirm" type="password" autocomplete="new-password" minlength="10" maxlength="128" required>':''}<button class="primary auth-submit" type="submit" ${ready?'':'disabled'}>${register?'Tạo tài khoản và vào game':'Đăng nhập và vào game'}</button><p id="auth-message" role="status"></p></form><button class="text-button" id="play-guest">${network.managed?'Tiếp tục chơi khách (không lưu DB)':'Tiếp tục chơi đơn'}</button></section></div>`);
  modal.classList.add('auth-modal');
  $('auth-login').onclick=()=>accountPanel('login');$('auth-register').onclick=()=>accountPanel('register');
  $('play-guest').onclick=()=>{close();chooseRoom();};
  if (!ready) $('auth-message').textContent = network.managed?'Đăng nhập tạm thời chưa khả dụng. Bạn vẫn có thể khám phá bằng chế độ khách.':'Bạn đang chơi đơn. Kết nối máy chủ game để sử dụng tài khoản online.';
  $('auth-form').onsubmit = async event => {
    event.preventDefault();
    if (!ready) return;
    if(register && $('auth-password').value!==$('auth-confirm').value) {$('auth-message').textContent='Mật khẩu nhập lại chưa khớp.';return;}
    const button=$('auth-form').querySelector('button');button.disabled=true;
    $('auth-message').textContent='Đang kết nối tài khoản…';
    try {
      await network.authenticate(register?'register':'login',$('auth-user').value.trim(),$('auth-password').value);
      close();chooseRoom();toast(register?'Đã tạo tài khoản. Nhân vật sẽ được lưu online.':'Đã tải nhân vật từ database online.');
    } catch(error) {
      if($('auth-message')) {$('auth-password').value='';$('auth-message').textContent=error.message;button.disabled=false;}
    }
  };
}
function updateRoomPanel() {
  if(!$('room-players')) return;
  $('room-state').textContent=network.online?`Đã kết nối thời gian thực · ${network.room?.mode==='solo'?'Phòng đơn': 'Phòng online'} · ${network.room?.online || 1}/${network.room?.capacity || 20} người trong phòng`:network.managed?'Đang kết nối lại với máy chủ…':'Chưa kết nối máy chủ online.';
  const list=$('room-players');list.replaceChildren();
  if(network.online) for(const p of [{...game.p,self:true},...(game.others || [])]) {
    const row=document.createElement('li');row.textContent=`${p.self?'● Bạn: ':''}${p.name} · Cấp ${p.level}`;list.append(row);
  }
}
function chooseRoom() {
  open(`<div class="eyebrow">CHỌN CHẾ ĐỘ CHƠI</div><h2>Hành trình của bạn</h2><div class="room-mode-grid"><button class="room-mode-card" data-room-mode="solo"><span>⌂</span><strong>Phòng đơn</strong><small>Khám phá và làm nhiệm vụ một mình. Quái và boss riêng.</small></button><button class="room-mode-card" data-room-mode="online" ${!network.managed?'disabled':''}><span>⚔</span><strong>Phòng online</strong><small>Gặp người chơi khác, phối hợp đánh boss và cùng nhận thưởng khi ở gần.</small></button></div><p>Nhân vật, hành trang và tiến độ nhiệm vụ được giữ khi đổi phòng.</p><p id="mode-message" role="status">${!network.managed?'Chế độ online cần máy chủ game đang chạy.':''}</p>`);
  content.querySelectorAll('[data-room-mode]').forEach(button=>button.onclick=async()=>{
    const buttons=[...content.querySelectorAll('[data-room-mode]')];buttons.forEach(b=>b.disabled=true);
    $('mode-message').textContent='Đang vào phòng…';
    try {await network.changeRoom(button.dataset.roomMode);close();showScreen('world');sync();}
    catch(error){$('mode-message').textContent=error.message;buttons.forEach(b=>b.disabled=b.dataset.roomMode==='online'&&!network.managed);}
  });
}
function roomPanel() {
  const internet=!!network.config?.publicUrl;
  open(`<div class="eyebrow">CHƠI CÙNG BẠN BÈ</div><h2>${network.room?.mode==='solo'?'Phòng đơn':'Phòng online'} · ${internet?'Internet':'Wi-Fi/LAN'}</h2><button class="primary" id="change-room-mode">Đổi phòng đơn / online</button><p id="room-state" role="status"></p><p>${network.room?.mode==='solo'?'Bạn đang ở phòng riêng. Đổi sang phòng online để gặp người chơi khác và cùng đánh boss.':internet?'Mọi người có thể dùng các mạng khác nhau; chỉ cần Internet và cùng địa chỉ bên dưới.':'Mọi người dùng cùng Wi-Fi/LAN và mở cùng địa chỉ bên dưới.'} Mỗi người đăng ký một tài khoản riêng để lưu nhân vật.</p><label for="room-link">Link vào phòng</label><select id="room-link" aria-label="Địa chỉ phòng online"></select><div class="auth-actions"><button class="primary" id="copy-room">Sao chép link</button><button class="primary" id="room-account">${network.account?'Quản lý tài khoản':'Đăng nhập / Tạo tài khoản'}</button></div><p id="room-message" role="status"></p><ul class="room-players" id="room-players"></ul>${internet?'<p><a class="primary" href="/download/client.zip" download>Tải bản chơi online · Windows / Ubuntu</a></p><p>Bản tải về dùng cùng server này. Không cần cài database hoặc mở cổng router.</p>':'<p>Máy chủ phải tiếp tục chạy. Nếu máy khác không mở được link, kiểm tra cùng mạng, tường lửa và chế độ cách ly thiết bị Wi-Fi.</p>'}`);
  $('change-room-mode').onclick=chooseRoom;
  const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const links=network.managed?[...new Set([...(internet?[network.config.publicUrl]:local?[]:[location.origin]),...(network.config?.lanUrls || [])])]:[];
  for(const link of links) {const option=document.createElement('option');option.value=link;option.textContent=link;$('room-link').append(option);}
  if(!links.length) {$('copy-room').disabled=true;$('room-message').textContent='Trên máy chủ, chạy run-lan.sh (Ubuntu) hoặc run-lan.bat (Windows) để xem địa chỉ LAN.';}
  $('copy-room').onclick=async()=>{
    try {
      if(!navigator.clipboard?.writeText) throw Error();
      await navigator.clipboard.writeText($('room-link').value);$('room-message').textContent=internet?'Đã sao chép. Bạn bè ở mạng khác có thể mở link này.':'Đã sao chép. Gửi link này cho bạn bè cùng mạng.';
    } catch { $('room-message').textContent=`Sao chép địa chỉ này: ${$('room-link').value}`; }
  };
  $('room-account').onclick=()=>accountPanel();updateRoomPanel();
}
$('room-button').onclick=roomPanel;
$('mount-button').onclick=()=>{if(network.managed) network.send('mount');else {game.toggleMount();game.save(storage);}sync();};
$('unlock-target').onclick=()=>{game.selectTarget(null);sync();};
$('account-button').onclick = accountPanel;
async function friendsPanel() {
  if (!network.account) {
    open(`<div class="eyebrow">CỘNG ĐỒNG · BẠN BÈ</div><h2>Danh sách bạn bè</h2><p>Đăng nhập tài khoản online để kết bạn, xem trạng thái trực tuyến và gửi lời mời kết bạn.</p><button class="primary" id="friends-login">Đăng nhập ngay</button>`);
    $('friends-login').onclick = accountPanel;
    return;
  }
  open(`<div class="eyebrow">CỘNG ĐỒNG · BẠN BÈ</div><h2>Danh sách bạn bè</h2><form id="friend-form" class="auth-actions" style="margin-bottom:12px"><input id="friend-user" placeholder="Tên tài khoản muốn kết bạn" pattern="[A-Za-z0-9_]{3,24}" minlength="3" maxlength="24" required><button class="primary" type="submit">Gửi lời mời</button></form><p id="friend-msg" role="status"></p><div id="friend-lists"><p>Đang tải danh sách…</p></div>`);
  const load = async () => {
    try {
      const data = await network.http('friends');
      const row = (f, btns) => `<div class="item" style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span>${f.online ? '●' : '○'} <b class="friend-name"></b></span><span style="display:flex;gap:6px">${btns}</span></div>`;
      const parts = [];
      if (data.incoming.length) parts.push(`<h3>Lời mời đến (${data.incoming.length})</h3>` + data.incoming.map(f => row(f, `<button class="primary" data-accept="${f.id}">Chấp nhận</button><button data-decline="${f.id}">Từ chối</button>`)).join(''));
      parts.push(`<h3>Bạn bè (${data.friends.length})</h3>` + (data.friends.length ? data.friends.map(f => row(f, `<button data-remove="${f.id}">Xóa</button>`)).join('') : '<p>Chưa có bạn bè nào.</p>'));
      if (data.outgoing.length) parts.push(`<h3>Đã gửi lời mời (${data.outgoing.length})</h3>` + data.outgoing.map(f => row(f, `<button data-remove="${f.id}">Hủy</button>`)).join(''));
      $('friend-lists').innerHTML = parts.join('');
      const names = [...data.incoming, ...data.friends, ...data.outgoing];
      $('friend-lists').querySelectorAll('.friend-name').forEach((el, i) => { el.textContent = names[i].username; });
      $('friend-lists').querySelectorAll('[data-accept]').forEach(b => b.onclick = async () => { await network.http('friends/respond', { id: b.dataset.accept, accept: true }); load(); });
      $('friend-lists').querySelectorAll('[data-decline]').forEach(b => b.onclick = async () => { await network.http('friends/respond', { id: b.dataset.decline, accept: false }); load(); });
      $('friend-lists').querySelectorAll('[data-remove]').forEach(b => b.onclick = async () => { await network.http('friends/remove', { id: b.dataset.remove }); load(); });
    } catch (e) {
      $('friend-lists').innerHTML = '';
      $('friend-msg').textContent = e.message;
    }
  };
  $('friend-form').onsubmit = async e => {
    e.preventDefault();
    $('friend-msg').textContent = '';
    try {
      const res = await network.http('friends/request', { username: $('friend-user').value.trim() });
      $('friend-user').value = '';
      $('friend-msg').textContent = res.status === 'accepted' ? `Đã trở thành bạn bè với ${res.username}.` : `Đã gửi lời mời tới ${res.username}.`;
      load();
    } catch (err) { $('friend-msg').textContent = err.message; }
  };
  load();
}
$('friends-button').onclick = friendsPanel;
function open(html) {
  if(renderingShop) {content=$('shop-content');content.innerHTML=html;return;}
  if(embeddedProfile) { embeddedProfile = false; content = $('profile-content'); content.innerHTML = html; return; }
  resetStick();
  content = modalContent;
  if(modal.open && modal.classList.contains('npc-drawer')!==npcDrawer) modal.close();
  modal.classList.remove('arsenal-modal','auth-modal','npc-drawer');
  modal.classList.toggle('npc-drawer',npcDrawer);
  heldAttack=false;
  game.paused = true;
  game.keys.clear(); game.analog = null;
  content.innerHTML = html;
  if (!modal.open) {if(npcDrawer) modal.show();else modal.showModal();}
}
function close() {
  modal.close();
  if(activeScreen==='shop') showScreen('world');
  game.paused = activeScreen !== 'world';
  game.keys.clear();
  game.save(storage);
  sync();
  if(activeScreen === 'status') panel(profileTab);
}
$('close-modal').onclick = close;
modal.addEventListener('cancel', e => {
  e.preventDefault();
  close();
});
modal.addEventListener('click', e => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
  }
});
const goldLabel=()=>game.devCheats?'∞':String(game.p.gold);
async function toggleDevCheats() {
  if(network.managed) {
    if(!network.config?.devCheats) return toast('Máy chủ này không bật chế độ phát triển.');
    await network.send('dev-cheats');
  } else {
    const local=location.protocol==='file:' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
    if(!local) return toast('Phím tắt này chỉ dùng trong bản phát triển.');
    game.setDevCheats(!game.devCheats);
  }
  sync();
  if(modal.open && content.querySelector('.weapon-grid')) {
    if(content.querySelector('#rest')) npcPanel('merchant');else panel('inventory');
  }
}
window.addEventListener('keydown',event=>{
  if(!event.ctrlKey || !event.shiftKey || event.altKey || event.metaKey || event.code!=='KeyC') return;
  if(event.target.matches('input,textarea,[contenteditable="true"]')) return;
  event.preventDefault();event.stopImmediatePropagation();
  if(!event.repeat) toggleDevCheats();
},true);
function weaponCard(id,shop=false) {
  const w=WEAPONS[id],owned=ownedWeapons(game.p).includes(id),equipped=weaponId(game.p)===id;
  const button=equipped ? '<button class="primary" disabled>Đang trang bị</button>' : owned ? `<button class="primary" data-weapon-equip="${id}">Trang bị</button>` : shop ? `<button class="primary" data-weapon-buy="${id}" ${!game.canSpendGold(w.price)?'disabled':''}>Mua · ${w.price} vàng</button>` : `<button class="primary" data-weapon-find="${id}">Mua ở Orin · ${w.price} vàng</button>`;
  return `<article class="item weapon-item ${equipped?'equipped':''}"><canvas class="weapon-art" data-weapon-art="${id}" width="100" height="82" aria-label="${w.name}"></canvas><div class="weapon-category">${equipped?'ĐANG CẦM':owned?'ĐÃ SỞ HỮU':'CHƯA SỞ HỮU'}</div><h3>${w.name}</h3><div class="weapon-numbers">${w.damage}+${w.scaling}/cấp sát thương · ${w.cooldown}s/đòn · Tầm ${w.range}</div><p>${w.strength}</p>${button}</article>`;
}
function bindWeapons(refresh) {
  modal.classList.add('arsenal-modal');
  content.querySelectorAll('[data-weapon-art]').forEach(canvas=>{
    const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
    drawWeapon(c,canvas.dataset.weaponArt,26,58);
  });
  content.querySelectorAll('[data-weapon-equip],[data-weapon-buy]').forEach(button=>button.onclick=async()=>{
    button.disabled=true;
    const buy=!!button.dataset.weaponBuy,id=button.dataset.weaponBuy || button.dataset.weaponEquip;
    if(network.managed) await network.send(buy?'buy-weapon':'equip-weapon',{weapon:id});
    else {if(buy) game.buyWeapon(id);else game.equipWeapon(id);game.save(storage);}
    refresh();sync();
  });
  content.querySelectorAll('[data-weapon-find]').forEach(button=>button.onclick=()=>navigate(280,620,'Đến gặp Orin để mua vũ khí.'));
}
function petSection(shop=false) {
 const ids=shop?Object.keys(PETS):(game.p.pets || []);
 return `<section class="pet-section"><div class="eyebrow">THÚ CƯNG · 1 Ô TRANG BỊ</div><h2>${shop?'Bạn đồng hành của An':'Kho thú cưng'}</h2><p>Mua một lần, sở hữu lâu dài. Chọn một thú đi theo; dùng cùng được với Bình và Linh. Đổi thú có 4 giây chờ hỗ trợ.</p>${!ids.length?'<p>Bạn chưa có thú cưng. Đến gặp An ở góc đông nam làng để mua.</p>':''}<div class="items pet-grid">${ids.map(id=>{
  const spec=PETS[id],owned=game.p.pets.includes(id),equipped=game.p.pet===id;
  return `<div class="item pet-item ${equipped?'equipped':''}"><canvas class="pet-art" data-pet-art="${id}" width="96" height="72" aria-label="${spec.name}"></canvas><small>${spec.role}</small><h3>${spec.name}</h3><p>${spec.description}</p><p>${owned?'Đã sở hữu':`${spec.price} vàng`}</p>${shop?`<button class="primary" data-pet-buy="${id}" ${owned || !game.canSpendGold(spec.price)?'disabled':''}>${owned?'Đã sở hữu':`Mua · ${spec.price} vàng`}</button>`:`<button class="primary" data-pet-equip="${id}" ${equipped?'disabled':''}>${equipped?'Đang đồng hành':'Trang bị'}</button>`}</div>`;
 }).join('')}</div>${!shop && game.p.pet?'<button class="primary" id="unequip-pet">Cất thú cưng vào kho</button>':''}${!shop?'<button class="text-button" id="find-pet-shop">Đến cửa hàng thú cưng của An</button>':''}</section>`;
}
function bindPets(refresh) {
 content.querySelectorAll('[data-pet-art]').forEach(canvas=>{
  const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
  drawPet(c,{kind:canvas.dataset.petArt,x:42,y:58,facing:1},0,(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);});
 });
 const act=async(action,id)=>{
   if(network.managed) await network.send(action,{pet:id});
   else {if(action==='buy-pet') game.buyPet(id);else game.equipPet(id);game.save(storage);}
   refresh();sync();
 };
 content.querySelectorAll('[data-pet-buy]').forEach(button=>button.onclick=()=>act('buy-pet',button.dataset.petBuy));
 content.querySelectorAll('[data-pet-equip]').forEach(button=>button.onclick=()=>act('equip-pet',button.dataset.petEquip));
 if($('unequip-pet')) $('unequip-pet').onclick=()=>act('equip-pet',null);
 if($('find-pet-shop')) $('find-pet-shop').onclick=()=>navigate(680,740,'Đến gặp An để mua thú cưng.');
}

function shopPage(id) {
  if(!Object.hasOwn(SHOP_NPCS,id)) return;
  if(modal.open) modal.close();
  activeShopId=id;showScreen('shop');
  $('shop-page-name').textContent=`Cửa hàng của ${SHOP_NPCS[id].name}`;
  renderingShop=true;
  try {renderNpcPanel(id);} finally {renderingShop=false;}
}
$('leave-shop').onclick=()=>showScreen('world');
function decorateNpcDrawer(id) {
  if (renderingShop) return;
  const npcObj = NPCS.find(n => n.id === id);
  const stage = document.createElement('div');
  stage.className = 'npc-stage';
  const body = document.createElement('div');
  body.className = 'npc-body';
  while (content.firstChild) body.append(content.firstChild);
  const bust = document.createElement('div');
  bust.className = `npc-bust ${id === 'demon_queen' ? 'cutout' : 'framed'}`;
  bust.innerHTML = npcPortraitHtml(id);
  const plate = document.createElement('div');
  plate.className = 'npc-nameplate';
  plate.textContent = npcObj?.name || id;
  body.prepend(plate);
  stage.append(body, bust);
  content.append(stage);
}
function waypointPanel() {
  const unlocked = game.p.waypoints || ['village'];
  open(`<div class="eyebrow">ĐIỂM DỊCH CHUYỂN</div><h2>Mạng lưới Dịch chuyển Aetheria</h2><p>Chạm vào các Trụ Dịch Chuyển trên bản đồ để mở khóa, sau đó dịch chuyển nhanh giữa các vùng đất.</p><div class="items">${WAYPOINTS.map(w => {
    const ok = unlocked.includes(w.id);
    return `<div class="item"><b>${w.name}</b><button class="primary" data-wp="${w.id}" ${ok ? '' : 'disabled'}>${ok ? 'Dịch chuyển' : 'Chưa mở khóa'}</button></div>`;
  }).join('')}</div>`);
  content.querySelectorAll('[data-wp]').forEach(b => b.onclick = async () => {
    if (network.managed) await network.send('teleport', { id: b.dataset.wp });
    else { game.teleportTo(b.dataset.wp); game.save(storage); }
    close();
  });
}
function npcPanel(id) {
  if(id==='home-entry' || id==='home-exit' || id==='yuna-home-entry') {
    game.keys.clear();game.target=null;game.analog=null;
    if(network.managed) network.send(id==='yuna-home-entry'?'enter-yuna-home':id==='home-entry'?'enter-home':'exit-home');else {game.changeHome(id!=='home-exit',id==='yuna-home-entry'?'yuna':'player');game.save(storage);}
    sync();return;
  }
  if(activeScreen==='shop' && activeShopId===id) {shopPage(id);return;}
  npcDrawer=true;
  try {
    if(Object.hasOwn(SHOP_NPCS,id)) {
      const npc=SHOP_NPCS[id];
      open(`<div class="shop-greeting"><div class="npc-seal">${{merchant:'⚔',smith:'⚒',alchemist:'⚗',petkeeper:'✿',stable:'♞'}[id]}</div><div><div class="eyebrow">NGƯỜI DÂN ÁNH DƯƠNG</div><h2>${npc.name}</h2><p>${npc.intro}</p></div><button class="primary" id="open-npc-shop">Mua đồ →</button></div>`);
      $('open-npc-shop').onclick=()=>shopPage(id);
    } else renderNpcPanel(id);
    decorateNpcDrawer(id);
  } finally {npcDrawer=false;}
}
function renderNpcPanel(id) {
  const p = game.p;
  if(id==='snow_ranger') {
    open(`<div class="eyebrow">NỮ XẠ THỦ BẮC PHONG</div><h2>Cùng vượt qua bão tuyết?</h2><p>Mình là Yuna. Đường phía trước đầy sói tuyết và hộ vệ băng. Cho mình đi cùng nhé — khẩu súng trường này sẽ giúp bạn giữ khoảng cách với chúng.</p><p>Bắn <b>42 sát thương mỗi 1,4 giây</b>, tầm <b>21 m</b>. Đồng hành miễn phí đến khi bạn chết hoặc đăng xuất; sau đó hãy gặp lại Yuna.</p><button class="primary" id="invite-riflewoman" ${p.rifleAlly?'disabled':''}>${p.rifleAlly?'Yuna đang đồng hành':'Đồng ý, cùng đi nào!'}</button>`);
    $('invite-riflewoman').onclick=async()=>{const button=$('invite-riflewoman');button.disabled=true;try{if(network.managed)await network.send('invite-riflewoman');else{game.inviteRiflewoman();game.save(storage);}npcPanel(id);sync();}catch(error){toast(error.message);button.disabled=false;}};
  } else if(id==='petkeeper') {
    open(`<div class="eyebrow">CỬA HÀNG THÚ CƯNG · AN</div><p>Bạn có ${goldLabel()} vàng. Mua rồi mở túi đồ B để trang bị.</p>${petSection(true)}`);
    bindPets(()=>npcPanel(id));
  } else if (id === 'stable') {
    open(`<div class="eyebrow">CHUỒNG NGỰA · DŨNG</div><h2>Ngựa đồng hành</h2><p>Thuê một lần với 200 vàng, lưu cùng nhân vật. Khi cưỡi: <b>+80 máu tối đa</b> và <b>+50% tốc độ di chuyển</b>. Ngựa vẫn chịu giới hạn va chạm; đồng đội tăng tốc để theo kịp.</p><p>Lên/xuống ngựa giữ nguyên phần trăm máu, không hồi máu miễn phí. Nhấn <b>H</b> để lên/xuống bất cứ lúc nào ngoài hộp thoại.</p><p class="gold">Bạn có ${goldLabel()} vàng</p><button class="primary" id="rent-horse">${p.horse?(p.mounted?'Xuống ngựa':'Lên ngựa'):'Thuê ngựa · 200 vàng'}</button>`);
    $('rent-horse').onclick=async()=>{
      const action=p.horse?'mount':'rent-horse';
      if(network.managed) await network.send(action);
      else {if(p.horse) game.toggleMount();else game.rentHorse();game.save(storage);}
      npcPanel(id);sync();
    };
  } else if (id === 'healer') {
    open(`<div class="eyebrow">ĐỒNG ĐỘI THUÊ · LINH</div><h2>Nữ pháp sư cầm trượng</h2><p>Linh đi theo bạn và tự hồi 25 HP mỗi 3 giây khi bạn mất máu, trong tầm 9 m và không bị vật cản che khuất.</p><p>Đồng hành đến khi bạn chết hoặc đăng xuất; sau đó cần thuê lại. Linh có thể đi cùng Bình.</p><p class="gold">Bạn có ${goldLabel()} vàng · Giá thuê: 100 vàng</p><button class="primary" id="hire-healer" ${p.healer?'disabled':''}>${p.healer?'Linh đang đồng hành':'Thuê Linh · 100 vàng'}</button>`);
    $('hire-healer').onclick=async()=>{
      if(network.managed) await network.send('hire-healer');
      else {game.hireHealer();game.save(storage);}
      npcPanel(id);sync();
    };
  } else if (id === 'bulma') {
    open(`<div class="eyebrow">GARAGE · BULMA</div><h2>Siêu xe Dodge Challenger</h2><p>Chiếc Dodge Challenger cơ bắp giúp tăng <b>+140 sinh lực tối đa</b> và <b>gấp đôi tốc độ chạy (280)</b>. Nhấn <b>H</b> hoặc nút Cưỡi để lên/xuống xe.</p><p class="gold">Bạn có ${goldLabel()} vàng · Giá: 500 vàng</p><button class="primary" id="buy-car" ${p.car?'disabled':''}>${p.car?'Đã sở hữu Dodge Challenger':'Mua Dodge Challenger · 500 vàng'}</button>`);
    $('buy-car').onclick = async () => {
      if (network.managed) await network.send('buy-car');
      else { game.buyCar(); game.save(storage); }
      npcPanel(id); sync();
    };
  } else if (['a18','luffy','yamato','perona','sadichan','chunli','cammy','mai','gojo','nier2b','niera2'].includes(id)) {
    const npc = NPCS.find(n => n.id === id);
    const active = p.extraAlly === id || (id === 'a18' && p.extraAlly === 'a18bunny');
    open(`<div class="eyebrow">ĐỒNG HÀNH MỚI · ${(npc?.name || id).toUpperCase()}</div><h2>${npc?.name || id}</h2><p>${npc?.role || 'Đồng hành miễn phí'}, tự động tấn công quái xung quanh (36 sát thương mỗi 0,42 giây).</p><div class="auth-actions"><button class="primary" id="recruit-extra">${active ? 'Cho rời đội' : `Mời ${npc?.name || id} đồng hành`}</button>${id==='a18'?'<button class="primary" id="recruit-a18b">Android 18 (Bunny)</button>':''}</div>`);
    $('recruit-extra').onclick = async () => {
      if (network.managed) await network.send('recruit-extra', { id });
      else { game.recruitExtraAlly(id); game.save(storage); }
      npcPanel(id); sync();
    };
    if ($('recruit-a18b')) $('recruit-a18b').onclick = async () => {
      if (network.managed) await network.send('recruit-extra', { id: 'a18bunny' });
      else { game.p.extraAlly = 'a18bunny'; game.extraAllyObj = { kind: 'a18bunny', x: p.x, y: p.y, facing: 1, cooldown: 0 }; game.save(storage); }
      close(); toast('Android 18 (Bunny) đã đồng hành!'); sync();
    };
  } else if (id === 'demon_queen') {
    const owned = ownedWeapons(p).includes('infernoBlade');
    open(`<div class="eyebrow">NỮ QUỶ HỎA NGỤC · KASSY</div><h2>Điện Hỏa Ngục</h2><p>Chào mừng kẻ lữ hành đã vượt qua Hang Rồng. Ta có thể trao cho ngươi <b>Rìu Hai Đầu Hỏa Ngục</b> với <b>3 kỹ năng lửa</b> (<b>0 — Liên Trảm</b>, <b>F — Thiên Hỏa Giáng Thế</b>, <b>G — Địa Ngục Bộc Phát</b>), hoặc đi cùng để <b>tăng ×10 MP tối đa và bỏ hồi chiêu</b>.</p><div class="auth-actions"><button class="primary" id="claim-demon-sword" ${owned ? 'disabled' : ''}>${owned ? 'Đã nhận Rìu Hai Đầu Hỏa Ngục' : 'Nhận Rìu Hai Đầu Hỏa Ngục'}</button><button class="primary" id="toggle-demon">${p.demonAlly ? 'Cho Kassy ở lại điện' : 'Mời Kassy đồng hành'}</button></div>`);
    $('claim-demon-sword').onclick = async () => {
      if (network.managed) await network.send('claim-demon-sword');
      else { game.claimDemonSword(); game.save(storage); }
      npcPanel(id); sync();
    };
    $('toggle-demon').onclick = async () => {
      const follow = !p.demonAlly;
      if (network.managed) await network.send('toggle-demon', { follow });
      else { game.toggleDemonAlly(follow); game.save(storage); }
      npcPanel(id); sync();
    };
  } else if (id === 'sakura_shrine') {
    const owned = ownedWeapons(p).includes('sakuraKatana');
    open(`<div class="eyebrow">ĐỀN ANH ĐÀO</div><h2>Anh Đào Thần Kiếm</h2><p>Thanh thần kiếm cổ xưa của vùng Hoa Anh Đào. Khi trang bị sẽ mở khóa kỹ năng <b>9 — Trảm kích</b> phóng kiếm khí chém quái từ xa.</p><button class="primary" id="claim-shrine" ${owned ? 'disabled' : ''}>${owned ? 'Đã nhận Anh Đào Thần Kiếm' : 'Nhận Anh Đào Thần Kiếm'}</button>`);
    $('claim-shrine').onclick = async () => {
      if (network.managed) await network.send('claim-shrine');
      else { game.claimShrineSword(); game.save(storage); }
      npcPanel(id); sync();
    };
  } else if (id === 'pham_duc') {
    open(`<div class="eyebrow">THƯƠNG THỦ · PHẠM ĐỨC THI</div><h2>Chiến binh luyện thương</h2><p>Phạm Đức Thi đang tuần tra ở đồng sói. Bạn có muốn mời anh ấy đi theo hỗ trợ đánh quái (30 sát thương mỗi 0,65 giây, miễn phí)?</p><button class="primary" id="toggle-spear">${p.spearAlly ? 'Cho Phạm Đức Thi ở lại đồng sói' : 'Mời Phạm Đức đồng hành'}</button>`);
    $('toggle-spear').onclick = async () => {
      const follow = !p.spearAlly;
      if (network.managed) await network.send('toggle-spear', { follow });
      else { game.toggleSpearAlly(follow); game.save(storage); }
      npcPanel(id); sync();
    };
  } else if (id === 'sakura_samurai') {
    open(`<div class="eyebrow">NỮ SAMURAI · AYAKA</div><h2>Đồng hành vùng Hoa Anh Đào</h2><p>Ayaka đề nghị đi theo giúp đỡ bạn tiêu diệt quái vật và Rối Samurai Maguu Kenki (gây 28 sát thương mỗi 0,55 giây, miễn phí).</p><button class="primary" id="hire-samurai" ${p.samuraiAlly?'disabled':''}>${p.samuraiAlly?'Ayaka đang đồng hành':'Đồng hành cùng Ayaka (Miễn phí)'}</button>`);
    $('hire-samurai').onclick=async()=>{
      if(network.managed) await network.send('hire-samurai');
      else {game.hireSamurai();game.save(storage);}
      npcPanel(id);sync();
    };
  } else if (id === 'mercenary') {
    open(`<div class="eyebrow">ĐỒNG ĐỘI THUÊ · BÌNH</div><h2>Lính AK đội mũ cối</h2><p>Bình sẽ đi theo bạn, tự bắn quái trong tầm 13 m. Mỗi loạt gây 12 sát thương, cách nhau 0,45 giây. Quái bị hạ vẫn cho bạn vàng, EXP và tiến độ nhiệm vụ.</p><p>Đồng hành đến khi bạn chết hoặc đăng xuất; sau đó cần thuê lại. Mỗi nhân vật có một lính thuê.</p><p class="gold">Bạn có ${goldLabel()} vàng · Giá thuê: 100 vàng</p><button class="primary" id="hire-companion" ${p.companion?'disabled':''}>${p.companion?'Bình đang đồng hành':'Thuê Bình · 100 vàng'}</button>`);
    $('hire-companion').onclick=async()=>{
      if(network.managed) await network.send('hire-companion');
      else {game.hireCompanion();game.save(storage);}
      npcPanel(id);sync();
    };
  } else if(id==='smith') {
    open(`<div class="eyebrow">LÒ RÈN · GORN</div><h2>Trang bị cho hành trình</h2><p>Mua từng món rồi trang bị trong hành trang. Mũ, giáp, áo choàng, giày và khiên có ô riêng.</p><p class="gold">◈ ${goldLabel()} vàng</p><div class="forge-grid">${Object.entries(GEAR).map(([key,item])=>`<article class="forge-item"><canvas class="forge-icon" width="64" height="64" data-gear-art="${key}" aria-label="${item.name}"></canvas><div><small>${GEAR_SLOTS[item.slot]}</small><h3>${item.name}</h3><p>${item.description}</p></div><button class="primary" data-gear-buy="${key}" ${p.gear.includes(key)||!game.canSpendGold(item.price)?'disabled':''}>${p.gear.includes(key)?'Đã sở hữu':`Mua · ${item.price} vàng`}</button></article>`).join('')}</div>`);
    content.querySelectorAll('[data-gear-art]').forEach(canvas=>drawGearIcon(canvas,canvas.dataset.gearArt));
    content.querySelectorAll('[data-gear-buy]').forEach(button=>button.onclick=async()=>{
      button.disabled=true;
      if(network.managed) await network.send('buy-gear',{gear:button.dataset.gearBuy});
      else {game.buyGear(button.dataset.gearBuy);game.save(storage);}
      npcPanel(id);sync();
    });
  } else if (id === 'alchemist') {
    const items = Object.entries(SHOP).filter(([, it]) => it.npc === id);
    const next = (p.armor || 0) + 1;
    const title = id === 'alchemist' ? ['NHÀ GIẢ KIM · MIRA', 'Bình thuốc của Mira', 'Bình máu hồi 80 HP, bình mana hồi 60 MP (phím R). Mua theo gói để rẻ hơn.'] : ['THỢ RÈN · GORN', 'Giáp của Gorn', `Mỗi cấp giáp giảm 2 sát thương từ quái. Giáp hiện tại: cấp ${p.armor || 0}/3. Mua theo thứ tự da → xích → thép.`];
    open(`<div class="eyebrow">${title[0]}</div><h2>${title[1]}</h2><p>${title[2]}</p><p class="gold">Bạn có ${goldLabel()} vàng · Bình máu ${p.potions} · Bình mana ${p.mpPotions || 0}</p><div class="items">${items.map(([key, it]) => {
      const locked = it.armor && it.armor !== next;
      const label = it.armor && it.armor <= (p.armor || 0) ? 'Đã sở hữu' : `Mua · ${it.price} vàng`;
      return `<div class="item">${it.name}<button class="primary" data-shop="${key}" ${locked || (it.armor && it.armor <= (p.armor || 0)) || !game.canSpendGold(it.price) ? 'disabled' : ''}>${label}</button></div>`;
    }).join('')}</div>`);
    content.querySelectorAll('[data-shop]').forEach(b => b.onclick = async () => {
      if (network.managed) await network.send('buy-item', { item: b.dataset.shop });
      else { game.buyItem(b.dataset.shop); game.save(storage); }
      npcPanel(id); sync();
    });
  } else if (id === 'gifter') {
    open(`<div class="eyebrow">QUÀ TÂN THỦ · TOM</div><h2>Món quà chào mừng</h2><p>Tom tặng mỗi nhân vật một gói quà một lần: 50 vàng, 3 bình máu và 2 bình mana.</p><button class="primary" id="claim-gift" ${p.gift ? 'disabled' : ''}>${p.gift ? 'Đã nhận quà' : 'Nhận quà'}</button>`);
    $('claim-gift').onclick = async () => {
      if (network.managed) await network.send('claim-gift');
      else { game.claimGift(); game.save(storage); }
      npcPanel(id); sync();
    };
  } else if (id === 'daily') {
    const claimed = p.daily?.day === dayKey(), streak = p.daily?.streak || 0;
    open(`<div class="eyebrow">THƯỞNG HẰNG NGÀY · SERA</div><h2>Điểm danh mỗi ngày</h2><p>Nhận thưởng mỗi ngày và giữ chuỗi liên tiếp để được nhiều hơn. Ngày 3+ có bình mana, ngày 7 nhận thưởng lớn (+100 vàng, 3 bình máu, 3 bình mana). Bỏ lỡ một ngày sẽ làm chuỗi quay lại ngày 1.</p><p class="gold">Chuỗi hiện tại: ${streak}/7</p><button class="primary" id="claim-daily" ${claimed ? 'disabled' : ''}>${claimed ? 'Hôm nay đã nhận' : 'Nhận thưởng hôm nay'}</button>`);
    $('claim-daily').onclick = async () => {
      if (network.managed) await network.send('claim-daily');
      else { game.claimDaily(); game.save(storage); }
      npcPanel(id); sync();
    };
  } else if (id === 'elara') {
    const done = p.quest >= 2,
      ready = p.quest === 1 && p.kills >= 5;
    open(`<div class="eyebrow">TRƯỞNG LÀNG · ELARA</div><h2>${done ? 'Người hùng Ánh Dương' : ready ? 'Thung lũng ghi nhớ bạn' : 'Một lời nhờ cậy'}</h2><p>${done ? 'Nhờ có bạn, con đường qua rừng đã an toàn hơn. Hãy tiếp tục rèn luyện, hiệp sĩ trẻ.' : ready ? 'Bạn đã đánh bại những Slime quấy phá khu rừng. Đây là phần thưởng xứng đáng!' : 'Những Slime bên kia cây cầu đang làm người dân lo sợ. Bạn có thể hạ 5 Slime xanh để giúp chúng tôi không?'}</p><p class="gold">${done ? 'Nhiệm vụ đã hoàn thành.' : 'Phần thưởng: 80 vàng · 120 EXP'}</p><button class="primary" id="accept">${done ? 'Tiếp tục hành trình' : ready ? 'Nhận phần thưởng' : p.quest === 1 ? `Đã hạ ${Math.min(5, p.kills)} / 5 Slime` : 'Tôi sẽ giúp ngôi làng'}</button>`);
    $('accept').onclick = () => {
      game.acceptQuest();
      close();
    };
  } else {
    open(`<div class="eyebrow">NHÀ BUÔN · ORIN</div><h2>Kho vũ khí của Orin</h2><p>Bạn có <b class="gold">${goldLabel()} vàng</b>. Mua để sở hữu; chọn Trang bị trong túi đồ để đổi vũ khí. Mỗi nhân vật chỉ cầm một món.</p><div class="items weapon-grid">${Object.keys(WEAPONS).filter(id=>id!=='unarmed' && WEAPONS[id].price>0).map(id=>weaponCard(id,true)).join('')}</div><div class="items"><div class="item">♥ Bình máu · Hồi 80 HP<button class="primary" id="buy-potion">Mua · 15 vàng</button></div><div class="item">Nghỉ tại làng<button class="primary" id="rest">Hồi HP/MP · Miễn phí</button></div></div>`);
    bindWeapons(()=>npcPanel('merchant'));
    $('buy-potion').onclick = async () => {
      if (network.managed) {
        await network.send('buy-potion');
        npcPanel('merchant');
        return;
      }
      if (!game.spendGold(15)) return toast('Bạn cần 15 vàng.');
      p.potions++;
      game.save(storage);
      npcPanel('merchant');
      toast('Đã mua 1 bình máu.');
    };
    $('rest').onclick = async () => {
      if (network.managed) {
        await network.send('rest');
        close();
        return;
      }
      p.hp = maxHp(p);
      p.mp = maxMp(p);
      close();
      toast('Sinh lực và năng lượng đã hồi phục.');
    };
  }
}
function panel(type) {
  if(type === 'inventory' || type === 'character') {
    profileTab = type;
    if(activeScreen !== 'status') { if(modal.open) modal.close(); showScreen('status'); return; }
  }
  embeddedProfile = activeScreen === 'status' && ['inventory','character'].includes(type);
  const p = game.p;
  if (type === 'inventory') {
    open('<div id="rpg-bag"></div>');
    inventoryView($('rpg-bag'),p,{
      gold:goldLabel(),portrait:canvas=>drawPortrait(canvas,renderer,p),
      act:async item=>{
        if(['potion','mana'].includes(item.id)) {showScreen('world');game.action(item.id);sync();return;}
        const action=item.gear?'equip-gear':item.art?'equip-weapon':item.pet?'equip-pet':'mount';
        const value=item.art || (item.equipped?null:item.pet);
        if(item.gear) {
          if(network.managed) await network.send(action,{gear:item.equipped?null:item.gear,slot:item.slot});
          else {game.equipGear(item.equipped?null:item.gear,item.slot);game.save(storage);}
        } else if(network.managed) await network.send(action,action==='equip-weapon'?{weapon:value}:action==='equip-pet'?{pet:value}:{});
        else {if(item.art) game.equipWeapon(value);else if(item.pet) game.equipPet(value);else game.toggleMount();game.save(storage);}
        panel('inventory');sync();
      }
    });
  } else if (type === 'character') {
    open(`<div class="eyebrow">HỒ SƠ HIỆP SĨ · CẤP ${p.level}</div><h2 id="profile-name"></h2><div class="character-sheet"><section class="hero-showcase"><div class="hero-halo"></div><canvas id="status-portrait" width="240" height="300" aria-label="Hình nhân vật với vũ khí đang trang bị"></canvas><span class="class-seal">✦ KIẾM SĨ ✦</span><h3>${equippedWeapon(p).name}</h3><p>◈ ${goldLabel()} vàng · ${p.xp} / ${nextXp(p)} EXP</p></section><section><div class="vital-stats">${[['health','Sinh lực',`${Math.ceil(p.hp)} / ${maxHp(p)}`],['attack','Tấn công',attackDamage(p)],['defense','Phòng thủ',gearDefense(p)+attributeBonus(p,'defense')],['mana','Năng lượng',`${Math.floor(p.mp)} / ${maxMp(p)}`]].map(([key,name,value])=>`<div class="vital-card">${statIcon(key)}<div><small>${name}</small><b>${value}</b></div></div>`).join('')}</div><div id="allocation-slot"></div><details class="identity-settings"><summary>Đổi tên hiệp sĩ</summary><label for="rename">Tên hiệp sĩ</label><input id="rename" maxlength="20"><button class="primary" id="rename-button">Lưu tên</button></details></section></div>`);
    drawPortrait($('status-portrait'),renderer,p);
    const allocation=document.createElement('div');
    allocation.className='attribute-panel';
    const refresh=()=>{
      allocation.innerHTML=`<p>Điểm chưa cộng: <b>${game.p.statPoints || 0}</b> · Mỗi cấp +10 điểm</p>`;
      for(const [key,label] of Object.entries(ATTRIBUTES)) {
        const row=document.createElement('div');row.className='attribute-row';
        const text=document.createElement('span');
        text.innerHTML=statIcon(key);
        text.append(document.createTextNode(`${label}: ${attributeBonus(game.p,key)} điểm · +${['health','mana'].includes(key)?10:1}/điểm`));
        const button=document.createElement('button');button.textContent='+1';button.disabled=!(game.p.statPoints>0);
        button.onclick=async()=>{
          button.disabled=true;
          if(network.managed) {try {await network.rpc('action',{action:'allocate-stat',stat:key});} catch(error) {toast(error.message);}}
          else {game.allocateStat(key);game.save(storage);}
          panel('character');sync();
        };
        row.append(text,button);allocation.append(row);
      }
      const skillHead = document.createElement('p');
      skillHead.style.marginTop = '12px';
      skillHead.innerHTML = `Điểm kỹ năng chưa cộng: <b>${game.skillPoints()}</b> · Mỗi cấp +2 điểm`;
      allocation.append(skillHead);
      for (const [sid, sk] of Object.entries(SKILLS)) {
        const srow = document.createElement('div'); srow.className = 'attribute-row';
        const lv = game.p.skillLevels?.[sid] || 0;
        const stxt = document.createElement('span');
        stxt.textContent = `${sk.icon} ${sk.name} (Cấp ${lv} · +${lv * 12} sát thương)`;
        const sbtn = document.createElement('button'); sbtn.textContent = '+1'; sbtn.disabled = !(game.skillPoints() > 0);
        sbtn.onclick = async () => {
          sbtn.disabled = true;
          if (network.managed) { try { await network.rpc('action', { action: 'upgrade-skill', skill: sid }); } catch (err) { toast(err.message); } }
          else { game.upgradeSkill(sid); game.save(storage); }
          panel('character'); sync();
        };
        srow.append(stxt, sbtn); allocation.append(srow);
      }
    };
    refresh();$('allocation-slot').append(allocation);
    $('profile-name').textContent = p.name;
    $('rename').value = p.name;
    $('rename-button').onclick = async () => {
      if (network.managed) {
        await network.request('name', {
          name: $('rename').value.trim()
        });
        close();
        return;
      }
      p.name = $('rename').value.trim().slice(0, 20) || 'Lữ khách';
      close();
      toast('Đã cập nhật tên hiệp sĩ.');
    };
  } else if (type === 'map') {
    const mw = 840, mh = Math.round(840 * WORLD.height / WORLD.width);
    open(`<div class="eyebrow">BẢN ĐỒ THẾ GIỚI</div><h2>Thung lũng Ánh Dương</h2><div class="map-viewport"><canvas id="large-map" width="${mw}" height="${mh}"></canvas></div><p>Kéo để di chuyển bản đồ. Dùng 2 ngón tay (hoặc cuộn chuột) để phóng to / thu nhỏ. Chấm vàng: bạn · Boss · NPC.</p>`);
    const canvas = $('large-map'), c = canvas.getContext('2d');
    let zoom = 1, ox = 0, oy = 0;
    const pointers = new Map();
    let pinchStart = null;
    const clamp = () => {
      const maxX = Math.max(0, mw - mw / zoom), maxY = Math.max(0, mh - mh / zoom);
      ox = Math.max(0, Math.min(maxX, ox));
      oy = Math.max(0, Math.min(maxY, oy));
    };
    const draw = () => {
      clamp();
      c.save();
      c.clearRect(0, 0, mw, mh);
      c.scale(zoom, zoom);
      c.translate(-ox, -oy);
      c.drawImage(renderer.terrain, 0, 0, mw, mh);
      for (const n of NPCS) {
        c.fillStyle = '#f4d58c';
        c.fillRect(n.x / WORLD.width * mw - 2, n.y / WORLD.height * mh - 2, 4, 4);
      }
      for (const b of game.enemies.filter(e => e.boss && !e.dead)) {
        c.fillStyle = b.type === 'samurai' ? '#b388ff' : b.type === 'ogre' ? '#ffc36d' : '#ff7666';
        c.beginPath();
        c.arc(b.x / WORLD.width * mw, b.y / WORLD.height * mh, 5, 0, 7);
        c.fill();
      }
      c.fillStyle = '#fff3a1';
      c.strokeStyle = '#1b2b26';
      c.lineWidth = 2 / zoom;
      c.beginPath();
      c.arc(p.x / WORLD.width * mw, p.y / WORLD.height * mh, 5.5 / Math.sqrt(zoom), 0, 7);
      c.fill();
      c.stroke();
      c.restore();
    };
    const setZoom = (next, anchorX = mw / 2, anchorY = mh / 2) => {
      const prev = zoom;
      zoom = Math.max(1, Math.min(4.5, next));
      const wx = ox + anchorX / prev, wy = oy + anchorY / prev;
      ox = wx - anchorX / zoom;
      oy = wy - anchorY / zoom;
      draw();
    const mapBar = document.createElement('div');
    mapBar.className = 'auth-actions';
    mapBar.style.marginTop = '8px';
    const wpBtn = document.createElement('button');
    wpBtn.className = 'primary'; wpBtn.textContent = '✦ Điểm dịch chuyển (T)';
    wpBtn.onclick = () => waypointPanel();
    mapBar.appendChild(wpBtn);
    for (const [label, tx, ty] of [['Làng', 520, 530], ['Rừng Tuyết', 4200, 940], ['Bãi Biển Kraken', 4900, 520], ['Võ Đường', 6100, 520], ['Thành Phố NieR', 7300, 520]]) {
      const b = document.createElement('button');
      b.className = 'primary'; b.textContent = label;
      b.onclick = () => { if (!network.managed) { game.arriveAtMap({ x: tx, y: ty }, label); game.save(storage); close(); } else toast('Đi bộ sang phía đông để tới ' + label); };
      mapBar.appendChild(b);
    }
    content.appendChild(mapBar);
    };
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      const box = canvas.getBoundingClientRect();
      setZoom(zoom * (e.deltaY < 0 ? 1.2 : 1 / 1.2), (e.clientX - box.left) * mw / box.width, (e.clientY - box.top) * mh / box.height);
    }, { passive: false });
    canvas.addEventListener('pointerdown', e => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinchStart = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom };
      }
    });
    canvas.addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) return;
      const prev = pointers.get(e.pointerId);
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const box = canvas.getBoundingClientRect();
      if (pointers.size === 2 && pinchStart) {
        const [a, b] = [...pointers.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        const midX = ((a.x + b.x) / 2 - box.left) * mw / box.width;
        const midY = ((a.y + b.y) / 2 - box.top) * mh / box.height;
        setZoom(pinchStart.zoom * (dist / pinchStart.dist), midX, midY);
      } else if (pointers.size === 1) {
        ox -= dx * (mw / box.width) / zoom;
        oy -= dy * (mh / box.height) / zoom;
        draw();
    const mapBar = document.createElement('div');
    mapBar.className = 'auth-actions';
    mapBar.style.marginTop = '8px';
    const wpBtn = document.createElement('button');
    wpBtn.className = 'primary'; wpBtn.textContent = '✦ Điểm dịch chuyển (T)';
    wpBtn.onclick = () => waypointPanel();
    mapBar.appendChild(wpBtn);
    for (const [label, tx, ty] of [['Làng', 520, 530], ['Rừng Tuyết', 4200, 940], ['Bãi Biển Kraken', 4900, 520], ['Võ Đường', 6100, 520], ['Thành Phố NieR', 7300, 520]]) {
      const b = document.createElement('button');
      b.className = 'primary'; b.textContent = label;
      b.onclick = () => { if (!network.managed) { game.arriveAtMap({ x: tx, y: ty }, label); game.save(storage); close(); } else toast('Đi bộ sang phía đông để tới ' + label); };
      mapBar.appendChild(b);
    }
    content.appendChild(mapBar);
      }
    });
    const up = e => { pointers.delete(e.pointerId); if (pointers.size < 2) pinchStart = null; };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(ev, up);
    draw();
    const mapBar = document.createElement('div');
    mapBar.className = 'auth-actions';
    mapBar.style.marginTop = '8px';
    const wpBtn = document.createElement('button');
    wpBtn.className = 'primary'; wpBtn.textContent = '✦ Điểm dịch chuyển (T)';
    wpBtn.onclick = () => waypointPanel();
    mapBar.appendChild(wpBtn);
    for (const [label, tx, ty] of [['Làng', 520, 530], ['Rừng Tuyết', 4200, 940], ['Bãi Biển Kraken', 4900, 520], ['Võ Đường', 6100, 520], ['Thành Phố NieR', 7300, 520]]) {
      const b = document.createElement('button');
      b.className = 'primary'; b.textContent = label;
      b.onclick = () => { if (!network.managed) { game.arriveAtMap({ x: tx, y: ty }, label); game.save(storage); close(); } else toast('Đi bộ sang phía đông để tới ' + label); };
      mapBar.appendChild(b);
    }
    content.appendChild(mapBar);
  } else open(`<div class="eyebrow">CẨM NANG TÂN THỦ</div><h2>Chào mừng đến Aetheria</h2><p><b>Khóa mục tiêu:</b> Nhấp vào quái hoặc nhấn Tab để đổi mục tiêu; Esc để bỏ khóa. Chọn mục tiêu trước khi dùng kỹ năng tấn công. Riêng phím 8 — Vòng cưa hộ thể tự kích hoạt quanh người, không cần mục tiêu. Hỏa long và Thiên lôi nhắm vào quái đã khóa; các chiêu vòng tròn vẫn đánh quanh nhân vật, cần mục tiêu nằm trong tầm.</p><p><b>WASD / phím mũi tên</b> để di chuyển, hoặc nhấn vào mặt đất. Chuyển động bằng chuột đi theo đường thẳng; hãy tự đi vòng vật cản.</p><p><b>Space</b>: đánh bằng vũ khí đang cầm · <b>1</b>: Lốc kiếm (18 MP, hồi 5 giây) · <b>2</b>: lướt (10 MP, hồi 3 giây) · <b>Q</b>: bình máu · <b>E</b>: nói chuyện · <b>B</b>: túi đồ.</p><p><b>3 — Hỏa long</b>: bùng lửa phía trước, 16 MP / 4s.<br><b>4 — Băng liên</b>: nổ băng quanh người, làm chậm quái 60% trong 3s, 20 MP / 7s.<br><b>5 — Thiên lôi</b>: tự chọn quái gần nhất trong tầm 240, đánh lan quanh mục tiêu, 24 MP / 8s.<br><b>6 — Tinh tú bộc phá</b>: nổ ánh sáng cầu vồng diện rộng, 40 MP / 16s.</p><p><b>7 — Ánh sáng của Đảng</b>: chiêu riêng của cặp búa liềm. Tỏa cột sáng đỏ–vàng rực rỡ, đánh mọi quái trong bán kính 16m (320 đơn vị), 30 MP / 12s. Chỉ hiện khi trang bị cặp búa liềm.</p><p><b>8 — Vòng cưa hộ thể</b>: 3 lưỡi cưa quay quanh người trong 6 giây, 28 MP / hồi 14 giây. Chỉ gây sát thương khi lưỡi cưa chạm quái, mỗi quái tối đa một lần/0,45 giây. Không cần khóa mục tiêu.</p><p>Các kỹ năng bùng nổ gây sát thương ngay khi kích hoạt. Hỏa long theo hướng mặt; các vòng phép đánh quanh người. MP tự hồi theo thời gian hoặc nghỉ miễn phí tại Orin.</p><p>Gặp Elara ở gần ngôi nhà mái đỏ, nhận nhiệm vụ rồi đi qua cầu sang phía đông. Hạ 5 Slime và trở về nhận thưởng. Orin bán đủ 10 loại vũ khí và kiếm sắt nâng cấp. Nhấn B để xem điểm mạnh, mua tại Orin rồi trang bị trong túi. Chỉ cầm 1 vũ khí cùng lúc; cặp búa liềm là 1 bộ. Giữ Space hoặc nút đánh để dùng máy cưa/AK liên tục. Cung và AK tự ngắm quái có đường bắn thông thoáng; thương đâm theo hướng mặt. Orin cũng bán bình máu và cho nghỉ miễn phí.</p><p>Tiến trình tự lưu trên trình duyệt sau mỗi 5 giây. Bản web tĩnh chơi đơn. Khi chạy bằng máy chủ Node.js đi kèm, game có phòng nhiều người chơi và trò chuyện phòng; đăng nhập để lưu nhân vật vào PostgreSQL online. Chơi khách chỉ lưu trong phiên. Khi mất mạng, client tự kết nối lại và không ghi đè nhân vật DB bằng bản chơi đơn.</p><button class="primary" id="guide-close">Bắt đầu khám phá</button>`);
  if ($('guide-close')) $('guide-close').onclick = close;
}
function updateLobbySession() {
  const button=$('lobby-login');
  button.disabled=checkingSession;
  const signedIn=network.account && network.phase!=='signed-out';
  button.textContent=checkingSession?'Đang kiểm tra đăng nhập…':signedIn?'Tiếp tục vào chơi →':'Vào chơi →';
  $('lobby-session').textContent=checkingSession?'Đang xác minh phiên đăng nhập…':signedIn?`Đã đăng nhập · ${network.account.username || game.p.name}`:network.phase==='signed-out'?'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.':network.managed && !network.sessionChecked?'Chưa kiểm tra được phiên đăng nhập. Nhấn Vào chơi để thử lại.':'';
}
function sync() {
  updateLobbySession();
  const locked=game.combatTarget();
  $('target-card').hidden=!locked;
  if(locked) {
    $('target-name').textContent=locked.name || (locked.type==='slime'?'Slime xanh':locked.type==='wolf'?'Sói rừng':locked.type);
    $('target-health').textContent=`${Math.max(0,Math.ceil(locked.hp))} / ${locked.maxHp} HP · ${Math.round(Math.hypot(locked.x-game.p.x,locked.y-game.p.y)/20)} m`;
  }
  updateRoomPanel();
  const sky=daylight(worldSeconds(game));
  $('day-icon').textContent=sky.night?'☾':'☀';
  $('day-label').textContent=`Ngày ${String(sky.day).padStart(2,'0')}`;
  $('day-detail').textContent=`${sky.label} · ${sky.countdown} đến ${sky.night?'ngày':'đêm'}`;
  $('world-day').classList.toggle('night',sky.night);
  $('save-status').textContent = network.persistence?.error ? 'Chưa lưu được lên DB · đang thử lại' : network.account ? 'Nhân vật được lưu trên DB online' : network.managed ? 'Chơi khách · chưa lưu lên DB' : 'Lưu trên trình duyệt';
  const p = game.p;
  const currentMap=mapAt(p);
  $('map-tabs').hidden=p.scene==='home' || p.scene==='arena';
  for(const tab of $('map-tabs').children) {const active=tab.dataset.map===currentMap.id;tab.classList.toggle('active',active);if(active)tab.setAttribute('aria-current','location');else tab.removeAttribute('aria-current');}
  $('utility-mount').hidden=!p.horse;
  const weapon=equippedWeapon(p);
  $('equipped-weapon').textContent=`${weapon.icon} ${weapon.name} · ${attackDamage(p)} sát thương · Tầm ${weapon.range}`;
  const attackButton=document.querySelector('[data-action="attack"]');
  attackButton.querySelector('small').textContent=weapon.auto?'Giữ để đánh':'Tấn công';
  attackButton.title=`${weapon.name} · ${weapon.strength}`;
  const appearanceKey=JSON.stringify([p.armor,p.equippedGear]);
  if(appearanceKey!==portraitKey) {drawHudPortrait($('hero-portrait'),p);portraitKey=appearanceKey;}
  document.querySelector('.map-card span').textContent=p.scene==='home'?(p.homeId==='yuna'?'NHÀ CỦA YUNA':'NHÀ CỦA BẠN'):p.scene==='arena'?'ĐẤU TRƯỜNG':mapAt(p).name.toUpperCase();
  document.querySelector('.quest-float').hidden=p.scene==='home';
  $('hero-name').textContent = p.name;
  $('level').textContent = $('level-bottom').textContent = p.level;
  $('hp-fill').style.width = `${Math.min(100, Math.max(0, p.hp / maxHp(p) * 100))}%`;
  $('hp-label').textContent = `${Math.ceil(p.hp)} / ${maxHp(p)}`;
  $('mp-fill').style.width = `${game.devCheats?100:Math.min(100, Math.max(0, p.mp / maxMp(p) * 100))}%`;
  $('mp-label').textContent = game.devCheats?'∞ MANA':`${Math.floor(p.mp)} / ${maxMp(p)}`;
  $('gold').textContent = goldLabel();
  $('dev-status').hidden=!game.devCheats;
  $('mount-button').hidden=!p.horse;
  $('mount-button').textContent=p.mounted?'Xuống ngựa · H':'Lên ngựa · H';
  $('potions').textContent = p.potions;
  $('xp-fill').style.width = `${p.xp / nextXp(p) * 100}%`;
  $('xp-label').textContent = `${p.xp} / ${nextXp(p)} EXP`;
  const steps = [['Gặp trưởng làng Elara', p.quest > 0], [`Hạ Slime xanh (${Math.min(p.kills, 5)}/5)`, p.kills >= 5], ['Trở về nhận phần thưởng', p.quest >= 2]];
  $('quest-steps').innerHTML = steps.map(([t, done], i) => `<div class="quest-step ${done ? 'done' : i === 0 && p.quest === 0 || i === 1 && p.quest === 1 || i === 2 && p.kills >= 5 ? 'active' : ''}"><span>${done ? '✓' : '◇'}</span>${t}</div>`).join('');
  const objective = p.quest === 0 ? 'Gặp trưởng làng Elara' : p.quest === 1 && p.kills < 5 ? `Hạ Slime xanh · ${p.kills}/5` : p.quest === 1 ? 'Trở về gặp Elara' : 'Tự do khám phá thung lũng';
  $('objective').textContent = objective;
  $('quest-button').textContent = p.quest >= 2 ? '✧ Đã hoàn thành' : p.quest === 1 && p.kills < 5 ? '⌖ Tìm Slime xanh' : '⌖ Tìm trưởng làng';
  for (const k of [...Object.keys(SKILLS), 'dash']) {
    const el = $(`cool-${k}`);
    el.style.display = game.cool[k] > .05 ? 'flex' : 'none';
    el.textContent = Math.ceil(game.cool[k]);
    const button = el.closest('button');
    const noMana = !game.devCheats && SKILLS[k] && p.mp < SKILLS[k].mp;
    button.classList.toggle('no-mana', !!noMana);
    const wrongWeapon=SKILLS[k]?.weapon && weaponId(p)!==SKILLS[k].weapon;
    button.hidden=!!wrongWeapon;
    button.setAttribute('aria-disabled', String(!!noMana || !!wrongWeapon || game.cool[k] > .05));
  }
  const npc = game.nearestNPC();
  const interacting=!!npc && !game.combatTarget();
  primaryAttack.querySelector('.action-icon').textContent=interacting?'?':'⚔';
  primaryAttack.querySelector('small').textContent=interacting?'Tương tác':equippedWeapon(p).auto?'Giữ để đánh':'Tấn công';
  primaryAttack.setAttribute('aria-label',interacting?(npc.portal?npc.name:`Nói chuyện với ${npc.name}`):'Tấn công');
  $('interact-hint').style.display = npc ? 'block' : 'none';
  $('interact-hint').textContent = npc ? `[E] ${npc.portal?npc.name:`Nói chuyện với ${npc.name}`}` : '';
}
$('go-home').onclick=()=>{const point=game.p.scene==='home'?HOME.exit:HOME.outside;navigate(point.x,point.y,game.p.scene==='home'?'Đến cửa và nhấn E để ra ngoài.':'Đang về nhà. Đến cửa và nhấn E để vào.');};
function navigate(x, y, message) {
  if(game.p.scene==='home' && (x!==HOME.exit.x || y!==HOME.exit.y)) {toast('Ra khỏi nhà trước khi đi đến địa điểm khác.');return;}
  if(activeScreen !== 'world') showScreen('world');
  closeIfOpen();
  game.target = {
    x,
    y
  };
  toast(message);
}
function closeIfOpen() {
  if (modal.open) close();
}
document.querySelectorAll('[data-panel]').forEach(b => b.onclick = () => panel(b.dataset.panel));
document.querySelectorAll('[data-action]').forEach(b => b.onclick = () => {
  game.action(b.dataset.action);
  sync();
});
$('quest-button').onclick = () => {
  if (game.p.quest === 1 && game.p.kills < 5) navigate(1020, 520, 'Đi qua cầu gỗ để đến khu Slime.');else navigate(420, 480, 'Hãy đến gần Elara rồi nhấn E.');
};
$('pet-shop').onclick=()=>navigate(680,740,'Đến cửa hàng thú cưng ở góc đông nam làng.');
$('village').onclick = () => navigate(460, 510, 'Đang hướng về làng Ánh Dương.');
$('ogre-camp').onclick=()=>navigate(OGRE_CAMP.x-210,OGRE_CAMP.y,'Trại Nanh Đá ở phía đông. Qua cầu rồi tiếp tục đi về hướng đông.');
$('forest').onclick = () => navigate(1020, 520, 'Khu rừng nằm bên kia cầu gỗ.');
$('map-button').onclick = () => panel('map');
document.querySelector('.map-card').onclick = () => panel('map');
$('sound').onclick = () => {
  sound = !sound;
  $('sound').textContent = sound ? '♫' : '♪';
  $('sound').setAttribute('aria-label', sound ? 'Tắt âm thanh' : 'Bật âm thanh');
  toast(sound ? 'Đã bật âm thanh chiến đấu.' : 'Đã tắt âm thanh.');
  tone();
};
function playerPanel(other) {
  open(`<div class="eyebrow">NGƯỜI CHƠI TRỰC TUYẾN</div><h2 id="other-name"></h2><p>Cấp ${other.level || 1} · Vũ khí: ${WEAPONS[other.weapon]?.name || 'Kiếm'}</p><p id="player-action-msg" role="status"></p><div class="auth-actions"><button class="primary" id="btn-add-friend">${other.username ? 'Kết bạn' : 'Kết bạn (Cần tài khoản)'}</button><button class="primary" id="btn-duel">⚔ Thách đấu</button></div>`);
  $('other-name').textContent = other.name;
  const friendBtn = $('btn-add-friend');
  if (!other.username || !network.account) friendBtn.disabled = !other.username;
  friendBtn.onclick = async () => {
    if (!network.account) return ($('player-action-msg').textContent = 'Hãy đăng nhập tài khoản để kết bạn.');
    try {
      const res = await network.http('friends/request', { username: other.username });
      $('player-action-msg').textContent = res.status === 'accepted' ? `Đã trở thành bạn bè với ${res.username}.` : `Đã gửi lời mời kết bạn tới ${res.username}.`;
    } catch (err) { $('player-action-msg').textContent = err.message; }
  };
  $('btn-duel').onclick = async () => {
    await network.send('duel-invite', { targetId: other.id });
    close();
  };
}
$('game').addEventListener('pointerdown', e => {
  if(game.paused) return;
  const point=renderer.screenToWorld(e.clientX,e.clientY);
  const other=(game.others||[]).filter(o=>(o.scene||'world')===(game.p.scene||'world') && Math.hypot(o.x-point.x,o.y-20-point.y)<30)
    .sort((a,b)=>Math.hypot(a.x-point.x,a.y-20-point.y)-Math.hypot(b.x-point.x,b.y-20-point.y))[0];
  if(other && network.online) {playerPanel(other);return;}
  const enemy=game.enemies.filter(enemy=>!enemy.dead && enemy.hp>0 && Math.hypot(enemy.x-point.x,enemy.y-18-point.y)<(enemy.boss?65:32))
    .sort((a,b)=>Math.hypot(a.x-point.x,a.y-18-point.y)-Math.hypot(b.x-point.x,b.y-18-point.y))[0];
  if(enemy) {game.selectTarget(enemy.id);sync();return;}
  game.target=point;
});
window.addEventListener('keydown', e => {
  if(e.key==='Escape' && modal.open && modal.classList.contains('npc-drawer')) {close();return;}
  if(e.key==='Escape' && (!$('utility-menu').hidden || !$('chat-drawer').hidden)) {
    $('utility-menu').hidden=true;$('chat-drawer').hidden=true;
    $('utility-toggle').setAttribute('aria-expanded','false');$('chat-input').blur();return;
  }
  if (e.target.matches('input,textarea,select,[contenteditable="true"]') || game.paused) return;
  const k = controlKey(e);
  if(k==='tab') {e.preventDefault();if(!e.repeat) {game.cycleTarget();sync();}return;}
  if(k==='escape') {game.selectTarget(null);sync();return;}
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  pressControl(game,k);
  if(MOVEMENT_KEYS.has(k)) {e.preventDefault();if(network.online) network.tick();}
  if (e.repeat) return;
  if (k === ' ') game.action('attack');
  for (const [id, skill] of Object.entries(SKILLS)) if (k === skill.key) game.action(id);
  if(k==='h') {if(network.managed) network.send('mount');else {game.toggleMount();game.save(storage);}sync();}
  if (k === '2') game.action('dash');
  if (k === 'q') game.action('potion');
  if (k === 'r') game.action('mana');
  if (k === 'e') game.interact();
  if (k === 'b') panel('inventory');
  if (k === 'm') panel('map');
  if (k === 't') waypointPanel();
});
window.addEventListener('keyup', e => {const k=controlKey(e);game.keys.delete(k);if(network.online && MOVEMENT_KEYS.has(k)) network.tick();});
window.addEventListener('blur', () => {game.keys.clear();heldAttack=false;});
document.addEventListener('visibilitychange', () => {
  game.keys.clear();heldAttack=false;
  if (document.hidden) game.save(storage);
});
const stick = $('joystick'), knob = $('joystick-knob');
let stickPointer = null;
function resetStick() { stickPointer = null; game.analog = null; knob.style.transform = ''; if(network.online) network.tick(); }
function moveStick(e) {
  if(e.pointerId !== stickPointer) return;
  const r = stick.getBoundingClientRect(), radius = r.width / 2 - 22;
  let x = (e.clientX-r.left-r.width/2)/radius, y = (e.clientY-r.top-r.height/2)/radius;
  const n = Math.hypot(x,y); if(n>1) { x/=n; y/=n; }
  game.analog = n<.12 ? null : {x,y}; game.target = null;
  knob.style.transform = `translate(${x*radius}px,${y*radius}px)`;
  if(network.online) network.tick();
}
stick.onpointerdown = e => { if(game.paused || stickPointer !== null) return; e.preventDefault(); stickPointer=e.pointerId; stick.setPointerCapture(e.pointerId); moveStick(e); };
stick.onpointermove = moveStick;
for(const event of ['pointerup','pointercancel','lostpointercapture']) stick.addEventListener(event,e=>{if(e.pointerId===stickPointer) resetStick();});
window.addEventListener('blur',resetStick);
document.addEventListener('visibilitychange',resetStick);
for(const button of [document.querySelector('[data-action="attack"]'),$('touch-attack')]) {
  button.addEventListener('pointerdown',event=>{
    if(game.nearestNPC() && !game.combatTarget()) return;
    heldAttack=true;button.setPointerCapture(event.pointerId);
    if(equippedWeapon(game.p).auto) game.action('attack');
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(type,()=>{heldAttack=false;});
}
$('touch-attack').onclick = () => {
  const npc = game.nearestNPC();
  if (npc) game.interact();else game.action('attack');
};
$('chat-form').onsubmit = e => {
  e.preventDefault();
  const t = $('chat-input').value.trim();
  if (t) {
    if (network.online) network.request('chat', {
      text: t
    }).catch(() => toast('Vui lòng đợi trước khi gửi tin tiếp.'));else log(`${game.p.name}: ${t}`);
  }
  $('chat-input').value = '';
  $('chat-input').blur();
};
document.querySelectorAll('[data-chat]').forEach(b => b.onclick = () => {
  document.querySelectorAll('[data-chat]').forEach(a => a.classList.toggle('active', a === b));
  if (b.dataset.chat === 'local') toast(network.online ? 'Tin nhắn được gửi tới người chơi trong phòng.' : 'Lời nhắn chỉ hiển thị trên thiết bị này. Chưa kết nối máy chủ.');
});
log('Chào mừng đến Aetheria. Hành trình của bạn bắt đầu!');
log('Hệ thống: Gặp Elara để nhận nhiệm vụ đầu tiên.');
sync();
let last = performance.now(),
  ui = 0;
function frame(now) {
  const dt = (now - last) / 1000;
  last = now;
  if(!game.paused && equippedWeapon(game.p).auto && (heldAttack || game.keys.has(' ')) && now>=nextAutoAttack) game.action('attack');
  if (!network.managed) game.update(dt);
  if(activeScreen === 'world') renderer.render(network.renderState());
  ui += dt;
  if (ui > .1) {
    sync();
    ui = 0;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
setInterval(() => game.save(storage), 5000);
window.addEventListener('pagehide', () => game.save(storage));

document.querySelectorAll('[data-screen]').forEach(b => b.onclick = () => showScreen(b.dataset.screen));
document.querySelectorAll('[data-profile]').forEach(b => b.onclick = () => panel(b.dataset.profile));
$('lobby-login').onclick = async () => {
  if(checkingSession) return;
  if(network.managed && !network.sessionChecked && network.phase!=='signed-out') {
    checkingSession=true;updateLobbySession();
    try {await network.join();} catch {toast('Chưa xác minh được phiên đăng nhập. Hãy kiểm tra kết nối rồi thử lại.');return;}
    finally {checkingSession=false;updateLobbySession();}
  }
  if(network.account && network.phase!=='signed-out') chooseRoom();
  else accountPanel();
};
$('lobby-guest').onclick=()=>chooseRoom();
$('lobby-room').onclick = roomPanel;
document.querySelector('.quest-dropdown-body').append(document.querySelector('.quest-card'));
$('lobby-info').append(document.querySelector('aside'));
$('map-tabs').innerHTML=MAPS.map(m=>`<span data-map="${m.id}">${m.name}</span>`).join('');
showScreen('lobby');
