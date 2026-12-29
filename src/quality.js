// Treat presets as a pixel budget for the long edge. Preserve the viewport
// aspect, including when a phone is rotated or split-screen is enabled.
export function resolution(w,h,dpr,scale=1,target=0,snapshot=false,limit=4096){
 const edge=Math.max(w,h);
 const fixed=snapshot?Math.max(target,1920):target;
 const ratio=fixed?Math.min(fixed/edge,Math.sqrt((fixed*fixed*9/16)/(w*h)))
   :Math.min(dpr,1.55,Math.sqrt(2350000/(w*h)))*scale;
 const bounded=Math.min(ratio,limit/edge);
 return [Math.max(1,Math.round(w*bounded)),Math.max(1,Math.round(h*bounded))]
}
