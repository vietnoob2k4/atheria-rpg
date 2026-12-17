import {YUNA_CABIN} from './snow.js';
export const HOME=Object.freeze({width:800,height:600,spawn:{x:400,y:480},exit:{x:400,y:540},outside:{x:150,y:275},building:{x:80,y:145,width:140,height:110},furniture:[{x:95,y:120,w:130,h:160},{x:600,y:115,w:100,h:80},{x:325,y:180,w:150,h:85},{x:90,y:355,w:95,h:65},{x:600,y:340,w:100,h:90}]});
export function homeBlocked(x,y) {
 return x<65 || x>735 || y<105 || y>550 || HOME.furniture.some(f=>x>f.x-12 && x<f.x+f.w+12 && y>f.y-8 && y<f.y+f.h+8);
}
export function homePortal(p) {
 if(p.scene==='home')return Math.hypot(p.x-HOME.exit.x,p.y-HOME.exit.y)<60?{id:'home-exit',name:p.homeId==='yuna'?'Ra ngoài Bắc Phong':'Ra khỏi nhà',portal:true,...HOME.exit}:null;
 if(p.scene && p.scene!=='world')return null;
 for(const [id,name,point] of [['yuna-home-entry','Vào nhà của Yuna',YUNA_CABIN.outside],['home-entry','Vào nhà của bạn',HOME.outside]])
  if(Math.hypot(p.x-point.x,p.y-point.y)<60)return {id,name,portal:true,...point};
 return null;
}
export function paintHome(c,homeId='player') {
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 r(0,0,800,600,'#101c29');r(40,45,720,525,'#283c43');r(54,75,692,480,'#8c6b4d');
 for(let y=100;y<550;y+=24) for(let x=60;x<740;x+=90) {r(x+(y%48?0:30),y,88,22,(x+y)%3?'#a58158':'#94704f');r(x,y+1,86,1,'#c39d6a66');}
 // Raised back wall, beams and framed windows.
 r(42,45,716,60,'#d6c7a5');r(42,45,716,9,'#70513e');r(42,95,716,10,'#644938');
 for(const x of [46,252,536,744]) {r(x,48,10,54,'#6b503e');r(x+2,50,3,42,'#a27e56');}
 for(const x of [112,610]) {r(x,58,76,34,'#5b493b');r(x+5,61,66,26,'#79aeb5');r(x+36,61,4,26,'#d8c9a1');r(x+5,74,66,3,'#d8c9a1');}
 r(50,105,10,445,'#5d4738');r(740,105,10,445,'#5d4738');
 // Bed with pillows, folded blanket and warm timber frame.
 r(91,120,138,165,'#4e3933');r(100,128,120,148,'#e1d4b6');r(103,130,114,41,'#ece5cb');r(111,138,42,24,'#fff2d6');r(163,138,42,24,'#fff2d6');
 r(103,174,114,95,'#467c89');r(108,179,8,84,'#71a7a8');r(103,258,114,11,'#c5b986');r(95,122,9,160,'#8e6747');
 // Dining table and chairs.
 r(333,192,150,82,'#3e302966');r(325,180,150,76,'#6e4c34');r(328,181,144,62,'#bf9865');r(333,184,134,2,'#dfbb85');
 for(const x of [335,435]) {r(x,146,26,29,'#775438');r(x+3,148,20,6,'#bc9461');r(x,267,26,28,'#775438');r(x+3,270,20,6,'#bc9461');}
 r(378,198,33,26,'#d7caaa');r(383,202,23,18,'#f1e3be');r(421,199,12,15,'#8cae9d');
 // Fireplace and brass hearth.
 r(600,112,100,88,'#5a5b53');r(608,124,84,68,'#91917c');r(622,141,55,46,'#322e30');r(628,167,44,11,'#b05b38');r(636,151,12,26,'#efb45b');r(650,144,12,33,'#ffe0a0');r(665,157,8,20,'#e68c41');r(592,191,116,9,'#b2a78b');
 // Chest, bookcase and carpet.
 r(90,355,95,65,'#4f3b2f');r(95,360,85,47,'#9c7347');r(95,369,85,5,'#d0a460');r(131,368,13,18,'#e2c580');
 r(600,340,100,90,'#563d30');r(606,346,88,77,'#805d42');
 for(let shelf=0;shelf<2;shelf++) for(let i=0;i<7;i++)r(611+i*11,351+shelf*36,8,27,['#7d9c88','#b07a65','#d5bc84','#6792a2'][i%4]);r(603,380,94,5,'#c19b65');
 r(267,333,266,117,'#513d47');r(273,339,254,105,'#9c6163');r(280,346,240,91,'#b88177');r(287,352,226,79,'#884e5b');
 // Front entrance and small plants.
 r(60,550,680,12,'#594334');r(366,545,68,17,'#c4ac7e');r(372,552,56,10,'#e2c999');
 for(const [x,y] of [[270,117],[535,117]]) {r(x, y,27,24,'#a77752');r(x-2,y-7,31,10,'#c99c6f');r(x+10,y-32,5,28,'#5a8859');r(x-3,y-25,17,10,'#81a86c');r(x+14,y-35,18,10,'#a4ba7c');}
 c.textAlign='center';c.font='bold 14px Georgia';c.fillStyle='#f6e5ba';c.fillText(homeId==='yuna'?'NHÀ CỦA YUNA · BẮC PHONG':'NGÔI NHÀ CỦA BẠN',400,81);
 if(homeId==='yuna'){r(292,116,230,20,'#56483e');r(310,120,160,6,'#293d4c');r(310,126,65,9,'#8b694c');r(390,112,30,6,'#24323c');r(103,174,114,95,'#587f9c');r(103,258,114,11,'#e7f1ef');r(150,64,30,2,'#edf9ff');r(643,66,27,2,'#edf9ff');}
 c.font='11px sans-serif';c.fillStyle='#ead6aa';c.fillText('CỬA RA · E',400,585);
}

export const VILLAGE_HOUSES=[{x:480,y:845,width:120,height:100,roof:'#627e77'},{x:645,y:80,width:100,height:100,roof:'#8e647a'},{x:320,y:80,width:120,height:100,roof:'#6b777b'},{x:500,y:80,width:125,height:100,roof:'#9b6753'},{x:90,y:830,width:130,height:110,roof:'#626e83'},{x:285,y:845,width:125,height:105,roof:'#9a7550'}];
