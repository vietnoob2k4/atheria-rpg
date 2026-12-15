export const MOVEMENT_KEYS=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright']);
export function controlKey(event) {
  if(/^Key[A-Z]$/.test(event.code || '')) return event.code.slice(3).toLowerCase();
  if(/^Digit[0-9]$/.test(event.code || '')) return event.code.slice(5);
  if(event.code==='Space') return ' ';
  return String(event.key || '').toLowerCase();
}
export function pressControl(game,key) {
  game.keys.add(key);
  if(MOVEMENT_KEYS.has(key)) game.target=null;
}
