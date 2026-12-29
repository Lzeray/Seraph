import * as T from 'three';
import {fx,scene} from './render.js';

// Tapered grass blades share a small mesh per island. A tuft has a common
// shade and wind phase, while its individual blades lean in different directions.
const material=new T.ShaderMaterial({
 uniforms:fx,side:T.DoubleSide,
 vertexShader:`
  attribute vec2 tip;
  varying vec3 tint;
  uniform vec4 cycle;
  uniform float clock,wind;
  void main(){
   vec3 p=position;
   float wave=sin(clock*1.72+p.z*1.9+p.x*.72)+.5*sin(clock*2.7-p.x*2.9);
   p.x+=tip.x*tip.x*(.033+.042*wind)*wave;
   vec3 root=mix(vec3(.21,.32,.115),vec3(.39,.47,.12),tip.y);
   vec3 end=mix(vec3(.53,.71,.22),vec3(.995,.885,.374),tip.y);
   tint=mix(root,end,tip.x)*(.963+wave*.061);
   tint*=vec3(1.)-cycle.x*vec3(.83,.71,.355)-cycle.w*vec3(.045,.25,.23);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
 fragmentShader:`varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}`
});
export function grass(x,y,z,r,seed){
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const points=[],tip=[],index=[];
 for(let i=0;i<r*r*14;i++){
  const a=i*2.39996,d=r*Math.sqrt(random());
  const X=x+d*Math.cos(a),Z=z+d*Math.sin(a);
  const height=(.124+.258*random())*Math.min(1,.24+d/r);
  const hue=.34+.23*Math.sin(X*1.87+Z*.56)+.4*random();
  for(let j=0;j<5;j++){
   const h=height*(.45+.73*random());
   const angle=j*2.4+a,dx=Math.sin(angle),dz=Math.cos(angle);
   const w=.026+.024*random(),n=points.length/3;
   for(const [t,side] of [[0,1],[0,-1],[.55,.61],[.55,-.61],[1,0]]){
    const spread=.083+t*t*h*.59;
    points.push(X+dx*spread+dz*w*side,y-.025+h*t,Z+dz*spread-dx*w*side);
    tip.push(t,hue)
   }
   index.push(n,n+1,n+2,n+2,n+1,n+3,n+2,n+3,n+4)
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('tip',new T.Float32BufferAttribute(tip,2));
 g.setIndex(index);
 const mesh=new T.Mesh(g,material);
 mesh.visible=false;scene.add(mesh);
 return mesh
}
