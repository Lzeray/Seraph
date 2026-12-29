// A small set of acoustic zones tied directly to the world geometry.
// A waterfall is a vertical line, a pool is a disc and a crown is a sphere.
const water=[],groves=[];
export function addWater(center,radius,drop=0){
 water.push({...center,radius,drop})
}
export function addGrove(center,radius){
 groves.push({...center,radius})
}
function sample(zones,p,right,reach){
 let energy=0,stereo=0,closest=0;
 for(const zone of zones){
  const dx=zone.x-p.x,dz=zone.z-p.z,dy=zone.y-p.y;
  let height=dy,horiz=Math.sqrt(dx*dx+dz*dz);
  if(zone.drop!==undefined){
   height=dy<0?dy:Math.max(0,dy-zone.drop);
   horiz=Math.max(0,horiz-zone.radius)
  }
  let d=Math.sqrt(horiz*horiz+height*height);
  if(zone.drop===undefined)d=Math.max(0,d-zone.radius);
  if(d>=reach)continue;
  const level=(1-(d/reach)**2)**2/(1+(d/(reach*.43))**2);
  closest=Math.max(level,closest);
  // Sources near the listener gradually spread across both channels.
  const pan=(right.x*dx+right.z*dz)/Math.sqrt(100+dx*dx+dz*dz);
  const w=level*level;
  energy+=w;stereo+=w*pan
 }
 return {level:closest,pan:energy>.0001?.68*stereo/energy:0}
}
export function listen(p,right){
 return [sample(water,p,right,68),sample(groves,p,right,61)]
}
