import * as T from 'three';
import {driftCloud} from './weather.js';

// A tiling density field. Bake four octaves once so each sample during
// flight is a single hardware-filtered lookup, even inside a cloud.
function noiseField(){
 const n=48,field=new Float32Array(n*n*n);
 let seed=87311;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(const [cells,weight] of [[4,.45],[8,.29],[16,.17],[32,.09]]){
  const grid=Float32Array.from({length:cells**3},random);
  const a=[],b=[],u=[];
  for(let i=0;i<n;i++){
   const p=i*cells/n,k=Math.floor(p),t=p-k;
   a.push(k);b.push((k+1)%cells);u.push(t*t*(3-2*t))
  }
  const line=(x,y,z)=>{
   const at=cells*(y+cells*z);
   return grid[at+a[x]]*(1-u[x])+grid[at+b[x]]*u[x]
  };
  const plane=(x,y,z)=>line(x,a[y],z)*(1-u[y])+line(x,b[y],z)*u[y];
  let index=0;
  for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   field[index++]+=weight*(plane(x,y,a[z])*(1-u[z])+plane(x,y,b[z])*u[z])
  }
 }
 const tex=new T.Data3DTexture(Uint8Array.from(field,x=>Math.round(x*255)),n,n,n);
 tex.format=T.RedFormat;tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping;
 tex.minFilter=tex.magFilter=T.LinearFilter;
 tex.needsUpdate=true;
 return tex
}

// The depth texture ends each ray at the nearest wall or tree. Integrate
// at reduced resolution, then combine with the full-resolution scene before
// lens processing. Summing optical depths avoids sorting pops on fly-through.
export function cloudVolumes(banks,camera,fx,events,sky,renderer,world,output){
 const scene=new T.Scene();
 const hdr=renderer.extensions.has('EXT_color_buffer_float');
 const cloudMap=new T.WebGLRenderTarget(1,1,{
  depthBuffer:false,type:hdr?T.HalfFloatType:T.UnsignedByteType
 });
 const densityScale={value:hdr?1:.125},size={value:new T.Vector2()};
 const body=new T.IcosahedronGeometry(1.07,1);
 const geometry=new T.InstancedBufferGeometry();
 geometry.setAttribute('position',body.attributes.position);
 const data=new T.InstancedInterleavedBuffer(new Float32Array(8*banks.length),8);
 data.setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('centerWidth',new T.InterleavedBufferAttribute(data,4,0));
 geometry.setAttribute('climate',new T.InterleavedBufferAttribute(data,4,4));
 const material=new T.ShaderMaterial({
  uniforms:{...fx,field:{value:noiseField()},sceneDepth:{value:world.depthTexture},size,densityScale},
  depthTest:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
  transparent:true,depthWrite:false,side:T.BackSide,
  vertexShader:`
   attribute vec4 centerWidth,climate;
   varying vec3 ray,origin,radii;
   varying vec4 weather;
   void main(){
    radii=vec3(.50*centerWidth.w,climate.x,.39*centerWidth.w);
    vec3 world=centerWidth.xyz+position*radii;
    ray=world-cameraPosition;
    origin=(cameraPosition-centerWidth.xyz)/radii;
    weather=climate;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    gl_Position.z=min(gl_Position.z,gl_Position.w*.999999);
   }`,
  fragmentShader:sky+`
   varying vec3 ray,origin,radii;
   varying vec4 weather;
   uniform highp sampler3D field;
   uniform mat4 projectionMatrix;
   uniform sampler2D sceneDepth;
   uniform vec2 size;
   uniform float densityScale;
   void main(){
    // Intersect the actual sight line with a world-space ellipsoid. There
    // are no view-facing slices, distance switches or camera-driven UVs.
    vec3 v=normalize(ray);
    vec3 path=v/radii;
    float inv=1./dot(path,path);
    float mid=-dot(origin,path)*inv;
    vec3 nearest=origin+mid*path;
    float overlap=1.-dot(nearest,nearest);
    if(overlap<=0.)discard;
    float reach=sqrt(overlap*inv);
    float depth=texture2D(sceneDepth,gl_FragCoord.xy/size).r;
    float eye=projectionMatrix[3].z/(2.*depth-1.+projectionMatrix[2].z);
    float solid=eye/max(.001,-(viewMatrix*vec4(v,0.)).z);
    float first=max(0.,mid-reach),span=min(solid,mid+reach)-first;
    if(span<=0.)discard;
    vec3 seed=weather.w*vec3(.17,-.41,.63);
    vec3 uvScale=vec3(.43,.23,.37);
    float mass=0.,height=0.,lit=0.;
    const int steps=10;
    for(int i=0;i<steps;i++){
     float along=first+span*((float(i)+.5)/float(steps));
     vec3 p=origin+path*along;
     float f=textureLod(field,seed+p*uvScale,0.).r;
     float density=smoothstep(.04,.46,.54-dot(p,p)+1.85*(f-.5));
     density*=1.-smoothstep(.76,1.,dot(p,p));
     height+=density*p.y;
     lit+=density*f;
     mass+=density;
    }
    if(mass<.002)discard;
    float h=height/mass;
    float skyLight=smoothstep(-.45,.64,h+.79*(lit/mass-.5));
    float heavy=weather.z;
    vec3 shade=mix(vec3(.48,.62,.85),vec3(.94,.975,1.),skyLight);
    vec3 edge=mix(vec3(1.,.89,.78),vec3(1.,.65,.53),day);
    shade=mix(shade,edge,.24*dawn+.41*day+.24*ruins);
    shade=mix(shade,vec3(.108,.128,.235)+vec3(.47,.53,.67)*skyLight,heavy*.92);
    vec3 c=palette(shade,shade*vec3(.15,.199,.39)+vec3(.015,.026,.072)*skyLight,
     shade*vec3(1.14,.90,.93),shade,shade*vec3(.98,.54,.67)+vec3(.165,.047,.016)*skyLight);
    float away=max(0.,mid);
    c=mix(c,horizon(v),.39*smoothstep(210.,680.,away));
    float optical=mass/float(steps)*span/radii.x;
    float weight=2.17*optical*weather.y*densityScale;
    gl_FragColor=vec4(c,1.)*weight;
   }`
 });
 const mesh=new T.Mesh(geometry,material);
 mesh.frustumCulled=false;mesh.renderOrder=-50;scene.add(mesh);
 const visible=[],screen=new T.Vector3();
 events.push(t=>{
  visible.length=0;
  const [sx,sy]=[camera.projectionMatrix.elements[0],camera.projectionMatrix.elements[5]];
  for(const item of banks){
   driftCloud(item,t);
   const {center,w}=item;
   item.depth=center.distanceTo(camera.position);
   if(item.depth>700)continue;
   screen.copy(center).applyMatrix4(camera.matrixWorldInverse);
   const r=w*.51;
   if(screen.z>=r||Math.abs(screen.x)*sx+screen.z>r*Math.hypot(sx,1)
      ||Math.abs(screen.y)*sy+screen.z>r*Math.hypot(sy,1))continue;
   visible.push(item)
  }
  let k=0;
  const dst=data.array;
  for(const {center,w,h,opacity,bank,weather,depth,x,z} of visible){
   dst[k++]=center.x;dst[k++]=center.y;dst[k++]=center.z;dst[k++]=w;
   dst[k++]=h*.29;dst[k++]=opacity*(1-T.MathUtils.smoothstep(depth,490,700));
   dst[k++]=Math.min(1,weather*(.82+.24*bank));dst[k++]=x*.031+z*.073
  }
  mesh.visible=k>0;geometry.instanceCount=k/data.stride;
  data.clearUpdateRanges();data.addUpdateRange(0,k);data.needsUpdate=true
 })

 const combine=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
 combine.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{base:{value:world.texture},clouds:{value:cloudMap.texture},densityScale},
  depthWrite:false,depthTest:false,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   varying vec2 v;
   uniform sampler2D base,clouds;
   uniform float densityScale;
   void main(){
    vec4 air=texture2D(clouds,v);
    vec3 clear=texture2D(base,v).rgb;
    vec3 color=air.rgb/max(.0001,air.a);
    gl_FragColor=vec4(mix(clear,color,1.-exp(-air.a/densityScale)),1.);
   }`
 })));
 return function draw(){
  const scale=Math.min(.57,1152/Math.max(world.width,world.height));
  const width=Math.max(1,Math.round(world.width*scale)),height=Math.max(1,Math.round(world.height*scale));
  cloudMap.setSize(width,height);
  size.value.set(width,height);
  renderer.setClearAlpha(0);
  renderer.setRenderTarget(cloudMap);renderer.render(scene,camera);
  renderer.setClearAlpha(1);
  renderer.setRenderTarget(output);renderer.render(combine,lens)
 }
}
