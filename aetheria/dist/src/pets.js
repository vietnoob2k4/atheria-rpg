import { followOwner } from './companion.js';
export const PETS=Object.freeze({
 wolf:{name:'Sói bạc',icon:'♞',price:200,role:'Tấn công',description:'Cắn quái trong tầm 6 m, gây 12 sát thương mỗi giây.',color:'#b4c9d4',damage:12,range:120,cooldown:1},
 sprite:{name:'Tiên lá',icon:'✿',price:250,role:'Hồi máu',description:'Hồi 18 HP mỗi 4 giây khi chủ mất máu, trong tầm 9 m.',color:'#a9efb1',heal:18,range:180,cooldown:4},
 fox:{name:'Cáo nguyệt',icon:'✦',price:250,role:'Hồi mana',description:'Hồi 10 MP mỗi 4 giây khi chủ thiếu mana, trong tầm 9 m.',color:'#acbcff',mana:10,range:180,cooldown:4},
 drake:{name:'Rồng lửa nhỏ',icon:'♜',price:450,role:'Tấn công tầm xa',description:'Bắn lửa trong tầm 12 m, gây 20 sát thương mỗi 1,6 giây.',color:'#ffa56d',damage:20,range:240,cooldown:1.6}
});
export function normalizePets(data) {
 const pets=[...new Set((Array.isArray(data?.pets)?data.pets:[]).filter(id=>typeof id==='string' && Object.hasOwn(PETS,id)))];
 return {pets,pet:typeof data?.pet==='string' && pets.includes(data.pet)?data.pet:null};
}
export function updatePet(game,dt,maxHealth,maxMana) {
 game.petCooldown=Math.max(0,(game.petCooldown || 0)-dt);
 const pet=game.petFollower,p=game.p,spec=PETS[p.pet];
 if(!pet || !spec || pet.kind!==p.pet) return;
 if(Math.hypot(pet.x-p.x,pet.y-p.y)>650) {pet.x=p.x;pet.y=p.y;pet.path=[];pet.repath=0;}
 const distance=followOwner(game,pet,dt,38);
 if(game.petCooldown>0 || distance>300) return;
 if(spec.heal || spec.mana) {
   if(distance>spec.range || !game.clearShot(pet,p) || p.hp<=0) return;
   const field=spec.heal?'hp':'mp',cap=spec.heal?maxHealth:maxMana,amount=Math.min(spec.heal || spec.mana,cap-p[field]);
   if(amount<=0) return;
   p[field]+=amount;game.petCooldown=spec.cooldown;
   game.effects.push({x:p.x,y:p.y-40,text:`+${Math.round(amount)} ${spec.heal?'HP':'MP'}`,color:spec.color,life:1});
   game.vfx.push({type:'heal',x:pet.x,y:pet.y,tx:p.x,ty:p.y,start:game.time,duration:.8});
   return;
 }
 const targets=game.enemies.filter(e=>!e.dead && e.hp>0 && Math.hypot(e.x-pet.x,e.y-pet.y)<=spec.range && game.clearShot(pet,e));
 targets.sort((a,b)=>a.id===game.combatTargetId?-1:b.id===game.combatTargetId?1:Math.hypot(a.x-pet.x,a.y-pet.y)-Math.hypot(b.x-pet.x,b.y-pet.y));
 const target=targets[0];if(!target) return;
 pet.facing=target.x>=pet.x?1:-1;game.petCooldown=spec.cooldown;
 target.hp-=spec.damage;target.hit=.2;
 game.effects.push({x:target.x,y:target.y-30,text:String(spec.damage),color:spec.color,life:.8});
 game.vfx.push({type:'pet-attack',kind:p.pet,x:pet.x,y:pet.y,tx:target.x,ty:target.y,color:spec.color,start:game.time,duration:.35});
 if(target.hp<=0) game.rewardKill(target);
}
