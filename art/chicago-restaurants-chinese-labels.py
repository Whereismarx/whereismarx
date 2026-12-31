# Chinese versions of the figures in "A Data Portrait of Chicago’s Restaurant Business": only the words are replaced, every mark stays as drawn.
import json,sys,asyncio,os,re
import numpy as np, cv2
from PIL import Image, ImageDraw
from playwright.async_api import async_playwright
SRC='来源：芝加哥市营业执照和食品检查记录，截至 2026 年 12 月 30 日；作者分析'
IND,CH='独立店','连锁店'
F5='墨西哥菜 咖啡 甜品、冰淇淋、烘焙 汉堡、热狗、三明治 酒吧 炸鸡、鱼和海鲜 果汁、轻食、素食 日本菜 披萨 中餐 中东和地中海菜 烧烤和南方菜 美式正餐和牛排 东南亚菜 其他拉美菜 印度和南亚菜 意大利菜 加勒比菜 早餐店和小餐馆 其他欧洲菜 奶茶和茶饮 韩餐 非洲菜'.split()
E5='Mexican|Coffee|Desserts|Burgers|Bars|Fried|Juice|Japanese|Pizza|Chinese|Middle|Barbecue|American|SEA|OLatin|Indian|Italian|Caribbean|Breakfast|OEuro|Bubble|Korean|African'.split('|'); Z=dict(zip(E5,F5))
O6='Bubble Juice Bars Coffee Japanese Korean Caribbean Indian OLatin SEA Breakfast Fried Italian Pizza OEuro Mexican Barbecue Chinese African Burgers Middle American Desserts'.split()
O7='Caribbean Fried Barbecue Burgers Juice Middle Desserts Mexican Coffee Pizza Indian Breakfast OLatin African Chinese Bubble SEA OEuro Japanese Italian Korean American Bars'.split()
assert sorted(O6)==sorted(O7)==sorted(E5)
# style: T title, B bold, R regular dark, G regular grey, N notes ; markup: *bold* ~grey~ ^sup^
# item: (style, box, text, anchor)
A='s'
def rows(order,y0,st,x1,bold): return [('B' if k in bold or i in bold else 'R',(22,y0+i*st-24,x1,y0+i*st+24),Z[k],A) for i,k in enumerate(order)]
FIG={
'1':(2184,[('T',(25,35,1850,108),'芝加哥有 7,309 家餐馆，其中 1,756 家是连锁店',A),
 ('S',(25,120,1300,166),'*2026 年 12 月 30 日仍在营业的餐馆，*~每点一家~^1^',A),
 ('R',(78,190,335,236),IND,A),('R',(435,190,565,236),CH,A),
 ('S',(1112,1328,1895,1374),'*全市餐馆，*~数量和占比~',A),
 ('B',(1145,1412,1655,1466),'独立店 5,553 家，76%',A),
 ('N',(28,1550,2110,1682),['1. 连锁店指全国性品牌，或同一时期在芝加哥至少有四家店的品牌。另有 33 家餐馆没有坐标，图中未画出。方框为右图放大的范围，细线为全市 77 个社区的边界。',SRC],A)],[]),
'2a':(1680,[('T',(20,25,1662,132),'超过三分之一的独立店开业不到五年，连锁店只有约六分之一',A),
 ('S',(20,148,1118,186),'*仍在营业的餐馆，按首次领照至今的年数，*~每点一家~',A),
 ('H',(20,198,268,238),IND,A),('B',(495,198,828,238),'36% 不到五年','e'),('H',(852,198,978,238),CH,A),('B',(1333,198,1660,238),'17% 不到五年','e'),
 ('R',(60,254,250,287),'不到 5 年',A),('R',(460,254,612,287),'10 年以上',A),('R',(890,254,1082,287),'不到 5 年',A),('R',(1290,254,1442,287),'10 年以上',A),
 ('N',(20,2112,1400,2182),['注：下方两图放大了上图方框内的区域。细线为全市 77 个社区的边界。',SRC],A)],[(88,140)]),
'2b':(2250,[('T',(30,35,2178,180),'近三分之二的连锁店至少开了十年，独立店不到一半',A),
 ('S',(30,198,1398,246),'*仍在营业的餐馆，按首次领照至今的年数，*~占比（%）~^1^',A),
 ('B',(1560,310,2042,356),'45% 开业十年以上','m'),('B',(1388,650,1868,696),'64% 开业十年以上','m'),
 ('B',(105,418,402,466),IND,'e'),('G',(95,497,402,540),'中位数 8.6 年','e'),('B',(250,758,402,802),CH,'e'),('G',(80,835,402,880),'中位数 14.3 年','e'),
 ('G',(520,562,670,604),'不到 2 年','m'),('G',(1900,562,2107,604),'20 年以上','m'),
 ('N',(30,948,1785,1036),['1. 执照记录大约始于 2002 年。数字经四舍五入，合计不一定等于 100。',SRC],A)],[(114,190)]),
'3':(2250,[('T',(30,35,2085,180),'独立新店关门的比十年前少了，但闭店率仍是连锁店的三倍左右',A),
 ('S',(30,198,1648,246),'*开业三年内关闭的餐馆，*~占当年新店的百分比~^1^',A),
 ('B',(30,406,312,452),IND,A),('B',(30,898,174,944),CH,A),('B',(2012,468,2155,518),'−9 点','m'),
 ('g',(1980,922,2202,1020),['2013–23 年','平均 11^2^'],A),
 ('B',(30,1254,336,1302),'新店数（家）',A),('G',(30,1310,282,1354),IND,A),('G',(30,1365,160,1408),CH,A),
 ('N',(30,1448,2125,1577),['1. 执照失效，或检查员发现餐馆已经停业，都算关闭。转手后店名和地址不变的不算。','2. 2013–23 年新开的全部连锁店。单独一年只有 69 到 130 家新店。',SRC],A)],[(114,190)]),
'4':(1876,[('T',(22,25,1672,92),'芝加哥将近一半的餐馆开了十年以上',A),
 ('S',(22,104,1062,146),'*开业十年以上的餐馆，*~每点一家~',A),('R',(65,164,405,206),'独立店（2,477）',A),('R',(488,164,707,206),'连锁店（1,125）',A),
 ('S',(955,1134,1865,1176),'*开业十年以上，*~占同类餐馆的百分比~',A),('R',(955,1192,1170,1232),IND,A),('R',(955,1257,1064,1295),CH,A),
 ('S',(22,1344,1482,1390),'*老店占比最高和最低的社区，*~占当地独立店的百分比~^1^',A),
 ('B',(25,1404,158,1442),'最高',A),('B',(955,1404,1080,1442),'最低',A),('R',(560,1402,704,1441),'全市 45%','m'),('R',(1490,1402,1635,1441),'全市 45%','m')]
 +[('G',(765,y-20,910,y+20),f'{t} 家','e') for y,t in zip((1479,1543,1608,1672,1736,1801),'35/51 37/61 35/59 50/88 36/65 49/91'.split())]
 +[('G',(1670,y-20,1840,y+20),f'{t} 家','e') for y,t in zip((1479,1543,1608,1672,1736,1801),'23/67 25/72 20/56 132/357 40/104 25/65'.split())]
 +[('N',(22,1864,1668,1972),['1. 只列独立店不少于 50 家的社区，不含奥黑尔机场。有些社区店数很少，相差几个百分点说明不了什么。','注：细线为全市 77 个社区的边界。',SRC],A)],[]),
'5':(1932,[('T',(25,30,1762,158),'五类餐馆占了独立新店的近一半，墨西哥菜年年第一',A),
 ('S',(25,170,1285,214),'*2013–23 年新开的独立餐馆，*~家数~^1^~，按菜系~^2^',A),('B',(1456,264,1702,302),'2013–23 年合计',A),('B',(1825,464,1920,506),'占比',A)]
 +rows(E5,343,57.2,518,range(5))+[('B',(25,1654,238,1694),'合计',A),
 ('N',(25,1760,1895,1905),['1. 前五类用颜色深浅表示占当年新店的比例：不到 7%、7–12%、12% 以上。','2. 菜系根据店名判断。另有 456 家无法归类，311 家不是一般意义上的餐馆，如电影院和员工食堂。',SRC],A)],[(98,163)]),
'6':(1974,[('T',(25,30,1895,162),'奶茶和轻食的份额涨得最多，甜品和美式正餐跌得最多',A),
 ('S',(25,174,1392,218),'*各菜系在独立新店中的占比，*~%，以及百分点变化~',A),
 ('R',(70,246,355,292),'证据较强^2^',A),('R',(446,246,750,292),'证据较弱^2^',A),('R',(840,248,1286,292),'在随机波动范围内',A),('B',(1066,314,1193,352),'变化','m')]
 +rows(O6,387,58.1,560,(0,1,21,22))+[('N',(25,1755,1830,1868),['1. 2013–15 年有 1,694 家、2021–23 年有 1,415 家独立新店能归类。变化按四舍五入之前的数字计算。','2. 较强：同时比较 23 类之后仍然成立。较弱：只在单独检验时显著。',SRC],A)],[(98,164)]),
'7':(1974,[('T',(25,30,1905,162),'约一半的加勒比菜、烧烤和炸鸡店撑不过三年，酒吧不到五分之一',A),
 ('S',(25,174,1428,218),'*三年内关闭的独立新店，2013–23 年，*~占新店的百分比~',A),
 ('R',(70,248,322,292),'高于平均',A),('R',(408,246,743,292),'差别不明显^2^',A),('R',(832,248,1082,292),'低于平均',A),
 ('B',(1046,312,1274,350),'平均^1^ 37%','m'),('B',(1592,312,1806,351),'可能范围^2^','m'),('B',(1812,312,1948,351),'新店数','e')]
 +rows(O7,387,58.1,560,(0,1,2,3,4,16,18,19,21,22))+[('N',(25,1755,1830,1868),['1. 能判断菜系的 5,683 家独立店的平均值。','2. 95% 置信区间。区间（四舍五入之前）包含平均值的菜系用灰色。',SRC],A)],[(98,164)]),
'8a':(1660,[('T',(20,25,1605,134),['Dunkin’ 和 Subway 的新店从 2013–15 年的 55 家降到 2021–23 年的 14 家，','同时有 75 个较新的品牌来到芝加哥或在这里创立'],A),
 ('S',(20,146,985,184),'*芝加哥每年新开的连锁店，按品牌，*~家数~^1^',A),
 ('B',(22,198,580,231),'较新的品牌（75 个），2013 年或之后进入',A),('B',(842,198,1312,231),'较老的品牌（113 个），2013 年以前已在芝加哥',A)]
 +[('B',(a,234,b,253),'合计','e') for a,b in((693,751),(1512,1569))]+[('B',(a,232,b,253),'现有^2^','e') for a,b in((760,823),(1578,1643))]
 +[('G',(846,1544,1002,1572),'其他 71 个品牌',A),('B',(846,1584,908,1610),'合计',A),('G',(27,1943,185,1971),'其他 20 个品牌',A),('B',(27,1982,85,2010),'合计',A),
 ('B',(846,1645,1375,1678),'只开过一家店的 20 个较新品牌',A),
 ('N',(20,2046,1632,2203),['1. 颜色由浅到深：1 家、2–3 家、4–6 家、7 家以上。黑框为品牌进入芝加哥的第一年。左表按进入年份排列，右表按新店数排列。','2. 2026 年 12 月 30 日仍在营业的店，不论何时开业。品牌名被红线划掉，表示已经撤出芝加哥。','* 执照刚刚到期，可能正在续期。',SRC],A)],[]),
'8b':(2250,[('T',(30,35,1955,180),'老品牌收缩，2021–23 年新开的连锁店比 2013–15 年少了 36%',A),
 ('S',(30,198,1108,246),'*芝加哥新开的连锁店，*~每年家数~',A),('B',(518,418,828,470),'352 家新店','m'),('B',(1822,418,2130,470),'224 家新店','m'),
 ('b',(30,686,330,792),['较新的品牌^1^','（75 个）'],A),('b',(30,930,298,1032),['较老的品牌','（113 个）'],A),
 ('N',(30,1312,2170,1438),['1. 2013 年或之后进入芝加哥、或在这里创立的品牌。不足四家店的本地新品牌还不算连锁，所以近几年的降幅看上去偏大。',SRC],A)],[(114,190)]),
'9':(1932,[('T',(25,30,1825,158),'新店在市中心一带关得最少，在西区和南区关得最多',A),
 ('S',(25,170,1782,214),'*2013–23 年三年内关闭的新店，*~占新店的百分比，含独立店和连锁店（全市 34%）~',A),
 ('R',(68,234,244,274),'不到 31%',A),('R',(322,234,670,278),'31–38%，接近平均',A),('R',(967,234,1177,274),'48% 以上',A),('R',(1253,234,1554,278),'新店不足 30 家',A),
 ('B',(25,298,374,342),'按社区^1^',A),('B',(1178,298,1748,342),'按最近的 60 家新店^2^',A),
 ('N',(25,1798,1830,1902),['1. 只标出新店不少于 30 家的社区。全市平均包括所有新店。细线为全市 77 个社区的边界。','2. 每点一家餐馆，颜色表示离它最近的 60 家新店的闭店率，与它自己是否关闭无关。不含奥黑尔机场。',SRC],A)],[(98,163)]),
'10':(2212,[('T',(28,35,2062,172),'西南沿河一带和 Lincoln Park 周边的闭店率降了下来',A),
 ('S',(28,194,1975,246),'*最近 60 家新店中三年内关闭的比例*^1^*，*~占新店的百分比，含独立店和连锁店~',A),
 ('R',(80,270,277,312),'不到 31%',A),('R',(380,270,773,314),'31–38%，接近平均',A),('R',(1138,270,1374,312),'48% 以上',A)]
 +[('B',(a,344,b,390),t,A) for a,b,t in((28,386,'2013–16 年开业'),(755,1106,'2017–19 年开业'),(1478,1846,'2020–23 年开业'))]
 +[('G',(a,344,b,390),t,'e') for a,b,t in((560,734,'全市 37%'),(1283,1457,'全市 34%'),(2008,2181,'全市 32%'))]
 +[('S',(28,1294,1078,1346),'*各时期新店的分布，*~按附近的闭店率，%~^3^',A),
 ('N',(28,1456,2020,1662),['1. 每点一家餐馆，颜色表示同一时期离它最近的 60 家新店的闭店率。不含奥黑尔机场。','2. 圆圈凭肉眼画在变化明显的地方。百分比是圈内前后两个时期的大致闭店率，用同一批市政记录、以较简单的匹配规则重新算出。虚线圈表示变化可能出于偶然。','3. 数字经四舍五入，合计不一定等于 100。',SRC],A)],[(110,184)]),
}
# notes on the map of figure 10: (box, right edge, baselines, colour, name, change)
R_,G_='#8e1019','#0e6b5f'
MAP=[(0,937,(600,638,682),R_,('Portage Park','一带^2^'),'29% → 36%'),(0,941,(922,959,1002),G_,('西南','沿河一带^2^'),'50% → 19%'),
 (0,1440,(774,815,857),G_,('Hyde Park','及以南^2^'),'48% → 22%'),(0,2164,(492,532,573),G_,('Lincoln Park','及西北^2^'),'40% → 25%'),(0,2164,(774,815,857),R_,('Hyde Park','及以南^2^'),'22% → 39%')]
LINES={1:[(1,(828,573,942,608)),(1,(731,609,942,648)),(1,(735,650,942,688)),(0,(783,893,946,928)),(0,(718,930,946,968)),(0,(743,971,946,1008)),(0,(1288,745,1444,781)),(0,(1281,786,1444,824)),(0,(1238,827,1444,864))],
 2:[(0,(1981,463,2168,499)),(0,(1940,503,2168,541)),(0,(1960,543,2168,580)),(1,(2011,745,2168,781)),(1,(2005,786,2168,824)),(1,(1963,827,2168,864))]}
SIZE={'T':62,'S':42,'B':42,'b':42,'H':42,'R':41,'G':41,'g':41,'N':33.5}  # px on a 2250-wide figure
LH={'N':41.5,'T':76,'b':54,'g':50}
def esc(t): return t.replace('&','&amp;').replace('<','&lt;')
def spans(t,style):
    out='';back=False
    for m in re.finditer(r'\*([^*]+)\*|~([^~]+)~|\^([^^]+)\^|([^*~^]+)',t if not t.startswith('* ') else '＊'+t[1:]):
        dy=' dy="0.36em"' if back else ''
        if back: dy=f' dy="{back}"'; back=False
        b,g,s,p=m.groups()
        if s: out+=f'<tspan font-size="SUPF" dy="-SUPD">{s}</tspan>'; back='SUPD'
        elif b: out+=f'<tspan font-weight="600"{dy}>{esc(b)}</tspan>'
        elif g: out+=f'<tspan font-weight="400" fill="#5b6470"{dy}>{esc(g)}</tspan>'
        else: out+=f'<tspan{dy}>{esc(p)}</tspan>'
    return out.replace('＊','*')
def ink(a,bg): return np.abs(a.astype(int)-bg).sum(2)
async def main(which):
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for k in which:
      dw,items,cuts=FIG[k]; im=Image.open(f'src-{k}.png').convert('RGB'); W,H=im.size; f=W/dw; a=np.array(im); fs=W/2250 if k!='8a' else 1.0
      texts=[]; rowidx={}
      if k=='10':
        o=a.copy(); g=a.astype(int); full=int(round(724*f))
        # the exact distance between the three panels, from the base map
        def shift(p,q):
          y0,y1=int(410*f),int(1230*f); best=None
          A=g[y0:y1,int((40+724*p)*f):int((720+724*p)*f)]
          for dx in range(-6,7):
            X0=int((40+724*p)*f)+(q-p)*full+dx; B=g[y0:y1,X0:X0+A.shape[1]]
            e=np.abs(A[:,:B.shape[1]]-B).sum()
            if best is None or e<best[0]: best=(e,(q-p)*full+dx)
          return best[1]
        BASE=np.array([[240,242,244],[219,232,240],[255,255,255],[157,196,222],[183,191,201]])
        print('panel shifts',shift(1,0),shift(1,2),shift(2,0),shift(2,1),'base colours',[tuple(a[int(y*f),int(x*f)]) for x,y in((100,500),(700,500))])
        for p,lines in LINES.items():
          oth=[q for q in(0,1,2) if q!=p]; sh=[shift(p,q) for q in oth]
          for red,(x0,y0,x1,y1) in lines:
            x0,y0,x1,y1=[int(v*f) for v in(x0,y0,x1,y1)]; r=g[y0:y1,x0:x1]
            m=((r[...,0]-r[...,1]>40) if red else ((r[...,1]-r[...,0]>40)&(r[...,0]<170))).astype(np.uint8)
            n,lab,st,_=cv2.connectedComponentsWithStats(m,connectivity=8); k_=np.zeros_like(m)
            for c in range(1,n):
              w_,h_,ar=st[c,2],st[c,3],st[c,4]
              if not(7<=w_<=11 and 7<=h_<=11 and ar>.62*w_*h_): k_[lab==c]=1
            k_=cv2.dilate(k_,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17)))
            for y,x in zip(*np.where(k_)):
              Y,X=y+y0,x+x0; cand=[]
              for d in sh:
                if 0<=X+d<W:
                  v=o[Y,X+d].astype(int); e=np.abs(BASE-v).sum(1).min(); cand.append((e,tuple(v)))
              cand.sort(key=lambda c:c[0]); a[Y,X]=cand[0][1] if cand and cand[0][0]<9 else (240,242,244)
        e=int(np.where((a[int(860*f),:int(745*f)]==(219,232,240)).all(1))[0].max()); a[int(920*f):int(975*f),e-14:e+1]=(219,232,240)
        Image.fromarray(a).save('clean10.png')
        for box,xr,ys,col,nm,ch in MAP:
          for y,t,s in((ys[0],nm[0],33),(ys[1],nm[1],33),(ys[2],ch,36)): texts.append((xr*f,y*f,'e',s,600,col,t,'halo',None))
      for st,box,t,an in items:
        x0,y0,x1,y1=[int(round(v*f)) for v in box]; x1=min(x1,W); y1=min(y1,H)
        r=a[y0:y1,x0:x1]; bg=np.median(r.reshape(-1,3),0).astype(int); d=ink(r,bg)
        ys=np.where((d>120).any(1))[0]; xs=np.where((d>120).any(0))[0]; assert len(ys),(k,t)
        # first line: rows until the first empty gap; baseline: the largest drop in ink
        row=(d>150).sum(1); top=ys[0]; end=top
        while end<len(row) and row[end:end+4].any(): end+=1
        seg=row[top:end+1].astype(int); half=len(seg)//2; drop=seg[half:-1]-seg[half+1:]; base=top+half+int(np.argmax(drop[:]))+1 if len(drop) else end
        col=r.reshape(-1,3)[np.argmax(d)]; col='#%02x%02x%02x'%tuple(int(v) for v in col)
        X={'s':x0+xs[0],'e':x0+xs[-1]+1,'m':x0+(xs[0]+xs[-1])/2}[an]
        size=SIZE[st]
        if k=='8a': size={'T':59,'S':41.5,'B':36 if box[3]-box[1]>31 else 28.5,'G':28.5,'N':36}[st]
        elif k=='2a' and st=='H': size=48
        elif k in'56' and st=='B' and box[1]<330 and box[1]>255: size=39
        a[y0:y1,x0:x1]=bg
        if st in'S': col='#1d2733'
        ls=t if isinstance(t,list) else [t]
        if x0==int(round(22*f)) and st in'BR' and k in('5','6','7'): rowidx[len(texts)]=(box[1]+box[3])/2*f
        texts.append((X,y0+base,an,size,{'T':700,'B':600,'b':600,'H':600}.get(st,400),col,ls,st,(W-2*X if st in'NT' else None)))
      # row labels share one offset, so a word like Coffee cannot sit higher than its neighbours
      R=[i for i,q in enumerate(texts) if q[-3:-2]!=() and i in rowidx]
      if R:
        off=float(np.median([texts[i][1]-rowidx[i] for i in R]))
        for i in R: texts[i]=(texts[i][0],rowidx[i]+off)+texts[i][2:]
      Image.fromarray(a).save('base.png')
      pg=await b.new_page(viewport={'width':W,'height':H})
      await pg.set_content(f'''<style>@font-face{{font-family:LF;font-weight:100 900;src:url(data:font/woff2;base64,{F64['sans']})}}@font-face{{font-family:SS;font-weight:200 900;src:url(data:font/woff2;base64,{F64['serif']})}}*{{margin:0}}svg{{display:block}}text{{font-family:LF,"Noto Sans CJK SC";font-kerning:normal}}text.T{{font-family:SS,"Noto Serif CJK SC";font-variant-numeric:oldstyle-nums}}</style><svg id=s xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}"></svg>''')
      js=[]; 
      for X,Y,an,size,w,col,ls,st,mx in texts:
        ls=ls if isinstance(ls,list) else [ls]
        js.append(dict(x=float(X),y=float(Y),an={'s':'start','e':'end','m':'middle'}[an],size=size,w=w,col=col,st=st,mx=float(mx) if mx else None,lh=(44.5 if k=='8a' else LH['N']) if st=='N' else (76 if st=='T' else LH.get(st,50)),lines=[[spans(l,st).replace('SUPF',f'{size*.62:.1f}').replace('SUPD',f'{size*.36:.1f}'),l] for l in ls]))
      left=await pg.evaluate('''async T=>{await document.fonts.ready;await Promise.all(['400 40px LF','600 40px LF','700 40px SS'].map(f=>document.fonts.load(f)));
        const s=document.getElementById('s'),NS=s.namespaceURI,over=[];
        const mk=(t,x,y,html)=>{const e=document.createElementNS(NS,'text');e.setAttribute('x',x);e.setAttribute('y',y);e.setAttribute('text-anchor',t.an);e.setAttribute('font-size',t.size);e.setAttribute('font-weight',t.w);e.setAttribute('fill',t.col);if(t.st=='T')e.setAttribute('class','T');if(t.st=='halo'){e.setAttribute('stroke','#fff');e.setAttribute('stroke-width','9');e.setAttribute('stroke-linejoin','round');e.setAttribute('paint-order','stroke')}e.innerHTML=html;s.append(e);return e};
        let notesEnd=0;
        for(const t of T){let y=t.y;for(const [html,raw] of t.lines){
          if(t.mx&&t.st=='N'){ // wrap Chinese by characters, keeping Latin words, numbers and closing marks together
            const parts=raw.match(/(?:[A-Za-z0-9’'.,%–]+ ?|[^])[，。、；：）]*/g);let cur='';const probe=mk(t,0,-100,'');const fits=q=>{probe.textContent=q;return probe.getComputedTextLength()<=t.mx};
            for(const p of parts){if(fits(cur+p))cur+=p;else{mk(t,t.x,y,cur);y+=t.lh;cur=p}}mk(t,t.x,y,cur);probe.remove();y+=t.lh;notesEnd=y-t.lh}
          else{const e=mk(t,t.x,y,html);const bb=e.getBBox();if(t.mx&&bb.width>t.mx)over.push([raw,bb.width,t.mx]);y+=t.lh}}}
        return {over,notesEnd}}''',js)
      if left['over']: print('TOO WIDE',k,left['over'])
      await pg.screenshot(path='over.png',omit_background=True); await pg.close()
      base=Image.open('base.png').convert('RGBA'); base.alpha_composite(Image.open('over.png').convert('RGBA')); out=np.array(base.convert('RGB'))
      keep=np.ones(H,bool)
      for y0,y1 in cuts:
        y0,y1=int(y0*f),int(y1*f); blank=(out[y0:y1]>=250).all((1,2)); assert blank.all(),(k,'cut not blank',np.where(~blank)[0][:3]+y0); keep[y0:y1]=False
      foot=int(left['notesEnd']+26); keep[min(foot,H):]=False
      out=out[keep]; Image.fromarray(out).save(f'zh-{k}.png'); print(k,out.shape)
    await b.close()
import base64
F64={n:base64.b64encode(open(f'/tmp/fonts/node_modules/@fontsource-variable/{f}','rb').read()).decode() for n,f in(('sans','libre-franklin/files/libre-franklin-latin-wght-normal.woff2'),('serif','source-serif-4/files/source-serif-4-latin-wght-normal.woff2'))}
asyncio.run(main(sys.argv[1:] or list(FIG)))
