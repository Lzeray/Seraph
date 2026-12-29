import * as T from 'three';
import {scene,camera,fx,vec,TAU,clamp,smooth,flush,put,shape} from './render.js';
import {perches} from './shrines.js';
import {lampPositions,island,col,link,gem} from './architecture.js';
import {bloom} from './blossom.js';
import {grass} from './grass.js';
import {fireflySound} from './sound.js';
import {at} from './flight.js';

const {sin,cos,PI}=Math;
const ivory=0xfff0d0,cream=0xffdb9c,ink=0x251a32,rose=0xff9990,ochre=0xffb636;
// These two islands are visible at the start and end of the camera path.
const terraces=[[-23.7,56.4,249,6.6,0xffedde],[1.5,235.9,-1097,7.8,0xffdfbe]];
// [center X, ground Y, center Z, radius, optional coat color]
const clearings=[
 [-18.5,10.6,167,3.35,0xffedcd],[13,8,185,3.7],[16,10.6,167,3.8],[-13,18.4,109,3.4],
 [143,80.1,-401,5.25,0xc89069],[104,83.1,-445,4],[151,85.1,-456,4.1],
 [63,91.1,-503,3],[172,85.1,-449,5],[80,97.1,-526,4],
 [145,102.1,-550,3.4],[58,104.1,-537,3.6],[139.8,102.1,-615.6,3.65,0xe6d7cd],
 [69,92.1,-665,4],...terraces,
 [164,85.1,-439,6.4],[142,90.1,-501,4.7],[64,104.1,-578,5],[81,92.1,-650,3.8],
 [101,83.1,-429,5.4],[150,102.1,-566,5.6],[163,85.1,-467,5.8],[154,80.1,-394,5.6]
];
const shoals=[[118,79,-413],[123,92,-482],[119,92,-513],[101,103,-565]];
// The compass marks a habitat, never a moving target.
export function nearestHabitat(kind){
 const spots=kind==='Rabbits'?clearings.filter(a=>a[4]):kind==='Owls'?perches.map(([p])=>p.toArray()):shoals;
 return spots.map(a=>vec(...a.slice(0,3))).sort((a,b)=>
   a.distanceToSquared(camera.position)-b.distanceToSquared(camera.position))[0]
}
function terracesAndFlowers(){
 // Small cascades of leaves wrap around the lamps on the long stairs.
 for(const p of lampPositions){
  if(!(p.z>65||p.z<-790))continue;
  const side=Math.sign(p.x);
  for(let strand=0;strand<3;strand++){
   const a=vec(p.x,p.y-.65,p.z);
   for(let j=0;j<12;j++){
    const u=j/11;
    const b=vec(p.x+side*(.83+.24*strand+.17*sin(j)),p.y-.65-u*(5+strand),p.z+(strand-1)*.52+.22*sin(j*.7));
    link(a,b,.048,0x697d36);
    put(shape('ivy-leaf',()=>new T.OctahedronGeometry()),j%3===0?0xc1cf4f:0x84a53e,
     b.x,b.y,b.z+(j%2?-.15:.15),.17,.41,.26,0,.45*sin(j),j,.6);
    if((j+strand)%6===1)bloom(b.x,b.y,b.z+.26,.216,0xf6a7de,.77,j);
    a.copy(b)
   }
  }
 }
 flush();
 for(const [x,y,z,r] of terraces){
  island(x,y-.22,z,r+1.6,12);
  col(x,y-.14,z,r+.98,.28,0x93b650,0,1,32);
  for(let i=0;i<34;i++){
   const a=TAU*i/34,d=r+.77;
   const X=x+d*cos(a),Z=z+d*sin(a);
   const rock=shape('meadow-rock',()=>new T.DodecahedronGeometry(1));
   put(rock,i%3===0?0xb7bd65:0x699947,X,y-.19,Z,.82,.39+.21*sin(i),1.08,0,.18,-a);
   if(i%3===0){
    for(let k=0;k<8;k++){
     const px=X+1.26*cos(a)+.21*sin(k),pz=Z+1.26*sin(a);
     link(vec(px,y-k*.54,pz),vec(X+1.26*cos(a)+.21*sin(k+1),y-(k+1)*.54,pz),.048,0x5d873b);
     gem(px+.17*(k%2?1:-1),y-.54*k,pz,.193,.31,0x96bf54,0)
    }
   }
  }
  flush()
 }
 // Densely planted groups, with an open strip down the middle for the hares.
 const shades=[0xfba2b0,0xfece60,0xfff3cf,0xda9eff,0x9888fe,0xff879e];
 clearings.forEach(([x,y,z,r],i)=>{
  const garden=r>6,groups=garden?10:4;
  for(let k=0;k<groups;k++){
   const a=2.4*k+i;
   for(let j=0;j<(garden?5:3);j++){
    const u=a+.19*sin(j*4),d=r*(.61+.28*(.5+.5*cos(j*2.7+k)));
    const X=x+d*cos(u),Z=z+d*sin(u);
    if(Math.abs(X-x)<r*.32&&Z>z)continue;
    const size=(garden?.39:.24)*(.72+.38*cos(k+j*3));
    const h=.19+size*1.35;
    link(vec(X,y-.05,Z),vec(X,y+h,Z),.032,0x639647);
    bloom(X,y+h,Z,size,shades[(k+i)%shades.length],.42+.32*cos(k),a+j);
    gem(X,y+h+.063,Z,size*.235,size*.32,ochre,4)
   }
  }
  if(i%4===3)flush()
 });
 flush()
}
const material=new T.ShaderMaterial({
 uniforms:fx,
 vertexShader:`
 uniform vec4 cycle;
 uniform float wind,clock,flowerSleep;
 attribute vec3 blossom;
 varying vec3 tint;
 void main(){
  vec4 p=instanceMatrix*vec4(position,1.);
  mat3 m=mat3(instanceMatrix);
  vec3 n=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
  // Only the meadow petals carry the position of a flower center.
  if(blossom.y>0. && flowerSleep>0.){
   float delay=.19*fract(blossom.x*17.+blossom.z*.33);
   float shut=smoothstep(delay,delay+.78,flowerSleep);
   vec2 axis=normalize(m[2].xz);
   float reach=dot(p.xz-blossom.xz,axis);
   float height=p.y-blossom.y;
   p.xz+=axis*(.034-.91*reach-.44*height)*shut;
   p.y+=shut*(reach-.85*height);
   n=normalize(mix(n,vec3(axis.x,.17,axis.y),shut));
  }
  if(instanceColor.g>instanceColor.r*1.12 && instanceColor.b<.48){
   float gust=sin(2.4*clock+p.x*.72+p.z*.31);
   p.x+=.035*wind*gust*(position.y+1.);
  }
  float lit=max(dot(n,normalize(vec3(-.44,1.,.51))),0.);
  float rim=pow(1.-abs(dot(n,normalize(cameraPosition-p.xyz))),3.);
  vec3 key=vec3(.69,.65,.66)+vec3(.44,.45,.39)*lit;
  key*=vec3(1.)-cycle.w*vec3(.02,.204,.221)-cycle.x*vec3(.55,.45,.22);
  tint=instanceColor*key+rim*mix(vec3(.18,.16,.1),vec3(.076,.124,.23),cycle.x);
  gl_Position=projectionMatrix*viewMatrix*p;
 }`,
 fragmentShader:`varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}`
});
material.defaultAttributeValues.blossom=[0,0,0];

// All the moving body parts in sight share one draw call. Reuse transforms
// to animate paws, ears, wings and tails relative to the body.
const pose=new T.Object3D(),color=new T.Color();
const stack=Array.from({length:6},()=>new T.Matrix4());
let depth=0;
function transform(x,y,z,w,h,d,yaw,roll,pitch){
 pose.position.set(x,y,z);pose.scale.set(w,h,d);
 pose.rotation.set(pitch,yaw,roll,'YXZ');pose.updateMatrix();
 return stack[depth+1].multiplyMatrices(stack[depth],pose.matrix)
}
function joint(x,y,z,yaw=0,roll=0,pitch=0,size=1){
 transform(x,y,z,size,size,size,yaw,roll,pitch);depth++
}
function end(){depth--}
function batch(geometry,capacity){
 const mesh=new T.InstancedMesh(geometry,material,capacity);
 mesh.count=0;mesh.visible=false;
 scene.add(mesh);
 function add(c,x,y,z,w,h=w,d=w,roll=0,pitch=0,yaw=0){
  const n=mesh.count++;
  mesh.setMatrixAt(n,transform(x,y,z,w,h,d,yaw,roll,pitch));
  mesh.setColorAt(n,color.setHex(c,T.LinearSRGBColorSpace))
 }
 return {mesh,add}
}
function grassland(x,y,z,r,seed){
 // Use an independent seed so adding a mushroom never changes the flight.
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const {mesh,add}=batch(new T.SphereGeometry(1,7,5),700);
 const blossom=new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*3),3);
 mesh.geometry.setAttribute('blossom',blossom);
 joint(x,y,z);
 for(let i=0;i<78;i++){
  const a=i*2.4,b=r*Math.sqrt(.12+.88*random());
  const h=.10+.19*random();
  joint(sin(a)*b,0,cos(a)*b,a);
  for(let j=-1;j<=1;j++){
   const size=h*(.68+random()*.42);
   add([0xa3ca4b,0x679d41,0xb0cb5a][j+1],j*.096,size*.78,0,.039,size,.028,-j*.52)
  }
  if(i%5===0){
   const c=[ivory,0xf8a1b5,0xffdd61,0xafabff][i%4];
   add(0x619137,0,.21,0,.018,.23,.018);
   for(let j=0;j<5;j++){
    const t=j*TAU/5;
    add(c,.084*sin(t),.44+.034*cos(t),.08*cos(t),.058,.033,.099,0,-.17,t)
    const center=stack[depth].elements;
    blossom.setXYZ(mesh.count-1,center[12],center[13]+.44,center[14])
   }
   add(ochre,0,.475,0,.058,.048,.058)
  }else if(i%7===0){
   for(let j=0;j<3;j++)add([0xbeb39b,0xe9d2a3,0x737576][j],.17*j,.016,0,.12,.064,.085,j*.14)
  }
  end()
 }
 for(let i=0;i<4;i++){
  const a=seed*.015+i*2.4;
  joint(sin(a)*r*.77,0,cos(a)*r*.77,a);
  for(let j=0;j<3;j++){
   joint(j*.4,0,j===1?.26:0,0,0,0,.57+.55*random());
   add(ivory,0,.185,0,.094,.207,.094);
   add(cream,0,.344,0,.266,.075,.266);
   add(i%2?0xf56a49:0xffae38,0,.399,0,.286,.203,.286);
   for(let k=0;k<6;k++)add(ivory,.178*cos(k),.548,.178*sin(k),.047,.031,.047);
   add(ivory,0,.586,0,.06,.029,.06);
   end()
  }
  end()
 }
 end();
 mesh.computeBoundingSphere();
 return mesh
}
function makeRabbit(x,y,z,r,fur,index){
 const home=vec(x,y,z),start=home.clone(),goal=home.clone(),spot=home.clone();
 const away=vec();
 const accent=fur===0xc89069?0x9d694e:0xe9bf9f;
 let angle=r>6?-.09:index*.5,elapsed=0,duration=0,rest=3.8+index%4*.48,turn=0;
 return (ball,t,dt,night)=>{
  const distance=spot.distanceTo(camera.position);
  if(distance>90)return;
  const alert=1-smooth(5,12,distance);
  const sleeping=smooth(.52,.98,night)*(1-alert);
  if(elapsed>=duration){
   rest-=dt;
   const startled=distance<4.7&&rest<2.1;
   if(startled||(rest<=0&&sleeping<.2)){
    start.copy(spot);
    if(startled){
     away.subVectors(spot,camera.position);away.y=0;
     goal.copy(spot).addScaledVector(away.normalize(),3.4)
    }else{
     turn+=2.399;
     goal.copy(home);goal.x+=cos(turn)*r*.46;goal.z+=sin(turn)*r*.36
    }
    away.subVectors(goal,home).clampLength(0,r*.68);
    goal.copy(home).add(away);
    // At the edge of the patch turn along the bank, never into open air.
    if(goal.distanceTo(spot)<1.2)goal.set(home.x-away.z,y,home.z+away.x);
    angle=Math.atan2(goal.x-start.x,goal.z-start.z);
    duration=start.distanceTo(goal)/(startled?5.7:3.3);elapsed=0;
    rest=3.6+2.1*(1+sin(t*.83+index))
   }
  }
  let hop=0;
  if(elapsed<duration){
   elapsed=Math.min(elapsed+dt,duration);
   const p=elapsed/duration;
   const hops=Math.max(1,Math.round(start.distanceTo(goal)/1.52));
   const u=p*hops%1;
   hop=4*u*(1-u);
   spot.lerpVectors(start,goal,(Math.floor(p*hops)+smooth(0,1,u))/hops)
  }
  const blink=Math.max(sleeping,smooth(.985,1,sin(t*1.77+index)));
  joint(spot.x,spot.y,spot.z,angle,0,0,r>6?1.52:1.28);
  ball(0x67812f,0,.014,0,.43-hop*.09,.029,.66-hop*.09);
  joint(0,.52*hop,0,0,0,0,1.14);
  const breath=.012*sin(t*3);
  ball(fur,0,.361+breath,0,.356,.339-.048*sleeping,.496+.11*hop);
  ball(ivory,0,.39,-.489-.084*hop,.154);
  for(const s of [-1,1]){
   ball(fur,s*.231,.278,-.216,.201,.255,.241);
   ball(accent,s*.231,.095,-.106-hop*.38,.126,.092,.236,0,-.25*hop);
   ball(fur,s*.149,.114,.327+hop*.174,.108,.103,.188,0,.31*hop)
  }
  joint(0,.678+.098*alert-.247*sleeping+.016*sin(t*2.2),.363,
   alert*.48*sin(Math.atan2(camera.position.x-spot.x,camera.position.z-spot.z)-angle),.048*sin(t),.18*sleeping);
  ball(fur,0,0,0,.339,.32,.315);
  for(const s of [-1,1]){
   const tilt=.197+.084*sin(t*2+s)+.23*Math.pow(Math.max(0,sin(t*3.2+s)),16);
   joint(.135*s,.187,-.035,0,-s*tilt,-.17-.43*hop-sleeping*1.14);
   ball(fur,0,.271,0,.104,.378,.087);
   ball(rose,0,.31,.069,.061,.274,.026);
   end();
   ball(ink,s*.196,.012,.25,.046,.006+.06*(1-blink),.038);
   if(blink<.5)ball(ivory,s*.196-.007,.034,.284,.013);
   ball(ivory,s*.069,-.101,.275,.09,.079,.081)
  }
  ball(rose,0,-.064+.008*sin(12*t),.355,.044,.027,.028);
  end();end();end()
 }
}

function owl(ball,point,yaw,t,night){
 const {x,y,z}=point;
 if(point.distanceToSquared(camera.position)>55*55)return;
 joint(x,y,z,yaw);
 for(const s of [-1,1]){
  for(let toe=-1;toe<=1;toe++)ball(ochre,.17*s+.055*toe,.055,.113,.029,.045,.112);
  ball(0x844634,s*.34,.464,.018,.158,.346,.212,-s*.098)
 }
 ball(0xaa6541,0,.485,0,.395,.464,.34);
 ball(cream,0,.473,.155,.319,.395,.218);
 for(let i=0;i<5;i++)ball(0xa37150,(i%3-1)*.142+(i>2?.066:0),i>2?.367:.492,.345,.034,.054,.03);
 const angle=Math.atan2(camera.position.x-x,camera.position.z-z)-yaw;
 const gaze=clamp(Math.atan2(sin(angle),cos(angle)),-1.7,1.7);
 const watch=1-smooth(5,16,point.distanceTo(camera.position));
 joint(0,.965+.025*sin(2*t),.066,(1-watch)*.54*sin(t*.71)+gaze*watch,.15*sin(t*.93));
 ball(0x7d4835,0,0,0,.51,.447,.378);
 const awake=Math.max(watch,night)*(1-smooth(.974,1,sin(1.133*t)));
 for(const s of [-1,1]){
  ball(0x814636,s*.321,.318,0,.135,.245,.14,-s*.58);
  ball(ivory,s*.2,.016,.255,.249,.267,.162);
  ball(ochre,s*.2,.026,.399,.148,.014+.148*awake,.037);
  ball(ink,s*.2,.026,.426,.094,.014+.102*awake,.031);
  if(awake>.52)ball(ivory,s*.2+.026,.066,.452,.031)
 }
 ball(ochre,0,-.093,.393,.065,.115,.083,0,-.4);
 end();end()
}
function butterflies(ball,x,y,z,t,i,day){
 for(let j=0;j<3;j++){
  const a=i*13.7+j*2.83;
  const r=t*.68+a;
  const flap=.8+.69*sin(22*t+a);
  const c=[0xffbf4a,0x68dbff,0xfb87d6,0xc3a3ff][(j+i)%4];
  joint(x+cos(r)*3.44,y+1.24+.64*sin(1.7*r)+.26*sin(4*r),z+sin(r)*2.1,PI-r,-.32*cos(r),0,day);
  ball(ink,0,0,0,.029,.03,.175);
  for(const s of [-1,1]){
   joint(0,0,0,0,s*flap);
   ball(ink,s*.15,0,.094,.177,.019,.157);
   ball(c,s*.14,.009,.094,.144,.016,.124);
   ball(c,s*.123,0,-.107,.127,.013,.105);
   ball(ivory,s*.223,.02,.146,.039,.014,.026);
   end()
  }
  end()
 }
}
function moths(ball,t,dusk){
 if(dusk<.02)return;
 for(const lamp of lampPositions){
  if(lamp.distanceToSquared(camera.position)>32*32)continue;
  for(let i=0;i<2;i++){
   const phase=lamp.x+lamp.z*.09+3.1*i;
   const a=t*(1.9+.38*i)+phase;
   const r=1.48+.38*sin(a*1.6)+.48*i;
   const flap=.9+.73*sin(t*31+phase);
   joint(lamp.x+r*cos(a),lamp.y+.59*sin(a*1.7)+.21*cos(4*a),lamp.z+r*sin(a),
    -a-PI/2,.27*sin(a),.33*cos(a*1.7),dusk);
   ball(ochre,0,0,0,.026,.026,.116);
   for(const side of [-1,1]){
    joint(0,0,0,0,side*flap);
    ball(ivory,side*.098,0,.018,.12,.021,.096);
    ball(cream,side*.077,0,-.074,.095,.013,.067);
    ball(0x9c5e33,side*.146,.018,.026,.024,.009,.023);
    end()
   }
   end()
  }
 }
}
function koi(ball,x,y,z,t,i){
 const a=t*.39+i*1.54,r=2.8+.42*i;
 const flick=sin(5.5*t+i);
 const u=sin(a)*r+.381*sin(a*2);
 const v=cos(a)*r+.224*cos(a*3);
 const hue=[0xff762e,0xffca38,0xff8551,0xf2f9ed][i];
 joint(x+u,y-.121+.014*sin(t+i),z+v,
    Math.atan2(r*cos(a)+.762*cos(2*a),-r*sin(a)-.672*sin(3*a)),0,0,1.02-.071*i);
 ball(hue,0,0,0,.189,.098,.545);
 ball(ivory,0,.026,-.074,.167,.077,.139);
 ball(i%2?0x784940:ivory,.027,.039,.304,.085,.047,.097);
 for(const s of [-1,1]){
  ball(ink,s*.112,.055,.322,.032,.016,.034);
  ball(cream,s*.187,0,.005,.107,.026,.184,0,0,-s*(.65+.19*flick))
 }
 joint(0,0,-.351,.39*flick);
 ball(hue,0,0,-.155,.10,.063,.228);
 for(const s of [-1,1])ball(hue,.085*s,0,-.38,.074,.035,.192,0,0,-.51*s+.24*flick);
 end();end()
}

// Each glint follows a slow looping path among the grasses, with an
// independent pulse. One additive point sprite draws its core and halo.
function fireflies(){
 const seeds=[],points=[],colonies=[];
 function swarm(x,y,z,r,h,count){
  const first=points.length;
  for(let j=0;j<count;j++){
   const a=j*2.4+x,b=r*Math.sqrt((j+.5)/count);
   points.push(x+b*cos(a),y+.51+((j*23+.5)%count)*h/count,z+b*sin(a));
   seeds.push(x*.56+a,.7+.3*cos(j),.45+.53*sin(x+a))
  }
  colonies.push({pos:vec(x,y+h*.45,z),first,r})
 }
 for(const [x,y,z,r] of clearings)swarm(x,y,z,r,3.8,r>6?59:27);
 for(const [x,y,z] of shoals)swarm(x,y,z,17,5,46);
 for(const [point] of perches)swarm(point.x,point.y-5,point.z+2,7,5,21);
 // Sparse swarms above the bridges and terraces, including the two ends of
 // the route. These are world positions and stay behind as the pilot leaves.
 for(let i=0;i<60;i+=2.5){
  const p=at(i);
  swarm(p.x,p.y-5,p.z,24,8,35)
 }
 swarm(-20,56,258,16,6,37);
 swarm(0,235,-1088,14,7,37);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('phase',new T.Float32BufferAttribute(seeds,3));
 const light=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:fx,
  vertexShader:`
   attribute vec3 phase;
   varying float intensity;
   uniform float clock;
   uniform vec4 cycle;
   void main(){
    float u=clock*phase.y+phase.x;
    vec3 p=position+vec3(1.47*cos(u),.246*sin(u*1.33),1.32*sin(u*.83));
    vec4 eye=viewMatrix*vec4(p,1.);
    float d=length(eye.xyz);
    float pulse=pow(.5+.5*sin(u*2.7+phase.z),2.);
    intensity=(.27+1.6*pulse)*min(1.,cycle.x*1.65+.65*cycle.w);
    intensity*=smoothstep(.42,1.8,d)*(1.-smoothstep(42.,105.,d));
    gl_PointSize=clamp(840.*(.74+.22*phase.z)/max(1.,d),12.,127.);
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   varying float intensity;
   void main(){
    float d=length(gl_PointCoord-.5)*2.;
    float core=exp(-d*d*291.);
    float halo=.38*exp(-d*5.)*(1.-smoothstep(.68,1.,d));
    gl_FragColor=vec4(mix(vec3(.62,1.,.15),vec3(1.,.97,.45),core),(halo+core*2.3)*intensity);
   }`
 });
 const dots=new T.Points(geo,light);
 dots.visible=false;dots.renderOrder=11;scene.add(dots);
 const source=vec();
 return (t,brightness,play)=>{
  dots.visible=brightness>.01;
  if(!dots.visible||!play)return;
  let closest=Infinity,colony=null;
  for(const candidate of colonies){
   const d=camera.position.distanceTo(candidate.pos);
   if(d<closest&&d<candidate.r+24){colony=candidate;closest=d}
  }
  if(!colony)return;
  // Match a particular blinking light, including the small bob in the vertex shader.
  const i=colony.first,u=t*seeds[i+1]+seeds[i];
  source.set(points[i]+1.47*cos(u),points[i+1]+.246*sin(u*1.33),points[i+2]+1.32*sin(u*.83));
  const pulse=.5+.5*sin(u*2.7+seeds[i+2]);
  if(pulse>.79)fireflySound(camera,source,brightness*pulse)
 }
}

export function makeWildlife(){
 terracesAndFlowers();
 const tiny=new T.SphereGeometry(1,13,9);
 const patches=clearings.map(([x,y,z,r,fur],i)=>({
  blades:grass(x,y,z,r,i+243),
  ground:grassland(x,y,z,r,127*(i+5)),
  rabbit:fur?makeRabbit(x,y,z,r,fur,i):null,
  center:vec(x,y,z)
 }));
 const dots=fireflies();
 const {mesh,add}=batch(tiny,1300);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 mesh.frustumCulled=false;

 return function update(t,free,dt,weights){

  const night=weights[0];
  const day=1-smooth(.03,.65,night+.41*weights[3]);
  mesh.count=0;

  patches.forEach(({center,ground,blades,rabbit},i)=>{
   const d=center.distanceToSquared(camera.position);
   ground.visible=d<96*96;blades.visible=d<44*44;
   if(!ground.visible)return;

   if(rabbit)rabbit(add,t,free?dt:0,night);
   if(day>.04&&(i%2===0||rabbit)&&d<60*60)butterflies(add,center.x,center.y,center.z,t,i,day)
  });
  dots(t,Math.min(1,night*1.65+.65*weights[3]),free&&dt>0);
  moths(add,t,night+.86*weights[3]);
  for(const [pos,yaw] of perches)owl(add,pos,yaw,t,night);
  for(const [x,y,z] of shoals){
   const p=camera.position;
   if((x-p.x)**2+(y-p.y)**2+(z-p.z)**2>46**2)continue;
   for(let i=0;i<4;i++)koi(add,x,y,z,t,i)
  }
  mesh.visible=mesh.count>0;
  if(mesh.visible){
   for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
    attr.clearUpdateRanges();attr.addUpdateRange(0,mesh.count*attr.itemSize);
    attr.needsUpdate=true
   }
  }
 }
}
