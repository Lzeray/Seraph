import {swifts} from './swifts.js';
import {springs} from './springs.js';
import {cue} from './weather.js';
import * as T from 'three';
import {generate,stops,landmarks} from './world.js';
import {canvas,camera,paint,resize,vec,clamp,smooth,fx,optics} from './render.js';
import {lensState,sunControl} from './optical-pass.js';
import {view,tourFov} from './flight.js';
import * as sound from './sound.js';
import {gusts,localWind} from './wind.js';
import {createDaylight,phases} from './daylight.js';
import {makeWonders,wonders} from './wonders.js';
import {makeWildlife,nearestHabitat,meadowStart} from './wildlife.js';

const $=q=>document.querySelector(q);
const body=document.body,seek=$('#seek'),caption=$('#caption'),rail=$('#rail');
let mode='home',paused=false,seeking=false,hidden=false,loading=false;
let pos=0,worldClock=0,lastDraw=0,lastTick=0,dirty=true,lastChapter=-1;
let yaw=0,pitch=0,bank=0,drag=null,speed=1;
let scale=1,load=0,samples=0,activeLastFrame=false;
let messageTimer,hintTimer;
const keys=new Set(),velocity=vec(),intent=vec(),angles=new T.Euler(0,0,0,'YXZ');
const travel=['KeyW','KeyS','KeyA','KeyD','KeyE','KeyQ','Space','ControlLeft','ControlRight'];
const movement=new Set([...travel,'ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']);
const stick={x:0,y:0,id:null},joy=$('#joystick');
let eco=false,quality=0;
const before=new T.Quaternion();
const daylight=createDaylight();
// The authored lighting is only used until the first time selection or handover.
let customSky=false,cruise=false;
let lastPointer=null,lastMouse=null;
const controlsKey='seraph.touchpad';
const requestedControls=new URLSearchParams(location.search).get('controls');
let tapToFly=requestedControls==='touchpad';
// A launcher may request ordinary held WASD even after an earlier tap-mode visit.
if(!requestedControls){
 try{tapToFly=localStorage.getItem(controlsKey)==='true'}catch{}
}
const savedSky='seraph.sky.v2';
let initialSky=new URLSearchParams(location.search).get('sky');
try{initialSky??=sessionStorage.getItem(savedSky)}catch{}
const initialPhase=phases.findIndex(name=>name.toLowerCase()===initialSky?.toLowerCase());
if(initialPhase>=0){
 customSky=true;daylight.choose(initialPhase);daylight.hold()
}
const gentle=matchMedia('(prefers-reduced-motion: reduce)').matches;
const acts=['I','II','III'];
const toast=(text,duration=2100)=>{
 clearTimeout(messageTimer);
 $('#toast').textContent=text;$('#toast').classList.add('show');
 messageTimer=setTimeout(()=>$('#toast').classList.remove('show'),duration)
};
function panel(which){
 if(which)unlock();
 for(let [name,id] of [['places','map'],['guide','help'],['settings','lensButton'],['skyPanel','skyButton']]){
  const open=name===which&&$('#'+name).hidden;
  $('#'+name).hidden=!open;
  $('#'+id).setAttribute('aria-expanded',open);
 }
 $('#hint').classList.remove('show')
}
function clean(on){
 hidden=on;body.classList.toggle('hidden',on);panel()
}
function ui(next){
 clean(false);mode=body.dataset.mode=next;lastChapter=-1;
 caption.style.opacity=0;
 dirty=true;
}
function icon(id,symbol,title){
 const b=$(id);
 b.querySelector('use').setAttribute('href','#'+symbol);
 b.setAttribute('aria-label',title);b.title=title
}
function showPad(){
 body.classList.toggle('touchpad',tapToFly);
 if(tapToFly)unlock();
 $('#padMode').setAttribute('aria-pressed',String(tapToFly));
 $('#padMode small').textContent=tapToFly?'On':'Off';
 $('#hint .desktop').textContent=tapToFly?
  'Tap the scene to fly or stop  ·  Swipe with two fingers to turn':
  'WASD + mouse to fly  ·  Ctrl to descend  ·  V to glide'
}
$('#padMode').onclick=()=>{
 panel();resetMotion();tapToFly=!tapToFly;showPad();
 try{localStorage.setItem(controlsKey,String(tapToFly))}catch{}
 toast(tapToFly?'Tap the scene to fly or stop':'Hold W to fly',2300)
};
function setCruise(on){
 cruise=on;
 $('#cruise').setAttribute('aria-pressed',String(on));
 $('#cruise span').textContent=on?'Stop gliding':'Glide';
 dirty=true
}
function resetMotion(){
 lastPointer=lastMouse=null;
 if(cruise)setCruise(false);
 keys.clear();drag=null;velocity.setScalar(0);stick.x=stick.y=0;stick.id=null;
 joy.firstElementChild.style.transform=''
}
function setCamera(){
 angles.setFromQuaternion(camera.quaternion,'YXZ');yaw=angles.y;pitch=angles.x;bank=angles.z;before.copy(camera.quaternion);
 resetMotion()
}
function pause(on){
 if(on===paused||mode==='home')return;
 paused=on;
 $('#capture').hidden=!on||mode!=='tour';
 if(on){sound.pause();resetMotion()}else{sound.resume();lastTick=lastDraw=performance.now()}
 if(!eco&&scale<1&&!seeking)measure();
 icon('#pause',on?'playIcon':'pauseIcon',on?'Resume (Space)':'Pause (Space)');
 dirty=true;
}
async function launch(){
 if(loading)return;
 if(customSky)daylight.hold();
 showTime();
 unlock();
 loading=true;
 $('#begin span').textContent='Taking flight…';$('#begin').disabled=true;
 const ok=await sound.prepare();
 if(!ok)toast('Audio unavailable. Flying silently.');
 waypoint=null;$('#waypoint').hidden=true;resetMotion();pause(false);ui('tour');pos=0;worldClock=0;
 sound.start(0);seeking=false;loading=false;
 lastTick=lastDraw=performance.now();
 if(document.hidden)pause(true)
}
function release(auto=false){
 if(mode!=='tour')return;

 pause(false);seeking=false;
 if(auto)pos=120;
 else sound.start(0,true);
 worldClock=pos;
 view(cue(pos),camera);
 ui('free');setCamera();
 if(!customSky)daylight.reset(pos<29?1:pos<89?2:3);
 customSky=true;
 showTime();

 $('#hint').classList.add('show');
 clearTimeout(hintTimer);hintTimer=setTimeout(()=>$('#hint').classList.remove('show'),8000)
}
function measure(){
 resize(paused&&!eco&&!seeking?1:scale,false,quality);
 $('#resolution').value=canvas.width+' × '+canvas.height;
 dirty=true
}
let waypoint=null,secret=-1;
function guide(){
 if(!waypoint)return;
 const direction=waypoint.clone().sub(camera.position);
 const distance=direction.length();
 direction.applyQuaternion(camera.quaternion.clone().invert());
 const heading=Math.atan2(direction.x,-direction.z);
 const up=Math.atan2(direction.y,Math.hypot(direction.z,direction.x));
 const bearing=Math.atan2(-up,heading);
 const arrow=$('#waypoint span');
 const aligned=Math.abs(heading)<.076&&Math.abs(up)<.076;
 arrow.textContent=aligned?'◆':'➤';
 arrow.style.transform='rotate('+bearing+'rad)';
 $('#waypoint small').textContent=Math.round(distance)+' m';
 if(distance<5&&secret<0){
  const name=$('#waypoint strong').textContent;
  $('#waypoint').hidden=true;waypoint=null;toast(name)
 }
}
$('#waypoint').onclick=()=>{waypoint=null;$('#waypoint').hidden=true};
function mark(place,index=-1){
 secret=index;
 panel();waypoint=vec(...place[2]);$('#waypoint').hidden=false;
 $('#waypoint strong').textContent=place[0];guide()
}
for(const kind of ['Rabbits','Owls','Koi']){
 const button=document.createElement('button');button.textContent=kind;
 button.onclick=()=>mark([kind,0,nearestHabitat(kind).toArray()]);
 $('#habitats').appendChild(button)
}
landmarks.forEach(place=>{
 const b=document.createElement('button');b.textContent=place[0];
 b.onclick=()=>mark(place);$('#destinations').appendChild(b)
});
const discoveries=new Set(),clues=[];
const progressKey='seraph.wonders.v1';
try{
 for(const i of JSON.parse(localStorage.getItem(progressKey)||'[]')){
  if(Number.isInteger(i)&&wonders[i])discoveries.add(i)
 }
}catch{} // The scene also works when storage is disabled.
function showClues(){
 $('#foundCount').textContent=discoveries.size+' / '+wonders.length;
 clues.forEach((b,i)=>{
  const found=discoveries.has(i);
  b.classList.toggle('found',found);
  b.textContent=found?'✓ '+wonders[i][0]:wonders[i][1]
 })
}
wonders.forEach(([name,hint,xyz],i)=>{
 const b=document.createElement('button');
 b.onclick=()=>mark([discoveries.has(i)?name:hint,0,xyz],i);
 $('#clues').appendChild(b);clues.push(b)
});
showClues();
const showWonders=makeWonders(i=>{
 const targeted=waypoint&&secret===i;
 if(targeted)$('#waypoint').click();
 if(discoveries.has(i)){
  if(targeted)toast(wonders[i][0]);
  return
 }
 discoveries.add(i);showClues();
 try{localStorage.setItem(progressKey,JSON.stringify([...discoveries]))}catch{}
 if(!hidden)toast('♡  '+wonders[i][0]+'  ·  '+$('#foundCount').textContent,3200)
});
stops.slice(1).forEach(([,start])=>{
 const m=document.createElement('i');m.style.left=(start/120*100)+'%';rail.appendChild(m)
});
function captions(){
 const chapter=stops.reduce((i,step,n)=>pos>=step[1]?n:i,0);
 const [name,start]=stops[chapter];
 if(chapter!==lastChapter){
  $('#name').textContent=name;
  $('.act').textContent='Act '+acts[Math.floor(chapter/2)];
  $('.title').textContent=name;lastChapter=chapter
 }
 const age=pos-start;
 caption.style.opacity=smooth(.08,.72,age)*(1-smooth(2.35,3.54,age));
 caption.style.transform='translateY('+((1-smooth(0,3.75,age))*11)+'px)';
 $('#time').textContent=Math.floor(pos/60)+':'+String(Math.floor(pos)%60).padStart(2,'0')+' / 2:00';
 if(!seeking)seek.value=pos;
 rail.style.setProperty('--progress',pos/120*100+'%')
}
function seekTo(t){
 pos=clamp(t,0,120);dirty=true;
 if(pos>=120){release();return}
 if(!seeking)sound.start(pos,false,paused)
}
let resumeSeek=false;
seek.addEventListener('pointerdown',()=>{
 resumeSeek=!paused;seeking=true;pause(true)
});
seek.oninput=()=>{if(mode==='tour')seekTo(Math.min(119.99,Number(seek.value)))};
function finishSeek(){
 if(!seeking||mode!=='tour')return;
 seeking=false;seekTo(Number(seek.value));
 if(resumeSeek)pause(false);else if(!eco&&scale<1)measure()
}
addEventListener('pointerup',finishSeek);
addEventListener('pointercancel',finishSeek);
function rate(value,notify=true){
 speed=clamp(value,.25,4);
 const label='Speed · '+Number(speed.toFixed(2))+'×';
 $('#speed').textContent=label;
 if(notify)toast(label,1100)
}
function showTime(){
 const label=phases[daylight.current]+(daylight.mode===-1?' · Auto':'');
 $('#journeySky span').textContent=customSky?phases[daylight.current]:'Journey sky';
 const sky=phases[daylight.current];
 $('#again span').textContent='Replay · '+sky;
 $('#again').title='Replay · '+sky+' (R)';
 $('#again').setAttribute('aria-label','Replay journey · '+sky);
 body.dataset.sky=customSky?sky:'Original';
 const output=$('#skyButton span');
 if(output.textContent!==label)output.textContent=label;
 for(const b of document.querySelectorAll('#skyPanel button')){
  b.setAttribute('aria-pressed',String(Number(b.dataset.phase)===daylight.mode))
 }
}
function chooseTime(index){
 if(loading)return;
 if(mode!=='free'&&index===-1){
  customSky=false;daylight.reset(1)
 }else{
  customSky=true;daylight.choose(index);
  if(mode!=='free')daylight.hold()
 }
 try{
  if(index<0)sessionStorage.removeItem(savedSky);
  else sessionStorage.setItem(savedSky,phases[index])
 }catch{}
 showTime();panel();dirty=true;
 if(hidden)toast($('#skyButton span').textContent,1100)
}
function nextSky(){
 chooseTime(!customSky||daylight.mode===-1?0:daylight.mode===3?-1:daylight.mode+1)
}
$('#journeySky').onclick=nextSky;
$('#cruise').onclick=()=>{panel();setCruise(!cruise)};
$('#skyButton').onclick=()=>panel('skyPanel');
for(const b of document.querySelectorAll('#skyPanel button')){
 b.onclick=()=>chooseTime(Number(b.dataset.phase))
}
$('#speed').onclick=()=>rate(speed>=4?.25:speed*2,false);
$('#motion').checked=!gentle;
$('#sunbreaks').checked=sunControl.enabled=!gentle;
$('#sunbreaks').onchange=e=>{sunControl.enabled=e.target.checked;dirty=true};
$('#lensButton').onclick=()=>panel('settings');
$('#softness').oninput=e=>{
 const value=Number(e.target.value);
 $('#strength').value=value+'%';optics.softness.value=value*.01;dirty=true
};
for(const [id,output,key] of [['focusRadius','radiusValue','clarity'],['lightLevel','lightValue','glare']]){
 $('#'+id).oninput=e=>{
  lensState[key].value=Number(e.target.value)*.01;
  $('#'+output).value=e.target.value+'%';dirty=true
 }
}
$('#motion').onchange=()=>dirty=true;
$('#quality').onchange=e=>{
 quality=Number(e.target.value);scale=1;activeLastFrame=false;load=samples=0;
 measure()
};
$('#eco').onchange=e=>{
 eco=e.target.checked;
 $('#quality').disabled=eco;
 quality=eco?0:Number($('#quality').value);
 scale=eco?.68:1;load=samples=0;measure()
};
addEventListener('pointerdown',e=>{
 if(!e.target.closest('#settings,#lensButton')&&!$('#settings').hidden)panel()
 if(!e.target.closest('#flightOptions')&&!$('#skyPanel').hidden)panel()
});
$('#map').onclick=()=>panel('places');$('#help').onclick=()=>panel('guide');
$('#begin').onclick=$('#again').onclick=launch;
$('#meadow').onclick=async()=>{
 if(loading)return;
 loading=true;
 const ok=await sound.prepare();
 if(!ok)toast('Audio unavailable. Flying silently.');
 loading=false;
 if(!customSky){
  daylight.reset(2);daylight.advance(3);customSky=true
 }
 ui('free');showTime();pos=worldClock=0;
 const [x,y,z]=meadowStart;
 camera.position.set(x,y+2.1,z+5.2);
 camera.lookAt(x,y+.94,z);
 setCamera();sound.start(0,true);
 lastTick=lastDraw=performance.now();
 dirty=true;$('#hint').classList.add('show');
 hintTimer=setTimeout(()=>$('#hint').classList.remove('show'),7200)
};
$('#pause').onclick=()=>pause(!paused);$('#skip').onclick=()=>release(false);
$('#sound').onclick=()=>{
 sound.mute();icon('#sound',sound.muted?'silent':'speaker',sound.muted?'Unmute (M)':'Mute (M)')
};
if(!document.fullscreenEnabled)$('#full').hidden=true;
$('#full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{toast('Full screen unavailable')}
};
function photo(){
 if(mode==='home')return;
 // Freeze a tour frame before opening the save dialog. Restoring immediately
 // also prevents the full-size target from being used on subsequent frames.
 if(mode==='tour')pause(true);
 const anchor=document.createElement('a');
 const oldTurn=optics.turn.value;
 try{
  resize(1,true,quality);optics.turn.value=0;draw();
  anchor.href=canvas.toDataURL('image/png');
  anchor.download='Seraph-'+Math.floor(Date.now()/1000)+'.png';
  anchor.click();
  if(!hidden)toast('Photo saved · '+canvas.width+' × '+canvas.height,1400)
 }finally{
  optics.turn.value=oldTurn;
  measure();draw();lastTick=lastDraw=performance.now()
 }
}
$('#photo').onclick=$('#capture').onclick=photo;
const locked=()=>document.pointerLockElement===canvas;
function unlock(){if(locked())document.exitPointerLock()}
function lockError(){
 toast('Mouse lock unavailable. Drag to look around.');
}
async function toggleLock(){
 if(locked()){unlock();return}
 if(mode!=='free'||loading)return;
 if(tapToFly){
  toast('Turn off tap controls to lock the mouse',2400);return
 }
 if(!canvas.requestPointerLock){lockError();return}
 panel();
 if(drag&&canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id);
 drag=null;
 try{await canvas.requestPointerLock()}catch{lockError()}
}
$('#lock').onclick=toggleLock;
document.addEventListener('pointerlockerror',lockError);
document.addEventListener('pointerlockchange',()=>{
 if(locked()&&(mode!=='free'||loading||tapToFly)){unlock();return}
 const on=locked();
 drag=null;lastPointer=lastMouse=null;
 body.classList.toggle('mouse-look',on);
 $('#lock').setAttribute('aria-pressed',String(on));
 $('#lock kbd').textContent=on?'Esc':'C';
 $('#lock span').textContent=on?'Release mouse':'Lock mouse';
 dirty=true
});
function look(dx,dy,sensitivity){
 yaw-=dx*sensitivity;pitch=clamp(pitch-dy*sensitivity,-1.55,1.55);
 dirty=true
}
// Capture at the window, including moves over the HUD and pointer-only
// devices. Locked browsers may deliver only mousemove. Ignore the synthetic
// compatibility event when pointermove already supplied this sample.
function turnWithMouse(e){
 if(mode!=='free'||paused||loading)return;
 const previous=lastMouse;
 lastMouse={x:e.clientX,y:e.clientY};
 if(drag?.tap&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6)drag.tap=false;
 const held=locked();
 if(!held&&!cruise&&!drag&&!travel.some(code=>keys.has(code)))return;
 let dx=e.movementX||0,dy=e.movementY||0;
 if(!held&&previous){
  const x=e.clientX-previous.x,y=e.clientY-previous.y;
  if(x||y){dx=x;dy=y}
 }
 if(!dx&&!dy)return;
 const sensitivity=drag&&!held?1.55/Math.max(330,innerHeight):.00225;
 look(dx,dy,sensitivity);
 if(e.type==='pointermove')lastPointer=e
}
window.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch'||e.pointerType==='pen'){
  if(!drag||drag.id!==e.pointerId||paused||mode!=='free')return;
  look(e.clientX-drag.x,e.clientY-drag.y,1.91/Math.max(330,innerHeight));
  drag.x=e.clientX;drag.y=e.clientY;
  return
 }
 turnWithMouse(e)
},true);
window.addEventListener('mousemove',e=>{
 if(e.sourceCapabilities?.firesTouchEvents)return;
 const p=lastPointer;
 lastPointer=null;
 if(p&&Math.abs(e.timeStamp-p.timeStamp)<8&&p.clientX===e.clientX&&p.clientY===e.clientY)return;
 turnWithMouse(e)
},true);
document.addEventListener('mouseleave',()=>lastPointer=lastMouse=null);
canvas.onpointerdown=e=>{
 if(mode!=='free'||drag||locked())return;
 if(hidden&&e.pointerType==='touch')clean(false);
 const tap=tapToFly&&e.button===0&&e.pointerType==='mouse'&&!document.querySelector('.panel:not([hidden])');
 panel();drag={id:e.pointerId,x:e.clientX,y:e.clientY,tap};
 lastMouse={x:e.clientX,y:e.clientY};
 if(!tapToFly||e.pointerType!=='mouse')canvas.setPointerCapture(e.pointerId)
};
window.addEventListener('pointerup',e=>{
 if(e.pointerId!==drag?.id)return;
 if(drag.tap&&e.target===canvas&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<=6)setCruise(!cruise);
 drag=null
},true);
function cancelDrag(e){if(drag?.id===e.pointerId)drag=null}
canvas.onlostpointercapture=cancelDrag;
window.addEventListener('pointercancel',cancelDrag,true);
// Laptop touchpads send two-finger motion as wheel deltas even when the
// cursor is stationary. Let those deltas steer independently of mousemove.
canvas.addEventListener('wheel',e=>{
 if(mode!=='free'||paused||loading||e.ctrlKey||e.metaKey)return;
 if(!tapToFly){rate(speed*Math.exp(-e.deltaY*.0017));return}
 e.preventDefault();
 const pixels=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1;
 look(clamp(e.deltaX*pixels,-140,140),clamp(e.deltaY*pixels,-140,140),.0032)
},{passive:false});
function joystick(e){
 if(e.pointerId!==stick.id)return;
 const r=joy.getBoundingClientRect();
 const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
 const d=Math.max(32,Math.hypot(x,y));
 stick.x=x/d;stick.y=y/d;
 joy.firstElementChild.style.transform='translate('+stick.x*28+'px,'+stick.y*28+'px)'
}
joy.onpointerdown=e=>{stick.id=e.pointerId;joy.setPointerCapture(e.pointerId);joystick(e)};
joy.onpointermove=joystick;
joy.onlostpointercapture=()=>{stick.x=stick.y=0;stick.id=null;joy.firstElementChild.style.transform=''};
for(let [id,key] of [['#up','KeyE'],['#down','KeyQ']]){
 const el=$(id);
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);keys.add(key)};
 el.onlostpointercapture=()=>keys.delete(key)
}
addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey)return;
 const k=e.code;
 if(e.target.matches('#settings input,#settings select')&&k!=='Escape'&&k!=='KeyL'&&!$('#settings').hidden)return;
 if(mode==='free'&&movement.has(k)){
  // Some touchpad drivers discard all motion while a key is held.
  // Latch forward on the first press so the key can be released at once.
  if(tapToFly&&k==='KeyW'){
   e.preventDefault();
   if(!e.repeat)setCruise(!cruise);
   return
  }
  if(!e.repeat&&cruise&&(k==='KeyW'||k==='KeyS'))setCruise(false);
  e.preventDefault();keys.add(k);return
 }
 if(e.ctrlKey)return;
 if(k==='KeyL'&&!e.repeat){hidden&&clean(false);panel('settings')}
 if(k==='Enter'&&mode==='home'&&e.target===body&&!$('#begin').disabled)launch();
 if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();
 if(e.repeat)return;
 if(k==='KeyP')photo();
 if(k==='KeyF')$('#full').click();
 if(k==='KeyM')$('#sound').click();
 if(k==='Escape'){unlock();setCruise(false);clean(false)}
 if(k==='KeyT')nextSky();
 if(k==='KeyH'&&mode!=='home')clean(!hidden)
 if(mode==='tour'){
  if(k==='Space')pause(!paused);
  if(k==='ArrowLeft'||k==='ArrowRight')seekTo(pos+(k==='ArrowLeft'?-1:1))
 }
 if(mode==='free'){
  if(k==='KeyC')toggleLock();
  if(k==='KeyV')setCruise(!cruise);
  if(k==='KeyR')launch();
  if(k==='KeyG'){clean(false);panel('places')}
 }
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{unlock();resetMotion()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  if(mode!=='home')pause(true)
 }else if(mode==='free')pause(false)
});
function fly(dt){
 const key=k=>Number(keys.has(k));
 yaw+=(key('ArrowLeft')-key('ArrowRight'))*dt*1.52;
 pitch=clamp(pitch+(key('ArrowUp')-key('ArrowDown'))*dt*1.3,-1.55,1.55);
 bank*=Math.exp(-5*dt);
 camera.rotation.set(pitch,yaw,bank,'YXZ');
 const fore=(cruise?.38:key('KeyW'))-key('KeyS')-stick.y,side=key('KeyD')-key('KeyA')+stick.x;
 const rise=Math.max(key('KeyE'),key('Space'))-Math.max(key('KeyQ'),key('ControlLeft'),key('ControlRight'));
 intent.set(side,0,-fore).applyQuaternion(camera.quaternion);
 intent.y+=rise;
 intent.clampLength(0,1).multiplyScalar(speed*(keys.has('ShiftLeft')||keys.has('ShiftRight')?84:26));
 velocity.lerp(intent,1-Math.exp(-11*dt));
 const p=camera.position;
 p.addScaledVector(velocity,dt);p.x=clamp(p.x,-480,480);p.y=clamp(p.y,-85,480);p.z=clamp(p.z,-1500,440);
 if(velocity.lengthSq()>1)$('#hint').classList.remove('show')
}
function lens(){
 const portrait=smooth(1.3,.44,camera.aspect);
 const u=cue(pos);
 // Ease out of the tour's lens pulse without a jump in framing.
 const tourAngle=tourFov(u,gentle);
 const freeAngle=T.MathUtils.lerp(tourAngle,58,smooth(0,.84,worldClock-pos));
 const deg=(mode==='free'?freeAngle:mode==='home'?54:tourAngle)+portrait*22;
 if(camera.fov!==deg){camera.fov=deg;camera.updateProjectionMatrix()}
}
function draw(dt=0){
 let beat=0,flash=0,blur=0;
 if(mode==='tour'){
  view(cue(pos),camera);captions();worldClock=pos;
  const u=cue(pos);
  const power=smooth(24,33,u)*(1-smooth(91,94,u));
  if(!gentle){
   beat=power*Math.exp(-9*(u%.375));
   for(const hit of [27.375,33,45,57,60,73.5,78,84,92.25]){
    const d=u-hit;
    const wave=Math.exp(-d*d*5.2);
    flash+=wave*(hit===92.25?.265:.102);
    blur+=wave*.68
   }
   blur+=power*.16
  }
 }else if(mode==='home')view(0,camera);
 const delta=before.angleTo(camera.quaternion);
 optics.turn.value=T.MathUtils.lerp(optics.turn.value,clamp(delta*13),.24);
 before.copy(camera.quaternion);
 lens();
 const wind=clamp(localWind(camera.position.z,worldClock)+Math.min(.58,velocity.length()*.006));
 fx.wind.value=wind;
 if(mode==='free'&&!paused)sound.breeze(wind,camera);
 const motion=$('#motion').checked;
 if(motion&&mode==='free')blur+=Math.min(.38,velocity.length()*.003);
 if(!motion){optics.turn.value=0;blur=0}
 if(mode==='free')guide();
 const exploring=mode==='free';
 wildlife(worldClock,exploring,dt,daylight.weights);
 paint(worldClock,beat,flash,blur,customSky?daylight:null,exploring);
 dirty=false
}
function loop(ms){
 requestAnimationFrame(loop);
 const still=mode==='home'||(mode==='free'&&!cruise&&!drag&&!locked()&&!keys.size&&!stick.id&&velocity.lengthSq()<.002);
 if(document.hidden||(!dirty&&(paused||(mode==='home'&&worldClock>8)||ms-lastDraw<(still?65:eco?32:15.5))))return;
 const dt=clamp((ms-lastTick)*.001,0,.115);
 if(mode==='tour'){
  if(!paused&&!seeking)pos=clamp(sound.time(),0,120);
  if(pos>=120)release(true)
 }else if(!paused){
  worldClock+=dt;
  if(mode==='free'){
   const current=daylight.current;
   if(!loading)daylight.advance(clamp((ms-lastTick)*.001,0,2));
   if(daylight.current!==current)showTime();
   fly(dt)
  }
 }
 // A throttled idle interval says nothing about the cost of a moving frame.
 const active=!still&&!paused&&!eco&&!quality;
 if(active&&activeLastFrame&&lastDraw&&ms>lastDraw&&ms-lastDraw<1100){
   load+=ms-lastDraw;samples++;
   if(samples>=16||(samples>2&&load>750)){
     if(load/samples>35&&scale>.67){scale=scale>.84?.83:.66;measure()}
     load=0;samples=0
   }
 }
 activeLastFrame=active;lastTick=lastDraw=ms;
 showWonders(worldClock,mode==='free',paused?0:dt);
 draw(paused?0:dt)
}
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault();unlock();pause(true);
 $('#error').hidden=false;$('#tools').hidden=true;$('#home').hidden=true;
 $('#errorText').textContent='The browser lost the graphics context. Reload to restart at automatic quality.';
});
canvas.addEventListener('webglcontextrestored',()=>{
 $('#error').hidden=true;$('#tools').hidden=false;$('#home').hidden=false;
 $('#quality').value='0';quality=0;scale=eco?.68:1;measure()
});
generate();gusts();springs();swifts();measure();
const wildlife=makeWildlife();
addEventListener('resize',()=>{
 load=samples=0;
 if(!eco)scale=1;
 measure()
});
showPad();showTime();draw();
$('#meadow').disabled=false;
$('#begin').disabled=false;$('#begin span').textContent='Begin ascent';
requestAnimationFrame(loop);
