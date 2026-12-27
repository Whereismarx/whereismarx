// concrete megastructure: boxes + one wall with a round void. modes: 0 path-traced rgb, 1 buffers for cel drawing
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
typedef struct{float x,y,z;}V;
static inline V v(float x,float y,float z){V r={x,y,z};return r;}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}static inline V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);}
static inline V had(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V nrm(V a){return mul(a,1/sqrtf(dot(a,a)));}
typedef struct{V lo,hi;int mat,g;}B; // mat 0 concrete,1 ground,2 lit window,3 dark window,4 smooth concrete
B b[14000];int nb=0,G=0,gi=100;
void box(float x0,float x1,float y0,float y1,float z0,float z1,int m){b[nb].lo=v(x0,y0,z0);b[nb].hi=v(x1,y1,z1);b[nb].mat=m;b[nb].g=G?G:gi++;nb++;}
// wall with round void
const float WZ0=430,WZ1=462,WX=74,OCX=0,OCR=24.f;float WY=372,OCY=312;
typedef struct{V lo,hi;int l,r,s,n;}N;N nd[30000];int nn=0;int ord[14000];
int cax;int cmp(const void*a,const void*c){B*p=&b[*(int*)a],*q=&b[*(int*)c];float x=((float*)&p->lo)[cax]+((float*)&p->hi)[cax],y=((float*)&q->lo)[cax]+((float*)&q->hi)[cax];return x<y?-1:x>y;}
int build(int s,int n){int id=nn++;V lo=v(1e9,1e9,1e9),hi=v(-1e9,-1e9,-1e9);for(int i=s;i<s+n;i++){B*q=&b[ord[i]];for(int k=0;k<3;k++){float*l=(float*)&lo,*h=(float*)&hi;l[k]=fminf(l[k],((float*)&q->lo)[k]);h[k]=fmaxf(h[k],((float*)&q->hi)[k]);}}
 nd[id].lo=lo;nd[id].hi=hi;nd[id].s=s;nd[id].n=n;nd[id].l=nd[id].r=-1;if(n<=3)return id;
 float dx=hi.x-lo.x,dy=hi.y-lo.y,dz=hi.z-lo.z;cax=dx>dy&&dx>dz?0:dy>dz?1:2;qsort(ord+s,n,sizeof(int),cmp);int l=build(s,n/2),r=build(s+n/2,n-n/2);nd[id].l=l;nd[id].r=r;nd[id].n=0;return id;}
static inline int slab(const V*lo,const V*hi,V o,V inv,float tmax,float*tn,int*ax){
 float t1=(lo->x-o.x)*inv.x,t2=(hi->x-o.x)*inv.x;float a=fminf(t1,t2),c=fmaxf(t1,t2);int k=0;
 t1=(lo->y-o.y)*inv.y;t2=(hi->y-o.y)*inv.y;float a2=fminf(t1,t2),c2=fmaxf(t1,t2);if(a2>a){a=a2;k=1;}if(c2<c)c=c2;
 t1=(lo->z-o.z)*inv.z;t2=(hi->z-o.z)*inv.z;a2=fminf(t1,t2);c2=fmaxf(t1,t2);if(a2>a){a=a2;k=2;}if(c2<c)c=c2;
 if(c<a||c<1e-3f||a>tmax)return 0;*tn=a;*ax=k;return 1;}
typedef struct{float t;V n;int mat,id;}H;
int hit(V o,V d,float tmax,H*h,int any){V inv=v(1/d.x,1/d.y,1/d.z);h->t=tmax;int f=0;int st[64],sp=0;st[sp++]=0;
 while(sp){N*q=&nd[st[--sp]];float tn;int ax;if(!slab(&q->lo,&q->hi,o,inv,h->t,&tn,&ax))continue;
  if(q->l>=0){st[sp++]=q->l;st[sp++]=q->r;continue;}
  for(int i=q->s;i<q->s+q->n;i++){B*c=&b[ord[i]];if(slab(&c->lo,&c->hi,o,inv,h->t,&tn,&ax)&&tn>1e-3f){h->t=tn;h->n=v(0,0,0);((float*)&h->n)[ax]=((float*)&d)[ax]>0?-1:1;h->mat=c->mat;h->id=c->g;f=1;if(any)return 1;}}}
 // ground
 if(d.y<0){float t=-o.y/d.y;if(t>1e-3f&&t<h->t){h->t=t;h->n=v(0,1,0);h->mat=1;h->id=1;f=1;if(any)return 1;}}
 // wall with the void
 V lo=v(-WX,0,WZ0),hi=v(WX,WY,WZ1);float tn;int ax;
 {float t1=(lo.x-o.x)*inv.x,t2=(hi.x-o.x)*inv.x;float a=fminf(t1,t2),c=fmaxf(t1,t2);int k=0;t1=(lo.y-o.y)*inv.y;t2=(hi.y-o.y)*inv.y;float a2=fminf(t1,t2);if(a2>a){a=a2;k=1;}c=fminf(c,fmaxf(t1,t2));t1=(lo.z-o.z)*inv.z;t2=(hi.z-o.z)*inv.z;a2=fminf(t1,t2);if(a2>a){a=a2;k=2;}c=fminf(c,fmaxf(t1,t2));
  if(c>=a&&c>1e-3f){ // entering solid or starting inside the void
   float te=a;V p=add(o,mul(d,fmaxf(te,0)));float rr=(p.x-OCX)*(p.x-OCX)+(p.y-OCY)*(p.y-OCY);
   if(te>1e-3f&&!(k==2&&rr<OCR*OCR)){if(te<h->t){h->t=te;h->n=v(0,0,0);((float*)&h->n)[k]=((float*)&d)[k]>0?-1:1;h->mat=0;h->id=0;f=1;if(any)return 1;}}
   else{float A=d.x*d.x+d.y*d.y,ox=o.x-OCX,oy=o.y-OCY,Bq=ox*d.x+oy*d.y,C=ox*ox+oy*oy-OCR*OCR,D=Bq*Bq-A*C;if(D>0&&A>1e-9f){float t=(-Bq+sqrtf(D))/A;if(t>1e-3f&&t<c&&t<h->t){V q=add(o,mul(d,t));if(q.z>=WZ0&&q.z<=WZ1){h->t=t;h->n=nrm(v(OCX-q.x,OCY-q.y,0));h->mat=0;h->id=9999;f=1;if(any)return 1;}}}}
  }}
 return f;}
// noise
static inline float hs(int x,int y,int z){unsigned n=x*374761393u+y*668265263u+z*2147483647u;n=(n^(n>>13))*1274126177u;return((n^(n>>16))&0xffffff)/16777215.f;}
float no(float x,float y,float z){int X=floorf(x),Y=floorf(y),Z=floorf(z);float f=x-X,g=y-Y;f=f*f*(3-2*f);g=g*g*(3-2*g);return (hs(X,Y,Z)*(1-f)+hs(X+1,Y,Z)*f)*(1-g)+(hs(X,Y+1,Z)*(1-f)+hs(X+1,Y+1,Z)*f)*g;}
float fbm(float x,float y,int z){float s=0,a=.5;for(int i=0;i<5;i++){s+=a*no(x,y,z+i);x*=2.03;y*=2.03;a*=.5;}return s;}
float conc(V p,V n,int id){float u,w;if(fabsf(n.y)>.7){u=p.x;w=p.z;}else if(fabsf(n.x)>.7){u=p.z;w=p.y;}else{u=p.x;w=p.y;}
 float a=.43f;a*=.80f+.42f*fbm(u*.035f,w*.035f,id*7);a*=.90f+.2f*fbm(u*.9f,w*.9f,3);
 if(fabsf(n.y)<.7f){float st=fbm(u*.55f,w*.018f,11+id);a*=1-.42f*fmaxf(0,st-.47f)*2.2f; // rain streaks
  float P=6.f,Q=3.f;int pu=floorf(u/P),pw=floorf(w/Q);a*=.93f+.14f*hs(pu,pw,id+40); // cast panel by panel
  float fu=u/P-pu,fw=w/Q-pw;float du=fminf(fu,1-fu)*P,dw=fminf(fw,1-fw)*Q;if(du<.07f||dw<.06f)a*=.62f;
  float bu=fmodf(fabsf(fu*P-P*.25f),P*.5f),bw=fabsf(fw*Q-Q*.5f);if(bu>P*.25f)bu=P*.5f-bu;if(bu*bu+bw*bw<.13f*.13f)a*=.35f;
  a*=.985f+.03f*hs(pu*31,(int)floorf(w/.25f),id);}
 return a;}
int night;V L,sunC;
V sky(V d){float h=fmaxf(0,d.y);if(night){float k=powf(1-h,3);V c=add(mul(v(.010f,.017f,.028f),1-k),mul(v(.045f,.070f,.098f),k));float m=fmaxf(0,dot(d,nrm(v(0,194,430))));return add(c,mul(v(.50f,.62f,.72f),1.7f*powf(m,260)));}
 float k=powf(1-h,2);return add(mul(v(.50f,.60f,.68f),1-k),mul(v(.86f,.89f,.90f),k));}
static inline float rf(unsigned*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return(*s&0xffffff)/16777216.f;}
V cosd(V n,unsigned*s){float a=6.2831853f*rf(s),r=rf(s),q=sqrtf(r);V t=fabsf(n.x)>.5f?v(0,1,0):v(1,0,0);V x=nrm(v(n.y*t.z-n.z*t.y,n.z*t.x-n.x*t.z,n.x*t.y-n.y*t.x));V y=v(n.y*x.z-n.z*x.y,n.z*x.x-n.x*x.z,n.x*x.y-n.y*x.x);return add(add(mul(x,q*cosf(a)),mul(y,q*sinf(a))),mul(n,sqrtf(1-r)));}
V fog(V c,V o,V d,float t){ // height fog, thicker near the ground
 float D=night?.0011f:.0013f,k=.016f;float y0=o.y,dy=d.y*k;float I=fabsf(dy)>1e-5f?(1-expf(-dy*t))/dy:t;float T=expf(-D*.35f*t-D*1.9f*expf(-y0*k)*I);
 V f=night?v(.022f,.036f,.052f):v(.80f,.83f,.85f);if(night){float m=fmaxf(0,dot(d,nrm(v(0,120,430))));f=add(f,mul(v(.12f,.158f,.19f),powf(m,16)));}
 return add(mul(c,T),mul(f,1-T));}
V trace(V o,V d,unsigned*s){V thr=v(1,1,1),out=v(0,0,0);
 for(int k=0;k<4;k++){H h;if(!hit(o,d,1e5,&h,0)){V c=sky(d);if(k==0)c=fog(c,o,d,3000);out=add(out,had(thr,c));break;}
  V p=add(o,mul(d,h.t));V e=v(0,0,0);if(h.mat==2)e=night?v(2.6f,1.45f,.55f):v(1.5f,1.0f,.55f);if(h.mat==5)e=night?v(.030f,.028f,.024f):v(.12f,.1f,.08f);
  float T=1;if(k==0){V z=fog(v(0,0,0),o,d,h.t),one=fog(v(1,1,1),o,d,h.t);T=one.x-z.x;out=add(out,z);thr=mul(thr,T);}
  if(k==0)out=add(out,had(thr,e));if(h.mat==2)break;
  V n=h.n;if(h.mat==1){ // wet floor
    float fr=.03f+.97f*powf(1-fabsf(d.y),5);float wet=fbm(p.x*.05f,p.z*.03f,77);wet=wet>.42f?1:wet/.42f;if(rf(s)<fr*.85f*wet){V r=v(d.x+(rf(s)-.5f)*.05f,fabsf(d.y)+(rf(s)-.5f)*.05f,d.z);if(r.y<.005f)r.y=.005f;d=nrm(r);o=add(p,mul(n,.01f));continue;}}
  float a=h.mat==1?.20f*(.7f+.6f*fbm(p.x*.1f,p.z*.05f,5)):h.mat==3?.03f:conc(p,n,h.id%97);
  thr=mul(thr,a);o=add(p,mul(n,.02f));
  V l=nrm(add(L,mul(v(rf(s)-.5f,rf(s)-.5f,rf(s)-.5f),night?.05f:.03f)));float nl=dot(n,l);if(nl>0){H q;if(!hit(o,l,1e5,&q,1))out=add(out,had(thr,mul(sunC,nl)));}
  d=cosd(n,s);}
 return out;}

#define NC 12
#define NR 21
const float CW=12.2f/NC, RH=1.16f, Y0=1.9f; // one cell of the hall
void tower(float x0,float x1,float h,float z0,float z1,int side,float step,int g){
 box(x0,x1,0,h,z0,z1,0);float xf=side>0?x0:x1;G=g;
 for(float z=z0+2;z<z1-1;z+=step)box(side>0?xf-1.6f:xf,side>0?xf:xf+1.6f,8,h-6,z,z+step*.3f,0);
 for(float y=12;y<h-6;y+=4.2f)box(side>0?xf-1.1f:xf,side>0?xf:xf+1.1f,y,y+.7f,z0+2,z1-2,0);G=0;}
const float EY=2.5f,EZ=50,FL=1100*80/130.f,CY=640+25*1100/130.f;
void scene(){
 // GATE: at 81.5, on a joint of the wall, the mass runs on across the canyon and over the other building: one great portal.
 // The far wall is then lower, so that a strip of sky stays open under it.
 int gate=getenv("GATE")&&atoi(getenv("GATE"));const float GY=81.5f;if(gate){WY=300;OCY=250;}
 // the mass: one blank face, standing on a solid foot at the left, floating over the hall of six naves
 box(-900,-13,27.5f,330,130,262,0);
 int BN=getenv("BAYS")?atoi(getenv("BAYS")):6;float XL=-13-1.8f-14*BN;
 box(-900,XL,0,27.5f,130,262,0); // the solid foot begins where the bays end
 {int plain=getenv("PLAIN")&&atoi(getenv("PLAIN"));if(!plain)box(-86,-58,139,240,112,130,0);}              // volume pushed out of the face
 box(-19.6f,-18.9f,27.5f,GY,129.2f,130,0);   // one thin blade, up to the same joint
 G=7;for(int k=0;k<15;k++){float y=33+k*3.1f;box(-16.2f,-15.65f,y,y+.85f,129.7f,130.02f,3);} // stair shaft: a column of slots
 G=0;
 box(-98.8f,-13,0,27.5f,139,262,6);
 for(int i=0;i<=BN;i++){float x=-13-1.8f-i*14.f;box(i==BN?x-.2f:x,x+1.8f,0,27.5f,132.5f,139,0);}
 // past the sixth bay the wall comes forward little by little, so that every bay shows as many panes
 for(int i=6;i<BN;i++){float x0=-13-(i+1)*14.f,x1=x0+12.2f,zb=132.5f+640.f/(-x1);G=20+i;box(x0,x1,0,27.5f,zb,140,6);
  for(int q=0;q<=NR;q++)box(x0,x1,Y0+q*RH-.19f,Y0+q*RH+.19f,zb-26.f/(-x1),zb,0);for(int c=0;c<=NC;c++)box(x0+c*CW-.17f,x0+c*CW+.17f,Y0,Y0+NR*RH,zb-26.f/(-x1),zb,0);
  box(x0,x1,0,Y0,zb-1,zb,0);box(x0,x1,Y0+NR*RH,27.5f,zb-.6f,zb,0);G=0;}
 for(int i=0;i<6;i++){float x0=-13-(i+1)*14.f,x1=x0+12.2f;G=20+i;
  for(int q=0;q<=NR;q++)box(x0,x1,Y0+q*RH-.19f,Y0+q*RH+.19f,138.65f,139,0);
  box(x0,x1,0,Y0,138.0f,139,0);box(x0,x1,Y0+NR*RH,27.5f,138.4f,139,0);
  for(int c=0;c<=NC;c++)box(x0+c*CW-.17f,x0+c*CW+.17f,Y0,Y0+NR*RH,138.65f,139,0);G=0;}
 G=8;for(float x=XL+.8f;x<-14;x+=2.33f)box(x,x+.5f,26.6f,27.5f,130.6f,138.5f,0);G=0;
 if(gate){G=100;box(-13.01f,700,GY,330,130,138,0);G=8;if(!(getenv("PLAIN")&&atoi(getenv("PLAIN"))))for(float x=-12.2f;x<120;x+=4.66f)box(x,x+.8f,GY-.9f,GY,130.6f,137.6f,0);G=0;}
 // canyon
 tower(-90,-19,760,275,330,-1,2.2f,30);tower(-120,-26,1200,345,415,-1,2.6f,31);
 box(17,700,22,700,150,250,0);box(30,700,0,22,175,250,0);for(int i=0;i<30;i++)box(17+i*16.f,19.0f+i*16.f,0,22,156,175,0);
 for(float x=22;x<520;x+=9)box(x,x+1.5f,34,700,144,150,0);
 G=9;for(float y=37;y<700;y+=3.4f)box(17,520,y,y+.55f,147.5f,150,0);for(float x=24.6f;x<520;x+=2.25f)box(x,x+.35f,34,700,148.2f,150,0);G=0;
 tower(20,130,800,262,325,1,2.2f,32);tower(27,150,1200,342,415,1,2.6f,33);
 box(-26,28,87,90,300,306,0);box(-19,22,107,108.8f,278,281,0);box(-30,30,43,45.5f,352,358,0);
 // far behind everything, taller still
 box(-60,-20,0,1400,900,960,0);box(-300,-90,0,900,1100,1200,0);box(34,200,0,760,1000,1060,0);
 // approach
 for(int i=0;i<9;i++)box(-9,9,0,.5f+i*.5f,400+i*3.f,430,4);
 box(-5.3f,-4.9f,0,.45f,51,400,4);box(4.9f,5.3f,0,.45f,51,400,4);
}
// visible part of every window, in picture units
void windows(){V o=v(0,EY,EZ);printf("[");int first=1;for(int i=0;i<6;i++){float x0=-13-(i+1)*14.f;for(int q=0;q<NR;q++)for(int c=0;c<NC;c++){float cx=x0+(c+.5f)*CW,cy=Y0+(q+.5f)*RH,lx=1e9,hx=-1e9,ly=1e9,hy=-1e9;
 for(int a=-20;a<=20;a++)for(int e=-20;e<=20;e++){V p=v(cx+a*.02f,cy+e*.025f,138.95f);V d=nrm(v(p.x,p.y-EY,p.z-EZ));H h;if(hit(o,d,1e5,&h,0)&&h.mat==6){lx=fminf(lx,p.x);hx=fmaxf(hx,p.x);ly=fminf(ly,p.y);hy=fmaxf(hy,p.y);}}
 if(hx-lx<.2f||hy-ly<.4f)continue;float k=FL/(139-EZ);printf("%s[%d,%.1f,%.1f,%.1f,%.1f]",first?"":",",5-i,870+lx*k,CY-(hy-EY)*k,(hx-lx)*k,(hy-ly)*k);first=0;}}printf("]");}
int main(int c,char**a){ // x0 y0 w h scale night spp | "win"
 scene();for(int i=0;i<nb;i++)ord[i]=i;build(0,nb);fprintf(stderr,"boxes %d\n",nb);if(c<3){windows();return 0;}
 float X0=atof(a[1]),YY=atof(a[2]),S=atof(a[5]);int W=atof(a[3])*S+.5,Ht=atof(a[4])*S+.5;night=atoi(a[6]);int spp=atoi(a[7]);
 L=night?nrm(v(-.62f,.80f,-.50f)):nrm(v(-.60f,.85f,-.62f));V o=v(0,EY,EZ);
 float*im=malloc((size_t)W*Ht*28); // group, normal, sun, z, mat, joint, occlusion
 #pragma omp parallel for schedule(dynamic,8)
 for(int y=0;y<Ht;y++)for(int x=0;x<W;x++){float*q=im+7*((size_t)y*W+x);memset(q,0,28);V d=nrm(v((X0+(x+.5f)/S-870)/FL,-(YY+(y+.5f)/S-CY)/FL,1));H h;q[0]=-1;q[3]=1e5;if(!hit(o,d,1e5,&h,0))continue;V p=add(o,mul(d,h.t));V n=h.n;q[0]=h.id;q[1]=fabsf(n.z)>.7f?1:n.y>.7f?2:n.y<-.7f?3:n.x>0?4:5;V p2=add(p,mul(n,.02f));H z;float nl=dot(n,L);q[2]=nl>.02f&&!hit(p2,L,1e5,&z,1);q[3]=p.z;q[4]=h.mat;
  if(h.mat==0&&fabsf(n.y)<.7f&&p.z<200){float u=fabsf(n.x)>.7f?p.z:p.x+13,w=p.y-27.5f;
   float P=4,Q=3,fu=u/P-floorf(u/P),fw=w/Q-floorf(w/Q);if(fminf(fu,1-fu)*P<.05f||fminf(fw,1-fw)*Q<.05f)q[5]=1;
   P=24;Q=18;fu=u/P-floorf(u/P);fw=w/Q-floorf(w/Q);if(fminf(fu,1-fu)*P<.075f||fminf(fw,1-fw)*Q<.075f)q[5]=2;}
  if(spp&&!q[2]&&p.z<153){unsigned s=x*7919u+y*104729u+1;for(int k=0;k<5;k++)rf(&s);int e=0;for(int k=0;k<spp;k++){V r=cosd(n,&s);if(!hit(p2,r,40,&z,1))e++;}q[6]=(float)e/spp;}else q[6]=1;}
 fwrite(im,28,(size_t)W*Ht,stdout);
}
