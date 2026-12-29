import * as T from 'three';
import {vec,PI,TAU,rand,range,shape,put,transform,flush,glow,local} from './render.js';
import {box,col,gem,link,ring,circle,radial,wings,waterfall,ivory,gold,white,fire,lampPositions} from './architecture.js';
import {flower,tree,vine} from './grove.js';
const {cos,sin}=Math;
export const perches=[];
const bone=0xffe6b9,sand=0xdfb287,cedar=0x9a5932,wood=0xc88948,iron=0x482d34,slate=0x654453;
const facet=()=>shape('figurine',()=>new T.IcosahedronGeometry(1,1));
function lantern(x,y,z,s=1){
 lampPositions.push(local(x,y,z));
 transform(x,y,z,0,()=>{
  col(0,0,0,.68,2.1,0xffd06a,2,1.3,6);
  col(0,1.16,0,1.05,.86,iron,0,.28,6);
  col(0,-1.16,0,.29,.45,iron,0,2.9,6);
  for(let i of [-1,1])col(0,i,0,.94,.18,gold,1,1,6);
  circle(6,.77,()=>box(0,0,0,.126,2.19,.126,iron));
  gem(0,-1.68,0,.39,.61,gold,1);glow(0,.1,.79,5.9,0xff903a,1.37,0)
 },s)
}
function seraph(x,y,z,a,s){
 transform(x,y,z,a,()=>{
   for(let j=0;j<5;j++)col(0,.8+j*1.22,0,11-j*1.34,1.41,j===3?gold:bone,j===3?1:0,1,12);
   transform(0,21,-1,0,()=>wings(6.6));
   ring(0,26,-1.1,4.4,.36,gold,1);
   ring(0,26,-1.1,4.92,.1,fire,2);
   transform(0,26,-1.1,0,()=>radial(12,i=>gem(0,5.03,0,.27,i%3?.48:1.55,fire,1)));
   // Gathered folds, an enamel mantle and a cowled face.
   col(0,11.31,0,4.83,11.42,ivory,0,.41,12);
   circle(16,3.98,i=>{
     link(vec(0,6,.47),vec(-.8,16.3,-2.36),.59,i%3===0?gold:bone,i%3===0?1:0);
     gem(0,6.42,.24,.71,.83,bone,0)
   });
   col(0,16.87,0,2.4,.76,gold,1,1,12);
   col(0,19.65,0,2.17,5.4,bone,0,1.61,12);
   put(facet(),slate,0,25,-.64,3.36,4,2.97);
   put(facet(),bone,0,25,.75,2.15,2.81,1.94);
   gem(0,26.8,2.38,.33,.68,gold,1);
   gem(0,26.86,2.67,.127,.295,white);
   for(const k of [-1,1]){
    link(vec(.42*k,25.03,2.68),vec(.83*k,24.94,2.54),.056,slate);
    link(vec(.83*k,24.94,2.54),vec(1.34*k,25.21,2.21),.056,slate);
    gem(.92*k,24.47,2.55,.085,.24,gold,1);
    link(vec(k*1.6,26.94,2.05),vec(k*2.15,23.2,1.82),.43,gold,1);
    link(vec(k*2.15,23.2,1.82),vec(k*1.78,21.8,2.1),.29,gold,1);
   }
   for(const k of [-1,1]){
    link(vec(k*1.9,27,.56),vec(k*3.48,20.6,.6),1.01,ivory);
    link(vec(k*2.52,21,0),vec(k*4.22,18.3,2),1.39,bone);
    link(vec(k*4.22,18.3,2),vec(k*1,19.8,3.68),.85,ivory);
    link(vec(k*3.15,21.7,1),vec(k*.5,17.1,2.63),.18,gold,1);
    put(facet(),bone,k*.94,19.9,3.7,.76,.53,.76);
   }
   gem(0,21.5,4.06,1.08,1.72,fire);glow(0,21.7,5.18,7.4,0xffc963,1.25);
   for(let j=0;j<17;j++){
    const a=range(-1.6,1.6),r=range(6.8,10.75);
    flower(r*sin(a),2+(10.75-r)*.88,r*cos(a),.79)
   }
 },s)
}
export function approach(){
 for(let side of [-1,1]){
  const X=side*20;
  col(X,6,134,13,28,sand,0,.93,10);
  col(X,18.8,134,14,2.71,0xb7bd51,0,1,10);
  seraph(X,20,134,-side*.61,.76);
  tree(X+side*11,19,131,side*.8,.45);
  for(let i=0;i<5;i++){
    let z=184-i*19,y=7+i*2.6;
    col(16*side,y-9.17,z,7,17,slate,0,1.28,7);
    col(16*side,y,z,8.8,2,0xa7ba45,0,1,8);
    if(i%2===0)tree(17.6*side,y,z,i,.25)
    for(let k=0;k<8;k++)flower((14+range(-4,6))*side,y+1,z+range(-6,6),range(.5,1.2))
  }
 }
 flush();
 col(0,184,-1180,26,25,bone,0,.98,14);
 seraph(0,196,-1180,0,2.1);
 flush()
}
function lintel(s,y,z,w){
 box(s,y,z,w,.73,1.65,cedar);
 box(s,y+.37,z,w,.13,1.78,wood);
 for(let k of [-1,1]){
  box(s+k*(w*.5-.86),y,z,.21,1.02,1.87,gold,1);
  box(s+k*(w*.5-.78),y-.64,z,.72,1.39,1.15,iron)
 }
}
export function crossing(x,y,z,a,width=36,dip=4.5){
 transform(x,y,z,a,()=>{
  const arc=i=>vec(width*(i-.5),-dip*sin(PI*i),0);
  const n=Math.floor(width/1.26);
  for(let j=0;j<=n;j++){
    const p=arc(j/n);
    const slope=Math.atan(-dip*PI/width*cos(PI*j/n));
    box(p.x,p.y,p.z,width/n-.07,.42,6+range(-.34,.4),j%3?wood:cedar,0,slope);
    for(let s of [-1,1]){
      const knot=p.clone().add(vec(0,2.3,2.6*s));
      if(j%4===0){
        box(knot.x,p.y+.91,knot.z,.32,3.59,.32,cedar);
        gem(knot.x,p.y+2.84,knot.z,.23,.47,gold,1);
        if(j%8===0)vine(knot.x,p.y,knot.z,range(3,8))
      }
      if(j<n){
        let near=arc((j+1)/n).add(vec(0,2.3,2.6*s));
        link(knot,near,.11,wood);
        link(knot.add(vec(0,-2.7,0)),near.add(vec(0,-2.7,0)),.22,iron)
      }
    }
  }
  for(const s of [-1,1])lantern(s*(width/2-2),3.7,2.6,.72)
 })
}
export function ruinArch(width,idx){
 const r=width*.5,h=21;
 for(let s of [-1,1]){
  let x=(r+2.2)*s;
  for(let j=0;j<6;j++){
   box(x,h*(j+.5)/6,0,4.92,3.45,5.5,j%2?rockColor(idx):sand);
   box(x,h*(j+.5)/6,2.9,2,3.44,.65,slate);
   if(j===0||j===5){
    box(x,j===0?1:h,0,6.27,1.18,6.46,slate);
    box(x,j===0?1.73:h+.67,0,6.27,.22,6.46,gold,1)
   }
  }
  if(idx!==7||s>0){
    lintel(x,18,4,9);
    if((idx===2&&s<0)||(idx===6&&s>0)||(idx===10&&s<0)){
     const perch=local(x-2.42*s,18.436,4);
     const inward=local(x-3.42*s,18.436,4.7).sub(perch);
     perches.push([perch,Math.atan2(inward.x,inward.z)])
    }
    link(vec(x-s*3,17.91,4),vec(x,14,3),.48,cedar);
    link(vec(x-s*3,18,4),vec(x-s*3,14,4),.15,iron);
    lantern(x-s*3,12.95,4,1.19);
    vine(x+s*2,19,4,12.4)
  }
  for(let k=0;k<11;k++){
   let a=(k+.5)*PI/22;
   if(idx%3===1&&s===1&&k>=7)continue;
   let d=r+2.38;
   transform(s*cos(a)*d,h+sin(a)*d,0,0,()=>{
    box(0,0,0,4.76,d*PI/22-.04,5.85,k%2?rockColor(idx):sand);
    box(-s*2.32,0,0,.43,d*PI/22+.2,6.29,slate);
    box(-s*2.04,0,3.06,.22,d*PI/22+.07,.23,gold,1);
    if(k%3===1)gem(0,0,3.21,.43,1,fire,1)
   },1,s*a)
  }
 }
 if(idx%3!==1){
  gem(0,h+r+2,3,2.02,3.4,slate,0);gem(0,h+r+2,4.4,1,2,gold,1)
 }
}
const rockColor=i=>i%2?0xc68a65:0xc9a48a;
export function ravine(x,y,z,side,j){
 const X=x+side*(45+range(-4,9));
 const rt=shape('crag',()=>new T.DodecahedronGeometry(1,0));
 for(let k=0;k<5;k++){
  const h=range(23,87)*(side>0&&j>=10?.46:1),u=X+side*range(9,24),v=z+range(-27,27);
  put(rt,k%3?0x996c65:0xb67853,u,y-h*.51,v,21,h,20,0,.15*side,rand());
  col(u,y+h*.32,v,17,3.55,0xb7bd5a,0,.85,7)
 }
 col(X,y-19,z,13,38,sand,0,1.21,8);
 col(X,y,z,16,2,0xbac44e,0,1,9);
 tree(X,y,z,j,.59);
 if(j%2===0)waterfall(X-side*15,y+1,z,13,82,-side*PI*.5);
}
