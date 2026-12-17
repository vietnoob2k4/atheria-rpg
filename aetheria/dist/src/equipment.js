export const GEAR=Object.freeze({
 woodenShield:{name:'Khiên gỗ',slot:'shield',defense:2,price:100,color:'#a17b4e',description:'Khiên gỗ tròn bọc sắt. Tăng 2 phòng thủ khi trang bị ở tay trái.'},
 ironShield:{name:'Khiên sắt',slot:'shield',defense:4,price:300,color:'#91acbb',description:'Khiên sắt kiên cố viền thép. Tăng 4 phòng thủ.'},
 guardianShield:{name:'Khiên cận vệ',slot:'shield',defense:7,price:750,color:'#426d91',description:'Khiên cận vệ xanh viền vàng. Tăng 7 phòng thủ.'},
 leather:{name:'Giáp da',slot:'armor',tier:1,defense:2,price:120,color:'#987052',description:'Áo da nâu và đai vai, giảm 2 sát thương.'},
 chain:{name:'Giáp xích',slot:'armor',tier:2,defense:4,price:320,color:'#8b9fa2',description:'Áo xích bạc có lớp lót xanh, giảm 4 sát thương.'},
 plate:{name:'Giáp thép',slot:'armor',tier:3,defense:6,price:700,color:'#b9ced0',description:'Giáp tấm sáng với cầu vai, giảm 6 sát thương.'},
 rangerHat:{name:'Mũ lữ hành',slot:'helmet',defense:1,price:80,color:'#947252',description:'Mũ da có vành, giảm 1 sát thương.'},
 ironHelm:{name:'Mũ sắt',slot:'helmet',defense:2,price:200,color:'#a5b8c0',description:'Mũ sắt hở mặt, giảm 2 sát thương.'},
 royalHelm:{name:'Mũ cận vệ',slot:'helmet',defense:3,price:450,color:'#d5c794',description:'Mũ cận vệ viền vàng, giảm 3 sát thương.'},
 blueCape:{name:'Áo choàng biển đêm',slot:'cape',defense:1,price:140,color:'#375d91',description:'Áo choàng xanh thẫm, giảm 1 sát thương.'},
 redCape:{name:'Áo choàng hoàng hôn',slot:'cape',defense:2,price:300,color:'#9e4658',description:'Áo choàng đỏ viền đồng, giảm 2 sát thương.'},
 leatherBoots:{name:'Ủng da',slot:'boots',defense:1,price:70,color:'#6f4e39',description:'Ủng da bảo vệ chân, giảm 1 sát thương.'},
 steelBoots:{name:'Ủng thép',slot:'boots',defense:2,price:180,color:'#a4b8bd',description:'Ủng thép bọc bàn chân, giảm 2 sát thương.'}
});
export const GEAR_SLOTS=Object.freeze({armor:'Giáp',helmet:'Mũ',cape:'Áo choàng',boots:'Giày',shield:'Khiên'});
export function normalizeGear(p) {
 const gear=[...new Set((Array.isArray(p.gear)?p.gear:[]).filter(id=>Object.hasOwn(GEAR,id)))];
 const legacy=Array.isArray(p.gear)?[]:['leather','chain','plate'].slice(0,Math.max(0,Math.min(3,Math.floor(p.armor)||0)));
 for(const id of legacy) if(!gear.includes(id)) gear.push(id);
 const equippedGear={};
 for(const slot of Object.keys(GEAR_SLOTS)) {
  const id=p.equippedGear?.[slot];
  equippedGear[slot]=gear.includes(id)&&GEAR[id].slot===slot?id:null;
 }
 if((!p.equippedGear || (!equippedGear.armor && p.armor>0)) && legacy.length) equippedGear.armor=legacy.at(-1);
 return {gear,equippedGear,armor:GEAR[equippedGear.armor]?.tier || 0};
}
export function gearDefense(p) {
 const extra=Object.values(p.equippedGear || {}).filter(id=>GEAR[id]?.slot!=='armor').reduce((sum,id)=>sum+(GEAR[id]?.defense || 0),0);
 return (p.armor || 0)*2+extra;
}
