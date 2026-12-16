export const ATTRIBUTES = Object.freeze({attack:'Tấn công',defense:'Phòng thủ',mana:'Mana',health:'Máu'});
export function normalizeAttributes(p) {
  const budget=Math.max(0,Math.floor(p.level || 1)-1)*10;
  const attributes={};let remaining=budget;
  for(const key of Object.keys(ATTRIBUTES)) {
    const value=p.attributes?.[key];
    attributes[key]=Number.isSafeInteger(value)?Math.max(0,Math.min(remaining,value)):0;
    remaining-=attributes[key];
  }
  return {attributes,statPoints:remaining};
}
export const attributeBonus=(p,key)=>p.attributes?.[key] || 0;
