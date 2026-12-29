import assert from 'node:assert/strict';
import {frame} from './positions.mjs';
import {cue,tempo,filmTime,sunbreak,front,driftCloud} from '../src/weather.js';
import {lensState,setLight} from '../src/optical-pass.js';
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
for(const t of [41.55,83.15]){
 const cam=frame(t);
 setLight(cam,t,.6,false,0);
 assert.equal(lensState.dazzle.value,1);
 assert.ok(lensState.sun.value.z>0 && lensState.flare.value>0);
 setLight(cam,t,.6,false,0,null,0);
 assert.equal(lensState.dazzle.value,0);
 assert.equal(lensState.sun.value.z,0);
 assert.equal(lensState.flare.value,0);
}
for(const z of [-681,-334,119]){
 const bank={x:50,y:42,z,width:191,bank:1,speed:.4,center:{}};
 driftCloud(bank,48);
 const snapshot=structuredClone(bank);
 driftCloud(bank,48.1);
 assert.ok(bank.center.x>snapshot.center.x && bank.center.x-snapshot.center.x<.1);
 assert.ok(bank.center.z>z && bank.h>0 && bank.w>0);
 driftCloud(bank,48);
 assert.deepEqual(bank,snapshot);
 assert.equal(bank.weather,front(z,48))
}
console.log('Night disables both sun breaks. Cloud drift and local weather are repeatable.');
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
const twilight=clock.advance(30).slice();
clock.hold();
assert.deepEqual(clock.weights,twilight);
clock.choose(2);
clock.advance(8);
assert.equal(clock.sleep,0);
clock.choose(0);
clock.advance(2);
assert.ok(clock.sleep>0&&clock.sleep<.5);
clock.advance(5);
assert.equal(clock.sleep,1);
clock.choose(1);
clock.advance(1);
assert.ok(clock.sleep>0&&clock.sleep<1);
clock.choose(0);
clock.hold();
assert.deepEqual(clock.weights,[1,0,0,0]);
assert.equal(clock.sleep,1);
console.log('Sky cycle, replay lighting, gradual flower closing and reopening verified.');

// Replay immediately after switching from a fresh journey to free flight.
clock.reset(3);
clock.advance(.15);
clock.hold();
assert.ok(Math.abs(clock.weights.reduce((a,b)=>a+b)-1)<1e-8);
clock.reset(3);
clock.advance(36);
assert.equal(clock.current,0);
assert.equal(clock.sleep,1);
console.log('Early replay and automatic night petals verified.');
