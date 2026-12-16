import { OGRE_CAMP as CAMP,hash } from './world.js';
export function paintOgreCamp(c,r) {
  // Mossy eastern highlands, with a broad dirt arena and a road back to the forest.
  const highlands=c.createLinearGradient(1390,0,1980,0);highlands.addColorStop(0,'#66894e');highlands.addColorStop(.35,'#4f714d');highlands.addColorStop(1,'#3e5b51');
  c.fillStyle=highlands;c.fillRect(1390,0,610,1040);
  for(let i=0;i<1000;i++) {
    const x=1430+hash(i+81)*540,y=70+hash(i+127)*920;
    r(x,y,3+hash(i)*5,2,i%3?'#63835844':'#385d4744');
  }
  c.lineCap='round';c.strokeStyle='#41523e';c.lineWidth=92;c.beginPath();c.moveTo(1290,570);c.bezierCurveTo(1410,540,1450,620,1590,600);c.stroke();
  c.strokeStyle='#b0a071';c.lineWidth=62;c.stroke();
  const soil=c.createRadialGradient(CAMP.x,CAMP.y,40,CAMP.x,CAMP.y,280);
  soil.addColorStop(0,'#a49263');soil.addColorStop(.7,'#8a8258');soil.addColorStop(1,'#4f714d');
  c.fillStyle=soil;c.beginPath();c.ellipse(CAMP.x,CAMP.y,263,240,0,0,Math.PI*2);c.fill();
  for(let i=0;i<350;i++) {
    const x=1450+hash(i*3+41)*510,y=330+hash(i*7+67)*490;
    if(Math.hypot((x-CAMP.x)/1.05,y-CAMP.y)>218) continue;
    r(x,y,3+hash(i)*6,2,['#c3b57d','#7e7650','#9b8d60'][i%3]);
  }
  // Ancient stone circle, now occupied by an Ogre warlord.
  for(let i=0;i<36;i++) {
    const a=i/36*Math.PI*2,x=CAMP.boss.x+Math.cos(a)*157,y=CAMP.boss.y+Math.sin(a)*125;
    r(x-7,y-3,15,7,'#5e6653');r(x-5,y-4,11,3,'#b1ae84');
  }
  // Timber palisades leave the western approach and the arena open.
  for(let x=1490;x<1930;x+=18) for(const y of [330,830]) {
    if(y===830 && x>1660 && x<1800) continue;
    r(x+3,y+7,12,26,'#344a3766');r(x,y-30,11,41,'#634a32');r(x+2,y-35,7,38,'#937247');r(x+4,y-40,3,7,'#bea171');
  }
  for(const y of [348,812]) {r(1490,y-8,430,5,'#b29058');}
  // Red clan banners and carved gate posts.
  for(const [x,y] of [[1460,480],[1460,680],[1825,365]]) {
    r(x-3,y-54,7,61,'#4c3a2c');r(x-1,y-58,3,57,'#b39563');
    r(x+5,y-51,32,38,'#823b38');r(x+8,y-48,27,27,'#b85142');
    r(x+18,y-43,9,10,'#ebd8a0');r(x+15,y-38,15,4,'#ebd8a0');r(x+19,y-32,3,5,'#ebd8a0');r(x+25,y-32,3,5,'#ebd8a0');
  }
  // Hide tents, supply crates and abandoned wooden wheels.
  for(const [x,y] of [[1560,360],[1840,795]]) {
    r(x-55,y+4,112,18,'#283b3255');r(x-50,y-12,100,26,'#76533a');
    for(let i=0;i<9;i++) r(x-46+i*10,y-58+Math.abs(4-i)*10,10,60-Math.abs(4-i)*10,i%2?'#a67c4c':'#bd9258');
    r(x-11,y-29,23,42,'#3b3329');r(x-2,y-60,5,10,'#ded0a0');
    r(x+58,y-19,27,29,'#79583a');r(x+60,y-16,23,4,'#c19c61');r(x+69,y-18,4,28,'#ba9259');
  }
  for(const rock of CAMP.rocks) {
    const {x,y,r:radius}=rock;r(x-radius,y-4,radius*2,14,'#2d453b66');
    r(x-radius,y-radius,radius*2,radius+8,'#56675c');r(x-radius+5,y-radius-6,radius*2-10,13,'#8f9b7a');
    r(x-radius+7,y-radius+7,8,9,'#a3af87');r(x+3,y-radius+13,radius-3,8,'#66834e');
  }
  for(const fire of CAMP.fires) {
    r(fire.x-24,fire.y-3,48,13,'#394b3d');
    for(let i=0;i<8;i++) {const a=i*Math.PI/4;r(fire.x+Math.cos(a)*22-4,fire.y+Math.sin(a)*8,8,6,'#9a9b7a');}
    r(fire.x-15,fire.y,31,4,'#5a382a');r(fire.x-9,fire.y-3,19,5,'#7f4430');
  }
  // Wildflowers and amber mushrooms soften the edges of the camp.
  for(let i=0;i<130;i++) {
    const x=1450+hash(i+880)*510,y=100+hash(i+990)*890;
    if(Math.hypot(x-CAMP.x,y-CAMP.y)<278) continue;
    r(x,y,2,8,'#324e37');r(x-3,y-3,8,4,i%2?'#d0aa70':'#c3bf9e');r(x-1,y-5,4,3,'#ead5a0');
  }
  c.textAlign='center';c.font='bold 14px Georgia';c.fillStyle='#e5d6a2';c.fillText('TRẠI NANH ĐÁ',1710,300);
}
export function campAmbience(c,time,r) {
  for(const f of CAMP.fires) {
    c.save();const glow=c.createRadialGradient(f.x,f.y-8,2,f.x,f.y-8,80);glow.addColorStop(0,'#ffbd5d55');glow.addColorStop(1,'#ffbd5d00');c.fillStyle=glow;c.fillRect(f.x-80,f.y-88,160,160);c.restore();
    for(let i=0;i<5;i++) {const h=13+Math.sin(time*7+i*2)*5;r(f.x-14+i*6,f.y-h,6,h,i%2?'#ffd779':'#f58643');}
    r(f.x-4,f.y-15,8,13,'#fff0a6');
    for(let i=0;i<5;i++) {const rise=(time*16+i*11)%60;r(f.x+Math.sin(time+i)*10,f.y-rise,2,2,'#ffdc8888');}
  }
}
export function drawOgre(c,e,time,rect) {
  const face=e.face===1?1:-1,bob=Math.round(Math.sin(time*2)*2),winding=e.slamWind>0;
  if(winding || e.slamBurst>0) {
    const t=winding?1-e.slamWind/1.2:1-e.slamBurst/.65;
    c.save();c.fillStyle=winding?'#e6804433':'#ffc26022';c.strokeStyle=winding?'#ffc36b':'#ffda8e';c.lineWidth=3;
    c.beginPath();c.arc(e.slamX,e.slamY,winding?125:Math.max(1,125*t),0,Math.PI*2);c.fill();c.stroke();
    if(winding) {c.setLineDash([8,6]);c.beginPath();c.arc(e.slamX,e.slamY,Math.max(1,125*t),0,Math.PI*2);c.stroke();}
    c.restore();
  }
  const r=(x,y,w,h,color)=>rect(e.x+(face===1?x:-x-w),e.y+y+bob,w,h,color);
  const skin=e.hit>0?'#e4d6a0':'#8caa60',shade=e.hit>0?'#b5c28b':'#5d7949';
  r(-43,-3,88,14,'#1d302b66');r(-27,-25,18,28,shade);r(12,-25,19,28,shade);r(-32,-3,25,8,'#51412e');r(10,-3,27,8,'#51412e');
  r(-36,-79,73,54,shade);r(-31,-80,62,43,skin);r(-22,-63,44,24,'#a8bb75');
  r(-42,-84,25,24,'#737b68');r(-44,-88,29,8,'#aab29b');r(-39,-95,7,12,'#ddd4a4');r(-27,-96,7,12,'#ddd4a4');
  r(-44,-62,17,34,shade);r(29,-68,18,36,skin);r(-39,-34,14,14,skin);r(32,-38,15,15,shade);
  r(-31,-36,64,9,'#6d4933');r(-8,-36,17,10,'#d2af60');r(-29,-27,58,9,'#8d5a3c');
  r(-23,-107,46,32,skin);r(-18,-113,35,11,shade);r(-29,-99,11,13,shade);r(21,-99,11,13,shade);
  r(-17,-98,11,5,'#3a4633');r(6,-98,11,5,'#3a4633');r(-14,-96,5,3,'#f0c577');r(8,-96,5,3,'#f0c577');
  r(-13,-83,28,7,'#4c4431');r(-15,-90,5,14,'#f2e5bb');r(10,-90,5,14,'#f2e5bb');r(-5,-92,12,8,'#adc17d');
  const lift=winding?-43:0;r(42,-54+lift,8,58,'#8f663d');r(37,-73+lift,35,24,'#706454');r(35,-78+lift,39,8,'#c1ad80');
  for(let i=0;i<3;i++) r(40+i*12,-83+lift,5,10,'#e7d8ac');
  c.textAlign='center';c.font='bold 11px Georgia';c.fillStyle='#ffe3a0';c.fillText(e.name,e.x,e.y-135);
  rect(e.x-68,e.y-127,136,9,'#24372e');rect(e.x-66,e.y-125,132*Math.max(0,e.hp/e.maxHp),5,'#bc6a42');
  if(winding) {c.font='bold 10px sans-serif';c.fillStyle='#ffda8d';c.fillText('DẬM ĐẤT · NÉ VÒNG TRÒN!',e.x,e.y-147);}
}
