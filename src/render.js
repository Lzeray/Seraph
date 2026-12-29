import {resolution} from './quality.js';
import {flowerVertex,flowerFragment} from './petals.js';
import {front,driftCloud} from './weather.js';
import {diffusion,lensState,setLight} from './optical-pass.js';
import * as T from 'three';
import {mineral} from './materials.js';
import {trackMesh,filter} from './visibility.js';
export const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const {PI}=Math, TAU=2*PI;
export const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
export const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
let seed=71493;
export function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
export const range=(a,b)=>a+(b-a)*rand();
export const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.24,780);
export const fx={storm:{value:0},rockMap:{value:mineral()},clock:{value:0},beat:{value:0},day:{value:0},dusk:{value:0},grove:{value:0},ruins:{value:0},dawn:{value:0},wind:{value:0}};
export const events=[];
// Zero time weights preserve the hand-lit camera route.
fx.cycle={value:new T.Vector4(0,0,0,0)};
fx.sunPath={value:vec()};
fx.flowerSleep={value:0};
fx.solarPower={value:1};
const haze=`
uniform float clock,beat,day,dusk,grove,ruins,dawn,wind,storm;
uniform vec4 cycle;
uniform vec3 sunPath;
uniform float solarPower;
float skyWeight(){return dot(cycle,vec4(1.));}
vec3 palette(vec3 original,vec3 night,vec3 sunrise,vec3 noon,vec3 sunset){
 return original*(1.-skyWeight())+night*cycle.x+sunrise*cycle.y+noon*cycle.z+sunset*cycle.w;
}
vec3 horizon(vec3 dir){
 vec3 color=mix(vec3(.64,.847,1.),vec3(1.,.806,.644),day);
 color=mix(color,vec3(.68,.65,.95),dusk);
 color=mix(color,vec3(1.,.844,.63),dawn);
 color=mix(color,vec3(.95,.694,.506),ruins);
 float glow=pow(max(0.,dot(dir,normalize(sunPath))),5.)*solarPower;
 color=mix(color,vec3(.39,.46,.61),storm*.92);
 color=mix(mix(color,vec3(1.,.959,.88),glow*.71),vec3(.95,.94,.76),grove*.94);
 vec3 sky=palette(color,vec3(.155,.185,.366),vec3(1.,.705,.583),vec3(.73,.903,1.),vec3(1.,.45,.242));
 return sky*(1.-.33*skyWeight()*storm)+glow*vec3(.25,.36,.25)*skyWeight();
}
vec3 fog(vec3 col,vec3 delta){
 float d=length(delta);
 vec3 dir=delta/max(.01,d);
 vec3 hz=mix(horizon(dir),vec3(.32,.54,.91),smoothstep(.0,.68,dir.y)*.65*(1.-cycle.x));
 hz=mix(hz,vec3(.46,.61,.92),smoothstep(.15,.80,-dir.y)*.74*(1.-cycle.x));
 float fog=1.-exp(-pow(max(d-23.,0.)*(.00435+grove*.0038+ruins*.0063),1.48));
 return mix(col,hz,fog*.99);
}
`;
const sky=new T.Mesh(new T.SphereGeometry(710,52,32),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:fx,vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:haze+`
 varying vec3 dir;
 float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float band(float f,float edge){return 1.-smoothstep(edge,edge+fwidth(f)*1.3,abs(f));}
 // A narrow trail on the celestial sphere. The next one crosses a
 // different patch of sky, independent of which way the pilot looks.
 float meteor(vec3 d){
  float u=mod(clock-7.,27.)/1.53;
  if(u>=1. || d.y<.14)return 0.;
  float azimuth=floor((clock-7.)/27.)*2.4;
  vec3 forward=vec3(sin(azimuth),0.,-cos(azimuth));
  float front=dot(d,forward);
  if(front<.45)return 0.;
  vec2 p=vec2(dot(d,vec3(-forward.z,0.,forward.x)),d.y)/front;
  vec2 sweep=vec2(.94,-.44);
  vec2 v=p-vec2(-.49,.72)-sweep*u;
  float tail=clamp(-dot(v,sweep)/dot(sweep,sweep),0.,.26);
  float r=length(v+tail*sweep);
  float glow=exp(-r*460.)+.18*exp(-r*98.)+1.32*exp(-length(v)*136.);
  return glow*(1.-smoothstep(0.,.26,tail))*smoothstep(0.,.16,u)*(1.-smoothstep(.65,1.,u));
 }
 void main(){
  vec3 d=normalize(dir);float y=clamp(d.y,0.,1.);
  vec3 mid=mix(vec3(.085,.445,.91),vec3(.88,.518,.585),day);
  vec3 zen=mix(vec3(.038,.054,.235),vec3(.203,.098,.47),day);
  mid=mix(mid,vec3(.214,.136,.54),dusk);
  mid=mix(mid,vec3(.847,.564,.492),ruins);
  mid=mix(mid,vec3(.364,.644,.838),dawn);
  mid=mix(mid,vec3(.32,.68,.78),grove);
  mid=palette(mid,vec3(.052,.073,.185),vec3(.607,.572,.839),vec3(.16,.586,.99),vec3(.575,.217,.437));
  zen=palette(zen,vec3(.015,.023,.091),vec3(.126,.219,.55),vec3(.036,.246,.684),vec3(.062,.047,.223));
  vec3 c=mix(horizon(d),mid,smoothstep(-.075,.345,y));
  c=mix(c,zen,smoothstep(.15,.95,y));
  c=mix(c,palette(vec3(.22,.40,.73),vec3(.024,.037,.13),vec3(.59,.452,.667),vec3(.279,.554,.845),vec3(.443,.134,.295)),smoothstep(.09,.9,-d.y));
  vec3 light=normalize(sunPath);
  vec3 unlit=c;
  float sun=length(d-light);
  float a=atan(d.y-light.y,d.x-light.x);
  float rays=.5+.2*cos(a*7.+clock*.013)+.11*sin(a*22.-clock*.017)+.18*sin(a*39.+.1*sin(clock*.2))+.07*cos(a*93.);
  c+=vec3(1.,.83,.56)*(.28*exp(-sun*4.)+.62*exp(-sun*13.)+.055/(.055+sun*sun*21.));
  c+=vec3(.9,.95,1.)*rays*exp(-sun*3.)*.28;
  c+=vec3(1.,.94,.76)*(1.-smoothstep(.031,.035,sun)+.26*band(sun-.073,.0004)+.14*band(sun-.217,.00033));
  c=mix(unlit,c,solarPower);
  vec3 moon=normalize(vec3(-.495,.435,-1.));
  float dist=length(d-moon);
  vec3 right=normalize(cross(moon,vec3(0,1,0))),up=cross(right,moon);
  vec2 p=vec2(dot(d,right),dot(d,up));
  vec3 normal=vec3(p/.162,sqrt(max(0.,1.-pow(dist/.162,2.))));
  float shine=smoothstep(-.48,.9,dot(normal,normalize(vec3(.85,.46,-.3))));
  c+=vec3(.6,.81,1.)*exp(-7.*abs(dist-.16))*(.106+.29*cycle.x);
  c=mix(c,mix(c*.79,vec3(.98,.96,1.),shine),.83*(1.-smoothstep(.161,.163,dist)));
  c+=vec3(.67,.87,1.)*(band(dist-.162,.0005)*.51+band(dist-.198,.0002)*.38+band(dist-.209,.0001)*.32);
  float ring=length(vec2(p.x*.953-p.y*.3,(p.y*.953+p.x*.3)*4.3));
  if(dot(d,moon)>.66&&(dist>.162||p.y+.31*p.x<0.))c+=vec3(.74,.87,1.)*(band(ring-.304,.004)*.54+band(ring-.331,.0009)*.4+band(ring-.29,.0006)*.5);
  vec2 grid=vec2(atan(d.x,-d.z),asin(d.y))*94.;
  vec2 tile=floor(grid);
  float h=hash(tile);
  vec2 q=fract(grid)-vec2(.17+h*.66,.17+hash(tile+5.)*.66);
  float star=smoothstep(.85-cycle.x*.25,1.,h)*smoothstep(.0,.42,d.y);
  if(cycle.x>0.){
   float veil=exp(-abs(d.y-.52-.25*sin(3.*d.x+1.9*d.z)) * 14.);
   c+=cycle.x*(vec3(.06,.069,.154)*veil+vec3(.63,.81,1.)*star*exp(-length(q)*6.));
   c+=cycle.x*vec3(.67,.89,1.)*meteor(d);
  }
  c+=vec3(.9,.93,1.)*star*(.79+.2*sin(clock*1.35+h*314.))*exp(-length(q)*12.);
  if(storm>.001){
   c=mix(c,(vec3(.092,.116,.241)+vec3(.25,.275,.36)*(1.-y))*(1.-.56*cycle.x),storm*.86);
   c+=vec3(.74,.50,.31)*storm*.11*exp(-sun*4.)*solarPower;
  }
  gl_FragColor=vec4(c,1.);
 }`
}));
sky.renderOrder=3;sky.frustumCulled=false;scene.add(sky);
const building=new T.ShaderMaterial({
  uniforms:fx,side:T.DoubleSide,
  vertexShader:`
    varying vec3 N,P,C;varying vec2 surfaceUV;
    uniform float wind,clock,flowerSleep;
    varying float finish;
    attribute float surface;
    void main(){
     mat4 m=modelMatrix*instanceMatrix;
     // Surface 4 is a flower's golden center. Tuck it into the bud.
     float size=surface>3.5?1.-.98*smoothstep(.08,.70,flowerSleep):1.;
     vec4 wp=m*vec4(position*size,1.);
     if(instanceColor.g>instanceColor.r*1.06 && instanceColor.b<.54){
       float gust=sin(wp.y*.182+clock*2.7+wp.z*.09)+sin(wp.z*.37-clock*1.75);
       wp.x+=gust*wind*.52;
       wp.y+=sin(wp.x*.37-clock*2.1)*wind*.31;
     }
     mat3 A=mat3(m);
     N=normalize(A*(normal/vec3(dot(A[0],A[0]),dot(A[1],A[1]),dot(A[2],A[2]))));
     P=wp.xyz;C=instanceColor;finish=surface;
     vec3 coords=position*vec3(length(A[0]),length(A[1]),length(A[2]));
     vec3 face=abs(normal);
     surfaceUV=(face.y>.73?coords.xz:(face.x>face.z?coords.zy:coords.xy))*.105+m[3].xz*.011;
     if(instanceColor.r>.52&&instanceColor.b<.34&&face.y<.71)surfaceUV=vec2(uv.x*1.5,coords.y*.065+.5)+m[3].xz*.031;
     gl_Position=projectionMatrix*viewMatrix*wp;
    }`,
  fragmentShader:haze+`
    varying vec3 N,P,C;varying vec2 surfaceUV;
    varying float finish;
    uniform sampler2D rockMap;
    void main(){
      vec3 n=normalize(N);
      if(!gl_FrontFacing)n=-n;
      vec3 eye=normalize(cameraPosition-P);
      vec3 sun=normalize(mix(vec3(.66,.79,.38),mix(sunPath,vec3(-.495,.435,-1.),cycle.x),skyWeight()));
      float diffuse=max(0.,dot(n,sun));
      float skyLight=.5+.5*n.y;
      float rim=pow(1.-abs(dot(n,eye)),3.);
      vec3 color=C;
      if(finish<1.5){
        vec3 shadow=mix(vec3(.31,.41,.69),vec3(.39,.32,.66),dusk);
        shadow=mix(shadow,vec3(.52,.449,.46),grove);
        shadow=mix(shadow,vec3(.51,.413,.48),dawn*.82);
        shadow=mix(shadow,vec3(.428,.284,.31),ruins);vec3 soft=shadow+skyLight*vec3(.25,.28,.26);
        vec3 key=mix(vec3(.60,.44,.215),vec3(.67,.37,.13),day);
        color*=soft+key*(.06+.84*diffuse)+.05*max(0.,n.x);
        color+=vec3(1.,.83,.51)*(.04+.16*rim)*diffuse;
        vec4 surfaceNoise=texture2D(rockMap,surfaceUV);
        float grain=(surfaceNoise.r-.5)*.24+(surfaceNoise.a-.5)*.054;
        float fiber=(surfaceNoise.g-.5)*.095+(surfaceNoise.r-.5)*.235;
        float wood=step(.49,C.r)*(1.-step(.34,C.b))*(1.-step(C.r,C.g));
        float vein=(.05-surfaceNoise.b)*.075*step(.61,C.b);
        color*=1.+mix(grain+vein,fiber,wood)*(1.-smoothstep(65.,185.,length(P-cameraPosition)));
        color=color*.89; color-=.51*max(color-.86,vec3(0.));
        if(finish>.5){
          vec3 r=reflect(-eye,n);
          float spec=pow(max(dot(r,sun),0.),15.);
          float glint=pow(.5+.5*cos(r.y*11.+r.x*4.+.55),6.);
          color=C*(.52+.64*diffuse+.4*glint+.2*n.y)+vec3(1.,.91,.54)*(spec+.28*rim+.17*glint);
        }
      } else {
        color=C*(1.+beat*.14);
        if(finish>2.5&&finish<3.5)color=mix(vec3(.32,.43,.75)*(.72+.28*skyLight),color,solarPower);
      }
      if(finish<1.5){
        float shaft=smoothstep(.27,.96,.58+.23*sin(P.x*.047+clock*.45)+.29*sin(P.z*.081+P.y*.054-clock*.57));
        color*=mix(vec3(1.),vec3(.46,.52,.71),storm*(1.-.44*shaft));
        color+=vec3(1.,.89,.59)*shaft*.065*skyLight;
        // Project mottled canopy shadows in sunlight, in world space.
        if(grove>.001){
          vec2 lightUV=(P.xz-P.y*vec2(.51,-.82))*.029+vec2(.008,-.011)*clock;
          float dapple=texture2D(rockMap,lightUV).r;
          float shade=smoothstep(.376,.62,dapple+.064*sin(2.4*clock+P.x*.49+P.z*.35));
          vec3 foliage=mix(vec3(.59,.70,.79),vec3(1.27,1.19,.98),shade);
          color*=mix(vec3(1.),foliage,grove*.94);
          color+=vec3(.125,.116,.044)*grove*shade*shade*skyLight;
        }
      }
      if(finish<1.5 && skyWeight()>.001){
        float moonEdge=pow(max(dot(n,normalize(vec3(-.495,.435,-1.))),0.),2.);
        vec3 silver=vec3(.23,.41,.8)*(rim*.32+moonEdge*.18);
        vec3 night=color*vec3(.27,.376,.639)+silver;
        if(finish>.5)night+=vec3(.08,.091,.132)*rim;
        color=palette(color,night,color*vec3(1.12,.884,.876),color*vec3(1.01,1.055,1.11),
          color*vec3(.957,.645,.647)+vec3(.29,.103,.015)*rim*diffuse);
      }
      gl_FragColor=vec4(fog(color,P-cameraPosition),1.);
    }`
});
const flowers=new T.ShaderMaterial({uniforms:fx,vertexShader:flowerVertex,fragmentShader:flowerFragment,side:T.DoubleSide});
const solid=building.clone();solid.uniforms=fx;solid.side=T.FrontSide;
let detail=1;
const geometries=new Map();
export function shape(key,build){
 if(!geometries.has(key))geometries.set(key,build());
 return geometries.get(key)
}
const I=new T.Matrix4(),unit=vec(1,1,1);
let frame=I, batch=new Map(),target=scene;
export const rgb=(hex)=>new T.Color().setHex(hex,T.LinearSRGBColorSpace);
export function transform(x,y,z,yaw,fn,s=1,roll=0,pitch=0){
 const old=frame;
 const m=new T.Matrix4().compose(vec(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,'YXZ')),vec(s,s,s));
 frame=old.clone().multiply(m);fn();frame=old;
}
export function local(x,y,z){return vec(x,y,z).applyMatrix4(frame)}
export function put(g,c,x=0,y=0,z=0,w=1,h=1,d=1,finish=0,rz=0,ry=0,rx=0){
 let set=batch.get(g);if(!set)batch.set(g,set=[]);
 const Q=rz?.isQuaternion?rz:new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
 const m=new T.Matrix4().compose(vec(x,y,z),Q,vec(w,h,d)).premultiply(frame);
 set.push({m,c,finish})
}
export function flush(){
 for(let [geo,items] of batch){
  const g=new T.InstancedBufferGeometry();
  g.index=geo.index;g.attributes={...geo.attributes};g.instanceCount=items.length;
  const types=new Float32Array(items.length);
  g.setAttribute('surface',new T.InstancedBufferAttribute(types,1));
  const material=geo===geometries.get('blossom')?flowers:geo===geometries.get('feather')?building:solid;
  const mesh=new T.InstancedMesh(g,material,items.length);
  items.forEach(({m,c,finish},i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,rgb(c));types[i]=finish});
  mesh.computeBoundingSphere();target.add(mesh);if(target===scene)trackMesh(mesh,geo)
 }
 batch=new Map();
}
export function rotor(x,y,z,make,speed,axis='z',offset=0){
 const group=new T.Group();scene.add(group);
 const root=frame.clone().multiply(new T.Matrix4().makeTranslation(x,y,z));
 const parent=target,prevFrame=frame,prevBatch=batch;
 target=group;frame=I;batch=new Map();
 make();flush();target=parent;frame=prevFrame;batch=prevBatch;
 group.matrixAutoUpdate=false;
 const turn=new T.Matrix4();
 events.push(t=>{
  if(axis==='z')turn.makeRotationZ(t*speed+offset);
  else if(axis==='x')turn.makeRotationX(t*speed+offset);
  else turn.makeRotationY(t*speed+offset);
  group.matrix.copy(root).multiply(turn);group.matrixWorldNeedsUpdate=true
 });
 group.matrix.copy(root);return group
}
const textures=new T.TextureLoader();
const clouds=ASSETS.clouds.map(item=>textures.load(item));
const softGlow=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:fx,
 vertexShader:`attribute vec3 tone;attribute float size;attribute float sharp;
 varying vec3 color;varying vec2 v;varying float star;
 uniform float solarPower;
 void main(){
   vec4 center=modelViewMatrix*vec4(position,1.);
   color=tone*smoothstep(0.,4.,-center.z)*(1.-smoothstep(230.,540.,-center.z));
   if(sharp<0.)color*=solarPower;
   star=sharp<0.?-1.-sharp:sharp;v=uv*2.-1.;
   gl_Position=projectionMatrix*(center+vec4(v*size,0.,0.));
 }`,
 fragmentShader:`varying vec3 color;varying vec2 v;varying float star;uniform float beat;
 void main(){
  float d=length(v);
  float value=pow(max(0.,1.-d),3.)*.56+exp(-d*15.)*.64;
  if(star>.5)value+=pow(max(0.,1.-d),4.)*(exp(-abs(v.x)*95.)+exp(-abs(v.y)*135.))*2.;
  gl_FragColor=vec4(color*value*(1.+beat*.26),1.);
 }`});
const glows=[];
export function glow(x,y,z,size,c=0xffdb8a,strength=.75,sharp=1,solar=false){
 const p=local(x,y,z);
 // Encode sunlight in the sign so the other lights keep shining at night.
 glows.push({p,size:size*frame.getMaxScaleOnAxis(),color:rgb(c).multiplyScalar(strength),sharp:solar?-1-sharp:sharp})
}
export function finishLights(){
 const pts=[],uv=[],cols=[],scales=[],corners=[];
 for(const {p,size,color,sharp} of glows)for(const i of [0,1,3,0,3,2]){
   pts.push(...p.toArray());cols.push(...color.toArray());scales.push(size);corners.push(sharp);uv.push(i%2,i>>1)
 }
 const g=new T.BufferGeometry();
 for(const [key,a,n] of [['position',pts,3],['uv',uv,2],['tone',cols,3],['size',scales,1],['sharp',corners,1]])g.setAttribute(key,new T.Float32BufferAttribute(a,n));
 const mesh=new T.Mesh(g,softGlow);mesh.frustumCulled=false;mesh.renderOrder=10;scene.add(mesh)
}
const banks=[];
export function cloud(x,y,z,width,opacity=1,bank=0){
 banks.push({x,y,z,width,opacity,bank,tex:Math.floor(rand()*5),flip:rand()>.5?1:-1,
             speed:range(.15,.44),center:vec(),depth:0,w:0,h:0})
}
// Keep transparent clouds in back-to-front order but submit the entire sky
// in a single draw. The texture derivatives are computed before texture selection.
export function finishClouds(){
 const mat=new T.ShaderMaterial({
  uniforms:{...fx,maps:{value:clouds}},
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
   attribute vec4 centerWidth,cloudData;
   attribute vec3 layer;
   varying vec2 st;
   varying vec3 delta,params;
   varying vec2 climate;
   void main(){
    vec2 p=position.xy*vec2(centerWidth.w,cloudData.x);
    vec3 offset=layer.x<.5?vec3(p.x,p.y,0.):layer.x<1.5?vec3(0.,p.y,p.x):vec3(p.x,0.,p.y);
    delta=centerWidth.xyz-cameraPosition;
    climate=layer.yz;
    st=vec2(cloudData.y>0.?uv.x:1.-uv.x,uv.y);
    params=vec3(abs(cloudData.y),cloudData.zw);
    gl_Position=projectionMatrix*viewMatrix*vec4(centerWidth.xyz+offset,1.);
   }`,
  fragmentShader:haze+`
   varying vec2 st;varying vec3 delta,params;uniform sampler2D maps[5];
   varying vec2 climate;
   void main(){
    float bank=params.z,alpha=params.y;
    vec2 uv=st;
    float phase=clock*.21+climate.y;
    uv.y+=.013*sin(8.*uv.x+phase)+.006*cos(22.*uv.x+phase*.57);
    uv.x+=.006*sin(13.*uv.y+clock*.24);
    vec2 dx=dFdx(uv),dy=dFdy(uv);
    vec4 tex;
    if(params.x<1.5)tex=textureGrad(maps[0],uv,dx,dy);
    else if(params.x<2.5)tex=textureGrad(maps[1],uv,dx,dy);
    else if(params.x<3.5)tex=textureGrad(maps[2],uv,dx,dy);
    else if(params.x<4.5)tex=textureGrad(maps[3],uv,dx,dy);
    else tex=textureGrad(maps[4],uv,dx,dy);
    float d=length(delta);
    vec3 c=tex.rgb*.925*mix(vec3(1.),vec3(1.05,.88,.86),day);
    c=mix(c,c*vec3(.82,.74,.98),dusk*.56);
    c=mix(c,c*vec3(1.09,.92,.78),dawn*.71+ruins);
    c=mix(c,horizon(normalize(delta)),.38*smoothstep(180.,800.,d));
    float shade=clamp(climate.x*(.82+.24*bank),0.,1.);
    vec3 heavy=mix(vec3(.108,.128,.235),vec3(.587,.658,.79),smoothstep(.38,1.,c.g));
    float high=smoothstep(.37,.84,st.y);
    heavy+=vec3(.45,.34,.235)*high*smoothstep(.81,1.,c.r);
    c=mix(c,heavy,shade);
    vec3 pearl=c*vec3(.132,.178,.358)+vec3(.048,.083,.194)*high*high;
    c=palette(c,pearl,c*vec3(1.12,.887,.903),c*vec3(.988,1.02,1.09),
        c*vec3(.93,.543,.618)+vec3(.182,.054,.012)*high);
    float cover=tex.a*alpha*(1.+.22*shade);
    gl_FragColor=vec4(c,clamp(cover,0.,1.)*smoothstep(10.,56.,d)*(1.-smoothstep(505.,750.,d)));
   }`
 });
 const geometry=new T.InstancedBufferGeometry();
 const plane=new T.PlaneGeometry(1,1);
 geometry.index=plane.index;geometry.attributes={...plane.attributes};
 // Three fixed cross-sections replace screen-facing billboards. Turning
 // the camera no longer pivots a cloud around its own center.
 const data=new T.InstancedInterleavedBuffer(new Float32Array(3*11*banks.length),11);
 data.setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('centerWidth',new T.InterleavedBufferAttribute(data,4,0));
 geometry.setAttribute('cloudData',new T.InterleavedBufferAttribute(data,4,4));
 geometry.setAttribute('layer',new T.InterleavedBufferAttribute(data,3,8));
 const mesh=new T.Mesh(geometry,mat);
 mesh.frustumCulled=false;mesh.renderOrder=-50;scene.add(mesh);
 const visible=[],screen=vec(),offset=vec();
 const depthOrder=(a,b)=>b.depth-a.depth;
 events.push(t=>{
  visible.length=0;
  const [sx,sy]=[camera.projectionMatrix.elements[0],camera.projectionMatrix.elements[5]];
  for(const item of banks){
   driftCloud(item,t);
   const {center,w}=item;
   item.depth=center.distanceToSquared(camera.position);
   if(item.depth>=750*750)continue;
   screen.copy(center).applyMatrix4(camera.matrixWorldInverse);
   const radius=w*.71;
   if(screen.z>=radius||Math.abs(screen.x)*sx+screen.z>radius*Math.hypot(sx,1)
      ||Math.abs(screen.y)*sy+screen.z>radius*Math.hypot(sy,1))continue;
   visible.push(item)
  }
  visible.sort(depthOrder);
  let k=0;
  const dst=data.array;
  for(const {center,w,h,tex,flip,opacity,bank,weather,z} of visible){
   offset.subVectors(camera.position,center);
   const total=offset.x**4+offset.y**4+offset.z**4+1e-8;
   for(let axis=0;axis<3;axis++){
    const distance=Math.abs(axis===0?offset.z:axis===1?offset.x:offset.y);
    const weight=distance**4/total;
    const alpha=opacity*weight*smooth(8,Math.min(w*.42,68),distance);
    if(alpha<.005)continue;
    dst[k++]=center.x;dst[k++]=center.y;dst[k++]=center.z;dst[k++]=w;
    dst[k++]=axis===2?w*.84:h;dst[k++]=flip*(tex+1);dst[k++]=alpha;dst[k++]=bank;
    dst[k++]=axis;dst[k++]=weather;dst[k++]=z*.002;
   }
  }
  mesh.visible=k>0;geometry.instanceCount=k/data.stride;
  data.clearUpdateRanges();data.addUpdateRange(0,k);data.needsUpdate=true
 })
}
export function particles(){
 const spots=[],keys=[];
 for(let i=0;i<10000;i++){
   let z=range(-1500,380);
   spots.push(range(-380,380),range(-75,215)-z*.16,z);
   keys.push(rand(),rand(),rand());
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(spots,3));
 g.setAttribute('aSeed',new T.Float32BufferAttribute(keys,3));
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:fx,
  vertexShader:`attribute vec3 aSeed; uniform float clock; varying float alpha;varying float kind;
   void main(){
    vec3 p=position+vec3(7.*sin(clock*.25+aSeed.x*60.),9.*sin(clock*.24+aSeed.z*22.),4.*cos(clock*.4+aSeed.y*24.));
    vec4 v=modelViewMatrix*vec4(p,1.);float d=-v.z;
    alpha=(.65+.35*sin(clock*1.95+aSeed.z*76.))*(1.-smoothstep(80.,290.,d))*smoothstep(.2,8.,d);
    gl_PointSize=clamp(800.*(.23+aSeed.x)/max(1.,d),1.,53.);
    gl_Position=projectionMatrix*v;kind=aSeed.y;
   }`,
  fragmentShader:`varying float alpha;varying float kind;
   void main(){
    vec2 d=abs(gl_PointCoord-.5)*2.;
    float a=exp(-length(d)*6.);
    if(kind>.81)a+=max(0.,1.-max(d.x,d.y))*(exp(-d.x*25.)+exp(-d.y*20.));
    gl_FragColor=vec4(mix(vec3(.65,.94,1.),vec3(1.,.79,.44),kind),a*alpha);
   }`
 });
 const pts=new T.Points(g,mat);pts.renderOrder=12;scene.add(pts)
}
const gl=new T.WebGLRenderer({powerPreference:'default',alpha:false,antialias:false,preserveDrawingBuffer:false});
document.getElementById('world').appendChild(gl.domElement);
export const canvas=gl.domElement;
const buffer=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true});
buffer.texture.generateMipmaps=true;
const post=new T.Scene(),postCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
export const optics={softness:{value:.6},turn:{value:0}};
const grade=new T.ShaderMaterial({depthTest:false,depthWrite:false,
 uniforms:{...fx,...optics,...lensState,source:{value:buffer.texture},aspect:{value:1},flash:{value:0},edge:{value:0}},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 uniform sampler2D source;uniform float aspect,beat,day,flash,edge,ruins,dawn,grove,softness,turn; varying vec2 v;
 ${diffusion}
 vec3 light(vec2 pt,float l){
   vec3 pixel=textureLod(source,pt,l).rgb;return max(pixel-.816,vec3(0.));
 }
 void main(){
   vec2 xy=v-.5;
   // Match both lens kernels to a single feathered field. Keep a sharp
   // center and let the soft tail begin before the nominal focus radius.
   float radius=length(xy)*2.;
   vec2 stretch=clamp(.824*vec2(aspect,1./aspect),vec2(1.),vec2(1.48));
   float field=2.*length(xy*stretch);
   float falloff=smoothstep(max(.04,clarity-.24),1.48,field);
   float weight=softness*falloff*falloff;
   vec2 uv=.5+xy*(1.-weight*.046*radius);
   float spread=weight*(.0085+.0045*turn+.003*edge);
   float px=spread*float(textureSize(source,0).y);
   float lod=.5*log2(1.+px*px*.85);
   vec2 delta=vec2(1./aspect,1.)*spread*.46;
   vec3 c=textureLod(source,uv,lod).rgb;
   if(px<1.){
    vec2 h=.44/vec2(textureSize(source,0));
    vec3 ew=textureLod(source,uv+vec2(h.x,0.),0.).rgb+textureLod(source,uv-vec2(h.x,0.),0.).rgb;
    vec3 ns=textureLod(source,uv+vec2(0.,h.y),0.).rgb+textureLod(source,uv-vec2(0.,h.y),0.).rgb;
    c=mix(c,.25*(ew+ns),.51*(1.-smoothstep(.0,1.,px)));
   }
   if(px>.2){
     vec3 ring=(textureLod(source,uv+delta*vec2(.866,.5),lod).rgb
               +textureLod(source,uv+delta*vec2(-.5,.866),lod).rgb
               +textureLod(source,uv+delta*vec2(-.866,-.5),lod).rgb
               +textureLod(source,uv+delta*vec2(.5,-.866),lod).rgb)*.25;
     float contribution=smoothstep(.2,1.25,px);
     c=mix(c,ring,.74*contribution);
     // A restrained dispersion at the far edge of the lens.
     c.r=mix(c.r,textureLod(source,uv+xy*spread*.82,lod).r,.39*contribution);
     c.b=mix(c.b,textureLod(source,uv-xy*spread*.82,lod).b,.39*contribution);
   }
   c=defocus(c,uv,falloff,softness/.6);
   float blur=edge*(.17+.83*falloff);
   if(blur>.01){
    vec3 speed=vec3(0.);
    for(int i=1;i<=5;i++){
      float k=float(i)*.2;
      speed+=textureLod(source,uv-xy*.054*k*blur,max(lod,blur*1.65)).rgb;
    }
    c=mix(c,speed*.2,.85*smoothstep(.0,.56,blur));
   }
   vec3 bloom=.23*light(uv,2.)+.31*light(uv,3.54)+.35*light(uv,5.)+.27*light(uv,6.6);
   c+=bloom*vec3(1.,.88,.62)*(.46+beat*.17)*(1.-.91*weight);
   c=(c-.55)*1.091+.545;
   float luma=dot(c,vec3(.2126,.7152,.0722));
   c=mix(c,vec3(luma),.09+.18*ruins+.075*grove);
   c+=vec3(.063,.023,.016)*ruins+vec3(.042,.015,.014)*dawn;
   c=mix(c,textureLod(source,uv,lod+1.6).rgb,weight*.19);
   c=mix(c,vec3(.99,.756,.51),.045*dawn+.035*ruins);
   c+=vec3(.004,-.004,.012);
   c=mix(c,vec3(1.,.955,.86),flash);
   c*=1.-(.45+edge*.3)*dot(xy,xy);
   c=glass(c,uv,softness/.6);
   // Gentle toe keeps shaded wood and feather silhouettes legible through haze.
   c-=vec3(.116,.083,.051)*c*(1.-c)*smoothstep(.0,.32,grove+dawn+day);
   c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.009;
   gl_FragColor=vec4(c,1.);
 }`
});
post.add(new T.Mesh(new T.PlaneGeometry(2,2),grade));
const ctx=gl.getContext();
const maxEdge=Math.min(ctx.getParameter(ctx.MAX_RENDERBUFFER_SIZE),gl.capabilities.maxTextureSize);
export function resize(scale=1,snapshot=false,target=0){
 detail=scale;
 const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);
 const [width,height]=resolution(w,h,devicePixelRatio,scale,target,snapshot,maxEdge);
 const previous=buffer.samples;
 // Above QHD the native pixel density covers edges without a large MSAA buffer.
 buffer.samples=scale>.71&&width*height<=3700000?Math.min(gl.capabilities.maxSamples,4):0;
 if(previous!==buffer.samples)buffer.dispose();
 if(canvas.width!==width||canvas.height!==height)gl.setSize(width,height,false);
 buffer.setSize(canvas.width,canvas.height);
 camera.aspect=w/h;camera.updateProjectionMatrix();grade.uniforms.aspect.value=w/h;
}
export function paint(t,beat=0,flash=0,edge=0,daylight=null,exploring=false){
 fx.clock.value=t;fx.beat.value=beat;fx.storm.value=front(camera.position.z,t);
 fx.grove.value=smooth(-334,-429,camera.position.z)*(1.-smooth(-562,-663,camera.position.z))*smooth(6,87,camera.position.x);
 fx.ruins.value=smooth(39,-59,camera.position.z)*(1.-smooth(-201,-310,camera.position.z));
 fx.dawn.value=smooth(-50,90,camera.position.z);
 fx.day.value=smooth(-490,-1100,camera.position.z);
 fx.dusk.value=smooth(5,-260,camera.position.z)*(1.-smooth(-285,-525,camera.position.z));
 const w=fx.cycle.value;
 if(daylight)w.fromArray(daylight.weights);else w.set(0,0,0,0);
 fx.flowerSleep.value=daylight?.sleep??0;
 const original=1-w.x-w.y-w.z-w.w;
 const sun=fx.sunPath.value.set(
  (.39+.45*fx.day.value)*original+.63*w.x-.54*w.y+.32*w.z+.72*w.w,
  (.335+.13*fx.day.value)*original-.72*w.x+.125*w.y+.75*w.z+.155*w.w,-1
 );
 const power=fx.solarPower.value=smooth(-.035,.13,sun.y)*(1-w.x);
 sky.position.copy(camera.position);
 grade.uniforms.flash.value=flash*power;grade.uniforms.edge.value=edge;
 camera.updateMatrixWorld();
 for(const fn of events)fn(t);
 setLight(camera,t,optics.softness.value,exploring,fx.storm.value,sun,power);
 filter(camera,detail,Math.max(fx.ruins.value,fx.grove.value));
 gl.setRenderTarget(buffer);gl.render(scene,camera);
 gl.setRenderTarget(null);gl.render(post,postCam)
}
