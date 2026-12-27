// g++ -O3 -fopenmp maker_bake.cpp -l:libwebp.so.7 -o bake
// Run in directory with "topo" and "poseN" emitted by maker_poses.py.
// Supersample orthographic frames and crop transparent margins per socket.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <cstring>
#include <cstdlib>
#include <string>
#include <vector>
using namespace std;
extern "C" size_t WebPEncodeRGBA(const unsigned char*,int,int,int,float,unsigned char**);
extern "C" void WebPFree(void*);
struct V{float x,y,z,nx,ny,nz;};
struct F{int a,b,c,m;};
struct M{float layer,r,g,b;};
struct P{float x,y,z,l,s;};
using Color=unsigned int;
const int SS=2,N=256*SS,MAX=80;
struct Tile{int x=0,y=0,w=0,h=0;vector<Color> pixels;};
Tile tile[MAX][168];
int nv,nf,nm;
vector<F> tri;
vector<M> mat;
vector<V> poses[21];
bool tower;
int steps,dirs,only=0;
void frame(int frameId){
 int d=frameId/steps,j=frameId%steps;
 float a=M_PI/2-d*2*M_PI/dirs, c=cos(a),s=sin(a);
 float cs=.682,sn=.731,scale=(tower?100:99)*SS;
 vector<P> p(nv);
 for(int i=0;i<nv;i++){
   auto v=poses[j][i];
   float x=c*v.x-s*v.y,y=s*v.x+c*v.y,z=v.z;
   if(!tower&&j>=17){x+=s*.50f;y-=c*.50f;}
   float r=(x+y)*.707107,h=(x-y)*.707107;
   float u=c*v.nx-s*v.ny,w=s*v.nx+c*v.ny,t=v.nz;
   float side=(u+w)*.707107,front=(u-w)*.707107;
   float eye=cs*front+sn*t;
   float light=.44f+.64f*max(0.f,-.18f*u-.56f*w+.81f*t)+.18f*max(0.f,u)+.26f*max(0.f,w);
   float highlight=pow(max(0.f,-.22f*side+.52f*front+.825f*t),25)*.42f+.13f*pow(max(0.f,1-abs(eye)),4);
   p[i]={N/2+r*scale,SS*157+(h*sn-z*cs)*scale,h*cs+z*sn,light,highlight};
 }
 vector<float> depth(N*N,-99),body;
 vector<Color> pixels(N*N);
 for(int id=0;id<MAX;id++){
   if(tower&&id>=10&&d!=4)continue;
   if(only&&id&&id<only)continue;
   if(!any_of(mat.begin(),mat.end(),[&](M m){return m.layer==id;}))continue;
   fill(depth.begin(),depth.end(),-99);
   fill(pixels.begin(),pixels.end(),0);
   int left=N,right=0,top=N,bottom=0;
   for(auto f:tri){
     M m=mat[f.m];if(m.layer!=id)continue;
     P A=p[f.a],B=p[f.b],C=p[f.c];
     int x0=max(0,(int)min({A.x,B.x,C.x})), x1=min(N-1,(int)max({A.x,B.x,C.x}));
     int y0=max(0,(int)min({A.y,B.y,C.y})), y1=min(N-1,(int)max({A.y,B.y,C.y}));
     float bx=B.x-A.x,by=B.y-A.y,cx=C.x-A.x,cy=C.y-A.y;
     float det=bx*cy-by*cx;if(abs(det)<1.e-7)continue;
     for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
       float X=x+.5f-A.x,Y=y+.5f-A.y,b=(X*cy-Y*cx)/det,u=(Y*bx-X*by)/det,a=1-b-u;
       if(a<0||b<0||u<0)continue;
       float z=a*A.z+b*B.z+u*C.z;int i=y*N+x;
       if(depth[i]>=z||(!tower&&id&&body[i]>z+.0001))continue;
       depth[i]=z;
       float light=a*A.l+b*B.l+u*C.l, shine=a*A.s+b*B.s+u*C.s;
       auto ch=[&](float k){return min(255,(int)(255*pow(max(.00001f,k*light+shine*(.24f+.76f*k)),.454545f)));};
       pixels[i]=ch(m.r)|(ch(m.g)<<8)|(ch(m.b)<<16)|0xff000000;
       left=min(left,x);right=max(right,x);top=min(top,y);bottom=max(bottom,y);
     }
   }
   if(!id)body=depth;
   if(left>right)continue;
   if(!left||!top||right==N-1||bottom==N-1)fprintf(stderr,"edge %d %d\n",id,frameId);
   Tile &t=tile[id][frameId];t.x=left/SS;t.y=top/SS;t.w=right/SS+1-t.x;t.h=bottom/SS+1-t.y;
   t.pixels.resize(t.w*t.h);
   for(int y=0;y<t.h;y++)for(int x=0;x<t.w;x++){
     int r=0,g=0,b=0,n=0;
     for(int j=0;j<SS;j++)for(int k=0;k<SS;k++){
       int i=((t.y+y)*SS+j)*N+(t.x+x)*SS+k;Color col=pixels[i];if(!col)continue;
       float ao=1;
       if(i>=8*N&&i<N*N-8*N)for(int ds:{5,-5,5*N,-5*N,7*N+6,-7*N+6,-7*N-6,7*N-6}){
         float dz=max(depth[i+ds],tower?-99.f:body[i+ds])-depth[i];
         if(dz>.036&&dz<.45)ao-=.046;
       }
       r+=(col&255)*ao;g+=((col>>8)&255)*ao;b+=((col>>16)&255)*ao;n++;
     }
     if(n)t.pixels[y*t.w+x]=r/n|((g/n)<<8)|((b/n)<<16)|(unsigned(255*n/(SS*SS))<<24);
   }
 }
}
int main(int argc,char**argv){
 if(argc>2)only=atoi(argv[2]);   // bake - 40: only parts 40 and up
 tower=argc==2;dirs=tower?16:8;steps=tower?1:21;
 FILE* f=fopen("topo","rb");fread(&nv,4,1,f);fread(&nf,4,1,f);fread(&nm,4,1,f);
 tri.resize(nf);mat.resize(nm);fread(tri.data(),sizeof(F),nf,f);fread(mat.data(),sizeof(M),nm,f);fclose(f);
 for(int j=0;j<steps;j++){poses[j].resize(nv);f=fopen(("pose"+to_string(j)).c_str(),"rb");fread(poses[j].data(),sizeof(V),nv,f);fclose(f);}
 #pragma omp parallel for num_threads(6)
 for(int i=0;i<dirs*steps;i++)frame(i);
 vector<vector<int>> sheets;for(int id=0;id<20||(tower&&id<MAX);id++)sheets.push_back({id});
 if(!tower){for(int id=20;id<30;id+=2)sheets.push_back({id,id+1});for(int id=30;id<33;id++)sheets.push_back({id,id+3,id+6});
  if(only)sheets.clear();for(int id=40;id<MAX;id++)sheets.push_back({id});}
 printf("{");bool first=true;
 for(auto &group:sheets){
   int W=1024,x=2,y=2,row=0,count=0;
   vector<Color> out;
   for(int id:group){
     if(!any_of(tile[id],tile[id]+dirs*steps,[](Tile&t){return t.w>0;}))continue;
     count++;printf("%s\"%d\":[",first?"":",",id);first=false;
     for(int i=0;i<dirs*steps;i++){
       Tile&t=tile[id][i];if(x+t.w+2>=W){x=2;y+=row+4;row=0;}
       row=max(row,t.h);out.resize(max(out.size(),(size_t)W*(y+row+2)));
       for(int j=0;j<t.h;j++)memcpy(&out[(y+j)*W+x],&t.pixels[j*t.w],4*t.w);
       printf("%s%d,%d,%d,%d,%d,%d",i?",":"",x,y,t.w,t.h,t.x-128,t.y-157);
       x+=t.w+4;
     }
     printf("]");
   }
   if(!count)continue;
   unsigned char* data=nullptr;size_t size=WebPEncodeRGBA((unsigned char*)out.data(),W,out.size()/W,4*W,91,&data);
   FILE *file=fopen(((tower?"forge_":"maker_")+to_string(group[0])+".webp").c_str(),"wb");
   fwrite(data,1,size,file);fclose(file);WebPFree(data);
 }
 puts("}");
}
