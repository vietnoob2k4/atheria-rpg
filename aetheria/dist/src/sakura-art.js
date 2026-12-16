import { hash, SAMURAI_ARENA } from './world.js';

export function paintSakuraLand(c,r,WORLD) {
  const x0=1980,w=WORLD.width-x0;
  // Rose-colored earth and pale petals distinguish the eastern garden.
  const turf=c.createLinearGradient(x0,0,WORLD.width,950);
  turf.addColorStop(0,'#bf879b');turf.addColorStop(.55,'#dca6b8');turf.addColorStop(1,'#b57d98');
  c.fillStyle=turf;c.fillRect(x0,0,w,WORLD.height);
  for(let i=0;i<1500;i++) {
    const x=x0+hash(i*13+4)*w,y=hash(i*17+9)*WORLD.height;
    r(x,y,2,2,['#ffe0e855','#935f7c22','#eec3d344'][i%3]);
  }
  // Curving edges soften the transition from the western highlands.
  const edge=c.createLinearGradient(1960,0,2050,0);edge.addColorStop(0,'#3e5b51');edge.addColorStop(1,'#3e5b5100');c.fillStyle=edge;c.fillRect(1960,0,90,WORLD.height);
  const road=()=>{c.beginPath();c.moveTo(1910,530);c.bezierCurveTo(2100,530,2190,555,2310,520);c.bezierCurveTo(2490,490,2730,550,2910,520);c.bezierCurveTo(3060,500,3180,520,SAMURAI_ARENA.x,520);};
  c.lineCap='round';road();c.strokeStyle='#9c7888';c.lineWidth=91;c.stroke();
  c.strokeStyle='#8f9b80';c.lineWidth=79;c.stroke();c.strokeStyle='#c0baa0';c.lineWidth=64;c.stroke();
  // Individual limestone pavers follow the walk rather than cover the whole floor.
  for(let x=1940;x<SAMURAI_ARENA.x-120;x+=26) {
    const y=528+Math.sin((x-1920)/130)*10;
    r(x,y-23,23,20,'#d4cfb2');r(x+3,y+1,23,22,'#b1b49a');r(x,y-23,23,2,'#e5dfc2');
  }
  c.save();c.translate(SAMURAI_ARENA.x-2600,SAMURAI_ARENA.y-520);
  // Boss court: a broad open circle with a readable perimeter and restrained runes.
  c.fillStyle='#2a4244';c.beginPath();c.ellipse(2600,520,173,153,0,0,Math.PI*2);c.fill();
  c.fillStyle='#84958d';c.beginPath();c.ellipse(2600,520,161,141,0,0,Math.PI*2);c.fill();
  c.fillStyle='#6c807b';c.beginPath();c.ellipse(2600,520,148,128,0,0,Math.PI*2);c.fill();
  c.save();c.beginPath();c.ellipse(2600,520,148,128,0,0,Math.PI*2);c.clip();
  for(let row=0;row<11;row++) for(let col=0;col<10;col++) {
    const x=2430+col*36+(row%2?18:0),y=375+row*29;
    r(x,y,34,27,(row+col)%3?'#7c8c82':'#89978a');r(x,y,34,1,'#a8b29b66');
  }c.restore();
  c.strokeStyle='#b5c6b0';c.lineWidth=2;c.beginPath();c.ellipse(2600,520,121,101,0,0,Math.PI*2);c.stroke();
  for(let i=0;i<12;i++) {const a=i*Math.PI/6;const x=2600+Math.cos(a)*137,y=520+Math.sin(a)*117;r(x-3,y-3,6,6,'#c8dbbd');r(x-1,y-1,2,2,'#8dd8d3');}
  c.restore();
  // Raked gravel sanctuary north of the main route.
  c.fillStyle='#344e48';c.fillRect(2178,204,236,159);c.fillStyle='#b9bca4';c.fillRect(2185,211,222,145);
  for(let y=218;y<350;y+=9) {c.strokeStyle='#929e8c';c.lineWidth=1;c.beginPath();c.moveTo(2192,y);c.bezierCurveTo(2240,y-10,2330,y+12,2400,y);c.stroke();}
  function stone(x,y,size) {
    c.fillStyle='#19343244';c.beginPath();c.ellipse(x+5,y+5,size*1.2,size*.42,0,0,Math.PI*2);c.fill();
    c.beginPath();c.moveTo(x-size,y);c.lineTo(x-size*.7,y-size*.8);c.lineTo(x+size*.4,y-size);c.lineTo(x+size,y-size*.25);c.lineTo(x+size*.8,y+4);c.closePath();c.fillStyle='#526661';c.fill();
    c.beginPath();c.moveTo(x-size*.7,y-size*.8);c.lineTo(x+size*.4,y-size);c.lineTo(x+size*.15,y-size*.32);c.lineTo(x-size*.6,y-size*.2);c.closePath();c.fillStyle='#a0ac94';c.fill();
    r(x-size*.6,y-3,size*.7,4,'#729268');
  }
  stone(2245,274,22);stone(2342,318,30);
  // Sakura Shrine (Đền Anh Đào) at (2320, 395)
  const sx = 2320, sy = 395;
  r(sx - 44, sy - 6, 88, 30, '#8d867e');
  r(sx - 38, sy - 42, 76, 38, '#d9534f');
  r(sx - 48, sy - 54, 96, 14, '#2d242c');
  r(sx - 40, sy - 62, 80, 10, '#443742');
  r(sx - 12, sy - 26, 24, 24, '#2a1d24');
  r(sx - 6, sy + 12, 12, 10, '#d4af37');
  r(sx - 2, sy - 14, 4, 26, '#ff9ac8');
  r(sx - 1, sy - 14, 2, 24, '#ffffff');
  // Gate uprights sit clear of the western arrival and of Ayaka.
  for(const x of [2030,2110]) {r(x+3,490,14,12,'#29423f');r(x,414,12,86,'#743b35');r(x+2,414,5,82,'#c66a4e');r(x-2,493,16,8,'#a6aa8e');}
  r(2017,410,121,10,'#b85e48');r(2023,431,109,6,'#a34d3d');r(2010,401,133,8,'#283d40');r(2025,397,102,5,'#465353');r(2068,416,17,22,'#dfc58e');
  // Faceted blossom crowns, layered branches, scattered petals only near trees.
  const blossomTrees=[];
  function tree(...args) {blossomTrees.push(args);}
  function paintTree(tx,ty,s,seed) {
    c.save();c.translate(tx,ty);c.scale(s,s);
    c.fillStyle='#172f3540';c.beginPath();c.ellipse(7,1,52,15,0,0,Math.PI*2);c.fill();
    c.strokeStyle='#382d35';c.lineWidth=12;c.lineCap='round';c.beginPath();c.moveTo(0,0);c.lineTo(-3,-48);c.lineTo(-27,-79);c.moveTo(-3,-38);c.lineTo(27,-75);c.moveTo(-2,-53);c.lineTo(4,-94);c.stroke();
    c.strokeStyle='#8d685d';c.lineWidth=4;c.beginPath();c.moveTo(-3,-1);c.lineTo(-7,-49);c.lineTo(-26,-76);c.stroke();
    for(const [lobe,[baseX,baseY,baseR]] of [[-28,-78,32],[28,-77,32],[0,-100,38],[-6,-68,26]].entries()) {
      const cx=baseX+(hash(seed+lobe*17)-.5)*16,cy=baseY+(hash(seed+lobe*23)-.5)*15,rad=baseR*(.8+hash(seed+lobe*7)*.45);
      c.fillStyle='#814c63';c.beginPath();c.ellipse(cx,cy,rad,rad*.72,0,0,Math.PI*2);c.fill();
      for(let i=0;i<26;i++) {
        const a=hash(i*7+seed+cx)*Math.PI*2,d=Math.sqrt(hash(i*13+seed))*rad*.85;
        const x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d*.65;
        c.fillStyle=['#c97c99','#e8a4b6','#f5c4cc','#b76487'][i%4];c.beginPath();c.arc(x,y,7+hash(i+seed)*6,0,Math.PI*2);c.fill();
      }
    }
    c.restore();
    for(let i=0;i<45;i++) {const x=tx+(hash(i+seed)-.5)*100*s,y=ty+(hash(i*3+seed)-.5)*40*s;r(x,y,3,1,'#dfb2b666');}
  }
  for(const [i,t] of [[2060,300,.85],[2200,140,1],[2420,170,1.05],[2650,275,1],[2100,730,.95],[2290,790,1.1],[2490,760,.9],[2740,780,1],[2860,275,1],[3010,760,1.1],[3190,240,1.1],[3470,770,1],[3500,290,.9]].entries()) tree(...t,100+i*31);
  // Seeded variation stays identical on every client and between visits.
  for(let i=0;i<48;i++) {
    const seed=4100+i*43;
    const x=2020+hash(seed)*(WORLD.width-2080),y=130+hash(seed+13)*820;
    if(Math.abs(y-525)<115 || Math.hypot(x-SAMURAI_ARENA.x,y-SAMURAI_ARENA.y)<225) continue;
    if(x>2150 && x<2430 && y>175 && y<375) continue;
    tree(x,y,.62+hash(seed+9)*.83,seed);
  }
  for(let i=0;i<700;i++) {
    const x=2010+hash(i*29+188)*(WORLD.width-2040),y=80+hash(i*37+281)*890;
    if(Math.abs(y-525)<65 || Math.hypot(x-SAMURAI_ARENA.x,y-SAMURAI_ARENA.y)<180) continue;
    const size=1+Math.floor(hash(i+72)*3);
    r(x,y,size+1,size,['#ffe0e8aa','#f8c8d7aa','#9f607b55'][i%3]);
  }
  for(const [x,y] of [[2140,470],[2160,610],[2410,450],[2440,620],[2520,335],[2700,700],[2850,465],[2940,600],[3130,390],[3470,670]]) {
    r(x-10,y+3,24,8,'#213c3b55');r(x-6,y-13,12,23,'#829486');r(x-11,y-32,22,20,'#4a615d');r(x-6,y-28,12,10,'#f6db9f');r(x-17,y-35,34,5,'#abb49b');r(x-10,y-41,20,6,'#63796c');r(x-12,y+7,27,5,'#a3ae95');
  }
  // Border stones, shrubs and reeds frame the route but leave combat space empty.
  for(const [x,y,s] of [[2000,180,25],[2140,820,22],[2480,245,30],[2750,300,20],[2580,850,32],[2290,930,24],[3020,210,30],[3450,830,28]]) stone(x,y,s);
  for(let i=0;i<90;i++) {
    const x=2005+hash(i*7+880)*(w-35),y=hash(i*17+40)*1000;
    if(y>350 && y<700) continue;
    r(x,y,2,11,'#254c46');r(x+3,y+3,2,8,'#71906d');
  }
  blossomTrees.sort((a,b)=>a[1]-b[1]).forEach(args=>paintTree(...args));
  c.textAlign='center';c.font='12px Georgia';c.fillStyle='#d6dfc5';c.fillText('VƯỜN ANH ĐÀO · LỐI VÀO VÕ ĐÀI',2310,430);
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
