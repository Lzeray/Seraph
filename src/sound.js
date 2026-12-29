import {listen} from './ambience.js';
import {Vector3} from 'three';
const right=new Vector3();
let nature=[];
let ctx,master,buffers,wind,playing=[],loading,origin=0,held=0;
export let muted=false;
export const clock=()=>ctx?ctx.currentTime:performance.now()*.001;
export const time=()=>clock()-origin;

function joinSeam(buffer,overlap){
 const count=Math.floor(overlap*buffer.sampleRate);
 for(let c=0;c<buffer.numberOfChannels;c++){
  const p=buffer.getChannelData(c);
  for(let i=0,k=p.length-count;i<count;i++,k++){
   const a=Math.PI*.5*i/count;
   p[k]=p[k]*Math.cos(a)+p[i]*Math.sin(a)
  }
 }
}
async function decode(){
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio)return false;
 try{
  ctx=new Audio();
  master=ctx.createGain();master.gain.value=muted?0:.8;master.connect(ctx.destination);
  await ctx.resume();
  buffers=await Promise.all(ASSETS.music.map(async uri=>{
   if(!uri.startsWith('data:')){
    const response=await fetch(uri);
    if(!response.ok)throw new Error('Audio unavailable');
    return ctx.decodeAudioData(await response.arrayBuffer())
   }
   const base=atob(uri.slice(uri.indexOf(',')+1)),data=new Uint8Array(base.length);
   for(let i=0;i<base.length;i++)data[i]=base.charCodeAt(i);
   return ctx.decodeAudioData(data.buffer)
  }));
  joinSeam(buffers[1],6);joinSeam(buffers[2],1.5);
  joinSeam(buffers[3],2);joinSeam(buffers[4],1.5);
  return true
 }catch{
  ctx?.close();ctx=null;return false
 }
}
export const prepare=()=>loading??(loading=decode());
function track(i,level,start,offset=0,seam=0){
 const source=ctx.createBufferSource();source.buffer=buffers[i];
 if(seam){source.loop=true;source.loopStart=seam;source.loopEnd=source.buffer.duration}
 const gain=ctx.createGain();
 gain.gain.value=level;
 const stereo=i>=3&&ctx.createStereoPanner?ctx.createStereoPanner():null;
 source.connect(gain);
 if(stereo){gain.connect(stereo);stereo.connect(master)}else gain.connect(master);
 if(i>=3)nature.push({volume:gain.gain,pan:stereo?.pan,peak:i===3?.46:1.04});
 source.start(start,offset);
 playing.push({source,gain});
 source.onended=()=>{source.disconnect();gain.disconnect();stereo?.disconnect()};
 return gain.gain
}
export function silence(fade=.055){
 if(!ctx)return;
 const t=clock();
 for(const {source,gain} of playing){
  const v=gain.gain;
  v.cancelScheduledValues(t);v.setValueAtTime(v.value,t);
  v.linearRampToValueAtTime(0,t+fade);
  source.stop(t+fade+.01)
 }
 wind=null;playing=[];nature=[]
}
export function start(second=0,free=false,paused=false){
 const t=clock();
 origin=t-second;held=second;
 if(!ctx)return;
 if(!paused)ctx.resume();
 silence(free?.9:.075);
 // The film contains the mix for its route. Live sources start at handover.
 const unlock=free?t:origin+120;
 wind=track(2,0,unlock,1.5,1.5);
 track(3,0,unlock,2,2);
 track(4,0,unlock,1.5,1.5);
 if(!free&&second<119.94){
  const flight=track(0,0,t,second);
  flight.linearRampToValueAtTime(.85,t+.058);
 }
 const when=free?t:Math.max(t,origin+117.5);
 const calm=track(1,0,when,6+(free?0:Math.max(0,second-117.5)),6);
 calm.linearRampToValueAtTime(.88,when+(free?1.6:2.9))

}
export function breeze(amount,camera){
 if(!wind)return;
 const t=clock();
 wind.setTargetAtTime(.02+amount*.255,t,.35);
 const field=listen(camera.position,right.set(1,0,0).applyQuaternion(camera.quaternion));
 nature.forEach(({volume,pan,peak},i)=>{
   volume.setTargetAtTime(peak*field[i].level,t,.29);
   pan?.setTargetAtTime(field[i].pan,t,.19)
 });
}
export function pause(){held=time();ctx?.suspend()}
export function resume(){if(ctx)ctx.resume();else origin=clock()-held}
export function mute(){
 muted=!muted;
 if(master)master.gain.setTargetAtTime(muted?0:.8,clock(),.036);
}

// A short, airy two-part insect chirp. Follow the closest flashing swarm
// through the same stereo field and master mute as the rest of the world.
let nextChirp=0;
const offset=new Vector3();
export function fireflySound(camera,source,level){
 if(!ctx||muted||ctx.state!=='running'||clock()<nextChirp)return;
 offset.copy(source).sub(camera.position);
 const d=offset.length();
 if(d>33)return;
 const t=clock(),gain=level*.039*(1-d/33)**2;
 const pan=ctx.createStereoPanner?.();
 if(pan){
  right.set(1,0,0).applyQuaternion(camera.quaternion);
  pan.pan.value=offset.dot(right)/(d+1);
  pan.connect(master)
 }
 const tone=ctx.createOscillator(),envelope=ctx.createGain();
 const f=1370+420*Math.random();
 tone.frequency.setValueAtTime(f,t);
 tone.frequency.exponentialRampToValueAtTime(f*1.3,t+.058);
 tone.frequency.exponentialRampToValueAtTime(f*.91,t+.14);
 tone.frequency.exponentialRampToValueAtTime(f*1.19,t+.22);
 const v=envelope.gain;
 v.setValueAtTime(0,t);
 v.linearRampToValueAtTime(gain,t+.014);
 v.exponentialRampToValueAtTime(.00001,t+.123);
 v.linearRampToValueAtTime(gain*.55,t+.154);
 v.exponentialRampToValueAtTime(.00001,t+.35);
 tone.connect(envelope);envelope.connect(pan||master);
 tone.onended=()=>{tone.disconnect();envelope.disconnect();pan?.disconnect()};
 tone.start(t);tone.stop(t+.36);
 nextChirp=t+1.45+Math.random()*1.75
}
