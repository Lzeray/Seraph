// Final linear-light film pass for a full-resolution, continuous RGB24 stream.
#include <cstdio>
#include <vector>
#include <algorithm>
#include <cmath>
#include <cstdlib>
using namespace std;
using Pixel=float __attribute__((vector_size(16)));
constexpr int W=1280,H=720,N=W*H,L=8;
float sat(float v){return min(1.f,max(0.f,v));}
float ss(float a,float b,float t){t=sat((t-a)/(b-a));return t*t*(3-2*t);}
struct Image{
 int w=0,h=0;
 vector<Pixel> buf;
 void size(int x,int y){w=x;h=y;buf.resize(w*h);}
 Pixel &px(int x,int y){return buf[y*w+x];}
 Pixel sample(float x,float y){
  x=min(float(w-1),max(0.f,x));y=min(float(h-1),max(0.f,y));
  int a=int(x),b=int(y),c=min(w-1,a+1),d=min(h-1,b+1);
  float u=x-a,v=y-b;
  Pixel m=px(a,b)+(px(c,b)-px(a,b))*u;
  Pixel n=px(a,d)+(px(c,d)-px(a,d))*u;
  return m+v*(n-m);
 }
}level[L],temp;
unsigned char raw[N*3];
struct Band{float j,k,blend,x,y;int l;};
Band focus[N];
float falloff[8192];
float att(float x){return falloff[min(8191,int(x*512.f))];}
void setup(float power){
 int w=W,h=H;
 for(int k=0;k<L;k++){level[k].size(w,h);w=(w+1)/2;h=(h+1)/2;}
 temp.size(W/2,H);
 for(int j=0;j<8192;j++)falloff[j]=expf(-j/512.f);
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  float u=(x+.5f-W*.5f)/H,v=(y+.5f-H*.5f)/H;
  float r=2*sqrtf(u*u*.68f+v*v);
  float f=ss(.39f,1.56f,r);
  float sigma=power*H*.047f*f*f;
  float lod=log2f(sqrtf(1+3*sigma*sigma));
  int l=min(L-2,int(lod));
  focus[y*W+x]={x/float(1<<l),y/float(1<<l),lod-l,u,v,l};
 }
}
// A five-tap binomial filter before every decimation prevents coarse pixels.
void reduce(Image &img,Image &out){
 for(int y=0;y<img.h;y++)for(int x=0;x<out.w;x++){
  int i=2*x;
  temp.px(x,y)=(6.f*img.px(i,y)+4.f*(img.px(max(0,i-1),y)+img.px(min(img.w-1,i+1),y))+
     img.px(max(0,i-2),y)+img.px(min(img.w-1,i+2),y))*.0625f;
 }
 for(int y=0;y<out.h;y++)for(int x=0;x<out.w;x++){
  int i=2*y;
  out.px(x,y)=(6.f*temp.px(x,i)+4.f*(temp.px(x,max(0,i-1))+temp.px(x,min(img.h-1,i+1)))+
     temp.px(x,max(0,i-2))+temp.px(x,min(img.h-1,i+2)))*.0625f;
 }
}
const Pixel white={1,1,1,1};
void expose(Pixel &color,Pixel tint,float gain){color+=(white-color)*tint*gain;}
// Defocused aperture images line up on the optical axis opposite the source.
void ghost(float x,float y,float radius,Pixel hue,float amp,bool rim=false){
 auto &p=level[0];
 int xs=max(0,int((x-radius*1.35f)*H+W*.5f)),xe=min(W,int((x+radius*1.35f)*H+W*.5f+1));
 int ys=max(0,int((y-radius*1.35f)*H+H*.5f)),ye=min(H,int((y+radius*1.35f)*H+H*.5f+1));
 for(int j=ys;j<ye;j++)for(int i=xs;i<xe;i++){
  auto &b=focus[j*W+i];
  float u=abs(b.x-x)/radius,v=abs(b.y-y)/radius;
  float d=.63f*sqrtf(u*u+v*v)+.37f*max(v,u*.866f+v*.5f);
  float w=rim?(.76f*att((d-.93f)*(d-.93f)*144.f)+.17f*(1-ss(.67,1,d))):1-ss(.31f,1.19f,d);
  expose(p.px(i,j),hue,w*amp);
 }
}
float window(float a,float b,float c,float t){return ss(a,b,t)*(1-ss(b,c,t));}
void process(int frame,float sx,float sy,float vis,float power){
 const float t=frame/24.f;
 const float flare=vis*(window(1,9,16,t)*.77f+window(17,20,24,t)*.64f+window(38,41,46,t)*.97f+window(48,52,55,t)*.81f+window(57,61,67,t)*.6f+window(81,85,91,t)+window(91,94,101,t)*.69f+window(111,116,120,t)*.5f);
 sx=(sx-.5f)*W/H;sy-=.5f;
 for(int i=0;i<N;i++){
  auto q=raw+3*i;
  Pixel src={float(q[0]),float(q[1]),float(q[2]),0};
  src*=1.f/255.f;
  float v=.23f*src[0]+.67f*src[1]+.1f*src[2];
  Pixel lin=src*src;
  lin[3]=ss(.63f,1.f,v);
  level[0].buf[i]=lin;
 }
 for(int j=1;j<L;j++)reduce(level[j-1],level[j]);
 for(int y=0;y<H;y++){
  float dy=(y+.5f-H*.5f)/H-sy;
  float streak=.78f*att(120000.f*dy*dy)+.48f*att(7305.f*dy*dy);
  for(int x=0;x<W;x++){
   const int i=y*W+x;
   auto &b=focus[i];
   Pixel color=b.l?level[b.l].sample(b.j,b.k):level[0].buf[i];
   if(b.blend>.0001f)color+=(level[b.l+1].sample(b.j*.5f,b.k*.5f)-color)*b.blend;
   Pixel soft=level[3].sample(x*.125f,y*.125f)*.33f+
     level[5].sample(x*.03125f,y*.03125f)*.42f+
     level[6].sample(x*.015625f,y*.015625f)*.25f;
   color+=power*(soft-color)*.112f;
   color=__builtin_ia32_sqrtps(color);
   expose(color,Pixel{1,.917f,.805f,1},power*(.18f*soft[3]+.108f*color[3]));
   if(vis>.0001f){
    float dx=b.x-sx,d2=dx*dx+dy*dy;
    float g=att(89*d2),wide=att(18*d2);
    float v=1-(1-.95f*g)*(1-.56f*wide)*(1-.137f*att(5*d2));
    expose(color,Pixel{1,.955f,.824f,1},v*vis);
    expose(color,Pixel{1,1,1,1},.87f*g*vis);
    if(flare>.01f){
     float line=(.83f*att(3*dx*dx)+.13f*att(1.6f*dx*dx))*streak*flare;
     expose(color,Pixel{.85f,.95f,1,1},line);
     float k=dy+.097f*dx;
     expose(color,Pixel{1,.8f,.55f,1},.28f*att(3900*k*k+7*dx*dx)*flare);
    }
   }
   level[0].buf[i]=color;
  }
 }
 if(flare>.01f){
   ghost(.58f*sx,.58f*sy,.061f,Pixel{1,.51f,.215f,1},.27f*flare);
   ghost(.33f*sx,.33f*sy,.018f,Pixel{.69f,.95f,1,1},.46f*flare);
   ghost(-.31f*sx,-.31f*sy,.034f,Pixel{.36f,1,.785f,1},.22f*flare);
   ghost(-.76f*sx,-.76f*sy,.086f,Pixel{.29f,.725f,1,1},.26f*flare,true);
   ghost(-.955f*sx,-.955f*sy,.029f,Pixel{.56f,.6f,1,1},.32f*flare);
   ghost(-1.27f*sx,-1.27f*sy,.166f,Pixel{1,.47f,.29f,1},.26f*flare,true);
   ghost(-1.295f*sx,-1.295f*sy,.167f,Pixel{.45f,.73f,1,1},.125f*flare,true);
 }
 for(int i=0;i<N;i++){
  auto c=level[0].buf[i];
  for(int j=0;j<3;j++)raw[i*3+j]=int(sat(c[j])*255+.5f);
 }
}
int main(int argc,char **argv){
 float power=argc>3?atof(argv[3]):1;
 setup(power);
 FILE *f=fopen(argv[1],"r");
 if(!f)return 1;
 int skip=argc>2?atoi(argv[2]):0;
 for(int i=0;;i++){
  float x,y,a;
  if(fscanf(f,"%f %f %f",&x,&y,&a)!=3)break;
  if(i<skip)continue;
  if(fread(raw,1,sizeof raw,stdin)!=sizeof raw)break;
  process(i,x,y,a,power);
  if(fwrite(raw,1,sizeof raw,stdout)!=sizeof raw)return 1;
 }
}
