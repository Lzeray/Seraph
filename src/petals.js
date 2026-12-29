export const flowerVertex=`
  uniform float clock,wind;
  attribute float surface;
  varying vec3 tint;
  varying vec2 petal;
  varying float distanceToEye;
  void main(){
    vec3 anchor=instanceMatrix[3].xyz;
    float phase=clock+1.+surface;
    float cycle=sin(.59*clock+surface*.97);
    float open=mix(smoothstep(0.,1.5,phase),.25+.75*smoothstep(-1.,.04,cycle),smoothstep(8.,11.,phase));
    float flex=.054*sin(3.2*clock+anchor.x*.54+anchor.y)*wind;
    float angle=mix(1.38-.26*uv.x,.06+(1.-normal.y)*1.12+flex,open);
    vec3 dir=vec3(normal.x,0.,normal.z);
    float r=dot(position,dir);
    vec3 p=(position-dir*r)*vec3(.31+.69*open,1.,.31+.69*open);
    p+=dir*(r*cos(angle)+.07);
    p.y+=r*sin(angle);
    p*=.63+.37*open;
    vec4 wp=instanceMatrix*vec4(p,1.);
    wp.x+=(sin(wp.y*.182+clock*2.7+wp.z*.09)+sin(wp.z*.37-clock*1.75))*wind*.52;
    wp.y+=sin(wp.x*.37-clock*2.1)*wind*.31;
    petal=uv;tint=instanceColor*(1.+.17*normal.x+.08*normal.z);
    distanceToEye=distance(wp.xyz,cameraPosition);
    gl_Position=projectionMatrix*viewMatrix*wp;
  }`;
export const flowerFragment=`
 varying vec3 tint;
 varying vec2 petal;
 varying float distanceToEye;
 uniform float storm,grove;
 uniform vec4 cycle;
 void main(){
   float u=petal.x,v=abs(petal.y);
   vec3 color=mix(tint*vec3(.74,.37,.71),tint,smoothstep(.04,.69,u));
   color=mix(color,vec3(1.,.91,.99),.65*smoothstep(.48,1.,u)+.17*v*v);
   color=mix(vec3(1.,.82,.33),color,smoothstep(.08,.27,u));
   color+=vec3(.17,.14,.12)*exp(-v*v*70.)*u;
   color*=1.-.33*storm;
   vec3 petalLight=mix(color,vec3(.91,.855,.79),smoothstep(16.,166.-grove*36.,distanceToEye)*.9);
   petalLight*=vec3(1.)-cycle.x*vec3(.55,.53,.27)-cycle.w*vec3(.04,.19,.16);
   gl_FragColor=vec4(petalLight,1.);
 }`;
