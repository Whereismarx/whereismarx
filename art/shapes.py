# outlines of the great masses in drawing units, for the vector stand-ins in Scene.astro
import math
F=1466.7;CX=867;CY=636;EY=26
P={'wide':[(-233,196,42,62,262,372,20),(-228,196,62,110,520,640,0),(-186,196,64,170,840,1000,0),(259,196,26,80,330,372,0)],
   'tall':[(-212,196,26,62,262,470,16),(-196,196,30,110,520,640,0),(-160,196,34,170,840,1000,0),(258,196,26,80,330,372,0)]}
def curve(p,side,back,top,foot):
    cx,ax,fx,hx,z0,z1,fz=p;out=[]
    lo=-3.0
    for i in range(15):
        t=(i/14)**2; y=(EY+(CY-top)/F*z0)*t+lo*(1-t)   # denser near the foot
        e=math.exp(-y/hx);w=ax+fx*(.72*e+.28*math.exp(-y/(hx*3.2)));z=z1 if back else z0-fz*e
        out.append((CX+(cx+side*w)*F/z,CY-(y-EY)*F/z))
    return out
f=lambda pts:''.join(('M' if i==0 else 'L')+f'{x:.0f} {y:.0f}' for i,(x,y) in enumerate(pts))
for k,(x0,x1,top) in {'wide':(-760,2000,-240),'tall':(60,1140,-1400)}.items():
    p=P[k];r={}
    r['far']=f(curve(p[2],1,0,top,0))+f'L{x0} {top}V690H{curve(p[2],1,0,top,0)[0][0]:.0f}z'
    r['mid']=f(curve(p[1],1,0,top,0))+f'L{x0} {top}V715H{curve(p[1],1,0,top,0)[0][0]:.0f}z'
    a=curve(p[0],1,0,top,0);b=curve(p[0],1,1,top,0)
    r['lit']=f(b)+f'L{a[-1][0]:.0f} {top}'+f(a[::-1]).replace('M','L',1)+'z'
    r['wall']=f(a)+f'L{x0} {top}V{a[0][1]:.0f}z'
    c=curve(p[3],-1,0,top,0);d=curve(p[3],-1,1,top,0)
    r['side']=f(d)+f'L{c[-1][0]:.0f} {top}'+f(c[::-1]).replace('M','L',1)+'z'
    r['right']=f(c)+f'L{max(x1,int(c[-1][0]))} {top}H{x1}V{c[0][1]:.0f}z'
    print(k);[print("    ['"+n+"', '"+v+"'],") for n,v in r.items()]
    s=curve(p[2],1,0,top,0); print('   sky',f([q for q in s])+f'L{d[-1][0]+3:.0f} {top}L'+f(d[::-1])[1:]+'z')
