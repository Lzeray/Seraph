import * as T from 'three';
import {scene,shape,put,fx,flush,events,TAU,range,rand} from './render.js';
import {col,gem,ivory,gold} from './architecture.js';
import {bloom} from './blossom.js';

function lily(x,y,z,r,i){
 const pad=shape('pad',()=>new T.CylinderGeometry(1,.95,.08,18,1,false,.26,TAU-.29));
 put(pad,i%3===0?0x39956a:0x72b74c,x,y+.07,z,r,1,.86*r,0,0,i*1.94);
 if(i%4){
  const rose=[0xff80bb,0xe89cff,0xffccb9][i%3];
  bloom(x,y+.28,z,r*.51,rose,.25,i);
  gem(x,y+.36,z,r*.12,r*.22,0xffc15d,4)
 }
}
export function springs(){
 const sprays=[],seeds=[],bases=[];
 function stream(x,y,z,reach,height,spread,duration,count){
  for(let i=0;i<count;i++){
   bases.push(x,y,z);
   sprays.push(reach+range(-1,1)*spread,height*range(.8,1.14),range(-spread,spread));
   seeds.push(rand(),duration*range(.94,1.06),range(.042,.186))
  }
 }
 for(const [x,y,z,s] of [[121,79,-428,1.2],[125,92,-466,1],[108,103,-549,1.42]]){
  for(const side of [-1,1]){
   const X=x+side*s*16;
   col(X,y+1,z,1.4,2,ivory,0,.68,10);
   col(X,y+2,z,1.9,.26,gold,1,1,10);
   col(X,y+2.42,z,2.38,.8,ivory,0,.64,10);
   col(X,y+2.86,z,2.41,.2,gold,1,1,10);
   const length=-side*12*s;
   stream(X,y+2.92,z,length,5.68*s,1.15,1.87,625);
   for(let j=0;j<4;j++){
    const a=TAU*j/4+.37;
    stream(X+length,y+.06,z,Math.cos(a)*2,1.47,2.2,1.08,58)
   }
   for(let i=0;i<13;i++){
    const a=i*2.39,b=3.5*Math.sqrt(i+.82);
    lily(X+Math.cos(a)*b,y,z+1+Math.sin(a)*b,range(1.34,2.7),i)
   }
  }
 }
 for(let i=0;i<14;i++){
   lily(125+(i%2?-1:1)*range(3,10),92,-470-i*1.56,range(1.04,2.2),i)
 }
 flush();
 const geo=new T.BufferGeometry();
 for(const [key,data] of [['position',bases],['flow',sprays],['seed',seeds]])
   geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
 const mat=new T.ShaderMaterial({uniforms:fx,transparent:true,depthWrite:false,
  vertexShader:`
    uniform float clock,wind;
    attribute vec3 flow,seed;
    varying float alpha,sparkle;
    void main(){
     float phase=fract(clock/seed.y+seed.x);
     vec3 p=position+vec3(flow.x,0.,flow.z)*phase;
     p.y+=4.*flow.y*phase*(1.-phase)-step(2.,flow.y)*2.92*phase;
     p.z+=phase*(.5*wind*sin(phase*5.+clock*2.+p.z));
     vec4 eye=viewMatrix*vec4(p,1.);
     alpha=smoothstep(.0,.06,phase)*(1.-smoothstep(.88,1.,phase))*smoothstep(1.1,4.,-eye.z)*(1.-smoothstep(46.,123.,-eye.z));
     sparkle=pow(.5+.5*sin(clock*7.+seed.x*170.),5.);
     gl_PointSize=clamp(670.*seed.z/max(.25,-eye.z),1.,15.);
     gl_Position=projectionMatrix*eye;
    }`,
  fragmentShader:`
    varying float alpha,sparkle;
    uniform vec4 cycle;
    void main(){
     vec2 q=gl_PointCoord*2.-1.;
     float d=dot(q,q);
     vec3 col=mix(vec3(.48,.86,.98),vec3(1.,.98,.9),sparkle*.86+.36*d);
     col*=1.-cycle.x*vec3(.54,.42,.18)*(1.-sparkle);
     gl_FragColor=vec4(col,alpha*(.54+.39*sparkle)*(1.-smoothstep(.18,1.,d)));
    }`
 });
 const mist=new T.Points(geo,mat);
 mist.renderOrder=5;scene.add(mist);
 events.push(()=>mist.visible=fx.grove.value>.02)
}
