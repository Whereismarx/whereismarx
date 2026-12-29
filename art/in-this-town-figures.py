# The thirteen figures of the essay, in both languages. Geometry and numbers as in the author's document.
INK,QUIET,AXIS,PAPER='#17212c','#47566a','#8a97a5','#ffffff'
BLUE,PALE,GREY,SLATE,RED,GREEN,VIOLET,OCHRE='#2F6DB5','#A9C1E0','#B8C2CE','#8FA3BF','#D1495B','#1FA187','#B57EDC','#D0932A'
L='zh'
def t(zh,en): return zh if L=='zh' else en
class S:
    T=property(lambda s:17.5 if L=='zh' else 22); B=property(lambda s:14 if L=='zh' else 17.5); Q=property(lambda s:12.8 if L=='zh' else 16)
S=S()
esc=lambda s:str(s).replace('&','&amp;').replace('<','&lt;')
def tx(x,y,s,size=None,fill=INK,a='start',w=None,halo=False):
    w=w or (400 if L=='zh' else 500)
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size or S.B}" fill="{fill}" text-anchor="{a}" font-weight="{w}"'+(f' stroke="{PAPER}" stroke-width="4" stroke-linejoin="round" paint-order="stroke"' if halo else '')+f'>{esc(s)}</text>'
BOLD=lambda: 600
def title(s,y=32): 
    o=''
    for i,l in enumerate(s.split('\n')): o+=tx(24,y+i*(24 if L=='zh' else 25),l,S.T,w=600)
    return o
def note(s,y=55): return ''.join(tx(24,y+i*19,l,S.Q,QUIET) for i,l in enumerate(s.split('\n')))
def rect(x,y,w,h,f,o=1): return f'<rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" fill="{f}"'+(f' fill-opacity="{o}"' if o<1 else '')+'/>'
def box(cx,cy,W,H,hue,strong=False): return f'<rect x="{cx-W/2}" y="{cy-H/2}" width="{W}" height="{H}" fill="{hue}" fill-opacity="{.18 if strong else .1}" stroke="{hue}" stroke-width="{2 if strong else 1.4}"/>'
MARK=f'<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{AXIS}"/></marker></defs>'
def ln(d,arrow=True,c=AXIS,dash=False): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="1.25"'+(' marker-end="url(#ar)"' if arrow else '')+(' stroke-dasharray="4 4"' if dash else '')+'/>'
pc=lambda a,b:int(a/b*100+.5)
def np(n,tot): return f'{n}（{pc(n,tot)}%）' if L=='zh' else f'{n} ({pc(n,tot)}%)'
def svg(h,body): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 {h}">{body}</svg>'

def bars(ttl,nt,rows,x0,k,step=38,y0=78,col=lambda r:PALE,tot=249):
    assert sum(r[1] for r in rows)==tot
    o=title(ttl)+note(nt)
    for i,r in enumerate(rows):
        y=y0+i*step
        o+=tx(x0-12,y+18,r[0],a='end')+rect(x0,y+3,r[1]*k,21,col(r))+tx(x0+r[1]*k+9,y+18.5,np(r[1],tot))
    return svg(y0+len(rows)*step+12,o)

def f1():
    W,H=(296,108); b=lambda x,y,h,s=False: box(x+W/2,y+H/2,W,H,h,s); xl,xr,ya,yb=24,440,60,252
    o=MARK+title(t('追问得到的知识，到不了推动追问的原因','What questioning learns never reaches the cause that drives it'))
    o+=ln('M172 252V170')+ln('M320 114H438')+ln('M588 168V250')+ln('M440 306H392M368 306H320',False,dash=True)+ln('M388 292L380 320M380 292L372 320',False)
    for x,y,h,s,p,n,d in ((xl,ya,BLUE,0,t('施动者的位置','The place of the agent'),t('$　主角','$   The protagonist'),t('规则在他身上行不通','The rule does not work on him')),
      (xr,ya,'#7688A1',0,t('他者的位置','The place of the other'),t('S1　规则','S1   The rule'),t('直接宣布，不给理由','Announced outright, no reason given')),
      (xl,yb,OCHRE,1,t('真理的位置','The place of truth'),t('a　追问的原因','a   The cause of questioning'),t('推动追问，主角自己看不见','Drives the questioning, unseen by him')),
      (xr,yb,GREEN,0,t('产物的位置','The place of the product'),t('S2　反转','S2   The twist'),t('说明如何运作，不说为什么','Says how it works, not why'))):
        o+=b(x,y,h,s)+tx(x+16,y+25,p,S.Q,QUIET)+tx(x+16,y+55,n,S.T+1,w=600)+tx(x+16,y+84,d)
    o+=tx(379,103,t('追问','questions'),S.Q,QUIET,'middle')+tx(184,216,t('推动','drives'),S.Q,QUIET)+tx(600,216,t('交出','yields'),S.Q,QUIET)+tx(380,346,t('没有通路','no way through'),S.Q,QUIET,'middle')
    return svg(384,o)

def f2():
    R=[(t('内容不变','Unchanged'),181,1),(t('内容被改动','Altered'),17,1),(t('中断后又恢复','Interrupted, then restored'),9,1),(t('规则或其源头终结','The rule or its source ends'),31,0),(t('无法判断','Impossible to say'),11,-1)]
    assert sum(r[1] for r in R)==249 and sum(r[1] for r in R if r[2]==1)==207
    x0,y0,st,k=(176 if L=='zh' else 214),78,40,(2.1 if L=='zh' else 1.9)
    o=title(t('约八成的规则到结尾仍然存在','In some four stories out of five, the rule is still there at the end'))+note(t('249 个故事结束时规则的状态','The state of the rule when each of the 249 stories ends'))
    for i,(n,v,g) in enumerate(R):
        y=y0+i*st+(16 if i>2 else 0); o+=tx(x0-12,y+18,n,a='end')+rect(x0,y,v*k,24,BLUE if g==1 else SLATE if g==0 else '#C3CCD8')+tx(x0+v*k+10,y+18,np(v,249))
    e=y0+2*st+24; m=(y0+e)/2
    o+=ln(f'M642 {y0}H650V{e}H642',False)+tx(660,m-3,t('仍然存在','Still in force'),w=600)+tx(660,m+18,np(207,249))
    return svg(306,o)

def f3(): return bars(t('249 个故事里，只有 6 个的理由经得起追问','Of 249 stories, only 6 give a reason that survives questioning'),t('对每条规则不断问“为什么”，看追问停在哪里','Keep asking “why?” of each rule, and see where the questioning stops'),
    [(t('第一问就碰到“在这里就是这样”','“That is how it is here”, at the first why'),142),(t('答了一次，再问又回到“就是这样”','One answer, then “that is how it is”'),67),(t('理由靠着另一件没有解释的事','The reason rests on something unexplained'),22),(t('规则自己证明自己','The rule proves itself'),6),(t('背后还有一层，没有尽头','Another layer behind it, without end'),4),(t('难以判断','Hard to say'),2),(t('理由经得起追问','The reason holds up'),6)],
    x0=(268 if L=='zh' else 322),k=(2.6 if L=='zh' else 2.35),col=lambda r:OCHRE if r[0] in('理由经得起追问','The reason holds up') else PALE)

FORMS=[('命令','Command',102,22,223.6,324.8,224.3,86.6,118.0,196,530,OCHRE),('自然','Nature',99,11,213.7,242.3,211.7,90.4,29.1,24,104,GREEN),('身份','Identity',43,3,393.8,238.8,151.8,64.6,50.3,446,140,VIOLET),('尺度','Measure',88,5,377.6,370.5,185.5,87.3,150.1,452,470,BLUE)]
DOTS='''e 13 271 154,145 329,164 338,149 346,180 348,134 352,194 356,167 359,207 364,149 365,223 368,128 372,186 374
u 3 166 377,143 383,209 386
s 32 123 392,190 393,155 395,172 395,138 405,199 409,120 412,157 414,178 414,141 426,115 428,191 431,166 432,129 441,151 446,111 447,173 451,193 452,133 458,113 463,153 465,173 471,198 471,132 476,113 480,153 484,185 485,136 493,117 496,168 496,150 506,130 509
e 4 82 131,102 132,121 133,63 136
u 4 141 136,161 141,46 148,178 148
s 42 87 149,127 151,147 153,107 155,195 155,67 156,163 161,213 161,45 168,87 168,141 169,122 170,180 171,66 176,199 176,104 177,161 180,141 188,51 189,79 189,122 189,184 190,99 195,159 198,62 206,175 206,80 207,117 207,141 210,96 215,162 220,129 224,76 225,108 226,151 235,91 239,115 242,132 242,104 255,143 256,121 263,132 275
e 2 365 148,386 165
s 14 370 169,399 180,374 189,413 194,393 202,427 206,372 211,413 219,436 223,394 224,374 231,447 236,417 240,392 246
e 2 511 276,523 296
s 52 522 318,515 341,408 362,499 366,423 369,394 376,440 376,459 380,479 381,379 383,409 383,363 386,313 387,425 390,331 391,348 391,443 396,302 398,388 398,461 399,367 401,406 401,320 409,342 409,423 409,293 412,440 415,380 416,359 417,400 420,305 422,331 425,283 427,418 428,382 433,346 434,317 435,364 435,296 440,398 440,274 442,331 448,376 451,309 453,356 454,264 457,287 457,340 463,321 468,253 470,300 472,277 474
e 6 247 182,266 193,233 197,276 211,221 212,250 215
u 2 208 228,280 230
s 30 232 234,256 240,195 244,295 244,214 253,275 256,236 258,183 260,305 262,256 266,199 272,288 275,172 277,220 278,316 280,240 282,270 284,186 290,298 294,164 296,205 296,254 297,226 302,279 306,185 309,242 314,206 318,264 320,225 327,247 335
s 17 462 269,437 273,412 281,474 282,451 289,430 290,467 302,483 302,418 305,437 309,453 314,484 323,423 326,466 326,441 333,478 342,457 343
e 1 307 141
u 1 326 146
s 6 301 158,318 161,335 168,308 175,324 183,337 195
e 1 346 312
s 7 363 325,349 334,334 335,379 340,364 349,346 354,326 355
e 2 270 382,253 383
s 5 259 400,239 404,249 417,234 426,229 443
u 1 358 264
s 1 380 297
s 1 292 344'''
COMBOS=[('只有命令','Command only',48,13,218),('只有自然','Nature only',50,4,241),('只有身份','Identity only',16,2,264),('只有尺度','Measure only',54,2,287),('命令＋自然','Command + nature',38,6,324),('身份＋尺度','Identity + measure',17,0,347),('命令＋身份','Command + identity',8,1,370),('自然＋尺度','Nature + measure',8,1,393),('命令＋尺度','Command + measure',7,2,416),('其余三种','The other three',3,0,439)]
def f4():
    o=title(t('终结的规则中70%以上都借用了命令的外形，\n身份与尺度的交集则无一终结','Over 70% of the rules that end wore the guise of a command;\nwhere identity and measure overlap, not one ends'))
    y=82
    a,b,c=(116,202,0) if L=='zh' else (132,250,0)
    dy=26; g=''
    g+=f'<circle cx="30" cy="{y-4}" r="5" fill="{PAPER}" stroke="#4F6580" stroke-width="1.6"/>'+tx(42,y,t('规则终结','rule ends'),S.Q,QUIET)+f'<circle cx="{a}" cy="{y-4}" r="5.4" fill="#5B7391"/>'+tx(a+12,y,t('仍然存在','still in force'),S.Q,QUIET)+f'<circle cx="{b}" cy="{y-4}" r="5.4" fill="#C3CCD8"/>'+tx(b+12,y,t('无法判断','unclear'),S.Q,QUIET)
    g+=tx(736,y,t('一个点是一个故事，共 249 个，重叠处同时借用几种外形','one dot, one story; overlaps wear several guises'),S.Q,QUIET,'end')
    q=''
    for zh,en,n,e,cx,cy,rx,ry,deg,lx,ly,h in FORMS:
        q+=f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" transform="rotate({deg} {cx} {cy})" fill="{h}" fill-opacity=".16" stroke="{h}" stroke-opacity=".75" stroke-width="1.4"/>'
        off=(38 if L=='zh' else {'Command':86,'Nature':62,'Identity':70,'Measure':74}[en])
        q+=tx(lx,ly,t(zh,en),16 if L=='zh' else 19,w=600)+tx(lx+off,ly,t(f'{e} / {n} 终结',f'{e} of {n} end'),S.Q,QUIET)
    tot=0; cnt={'e':0,'u':0,'s':0}
    for l in DOTS.split('\n'):
        st,n,pts=l.split(' ',2); pts=[p.split(' ') for p in pts.split(',')]; assert len(pts)==int(n),(l[:20],len(pts)); tot+=len(pts); cnt[st]+=len(pts)
        for px,py in pts: q+=f'<circle cx="{px}" cy="{py}" r="{5 if st=="e" else 5.4}" fill="{PAPER if st=="e" else "#5B7391" if st=="s" else "#C3CCD8"}"'+(' stroke="#4F6580" stroke-width="1.6"' if st=='e' else '')+'/>'
    assert tot==249 and cnt=={'e':31,'u':11,'s':207},(tot,cnt); assert sum(c[2] for c in COMBOS)==249 and sum(c[3] for c in COMBOS)==31
    q+=tx(736,192,t('终结数 / 故事数','ended / stories'),S.Q,QUIET,'end')+ln('M584 200H736' if L=='zh' else 'M566 200H736',False)
    for zh,en,n,e,yy in COMBOS: q+=tx(584 if L=='zh' else 566,yy,t(zh,en),S.B if L=='zh' else 16)+tx(736,yy,f'{e} / {n}',S.B if L=='zh' else 16,QUIET,'end')
    return svg(548+dy,o+g+f'<g transform="translate(0 {dy})">{q}</g>')

NA=[('aF','禁止做某事','Prohibition',54,19),('aB','有东西会来','Something comes',33,6),('aD','反复的义务','Repeated duty',40,7),('aX','交换','Exchange',16,3),('aS','把人隔开','People kept apart',19,2),('aW','世界本来这样','The world is like this',47,3),('aG','到年龄被分配','Assigned at an age',43,4),('aL','数量有限','Limited supply',28,2),('aT','一做就变样','One act changes you',22,1),('aC','比赛决定一切','A contest decides',17,1),('aV','看不见的显形','The invisible appears',31,2)]
NB=[('bB','违规','Violation',31,14),('bL','失去某人','Losing someone',41,8),('bF','发现','Discovery',83,14),('bP','有人或消息到来','An arrival, or news',57,8),('bA','意外或袭击','Accident or attack',70,7),('bT','次数用完','The supply runs out',15,1),('bN','日夜交替','Day turns to night',57,6),('bD','固定日期','A fixed date',69,8),('bR','逐日推进','Day after day',65,8),('bK','倒计时','Countdown',67,2),('bZ','听不出转折','No audible turn',2,0)]
NE=[('eB','坏结局或仍在危险中','Bad ending, or still in danger',35),('eT','平静后麻烦又来','Calm, then trouble again',21),('eO','没有结局或被剪断','No ending, or cut off',20),('eC','众人得救，一人付出代价','All saved, one pays',9),('eG','和解收场','Reconciliation',164)]
def P(s):
    out=[]
    for l in s.strip().split('\n'):
        f,r=l.split(':'); 
        for c in r.split(): a,w,n=c.split('/'); out.append((f,a,float(w),int(n)))
    return out
L5=P('''aF:bB/7.15/22 bL/2.9/13 bF/5.54/21 bP/3.46/10 bA/4.75/13 bT/0.11/1 bN/4.15/15 bD/3.86/17 bR/3.4/12 bK/1.83/8
aB:bB/0.92/3 bL/1.83/9 bF/2.04/9 bP/0.67/3 bA/1.96/5 bT/0.38/2 bN/5.46/19 bD/4.21/16 bR/1.83/7 bK/2.71/10
aD:bB/2.12/8 bL/1.71/7 bF/3.83/16 bP/2.67/10 bA/2.38/8 bT/0.75/2 bN/3.83/13 bD/2.08/11 bR/3.25/8 bK/2.71/11
aX:bL/2.5/5 bF/1/3 bP/1.5/2 bA/3.75/5 bT/0.75/3 bN/1/3 bD/0.25/1 bR/1.5/3 bK/0.25/1
aS:bB/0.42/2 bL/0.54/3 bF/2.21/10 bP/1.46/5 bA/0.33/1 bT/0.12/1 bN/1.32/7 bD/1.49/7 bR/1.65/7 bK/2.79/9
aW:bB/1.36/6 bL/2.36/7 bF/7.5/18 bP/3.33/8 bA/6.67/14 bT/0.61/2 bN/3.67/13 bD/2.17/7 bR/4.42/10 bK/2.25/7 bZ/1.5/2
aG:bB/1.25/2 bL/0.38/2 bF/4.12/12 bP/1.83/7 bA/8.75/16 bT/0.33/1 bN/0.58/4 bD/7.9/26 bR/1.49/8 bK/2.19/11 bZ/0.5/1
aL:bB/0.36/2 bL/2.28/5 bF/2.08/7 bP/1.83/6 bA/4.5/10 bT/2.69/8 bN/0.33/2 bD/2/8 bR/1.67/5 bK/3.58/10
aT:bB/0.5/2 bL/1.42/4 bF/1.67/4 bP/3.5/7 bA/1.58/6 bT/0.17/1 bN/1.58/5 bD/2.03/7 bR/1.53/7 bK/2.36/9
aC:bL/0.17/1 bF/1.17/4 bP/1.75/5 bA/1.5/3 bN/0.49/3 bD/1.51/9 bR/1.35/8 bK/1.57/9
aV:bB/0.5/1 bL/1.67/4 bF/4.67/10 bP/6.67/15 bA/4.25/9 bT/0.25/1 bN/1/2 bD/0.92/3 bR/4.42/12 bK/3/10
bB:eB/7.25/14 eT/0.5/1 eO/1.5/4 eC/0.33/1 eG/5/11
bL:eB/3.33/8 eT/1.33/4 eO/1.33/2 eC/0.58/2 eG/11.17/25
bF:eB/5.75/14 eT/3.75/10 eO/4/7 eC/1.17/3 eG/21.17/49
bP:eB/4.33/8 eT/2.67/6 eO/2.83/4 eC/0.5/1 eG/18.33/38
bA:eB/4/7 eT/2.08/4 eO/1.17/3 eC/1.83/3 eG/31.33/53
bT:eB/0.33/1 eT/0.33/1 eC/0.58/2 eG/4.92/11
bN:eB/2.33/6 eT/2/6 eO/1.67/4 eC/1.08/3 eG/16.33/38
bD:eB/3.25/8 eT/3.75/9 eO/2.5/5 eC/1.67/4 eG/17.25/43
bR:eB/3.75/8 eT/1.33/3 eO/1.17/3 eC/0.58/2 eG/19.67/49
bK:eB/0.67/2 eT/3.25/9 eO/1.83/3 eC/0.67/2 eG/18.83/51
bZ:eO/2/2''')
L11=P('''aF:eB/13.5/19 eT/3/5 eO/4.33/6 eC/1.5/2 eG/14.83/22
aB:eB/3.5/6 eT/4.5/6 eO/0.5/1 eC/1/2 eG/12.5/18
aD:eB/5/7 eT/1/1 eO/2.5/4 eC/1/2 eG/15.83/26
aX:eB/2.5/3 eT/0.5/1 eG/9.5/12
aS:eB/1/2 eO/2.33/4 eC/1.5/2 eG/7.5/11
aW:eB/1.5/3 eO/6/8 eG/28.33/36
aG:eB/3/4 eT/4.5/7 eO/2/3 eG/19.83/29
aL:eB/2/2 eT/3/4 eO/1/1 eC/1.5/2 eG/13.83/19
aT:eB/1/1 eT/2/3 eO/1/1 eC/1.5/2 eG/10.83/15
aC:eB/0.5/1 eT/1/1 eO/0.33/1 eC/1/1 eG/6.67/13
aV:eB/1.5/2 eT/1.5/2 eG/24.33/27''')
HUE={'eB':RED,'eT':VIOLET,'eO':GREY,'eC':OCHRE,'eG':GREEN,'bZ':GREY}
def grad(i,x1,x2,c1,c2,a=.1,b=.9): return f'<linearGradient id="{i}" gradientUnits="userSpaceOnUse" x1="{x1}" x2="{x2}"><stop offset="{a}" stop-color="{c1}"/><stop offset="{b}" stop-color="{c2}"/></linearGradient>'
def flow(links,cols,k,gap,small,y0,H,head,ttl,nt,xs):
    # checks: every story is weighed once at each stage
    a=[l for l in links if l[0][0]=='a']; assert abs(sum(l[2] for l in a)-249)<1.2,sum(l[2] for l in a)
    last=[l for l in links if l[1][0]=='e']; assert abs(sum(l[2] for l in last)-249)<1.2,sum(l[2] for l in last)
    bw=18; full=249*k+10*gap; size={}; Y={}
    for c in cols:
        for d in c: size[d[0]]=k*max(sum(l[2] for l in links if l[0]==d[0]),sum(l[2] for l in links if l[1]==d[0]))
        g=gap if len(c)>10 else small; used=sum(size[d[0]] for d in c)+g*(len(c)-1); y=y0+(full-used)/2
        for d in c: Y[d[0]]=y; y+=size[d[0]]+g
    col={d[0]:i for i,c in enumerate(cols) for d in c}
    defs=''; o=''; ids=set(); so={}; si={}
    for f,tt,w,n in links:
        i,j=col[f],col[tt]; xa,xb=xs[i]+bw,xs[j]; c=(xa+xb)/2; ya=Y[f]+k*so.get(f,0); yb=Y[tt]+k*si.get(tt,0); h=w*k; so[f]=so.get(f,0)+w; si[tt]=si.get(tt,0)+w
        c1=BLUE if f[0]=='a' else SLATE; c2=HUE.get(tt,SLATE); gid=f'g{f[0]}{tt if tt in HUE else "b"}'
        if gid not in ids: ids.add(gid); defs+=grad(gid,xa,xb,c1,c2)
        o+=f'<path d="M{xa} {ya:.2f}C{c} {ya:.2f} {c} {yb:.2f} {xb} {yb:.2f}V{yb+h:.2f}C{c} {yb+h:.2f} {c} {ya+h:.2f} {xa} {ya+h:.2f}Z" fill="url(#{gid})" fill-opacity=".38"/>'
    for i,c in enumerate(cols):
        A='start' if i==0 else 'end' if i==len(cols)-1 else 'middle'; X=24 if i==0 else 736 if i==len(cols)-1 else 380
        for d in c:
            o+=rect(xs[i],Y[d[0]],bw,max(size[d[0]],2),HUE.get(d[0],BLUE if d[0][0]=='a' else SLATE))
            o+=tx(X,Y[d[0]]-20,t(d[1],d[2]),a=A,w=600,halo=True)
            o+=tx(X,Y[d[0]]-5,np(d[3],249) if len(d)==4 and L=='en' else f'{d[3]} 个（{pc(d[3],249)}%）' if len(d)==4 else t(f'{d[3]} 个，{pc(d[4],d[3])}% 坏结局',f'{d[3]}, {pc(d[4],d[3])}% end badly'),S.Q,a=A,halo=True)
    hd=''.join(tx(24 if i==0 else 736 if i==len(cols)-1 else 380,y0-50+(0 if len(cols)==3 else 4),h,S.Q,QUIET,'start' if i==0 else 'end' if i==len(cols)-1 else 'middle') for i,h in enumerate(head))
    return svg(H,f'<defs>{defs}</defs>'+title(ttl)+note(nt)+hd+o)
def f5():
    for d in NA: assert d[4]==[l[3] for l in L11 if l[0]==d[0] and l[1]=='eB'][0]
    for d in NB: assert d[4]==sum(l[3] for l in L5 if l[0]==d[0] and l[1]=='eB'),d
    return flow(L5,[NA,NB,NE],1.6,40,76,158,978,(t('规则类型','Type of rule'),t('推动情节的转折','What turns the plot'),t('结局','Ending')),t('禁令最常通过违规转向，结局也通常最糟','Prohibitions turn most often on a violation, and tend to end worst'),t('数字是故事数，带子的粗细把每个故事只算一次，平均分给它的各个标签','Figures count stories. In the width of the bands each story counts only once,\nshared equally among its labels.'),(24,371,718))
def f11(): return flow(L11,[NA,NE],1.3,38,70,140,872,(t('规则类型','Type of rule'),t('结局','Ending')),t('让隐秘显形的规则最容易和解收场，禁令最难','Rules that expose what is hidden reconcile most easily, prohibitions least'),t('同一批故事，跳过中间的转折','The same stories, leaving out the turn in between'),(24,718))

def f6(): return bars(t('249 个故事里，只有 6 个的反转触及规则为何存在','Of 249 stories, only 6 have a twist that touches on why the rule exists'),t('按照反转主要揭示的内容划分，每个故事只算一次','By what the twist chiefly reveals; each story is counted once'),
    [(t('规则如何运作','How the rule works'),135),(t('另一个人的心思','What is on another person’s mind'),54),(t('主角自己是谁、能够做什么','Who the protagonist is, what he can do'),42),(t('没有揭示任何内容','Nothing at all'),12),(t('规则为何存在','Why the rule exists'),6)],
    x0=(268 if L=='zh' else 300),k=(2.6 if L=='zh' else 2.45),col=lambda r:OCHRE if r[1]==6 else PALE)
def f7():
    R=[('命令','Command',72,19,102,78),('自然','Nature',58,33,99,156),('尺度','Measure',44,43,88,234),('身份','Identity',14,26,43,312)]
    x0,k=268,(460 if L=='zh' else 440); o=title(t('从命令到身份，反转越来越少谈论规则，越来越多谈论人','From command to identity, the twist speaks ever less of the rule\nand ever more of people'))
    d=0 if L=='zh' else 44; o+=note(t('分母是各外形的故事数，条的长度是比例；没有揭示和触及规则为何存在的未画出','Bars show shares of the stories in each guise. Twists that reveal nothing,\nor touch on why the rule exists, are not drawn.'),55 if L=='zh' else 80)
    for zh,en,a,b,n,y in R:
        y+=d; o+=tx(24,y+18,t(zh,en),S.B+1.5,w=600)
        for j,(v,lab,c) in enumerate(((a,t('规则如何运作','how the rule works'),PALE),(b,t('另一个人或主角自己','another person, or himself'),BLUE))):
            yy=y+j*28; o+=tx(x0-12,yy+18,lab,a='end')+rect(x0,yy+3,v/n*k,20,c)+tx(x0+v/n*k+8,yy+18,f'{v} / {n}'+t(f'（{pc(v,n)}%）',f' ({pc(v,n)}%)'))
    return svg(392+d,o)
def f8():
    N=[('aR',0,0,'规则如何运作','How the rule works'),('aP',0,1,'另一个人或主角自己','Another person, or himself'),('aO',0,2,'其余','The rest'),('mX',1,0,'规则终结','The rule ends'),('mK',1,1,'规则仍然存在','The rule remains'),('mU',1,2,'无法判断','Unclear'),('eB',2,0,'结局糟糕','Ends badly'),('eO',2,1,'其他结局','Other endings'),('eG',2,2,'和解收场','Reconciliation')]
    D=[('aR','mX','eB','000',3),('aR','mX','eO','001',3),('aR','mX','eG','002',20),('aR','mK','eB','010',30),('aR','mK','eO','011',22),('aR','mK','eG','012',53),('aR','mU','eB','020',1),('aR','mU','eO','021',2),('aR','mU','eG','022',1),('aP','mX','eG','102',1),('aP','mK','eO','111',13),('aP','mK','eG','112',81),('aP','mU','eO','121',1),('aO','mX','eG','202',4),('aO','mK','eB','210',1),('aO','mK','eO','211',4),('aO','mK','eG','212',3),('aO','mU','eO','221',5),('aO','mU','eG','222',1)]
    assert sum(d[4] for d in D)==249
    k,gap,y0,bw=1.3,64,162,18; cnt=lambda key:sum(d[4] for d in D if key in d[:3]); assert (cnt('aR'),cnt('aP'),cnt('mX'),cnt('mK'),cnt('eB'),cnt('eG'))==(135,96,31,207,35,164)
    Y={}
    for key,c,o_,_,_ in N: Y[key]=y0+sum(cnt(q[0])*k+gap for q in N if q[1]==c and q[2]<o_)
    pos=lambda i,d:Y[d[i]]+k*sum(q[4] for q in D if q[i]==d[i] and q[3]<d[3])
    band=lambda x1,y1,x2,y2,h:(lambda c:f'M{x1} {y1:.2f}C{c} {y1:.2f} {c} {y2:.2f} {x2} {y2:.2f}V{y2+h:.2f}C{c} {y2+h:.2f} {c} {y1+h:.2f} {x1} {y1+h:.2f}Z')((x1+x2)/2)
    h=lambda e:RED if e=='eB' else GREEN if e=='eG' else GREY
    o='<defs>'+''.join(grad('r'+e,42,371,BLUE,h(e),0,.75) for e in('eB','eO','eG'))+'</defs>'+title(t('试图弄懂规则的故事有 34 个结局糟糕，试图弄懂人的没有坏结局','Of the stories that try to understand the rule, 34 end badly;\nof those that try to understand a person, none'))
    o+=note(t('249 个故事，带子的粗细是故事数，颜色表示最后走到哪种结局','249 stories. Width is the number of stories, colour the ending they reach.'),55 if L=='zh' else 80)
    for x,a,s in((24,'start',t('反转揭示了什么','What the twist reveals')),(380,'middle',t('规则是否还在','Is the rule still there?')),(736,'end',t('结局','Ending'))): o+=tx(x,102 if L=='zh' else 108,s,S.Q,QUIET,a)
    for d in D: o+=f'<g fill-opacity=".38"><path d="{band(42,pos(0,d),371,pos(1,d),d[4]*k)}" fill="url(#r{d[2]})"/><path d="{band(389,pos(1,d),718,pos(2,d),d[4]*k)}" fill="{h(d[2])}"/></g>'
    for key,c,_,zh,en in N:
        X=(24,371,718)[c]; A=('start','middle','end')[c]; XT=(24,380,736)[c]; f=BLUE if c==0 else GREY if key=='mU' else SLATE if c==1 else h(key)
        o+=rect(X,Y[key],bw,cnt(key)*k,f)+tx(XT,Y[key]-(8 if c==0 else 25),t(zh,en)+' '+np(cnt(key),249),a=A,w=600,halo=True)
        if c: 
            fr=lambda a:sum(d[4] for d in D if key in d[:3] and d[0]==a); o+=tx(XT,Y[key]-8,t(f"规则 {fr('aR')}，人 {fr('aP')}，其余 {fr('aO')}",f"rule {fr('aR')}, person {fr('aP')}, rest {fr('aO')}"),S.Q,a=A,halo=True)
    fy=642
    for i,s in enumerate(t('其余：没有揭示任何内容 12 个，触及规则为何存在 6 个\n其他结局：平静后麻烦又来 21 个，没有结局或被剪断 20 个，众人得救而一人付出代价 9 个','The rest: 12 reveal nothing, 6 touch on why the rule exists.\nOther endings: calm, then trouble again 21; no ending, or cut off 20; all saved, one pays 9.').split('\n')): o+=tx(24,fy+i*20,s,S.Q,QUIET)
    return svg(678,o)
def f9():
    R=[(t('他在想什么？','What is he thinking?'),t('另一个人的心思、感受或身份','another’s thoughts, feelings, identity'),99),(t('这是什么？','What is this?'),t('规则、事物或某个地方的底细','the truth of a rule, a thing or a place'),74),(t('我是谁？','Who am I?'),t('主角自己的身份','the protagonist’s own identity'),27),(t('能不能做到？','Can it be done?'),t('一件事的成败或选择','whether it succeeds, or what to choose'),25),(t('他去了哪里？','Where did he go?'),t('某个人的下落','what became of someone'),24)]
    assert sum(r[2] for r in R)==249; x0,k=(268,3.6) if L=='zh' else (292,3.5)
    o=title(t('无解的问题被重述为五种可以解答的问题','A question without an answer, restated as five that have one'))+note(t('249 个故事各自最想弄清什么，每个故事只算一次','What each of the 249 stories most wants to find out; each is counted once'))
    for i,(a,b,n) in enumerate(R):
        y=80+i*50; o+=tx(x0-12,y+14,a,a='end',w=600)+tx(x0-12,y+32,b,S.Q,QUIET,'end')+rect(x0,y+6,n*k,21,BLUE)+tx(x0+n*k+9,y+22,np(n,249))
    return svg(334,o)
def f10():
    W,H,c1,c2,c3,A,B,C=(200,58,124,372,610,96,200,312) if L=='zh' else (222,60,135,376,615,120,226,342)
    m=(B+H/2+C-H/2)/2; o=MARK+title(t('温和与恶意的说法都通回日常，只有没有说法时问题留在原处','The gentle and the hostile answer both lead back to daily life;\nonly where there is no answer does the question stay'))
    for d in(f'M{c1+W/2} {A}H{c2-W/2}',f'M{c2+W/2} {A}H{c3-W/2}',f'M{c3} {A+H/2}V{B-H/2}',f'M{c3-W/2} {B}H{c2+W/2}',f'M{c2} {B+H/2}V{C-H/2}',f'M{c2} {m}H{c1}V{C-H/2}',f'M{c2} {m}H{c3}V{C-H/2}',f'M{c3+W/2} {C}H738V{A}H{c3+W/2}'): o+=ln(d)
    o+=ln(f'M{c2} {C+H/2}V{C+H/2+28}H738V{C}',False)
    for x,y,h,s,a,b in((c1,A,BLUE,0,t('规则生效','The rule is in force'),t('理由缺席','the reason is absent')),(c2,A,BLUE,0,t('居民不再问','Residents stop asking'),t('“为什么”换成“怎么办”','“why” becomes “what to do”')),(c3,A,BLUE,0,t('日常继续','Daily life goes on'),t('坏事永远在以后','the bad thing is always later')),(c3,B,BLUE,0,t('交换在一个人身上失效','The swap fails on one person'),t('坏事提前到场','the bad thing comes early')),(c2,B,OCHRE,1,'Che vuoi?',t('我对你来说算什么','what am I to you?')),(c1,C,SLATE,0,t('没有说法','No answer'),t('问题留在原处','the question stays where it was')),(c2,C,RED,0,t('恶意的说法','A hostile answer'),t('你是猎物，你可以被换掉','you are prey, you can be replaced')),(c3,C,GREEN,0,t('温和的说法','A gentle answer'),t('有人爱你，你有用','you are loved, you are of use'))):
        o+=box(x,y,W,H,h,s)+tx(x,y-4,a,a='middle',w=600)+tx(x,y+16,b,S.Q-(0 if L=='zh' else .6),QUIET,'middle')
    o+=tx(728,C+H/2+46,t('规则照旧','the rule stays as it was'),S.Q,QUIET,'end')
    return svg(C+H/2+62,o)
def f12():
    W,H=(224,76) if L=='zh' else (240,78); o=MARK+title(t('三方都在发问，中间的位置没有人回答','All three are asking; in the middle, no one answers'))
    o+=ln('M260 104H136V350')+ln('M256 390H504')+ln('M624 351V104H502')
    for d in('M380 142V206','M212 352L292 286','M548 352L468 286'): o+=ln(d,False,OCHRE,True)
    ow=192 if L=='zh' else 246; o+=box(380,246,ow,76,OCHRE,True)+tx(380,241,t('大他者','The big Other'),S.B+2,a='middle',w=600)+tx(380,264,t('自己也有所缺，不作回答','lacking something itself, it is silent'),S.Q,a='middle')
    for x,y,h,a,b in((380,104,GREEN,t('创作者','Creator'),t('他们想看什么？','What do they want to watch?')),(136,390,BLUE,t('主角','Protagonist'),t('规则要我怎样？','What does the rule want of me?')),(624,390,VIOLET,t('观众','Viewer'),t('为什么有这条规则？','Why is there such a rule?'))): o+=box(x,y,W,H,h)+tx(x,y-5,a,S.B+2,a='middle',w=600)+tx(x,y+18,b,S.Q,QUIET,'middle')
    if L=='zh': o+=tx(148,230,'写下规则和追问',S.Q,QUIET)+tx(612,222,'点击、停留、留言',S.Q,QUIET,'end')+tx(612,242,'由算法换成数字',S.Q,QUIET,'end')+tx(380,380,'替他们惊讶，替他们越界',S.Q,QUIET,'middle')
    else: o+=tx(148,176,'writes the rule',S.Q,QUIET)+tx(148,195,'and the questions',S.Q,QUIET)+tx(612,176,'clicks, lingers, comments,',S.Q,QUIET,'end')+tx(612,195,'made into numbers by an algorithm',S.Q,QUIET,'end')+tx(380,362,'is astonished for them,',S.Q,QUIET,'middle')+tx(380,381,'transgresses for them',S.Q,QUIET,'middle')
    return svg(446,o)
def f13():
    R=[(t('始终留在规则里','Stays within the rule throughout'),122,4),(t('在规则里找到空子','Finds a gap within the rule'),50,3),(t('越出规则','Oversteps the rule'),38,15),(t('被规则吞下，或接了它的班','Swallowed by it, or takes over its post'),22,13),(t('让规则或它的源头停下','Brings the rule or its source to a stop'),17,0)]
    assert sum(r[1] for r in R)==249 and sum(r[2] for r in R)==35; x0,k=(216,3.2) if L=='zh' else (292,2.75)
    o=title(t('越出规则的故事常常没有好下场','Stories that overstep the rule often come to a bad end'))+note(t('主角怎样对待规则，249 个故事，红色是结局糟糕的部分','How the protagonist treats the rule, in 249 stories; red marks the bad endings'))
    for i,(a,n,b) in enumerate(R):
        y=84+i*44; o+=tx(x0-12,y+19,a,a='end')+(rect(x0,y+2,b*k,24,RED) if b else '')+rect(x0+b*k+(2 if b else 0),y+2,(n-b)*k,24,PALE)+tx(x0+n*k+12,y+19,t(f'{n} 个，{b} 个糟糕',f'{n}, {b} end badly'))
    return svg(316,o)
if __name__=='__main__':
    import asyncio,glob,base64,re
    from playwright.async_api import async_playwright
    D='/home/claude/next/node_modules/@fontsource-variable/'
    async def m():
        global L
        async with async_playwright() as p:
            b=await p.chromium.launch(); q=await b.new_page(viewport={'width':760,'height':1000},device_scale_factor=2)
            await q.goto('http://localhost:4600/zh/about/'); css=await q.evaluate("[...document.querySelectorAll('style')].map(s=>s.textContent).join('').match(/@font-face\\{[^}]*\\}/g).join('')")
            DAY={'#ffffff':'#e9edee','#B8C2CE':'#98a5b3','#C3CCD8':'#a7b3c0','#A9C1E0':'#92aed2','#8FA3BF':'#7d93b2','#D0932A':'#c08417'}
            NIGHT={'#17212c':'#eef4f3','#47566a':'#b9c8d0','#8a97a5':'#8299a8','#ffffff':'#0c1824','#2F6DB5':'#7fb5f5','#A9C1E0':'#4d72a0','#B8C2CE':'#8292a1','#8FA3BF':'#93a9c4','#D1495B':'#f27f8d','#1FA187':'#45c9ab','#B57EDC':'#cba2f3','#D0932A':'#ecb554','#C3CCD8':'#66788a','#7688A1':'#9db0c6','#4F6580':'#e3edf2','#5B7391':'#a3bbd4','fill-opacity=".38"':'fill-opacity=".46"','fill-opacity="0.1"':'fill-opacity="0.17"','fill-opacity="0.18"':'fill-opacity="0.26"','fill-opacity=".16"':'fill-opacity=".2"'}
            for lg in('zh','en'):
              for th,M in(('',DAY),('-night',NIGHT)):
                L=lg
                for i in range(1,14):
                    s=re.sub('|'.join(re.escape(k) for k in M),lambda m:M[m[0]],globals()[f'f{i}']()); fam='"Cormorant Garamond Variable","Noto Serif SC Variable",serif'
                    await q.set_content(f'<base href="http://localhost:4600/"><style>{css}body{{margin:0;background:transparent}}svg{{display:block;width:760px;font-family:{fam};font-variant-numeric:lining-nums}}</style>{s}')
                    await q.evaluate("document.fonts.ready"); await q.wait_for_timeout(200)
                    await (await q.query_selector('svg')).screenshot(path=f'out/figure-{i}-{lg}{th}.png',omit_background=True)
            await b.close()
    import os,re; os.makedirs('out',exist_ok=True)
    asyncio.run(m())
