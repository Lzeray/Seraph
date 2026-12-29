import {PerspectiveCamera} from 'three';
import {view,tourFov} from '../src/flight.js';
import {cue} from '../src/weather.js';
import {solar} from '../src/solar.js';

const camera=new PerspectiveCamera(54,16/9,.24,780);
export function frame(t){
 const s=cue(t);
 view(s,camera);
 camera.fov=tourFov(s);
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
 return camera
}
if(process.argv[1] && import.meta.url===new URL('file://'+process.argv[1]).href){
 let maxDistance=0,maxAngle=0;
 for(let i=0;i<2880;i++){
  const p=camera.position.clone(),q=camera.quaternion.clone();
  frame(i/24);
  if(i){
   maxDistance=Math.max(maxDistance,p.distanceTo(camera.position));
   maxAngle=Math.max(maxAngle,q.angleTo(camera.quaternion)*180/Math.PI)
  }
  const [x,y,a]=solar(camera);
  console.log([x,1-y,a].join(' '))
 }
 console.error('Largest single-frame camera translation and rotation (degrees)',maxDistance,maxAngle)
}
