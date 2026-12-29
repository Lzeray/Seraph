import * as T from 'three';

// Static instanced meshes keep immutable source buffers. Only upload a new
// compact list when something enters or leaves the padded viewing frustum.
const cells=[],position=new T.Vector3(),rotation=new T.Quaternion(),lens=new T.Matrix4(),frustum=new T.Frustum();
let lastFov=0,lastAspect=0,quality=1;
export function trackMesh(mesh,geo){
 const matrix=mesh.instanceMatrix,color=mesh.instanceColor,surface=mesh.geometry.attributes.surface;
 const count=mesh.count;
 for(const a of [matrix,color,surface])a.setUsage(T.DynamicDrawUsage);
 if(!geo.boundingSphere)geo.computeBoundingSphere();
 const data=new Float32Array(count*5),p=new T.Vector3(),scale=new T.Vector3();
 const mat=new T.Matrix4(),quat=new T.Quaternion();
 const ids=new Uint32Array(count);
 for(let i=0;i<count;i++){
   mesh.getMatrixAt(i,mat);mat.decompose(p,quat,scale);
   const max=Math.max(scale.x,scale.y,scale.z);
   const mid=scale.x+scale.y+scale.z-max-Math.min(scale.x,scale.y,scale.z);
   const radius=geo.boundingSphere.radius*max;
   // Retain narrow silhouettes much farther away than flower or roof details.
   const reach=Math.min(540,74+radius*8+mid*54);
   p.copy(geo.boundingSphere.center).applyMatrix4(mat);
   data.set([p.x,p.y,p.z,radius+4,reach],i*5);
   ids[i]=i
 }
 cells.push({mesh,data,count,ids,attributes:[matrix,color,surface].map(attr=>({attr,original:attr.array.slice()}))})
}
export function filter(camera,detail,thickFog){
 if(position.distanceToSquared(camera.position)<2&&rotation.angleTo(camera.quaternion)<.042&&Math.abs(camera.fov-lastFov)<1&&detail===quality&&lastAspect===camera.aspect)return;
 quality=detail;lastAspect=camera.aspect;
 position.copy(camera.position);rotation.copy(camera.quaternion);lastFov=camera.fov;
 camera.updateMatrixWorld();
 lens.copy(camera.projectionMatrix);
 lens.elements[0]*=.89;lens.elements[5]*=.89;
 lens.multiply(camera.matrixWorldInverse);
 frustum.setFromProjectionMatrix(lens);
 const {x,y,z}=position,reach=1-.29*thickFog;
 for(const {mesh,data,count,ids,attributes} of cells){
  const sphere=mesh.boundingSphere;
  if(!frustum.intersectsSphere(sphere)||sphere.center.distanceTo(position)-sphere.radius>550*reach){
   mesh.visible=false;continue
  }
  let n=0,changed=false;
  outer:for(let i=0;i<count;i++){
   const j=i*5,a=data[j],b=data[j+1],c=data[j+2],radius=data[j+3];
   const dist=Math.min(data[j+4]*(detail*.5+.5),535*reach)+radius;
   if((a-x)**2+(b-y)**2+(c-z)**2>dist*dist)continue;
   for(let f=0;f<6;f++){
    const plane=frustum.planes[f],N=plane.normal;
    if(N.x*a+N.y*b+N.z*c+plane.constant<-radius)continue outer
   }
   if(ids[n]!==i){ids[n]=i;changed=true}
   n++
  }
  mesh.visible=!!n;
  if(n>0&&(changed||n>mesh.count)){
    for(const {attr,original} of attributes){
     const m=attr.itemSize,output=attr.array;
     for(let k=0;k<n;k++){
      const index=ids[k]*m;
      for(let j=0;j<m;j++)output[k*m+j]=original[index+j]
     }
     attr.clearUpdateRanges();attr.addUpdateRange(0,n*m);attr.needsUpdate=true
    }
  }
  mesh.count=n
 }
}
