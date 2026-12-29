// Bake smooth, backlit cumulus clouds from a small 3D density field.
// Compile with g++ -O3 -fopenmp tools/clouds.cpp -o clouds. Outputs raw RGBA.
#include <cstdio>
#include <cmath>
#include <vector>
#include <random>
#include <algorithm>
using namespace std;
constexpr int W=720,H=408,Z=172;
float table[128*128*128];
float smooth(float a){return a*a*(3-2*a);}
float lerp(float a,float b,float t){return a+t*(b-a);}
float noise(float x,float y,float z){
 int i=floor(x),j=floor(y),k=floor(z);
 float u=smooth(x-i),v=smooth(y-j),w=smooth(z-k);
 auto val=[&](int a,int b,int c){return table[(a&127)+128*(b&127)+16384*(c&127)];};
 auto plane=[&](int c){return lerp(lerp(val(i,j,c),val(i+1,j,c),u),lerp(val(i,j+1,c),val(i+1,j+1,c),u),v);};
 return lerp(plane(k),plane(k+1),w);
}
float sat(float v){return min(1.f,max(0.f,v));}
struct Ball{float x,y,z,r;};
int main(){
 mt19937 gen(397);
 auto rnd=[&](){return float(gen())/float(gen.max());};
 for(auto &v:table)v=rnd()-.5f;
 vector<float> field(W*H*Z);
 vector<unsigned char> img(W*H*4);
 for(int n=0;n<5;n++){
 vector<Ball> balls;
 for(int i=0;i<31;i++){
    float x=(rnd()-.5f)*1.36f;
    float r=(.1f+rnd()*.16f)*(1.f-.8f*abs(x));
    float y=(.17f+rnd()*.24f)*(.83f-abs(x))-.14f;
    if(n==3)y*=.25f;
    balls.push_back({x,y,(rnd()-.5f)*.33f,r});
 }
 for(int i=0;i<55;i++){
    Ball p=balls[int(rnd()*30)];
    float a=6.28f*rnd();
    balls.push_back({p.x+.84f*p.r*cosf(a),p.y+.8f*p.r*sinf(a),p.z-.66f*p.r,.5f*p.r});
 }
 #pragma omp parallel for schedule(dynamic)
 for(int k=0;k<Z;k++)for(int j=0;j<H;j++)for(int i=0;i<W;i++){
    float x=(i-W*.5f)*2/W, y=(H*.5f-j)*2/W,z=(k-Z*.5f)*1.14f/Z;
    float d=-1;
    for(auto b:balls){
      float a=x-b.x,c=y-b.y,e=z-b.z;
      float v=b.r-sqrtf(a*a+c*c+e*e);
      float h=max(.038f-fabsf(d-v),0.f);
      d=max(d,v)+h*h/.152f;
    }
    if(d>-.115f){
      float f=0,amp=.13f;
      for(float q=10;q<680;q*=2.02f){f+=amp*noise(q*x+n*9,q*y+47,q*z+71);amp*=.53f;}
      d+=f-.03f;
    }
    field[i+W*(j+H*k)]=sat(d*25.f)*sat((.552f-abs(y))/.074f)*sat((.99f-abs(x))/.06f);
 }
 #pragma omp parallel for schedule(dynamic)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
    float T=1,R=0,G=0,B=0;
    for(int k=0;k<Z&&T>.0005f;k++){
      float d=field[i+W*(j+H*k)];
      if(!d)continue;
      float od=0;
      for(int l=1;l<88&&j>=l*3&&k+l<Z&&i+2*l<W;l++)od+=field[(i+2*l)+W*((j-l*3)+H*(k+l))];
      float light=.55f*expf(-od*.12f)+.45f*expf(-od*.035f);
      float a=T*(1-expf(-.59f*d));
      T-=a;
      float h=sat((float(j)/H-.12f)*1.27f);
      R+=(.59f-.34f*h+light*.83f)*a;
      G+=(.75f-.30f*h+light*.58f)*a;
      B+=(1.04f-.23f*h+light*.23f)*a;
    }
    int id=4*(i+W*j);
    img[id]=255*sat(R/(1.00001f-T));img[id+1]=255*sat(G/(1.00001f-T));img[id+2]=255*sat(B/(1.00001f-T));img[id+3]=255*(1-T);
 }
 fwrite(img.data(),1,img.size(),stdout);fflush(stdout);
 }
}
