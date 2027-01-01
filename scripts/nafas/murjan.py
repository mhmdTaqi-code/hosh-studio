"""Al Rashid, Shorja junction. Local metre system of the NAFAS plan.
Way outlines © OpenStreetMap contributors 1175800746 and 1258026387.
Corner galleries from the historical street photo of Marjan & Abboud.
Facade subdivisions, gate depth and the unrecorded heights are estimates.
"""
from math import pi,cos,sin,atan2
import numpy as np
import shapely as sh
from market import pad,tint

M=[(-187.5,172.8),(-165.5,176.3),(-165.8,182.),(-168.3,185.9),
   (-171.5,188.4),(-175.7,189.9),(-196.3,186.9),(-200.4,182.6),
   (-203.1,177.3),(-204.1,172.4),(-203.7,168.4),(-201.1,166.9),
   (-187.3,168.6)]
# A rounded corner on the stair approach. The west-most corner meets
# the front line of the gallery, clear of the storm channel.
A=[(-254.83,173.12),(-235.84,169.48),(-236.92,190.05),(-255.94,188.16)]
def abboud():
    return sh.Polygon(A).buffer(-2.21,join_style=2).buffer(2.21,quad_segs=6)
def space():
    return sh.union_all([abboud().buffer(.87),sh.Polygon(M).buffer(1.47),
        sh.Polygon([(-204.8,164.02),(-167.8,157.32),(-161,174.93),(-204.7,177)])])

def edges(f,g):
    p=list(sh.orient_polygons(g).exterior.coords)
    for a,b in zip(p,p[1:]):yield f.span(a,b)

def stores(f):
    # Projected white slabs on a recessed, glazed shop level. All storeys
    # turn the corner continuously. The beam profile is one rounded polygon.
    B=f.box
    g=abboud();base=g.buffer(-1.665,quad_segs=6)
    f.solid_poly(base,-.16,5.03,'shadow')
    f.paving(g.buffer(1.175),.048,'tile')
    for i,(b,w) in enumerate(edges(f,base)):
        if w<1.76:continue
        n=max(1,round(w/3.47))
        for j in range(n):
            x=(j+.5-.5*n)*w/n;d=w/n
            f.panes(b,x,-.051,.153,d-.14,3.31,'wood','dark',4)
            B(b,x,-.176,d-.056,.222,3.516,.892,'date')
            f.event('rashidname',b,x,-.297,3.941,d-.155,.678,i+j)
            f.post(b,x-d*.45,-1.299,.19,-.038,4.862,'cream',12,solid=True)
            f.post(b,x-d*.45,-1.299,.264,-.04,.44,'ash',12)
        B(b,0,-.182,w,.306,4.439,.179,'pale')
    for j in range(2):
        z=4.61+j*4.014
        pad(f.m,g.buffer(.207),z+.559,f['chalk'],z,f['cream'])
        pad(f.m,g.buffer(.237),z+.106,f['cream'],z-.041,f['chalk'])
        pad(f.m,g.buffer(-.182),z+4.04,f['pale'],z+.519,f['reveal'])
        for i,(b,w) in enumerate(edges(f,g)):
            count=max(1,round(w/1.002))
            L=w/count
            for k in range(count):
                u=(k+.5-count*.5)*L
                B(b,u,-.016,L+.018,.114,z+.55,3.484,'metal')
                B(b,u,-.081,L-.08,.038,z+.671,3.268,'dark' if (i+j+k)%5 else 'gloss')
                B(b,u-L*.49,-.104,.091,.211,z+.517,3.515,'cap')
            for h in (1.129,3.243):
                B(b,0,-.119,w+.02,.077,z+h,.071,'metal')
            if w>3:
                for k in range(round(w/3)+1):
                    u=(k/round(w/3)-.5)*w
                    B(b,u,-.118,.146,.323,z+.537,3.486,'cream')
    pad(f.m,g.buffer(.358),13.007,f['chalk'],12.659,f['cream'])
    pad(f.m,g,13.079,f['roof'],12.988,f['chalk'])
    pad(f.m,g.difference(g.buffer(-.167)),13.64,f['chalk'],13.067,f['cream'])
    b=f.bay((-247.197,182.994),-.061)
    B(b,0,0,6.471,4.912,13.044,2.274,'pale')
    B(b,0,0,6.806,5.26,15.307,.215,'chalk')
    for i in range(4):B(b,(i-1.5)*1.363,-2.48,1.047,.08,14.116,.759,'dark')
    b,w=f.span(A[0],A[1])
    f.event('abboud',b,0,-.245,4.917,4.78,.54)


def finial(f,b,z,r):
    # Diminishing brass globes and a slim spear.
    f.post(b,0,0,.048*r,z-.28,1.584*r,'brass',10,.027*r)
    for j,k in enumerate((.182,.131,.078)):
        h=z+r*(.144+j*.38)
        f.post(b,0,0,.05*r,h,k*r,'brass',10,k*r)
        f.post(b,0,0,k*r,h+k*r,k*r,'brass',10,.036*r)

def dome(f,b,z,r,scale):
    # OSM parts 1258026362–64. The Oct. street survey shows buff,
    # unglazed domes with a raised, blind-arched central drum.
    n=32
    centre=r>3.34
    H=3.283 if centre else 1.252
    f.post(b,0,0,r*.977,z-.213,H+.14,'sunbrick',n)
    if centre:
        for j in range(24):
            c=f.axes(b,0,0,j*pi/12)
            f.box(c,0,-r*.967,.554,.122,z+.324,2.392,'umber')
            f.box(c,0,-r*.983,.348,.13,z+.354,1.998,'rosebrick')
            f.arch(c,0,-r*1.005,.369,.131,z+2.038,.351,z+2.759,'rosebrick',.112,'sunbrick',.1,8)
            for s in [-1,1]:f.box(c,.331*s,-r*.96,.146,.22,z+.253,2.374,'sunbrick')
    for h,m,R,key in ((-.372,.126,1.012,'rosebrick'),(-.246,.17,1.017,'brick'),(-.076,.09,1.042,'sunbrick')):
        f.post(b,0,0,r*R,z+H+h,m,key,n)
    Z=z+H
    # Closed rings share vertices under the projecting string courses.
    for i in range(13):
        a,t=i*pi/26,(i+1)*pi/26
        def at(j,t):
            radius=r*cos(t)*(1+.12*sin(t))
            return (radius*cos(j*2*pi/n),radius*sin(j*2*pi/n),Z+r*scale*sin(t))
        for j in range(n):
            key=('rosebrick' if (i+j)%5 else 'sunbrick') if i not in (0,2,11) else 'brick'
            f.face(b,[at(j,a),at(j+1,a),at(j+1,t),at(j,t)],key)
    finial(f,b,Z+r*scale,1.061 if centre else .852)

def minaret(f,p):
    b=f.bay(p)
    # Pale shaft above a square brick base, corbelled balcony, pierced rail
    # and rounded brick crown to the left of the entrance in PANO 114725.
    f.box(b,0,0,3.549,3.549,.061,9.79,'tan',True)
    f.box(b,0,0,3.744,3.744,9.804,.32,'light')
    for z,h,r,R,key in [(10,6.919,1.44,1.212,'brick'),(10.17,.378,1.486,1.44,'brick'),
      (16.225,.188,1.25,1.29,'brick'),(16.413,.39,1.29,1.36,'tan'),
      (16.803,1.11,1.36,2.081,'light'),(17.91,.182,2.151,2.151,'gold'),
      (18.09,.213,2.21,2.21,'brick'),(18.293,.148,2.23,2.23,'light'),
      (18.424,3.243,.89,.841,'buff'),(21.66,.361,.889,1.22,'gold'),
      (22.01,.184,1.237,1.237,'brick'),(22.19,1.143,1.22,1.13,'brick'),
      (23.324,.416,1.161,1.205,'gold'),(23.73,.36,1.208,.99,'brick'),
      (24.074,.295,.99,.637,'brick'),(24.367,.173,.637,.12,'brick')]:
        f.post(b,0,0,r,z,h,key,24,R)
    for j in range(24):
        c=f.axes(b,0,0,j*pi/12)
        B=f.box
        B(c,0,-2.115,.111,.109,18.4,.985,'cream')
        B(c,0,-2.117,.587,.156,19.344,.113,'light')
        B(c,0,-1.891,.254,.247,17.503,.395,'face')
        if j%4==0:
            B(c,0,-.863,.344,.082,18.41,1.931,'date')
            B(c,0,-1.349,.311,.102,11.055,3.016,'tan')
    finial(f,b,24.529,1.014)

def gate(f,b):
    # Tapered portal and paired pilasters based on the street elevation.
    B=f.box
    B(b,0,-.177,6.32,.486,.035,10.831,'brick',True)
    B(b,0,-.446,5.993,.149,.128,9.397,'tan')
    B(b,0,-.535,4.196,.196,.104,6.585,'reveal')
    B(b,0,-.665,2.987,.166,.107,4.88,'wood')
    for side in [-1,1]:
        for j in range(4):
            B(b,.716*side,-.771,.1293*10,.068,.172+j*.963,.859,'date')
            B(b,.716*side,-.824,1.116,.058,.26+j*.963,.654,'wood')
        for v,w,d,k in ((2.596,.866,.53,'brick'),(2.924,.269,.618,'gold'),(2.199,.179,.617,'light')):
            B(b,side*v,-.69,w,d,.049,9.178,k)
        B(b,side*1.635,-.824,.176,.142,.1,4.836,'gold')
        B(b,side*1.862,-.737,.119,.142,.1,4.725,'tan')
        B(b,side*.14,-.871,.094,.104,1.126,.738,'brass')
        f.event('sconce',b,side*2.573,-1.106,2.882,.287,.604)
    f.arch(b,0,-.763,2.979,.314,3.819,1.114,5.156,'tan',.142,'light',.293,16)
    f.arch(b,0,-.736,4.196,.432,4.823,2.714,9.291,'brick',.293,'light',.358,22)
    f.arch(b,0,-1.023,4.663,.198,4.823,2.983,9.318,'brick',.104,'tan',.358,22,True)
    for i in range(-7,8):
        x=i*.327
        f.face(b,[(x-.159,-.973,8.57),(x,-.974,8.778),(x+.159,-.973,8.57),(x,-.974,8.362)],'tan')
    for z,w,h,key in [(9.21,6.31,.223,'gold'),(9.427,6.34,.716,'blue'),(10.109,6.51,.114,'light'),(10.215,6.52,.43,'brick'),(10.641,6.82,.245,'light')]:
        B(b,0,-.65,w,.981,z,h,key)
    f.event('murjan',b,0,-1.149,9.765,4.376,.65)


def prayer(f):
    f.materials.update({k:tint(f.m,c) for k,c in {
        'brick':[192,146,107],'rosebrick':[203,161,137],'sunbrick':[213,175,148]
    }.items()})
    g=sh.Polygon(M)
    B=f.box
    f.paving(g.buffer(1.51,quad_segs=4),.057,'tile')
    f.solid_poly(g,-.167,8.511,'buff')
    # The stock extrusion over the northern end represented the block,
    # not the street elevation. Retain its rear extent as a service wing.
    m=f.m
    if 361038 in m.ids:
        m.changes[361038]=np.empty((0,10),'<f4')
        back=sh.Polygon([(-208,184.41),(-178.36,188.74),(-187.56,200.029),(-209.62,197.84)])
        back=back.difference(g.buffer(.36))
        if back.geom_type=='Polygon':
            f.solid_poly(back,-.191,5.23,'face')
            pad(m,back.buffer(.128),5.22,f['roof'],5.006,f['light'])
            for b,w in edges(f,back.simplify(.43)):
                if w<4:continue
                n=round(w/3.282)
                for j in range(n):f.panes(b,(j+.5-n*.5)*w/n,-.081,1.13,1.432,2.242,'umber','dark')
    pad(f.m,g.buffer(.202,join_style=2),8.469,f['roof'],8.169,f['light'])
    pad(f.m,g.difference(g.buffer(-.233)),8.948,f['light'],8.423,f['gold'])
    for i,(p,q) in enumerate(zip(M,M[1:]+M[:1])):
        b,w=f.span(p,q)
        B(b,0,-.079,w+.084,.167,.009,.862,'umber')
        B(b,0,-.078,w+.061,.169,7.729,.443,'brick')
        if i==11:
            gate(f,b)
            X=[-4.926,4.926]
        else:
            n=max(1,round(w/3.335))
            X=[w*(j+.5-.5*n)/n for j in range(n)]
            if w<2.49:continue
        for j,x in enumerate(X):
            d=min(2.02,w/len(X)-.52)
            f.panes(b,x,-.044,1.424,d,3.64,'umber','dark' if i in (0,11,12) else 'reveal',4)
            B(b,x,-.066,d,.129,5.058,.719,'reveal')
            f.arch(b,x,-.168,d,.236,4.786,1.184,6.601,'buff',.177,'light',.317,14)
            for s in [-1,1]:
                B(b,x+s*(d*.5+.092),-.167,.18,.21,1.151,3.641,'light')
                B(b,x+s*(d*.5+.221),-.119,.097,.138,1.152,5.49,'tan')
            B(b,x,-.182,d+.467,.244,1.089,.166,'light')
            B(b,x,-.169,d+.582,.203,6.612,.122,'gold')
            B(b,x,-.138,d+.219,.196,6.859,.389,'tan')
            for k in range(-3,4):
                B(b,x+k*.242,-.125,.131,.125,7.697,.501,'tan')
    # Main dome on the prayer hall and smaller flanking domes.
    for p,r in [((-186.01,183.817),3.392),((-192.854,182.997),3.19),((-179.132,184.664),3.191)]:
        dome(f,f.bay(p),8.421,r,.742 if r>3.34 else .881)
    minaret(f,(-199.58,171.51))
    seat=f.bay((-184.4,161.2),-.15)
    for j in [-1,0,1]:
        f.box(seat,j*6,0,3.853,1.338,-.064,.563,'light',True)
        f.box(seat,j*6,0,3.648,1.193,.493,.088,'shadow')
        f.tree(f.xy(seat,j*6,0),4.835+.4*j,3.2,0,.574)

def build(f):
    stores(f)
    prayer(f)
    vendors(f)


def vendors(f):
    # Temporary canopies on the east side of the junction. Keep a clear run
    # from the curb to the doors, including the main axis beneath the minaret.
    for i,(x,y,a,r) in enumerate([(-184.82,165.91,-.226,3.35),
                                 (-175.42,162.78,-.127,4.14),
                                 (-170.86,162.46,-.049,3.49),
                                 (-165.13,166.29,.37,3.72)]):
        b=f.bay((x,y),a)
        z=.044
        if i==1:
            for dx in [-1,1]:
                for dy in [-1,1]:
                    f.post(b,dx*1.878,dy*1.129,.029,-.11,2.454,'metal',8,solid=True)
            for side in [-1,1]:
                f.box(b,0,side*1.137,3.868,.043,2.297,.059,'metal')
                for k in range(-4,5):
                    j=k*.453
                    b.slab(j,side*.631,.453,1.267,2.652,.053,f['chalk' if k%2 else 'blue'],-.647*side)
                    f.box(b,j,side*1.263,.453,.025,2.192,.146,'chalk' if k%2 else 'blue')
                f.face(b,[(side*2.034,-1.26,2.34),(side*2.034,0,2.985),(side*2.034,1.26,2.34)],'blue')
                f.face(b,[(side*2.034,1.26,2.34),(side*2.034,0,2.985),(side*2.034,-1.26,2.34)],'blue')
        else:
            f.event('cloth',b,0,.102,z,r,3.083-i*.037,i+1)
            f.solid.append(f.rect(b,0,.102,.11,.11))
        w=r*.696
        f.solid.append(f.rect(b,0,-.569,w,.857))
        f.event('counter',b,0,-.569,z,w,.857,i)
        for side in [-1,1]:
            f.box(b,side*w*.445,-.569,.087,.782,-.09,.848,'wood')
        f.box(b,0,-.569,w,.815,.667,.077,'oak')
        f.box(b,0,-.955,w-.038,.03,.161,.53,'date')
        f.box(b,0,-.973,w-.179,.033,.213,.412,'oak')

