export const YUNA_CABIN=Object.freeze({x:4020,y:745,w:170,h:120,outside:{x:4105,y:890},fire:{x:4175,y:925}});
export const SNOW=Object.freeze({id:'snow',name:'Bắc Phong · Rừng Tuyết',x:3600,y:0,w:1200,h:1040,entry:{x:4200,y:940},boss:{x:4200,y:260}});
const rand=n=>{const v=Math.sin(n*127.1+71.7)*43758.5453;return v-Math.floor(v);};
const MOB_POINTS=[[3880,790],[4500,770],[3970,620],[4440,560],[3860,410],[4530,350],[4080,490],[4340,690]];
export const SNOW_PINES=Array.from({length:95},(_,i)=>({x:SNOW.x+45+rand(i+1)*1110,y:90+rand(i+200)*870,size:.7+rand(i+400)*.8})).filter(t=>!(Math.abs(t.x-4200)<105 || Math.hypot(t.x-4200,t.y-260)<230 || (t.x>3990 && t.x<4260 && t.y>700 && t.y<985) || MOB_POINTS.some(([x,y])=>Math.hypot(t.x-x,t.y-y)<45)));
export function snowBlocked(x,y){const h=YUNA_CABIN;return (x>h.x && x<h.x+h.w && y>h.y+30 && y<h.y+h.h) || Math.hypot(x-h.fire.x,y-h.fire.y)<18 || x<SNOW.x+25 || x>SNOW.x+SNOW.w-25 || y<45 || y>1015 || SNOW_PINES.some(t=>Math.hypot(x-t.x,y-t.y)<15*t.size);}
export function snowEnemies(){
 const points=MOB_POINTS;
 return points.map(([x,y],i)=>({id:100+i,type:i<6?'snowWolf':'iceGolem',name:i<6?'Sói Tuyết':'Hộ Vệ Băng',x,y,homeX:x,homeY:y,hp:i<6?160:320,maxHp:i<6?160:320,damage:i<6?20:30,speed:i<6?78:40,goldReward:i<6?28:45,xpReward:i<6?65:110,dead:0,hit:0,attackTimer:0,phase:i})).concat([{id:110,type:'frostKing',name:'Boreas · Vua Băng Giá',boss:true,x:4200,y:260,homeX:4200,homeY:260,hp:3600,maxHp:3600,damage:38,speed:50,reach:65,goldReward:900,xpReward:2000,dead:0,hit:0,attackTimer:0,phase:0,frostCd:3,frostWind:0}]);
}
export function paintSnow(c){
 c.save();c.beginPath();c.rect(SNOW.x,0,SNOW.w,SNOW.h);c.clip();
 c.fillStyle='#d9e9ed';c.fillRect(SNOW.x,0,SNOW.w,SNOW.h);
 for(let i=0;i<550;i++){c.fillStyle=i%3?'#f1f8f5':'#b9d2df';c.fillRect(SNOW.x+rand(i+600)*1200,rand(i+800)*1040,4+rand(i)*15,2);}
 // Sheltered trail, icy arena and northern mountain ridge.
 c.strokeStyle='#bbd2db';c.lineWidth=85;c.beginPath();c.moveTo(4200,1040);c.bezierCurveTo(4150,800,4270,540,4200,270);c.stroke();
 c.fillStyle='#bddce7';c.beginPath();c.ellipse(4200,270,220,175,0,0,Math.PI*2);c.fill();
 c.strokeStyle='#effbff';c.lineWidth=3;c.beginPath();c.moveTo(4100,180);c.lineTo(4190,260);c.lineTo(4150,365);c.moveTo(4190,260);c.lineTo(4315,220);c.stroke();
 for(let i=0;i<9;i++){const x=SNOW.x+i*155;c.fillStyle=i%2?'#718eab':'#8ea9bc';c.beginPath();c.moveTo(x-50,100);c.lineTo(x+75,-60);c.lineTo(x+210,100);c.fill();c.fillStyle='#f4fbfc';c.beginPath();c.moveTo(x+26,6);c.lineTo(x+75,-60);c.lineTo(x+127,8);c.lineTo(x+85,-8);c.lineTo(x+64,12);c.fill();}
 for(const t of SNOW_PINES){c.save();c.translate(t.x,t.y);c.scale(t.size,t.size);c.fillStyle='#7396ad44';c.beginPath();c.ellipse(8,4,33,10,0,0,Math.PI*2);c.fill();c.fillStyle='#6b6660';c.fillRect(-5,-25,10,29);for(let j=0;j<3;j++){let y=-105+j*27,w=22+j*12;c.fillStyle=j%2?'#285963':'#356b72';c.beginPath();c.moveTo(0,y);c.lineTo(-w,y+49);c.lineTo(w,y+49);c.fill();c.fillStyle='#f2faf7';c.beginPath();c.moveTo(0,y-2);c.lineTo(-w*.8,y+33);c.lineTo(-4,y+27);c.lineTo(7,y+34);c.lineTo(w*.8,y+33);c.fill();}c.restore();}
 c.textAlign='center';c.font='bold 16px sans-serif';c.fillStyle='#3b617a';c.fillText('BẮC PHONG',4200,115);c.font='bold 12px sans-serif';c.fillText('↓ Trở về Làng Ánh Dương',4200,995);
 const h=YUNA_CABIN;c.fillStyle='#63849944';c.fillRect(h.x-10,h.y+h.h-8,h.w+30,24);
 c.fillStyle='#725847';c.fillRect(h.x,h.y+30,h.w,h.h-30);
 for(let y=h.y+35;y<h.y+h.h;y+=13){c.fillStyle='#9c7956';c.fillRect(h.x+2,y,h.w-4,3);}
 c.fillStyle='#344c5c';c.beginPath();c.moveTo(h.x-18,h.y+38);c.lineTo(h.x+h.w/2,h.y-38);c.lineTo(h.x+h.w+18,h.y+38);c.fill();
 c.fillStyle='#f0f8f8';c.beginPath();c.moveTo(h.x-18,h.y+31);c.lineTo(h.x+h.w/2,h.y-38);c.lineTo(h.x+h.w+18,h.y+31);c.lineTo(h.x+h.w+5,h.y+31);c.lineTo(h.x+h.w/2,h.y-15);c.lineTo(h.x-2,h.y+34);c.fill();
 c.fillStyle='#566273';c.fillRect(h.x+120,h.y-42,19,40);c.fillStyle='#edf8fa';c.fillRect(h.x+115,h.y-45,29,7);
 for(const x of [h.x+18,h.x+120]){c.fillStyle='#3a4144';c.fillRect(x,h.y+52,30,31);c.fillStyle='#ffd391';c.fillRect(x+3,h.y+55,24,25);c.fillStyle='#785a43';c.fillRect(x+14,h.y+55,3,25);c.fillRect(x+3,h.y+67,24,3);}
 c.fillStyle='#453c36';c.fillRect(h.outside.x-17,h.y+61,34,59);c.fillStyle='#927353';c.fillRect(h.outside.x-14,h.y+64,28,56);c.fillStyle='#edce81';c.fillRect(h.outside.x+7,h.y+92,4,4);
 c.fillStyle='#c8dce4';c.fillRect(h.outside.x-24,h.y+h.h,48,9);c.font='bold 11px sans-serif';c.fillStyle='#34556c';c.fillText('NHÀ CỦA YUNA',h.outside.x,h.y+h.h+35);
 c.restore();
}
export function drawSnowEnemy(c,e,time){
 const boss=e.type==='frostKing',wolf=e.type==='snowWolf',s=boss?2:1;
 c.save();c.translate(e.x,e.y);c.scale(s,s);const bob=Math.sin(time*3+e.phase)*2;
 c.fillStyle='#254c6c44';c.beginPath();c.ellipse(0,2,wolf?25:28,8,0,0,7);c.fill();
 const r=(x,y,w,h,col)=>{c.fillStyle=e.hit>0?'#fff6cf':col;c.fillRect(x,y+bob,w,h);};
 if(wolf){r(-25,-26,44,21,'#eaf4f8');r(-30,-21,17,13,'#adc7db');r(10,-39,23,24,'#f4fbff');r(28,-29,13,11,'#c1d9e7');r(11,-48,7,15,'#7bacc4');r(27,-46,7,12,'#8bb8ca');r(25,-34,4,4,'#46a9ed');r(36,-28,5,4,'#2b5067');r(-19,-8,7,12,'#9eb9cb');r(10,-8,7,12,'#9eb9cb');}
 else{r(-22,-52,44,40,boss?'#d9e8ef':'#82b8d1');r(-30,-48,12,35,'#b7d5e4');r(20,-48,12,35,'#b7d5e4');r(-18,-14,13,17,'#7bacc7');r(7,-14,13,17,'#7bacc7');r(-17,-77,34,29,'#e9f3f6');r(-12,-65,6,5,'#267db1');r(7,-65,6,5,'#267db1');r(-7,-55,14,4,'#41667b');r(-5,-43,10,13,'#54c6f1');if(boss){for(let i=0;i<5;i++)r(-20+i*9,-92+(i%2)*5,6,18,'#72cbed');r(-22,-78,44,5,'#c8e9f6');}}
 c.restore();
 if(boss && e.frostWind>0){c.save();c.strokeStyle='#388dce';c.fillStyle='#64c8ff33';c.lineWidth=3;c.beginPath();c.arc(e.frostX,e.frostY,155,0,7);c.fill();c.stroke();c.restore();}
 c.save();c.textAlign='center';c.font=boss?'bold 12px sans-serif':'10px sans-serif';c.lineWidth=3;c.strokeStyle='#244760';c.strokeText(e.name,e.x,e.y-(boss?198:95));c.fillStyle='#effaff';c.fillText(e.name,e.x,e.y-(boss?198:95));const width=boss?130:48;c.fillStyle='#365772';c.fillRect(e.x-width/2,e.y-(boss?188:85),width,6);c.fillStyle='#66cfef';c.fillRect(e.x-width/2,e.y-(boss?188:85),width*Math.max(0,e.hp/e.maxHp),6);c.restore();
}

export function drawRiflewoman(c,n,time=0){
 const facing=n.facing||1,bob=time?Math.sin(time*12)*1.5:0;
 c.save();c.translate(n.x,n.y);c.scale(facing,1);
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 c.fillStyle='#28537255';c.beginPath();c.ellipse(0,2,20,6,0,0,7);c.fill();
 r(-10,-23,8,25+bob,'#33495e');r(3,-23,8,25-bob,'#33495e');r(-12,-4+bob,12,7,'#283746');r(2,-4-bob,13,7,'#283746');
 r(-14,-45,28,25,'#376682');r(-11,-42,22,21,'#638da7');r(-15,-47,30,6,'#e1f0ef');r(-12,-24,24,4,'#d1bd8c');
 r(-15,-65,26,20,'#25313f');r(-19,-59,8,29,'#273546');r(-11,-62,21,17,'#edc4aa');r(-13,-67,25,8,'#263646');r(-12,-61,6,10,'#263646');r(3,-56,3,3,'#315c79');r(4,-48,5,1,'#b97b83');
 r(-15,-39,6,15,'#628ca5');r(-10,-29,22,5,'#e5bda4');r(10,-40,7,16,'#38637a');r(14,-28,8,5,'#edc4aa');
 // Rifle held across both arms, with a long barrel and scope.
 r(-8,-32,22,7,'#806047');r(10,-34,24,7,'#344552');r(32,-32,25,3,'#293746');r(50,-34,4,4,'#293746');r(17,-40,14,5,'#1e303e');r(20,-35,3,3,'#263b49');r(14,-27,5,8,'#293746');r(1,-28,8,4,'#ecc5aa');r(23,-30,7,5,'#ecc5aa');
 c.restore();
}

export function drawYunaCampfire(c,time){
 const {fire,x,y}=YUNA_CABIN;
 c.save();c.translate(fire.x,fire.y);
 const glow=c.createRadialGradient(0,-12,2,0,-12,62);glow.addColorStop(0,'#ffcc6966');glow.addColorStop(1,'#ffb84700');c.fillStyle=glow;c.fillRect(-65,-78,130,130);
 c.fillStyle='#798b98';for(let i=0;i<9;i++){const a=i*Math.PI*2/9;c.beginPath();c.ellipse(Math.cos(a)*18,Math.sin(a)*8,6,4,0,0,7);c.fill();}
 c.strokeStyle='#75513c';c.lineWidth=6;c.beginPath();c.moveTo(-12,-1);c.lineTo(12,4);c.moveTo(12,-1);c.lineTo(-12,4);c.stroke();
 for(let i=0;i<3;i++){const sway=Math.sin(time*7+i)*3;c.fillStyle=['#e87538','#ffc15d','#fff1ae'][i];c.beginPath();c.moveTo(-12+i*4,1);c.quadraticCurveTo(-15+i*3,-14, sway+i*2,-33+i*7);c.quadraticCurveTo(15-i*3,-12,12-i*4,1);c.fill();}
 for(let i=0;i<4;i++){const rise=(time*17+i*13)%55;c.fillStyle=`rgba(203,217,223,${.25*(1-rise/55)})`;c.beginPath();c.arc(Math.sin(time+i)*8,-40-rise,5+rise/6,0,7);c.fill();}
 c.restore();
}
