import {Vector3} from 'three';
const ray=new Vector3();
const ease=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
// Map the sky shader's celestial disc through the actual view and lens.
// Forward scatter persists even when intervening stone hides the disc.
export function solar(camera,strength=.6,direction=null){
 const day=ease(-490,-1100,camera.position.z);
 if(direction)ray.copy(direction);
 else ray.set(.39+day*.45,.335+day*.13,-1);
 ray.transformDirection(camera.matrixWorldInverse);
 if(ray.z>=-.05)return [5,5,0];
 ray.applyMatrix4(camera.projectionMatrix);
 let u=ray.x*.5,v=ray.y*.5;
 const radius=2*Math.hypot(u,v);
 const warp=1/Math.max(.88,1-strength*ease(.31,1.15,radius)*.046*radius);
 u*=warp;v*=warp;
 return [u+.5,v+.5,1-ease(.56,.96,Math.max(Math.abs(u),Math.abs(v)))]
}
