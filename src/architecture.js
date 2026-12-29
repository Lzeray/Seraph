import {addWater} from './ambience.js';
import * as T from 'three';
import {vec,PI,TAU,rand,range,scene,shape,local,put,transform,flush,glow,rotor,fx,rgb,events} from './render.js';
const {cos,sin}=Math;
export const ivory=0xfff6df,pearl=0xdce9ff,blue=0x304c85,ink=0x223264,teal=0x32d4e5,gold=0xf5bd61,white=0xfff9df,roof=0x3764a0,fire=0xffe399,lilac=0xa997ff;
const UP=vec(0,1,0);
export const box=(x,y,z,w,h,d,c,f=0,rot=0,yaw=0)=>put(shape('box',()=>new T.BoxGeometry()),c,x,y,z,w,h,d,f,rot,yaw);
export const col=(x,y,z,r,h,c,f=0,top=1,n=10)=>put(shape('pillar'+n+'_'+top,()=>new T.CylinderGeometry(top,1,1,n)),c,x,y,z,r,h,r,f);
export const gem=(x,y,z,w,h,c,f=2)=>put(shape('gem',()=>new T.OctahedronGeometry()),c,x,y,z,w,h,w,f);
export function link(a,b,r,c,f=0){
 const d=b.clone().sub(a),p=a.clone().add(b).multiplyScalar(.5);
 put(shape('bar',()=>new T.CylinderGeometry(1,1,1,6,1,true)),c,p.x,p.y,p.z,r,d.length(),r,f,new T.Quaternion().setFromUnitVectors(UP,d.normalize()))
}
export function ring(x,y,z,r,t,c,f=1,rx=0,ry=0){
 // A fluted ring with a narrow tube. All designs share geometry templates.
 const ratio=t/r>.044?.06:t/r>.022?.033:t/r>.011?.016:t/r>.005?.008:.003;
 put(shape('ring'+ratio,()=>new T.TorusGeometry(1,ratio,5,80)),c,x,y,z,r,r,r,f,0,ry,rx)
}
export function radial(n,fn,offset=0){for(let i=0;i<n;i++)transform(0,0,0,0,()=>fn(i),1,offset+i*TAU/n)}
export function circle(n,r,fn,offset=0){
 for(let i=0;i<n;i++){let a=offset+i*TAU/n;transform(sin(a)*r,0,cos(a)*r,a,()=>fn(i))}
}
function spike(w,h,c=gold){
 gem(0,h*.53,0,w,h*.53,c,1);gem(0,h*.44,w*.67,w*.29,h*.31,white)
}
export function needle(x,y,z,h,r,detail=1){
 transform(x,y,z,0,()=>{
  col(0,h*.26,0,r,h*.54,ivory,0,.91,8);
  col(0,h*.52,0,r*1.18,h*.038,pearl,0,.82,8);
  col(0,h*.55,0,r*1.13,h*.021,gold,1,.95,8);
  col(0,h*.59,0,r*.87,h*.076,blue,0,.96,8);
  col(0,h*.64,0,r*1.03,h*.029,ivory,0,.87,8);
  col(0,h*.655,0,r,h*.014,gold,1,1,8);
  col(0,h*.795,0,r*.96,h*.27,roof,0,.055,8);
  col(0,h*.938,0,r*.17,h*.113,gold,1,0,8);
  gem(0,h*.996,0,r*.056,r*.25,white);
  if(!detail)return;
  circle(8,r*.87,()=>{
   box(0,h*.58,0,r*.14,h*.11,r*.17,ivory);
   gem(0,h*.595,-.07*r,r*.12,h*.035,fire);
   link(vec(0,h*.66,.04*r),vec(0,.935*h,-.87*r),r*.03,gold,1);
   box(0,h*.288,.027*r,r*.094,h*.36,r*.13,pearl)
  });
  for(let i=0;i<4;i++){
    const a=PI*.125+i*PI*.5;
    transform(sin(a)*r*.975,0,cos(a)*r*.975,a,()=>{
      box(0,h*.309,0,r*.43,h*.255,r*.12,blue);
      box(0,h*.31,.07*r,r*.14,h*.243,r*.045,teal,2);
      gem(0,h*.439,.065*r,.219*r,.04*h,gold,1);
      box(0,h*.48,0,r*.34,h*.04,r*.34,ivory);
      col(0,h*.566,0,r*.234,h*.139,ivory,0,.63,7);
      col(0,h*.69,0,r*.18,h*.122,gold,1,.035,7)
    })
  }
  for(const a of [.07,.1,.48,.635])col(0,h*a,0,r*1.03,.024*h,a===.1?gold:pearl,a===.1?1:0,1,8);
  if(r>2.9)glow(0,h*.986,0,r*1.6,fire,.95)
 })
}
export function island(x,y,z,r,depth,detail=1){
 transform(x,y,z,0,()=>{
   col(0,-depth*.14,0,r*.67,depth*.28,blue,0,1.37,9);
   col(0,-depth*.59,0,.018*r,.76*depth,blue,0,42,9);
   col(0,-.045*r,0,r*.99,.06*r,gold,1,1,16);
   col(0,-.012*r,0,r,.032*r,pearl,0,1,16);
   col(0,-r*.111,0,.91*r,.095*r,ivory,0,1.11,16);
   col(0,-r*.164,0,.92*r,.025*r,blue,0,1,16);
   if(!detail)return;
   ring(0,.022,0,.88*r,.01*r,gold,1,PI/2);
   circle(16,r*.785,i=>{
    const f=range(.22,.62)*depth;
    col(0,-f*.52-.126*r,0,r*.135,f,pearl,0,1.18,6);
    col(0,-f-.105*r,0,r*.153,.062*r,gold,1,1,6);
    gem(0,-f-.15*r,0,.11*r,f*.46,ivory,0);
    box(0,-f*.5-r*.095,.135*r,r*.04,.84*f,.044*r,blue);
    if(i%2===0)gem(0,-f*1.48-.12*r,0,.026*r,r*.129,fire)
   });
   gem(0,-depth,0,.042*r,.11*depth,gold,1)
 })
}
export function arch(x,y,z,width,height,depth,accent=teal){
 // A pointed double arcade. The lancet opening stays passable.
 transform(x,y,z,0,()=>{
 const r=width*.5,h=height-r*1.47;
 for(let s of [-1,1]){
  const X=(r+width*.054)*s;
  box(X,h*.5,0,width*.117,h,depth,ivory);
  for(let k of [-1,1]){
    box(X+s*k*width*.039,h*.5,0,width*.025,h,depth*1.25,pearl);
    box(X,h*.55,k*depth*.515,width*.026,h*.69,.09,blue);
    box(X,h*.55,k*depth*.54,width*.007,h*.62,.1,accent,2)
  }
  for(let p of [.02,.12,.906,1]){
   box(X,h*p,0,.158*width,width*.032,depth*1.38,ivory);
   box(X,h*p+.018*width,0,.161*width,width*.01,depth*1.42,gold,1)
  }
  const theta=2*Math.atan(r/(height-h)),radius=r/(1-cos(theta));
  const arc=(i,delta,d)=>{let a=theta*i/12;return vec(s*(r+(radius+delta)*cos(a)-radius),h+(radius+delta)*sin(a),d)};
  for(let i=0;i<12;i++){
    link(arc(i,.075*r,0),arc(i+1,.075*r,0),.108*r,ivory);
    link(arc(i,-.018*r,.051*r),arc(i+1,-.018*r,.051*r),.022*r,gold,1);
    link(arc(i,.14*r,.069*r),arc(i+1,.14*r,.069*r),.016*r,gold,1);
  }
  transform(X,h,0,0,()=>spike(width*.066,.5*width));
 }
 gem(0,height+.05*r,0,.115*r,.355*r,gold,1);gem(0,height+.046*r,.097*r,.067*r,.155*r,white);
 glow(0,height,.23*r,r*.57,fire)
 })
}
export function dial(radius,color=fire,ornate=true){
 const R=radius;
 ring(0,0,0,R,R*.037,ivory,0);
 ring(0,0,.02*R,.98*R,.015*R,gold);
 ring(0,0,0,.92*R,.009*R,color,2);
 ring(0,0,0,1.115*R,.006*R,gold);
 if(ornate){
  ring(0,0,0,1.15*R,.008*R,fire,2);
  radial(48,i=>{
    const big=i%4===0;
    box(0,1.057*R,0,big?.026*R:.008*R,big?.129*R:.06*R,.018*R,gold,1);
    if(big)gem(0,R,.04*R,.035*R,.103*R,color);
  },PI/24)
 }
 radial(8,i=>{
  link(vec(0,1.245*R,0),vec(.088*R,R,0),R*.012,gold,1);
  link(vec(0,1.245*R,0),vec(-.088*R,R,0),R*.012,gold,1);
  gem(0,1.17*R,0,.043*R,(i%2?.185:.27)*R,gold,1);
  gem(0,1.113*R,.039*R,.03*R,.096*R,white);
 });
}
function feather(length,width,curve,angle,x,y,z,shade){
 const g=shape('feather',()=>{
   const p=[],col=14;
   const V=(i,j)=>{
    let u=i/col,k=Math.pow(Math.max(0,Math.sin(PI*(u**.77))),.68), v=(j-1)*k;
    return [u,v*.5+u*u*1.52,k*(j===1?.44:.04)+u*u*.24]
   };
   for(let i=0;i<col;i++)for(let j=0;j<2;j++)p.push(...V(i,j),...V(i+1,j),...V(i,j+1),...V(i+1,j),...V(i+1,j+1),...V(i,j+1));
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.computeVertexNormals();return geo
 });
 transform(x,y,z,0,()=>{
   put(g,shade,0,0,0,length,width,width*.48,0);
   for(let k=0;k<8;k++){
     const line=(u)=>vec(u*length,width*u*u*1.52,width*(.12+.14*Math.sin(Math.PI*u)));
     link(line(k*.125),line((k+1)*.125),width*.021,gold,1);
   }
 },1,angle)
}
export function wings(r){
 for(let side of [-1,1])transform(0,0,-.06*r,side<0?PI:0,()=>{
  for(let i=0;i<12;i++){
   const k=i/11;
   feather(r*(1.15+1.35*k),r*(.33+.104*k),0,-.98+.99*k,(.91+.14*k)*r,(k-.4)*.68*r,-.014*r*i,i%2?ivory:pearl);
  }
  for(let i=0;i<7;i++){
   const k=i/6;
   feather((.55+.86*k)*r,(.22+.13*k)*r,0,-1.15+.96*k,.85*r,(k-.56)*.49*r,(.146-.016*i)*r,ivory);
  }
  gem(1.05*r,0,.013*r,.136*r,.49*r,gold,1);
  gem(1.05*r,0,.11*r,.092*r,.35*r,white);
 })
}
export function gate(x,y,z,r,wing=true,color=fire){
 transform(x,y,z,0,()=>{
  if(wing)wings(r);
  dial(r,color);
  if(wing){
    rotor(0,0,.04*r,()=>{
     ring(0,0,0,.845*r,.004*r,color,2);
     radial(12,()=>gem(0,.852*r,0,.025*r,.084*r,white));
    },.11);
    for(let i=0;i<8;i++){
     let a=TAU*i/8;glow(r*1.038*sin(a),r*1.038*cos(a),r*.09,r*.57,fire,.86)
    }
    for(let i=0;i<3;i++){
     ring(0,0,-.4*r,r*(1.29+i*.32),r*.004,gold,1,.04*i);
    }
    gem(0,r*1.45,0,r*.075,r*.4,gold,1);
    gem(0,r*1.49,.06*r,r*.03,r*.28,white)
  }
 })
}
export const lampPositions=[];
export function causeway(z0,z1,y0,y1,w){
 const n=Math.ceil((z0-z1)/2.45),rise=(y1-y0)/n,d=(z0-z1)/n;
 for(let i=0;i<=n;i++){
  const z=z0-i*d,y=y0+i*rise;
  box(0,y-.44,z,w,.83,d+.025,ivory);
  box(0,y-.087,z-.41*d,w*.97,.16,.135,gold,1);
  box(0,y-.83,z,w*.948,.7,d+.016,blue);
  for(let side of [-1,1]){
    box(side*w*.38,y,z,w*.068,.06,d,blue);
    box(side*w*.355,y+.04,z,w*.012,.065,d,gold,1);
    box(side*w*.494,y,z,w*.039,.334,d,ivory);
    if(!(i%5)){
     const x=side*w*.47;
     box(x,y+1,z,.65,2.4,.65,ivory);
     col(x,y+2.2,z,.49,.21,gold,1);
     gem(x,y+2.96,z,.28,.66,white);
     glow(x,y+3,z,3.8,fire,.84);
     if(i%15===0)lampPositions.push(local(x,y+3,z));
     gem(x,y-2.6,z,.82,4.7,pearl,0);
    }
  }
  if(!(i%5))box(0,y+.004,z,.66,.048,.66,gold,1,0,PI/4)
 }
}
export function pool(y,r){
 addWater(local(0,y,0),r*.96);
 col(0,y-.49,0,r,.38,gold,1,1,48);
 ring(0,y,0,r*.963,r*.009,white,2,PI/2);
 const disk=new T.Mesh(shape('disc',()=>new T.CircleGeometry(1,72)),new T.ShaderMaterial({
  uniforms:{...fx,opacity:{value:1}},vertexShader:`varying vec2 v;varying vec3 P;
  void main(){v=position.xy;P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
  fragmentShader:`varying vec2 v;varying vec3 P;uniform float clock,grove;uniform mat4 modelMatrix;
  uniform vec4 cycle;
  uniform float opacity;
  void main(){
   float d=length(v);
   float n=sin(v.x*79.+clock*2.)*sin(v.y*57.+clock)+sin(v.x*45.+v.y*133.-clock*.83);
   float ripples=pow(.5+.5*sin(83.*d-3.*clock+1.65*n),9.);
   vec3 col=mix(vec3(.067,.41,.76),vec3(.31,.98,.955),d);
   float glitter=pow(max(0.,sin(v.x*115.+v.y*51.+clock)*cos(v.y*244.+4.*n-clock*1.4)),22.);
   col+=vec3(.7,.99,1.)*(.23*ripples+.17*n*.24)+vec3(1.,.959,.72)*glitter*.56;
   col=mix(col,vec3(.78,.932,1.),pow(1.-max(0.,normalize(cameraPosition-P).y),5.));
   if(grove>.001){
    vec2 poolCenter=modelMatrix[3].xz;
    vec2 p=P.xz-poolCenter;
    float scale=poolCenter.y>-450.?1.2:poolCenter.y>-540.?1.:1.42;
    p-=poolCenter.y>-450.?vec2(0.):poolCenter.y>-540.?vec2(2.,42.):vec2(11.,29.);
    float reach=length(vec2(abs(p.x)-4.*scale,p.y));
    float foam=pow(max(0.,cos(reach*4.5-6.*clock+.38*n)),6.)*(1.-smoothstep(.75,6.,reach));
    col*=.89+.12*sin(P.x*.16+P.z*.28+clock*.45)+.06*n;
    col+=vec3(.52,.67,.67)*foam;
   }
   vec3 moonlight=col*vec3(.18,.28,.5)+vec3(.26,.49,.8)*glitter;
   col=mix(col,moonlight,cycle.x);
   col=mix(col,col*vec3(1.,.72,.84),cycle.w);
   gl_FragColor=vec4(col,opacity);
  }`
 }));
 disk.scale.setScalar(r*.96);disk.position.copy(local(0,y,0));disk.rotation.x=-PI/2;scene.add(disk);
 // A shallow bed and a translucent surface leave room for fish below the pads.
 if(disk.position.z<-400&&disk.position.z>-600){
  const surface=disk.clone();
  disk.position.y-=.25;
  const {vertexShader,fragmentShader}=disk.material;
  surface.material=new T.ShaderMaterial({vertexShader,fragmentShader,
   uniforms:{...fx,opacity:{value:.34}},transparent:true,depthWrite:false});
  surface.renderOrder=-52;
  scene.add(surface)
 }
}
export function waterfall(x,y,z,w,h,ang=0){
 addWater(local(x,y,z),w*.45,h);
 const mat=new T.ShaderMaterial({uniforms:fx,side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:`varying vec2 v;varying float depth;
  void main(){v=uv;vec3 p=position;p.z+=.11*pow(uv.y,8.);p.x*=1.+.27*(1.-uv.y);
  vec4 q=modelViewMatrix*vec4(p,1.);depth=-q.z;gl_Position=projectionMatrix*q;}`,
  fragmentShader:`uniform float clock;uniform vec4 cycle;varying vec2 v;varying float depth;
  void main(){
   float x=v.x+.005*sin(21.*v.y+clock*2.)+.002*sin(v.y*42.);
   float n=.5+.24*sin(142.*x)+.18*cos(x*324.)+.12*sin(72.*x+3.);
   float ripple=pow(.5+.5*sin(v.y*52.+clock*11.+n*9.+x*9.),6.);
   float a=smoothstep(.02,.82,v.y+n*.17)*smoothstep(0.,.26,.5-abs(v.x-.5))*(1.-smoothstep(100.,390.,depth));
   vec3 water=mix(vec3(.19,.799,1.),vec3(.96,1.,1.),n*.85+ripple*.4);
   gl_FragColor=vec4(water*(1.-cycle.x*vec3(.61,.53,.26)),a*(.53+n*.47));
  }`
 });
 const mesh=new T.Mesh(shape('fall',()=>new T.PlaneGeometry(1,1,2,26)),mat);
 mesh.position.copy(local(x,y-h*.5,z));mesh.rotation.y=ang;mesh.scale.set(w,h,w);mesh.renderOrder=1;scene.add(mesh)
}
export function plaque(){
 const cvs=document.createElement('canvas');cvs.width=1024;cvs.height=512;
 const g=cvs.getContext('2d');
 g.fillStyle='#192342';g.fillRect(0,0,1024,512);g.strokeStyle=g.fillStyle='#ffdc87';
 g.lineWidth=7;g.strokeRect(17,17,990,478);g.lineWidth=2;g.strokeRect(32,32,960,448);
 g.lineWidth=8;g.beginPath();g.moveTo(143,288);g.lineTo(881,288);g.stroke();
 g.save();g.translate(415,137);g.rotate(-.43);g.strokeRect(-42,-42,84,84);g.fillRect(-18,-18,36,36);g.restore();
 for(let i=0;i<3;i++){let x=436+i*80;g.beginPath();g.moveTo(x,288);g.lineTo(x+40,207);g.lineTo(x+80,288);g.stroke()}
 g.textAlign='center';g.font='62px serif';g.fillText('A   ·   T   ·   H',512,404);
 const mesh=new T.Mesh(new T.PlaneGeometry(8,4),new T.MeshBasicMaterial({map:new T.CanvasTexture(cvs)}));
 mesh.material.map.colorSpace=T.SRGBColorSpace;
 mesh.position.copy(local(0,0,.204));
 const axis=local(0,0,1).sub(local(0,0,0));mesh.rotation.y=Math.atan2(axis.x,axis.z);
 scene.add(mesh);box(0,0,.023,8.35,4.32,.27,gold,1)
}
