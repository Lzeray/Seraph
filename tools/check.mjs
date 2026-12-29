import assert from 'node:assert/strict';
import {frame} from './positions.mjs';
import {cue,tempo,filmTime,sunbreak,front} from '../src/weather.js';
import {addWater,addGrove,listen} from '../src/ambience.js';
import {solar} from '../src/solar.js';
import {resolution} from '../src/quality.js';
import {createDaylight,cycleSeconds} from '../src/daylight.js';

let prev,rot,peak=0,white=0,breaks=0,low=Infinity;
assert.equal(cue(0),0);
assert.ok(Math.abs(cue(120)-120)<1e-8);
assert.ok(Math.abs(cue(61)-cue(60)-tempo)<1e-8);
for(let i=0;i<=120*24;i++){
 const t=i/24,s=cue(t);
 assert.ok(Math.abs(filmTime(s)-t)<.05);
 const cam=frame(t);
 const {x,y,z}=cam.position;
 if(i){
  assert.ok(cue(t-1/24)<s);
  assert.ok(prev.distanceTo(cam.position)<1.4);
  assert.ok(rot.angleTo(cam.quaternion)<.029)
 }
 if(z<-451&&z>-493)low=Math.min(low,y-92);
 const intensity=front(z,t);
 assert.ok(intensity>=0 && intensity<=1);
 peak=Math.max(peak,intensity);
 const light=sunbreak(s);
 if(light>.99){
  if(!white)breaks++;
  assert.ok(solar(cam)[2]>.5)
 }
 white=light>.99;
 prev=cam.position.clone();rot=cam.quaternion.clone()
}
assert.equal(breaks,2);
assert.ok(peak>.9);
assert.ok(low>1&&low<2.5);
console.log('Continuous path and two sun breaks verified. Closest pond clearance',low.toFixed(2));
const zero={x:0,y:0,z:0},right={x:1,y:0,z:0};
addWater({x:-10,y:15,z:0},2,20);
addGrove({x:7,y:0,z:0},5);
const [stream,leaf]=listen(zero,right);
assert.ok(stream.pan<0&&leaf.pan>0&&leaf.level>stream.level);
assert.equal(listen(zero,{...right,x:-1})[0].pan,-stream.pan);
assert.ok(listen({x:0,y:100,z:0},right).every(a=>a.level===0));
console.log('Ambient level, stereo orientation and distance attenuation verified.');

assert.deepEqual(resolution(640,360,1,1,1280),[1280,720]);
assert.deepEqual(resolution(640,360,1,1,1920),[1920,1080]);
assert.deepEqual(resolution(640,360,1,1,3840),[3840,2160]);
assert.deepEqual(resolution(360,640,2,1,2560),[1440,2560]);
assert.deepEqual(resolution(640,360,1,1,3840,false,2048),[2048,1152]);
assert.deepEqual(resolution(640,360,1,1,0,true),[1920,1080]);
console.log("Fixed render presets, rotation, GPU limit and photo size verified.");

const clock=createDaylight();
clock.reset(3);
assert.deepEqual(clock.weights,[0,0,0,0]);
for(let step=0;step<4;step++){
 const weights=clock.advance(cycleSeconds/4);
 assert.equal(clock.current,step);
 assert.equal(weights[step],1);
}
clock.choose(0);
const between=clock.advance(.8).slice();
assert.deepEqual(between,[.5,0,0,.5]);
clock.choose(2);
assert.deepEqual(clock.advance(0),between);
assert.deepEqual(clock.advance(300),[0,0,1,0]);
clock.choose(-1);
assert.deepEqual(clock.advance(cycleSeconds/4),[0,0,0,1]);
console.log('Full sky cycle, manual hold and uninterrupted time changes verified.');
