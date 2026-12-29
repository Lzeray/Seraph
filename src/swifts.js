import * as T from 'three';
import {scene,events,camera,fx,TAU,range,rand} from './render.js';

// Small flocks trace banking ellipses across the two longer, quiet shots.
// The wing flex lags from shoulder to wrist to the narrow tips.
export function swifts(){
 const verts=[],colors=[];
 function tri(a,b,c,shade){verts.push(...a,...b,...c);colors.push(shade,shade,shade)}
 for(const k of [-1,1]){
  const shoulder=[0,.03,-.31],hip=[0,0,.34],wrist=[k*.74,.16,-.28],elbow=[k*.64,.075,.09];
  tri(shoulder,wrist,elbow,.91);tri(shoulder,elbow,hip,.83);
  tri(wrist,[k*1.6,.02,.36],elbow,.73);
  tri([0,0,.2],[k*.26,0,.89],[0,.05,.6],.8);
  tri([0,.045,-.54],[.135*k,0,.05],[0,0,.47],.56)
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 geo.setAttribute('shade',new T.Float32BufferAttribute(colors,1));
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:fx,
  vertexShader:`
    uniform float clock;
    attribute float shade;
    varying vec3 color;
    void main(){
     float phase=instanceColor.x;
     float s=clock*instanceColor.y+phase;
     vec3 p=position;
     float reach=abs(p.x);
     float flex=sin(s-reach*.85)*(.14+.58*smoothstep(-.4,.51,sin(s*.17)))+.18;
     p.y+=reach*flex;
     p.x*=cos(flex*.86);
     vec4 wp=instanceMatrix*vec4(p,1.);
     vec4 eye=viewMatrix*wp;
     vec3 wing=mix(vec3(.175,.155,.235),vec3(.99,.88,.72),instanceColor.z);
     color=mix(wing*(shade+.14+.12*flex),vec3(.83,.795,.83),smoothstep(42.,202.,-eye.z));
     gl_Position=projectionMatrix*eye;
    }`,
  fragmentShader:`varying vec3 color;void main(){gl_FragColor=vec4(color,1.);}`
 });
 const pose=new T.Object3D();
 for(const [x,y,z,rx,rz,initial,n] of [[0,60,101,57,38,5.1,10],[-5,85,4,70,26,.1,9],
         [3,136,-361,42,19,3.8,8],[0,218,-1117,77,32,1.35,12],[0,282,-1222,105,49,3.7,15]]){
   const flock=new T.InstancedMesh(geo,mat,n);
   const spots=[];
   for(let i=0;i<n;i++){
     spots.push([i*range(.074,.131),range(-4,4),range(-9,9),range(.81,1.56)]);
     flock.setColorAt(i,new T.Color(rand()*TAU,range(7.5,10.5),i%4===0?.85:rand()*.28));
   }
   flock.frustumCulled=false;scene.add(flock);
   events.push(t=>{
    flock.visible=Math.abs(camera.position.z-z)<250+rz&&Math.abs(camera.position.y-y)<208;
    if(!flock.visible)return;
    const rate=9/rx;
    spots.forEach(([lag,h,r,size],i)=>{
     const a=initial+t*rate-lag, b=Math.sin(a), c=Math.cos(a);
     pose.position.set(x+(rx+r)*b,y+h+Math.sin(2*a+r*.4)*3+.69*Math.sin(t*1.58+lag),z+(rz+r)*c);
     pose.rotation.set(.08*Math.cos(t+lag),Math.atan2(-(rx+r)*c,(rz+r)*b),.24+.17*Math.sin(a*2),'YXZ');
     pose.scale.setScalar(size);
     pose.updateMatrix();flock.setMatrixAt(i,pose.matrix)
    });
    flock.instanceMatrix.needsUpdate=true
   })
 }
}
