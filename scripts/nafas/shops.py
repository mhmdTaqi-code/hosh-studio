"""Fit the small bays of the hotel courtyard (plate 03, axes P–X).

Local y points inside. The masonry arches and the cross-alleys remain
open. The shopfront and the track of the sliding leaves are separate
planes. Dimensions are clear of the piers, including the stair returns.
"""
from math import pi,ceil

# Centre, frontage width, depth, floor, entrance side, use.
bays=[
    (-350.32,56.86,6.60,7.80,.018,1,'cafe'),
    (-350.26,80.26,6.54,7.62,.018,1,'books'),
    (-350.33,102.52,5.86,7.56,.018,1,'fabric'),
    (-324.77,68.42,6.65,6.12,-.030,-1,'meeting'),
    (-324.77,56.95,6.04,6.38,-.030,-1,'suite'),
    (-313.02,56.94,5.97,6.00,.018,1,'tea'),
    (-313.02,44.38,8.80,6.14,-.030,1,'foyer'),
    (-313.04,31.05,7.10,6.12,-.030,1,'suite'),
    (-324.47,19.07,5.80,6.28,-.030,-1,'suite'),
    (-313.07,19.07,5.80,6.28,-.030,1,'suite'),
]
labels={'cafe':('bridgename',1),'books':('rashidname',1),
        'fabric':('bridgename',0),'tea':('bridgename',2)}

def build(f):
    for x,y,w,d,z,side,use in bays:
        b=f.bay((x,y),side*pi/2)
        ceiling=3.435 if x<-340 else 2.868
        u=w/2
        v=d/2
        if x<-340:
            f.box(b,0,0,w+.32,d+.32,ceiling,.149,'cream')
            f.box(b,0,0,w+.43,d+.43,ceiling+.149,.038,'pale')

        def window(e,left,right,private=False):
            span=right-left
            mid=(left+right)*.5
            f.box(e,mid,0,span,.174,z-.021,.248,'pale')
            f.solid.append(f.rect(e,mid,0,span,.258))
            f.box(e,mid,0,span,.193,z+.227,.061,'wood')
            f.face(e,[(left,0,z+.288),(right,0,z+.288),(right,0,z+2.21),(left,0,z+2.21)],'glaze')
            count=ceil(span/1.43)
            for i in range(1,count):
                f.box(e,left+i*span/count,0,.046,.098,z+.288,1.922,'metal')
            f.box(e,mid,0,span,.076,z+1.855,.046,'metal')
            if private:
                f.box(e,mid,.061,span,.044,z+.288,1.56,'cream')
                for k in range(count):
                    f.box(e,left+(k+.5)*span/count,.031,.074,.018,z+.288,1.56,'tile')
            f.box(e,mid,0,span,.161,z+2.21,.072,'metal')

        # Corner posts at all four ends. A solid rear wall backs the display.
        for i in (-1,1):
            for j in (-1,1):
                f.box(b,i*u,j*v,.185,.185,z-.02,ceiling-z+.02,'pale',True)
            e=f.axes(b,i*u,0,i*pi/2)
            window(e,-v+.0925,v-.0925,use=='suite')
            f.box(e,0,0,d-.185,.164,z+2.282,ceiling-z-2.282,'cream')
        f.box(b,0,v,w-.185,.168,z-.014,ceiling-z+.014,'cream',True)
        front=f.axes(b,0,-v)
        for s in [-1,1]:
            l,r=sorted([s*.856,s*(u-.0925)])
            window(front,l,r,use=='suite')
        track=f.axes(front,0,-.106)
        track.frame(1.72,.194,z,2.252)
        f.box(front,0,0,w-.185,.165,z+2.282,ceiling-z-2.282,'cream')
        f.box(front,0,-.13,w-.175,.095,z+2.299,.425,'date')
        f.box(front,0,-.159,w-.174,.071,z+2.73,.031,'brass')
        if use in labels:
            key,i=labels[use]
            f.event(key,front,0,-.189,z+2.515,2.423,.374,i)
        else:
            for k in (-1,0,1):
                f.box(front,k*.187,-.188,.089,.021,z+2.463,.089,'brass')

        # Furnish inside the surveyed footprints, retaining a central aisle.
        def item(a,c,A,C,h,t,key,solid=False):
            f.box(b,a,c,A,C,z+h,t,key,solid)
        for t in [-1,1]:
            item(t*u*.52,0,.132,d-.624,ceiling-z-.091,.091,'wood')
            item(t*u*.52,0,.075,d-.766,ceiling-z-.103,.012,'chalk')
        if use=='books':
            item(0,v-.277,w-.419,.373,.0,2.33,'wood',True)
            for k in [-1,1]:
                f.event('books',b,k*(w-.535)/4,v-.483,z+1.166,(w-.634)*.5,2.145,3+k)
            item(0,v-.476,.069,.077,.0,2.33,'oak')
        elif use=='meeting':
            item(0,v-.127,4.117,.079,.74,1.788,'metal')
            item(0,v-.171,4.003,.022,.802,1.662,'chalk')
        else:
            item(0,v-.19,w-.411,.207,0,2.354,'wood')
            for j in (-1,0,1):
                item(j*w*.296,v-.321,w*.27,.07,.49,1.664,'tile')
                item(j*w*.296,v-.372,w*.243,.035,.596,1.449,'jade' if j==0 else 'oak')

        if use in ('books','fabric','tea','cafe','foyer'):
            item(0,v-1.31,w*.591,.753,0,.908,'wood',True)
            item(0,v-1.31,w*.607,.815,.908,.059,'pale')
            for k in range(-7,8):
                item(k*.036*w,v-1.70,.056,.043,.093,.751,'oak')
            if use=='fabric':
                # The textile atlas includes a stack of folded goods at 0.73 m.
                f.event('counter',b,0,v-1.31,z+.273,w*.506,.289,3)
        if use=='suite':
            for i in [-1,1]:
                item(i*u*.58,v-1.45,1.243,2.031,0,.242,'wood',True)
                item(i*u*.58,v-1.45,1.213,2.026,.242,.233,'chalk')
                item(i*u*.58,v-2.09,1.219,.708,.475,.031,'jade')
                item(i*u*.58,v-.783,.857,.42,.475,.135,'cream')
        if use in ('tea','cafe','meeting','foyer'):
            for i in [-1,1]:
                for t in ([-1,1] if use in ('cafe','meeting') else [0]):
                    a,c=i*u*.575,t*1.009-.61
                    item(a,c,.683,.675,.681,.063,'oak',True)
                    item(a,c,.106,.106,.0,.681,'date')
                    for s in [-1,1]:
                        item(a,c+.607*s,.478,.435,.0,.352,'wood',True)
                        item(a,c+.607*s,.488,.449,.352,.099,'jade')
                        item(a,c+.814*s,.491,.06,.449,.336,'wood')

