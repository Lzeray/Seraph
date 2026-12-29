import * as T from 'three';
// Four channels of tileable material variation share a single texture lookup.
export function mineral(){
 const n=256,bytes=new Uint8Array(n*n*4);
 let state=99213;
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const seeds=Float32Array.from({length:65536},random);
 const interp=(a,b,t)=>a+(b-a)*t*t*(3-2*t);
 function tile(x,y,f){
   const X=Math.floor(x*f),Y=Math.floor(y*f);
   const v=(a,b)=>seeds[((X+a)&(f-1))+256*((Y+b)&(f-1))];
   return interp(interp(v(0,0),v(1,0),x*f-X),interp(v(0,1),v(1,1),x*f-X),y*f-Y)
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const k=(y*n+x)*4,u=x/n,v=y/n;
   const low=tile(u,v,4),mid=tile(u,v,16),high=tile(u,v,64);
   const field=.38*low+.27*mid+.18*high+.17*random();
   bytes[k]=255*field;
   bytes[k+1]=255*(.5+.5*Math.sin(6.28318*(u*16+low*1.05+mid*.28+high*.105)));
   bytes[k+2]=255*Math.pow(1-Math.abs(Math.sin(6.28318*(u*2+v+field*.25+mid*.195))),4);
   bytes[k+3]=255*random()
 }
 const tex=new T.DataTexture(bytes,n,n);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
 tex.needsUpdate=true;
 return tex
}
