"""Accessible Tigris landing off the end of Mutanabbi Street.
The harbour outline and west abutment buildings follow OSM ways 849298228,
1264354664, 1264354663, 1193034270, 928718450 and 928718451. Thresholds,
boats and public furniture are an interpretation consistent with the section.
"""
from math import pi,cos,sin
import shapely as sh
import numpy as np
from market import pad
from oldtown import line,house,vaulted,two

def quay(f):
    # continuous walk along the waterfront. Orient bands to each segment
    # and use the shared stone material under benches and lamp bases.
    coast=[(-858.5,-81.1),(-817,-83.855),(-775,-84.82),(-700,-83.08),(-685,-84.78),
        (-670,-88.39),(-655,-90.17),(-640,-90.97),(-625,-91.28),
        (-597,-89.77),(-565,-89.64),(-543,-91.77),(-523.03,-93.98)]
    walk=sh.Polygon([*coast,*[(x,y+5.65)for x,y in reversed(coast)]])
    f.paving(walk,.014,'tile',-.15)
    for d,w,k in [(4.86,.154,'edge'),(4.566,.059,'tan'),(1.13,.173,'edge')]:
        pad(f.m,line([(x,y+d) for x,y in coast],w/2),.023,f[k])
    for j,(p,q) in enumerate(zip(coast,coast[1:])):
        b,W=f.span(p,q)
        n=max(1,round(W/2.432))
        # A gap at the head of the ferry stair.
        for k in range(n):
            u=W*((k+.5)/n-.5);dx=W/n
            x,_=f.xy(b,u,0)
            if -671.7<x< -662.1:continue
            f.box(b,u,0,dx+.012,.391,-.37,.563,'edge',True)
            f.box(b,u,0,dx+.012,.42,.165,.076,'light')
            for z in (.369,.727,1.124):f.box(b,u,0,dx+.025,.056,z,.054,'metal')
            for i in range(8):
                t=u+dx*(i/8-.5)
                f.box(b,t,0,.03,.03,.253,.877,'metal')
            f.box(b,u-dx/2,0,.103,.104,.23,.97,'metal')
            f.box(b,u-dx/2,0,.147,.147,1.19,.062,'brass')
        N=round(W/14.47)
        for k in range(N):
            u=W*((k+.5)/N-.5)
            X,Y=f.xy(b,u,5.39)
            if -679.55<X<-656.:continue
            if j<4 and Y>=-75.22:continue
            f.event('settee',b,u,5.127,.055,2.311,.584)
            f.solid.append(f.rect(b,u,5.127,2.337,.586))
            f.event('lantern',b,u-2.57,.65,.014,1,4.168)
            f.solid.append(f.rect(b,u-2.57,.65,.37,.37))
            if j>=4:
                a=f.xy(b,u+2.88,4.847)
                bed=sh.Point(a).buffer(.972,quad_segs=8)
                f.paving(bed,.208,'pale',.006)
                f.paving(bed.buffer(-.114),.189,'turf',.147,True)
                f.tree(a,6.8+sin(X),5.11+.23*cos(X),int(k%2),.194)

def dock(f):
    # 24 goings at 350 mm. One continuous top surface, cheek beams,
    # sloping handrails, open landing below. Navigation follows each tread.
    base=.066
    low=-3.721
    y0=-96.284
    first=-662.76;end=first+8.4
    a=sh.Polygon([(-671.6,-99.35),(first,-99.35),(first,-87.2),(-671.6,-84.77)])
    f.paving(a,base,'pale',-1.11)
    b=f.bay((0,0))
    B=f.box
    for j in range(24):
        u=first+.35*j
        z=base+(low-base)*(j+1)/24
        f.paving(sh.box(u,y0-1.86,u+.35,y0+1.86),z,'stair',z-.515)
        B(b,u+.032,y0,.052,3.7,z,.009,'tan')
    for side in (-1,1):
        r=f.bay(((first+end)/2,y0+side*1.929),-pi/2)
        r.slab(0,0,.232,8.411,(base+low)/2-.49,.498,f['edge'],low-base)
        r.slab(0,0,.099,8.48,(base+low)/2+.966,.085,f['metal'],low-base)
        r.slab(0,0,.059,8.48,(base+low)/2+.537,.066,f['metal'],low-base)
        f.solid.append(f.rect(r,0,0,.239,8.395))
        for u in np.arange(0,25,2):
            B(b,first+.35*u,y0+side*1.929,.066,.062,base+(low-base)*u/24-.105,1.124,'metal')
    pier=sh.Polygon([(end,-93.365),(-611.2,-93.6),(-611.3,-99.82),(-628.7,-99.7),(-628.7,-105.5),
        (-631.1,-105.5),(-631.1,-99.53),(end,-99.41)])
    f.paving(pier,low,'stair',-4.825)
    for u in np.arange(end+.33,-611.46,.272):B(b,u,-96.46,.012,5.778,low,.006,'umber')


    for u in (-670.94,-663.49):
        for y in (-98.77,-93.63,-90.53):
            f.post(b,u,y,.242,-5.1,4.12,'metal',10)
    for u in np.arange(end+.68,-611.56,4.64):
        for y in (-99.142,-93.825):
            f.post(b,u,y,.147,-5.21,2.239,'metal',10,solid=True)
            f.post(b,u,y,.153,-3.029,.136,'chalk',10)
    for p,q,z in [((-671.51,-99.19),(-671.51,-88.06),base),((-671.51,-99.16),(first,-99.16),base),
          ((first,-99.16),(first,-98.21),base),((first,-94.38),(first,-89.05),base),
          ((end,-93.625),(-611.46,-93.802),low),((-611.46,-93.8),(-611.46,-99.61),low)]:
        t,W=f.span(p,q)
        f.solid.append(f.rect(t,0,0,W,.214))
        for i in np.linspace(-W*.5,W*.5,round(W/1.64)+1): B(t,i,0,.077,.077,z-.024,1.163,'metal')
        for h in (.17,.65,1.071):B(t,0,0,W,.063,z+h,.062,'metal')
    for s in (-1,1):
        B(b,-667.31+s*2.545,-90.24,.194,.19,-.33,4.497,'metal',True)
    B(b,-667.31,-90.24,5.346,.243,3.22,.958,'jade')
    f.event('landing',f.bay((-667.31,-90.24),pi),0,-.138,3.663,5.103,.781)
    f.event('landing',f.bay((-667.31,-90.24)),0,-.138,3.663,5.103,.781)
    for i,(x,y,a) in enumerate([(-648.4,-101.688,-.028),(-636.844,-101.45,.014),
               (-622.5,-101.817,.03),(-618.54,-106.61,-.028),(-664.16,-101.69,.038)]):
        launch(f,x,y,a,i)

def launch(f,x,y,a,j):
    b=f.bay((x,y),a)
    hull=[(-5.,.931),(-2.94,1.113),(2.21,1.158),(4.18,.856),(5.355,.107)]
    col=['jade','terra','blue','gold','patina'][j]
    B=f.box
    for (u,d),(U,D) in zip(hull,hull[1:]):
        for s in (-1,1):
            f.face(b,[(u*.98,s*d*.84,-4.79),(U*.98,s*D*.84,-4.79),(U,s*D,-3.661),(u,s*d,-3.661)],col)
            f.face(b,[(u,s*d,-3.662),(U,s*D,-3.662),(U,s*D,-3.575),(u,s*d,-3.575)],'chalk')
            f.face(b,[(u,s*d,-3.574),(U,s*D,-3.574),(U,s*D*.83,-3.574),(u,s*d*.83,-3.574)],'oak')
            f.face(b,[(u,s*d*.83,-3.574),(U,s*D*.83,-3.574),(U,s*D*.83,-4.016),(u,s*d*.83,-4.016)],'cream')
        f.face(b,[(u,-d*.83,-4.006),(U,-D*.83,-4.006),(U,D*.83,-4.006),(u,d*.83,-4.006)],'wood')
    B(b,-4.922,0,.139,1.88,-4.85,1.283,col)
    B(b,-5.074,0,.459,.576,-4.8,1.58,'metal')
    for u in (-3.5,-1.98,-.46,1.06,2.58):B(b,u,0,.408,1.965,-3.63,.117,'oak')
    for u in (-3.71,-.73,2.58):
        for s in (-1,1):B(b,u,s*.932,.053,.053,-3.65,1.927,'metal')
    f.pitched(b,-.55,0,6.887,2.287,-1.773,.312,'cream' if j%2 else col)
    for s in (-1,1):B(b,-.55,s*1.11,6.887,.068,-1.932,.172,col if j%2 else 'light')


def archways(f):
    # Low corner at Shuhada, with awnings on the mapped narrow plots.
    b=f.bay((-522.49,-67.24),1.508)
    house(f,b,15.61,3.4,7.87,10,'bridge')
    r=f.bay((-537.23,-74.91),1.485)
    house(f,r,8.66,3.258,4.331,8,'sarai')
    vaulted(f,[(-543.36,-67.61),(-542.36,-55.32),(-539.76,-52.912),(-530,-52.8)],2.849,.18,24.985,4.25,.763)
    vaulted(f,[(-589.62,-72.87),(-588.21,-52.7)],5.02,.371,20.29,4.24,1.11)
    g=sh.Polygon([(-574.2,-70.7),(-580,-70.9),(-580.2,-69.1),(-570,-69.03),(-571.38,-59.6),(-585.,-59.6),(-585.8,-73.5),(-574.1,-73.5)])
    f.solid_poly(g,-.095,6.221,'face')
    pad(f.m,sh.LineString(g.exterior.coords).buffer(.115,join_style=2),6.767,f['light'],6.099,f['buff'])
    for p,q in [((-585.8,-73.5),(-574.1,-73.5)),((-585.,-59.6),(-585.8,-73.5)),((-571.38,-59.6),(-585,-59.6))]:
        b,L=f.span(p,q)
        for x in np.linspace(1.446,L-1.446,4):
            f.panes(b,x-L/2,-.068,1.111,1.684,3.226,'wood','dark',3)
            f.arch(b,x-L/2,-.192,1.684,.122,3.58,.873,4.737,'face',.1,'light',.19,10)
        f.box(b,0,-.071,L+.132,.276,5.83,.219,'light')
    # Ends of the market face the bridge rather than blank walls.
    for j,(u,v,w,H) in enumerate([(-530.417,-38.903,3.835,5.12),(-530.522,-51.531,2.919,4.226)]):
        b=f.bay((u,v),pi/2)
        f.box(b,0,.131,w-.08,.349,-.035,H,'buff',True)
        f.panes(b,0,-.079,.338,w-.577,2.983,'wood','dark',4)
        f.event('books',b,0,-.212,1.591,w-.69,2.39,j)
        f.event('sarainame',b,0,-.224,3.443,w-.391,.681,j)
        f.box(b,0,-.08,w,.218,3.038,.849,'wood')
    # A projecting market entrance and paired lanterns form the narrow
    # side of the covered book market, distinguishable from the mosque.
    t=f.bay((-530.28,-43.531),pi/2)
    f.arch(t,0,0,4.21,.19,3.767,1.386,5.77,'face',.132,'patina',.03,18)
    for k in (-1,1):
        f.box(t,k*2.296,0,.379,.388,-.02,3.865,'buff',True)
        f.box(t,k*2.296,0,.549,.49,3.551,.187,'light')
        f.event('sconce',t,k*2.291,-.391,2.95,.348,.592)
    f.box(t,0,-.129,4.32,.17,5.165,.808,'jade')
    f.event('souq',t,0,-.225,5.57,4.177,.708)

def build(f):
    quay(f)
    # Mutanabbi, OSM node 4425781030. Match the stone footprint to the
    # static bronze in poet.js. Keep the through route to the dock open.
    fore=f.bay((-670.484,-74.303),2.8545)
    f.paving(sh.Polygon(f.rect(fore,0,0,7.63,5.684)),.039,'pale',-.091)
    f.solid.append(f.rect(fore,0,0,4.754,3.913))
    dock(f)
    archways(f)

