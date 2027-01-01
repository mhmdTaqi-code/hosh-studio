"""Fit the corner of the North Court to the four measured Revit floor plates.

The decorative balcony family used a different storey height. Preserve the
rhythm of its bays, giving them usable thresholds, paired returns and piers.
Coordinates are in the same rotated survey frame as the adjoining loggia.
"""
from math import sin, cos, pi
import numpy as np
from fronts import Infill
from loggia import parts
from oldtown import Fabric

def finish(model, Bay):
    f=Infill(model,Bay)
    g=Fabric(model,Bay)
    g.materials.update(white=f.wall, arris=f.light, iron=f.metal, edge=f.trim)

    # These are whole connected pieces, not cuts across the flower boxes or
    # furniture in other wings that use the same Revit type/material.
    for i in (786583,786584,786585,786586,786589,786590,786592,786594,
              786596,786600,786601,786603,786605,786606,786618,786619,
              786620,786621,786622,786623,786568,786617,786607):
        if i not in model.ids:continue
        data=model.edit(i)
        v=data[:,1:].reshape(-1,3,3)
        keep=np.ones(len(v),bool)
        for group in parts(v):
            lo,hi=v[group].min((0,1)),v[group].max((0,1))
            x,y,z=(hi+lo)*.5
            if ((-172<x<-130 and -71<y<-43) or (-154<x<-135 and -87.3<y<-83)
               or (i==786568 and -161<x<-156 and -95<y<-92 and 7.9<z<8.28)):
                keep[group]=False
        model.changes[i]=data[keep]

    # The freestanding timber pergola previously leaned into the first
    # balcony. Shorten its end *including* the beam ends and columns as
    # one local transform. Keep its west posts, the paving and seat plan.
    data=model.edit(786484)
    v=data[:,1:].reshape(-1,3,3)
    axis=np.array([.991998,-.126251])
    anchor=np.array([-179.23,-61.86])
    for group in parts(v):
        lo,hi=v[group].min((0,1)),v[group].max((0,1))
        x,y,z=(hi+lo)*.5
        if not (-180.1<x<-165.7 and -63.7<y<-49.6 and hi[2]>6.4 and hi[2]<7.11):continue
        xy=v[group,:,:2]
        u=(xy-anchor)@axis
        # Compress only the last 5.8 m bay, clear both balcony brackets.
        xy-=np.clip((u-5.85)/(11.57-5.85),0,1.04)[:,:,None]*1.512*axis
        v[group,:,:2]=xy
    data[:,1:]=v.reshape(-1,9)
    # Retain the single new guard at the slab edge. Remove the second,
    # inset railing which was 700 mm behind it at only the first storey.
    for i in (786444,786445,786562):
        data=model.edit(i)
        v=data[:,1:].reshape(-1,3,3)
        x,y,z=v.mean(1).T
        use=(x>-168.53)&(x<-133.85)&(abs(y+.0+66.55-.14753*(x+151.15))<.45)&(z>3.98)&(z<5.02)
        model.changes[i]=data[~use]
    faces=[i for i in (786477,786479,786482,786483,786495,786508,786510,786511,
                        786512,786513,*range(786541,786562)) if i in model.ids]
    def outer(b,l,lo,top,d=.92):
        b.remove(faces,l+.06,d,lo,top)
    def segment(b,u,v,x,y,h,w,height,mat):
        bay,d=g.span(g.xy(b,u,v),g.xy(b,x,y))
        bay.slab(0,0,d+.016,w,h,height,mat)
    def balcony(b,u,z,r=1.413):
        # A shallow segment of a circle, attached by a broad chord. Fit a
        # rolled handrail, a lower band, narrow uprights and two brackets.
        curve=[(u+r*cos(a),-.08-.905*sin(a)) for a in np.linspace(0,pi,17)]
        for h,key in [(z-.163,'edge'),(z+.006,'white')]:
            g.face(b,[(x,y,h) for x,y in curve],key)
        for j,((x,y),(X,Y)) in enumerate(zip(curve,curve[1:])):
            g.face(b,[(x,y,z-.164),(X,Y,z-.164),(X,Y,z+.009),(x,y,z+.009)],'arris')
            segment(b,x,y,X,Y,z-.139,.047,.056,f.trim)
            for base,d,h,col in [(.085,.038,.044,f.metal),(.885,.035,.038,f.metal),(1.042,.059,.047,f.metal)]:
                segment(b,x,y,X,Y,base+z,d,h,col)
            for v in [0,.5]:
                w=.039 if j%4==0 and not v else .021
                b.slab(x+(X-x)*v,y+(Y-y)*v,w,w,z,w+1.042,f.metal)
        b.slab(u-r,-.08,.049,.058,z,1.06,f.metal)
        for s in [-1,1]:
            b.slab(u+s*.77,-.421,.182,.676,z-.302,.141,f.wall)
            b.slab(u+s*.77,-.273,.158,.434,z-.481,.204,f.trim)
            b.slab(u+s*.77,-.146,.136,.221,z-.63,.17,f.wall)
    def lintel(b,l,z):
        b.slab(0,0,l+.075,.384,z-.445,.449,f.wall)
        b.slab(0,-.107,l+.119,.323,z-.176,.134,f.light)
        b.slab(0,-.118,l+.10,.23,z-.252,.07,f.trim)
    def guard(b,l,z):
        n=int(np.ceil(l/1.67))
        b.slab(0,.09,l,.122,z-.006,.137,f.trim)
        b.slab(0,.09,l,.086,z+1.009,.072,f.metal)
        b.slab(0,.09,l,.092,z+1.072,.03,f.wood)
        for j in range(n):
            x=(j+.5-n/2)*l/n
            b.slab(x,.088,l/n-.026,.022,z+.13,.882,f.vision)
            b.slab(x-l/(2*n),.09,.046,.091,z+.07,.97,f.metal)
        b.slab(l*.5,.09,.057,.091,z+.07,.97,f.metal)
    def bay_wall(b,x,width,z,sill,h,w,transparent=False):
        if sill>.008:b.slab(x,0,width,.29,z-.007,sill+.011,f.wall)
        b.slab(x,0,width,.29,z+sill+h-.012,3.737-sill-h,f.wall)
        for side in (-1,1):
            b.slab(x+side*(width+w)*.25,0,(width-w)*.5+.007,.292,z+sill-.007,h+.011,f.wall)
            b.slab(x+side*(w*.5+.041),-.104,.109,.218,z+sill-.03,h+.086,f.light)
        f.casement(b,x,.039,w,z+sill,h,f.vision if transparent else f.glass,2 if w<2.1 else 3)
        if sill<.12:
            for s in [-1,1]:
                b.slab(x+s*.069,-.01,.024,.053,z+.967,.444,f.brass)

    def facade(a,c,n,n_bal,stories,ledge=True):
        b,l=f.between(a,c)
        outer(b,l,-.015,stories*4+.033)
        t=l/n
        for j in range(n):
            x=(j+.5-.5*n)*t
            for k in range(stories):
                z=k*4
                if k and j>=n-n_bal:
                    bay_wall(b,x,t,z,.016,2.816,1.772)
                    balcony(b,x,z,min(1.36,.35*t))
                elif k:
                    bay_wall(b,x,t,z,.78,2.181,min(2.366,t*.678))
                else:
                    bay_wall(b,x,t,-.046,.431,2.741,t*.684)
                b.slab(x-t*.5+.043,-.11,.156,.174,z+.036,3.564,f.wall)
        for z in range(4,stories*4+1,4):lintel(b,l,z)
        if not ledge:return
        b.slab(0,.048,l+.064,.302,4*stories-.021,.68,f.wall)
        b.slab(0,.048,l+.138,.395,4*stories+.656,.076,f.light)
    NW=(-166.28,-51.28);NE=(-132.83,-54.64)
    SW=(-168.14,-69.76);SE=(-133.84,-64.70)
    facade(NE,NW,8,6,3)
    facade(NW,(-167.52,-63.67),3,3,3)
    facade(SE,NE,3,0,3)
    b,l=f.between(SW,SE)
    outer(b,l,-.067,4.115)
    # Remove dead thresholds and a tiled infill in front of the display room.
    f.relative(b,0,2.44).remove(faces,11.01,5.861,-.05,3.818)
    A=(-155.25,-67.92);B=(-134.19,-64.81);C=(-132.,-86.56);D=(-153.47,-85.63)
    # Place columns at the projected ends of the long span, never through a
    # door. The upper level is an open planted gallery, not a blind wall.
    for z in (4,8,12):
        lintel(b,l,z)
    for side in ((SW,(-167.52,-63.67)),(SW,SE)):
        rail,L=f.between(*side)
        for z in (4,8,12):guard(rail,L,z)
    for side in ((A,B),(B,C),(C,D),(D,A)):
        head,L=f.between(*side)
        head.slab(0,0,L+.137,.322,11.538,.431,f.wall)
        head.slab(0,.021,L+.15,.366,11.81,.083,f.trim)
    # The arch spans all of the opening, including the vision lights.
    count=9;t=l/count
    for j in range(count+1):
        x=(j-.5*count)*t
        b.slab(x,.074,.457,.479,-.067,3.777,f.wall)
        b.slab(x,.074,.526,.543,.009,.319,f.trim)
        b.slab(x,.074,.489,.504,2.214,.098,f.light)
        b.slab(x,.104,.345,.343,3.887,7.989,f.wall)
        for z in (4,8):
            b.slab(x,.095,.409,.409,z+.005,.167,f.light)
            b.slab(x,.095,.488,.488,z+3.371,.192,f.light)
        if j==count:continue
        u=x+.5*t
        g.arch(b,u,.017,t-.439,.327,2.294,1.194,3.574,'white',.103,'arris',n=20)
        window_width=t-.439
        if abs(j-4)==1:
            f.casement(b,u,.315,window_width+.052,.08,3.522,f.vision,4,False)
        elif j==4:
            door=f.relative(b,u,.277)
            door.frame(2.15,.229,.024,2.414)
            f.casement(b,u,.289,window_width+.059,2.461,1.127,f.vision,4,False)
            for s in (-1,1):
                f.casement(b,u+s*(window_width+2.15)*.25,.312,(window_width-2.15)*.5+.047,.008,2.44,f.vision,1,False)
            door.slab(0,0,2.48,.876,-.059,.083,f.stone)
        else:
            f.casement(b,u,.211,window_width+.075,.103,3.498,f.glass,4,False)
        if j!=4:b.slab(u,.148,t-.427,.378,-.071,.212,f.trim)
    # Mitred plinth, back and returns for the small photography room.
    b.slab(0,2.761,11.261,5.268,-.108,.128,f.stone)
    b.slab(0,5.377,11.222,.176,.013,3.868,f.wall)
    b.slab(0,5.287,11.202,.092,.018,.152,f.trim)
    b.slab(0,2.739,11.208,5.384,3.692,.192,f.light)
    for s in (-1,1):
        b.slab(5.511*s,2.764,.167,5.317,.015,3.866,f.wall)
        b.slab(5.407*s,2.764,.086,5.316,.019,.174,f.trim)
    west,L=f.between((-167.52,-63.67),SW)
    for x in (-L*.5,0,L*.5):
        west.slab(x,.093,.325,.352,-.08,11.97,f.wall)
    for z in (4,8,12):lintel(west,L,z)
    # Complete the facing wing without closing the first-floor passage
    # around its west corner. The second-floor setback stays open.
    edge=(-131.56,-86.58); setback=(-145.34,-85.93)
    facade(edge,(-153.38,-85.53),5,0,2,False)
    rear,l=f.between(edge,setback)
    outer(rear,l,8.03,12.19)
    for j in (-1,0,1):
        bay_wall(rear,j*l/3,l/3,8,.78,2.138,2.429)
    lintel(rear,l,12)
    rear.slab(0,.089,l,.28,11.93,.743,f.wall)
    rear.slab(0,.089,l+.135,.359,12.668,.081,f.light)
    post,h=f.between(setback,D)
    for x in (-h*.5,0,h*.5):
        post.slab(x,.054,.315,.337,8,3.778,f.wall)
    guard(post,h,8)

