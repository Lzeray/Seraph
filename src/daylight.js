// One revolution takes four minutes. Blend the same four palettes for
// automatic and manual time, including when a transition is interrupted.
export const phases=['Night','Dawn','Day','Evening'];
export const cycleSeconds=240;
const ease=x=>x*x*(3-2*x);
export function createDaylight(){
 const weights=[0,0,0,0],from=[0,0,0,0];
 let phase=0,mode=-1,blend=0,duration=3;
 function reset(at){
  phase=at;mode=-1;blend=0;duration=3;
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
  return weights
 }
 return {reset,choose,advance,weights,get mode(){return mode},get current(){return Math.round(phase)%4}}
}
