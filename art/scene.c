// concretecore renders: boxes (BVH) + flared piers (marched) + ground. Writes E, albedo, spec/emission, normal, z as floats.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
typedef struct{float x,y,z;}V;
#define IN static inline
IN V v(float x,float y,float z){V r={x,y,z};return r;}
IN V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} IN V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
IN V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);} IN V had(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
IN float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} IN V nrm(V a){return mul(a,1/sqrtf(dot(a,a)));}
IN float cl(float x,float a,float b){return x<a?a:x>b?b:x;} IN float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
IN float mix(float a,float b,float t){return a+(b-a)*t;} IN V mixv(V a,V b,float t){return add(mul(a,1-t),mul(b,t));}
IN unsigned hh(int x,int y,int z){unsigned n=x*374761393u+y*668265263u+z*2246822519u;n=(n^(n>>13))*1274126177u;n^=n>>16;n*=2654435761u;return n^(n>>15);}
IN float hs(int x,int y,int z){return(hh(x,y,z)&0xffffff)/16777216.f;}
IN float rf(unsigned*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return(*s&0xffffff)/16777216.f;}
float no(float x,float y,int z){int X=floorf(x),Y=floorf(y);float f=x-X,g=y-Y;f=f*f*(3-2*f);g=g*g*(3-2*g);return mix(mix(hs(X,Y,z),hs(X+1,Y,z),f),mix(hs(X,Y+1,z),hs(X+1,Y+1,z),f),g);}
float fbm(float x,float y,int z,int o){float s=0,a=.5f,t=0;for(int i=0;i<o;i++){s+=a*no(x,y,z+i*17);t+=a;x=x*2.03f+3.1f;y=y*2.03f+1.7f;a*=.5f;}return s/t;}
int SC=1,NIGHT,TALL=0;float SX=-34; unsigned SEED=5; float R(){return rf(&SEED);}
/* ---- boxes ---- mat: 0 concrete, 1 ground, 2 light, 3 blank concrete (no openings), 4 water */
typedef struct{V lo,hi;int mat,id;}B;B b[60000];int nb=0,ID=1;
void box(float x0,float x1,float y0,float y1,float z0,float z1,int m){B q={{x0,y0,z0},{x1,y1,z1},m,ID};b[nb++]=q;}
typedef struct{V lo,hi;int l,r,s,n;}N;N nd[130000];int nn=0,ord[60000],cax;
int cmp(const void*a,const void*c){B*p=&b[*(int*)a],*q=&b[*(int*)c];float x=((float*)&p->lo)[cax]+((float*)&p->hi)[cax],y=((float*)&q->lo)[cax]+((float*)&q->hi)[cax];return x<y?-1:x>y;}
int build(int s,int n){int id=nn++;V lo=v(1e9,1e9,1e9),hi=v(-1e9,-1e9,-1e9);for(int i=s;i<s+n;i++){B*q=&b[ord[i]];for(int k=0;k<3;k++){float*l=(float*)&lo,*h=(float*)&hi;l[k]=fminf(l[k],((float*)&q->lo)[k]);h[k]=fmaxf(h[k],((float*)&q->hi)[k]);}}
 N t={lo,hi,-1,-1,s,n};nd[id]=t;if(n<=3)return id;float dx=hi.x-lo.x,dy=hi.y-lo.y,dz=hi.z-lo.z;cax=dx>dy&&dx>dz?0:dy>dz?1:2;qsort(ord+s,n,sizeof(int),cmp);int l=build(s,n/2),r=build(s+n/2,n-n/2);nd[id].l=l;nd[id].r=r;return id;}
IN int slab(const V*lo,const V*hi,V o,V iv,float tm,float*tn,int*ax){float t1=(lo->x-o.x)*iv.x,t2=(hi->x-o.x)*iv.x,a=fminf(t1,t2),c=fmaxf(t1,t2);int k=0;
 t1=(lo->y-o.y)*iv.y;t2=(hi->y-o.y)*iv.y;float a2=fminf(t1,t2);if(a2>a){a=a2;k=1;}c=fminf(c,fmaxf(t1,t2));t1=(lo->z-o.z)*iv.z;t2=(hi->z-o.z)*iv.z;a2=fminf(t1,t2);if(a2>a){a=a2;k=2;}c=fminf(c,fmaxf(t1,t2));
 if(c<a||c<1e-3f||a>tm)return 0;*tn=a;*ax=k;return 1;}
/* ---- flared piers ---- */
typedef struct{float cx,ax,fx,hx,z0,z1,fz;int id;float ny0,ny1,nx0,nx1,nd;}P;P pr[16];int np=0; // half width ax + fx*exp(-y/hx); front z0 - fz*exp
/* ---- the hanging slabs on the near pier: how far its face stands out at x,y. Their feet are cut on one slope, above
   the words on the page; every third stands flat and far out, the others lean away from the light ---- */
const float RM=9; // the furthest any slab comes out
float slabs(float x,float y){
 float p=TALL?19.5f:17,x0=TALL?-19:-39;int i=floorf((x0-x)/p);if(i<0||y<(TALL?120:78))return 0;float f=x0-x-i*p; // f 0..p from the right edge
 float a=14*.0174533f,l=-((x-(TALL?-20:-40))*-sinf(a)+(y-(TALL?176:150))*cosf(a))+(hs(i,1,500)-.5f)*7,w,out;
 if(i%3==1){w=p*(.80f-.22f*hs(i,2,501));out=5.0f+3.6f*hs(i,3,502);}else{w=p*(.90f-.10f*hs(i,2,501));out=1.5f+.25f*f;}
 return out*ss(.30f,-.30f,fmaxf(fmaxf(-f,f-w),l));}
IN float pd(const P*p,V q){float e=expf(-q.y/p->hx),e2=expf(-q.y/(p->hx*3.2f));float w=p->ax+p->fx*(.72f*e+.28f*e2);float dx=fabsf(q.x-p->cx)-w;float zf=p->z0-p->fz*e;float fr=zf-q.z;if(p->id==11&&q.y>70){if(fr>RM+.6f)fr-=RM;else{fr-=slabs(q.x,q.y);if(fr>.05f)fr=fmaxf(fr*.32f,.05f);}}float dz=fmaxf(fr,q.z-p->z1);float d=fmaxf(dx,dz);
 if(p->nd>0){float n=fmaxf(fmaxf(fmaxf(p->nx0-q.x,q.x-p->nx1),fmaxf(p->ny0-q.y,q.y-p->ny1)),q.z-(p->z0+p->nd));d=fmaxf(d,-n);}return d;}
/* ---- ground ---- */
float gh(float x,float z){if(SC==0)return 0;float a=20*(fbm(x*.0085f+3,z*.0075f+9,60,3)-.5f)*ss(20,140,z)+22*(fbm(x*.004f,z*.004f+2,61,2)-.5f);a+=.6f*(fbm(x*.09f,z*.09f,62,3)-.5f);
 a*=1-.72f*ss(170,245,z);a=a<-1.2f?-1.2f+.12f*(a+1.2f):a;{float r=x-(14+17*sinf(z*.021f+1.2f)+.03f*z);a-=(a+4.2f)*expf(-r*r/(20+z*.10f))*ss(60,100,z);}return a;}
const float WL=-2.6f;
typedef struct{float t;V n;int mat,id;}H;
int hit(V o,V d,float tm,H*h,int any){V iv=v(1/d.x,1/d.y,1/d.z);h->t=tm;int f=0;
 if(nb){int st[64],sp=0;st[sp++]=0;while(sp){N*q=&nd[st[--sp]];float tn;int ax;if(!slab(&q->lo,&q->hi,o,iv,h->t,&tn,&ax))continue;if(q->l>=0){st[sp++]=q->l;st[sp++]=q->r;continue;}
  for(int i=q->s;i<q->s+q->n;i++){B*c=&b[ord[i]];if(slab(&c->lo,&c->hi,o,iv,h->t,&tn,&ax)&&tn>1e-3f){h->t=tn;h->n=v(0,0,0);((float*)&h->n)[ax]=((float*)&d)[ax]>0?-1:1;h->mat=c->mat;h->id=c->id;f=1;if(any)return 1;}}}}
 for(int i=0;i<np;i++){P*p=&pr[i];float W=p->ax+p->fx;V lo=v(p->cx-W,-20,p->z0-p->fz-(p->id==11?RM+.5f:0)),hi=v(p->cx+W,4000,p->z1);float tn;int ax;if(!slab(&lo,&hi,o,iv,h->t,&tn,&ax))continue;float t=fmaxf(tn,0);
  for(int k=0;k<1800&&t<h->t;k++){V q=add(o,mul(d,t));if(q.y<-20||q.y>4000||q.z>p->z1+1||fabsf(q.x-p->cx)>W+1){if(k>0&&t>tn+2)break;}float e=pd(p,q);if(e<.012f+t*2e-5f){if(t<.05f&&k<2){t+=.05f;continue;}h->t=t;const float s=.05f;V n=v(pd(p,v(q.x+s,q.y,q.z))-pd(p,v(q.x-s,q.y,q.z)),pd(p,v(q.x,q.y+s,q.z))-pd(p,v(q.x,q.y-s,q.z)),pd(p,v(q.x,q.y,q.z+s))-pd(p,v(q.x,q.y,q.z-s)));h->n=nrm(n);h->mat=0;h->id=p->id;f=1;if(any)return 1;break;}t+=fmaxf(e*.8f,.02f);}}
 if(SC==0){if(d.y<0){float t=-o.y/d.y;if(t>1e-3f&&t<h->t){h->t=t;h->n=v(0,1,0);h->mat=1;h->id=0;f=1;if(any)return 1;}}}
 else{float t=.05f,pt=0,pdif=1;for(int k=0;k<220&&t<h->t&&t<1600;k++){V q=add(o,mul(d,t));if(q.y>22&&d.y>=0)break;float g=q.y-gh(q.x,q.z);if(g<0){if(k==0)break;float a=pt,c=t;for(int j=0;j<7;j++){float m=.5f*(a+c);V u=add(o,mul(d,m));if(u.y-gh(u.x,u.z)<0)c=m;else a=m;}q=add(o,mul(d,c));h->t=c;float s=.25f+c*.0015f;h->n=nrm(v(gh(q.x-s,q.z)-gh(q.x+s,q.z),2*s,gh(q.x,q.z-s)-gh(q.x,q.z+s)));h->mat=1;h->id=0;f=1;if(any)return 1;break;}pt=t;t+=fmaxf(g*.55f,.03f+t*.004f);}
  if(d.y<0){float t=(WL-o.y)/d.y;if(t>1e-3f&&t<h->t){h->t=t;h->n=v(0,1,0);h->mat=4;h->id=0;f=1;if(any)return 1;}}}
 return f;}
/* ---- cast concrete: boards, panels, pours, rain ---- */
V conc(V p,V*n,int id,int blank,float*em){float u,w;int side=0;if(fabsf(n->y)>.75f){u=p.x;w=p.z;side=2;}else if(fabsf(n->x)>fabsf(n->z)){u=p.z;w=p.y;side=1;}else{u=p.x;w=p.y;}
 float a=.40f;a*=mix(.70f,1.28f,fbm(u*.012f,w*.016f,id*3,4));a*=mix(.86f,1.14f,fbm(u*.21f,w*.21f,9+id,4));
 // cast in tall lifts: columns of unequal width, each with its own joints
 float Pw=8.5f;int pu=floorf(u/Pw);float e0=pu*Pw+(hs(pu,0,id+40)-.5f)*Pw*.7f,e1=(pu+1)*Pw+(hs(pu+1,0,id+40)-.5f)*Pw*.7f;if(u<e0){pu--;e1=e0;e0=pu*Pw+(hs(pu,0,id+40)-.5f)*Pw*.7f;}else if(u>=e1){pu++;e0=e1;e1=(pu+1)*Pw+(hs(pu+1,0,id+40)-.5f)*Pw*.7f;}
 float Ph=13+20*hs(pu,3,id+41),of=Ph*hs(pu,4,id+42);int pw=floorf((w+of)/Ph);float fu=u-e0,fw=w+of-pw*Ph;
 {float k=(id==77||id==11)?.26f:blank?.5f:1;a*=1-.20f*k+.40f*k*hs(pu,pw,id+43);a*=.93f+.14f*hs(pu,7,id+44);}
 float du=fminf(fu,e1-u),dw=fminf(fw,Ph-fw);if(du<.15f)a*=.60f;if(dw<.13f)a*=.70f;
 if(!NIGHT)a*=id==11?1.52f:id==15?1.25f:1;int bd=floorf(u/1.05f);a*=.94f+.12f*hs(bd,pw,id+70);
 if(side<2){float st=fbm(u*.40f,w*.009f,21+id,4);a*=1-((id==77||id==11)?.36f:.62f)*ss(.50f,.78f,st);float wt=fbm(u*.9f,w*.02f,33+id,3);a*=1+.25f*ss(.60f,.8f,wt); // black rain, white lime
  a*=1-.38f*ss(.55f,1,fw/Ph)*ss(.35f,.7f,no(u*1.1f,pw*3.1f,id+8));} // drips under each joint
 // every board and panel stands a little out of true, which is what raking light finds
 float tx=(hs(pu,pw,id+91)-.5f)*.10f+(hs(bd,pw,id+92)-.5f)*.12f+(fbm(u*.7f,w*.7f,93,3)-.5f)*.35f,ty=(hs(pu,pw,id+94)-.5f)*.08f+(fbm(u*.7f+9,w*.7f,95,3)-.5f)*.30f;
 if(side==0){n->x+=tx;n->y+=ty;}else if(side==1){n->z+=tx;n->y+=ty;}else{n->x+=tx;n->z+=ty;}*n=nrm(*n);
 *em=0;
 if(!blank&&side==0){float cu=3.0f,cw=4.4f;int xu=floorf(u/cu),xw=floorf(w/cw);float ex=u-xu*cu,ey=w-xw*cw;float dens=.03f+.30f*ss(.45f,.66f,fbm(xu*.11f,xw*.09f,id+120,3));
  if(hs(xu,xw,id+130)<dens){float ww=.35f+.5f*hs(xu,xw,id+131),wh=.7f+1.3f*hs(xu,xw,id+132);if(fabsf(ex-1.5f)<ww&&fabsf(ey-2.2f)<wh){a*=.16f;if(id<600&&hs(xu,xw,id+133)<.10f)*em=.35f+.65f*hs(xu,xw,id+134);}}}
 return mul(v(.985f,1.0f,1.0f),a);}
V L,sunC,skyT,skyH;float sunR;
V DE;float dx0,dx1,dy0,dy1,dz;int door=0;
V sky(V d){float h=cl(d.y,0,1);float k=powf(1-h,3.2f);V c=mixv(skyT,skyH,k);
 if(SC==1){float c1=fbm(d.x/(h+.25f)*2.6f+4,d.z/(h+.25f)*1.4f,200,5);float cc=ss(.50f,.74f,c1)*ss(0,.06f,h);c=mixv(c,NIGHT?v(.075f,.105f,.135f):v(1.15f,1.04f,.92f),cc*.75f);}if(!NIGHT){float g=fmaxf(0,dot(d,L));c=add(c,mul(v(1.05f,.76f,.40f),.45f*powf(g,18)+.10f*powf(g,5)));}return c;}
IN V cosd(V n,unsigned*s){float a=6.2831853f*rf(s),r=rf(s),q=sqrtf(r);V t=fabsf(n.x)>.5f?v(0,1,0):v(1,0,0);V x=nrm(v(n.y*t.z-n.z*t.y,n.z*t.x-n.x*t.z,n.x*t.y-n.y*t.x));V y=v(n.y*x.z-n.z*x.y,n.z*x.x-n.x*x.z,n.x*x.y-n.y*x.x);return nrm(add(add(mul(x,q*cosf(a)),mul(y,q*sinf(a))),mul(n,sqrtf(1-r))));}
V galb(V p){if(SC==0){float a=.17f*mix(.6f,1.35f,fbm(p.x*.05f,p.z*.03f,5,4));return v(a,a*1.02f,a*1.04f);}
 float g=fbm(p.x*.06f,p.z*.05f,70,4),f=fbm(p.x*2.6f,p.z*.62f,71,4),t=no(p.x*7.f,p.z*1.1f,74);V c=mixv(v(.055f,.095f,.035f),v(.135f,.165f,.060f),g);c=mul(c,.42f+.85f*ss(.25f,.8f,f)+.42f*t*t);if(NIGHT){float g0=(c.x+c.y+c.z)/3*.62f;c=mixv(mul(c,.62f),v(g0*.96f,g0*1.02f,g0*1.02f),.72f);}float dirt=ss(.62f,.78f,fbm(p.x*.03f+7,p.z*.022f,72,4));return mixv(c,v(.12f,.105f,.08f),dirt*.6f);}
V emis(V p){return DE;}
V direct(V p,V n,unsigned*s){V out=v(0,0,0);V l=nrm(add(L,mul(v(rf(s)-.5f,rf(s)-.5f,rf(s)-.5f),sunR)));float nl=dot(n,l);H q;if(nl>0&&!hit(p,l,1e5,&q,1))out=mul(sunC,nl);
 if(door){V t=v(mix(dx0,dx1,rf(s)),mix(dy0,dy1,rf(s)),dz);V d=sub(t,p);float D2=dot(d,d),D=sqrtf(D2);d=mul(d,1/D);float c=dot(n,d);if(c>0&&d.z>0&&!hit(p,d,D-.05f,&q,1)){float w=c*d.z*(dx1-dx0)*(dy1-dy0)/(D2+30)/3.14159f;out=add(out,mul(DE,w>.5f?.5f:w));}}
 return out;}
V albedo(V p,V*n,H*h,float*em){*em=0;if(h->mat==1)return galb(p);if(h->mat==4)return v(.02f,.025f,.028f);return conc(p,n,h->id,h->mat==3||h->id==11||h->id==15,em);}
V EMC;
V light(V p,V n,unsigned*s,int depth){ // irradiance/pi
 V thr=v(1,1,1),out=v(0,0,0);for(int k=0;;k++){out=add(out,had(thr,direct(p,n,s)));V d=cosd(n,s);H h;if(!hit(p,d,1e5,&h,0)){V K=sky(d);float g=fmaxf(0,dot(d,v(-.80f,.44f,-.41f)));g*=g;g*=g;K=mul(K,NIGHT?.10f+12.6f*g*g:.22f+8.8f*g*g); // the sky is brightest high on the left, behind the viewer: this is what models the shaded wall
   out=add(out,had(thr,K));break;}if(h.mat==2)break;if(k>=depth){break;}
  V q=add(p,mul(d,h.t)),m=h.n;float e;V a=albedo(q,&m,&h,&e);thr=had(thr,a);p=add(q,mul(h.n,.05f));n=m;}
 return out;}
V EYE;
/* ---- the places ---- */
void book(float x,float w,float y,float h,float z,float dep){ID++;box(x,x+w,y,y+h,z,z+dep,0);int c=1+(int)(R()*4);float r0=.1f+.1f*R();
 if(R()<.75f)for(int i=0;i<c;i++){float yy=y+h*(r0+(.86f-r0)*i/(c>1?c-1:1));box(x+.12f,x+w-.12f,yy,yy+h*.012f+.5f,z-.55f,z,3);}
 if(w>3&&R()<.55f){float yy=y+h*(.55f+.2f*R());float g=w*.2f;box(x+g,x+w-g,yy,yy+h*.10f,z-.35f,z,3);}
 if(w>4&&R()<.5f){int k=2+(int)(R()*3);for(int i=1;i<k;i++)box(x+w*i/k-.12f,x+w*i/k+.12f,y+h*.12f,y+h*.9f,z-.3f,z,3);}}
void shelf(float x0,float x1,float y,float H0,float z,float gx0,float gx1){float x=x0;while(x<x1-1.2f){ // a gap may be kept free
  float w=1.5f+R()*R()*6.2f;if(R()<.06f){x+=1.5f+R()*4;continue;}if(x+w>x1)w=x1-x;if(w<.9f)break;
  if(gx1>gx0&&x<gx1&&x+w>gx0){if(gx0-x>1.2f){w=gx0-x;}else{x=gx1;continue;}}
  float h=H0*(.60f+.36f*R());if(R()<.14f)h*=.72f;book(x,w-.14f,y,h,z+R()*7.f,30);x+=w;}}
void pier(float cx,float ax,float fx,float hx,float z0,float z1,float fz,int id){P p={cx,ax,fx,hx,z0,z1,fz,id,0,0,0,0,0};pr[np++]=p;}
void sceneB(){ // the drawing for wide windows, and the one for phones: there the near face takes most of the width and the opening is a slit
 if(!TALL){SX=-34;pier(-233,196,42,62,262,372,20,11);pier(-228,196,62,110,520,640,0,12);pier(-186,196,64,170,840,1000,0,13);pier(259,196,26,80,330,372,0,15);}
 else{SX=-20.5f;pier(-212,196,26,62,262,470,16,11);pier(-196,196,30,110,520,640,0,12);pier(-160,196,34,170,840,1000,0,13);pier(258,196,26,80,330,372,0,15);}
 pr[0].nd=15;pr[0].ny0=3;pr[0].ny1=28.5f;pr[0].nx0=-420;pr[0].nx1=SX+1.7f; // the shelf, let into its foot: six bays and on
 for(int i=0;i<19;i++){float x=SX-i*18.f;ID=600+i;box(x-1.f,x+1.f,3,28.5f,263,280,3);if(i<18)shelf(x-18+1.f,x-1.f,3,25,265.5f,1,0);}
}
int main(int c,char**a){ // scene night W H scale spp out
 TALL=atoi(a[1]);NIGHT=atoi(a[2]);int W0=atoi(a[3]),H0=atoi(a[4]);float S=atof(a[5]);int spp=atoi(a[6]);int W=W0*S,Hh=H0*S;
 float cx=atof(a[8]),cy=atof(a[9]),F=atof(a[10]);EYE=v(0,atof(a[11]),0);
 sceneB();for(int i=0;i<nb;i++)ord[i]=i;build(0,nb);fprintf(stderr,"boxes %d\n",nb);
 if(NIGHT){skyT=v(.020f,.034f,.052f);skyH=v(.060f,.098f,.132f);if(SC==0){L=nrm(v(-.60f,.46f,-.50f));sunC=v(.32f,.46f,.60f);}else{L=nrm(v(.30f,.40f,.86f));sunC=v(1.9f,2.5f,2.95f);}sunR=.05f;DE=v(30,16.5f,6.6f);EMC=v(.20f,.27f,.30f);}
 else{skyT=v(.32f,.47f,.66f);skyH=v(.66f,.77f,.88f);if(SC==0){L=nrm(v(-.62f,.50f,-.46f));sunC=v(1.9f,1.70f,1.42f);}else{L=nrm(v(.30f,.40f,.86f));sunC=v(8.6f,6.8f,4.4f);}sunR=.03f;DE=v(22,14.5f,7.5f);EMC=v(.35f,.33f,.28f);}
 size_t n=(size_t)W*Hh;float*o=calloc(n*13,4);float*vi=calloc(n,4);
 #pragma omp parallel for schedule(dynamic,4)
 for(int y=0;y<Hh;y++)for(int x=0;x<W;x++){float*q=o+13*((size_t)y*W+x);unsigned s=hh(x,y,7)|1;V d=nrm(v(((x+.5f)/S-cx)/F,-((y+.5f)/S-cy)/F,1));H h;if(!hit(EYE,d,1e5,&h,0)){V k=sky(d);if(!NIGHT)k=had(k,v(.40f,.53f,.68f));q[6]=k.x;q[7]=k.y;q[8]=k.z;q[12]=1e5;if(!NIGHT){float a=0;const int K=14;for(int i=0;i<K;i++){float t=6+694*(i+rf(&s))/K;V u=add(EYE,mul(d,t));H g;if(!hit(u,L,1e5,&g,1))a+=expf(-t*.0034f);}vi[(size_t)y*W+x]=a/K*694;}continue;}
  V p=add(EYE,mul(d,h.t));q[12]=h.t;if(!NIGHT){float T=fminf(h.t,700),a=0;const int K=14;for(int k=0;k<K;k++){float t=(k+rf(&s))/K;t=6+(T-6)*t;V u=add(EYE,mul(d,t));H g;if(!hit(u,L,1e5,&g,1))a+=expf(-t*.0034f);}vi[(size_t)y*W+x]=a/K*(T-6);}if(h.mat==2){float f=mix(.78f,.30f,cl(p.y/58,0,1))*(.86f+.28f*fbm(p.x*.5f,p.y*.05f,300,3));q[6]=DE.x*f*.12f;q[7]=DE.y*f*.12f;q[8]=DE.z*f*.12f;q[9]=0;q[11]=-1;continue;}
  V m=h.n;float em;V al=albedo(p,&m,&h,&em);V po=add(p,mul(h.n,.03f+h.t*1e-4f));q[9]=h.n.x;q[10]=h.n.y;q[11]=h.n.z;q[3]=al.x;q[4]=al.y;q[5]=al.z;
  if(h.mat==1)m=nrm(add(m,v(0,0,.12f)));
  V E=v(0,0,0);for(int k=0;k<spp;k++)E=add(E,light(po,m,&s,2));E=mul(E,1.f/spp);if(SC==1&&h.id>=600&&p.x<SX+2&&p.z<300&&p.y>2&&p.y<30){float k=(p.y-2)/27;k=.12f+.88f*k*k;E=add(E,mul(NIGHT?v(.47f,.40f,.31f):v(.55f,.46f,.36f),k*(NIGHT?.55f:.5f)));}q[0]=E.x;q[1]=E.y;q[2]=E.z;
  V sp=mul(EMC,em);
  if(h.mat==4||(h.mat==1&&SC==0)){float wet=h.mat==4?1:ss(.34f,.60f,fbm(p.x*.030f,p.z*.016f,77,4));float fr=.025f+.975f*powf(1-fabsf(d.y),5);float rg=h.mat==4?.006f:mix(.05f,.010f,wet);V r3=v(0,0,0);int K=spp;
   for(int k=0;k<K;k++){V r=v(d.x+(rf(&s)-.5f)*rg*.7f,-d.y+(rf(&s)+rf(&s)-1)*rg*1.6f+(fbm(p.x*.6f,p.z*.35f,79,2)-.5f)*.010f,d.z);if(r.y<.002f)r.y=.002f;r=nrm(r);H g;V c2;if(!hit(po,r,1e5,&g,0))c2=sky(r);else if(g.mat==2)c2=mul(DE,.12f);else{V z=add(po,mul(r,g.t)),mm=g.n;float e2;V a2=albedo(z,&mm,&g,&e2);c2=add(had(a2,light(add(z,mul(g.n,.06f)),mm,&s,0)),mul(EMC,e2));}r3=add(r3,c2);}
   sp=add(sp,mul(r3,fr*mix(.35f,1,wet)/K));if(h.mat==1){q[3]*=mix(1,.55f,wet);q[4]*=mix(1,.55f,wet);q[5]*=mix(1,.55f,wet);}}
  q[6]=sp.x;q[7]=sp.y;q[8]=sp.z;}
 // a single stray pixel is held to the range of its neighbours
 {float*l=malloc(n*4);for(size_t i=0;i<n;i++)l[i]=o[13*i]+o[13*i+1]+o[13*i+2];
 #pragma omp parallel for
 for(int y=1;y<Hh-1;y++)for(int x=1;x<W-1;x++){size_t i=(size_t)y*W+x;float*q=o+13*i;float lo=1e9,hi=0;for(int j=-1;j<2;j++)for(int k=-1;k<2;k++)if(j||k){size_t m=i+j*W+k;float*r=o+13*m;if(q[9]*r[9]+q[10]*r[10]+q[11]*r[11]<.9f)continue;lo=fminf(lo,l[m]);hi=fmaxf(hi,l[m]);}
  if(hi>0&&l[i]<lo){size_t b0=i;float bd=1e9;for(int j=-1;j<2;j++)for(int k=-1;k<2;k++){size_t m=i+j*W+k;if((j||k)&&fabsf(l[m]-lo)<bd){bd=fabsf(l[m]-lo);b0=m;}}for(int c=0;c<3;c++)o[13*i+c]=o[13*b0+c];}else if(hi>0&&l[i]>hi*1.5f)for(int c=0;c<3;c++)o[13*i+c]*=hi*1.5f/l[i];}free(l);}
 // a-trous smoothing of the light alone, along surfaces
 float*E=malloc(n*12),*T2=malloc(n*12);for(size_t i=0;i<n;i++)memcpy(E+3*i,o+13*i,12);const float kw[3]={.375f,.25f,.0625f};
 for(int it=0;it<4;it++){int st=1<<it;
  #pragma omp parallel for
  for(int y=0;y<Hh;y++)for(int x=0;x<W;x++){size_t i=(size_t)y*W+x;float*q=o+13*i;if(q[12]>9e4f){memset(T2+3*i,0,12);continue;}float s0=0,s1=0,s2=0,sw=0,l0=E[3*i]+E[3*i+1]+E[3*i+2];
   for(int j=-2;j<=2;j++)for(int k=-2;k<=2;k++){int X=x+k*st,Y=y+j*st;if(X<0||Y<0||X>=W||Y>=Hh)continue;size_t m=(size_t)Y*W+X;float*r=o+13*m;float nd2=q[9]*r[9]+q[10]*r[10]+q[11]*r[11];if(nd2<.9f)continue;float dz2=fabsf(q[12]-r[12]);float zt=q[12]*.004f*(1+ (fabsf(q[10])>.6f?st*6:st*.6f));if(dz2>zt)continue;
    float l1=E[3*m]+E[3*m+1]+E[3*m+2];float w=kw[abs(j)]*kw[abs(k)]*(it==0?1:expf(-fabsf(l1-l0)/(1.1f/(1+it*.6f)*(fmaxf(l0,l1)+.03f))));s0+=w*E[3*m];s1+=w*E[3*m+1];s2+=w*E[3*m+2];sw+=w;}
   T2[3*i]=s0/sw;T2[3*i+1]=s1/sw;T2[3*i+2]=s2/sw;}
  float*t=E;E=T2;T2=t;}
 for(size_t i=0;i<n;i++){float*q=o+13*i;for(int k=0;k<3;k++)q[k]=E[3*i+k]*q[3+k]+q[6+k];} // light x stone + shine
 if(!NIGHT)for(int it=0;it<5;it++){int st=1<<it;float*w2=malloc(n*4);
  #pragma omp parallel for
  for(int y=0;y<Hh;y++)for(int x=0;x<W;x++){size_t i=(size_t)y*W+x;float s0=0,sw=0,z=fminf(o[13*i+12],700);for(int j=-2;j<=2;j++)for(int k=-2;k<=2;k++){int X=x+k*st,Y=y+j*st;if(X<0||Y<0||X>=W||Y>=Hh)continue;size_t m=(size_t)Y*W+X;float w=kw[abs(j)]*kw[abs(k)]*expf(-fabsf(fminf(o[13*m+12],700)-z)/(z*.05f));s0+=w*vi[m];sw+=w;}w2[i]=s0/sw;}
  free(vi);vi=w2;}
 FILE*f=fopen(a[7],"wb");for(size_t i=0;i<n;i++){float*q=o+13*i;float r[5]={q[0],q[1],q[2],q[12],vi[i]};if(q[12]>9e4f){r[0]=q[6];r[1]=q[7];r[2]=q[8];}if(q[12]<9e4f&&q[3]==0&&q[4]==0){r[0]=q[6];r[1]=q[7];r[2]=q[8];}fwrite(r,20,1,f);}fclose(f);}
