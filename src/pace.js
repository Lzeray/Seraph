// Each knot relates a second of music to a parameter on the unbroken 3D curve.
// Monotone cubic interpolation gives the camera a continuous velocity at a cue.
const knots=[
 [0,0],[12,2.4],[21,5.25],[27.375,8.25],[33,12],[37.5,14.74],
 [45,19.5],[51,23.7],[55.5,26.35],[60,30],[66,34],[73.5,39],
 [78,42],[84,47.5],[90,52.5],[92.25,54],[97.5,56.35],[105,58.1],[114,59.42],[120,60]
];
const slope=knots.slice(1).map(([s,y],i)=>(y-knots[i][1])/(s-knots[i][0]));
const tangent=knots.map((_,i)=>i===0?.12:i===knots.length-1?.085:2/(1/slope[i-1]+1/slope[i]));
export function pace(t){
 let i=0;
 while(i<knots.length-2&&knots[i+1][0]<t)i++;
 const [a,y]=knots[i], [b,z]=knots[i+1], d=b-a;
 const u=Math.max(0,Math.min(1,(t-a)/d));
 return y+(z-y)*u*u*(3-2*u)+d*u*(1-u)*((1-u)*tangent[i]-u*tangent[i+1])
}
