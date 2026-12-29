import {pace} from './pace.js';
import {CatmullRomCurve3,Vector3} from 'three';
import {smooth} from './weather.js';
const vec=(x,y,z)=>new Vector3(x,y,z);
const clamp=t=>Math.max(0,Math.min(1,t));
export function tourFov(t,gentle=false){
 const pulse=gentle?0:4.7*(1-Math.cos(t*Math.PI/3))*.5;
 return 54+4*smooth(0,21,t)+pulse*smooth(21,33,t)*(1-smooth(88,97,t))
}

const route = [
 [0,42,212],[0,41,130],[0,58,50],[-18,60,-38],[-68,47,-113],
 [-106,58,-163],[-95,79,-239],[-48,95,-296],[15,111,-303],
 [60,115,-306],[94,103,-353],[122,99,-432],[120,116,-518],
 [75,127,-603],[9,136,-640],[-43,143,-709],[-39,164,-777],
 [-13,179,-853],[0,202,-951],[0,224,-1030],[0,233,-1068],[0,244,-1124],[0,257,-1210]
];
const path=new CatmullRomCurve3(route.map(a=>vec(...a)),false,'catmullrom',.45);
export const at=t=>path.getPoint(clamp(t/((route.length-1)*3)));
export function view(seconds,camera){
 const t=pace(seconds);
 const end=clamp((t-57)/3);
 const u=t+3*end*end*(1-end);
 const p=at(u);
 const target=at(u+2.35);
 target.lerp(vec(0,32,50),1-smooth(0,3.5,u));
 target.lerp(vec(-130,57,-178),.82*smooth(12.5,14.74,u)*(1-smooth(14.74,16.6,u)));
 target.lerp(vec(36,108,-394),smooth(18.9,22.9,u)*(1-smooth(27.5,31.7,u)));
 target.lerp(vec(0,257,-1210),smooth(53,60,u));
 const opening=1-smooth(-5,17,seconds);
 p.add(vec(-26,22,58).multiplyScalar(opening));
 target.lerp(vec(0,47,50),1-smooth(5,16,seconds));
 const coda=smooth(94,120,seconds);
 p.x+=13.5*Math.sin(Math.PI*coda);
 p.y+=coda*5.2;
 p.z-=coda*18;
 target.lerp(vec(0,249.4,-1181),coda);
 // Dip towards the second terrace, then climb under the next bough.
 const dip=v=>Math.exp(-((v-34.15)**2)/.41)*10.15;
 p.y-=dip(u);
 target.y-=dip(u+1.18)*1.32;
 camera.position.copy(p);
 camera.lookAt(target);
 const roll=(t0,t1,t2,k)=>k*smooth(t0,t1,u)*(1-smooth(t1,t2,u));
 camera.rotateZ(roll(4,8,12,.121)+roll(13,16,20,-.111)+roll(19,22,25,-.076)
  +roll(26,30,34,.137)+roll(34,39,42,.14)+roll(41,45,49,-.13)+roll(49,51,54,.046));
}
