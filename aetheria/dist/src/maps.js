import {SNOW} from './snow.js';
// Regions retain world coordinates so existing saves, quests and boss homes stay valid.
export const MAPS=Object.freeze([
 {id:'village',name:'Làng Ánh Dương',x:0,y:0,w:880,h:1040},
 {id:'forest',name:'Đồng Sói · Rừng Thì Thầm',x:880,y:0,w:560,h:1040},
 {id:'ogre',name:'Trại Nanh Đá',x:1440,y:0,w:540,h:1040},
 {id:'sakura',name:'Vùng Đất Anh Đào',x:1980,y:0,w:1620,h:1040},
 {id:'cave',name:'Hang Rồng · Điện Hỏa Ngục',x:0,y:1040,w:3600,h:2060},
 SNOW,
 {id:'beach',name:'Bãi Biển Kraken',x:4800,y:0,w:1200,h:1040},
 {id:'dojo',name:'Võ Đường Phương Đông',x:6000,y:0,w:1200,h:1040},
 {id:'nier',name:'Thành Phố Hậu Tận Thế',x:7200,y:0,w:1200,h:1040}
]);
export function mapAt(p) {return MAPS.find(m=>p.x>=m.x && p.x<m.x+m.w && p.y>=m.y && p.y<m.y+m.h) || MAPS[0];}
export function sameMap(a,b) {return mapAt(a).id===mapAt(b).id;}
export function mapCamera(m,p,w,h) {return {x:m.w<=w?m.x-(w-m.w)/2:Math.max(m.x,Math.min(m.x+m.w-w,p.x-w*.48)),y:m.h<=h?m.y-(h-m.h)/2:Math.max(m.y,Math.min(m.y+m.h-h,p.y-h*.56))};}
export function transitionPoint(from,to,p,blocked) {
 const point={x:Math.max(to.x+40,Math.min(to.x+to.w-40,p.x)),y:Math.max(to.y+65,Math.min(to.y+to.h-40,p.y))};
 // Find the closest clear arrival tile; never place a player in a tree, river or house.
 for(let radius=0;radius<=220;radius+=10) for(let angle=0;angle<Math.PI*2;angle+=Math.PI/8) {
  const x=point.x+Math.cos(angle)*radius,y=point.y+Math.sin(angle)*radius;
  if(x>=to.x+25 && x<=to.x+to.w-25 && y>=to.y+40 && y<=to.y+to.h-25 && !blocked(x,y)) return {x,y};
 }
 return null;
}

export function mapViewport(m,width,height) {
 const zoom=Math.max(1,width/m.w,height/m.h);
 return {zoom,w:width/zoom,h:height/zoom};
}

export function northPassage(p,dy) {
 if(mapAt(p).id==='village' && p.y<=50 && dy<0) return {point:{...SNOW.entry},name:SNOW.name};
 if(mapAt(p).id==='snow' && p.y>=990 && dy>0) return {point:{x:260,y:65},name:MAPS[0].name};
 return null;
}
export function eastPassage(p,dx) {
 const id=mapAt(p).id;
 if(id==='sakura' && p.x>=3560 && dx>0) return {point:{x:4860,y:520},name:'Bãi Biển Kraken'};
 if(id==='beach' && p.x<=4840 && dx<0) return {point:{x:3530,y:520},name:'Vùng Đất Anh Đào'};
 if(id==='beach' && p.x>=5960 && dx>0) return {point:{x:6060,y:520},name:'Võ Đường Phương Đông'};
 if(id==='dojo' && p.x<=6040 && dx<0) return {point:{x:5930,y:520},name:'Bãi Biển Kraken'};
 if(id==='dojo' && p.x>=7160 && dx>0) return {point:{x:7260,y:520},name:'Thành Phố Hậu Tận Thế'};
 if(id==='nier' && p.x<=7240 && dx<0) return {point:{x:7130,y:520},name:'Võ Đường Phương Đông'};
 return null;
}
