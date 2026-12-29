// One revolution takes four minutes. Blend the same four palettes for
// automatic and manual time, including when a transition is interrupted.
export const phases=['Night','Dawn','Day','Evening'];
export const cycleSeconds=240;
const ease=x=>x*x*(3-2*x);
export function createDaylight(){
 const weights=[0,0,0,0],from=[0,0,0,0];
 let phase=0,mode=-1,blend=0,duration=3,sleep=0;
 function reset(at){
  phase=at;mode=-1;blend=0;duration=3;sleep=0;
  weights.fill(0);from.fill(0)
 }
 function choose(index){
  if(mode===index)return;
  for(let i=0;i<4;i++)from[i]=weights[i];
  mode=index;blend=0;duration=1.6;
  if(mode>=0)phase=mode
 }
 function advance(seconds){
  if(mode===-1)phase=(phase+seconds*4/cycleSeconds)%4;
  blend=Math.min(1,blend+seconds/duration);
  const a=Math.floor(phase),next=(a+1)%4;
  const fraction=ease(phase-a),progress=ease(blend);
  for(let i=0;i<4;i++){
   const to=i===a?1-fraction:i===next?fraction:0;
   weights[i]=from[i]+(to-from[i])*progress
  }
  // Petals need more time than the sky to settle. Let evening start the
  // motion, and reverse it in place if the player changes their mind.
  const target=Math.min(1,ease(Math.min(1,weights[0]*2))+.28*weights[3]);
  const step=seconds/4.4;
  sleep+=Math.max(-step,Math.min(step,target-sleep));
  return weights
 }
 function hold(){
  // An immediate Night → Replay must not freeze the old daylight mid-fade.
  // Auto, on the other hand, keeps its exact fractional phase.
  if(mode>=0)advance(6);
  else if(blend<1){
   // During handover there can still be some authored light from the
   // previous shot. Complete that blend at the current time, without ticking.
   blend=1;advance(0)
  }
 }
 return {reset,choose,advance,hold,weights,get sleep(){return sleep},get mode(){return mode},get current(){return Math.round(phase)%4}}
}
