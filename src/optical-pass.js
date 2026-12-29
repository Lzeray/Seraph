import {cue,sunbreak} from './weather.js';
import {Vector3} from 'three';
import {solar} from './solar.js';
export const lensState={
 sun:{value:new Vector3()}, flare:{value:0},glare:{value:1}, clarity:{value:.47},dazzle:{value:0}
};
export const sunControl={enabled:true};
const ramp=(a,b,t)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)};
const windows=[[1,9,16,.77],[17,20,24,.64],[38,41,46,.97],[48,52,55,.81],[57,61,67,.6],[81,85,91,1],[91,94,101,.69],[111,116,120,.5]];
export function setLight(camera,t,strength,exploring,storm,direction,power=1){
 t=cue(t);
 const [x,y,a]=solar(camera,strength,direction);
 lensState.sun.value.set(x,y,a*(1-.83*storm)*power);
 lensState.dazzle.value=(exploring||!sunControl.enabled)?0:sunbreak(t)*power;
 let flare=0;
 for(const [start,peak,end,k] of windows)flare+=k*ramp(start,peak,t)*(1-ramp(peak,end,t));
 lensState.flare.value=power*(exploring?.34+.25*Math.sin(.53*t):flare)
}
export const diffusion=`
uniform vec3 sun;
uniform float flare,glare,clarity,dazzle;
float aperture(vec2 p,float r,float rim){
 vec2 a=abs(p/r);
 float d=.63*length(a)+.37*max(a.y,.866*a.x+.5*a.y);
 return mix(1.-smoothstep(.31,1.19,d),.76*exp(-144.*(d-.93)*(d-.93))+.17*(1.-smoothstep(.67,1.,d)),rim);
}
// Blend the two radii in scene color, before applying contrast, glow and
// vignetting. Mixing graded and ungraded pixels produced a bright ring.
vec3 defocus(vec3 c,vec2 uv,float f,float strength){
 float spread=.044*f*f*strength;
 float sigma=spread*float(textureSize(source,0).y)*min(1.,aspect);
 float nearLod=.5*log2(1.+3.*sigma*sigma);
 vec2 stepUV=vec2(1./aspect,1.)*spread*min(1.,aspect);
 if(sigma>.01){
   // Integrate neighbouring colors over a growing circle rather than sharpen the smaller levels.
   vec3 haze=textureLod(source,uv,nearLod).rgb*.25;
   for(int i=0;i<6;i++){
    float a=1.04719755*float(i)+.262;
    vec2 p=uv+vec2(cos(a),sin(a))*stepUV;
    haze+=textureLod(source,p,nearLod).rgb*.125;
   }
   c=mix(c,haze,smoothstep(.02,.94,f)*smoothstep(.01,.95,sigma));
 }
 return c;
}
vec3 glass(vec3 c,vec2 uv,float strength){
 vec2 ratio=vec2(aspect,1.);
 vec2 q=(uv-.5)*ratio;
 vec2 origin=(sun.xy-.5)*ratio;
 vec2 delta=q-origin;
 float pixelHeight=float(textureSize(source,0).y);
 float offset=log2(pixelHeight/720.);
 vec3 soft=textureLod(source,uv,3.+offset).rgb*.33+
  textureLod(source,uv,5.+offset).rgb*.42+textureLod(source,uv,6.+offset).rgb*.25;
 float halo=smoothstep(.54,.966,dot(soft,vec3(.23,.67,.10)));
 c=sqrt(mix(max(c*c,vec3(0.)),soft*soft,.11*strength));
 c+=(1.-c)*vec3(1.,.92,.8)*.21*halo*strength;
 float vis=sun.z*glare;
 if(vis<.001)return c;
 float d2=dot(delta,delta);
 float core=exp(-89.*d2);
 if(dazzle>.001){
   float opening=smoothstep(.04,.98,dazzle);
   float radiance=pow(opening,1.+2.8*d2);
   c=mix(c,vec3(1.,.959+.041*opening,.852+.148*opening),radiance*glare);
 }
 float scatter=1.-(1.-.95*core)*(1.-.56*exp(-18.*d2))*(1.-.137*exp(-5.*d2));
 c+=(1.-c)*vec3(1.,.955,.824)*scatter*vis;
 c+=(1.-c)*.87*core*vis;
 if(flare<.01)return c;
 float dy=delta.y*delta.y,dx=delta.x*delta.x;
 float beam=(.78*exp(-120000.*dy)+.48*exp(-7305.*dy))*(.83*exp(-3.*dx)+.13*exp(-1.6*dx));
 float k=delta.y+.097*delta.x;
 vec3 arcs=vec3(.85,.95,1.)*beam+vec3(1.,.8,.55)*.28*exp(-3900.*k*k-7.*dx);
 arcs+=vec3(1.,.51,.215)*.27*aperture(q-.58*origin,.061,0.);
 arcs+=vec3(.69,.95,1.)*.46*aperture(q-.33*origin,.018,0.);
 arcs+=vec3(.36,1.,.785)*.22*aperture(q+.31*origin,.034,0.);
 arcs+=vec3(.29,.725,1.)*.26*aperture(q+.76*origin,.086,1.);
 arcs+=vec3(.56,.6,1.)*.32*aperture(q+.955*origin,.029,0.);
 arcs+=vec3(1.,.47,.29)*.26*aperture(q+1.27*origin,.166,1.);
 arcs+=vec3(.45,.73,1.)*.125*aperture(q+1.295*origin,.167,1.);
 return c+(1.-c)*min(vec3(1.),arcs*flare*vis);
}
`;
