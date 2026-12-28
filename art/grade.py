import sys,numpy as np,cv2
f,SC,NI,W,H,cx,cy,F,ey,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]),*[float(x) for x in sys.argv[6:10]],sys.argv[10]
S=float(sys.argv[11]) if len(sys.argv)>11 else 1
a=np.fromfile(f,np.float32).reshape(H,W,4); c=a[...,:3]; t=a[...,3]
y,x=np.mgrid[0:H,0:W].astype(np.float32); dx=((x+.5)/S-cx)/F; dy=-((y+.5)/S-cy)/F; l=np.sqrt(dx*dx+dy*dy+1); dyn=dy/l
tt=np.minimum(t,2600)
# air: thin everywhere, thick near the ground
if SC==0: D,Dg,k=(.00025,.0011,.045) if NI else (.00030,.0009,.030)
else: D,Dg,k=(.00080,.0006,.020) if NI else (.00050,.0004,.018)
q=dyn*k; q=np.where(np.abs(q)<1e-6,1e-6,q); I=(1-np.exp(-np.clip(q*tt,-30,30)))/q
T=np.exp(-D*tt-Dg*np.exp(-ey*k)*I)[...,None]
fog=np.array([.050,.080,.106] if NI else [.60,.68,.74],np.float32)
if SC==1: fog=np.array([.075,.122,.160] if NI else [.60,.69,.77],np.float32)
c=c*T+fog*(1-T)
# the glow of bright things in the air
lum=cv2.resize(c,(W//4,H//4),interpolation=cv2.INTER_AREA); hot=np.maximum(lum-(.55 if NI else 1.1),0); hot=np.minimum(hot,4)
g=1.0*sum(w*cv2.GaussianBlur(hot,(0,0),s*S/4) for s,w in ((6,.16),(28,.20),(95,.34)))
c=c+cv2.resize(g,(W,H),interpolation=cv2.INTER_LINEAR)
ex=(.76 if SC==0 else 1.05) if NI else (.92 if SC==0 else 1.02)
c=np.maximum(c*ex,0); c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=np.clip(c,0,1)**(1/2.2)
# the site's own blues at night
L=(c@np.array([.2126,.7152,.0722],np.float32))[...,None]
if NI: c=c*.80+.20*(np.array([.045,.090,.135],np.float32)*(1-L)+np.array([.86,.93,.95],np.float32)*L)
im=(np.clip(c,0,1)*255+np.random.default_rng(1).normal(0,1.3,(H,W,1))).clip(0,255).astype(np.uint8)
K=float(sys.argv[13]) if len(sys.argv)>13 else 1
o=cv2.resize(im,(round(W/S*K),round(H/S*K)),interpolation=cv2.INTER_AREA)
# the ground thins out into the page below the building's foot: from 868 to 1030 in the drawing
yu=(np.arange(o.shape[0])+.5)/o.shape[0]*(H/S)+float(sys.argv[12]); al=np.clip((1030-yu)/162,0,1); al=al*al*(3-2*al)
cv2.imwrite(out,np.dstack([o[...,::-1],np.repeat((al*255+.5).astype(np.uint8)[:,None],o.shape[1],1)]))
