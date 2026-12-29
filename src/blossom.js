import * as T from 'three';
import {shape,put,transform,TAU,local} from './render.js';

// A shared calyx with two offset whorls. Store each petal's radial axis
// and bend coordinate, so even the inner petals can uncurl from the base.
function corolla(){
 const points=[],axes=[],coords=[],index=[];
 for(let j=0;j<12;j++){
  const a=j*TAU/6+(j>=6?.49:0);
  const x=Math.cos(a),z=Math.sin(a),s=j>=6?.69:1;
  for(let i=0;i<=6;i++){
   const u=i/6,r=s*(.11+1.53*u),w=s*(.045+.53*Math.sin(Math.PI*Math.pow(u,1.32))**.61);
   for(let v=-1;v<=1;v++){
    const n=points.length/3;
    points.push(x*r-z*w*v,s*(.08+.31*u*u+.14*v*v*Math.sin(u*Math.PI)),z*r+x*w*v);
    axes.push(x,s,z);coords.push(u,v);
    if(i>0&&v>-1)index.push(n-4,n-3,n,n-4,n,n-1)
   }
  }
 }
 const geo=new T.BufferGeometry();
 for(const [name,data,size] of [['position',points,3],['normal',axes,3],['uv',coords,2]])
  geo.setAttribute(name,new T.Float32BufferAttribute(data,size));
 geo.setIndex(index);
 return geo
}
export function bloom(x,y,z,r,color,tilt=0,spin=0){
 const p=local(x,y,z);
 const signed=Math.sin(p.x*8.46+p.z*4.9);
 // A wave of flowering follows the terraces from south to north.
 let t=4+(184-p.z)*.092;
 if(p.z<0)t=24-p.z*.078;
 if(p.z<-334)t=61.32+(-p.z-432)*.051+(p.x-120)*.024;
 if(p.z<-900)t=97+(p.x+20)*.09;
 transform(x,y,z,spin,()=>{
  put(shape('blossom',corolla),color,0,0,0,r,r,r,-1-Math.max(.1,t+signed*.28));
 },1,0,tilt)
}
