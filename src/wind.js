import * as T from 'three';
import {vec,scene,fx,range,rand,events,clamp,smooth} from './render.js';
import {at} from './flight.js';
export function gusts(){
 const vertices=[],seeds=[],coords=[];
 // Long threads bend through a vortex before dissolving into motes.
 for(let i=0;i<305;i++){
  const p=at(range(1,55)).add(vec(range(-53,53),range(-17,28),range(-39,39)));
  const seed=[rand(),rand(),rand()];
  for(let j=0;j<15;j++){
   for(const k of [0,1,3,0,3,2]){
    vertices.push(...p.toArray());seeds.push(...seed);
    coords.push((j+(k>>1))/15,k%2)
   }
  }
 }
 const g=new T.BufferGeometry();
 for(let [name,a,n] of [['position',vertices,3],['seed',seeds,3],['uv',coords,2]])g.setAttribute(name,new T.Float32BufferAttribute(a,n));
 const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,uniforms:fx,
  vertexShader:`attribute vec3 seed;
    uniform float clock,wind;
    varying float alpha;
    void main(){
     float phase=fract(clock*(.39+seed.y*.25)+seed.x);
     float s=uv.x*2.-1.;
     vec3 p=position;
     p.x+=(phase-.5)*95.+s*(12.+14.*seed.z);
     p.y+=sin(.092*p.x+clock*1.1+seed.x*19.)*(.92+2.*seed.y)+(uv.y-.5)*.167;
     p.z+=s*7.+cos(.1*p.x+seed.z*16.)*1.3;
     float d=distance(cameraPosition,p);
     alpha=wind*(1.-s*s)*sin(phase*3.14159)*smoothstep(3.,16.,d)*(1.-smoothstep(44.,144.,d))*.43;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
  fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(1.,.945,.768,alpha);}`
 });
 mat.forceSinglePass=true;
 const mesh=new T.Mesh(g,mat);mesh.renderOrder=8;scene.add(mesh);
 events.push(()=>mesh.visible=fx.wind.value>.065)
}
export function localWind(z,t){
 return clamp((smooth(143,43,z)*(1-smooth(-96,-156,z))*.43
  +smooth(-333,-398,z)*(1-smooth(-561,-661,z))*.87
  +smooth(-692,-773,z)*(1-smooth(-919,-1030,z))*.62)*(.73+.24*Math.sin(t*1.73)))
}
