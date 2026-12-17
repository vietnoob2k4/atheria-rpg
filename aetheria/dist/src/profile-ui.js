import { drawGearIcon } from './hero-art.js';
import { WEAPONS, ownedWeapons, weaponId } from './weapons.js';
import { GEAR, GEAR_SLOTS } from './equipment.js';
import { PETS } from './pets.js';
import { drawWeapon } from './weapon-art.js';
import { drawPet } from './pet-art.js';
export function statIcon(kind) {
 const paths={health:'M12 21 3 12C-3 4 7-1 12 6c5-7 15-2 9 6Z',attack:'m14 3 7-2-2 7-9 9-3-3Zm-9 9 7 7M3 21l5-5',defense:'M12 2 3 6v6c0 5 9 10 9 10s9-5 9-10V6Z',mana:'M12 2S4 11 4 16a8 8 0 0 0 16 0c0-5-8-14-8-14Z'};
 return `<svg class="stat-icon ${kind}" viewBox="0 0 24 25" aria-hidden="true"><path d="${paths[kind]}"/></svg>`;
}
export function drawPortrait(canvas,renderer,p) {
 const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);c.imageSmoothingEnabled=false;
 c.save();c.translate(canvas.width/2,canvas.height-32);c.scale(3,3);
 c.fillStyle='#72c7bc33';c.beginPath();c.ellipse(0,0,23,7,0,0,Math.PI*2);c.fill();
 renderer.person(c,0,0,'#709b9c',0,1,true,weaponId(p),p);c.restore();
}
export function inventoryView(root,p,{portrait,act,gold}) {
 const items=[...['unarmed',...ownedWeapons(p).filter(id=>id!=='unarmed')].map(id=>({id:'weapon:'+id,kind:'weapons',name:WEAPONS[id].name,description:WEAPONS[id].strength,art:id,equipped:weaponId(p)===id,damage:WEAPONS[id].damage+WEAPONS[id].scaling*p.level+(p.attributes?.attack || 0)})),
 ...(p.potions>0?[{id:'potion',kind:'supplies',name:'Bình máu',icon:'♥',count:p.potions,description:'Hồi 80 HP, tối đa bằng máu tối đa.'}]:[]),
 ...(p.mpPotions>0?[{id:'mana',kind:'supplies',name:'Bình mana',icon:'◆',count:p.mpPotions,description:'Hồi 60 MP, tối đa bằng mana tối đa.'}]:[]),
 ...(p.gear || []).filter(id=>GEAR[id]).map(id=>({id:'gear:'+id,kind:'equipment',name:GEAR[id].name,gear:id,slot:GEAR[id].slot,icon:{armor:'⬡',helmet:'♜',cape:'◈',boots:'♟',shield:'⛨'}[GEAR[id].slot],equipped:p.equippedGear?.[GEAR[id].slot]===id,description:GEAR[id].description})),
 ...(p.pets || []).map(id=>({id:'pet:'+id,kind:'pets',name:PETS[id].name,description:PETS[id].description,pet:id,equipped:p.pet===id})),
 ...(p.horse?[{id:'horse',kind:'equipment',name:'Ngựa đồng hành',icon:'♞',equipped:p.mounted,description:'Khi cưỡi: +80 máu tối đa, tốc độ di chuyển tăng 50%.'}]:[])];
 root.innerHTML=`<div class="inventory-heading"><div><div class="eyebrow">HÀNH TRANG CÁ NHÂN</div><h2>Túi của hiệp sĩ</h2></div><span class="coin-purse">◈ ${gold} vàng</span></div><div class="rpg-inventory"><section class="equipment-pane"><div class="eyebrow">ĐANG TRANG BỊ</div><div class="paper-doll"><canvas id="bag-portrait" width="220" height="280" aria-label="Nhân vật và vũ khí đang trang bị"></canvas><button class="gear-slot weapon-slot" title="Vũ khí đang cầm" data-select="weapon:${weaponId(p)}">⚔<small>Vũ khí</small></button><button class="gear-slot armor-slot" title="Giáp đang mặc" ${p.equippedGear?.armor?`data-select="gear:${p.equippedGear.armor}"`:'disabled'}>⬡<small>${p.armor?'Giáp '+p.armor:'Chưa có giáp'}</small></button><button class="gear-slot pet-slot" ${p.pet?`data-select="pet:${p.pet}"`:'disabled'}>✿<small>${p.pet?PETS[p.pet].name:'Ô thú cưng'}</small></button></div><div class="gear-accessories">${['helmet','cape','boots','shield'].map(slot=>`<button class="gear-slot accessory-slot" ${p.equippedGear?.[slot]?`data-select="gear:${p.equippedGear[slot]}"`:"disabled"}>${{helmet:"♜",cape:"◈",boots:"♟",shield:"⛨"}[slot]}<small>${GEAR_SLOTS[slot]}</small></button>`).join('')}</div><p class="equipment-note">Vũ khí · Mũ · Giáp · Áo choàng · Giày · Khiên · Thú cưng</p></section><section class="bag-pane"><div class="bag-filters" role="group" aria-label="Lọc hành trang">${[['all','Tất cả'],['weapons','Vũ khí'],['equipment','Trang bị'],['supplies','Vật phẩm'],['pets','Thú cưng']].map(([id,name])=>`<button data-filter="${id}" aria-pressed="${id==='all'}">${name}</button>`).join('')}</div><div id="bag-grid" class="bag-grid"></div><p class="bag-note">Chọn một ô để xem chi tiết · Chỉ hiển thị đồ đã sở hữu</p></section><section id="item-detail" class="item-detail" aria-live="polite"></section></div>`;
 portrait(root.querySelector('#bag-portrait'));
 function art(scope) {
  scope.querySelectorAll('[data-gear-art]').forEach(canvas=>drawGearIcon(canvas,canvas.dataset.gearArt));
  scope.querySelectorAll('[data-art]').forEach(canvas=>{const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.scale(.75,.75);drawWeapon(c,canvas.dataset.art,30,51);});
  scope.querySelectorAll('[data-pet]').forEach(canvas=>{const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.scale(.75,.75);drawPet(c,{kind:canvas.dataset.pet,x:36,y:55,facing:1},0,(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);});});
 }
 const icon=item=>item.gear?`<canvas width="64" height="64" data-gear-art="${item.gear}" aria-label="${item.name}"></canvas>`:item.art?`<canvas width="62" height="52" data-art="${item.art}" aria-label="${item.name}"></canvas>`:item.pet?`<canvas width="62" height="52" data-pet="${item.pet}" aria-label="${item.name}"></canvas>`:`<span class="bag-glyph ${item.id}">${item.icon}</span>`;
 let selected=items[0].id;
 function select(id) {
  const item=items.find(i=>i.id===id);if(!item)return;selected=id;
  root.querySelectorAll('.bag-slot').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.select===id)));
  const detail=root.querySelector('#item-detail');
  detail.innerHTML=`<div class="detail-art">${icon(item)}</div><small>${item.equipped?'ĐANG TRANG BỊ':'TRONG HÀNH TRANG'}</small><h3>${item.name}</h3>${item.damage?`<div class="detail-power">${statIcon('attack')} ${item.damage} sát thương</div>`:''}<p>${item.description}</p>${item.count?`<p>Số lượng: ${item.count}</p>`:''}<button class="primary" id="item-action" ${item.equipped && !item.pet && !item.gear && item.id!=='horse'?'disabled':''}>${item.pet?(item.equipped?'Cất thú cưng':'Cho đi theo'):item.id==='horse'?(p.mounted?'Xuống ngựa':'Lên ngựa'):item.gear?(item.equipped?'Tháo trang bị':'Trang bị'):item.equipped?'Đang sử dụng':item.art?'Trang bị':'Sử dụng'}</button>`;
  art(detail);detail.querySelector('#item-action').onclick=()=>act(item);
 }
 function grid(filter='all') {
  const visible=items.filter(i=>filter==='all'||i.kind===filter);
  const grid=root.querySelector('#bag-grid');grid.innerHTML=visible.map(item=>`<button class="bag-slot ${item.equipped?'is-equipped':''}" data-select="${item.id}" title="${item.name}" aria-label="${item.name}${item.equipped?' · Đang trang bị':''}" aria-pressed="${selected===item.id}">${icon(item)}${item.count?`<b class="stack-count">${item.count}</b>`:''}${item.equipped?'<span class="equipped-mark">◆</span>':''}</button>`).join('')+Array.from({length:Math.max(0,24-visible.length)},()=>'<div class="bag-slot empty" aria-hidden="true"></div>').join('');
  art(grid);grid.querySelectorAll('[data-select]').forEach(b=>b.onclick=()=>select(b.dataset.select));
 }
 root.querySelectorAll('.gear-slot[data-select]').forEach(b=>b.onclick=()=>select(b.dataset.select));
 root.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{root.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));grid(b.dataset.filter);});
 grid();select(selected);
}
