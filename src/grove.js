import {addGrove} from './ambience.js';
import {bloom} from './blossom.js';
import {at} from './flight.js';
import * as T from 'three';
import {vec,PI,TAU,rand,range,scene,shape,put,local,transform,flush,glow,events,fx} from './render.js';
import {box,col,gem,link,ring,circle,arch,pool,waterfall,ivory,gold,teal} from './architecture.js';
const {sin,cos}=Math;
const rock=0x9b8270,moss=0x8db548,bark=0x925332,leaf=0xb0cb45,stone=0xeed4a7;
const pick=items=>items[Math.floor(rand()*items.length)];
const rough=()=>shape('shard',()=>new T.IcosahedronGeometry(1,0));
const sprig=()=>shape('petal',()=>new T.OctahedronGeometry(1,0));
const up=vec(0,1,0);
function bough(path,width=1,shade=bark){
 const spline=new T.CatmullRomCurve3(path.map(a=>vec(...a)));
 const along=k=>spline.getPoint(k);
 const count=path.length*2;
 let a=along(0);
 for(let i=1;i<=count;i++){
   const b=along(i/count),v=b.clone().sub(a),center=a.clone().lerp(b,.5);
   const r=(1-.92*(i-1)/count)*width;
   const q=new T.Quaternion().setFromUnitVectors(up,v.clone().normalize());
   put(shape('limb',()=>new T.CylinderGeometry(.89,1,1,7,1,true)),shade,center.x,center.y,center.z,r,v.length()+r*.36,r,0,q);
   if(i<count&&width>1.3)put(rough(),shade,b.x,b.y,b.z,r*.94,r*.94,r*.94);
   a=b
 }
 return along
}
export function flower(x,y,z,r){
 const tint=pick([0xff74ae,0xe489ff,0xb957ff,0xb59dff]);
 transform(x,y,z,rand()*TAU,()=>{
  for(let j=0;j<5;j++){
   let a=j*TAU/5;

   put(sprig(),moss,1.3*cos(a),-.17,1.3*sin(a),1.2,.15,.41,0,-.14,-a-.1)
  }
  bloom(0,.03,0,1.12,tint);
  gem(0,.26,0,.26,.31,0xffdb76,2);
 },r,range(-.6,.6),range(.23,.94))
}
export function vine(x,y,z,len){
 const count=Math.ceil(len/1.49);
 let a=vec(x,y,z);
 for(let i=1;i<=count;i++){
   const b=vec(x+.47*sin(i*.88),y-len*i/count,z+.56*cos(i*.61));
   link(a,b,.094,0x809329);
   const k=i%2?1:-1;
   put(rough(),i%3?leaf:moss,b.x+.43*k,b.y-.26,b.z,.88,.36,.51,0,-k*.66,range(-.45,.45));
   if(i===count&&rand()>.42)flower(b.x,b.y-.23,b.z,.74);
   a=b
 }
}
const trajectory=Array.from({length:156},(_,i)=>at(27+.1*i));
function crown(x,y,z,r){
 const shade=pick([0x478752,0x679731,0x538955,0x49845a]);
 for(let i=0;i<16;i++){
  const a=i*2.39,b=Math.sqrt(i/16),w=r*range(.34,.61);
  const x1=x+b*r*cos(a),y1=y+(.5-b*b*.45)*r+range(-.09,.09)*r,z1=z+b*r*sin(a)*.74;
  const center=local(x1,y1,z1);
  // Prune canopy around the passage and leave a window through to the orrery.
  if(trajectory.some(p=>center.distanceToSquared(p)<(1.7*w+9)**2))continue;
  if(center.x<78&&center.z>-467&&center.y>84)continue;
  put(rough(),shade,x1,y1-w*.41,z1,w*1.04,w*.71,w,0,range(-.28,.28),a);
  put(rough(),pick([0x9cc73c,0x91bd4a,0xb7d640,0xccde51,0x80b448]),x1,y1,z1,w,w*.64,w,0,range(-.26,.26),a);
  for(let j=0;j<3;j++){
    put(rough(),pick([leaf,0xe4ee76,0xb0d446]),x1+w*cos(j*2.25)*.73,y1+w*.32,z1+w*sin(j*2.25)*.73,w*.52,w*.27,w*.49,0,rand()*.45,a)
  }
 }
}
export function tree(x,y,z,yaw,s){
 addGrove(local(x,y+24*s,z),17*s);
 transform(x,y,z,yaw,()=>{
  bough([[0,-3,0],[-2,5,0],[.5,14,2],[-3,24,0],[2,34,-1],[6,42,1]],5.8);
  for(let k=0;k<5;k++)transform(0,0,0,k*TAU/5,()=>{
   bough([[-1,8,1],[3,2,1.5],[8,.3,-1],[12,-1,1]],2.56)
  });
  for(let i=0;i<6;i++)transform(0,0,0,i*2.399,()=>{
   let w=range(14,24),h=range(26,35);
   bough([[0,15,0],[-3,21,0],[-w*.59,23+i,1],[-w,h,1]],2.68);
   crown(-w,h,1,range(8,13));
   if(i%2)vine(-w*.8,h,2,range(6,15))
  });
  crown(4,39,0,17)
 },s)
}
function bank(x,y,z,r){
 transform(x,y,z,0,()=>{
  col(0,-14,0,r*.58,27,rock,0,1.64,9);
  col(0,-33,0,r*.13,22,rock,0,4.4,9);
  col(0,-1.8,0,r,3.8,moss,0,.98,14);
  circle(17,r*.91,i=>{
    const f=range(.39,.89);
    put(rough(),i%3?rock:0xbda288,0,-f*r*.55,0,r*.304,f*r*.67,r*.24,0,.16,rand());
    put(rough(),i%2?0xa9bf33:0x98b73d,0,-1,0,r*.288,range(1.7,3.4),r*.274,0,.08,rand());
    if(i%4===0)vine(0,0,r*.22,range(5,16));
    if(i%3===0)flower(0,1.74,0,range(1.1,1.8));
  })
 })
}
function ruins(x,y,z,yaw,n=6,s=1){
 transform(x,y,z,yaw,()=>{
  for(let i=0;i<n;i++){
   const h=range(4,24);
   transform((i-n*.5)*7.5,0,0,0,()=>{
    box(0,.75,0,5.7,1.9,5.7,rock);
    col(0,2,0,2.52,1,stone,0,.89);
    col(0,h*.5+2,0,1.86,h,stone,0,.89,12);
    col(0,h+2,0,2.14,.86,rock);
    box(0,h+3,0,4.69,1.32,4.69,stone);
    if(i%3===0){
      box(2,h+4.4,0,8.7,1.7,4.66,rock,0,.105);
      box(2,h+5.25,0,8.7,.45,4.66,leaf,0,.105);
      vine(4.7,h+5,2.6,range(7,13));
    }
    flower(1.7,h+3.9,1,1.39)
   })
  }
 },s)
}
// The lowest branch of each tree draws an arch over the camera path.
function entwine(x,y,z,yaw,s){
 addGrove(local(x,y+9*s,z),20*s);
 transform(x,y,z,yaw,()=>{
   const arc=bough([[-32,-22,0],[-26,-12,1],[-28,-5,4],[-22,6,6],[-12,12,3],[-1,14,1],[9,20,0],[15,26,-2]],4.45);
   bough([[-26,0,4],[-26,13,6],[-38,23,1],[-44,34,-5]],3.93);
   bough([[-20,8,6],[-13,17,5],[-11,25,9],[-6,31,9]],2.1);
   const low=bough([[29,-18,-4],[23,-11,-6],[19,-7,-5],[12,-6,-2],[6,-8,2],[-3,-7,4],[-10,-9,5]],3.86);
   bough([[25,-15,-5],[26,-4,-1],[21,2,3],[15,4,5]],2.9);
   for(let j=0;j<11;j++){
     let a=arc(.32+j*.055),b=low(.15+j*.077);
     for(const p of [a,b]){
      const r=range(.84,1.64);
      put(rough(),moss,p.x,p.y+1.47,p.z+1,r*2,r*.61,r*1.6,0,.33);
      flower(p.x,p.y+2.25,p.z+1.7,r);
      for(const side of [-1,1]){
        const v=side*1.13;
        const tint=(j+side)%3?0xff89bd:0xe495ff;
        bloom(p.x+v,p.y+1.89,p.z+1.05+v,r*.58,tint,side*1.08,j)
      }
      if(j%3===1)vine(p.x,p.y+1,p.z+2.4,range(4,10));
     }
   }
   for(let i=0;i<4;i++){
     transform(-21+i*2,9+i*1.4,5,0,()=>{
       col(0,4,0,1.4,10,teal,1,.65,5);
       gem(0,9,0,1,2.4,0x61ffdc,1);
     },range(.61,1.27),-.71+range(-.26,.26))
   }
   crown(-29,24,7,15);crown(-8,31,8,12);crown(18,26,-7,19)
 },s)
}
function breeze(){
 const g=sprig(),mesh=new T.InstancedMesh(g,new T.MeshBasicMaterial(),340);
 const temp=new T.Object3D(),spots=[];
 for(let i=0;i<mesh.count;i++){
   spots.push([range(56,180),range(0,71),range(-637,-372),rand()*6.28]);
   mesh.setColorAt(i,new T.Color(pick([0x8fbd33,0xe9da51,0xa9bd20,0xffb3ea,0xcc70ff])))
 }
 mesh.frustumCulled=false;scene.add(mesh);
 events.push(t=>{
  mesh.visible=fx.grove.value>.03;
  if(!mesh.visible)return;
  spots.forEach(([x,y,z,a],i)=>{
    temp.position.set(x+sin(t*.72+a)*7,72+((y+72-t*(2+.55*sin(a)))%72+72)%72+(-z-380)*.13,z+cos(.55*t+a)*6);
    temp.scale.set(.55,.05,.22);
    temp.rotation.set(t*1.17+a,t+a,a+t*.5);
    temp.updateMatrix();mesh.setMatrixAt(i,temp.matrix)
  });
  mesh.instanceMatrix.needsUpdate=true
 })
}
export function gardens(){
 // Three suspended tiers of pools and orchards.
 for(let [x,y,z,r] of [[121,79,-428,61],[123,92,-508,57],[97,103,-578,51]]){
  col(x,y-2.8,z,r,5,rock,0,1,36);
  transform(x,y,z,0,()=>pool(0,r));
  waterfall(x,y,z+r-2,41,108);
 }
 const clumps=[
 [74,76,-417,24,.74],[150,80,-407,21,.78],[95,83,-441,22,1],[165,85,-454,31,1.54],
 [77,91,-493,32,1.65],[153,90,-505,19,.78],[90,97,-533,17,.92],[149,102,-552,25,1.31],
 [53,104,-543,21,1.17],[134,102,-627,25,1.1],[50,104,-580,24,.75],[73,92,-658,20,1.18]
 ];
 clumps.forEach(([x,y,z,r,s],i)=>{
   bank(x,y,z,r);
   tree(x+(x>120?4:-5),y,z,i*1.69,s);
   if(i%2===0)ruins(x,y,z+10,(i-1)*.52,4,.65);
   if(i%3===2)flush()
 });
 for(let [x,y,z,a,n] of [[81,80,-388,.59,6],[150,83,-427,-1.16,5],[97,93,-503,1.27,5],[126,102,-574,-.88,5],[65,104,-559,.9,4]]){
  ruins(x,y,z,a,n)
 }
 entwine(122,99,-432,-.14,.95);
 entwine(124,111,-494,PI+.15,1.13);
 entwine(103,121,-559,.54,1.03);
 flush();
 for(let side of [-1,1])for(let i=0;i<6;i++){
   const x=119+side*range(106,144),y=range(60,85),z=-415-i*39;
   if(side<0&&i<3)continue;
   col(x,y-22,z,23,44,rock,0,1.11,9);
   transform(x,y,z,-side*1.2,()=>{
     arch(0,0,0,25,range(49,72),8,leaf);
     if(i%2===0)arch(0,57,0,25,48,7,leaf);
     waterfall(0,1,22,12,99);
     crown(0,8,-3,27)
   })
 }
 flush();breeze()
}
