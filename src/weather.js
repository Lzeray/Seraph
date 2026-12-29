// Timeline is measured in seconds of the original 160 bpm score.
// The middle 64.5 seconds occupy 60 seconds of the new two-minute film.
export const tempo=1.075;
export function filmTime(t){
 if(t<=27)return t*29/27;
 if(t<=91.5)return 29+(t-27)/tempo;
 return 89+(t-91.5)*31/28.5
}
export function cue(t){
 // Integrate a short speed ramp to prevent a jerk at each musical change.
 const bend=x=>x<=-1?0:x>=1?x:(x+1)*(x+1)*.25;
 return t*27/29+(tempo-27/29)*bend(t-29)+(28.5/31-tempo)*bend(t-89)
}
export const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
const swell=(a,b,c,d,x)=>smooth(a,b,x)*(1-smooth(c,d,x));
export function front(z,time){
 const drift=Math.sin(time*.195)*9;
 return Math.min(1,.68*swell(-5,91,178,257,-z+drift)
   +.95*swell(578,648,748,863,-z-drift)
   +.33*swell(178,109,91,28,z+drift))
}
// Every bank samples the wind and the storm at its own coordinates. Nearby
// clouds share one prevailing drift, with smaller, individual updrafts.
export function driftCloud(item,t){
 const {x,y,z,center,bank,width,speed}=item;
 const phase=x*.015+z*.037;
 const weather=front(z,t);
 const swell=bank*weather;
 center.x=x+(20+speed*10)*Math.sin(.022*t)+2.5*Math.sin(.049*t);
 center.y=y+Math.sin(.085*t+phase)*1.8+swell*4;
 center.z=z+6*Math.sin(.024*t);
 item.w=width*(1+.035*Math.sin(.089*t+phase)+swell*.18);
 item.h=item.w*.567*(1+.032*Math.sin(t*.12+z));
 item.weather=weather;
}
// Short sun breaks, separated by the garden. An expanding veil moves out
// from the light source before exposure settles. The flare control scales it.
export function sunbreak(t){
 return Math.max(swell(39.1,40.46,40.6,42.01,t),swell(83.76,85.16,85.34,86.9,t))
}
