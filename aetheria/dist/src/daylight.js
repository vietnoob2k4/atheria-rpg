export const PHASE_SECONDS=10*60;
export const CYCLE_SECONDS=PHASE_SECONDS*2;
const TRANSITION_SECONDS=30;
export function daylight(seconds) {
  const elapsed=Number.isFinite(seconds)?Math.max(0,seconds):0;
  const phaseTime=elapsed%CYCLE_SECONDS;
  const night=phaseTime>=PHASE_SECONDS;
  const remaining=Math.ceil(PHASE_SECONDS-phaseTime%PHASE_SECONDS);
  const nightAmount=night?Math.min(1,(CYCLE_SECONDS-phaseTime)/TRANSITION_SECONDS):Math.max(0,(phaseTime-(PHASE_SECONDS-TRANSITION_SECONDS))/TRANSITION_SECONDS);
  return {night,nightAmount,day:Math.floor(elapsed/CYCLE_SECONDS)+1,remaining,
    label:night?(remaining<=TRANSITION_SECONDS?'Bình minh':'Ban đêm'):(remaining<=TRANSITION_SECONDS?'Hoàng hôn':'Ban ngày'),
    countdown:`${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,'0')}`};
}
// Use the server snapshot clock online, including smooth progress between packets.
export function worldSeconds(game) {
  const age=game.snapshotAt===undefined?0:Math.min(1,Math.max(0,(performance.now()-game.snapshotAt)/1000));
  return (game.worldTime || 0)+age;
}
