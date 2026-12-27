import numpy as np,cv2,os,sys,json,subprocess,cairo,random
def hx(c): c=c.lstrip('#'); return np.array([int(c[i:i+2],16) for i in (4,2,0)],'f4')
NP=dict(sky0='#4d7886',sky1='#c4e0dc',F='#2b4558',T='#5b8292',U='#152536',L='#42647a',f='#172a3f',t='#21384c',u='#0e1927',r='#12202f',l='#1b3046',d='#0b1521',g='#101d29',G='#1d3445',air='#6f9ba6',ink='#060c15',inkA=.85,j1=.93,j2=.82,w3='#081019',far='#9cc0c2')
DP=dict(sky0='#6ea6c8',sky1='#d6e9ee',F='#dce1e2',T='#f2f5f4',U='#aab3bf',L='#e8eceb',f='#9aa6b8',t='#b4bdc9',u='#6f7b92',r='#8390a6',l='#a5b0c0',d='#66728b',g='#98a3b0',G='#cfd4d3',air='#cfe0e8',ink='#2b3446',inkA=.8,j1=.965,j2=.89,w3='#47536b',far='#dbe9ee')
CY=640+25*1100/130; FL=1100*80/130; OY=lambda nm:CY-(250-2.5)*FL/(430-50)
def cel(raw,X0,Y0,w_,h_,SS,OUT,p,night,oy):
    w,h=int(w_*SS+.5),int(h_*SS+.5); b=np.memmap(raw,'f4','r',shape=(h,w,7)); idd=np.array(b[...,0]).astype('i4');n=np.array(b[...,1]).astype('u1');sun=np.array(b[...,2])>.5;z=np.array(b[...,3]);mat=np.array(b[...,4]).astype('u1');j=np.array(b[...,5]).astype('u1');pass
    yu=Y0+(np.arange(h)+.5)/SS; im=np.zeros((h,w,3),'f4'); sky=idd<0
    g=np.clip((yu+200)/620,0,1)[:,None,None]; im[:]=hx(p['sky0'])*(1-g)+hx(p['sky1'])*g
    if night:
        S=random.Random(8)
        for _ in range(900):
            x=(S.uniform(700,1000)-X0)*SS;y=(S.uniform(-1000,150)-Y0)*SS
            if 0<x<w and 0<y<h: cv2.circle(im,(int(x*8),int(y*8)),int(S.uniform(.35,.95)*SS*8),tuple(map(float,hx('#e6f1ee'))),-1,cv2.LINE_AA,3)
        im[~sky]=0
    c=~sky&(mat!=1)
    lit={1:'F',2:'T',3:'U',4:'F',5:'L',0:'F'}; sh={1:'f',2:'t',3:'u',4:'r',5:'l',0:'r'}
    for k in lit: im[c&(n==k)&sun]=hx(p[lit[k]]); im[c&(n==k)&~sun]=hx(p[sh[k]])
    im[(j==1)&c]*=p['j1']; im[(j==2)&c]*=p['j2']
    gr=mat==1; im[gr]=hx(p['g']); im[gr&sun]=hx(p['G'])
    # wet floor: the hall comes back as broken, flat strips
    hz=int((872-Y0)*SS); hh=h-hz; r=im[:hz][::-1][:hh]; t=np.arange(hh)/SS; t=np.where(t<28,t,28+(t-28)*.6); strip=(np.floor(t/3.2)%3<2)[:,None,None]; r2=np.where(strip,r*.5+hx(p['g'])*.5,hx(p['g'])); m=gr[hz:]; im[hz:][m]=r2[m]
    for a0,a1,v,col in ((230,300,.14,'air'),(300,342,.28,'air'),(342,425,.42,'air'),(425,520,.55,'air'),(520,980,.86,'far'),(980,1090,.90,'far'),(1090,1e4,.94,'far')):
        m=~sky&(z>=a0)&(z<a1); im[m]=im[m]*(1-v)+hx(p[col])*v
    fy=np.broadcast_to((np.clip((yu-600)/70,0,3).astype('i4')/3*.45)[:,None],(h,w)); lo=~sky&(z>=230); im[lo]=im[lo]*(1-fy[lo][:,None])+hx(p['air'])*fy[lo][:,None]
    im[mat==3]=hx(p['w3'])
    im[mat==6]=hx(p['w3'])
    k=idd*7+np.where((idd>=7)&(idd<100),0,n); e=np.zeros((h,w),'u1')
    d=np.diff(k,axis=0)!=0; e[1:][d]=1; d=np.diff(k,axis=1)!=0; e[:,1:][d]=1
    fine=(idd>=7)&(idd<100); fine=cv2.dilate(fine.astype('u1'),np.ones((3,3),'u1'))>0
    e=cv2.dilate(e,np.ones((2,2),'u1'))>0; a=np.where(z<200,1.,np.where(z<345,.5,np.where(z<520,.25,0)))*np.where(fine,.28,1)*(e&~sky)*p['inkA']
    im=im*(1-a[...,None])+hx(p['ink'])*a[...,None]; im=im.astype('f4')
    if night:
        yy=yu[:,None]; xx=(X0+(np.arange(w)+.5)/SS)[None,:]; d=np.hypot(xx-870,yy-oy); far=(z>250)|sky
        for r_,al in((150,.09),(95,.11)): m=(d<r_)&far; im[m]=im[m]*(1-al)+hx(p['sky1'])*al
    W,H=int(w_*OUT+.5),int(h_*OUT+.5); im=cv2.resize(np.clip(im,0,255),(W,H),interpolation=cv2.INTER_AREA).astype('u1')
    # past the foot of the drawing the wet ground thins out into the page
    ya=np.clip((Y0+(np.arange(H)+.5)/OUT-900)/FADE,0,1); al=((1-ya*ya*(3-2*ya))*255+.5).astype('u1')
    return np.dstack([im,np.broadcast_to(al[:,None],(H,W))])
FADE=130
A={'wide':(-760,-240,2760,1140+FADE,3.0,1.5),'tall':(60,-1400,1080,2300+FADE,3.0,1.5)}
if __name__=='__main__':
    for nm in sys.argv[1].split(','):
        os.environ.update(BAYS='14',GATE='1',PLAIN='1' if nm=='tall' else '0')  # one building; the tall drawing for phones leaves out the block above and the ribs under the portal
        X0,Y0,w,h,SS,O=A[nm]
        for t,p in((1,NP),(0,DP)):
            f=f'{nm}{t}.raw'
            if 'keep' not in sys.argv: subprocess.run(f'./m {X0} {Y0} {w} {h} {SS} {t} 0 > {f}',shell=True,check=True,stderr=subprocess.DEVNULL)
            cv2.imwrite(f'{nm}-{"night" if t else "day"}.png',cel(f,X0,Y0,w,h,SS,O,p,t,OY(nm)))
