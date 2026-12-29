import {chapters} from './chapters.js';
import {filmTime} from './weather.js';
import {approach,ruinArch,crossing,ravine} from './shrines.js';
import {gardens} from './grove.js';
import * as T from 'three';
import {vec,PI,TAU,rand,range,scene,shape,local,put,transform,flush,glow,rotor,fx,rgb,events,cloud,finishClouds,particles,finishLights} from './render.js';
import {box,col,gem,ring,link,circle,radial,needle,gate,dial,wings,island,arch,pool,waterfall,causeway,plaque,ivory,pearl,blue,teal,gold,white,roof,fire,ink,lilac} from './architecture.js';
const {sin,cos}=Math;
export const stops=chapters.map(([name,t,...params])=>[name,filmTime(t),...params]);
export const landmarks=[...stops,
 ['Vesper Chapel',37.5,[-119,57,-172],[-130,57,-178]],
 ['Stair of Stars',84.5,[-21,175,-826],[0,202,-951]]
];
function outpost(x,y,z,r,h,detail=true){
 island(x,y,z,r,r*2.35,detail);
 needle(x,y,z,h,r*.345,detail?1:0);
 if(!detail)return;
 for(let i=0;i<5;i++){
  const a=i*TAU/5;
  needle(x+Math.sin(a)*r*.655,y,z+Math.cos(a)*r*.655,h*range(.33,.66),r*.144,0)
 }
}
function dawn(){
 causeway(201,67,16,34,17);
 gate(0,58,50,24,true);
 for(let i of [-1,1]){
  outpost(i*63,8,86,13,91);
  outpost(i*103,7,22,20,145);
  outpost(i*30,6,108,8,41);
  outpost(i*39,-24,145,10,57);
  outpost(i*17,-9,162,5,39,false);
  needle(i*23,6,51,63,3.8);
  island(i*23,6,51,9,55);
  for(let k=0;k<4;k++){
   let x=i*(47+15*k);
   arch(x,-31,39,13,48,3.4);
   box(x,17,39,15.2,1.3,4,ivory);
   box(x,18,39,15.2,.33,4,gold,1);
  }
  waterfall(i*103,8,41,17,98,0);
  waterfall(i*63,9,98,9,91,0);
  for(let j=0;j<4;j++) {
    const z=71+j*21,y=22-j*2;
    col(11*i,y,z,1.12,18,ivory,0,.7,8);
    gem(11*i,y-10,z,1,6,blue,0);
  }
 }
 for(let i=0;i<1;i++){
  let y=[43,47,51][i],z=124-i*23;
  ring(0,y,z,12,.18,gold,1);
  ring(0,y,z,11.45,.09,white,2);
  radial(1,()=>{for(const s of [-1,1])gem(12*s,y,z,.47,1.82,fire)});
 }
 for(let i=0;i<18;i++){
  const x=range(119,205)*(i%2?-1:1);
  outpost(x,range(-16,20),range(-118,-29),range(3,10),range(48,130),false)
 }
 flush()
}
function basilica(){
 // A street of progressively angled flying buttresses.
 const frames=[[-7,55,-14],[-18,57,-38],[-33,53,-65],[-50,50,-89],[-68,47,-113],[-84,49,-131],[-97,52,-147],[-106,58,-163],[-109,64,-184],[-108,70,-205],[-101,75,-224],[-93,80,-244],[-78,88,-265]];
 frames.forEach(([x,y,z],i)=>{
  let n=frames[Math.min(frames.length-1,i+1)],p=frames[Math.max(0,i-1)],yaw=Math.atan2(p[0]-n[0],p[2]-n[2]);
  transform(x,y,z,yaw,()=>{
   const r=(i<2||i>10)?18:14;
   transform(0,-18,0,0,()=>ruinArch(2*r,i));
   if(i%3===0){ring(0,13,0,6,.22,gold);ring(0,13,0,5.51,.1,fire,2);gem(0,13,0,.68,3.8,fire);glow(0,13,1,7,fire)}
   for(let s of [-1,1]){
    let X=(r+5)*s;
    col(X,-30,0,4.2,28,0xcc9b77,0,1.33,8);
    gem(X,-51,0,3.59,14.4,0xa77b64,0);
    if(i>1&&i<11){
     box(s*19,-15,0,13,2.1,29,0xaf794a);
     box(s*12.7,-14,0,.36,.71,29,gold,1);
     gem(s*12.7,-11,0,1.05,3,fire);glow(s*12.7,-11,0,9,fire,.92);
     link(vec(X,6,0),vec(s*33,-10,0),.8,0xba8e59);
    }
   }
   if(i%2===0)crossing(0,-10,0,0,34);
  });
  if(i%2===0)for(let s of [-1,1])ravine(x,y-8,z,s,i);
  if(i===5||i===10)flush()
 });
 // A small votive chapel tucked in the western arcade.
 transform(-130,57,-178,1.11,()=>{
  island(0,-8,0,9,29);
  col(0,-5,0,5.9,5.2,ivory,0,.75,12);
  box(0,.15,-1,10.4,7,2,pearl);
  arch(0,-5,0,10,17,2,fire);plaque();
  for(let s of [-1,1]){gem(s*5,1.1,1,.46,1.97,white);glow(s*5,1.1,1,5,fire)}
 });
 for(let i=0;i<12;i++)outpost(i%2?-188:52,range(-27,4),-75-i*15,range(6,14),range(80,161),false);
 flush()
}
function orrery(){
 const x=36,y=108,z=-394;
 island(x,54,z,39,98);
 transform(x,y,z,0,()=>{
   pool(-53,30);
   col(0,-43,0,12,16,ivory,0,.48,12);
   for(let i=0;i<4;i++)col(0,-51+i*3,0,13-i*1.98,1,gold,1,1,12);
   circle(12,31,i=>{
     needle(0,-53,0,i%3===0?52:24,2.75,0);
     gem(0,-26,0,1.05,4,teal)
   });
   rotor(0,0,0,()=>dial(33,fire),.13);
   rotor(0,0,0,()=>{ring(0,0,0,36,.57,pearl,0);ring(0,0,0,35,.18,white,2);radial(20,i=>gem(0,36,0,1,2.2,i%5?gold:lilac,1))},-.28,'y',1.);
   rotor(0,0,0,()=>{ring(0,0,0,28,.62,gold,1);radial(8,()=>gem(0,28,0,1.1,4,fire))},.26,'x',.37);
   rotor(0,0,0,()=>{
     put(shape('orb',()=>new T.IcosahedronGeometry(1,2)),0x70e2ff,0,0,0,10,10,10,1);
     radial(12,()=>gem(0,14.5,0,.73,3.4,ivory,1));
     for(let i=0;i<6;i++)ring(0,0,0,11,.16,fire,2,0,i*PI/6)
   },-.36,'y');
   glow(0,0,0,57,0xffdb94,.75,0);
   glow(0,0,12,23,0xb7eaff,1.2);
   for(let i of [-1,1]){
     gem(0,i*43,0,4,10,gold,1);
     gem(0,i*57,0,1,4,fire);glow(0,i*57,0,12,fire)
   }
 });
 for(let i=0;i<7;i++){
  let a=PI*1.04+i*.23;
  outpost(x+157*sin(a),range(16,54),z+157*cos(a),range(6,15),range(39,112),false);
 }
 flush()
}
function glass(){
 for(let i of [-1,1]){
  for(let j=0;j<6;j++){
   const x=-52+i*(35+Math.abs(j-2)*8)+Math.max(3-j,0)*5, z=-696-j*22;
   outpost(x,78,z,9,83+rand()*74,j%2===0);
   gem(x,208,z,2,11,white);
   glow(x,211,z,19,lilac,.44);
  }
 }
 transform(15,135,-637,.95,()=>{
  dial(27,teal);
  rotor(0,0,0,()=>{
    radial(16,i=>{
     const h=i%2?34:39;
     gem(0,h,0,2.66,11,pearl,0);gem(0,h,1.5,1.2,9,teal);
     link(vec(0,44,0),vec(5,27,0),.3,gold,1);
     link(vec(0,44,0),vec(-5,27,0),.3,gold,1)
    })
  },-.065)
 });
 for(let j=0;j<6;j++){
   transform(-42,143+3.5*j,-704-j*13,0,()=>{
    rotor(0,0,0,()=>{
      radial(4,()=>{
        box(0,17,0,34,.68,1,ivory);box(0,16.45,0,34,.36,.49,j%2?fire:teal,2);
        gem(0,17,0,1.06,2.43,gold,1)
      })
    },.1,'z',j*.18)
   })
 }
 flush()
}
function crown(){
 causeway(-795,-1022,145,203,26);
 for(let i=0;i<13;i++)for(let s of [-1,1]){
   const z=-839-i*22,x=s*(38+Math.abs(i-6)*4),y=100+i*3.4;
   if(i%2===0)outpost(x,y,z,13,98+range(-20,25));
   else needle(x,y,z,112,4,0);
   if(i<10)gem(x*.51,179+i*4,z,1,8,white)
   if(i===6&&s===1)flush()
 }
 gate(0,202,-951,25,true,teal);
 flush();
 island(0,172,-1210,98,141);
 transform(0,257,-1210,0,()=>{
   pool(-84,65);
   gate(0,0,0,43,true);
   rotor(0,0,-17,()=>{
     radial(32,i=>{gem(0,72,0,i%2?1.38:2.08,i%2?12:19,ivory,0);gem(0,71,1,1,17,fire)});
     ring(0,0,0,91,1,gold,1)
   },.016);
   put(shape('sun',()=>new T.SphereGeometry(1,40,32)),0xfffdf1,0,0,0,15,15,15,3);
   for(let j=0;j<4;j++)ring(0,0,0,18+3*j,.31,fire,2);
   glow(0,0,17,65,0xffaa43,.62,0,true);glow(0,0,18,35,0xffdd97,.66,1,true);
   for(let i of [-1,1]){
     needle(i*34,-86,0,57,5,1);
     needle(i*70,-85,8,78,6,1);
     waterfall(i*47,-84,84,28,173)
   }
   for(let i=0;i<11;i++){
    let a=(i-5)*.24;
    needle(Math.sin(a)*83,-85,-Math.cos(a)*84,104+54*cos(a*3.8),6.2,0)
   }
 });
 for(let i of [-1,1])for(let j=0;j<5;j++){
   outpost(i*range(127,243),range(105,182),range(-1445,-1160),range(11,28),range(119,208),false)
 }
 flush()
}
export function generate(){
 dawn();approach();basilica();orrery();gardens();glass();crown();
 crossing(119,87,-419,-.1,49);crossing(118,103,-530,.29,49);flush();
 for(let i=0;i<130;i++){
   let z=range(-1430,295),x=range(168,482)*(i%2?-1:1);
   const y=-z*.155+range(-72,72);
   if(Math.abs(z+510)<180&&x>0&&x<295)continue;
   outpost(x,y,z,range(5,16),range(34,130),false);
   if(i%30===0)flush()
 }
 for(let i=0;i<200;i++){
  let z=range(-1330,224),x=range(-246,241),y=-z*.17+range(-46,175);
  if(Math.abs(x)<160&&Math.abs(y+z*.17-34)<75)continue;
  const r=range(.24,1.1);
  gem(x,y,z,r,4.4*r,rand()>.5?gold:pearl,1);
  if(i%3===0)glow(x,y,z,9*r,fire,.85)
 }
 flush();finishLights();particles();
 for(let i=-1;i<13;i++){
   let z=210-i*149, base=-z*.16;
   for(let j=0;j<5;j++)cloud(range(-335,335),base-range(45,112),z+range(-93,93),range(224,409));
   for(let s of [-1,1]){
    for(let j=0;j<2;j++)cloud(s*range(227,415),base+range(-45,98),z+range(-105,90),range(204,402),.95);
    cloud(s*range(100,166),base-13,z,range(99,197));
   }
 }
 for(const s of [-1,1]){
  cloud(s*79,8,87,108);cloud(s*116,53,-35,153);cloud(s*203,95,-147,225);
  cloud(s*138,195,-1147,246);cloud(s*228,224,-1348,312)
 }

 for(let side of [-1,1]){
  cloud(side*171,64,5,205,.86,.28);
  cloud(side*198,83,-103,245,.87,.38);
  cloud(-43+side*141,140,-205,187,.89,.82);
  cloud(-87+side*195,116,-258,272,.92,.72);
  cloud(32+side*163,112,-343,195,.73,.32);
  cloud(118+side*193,117,-531,215,.54,.24);
  for(let i=0;i<5;i++){
   const x=side*(88+i*29)-24;
   cloud(x,116+i*23,-677-i*39,158+i*29,.94,1);
   cloud(x+side*28,220+i*17,-652-i*45,184+i*19,.87,1)
  }
  cloud(side*126,239,-1198,192,.82,.22);
  cloud(side*182,301,-1338,268,.82,.22)
 }
 finishClouds()
}
