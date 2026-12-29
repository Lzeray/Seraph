import * as T from 'three';
import {scene,camera,fx,vec,clamp,smooth,rgb} from './render.js';

// The optional scale anchors a pair at ground level on existing terrain.
// Use the last grass ledge of the approach and the dry rim of the final pool.
export const wonders=[
 ['A carrot for two','Beside the first staircase',[13,18.4,111],.72],
 ['A nap on the moon','Above the chapel',[-128,83,-168]],
 ['Side by side','Below the great dial',[25,81,-347]],
 ['Wait for me!','Near the lilies',[124,95,-489]],
 ['For you','Among the crystals',[-65,167,-755]],
 ['Room for two','By the last waterfall',[46,172.392,-1133],.78]
];
const milk=0xfff3d9,peach=0xffb493,ink=0x472e49,pink=0xff7782,
 gold=0xffcf56,orange=0xff903e,ice=0x94dafe,blue=0x5178cd,rose=0xff4664;
const {sin,cos,PI}=Math;
const badgeMaterial=new T.ShaderMaterial({
 uniforms:{cycle:fx.cycle},
 vertexShader:`
  varying vec3 tint;
  uniform vec4 cycle;
  void main(){
   mat3 m=mat3(instanceMatrix);
   vec3 n=normalize(normalMatrix*(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])))));
   float soft=.72+.32*max(0.,dot(n,normalize(vec3(-.4,.74,.56))));
   float edge=pow(1.-abs(n.z),3.);
   tint=instanceColor*(soft+.045)*(1.-cycle.x*vec3(.16,.12,.02))+edge*vec3(.24,.18,.11);
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
  }`,
 fragmentShader:`varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}`
});
const ball=new T.SphereGeometry(1,20,14),point=new T.ConeGeometry(1,2,12);
const heartPath=new T.Shape();
heartPath.moveTo(0,-.96);
heartPath.bezierCurveTo(-2.1,.38,-.58,1.52,0,.62);
heartPath.bezierCurveTo(.58,1.52,2.1,.38,0,-.96);
const heart=new T.ExtrudeGeometry(heartPath,{depth:.28,bevelSize:.08,bevelThickness:.14,bevelSegments:4,curveSegments:18});
const group=parent=>{const g=new T.Group();parent.add(g);return g};
// Batch all the solids belonging to each animated part.
function toy(parent,draw){
 const model=group(parent),parts=new Map();
 function add(color,x,y,z,w,h=w,d=w,roll=0,g=ball){
  if(!parts.has(g))parts.set(g,[]);
  const m=new T.Matrix4().makeRotationZ(roll).scale(vec(w,h,d)).setPosition(x,y,z);
  parts.get(g).push([m,rgb(color)])
 }
 draw(add);
 for(const [geo,list] of parts){
  const mesh=new T.InstancedMesh(geo,badgeMaterial,list.length);
  list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
  model.add(mesh)
 }
 return model
}
function face(add,asleep=false){
 for(const i of [-1,1]){
  if(asleep){
   for(let j=-2;j<=2;j++)add(ink,.3*i+j*.055,.013*j*j,.619,.046,.026,.026,j*.38)
  }else{
   add(ink,i*.3,.044,.6,.078,.115,.049);
   add(0xffffff,i*.3-.017,.087,.646,.025)
  }
  add(pink,.47*i,-.107,.534,.104,.049,.043)
 }
}
function cloud(root){
 toy(root,a=>{
  a(0xb9c9f8,0,-.154,0,2.86,.52,1.35);
  for(let i=0;i<9;i++){
   const t=i*PI*2/9;
   a(i%2?milk:0xd9edff,2.26*cos(t),-.08+.09*sin(3*t),.78*sin(t),.85,.54,.75)
  }
  a(milk,0,.1,0,2.42,.51,1.4)
 })
}
function bunnies(root){
 const pair=[-1,1].map(s=>toy(root,a=>{
  const fur=s<0?milk:0xffc48d;
  a(0x687134,0,-1.59,0,.73,.027,.61);
  a(fur,0,-.82,0,.64,.78,.53);
  for(const i of [-1,1]){
   a(fur,i*.36,.96,0,.22,.74,.2,-i*.18);
   a(peach,i*.36,.98,.145,.114,.562,.058,-i*.18);
   a(milk,i*.32,-1.39,.32,.28,.21,.25);
   a(fur,i*.5,-.69,.42,.18,.36,.19,i*.7)
  }
  a(fur,0,0,0,.813,.702,.65);face(a);
  a(ink,0,-.068,.66,.07,.045,.04)
 }));
 toy(root,a=>{
  a(orange,0,.88,.6,.38,.7,.38,PI,point);
  for(let i=-1;i<=1;i++)a(0x70c35b,i*.12,1.71,.6,.096,.32,.086,-i*.48)
 });
 return (t,p)=>pair.forEach((g,i)=>{
  const s=i*2-1;
  g.scale.y=1+.034*sin(t*3+i);
  g.position.set(s*(1.17-.26*p),1.6*g.scale.y,0);
  g.rotation.y=-s*(.084+.16*p)
 })
}
function kitten(root){
 const crescent=new T.Shape();
 crescent.moveTo(-2.21,3.93);
 crescent.bezierCurveTo(-3.45,-.59,2.45,-1.1,2.59,2.99);
 crescent.bezierCurveTo(1.4,.51,-2.04,.91,-2.21,3.93);
 const moon=new T.ExtrudeGeometry(crescent,{depth:.44,bevelSize:.108,bevelThickness:.14,bevelSegments:4,curveSegments:36});
 const arc=toy(root,a=>{
  a(gold,0,0,-.42,1,1,1,0,moon);
  for(const x of [-1.24,1.64]){
   a(gold,x,3.8,0,.095,.447,.1);
   a(gold,x,3.8,0,.34,.08,.08)
  }
 });
 const cat=toy(root,a=>{
  a(orange,.64,-.28,-.04,1.19,.67,.64);
  a(milk,1.06,-.57,.48,.948,.21,.22,.29);
  for(const s of [-1,1]){
   a(orange,.52*s,.58,0,.32,.42,.32,-.22*s,point);
   a(milk,.35*s,-.62,.49,.28,.17,.28)
  }
  a(orange,0,0,0,.845,.71,.65);
  for(let i=-1;i<=1;i++)a(0xba553d,.2*i,.56,.365,.071,.168,.085,.15*i);
  a(milk,0,-.155,.592,.286,.19,.085);
  a(ink,0,-.079,.69,.067,.05,.034);
  face(a,true)
 });
 return (t,p)=>{
  arc.rotation.z=.031*sin(t*.9);
  cat.position.set(-.586,2.18+.046*sin(t*2.35),.12);
  cat.rotation.z=.12+.08*p
 }
}
function whales(root){
 const family=[0,1].map(i=>toy(root,a=>{
  const c=i?ice:blue;
  a(c,0,0,0,1.12,.864,.9);a(milk,0,-.36,.205,1.01,.54,.744);
  for(const s of [-1,1]){
   a(ink,.582*s,.043,.764,.074,.1,.047);
   a(pink,.69*s,-.103,.695,.112,.046,.044);
   a(c,1.007*s,-.273,0,.468,.16,.28,-s*.59)
  }
  a(c,1.04,.04,-.35,.806,.463,.486,.36);
  for(const s of [-1,1])a(c,1.695+.263*s,.696,-.505,.179,.49,.228,-s*.77);
  for(let j=-3;j<=3;j++)a(ink,j*.071,-.208+.008*j*j,.914,.058,.022,.023,j*.19)
 }));
 const spout=toy(root,a=>{
  for(let i=-1;i<=1;i++){
   a(ice,i*.274,1.113,0,.069,.374,.076,-i*.758);
   a(milk,i*.544,1.57-.156*Math.abs(i),0,.087,.13,.087)
  }
 });
 return (t,p)=>{
  const y=1.81+.23*sin(t*1.6);
  family[0].position.set(-1.15,y,0);
  family[1].scale.setScalar(.59);
  family[1].position.set(1.48-.3*p,y-.5+.18*sin(t*2.7),.38);
  spout.position.copy(family[0].position);
  spout.scale.y=.83+.17*sin(t*3)+.26*p
 }
}
function ducks(root){
 toy(root,a=>{
  a(0x69cce0,0,.03,0,3.35,.19,1.38);
  for(let i=0;i<7;i++)a(0xccfff5,2.61*cos(i*2),.193,.88*sin(i*2),.31,.026,.103)
 });
 const line=[0,1,2,3].map(i=>toy(root,a=>{
  const c=i?gold:milk;
  a(c,.14,-.83,0,.88,.616,.584);
  a(c,0,0,0,.76,.696,.65);
  a(i?orange:0xffcc88,.585,-.832,.286,.532,.35,.32,.295);
  face(a);a(orange,0,-.13,.718,.309,.115,.28)
 }));
 return (t,p)=>line.forEach((g,i)=>{
  const k=i?.55:1;
  g.scale.setScalar(k);g.rotation.y=-.32;
  g.position.set([-2,-.44,.78,2.05][i]+.115*sin(t-i),.18+k*(1.24+.073*sin(t*3-i)+p*.24*Math.max(0,sin(t*4-i))),0)
 })
}
function teddy(root){
 cloud(root);
 const fur=0xc48054;
 toy(root,a=>{
  a(fur,0,1.31,0,.763,.838,.552);a(milk,0,1.296,.44,.49,.576,.17);
  for(const i of [-1,1]){
   a(fur,.61*i,2.826,0,.353);a(peach,.61*i,2.826,.205,.211);
   a(fur,.578*i,.89,.316,.354,.334,.423)
  }
  a(fur,-.776,1.407,0,.235,.49,.266,.47);
  a(fur,.817,1.804,0,.247,.626,.242,-.848);
  a(fur,0,2.319,0,.827,.75,.66);
  a(milk,0,2.165,.594,.341,.269,.121);
  a(ink,0,2.231,.716,.131,.089,.055);
  for(const i of [-1,1]){
   a(ink,.321*i,2.395,.602,.075,.105,.052);
   a(pink,.46*i,2.251,.547,.097,.045,.034)
  }
  a(rose,0,1.29,.659,.267,.26,.23,0,heart)
 });
 const balloon=toy(root,a=>{
  a(milk,0,.943,0,.021,1.08,.021);
  a(rose,0,2.34,0,.82,.863,1,0,heart);
  a(milk,-.392,2.831,.354,.065,.136,.04,-.62)
 });
 balloon.position.set(1.116,2.1,0);
 return (t,p)=>{balloon.rotation.z=-.194+.14*sin(t*1.4);balloon.scale.setScalar(.87+.16*p)}
}
function shelter(root){
 const umbrella=toy(root,a=>{
  a(0xd59c56,0,1.74,-.35,.064,1.76,.075);
  for(let j=-3;j<=3;j++){
   a(j%2?rose:peach,j*.607,3.613-j*j*.046,0,.58,.571,1.33,-j*.186)
  }
  a(gold,0,4.2,0,.118,.218,.12)
 });
 const chicks=[-1,1].map(s=>toy(root,a=>{
  const c=s===1?gold:milk;
  a(0x9389b0,0,-1.26,0,.77,.024,.65);
  a(c,0,-.534,0,.734,.773,.608);
  for(const i of [-1,1]){
   a(orange,.27*i,-1.133,.239,.233,.133,.237);
   a(c,.666*i,-.556,.07,.222,.419,.298,i*.38)
  }
  a(c,0,0,0,.814,.74,.65);face(a);a(orange,0,-.112,.67,.176,.134,.192)
 }));
 return (t,p)=>{
  umbrella.rotation.z=.045*sin(t);
  chicks.forEach((g,i)=>{
   g.scale.y=1+.04*sin(t*3+i);
   g.position.set((i*2-1)*(.984-.188*p),1.266*g.scale.y,0);
   g.rotation.y=(1-i*2)*p*.16
  })
 }
}

export function makeWonders(onFind){
 const models=[bunnies,kitten,whales,ducks,teddy,shelter];
 const all=group(scene);all.visible=false;
 const list=wonders.map(([, ,xyz,groundScale],i)=>{
  const root=group(all),animate=models[i](root);
  const love=toy(root,a=>a(rose,0,0,0,.42,.424,.46,0,heart));
  return {root,animate,love,center:vec(...xyz),groundScale,reaction:0}
 });
 return (t,exploring,dt)=>{
  all.visible=exploring;
  if(!exploring)return;
  list.forEach(({root,center,groundScale,animate,love},i)=>{
   const distance=camera.position.distanceTo(center);
   const reach=groundScale?55:155;
   root.visible=distance<reach;
   if(!root.visible)return;
   const near=1-smooth(11,26,distance),r=list[i];
   r.reaction+=(near-r.reaction)*(1-Math.exp(-4*dt));
   const p=r.reaction;
   if(distance<18)onFind(i);
   root.position.copy(center);
   if(!groundScale)root.position.y+=-1.93+.156*sin(t*1.279+i);
   root.rotation.y=Math.atan2(camera.position.x-center.x,camera.position.z-center.z);
   const fade=smooth(groundScale?35:115,reach,distance);
   root.scale.setScalar((groundScale??1)*(1-fade));
   animate(t,p);
   love.position.set(.03,4.45+p*.854+.104*sin(t*2),.2);
   love.scale.setScalar(p*(1+.11*sin(t*5)));
   love.visible=p>.025
  })
 }
}
