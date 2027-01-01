"""Complete the rounded historic Rafidain block with a single perimeter.
The 1950s street frontage informs the form. The two court returns are
interpreted continuations of the street bays in the interactive model.
"""
import math
import numpy as np
import shapely as sh
from market import tint,pad

def restore(model,Bay):
    wall=tint(model,[214,196,166])
    pale=tint(model,[231,219,198])
    cream=tint(model,[223,209,184])
    apron=tint(model,[198,183,157])
    base=tint(model,[164,149,123])
    brass=tint(model,[152,116,71])
    casing=tint(model,[75,74,64])
    transom=tint(model,[118,140,136],6)
    glass=[tint(model,rgb,6) for rgb in ([87,126,130],[91,125,130],[107,141,142],[79,113,121])]
    a=.101
    c=math.cos(a);s=math.sin(a)
    rot=np.array([[c,s],[-s,c]])
    anchor=np.array([-110.16,98.37])
    def world(x,y):return np.array([x,y])@rot+anchor
    def bay(x,y,ang=0):return Bay(model,*world(x,y),math.cos(a+ang),math.sin(a+ang))
    org=bay(0,0)
    # One clockwise path for the curved drum, floor edges, horizontal fins,
    # pavement, glazing reveals, flashing and the roof. No square roof cap
    # past the radius. Co-linear spans are kept long for the mobile viewer.
    P=[(-18,23.2)]
    P.extend((8+10*math.sin(i*math.pi/30),13.2+10*math.cos(i*math.pi/30))for i in range(16))
    P.extend([(18,-22.63),(-18,-22.63)])
    P=np.array(P)
    run=np.roll(P,-1,axis=0)-P
    lengths=np.linalg.norm(run,axis=1)
    u=run/lengths[:,None];v=np.c_[-u[:,1],u[:,0]]
    mitre=(np.roll(v,1,axis=0)+v)
    mitre/=np.sum(mitre*v,axis=1)[:,None]
    def ring(offset):return (P+offset*mitre)@rot+anchor
    def strip(inner,outer,z,h,m):
        p=ring(inner);q=ring(outer)
        for i in range(len(p)):
            j=(i+1)%len(p)
            A,B,C,D=p[i],p[j],q[j],q[i]
            def face(x,y,t,r):model.added.extend(([m,*x,*y,*t],[m,*x,*t,*r]))
            if h>.0:
                face((*D,z),(*C,z),(*C,z+h),(*D,z+h))
                face((*B,z),(*A,z),(*A,z+h),(*B,z+h))
            face((*A,z),(*B,z),(*C,z),(*D,z))
            if h>.0:face((*D,z+h),(*C,z+h),(*B,z+h),(*A,z+h))
    # Entrance portico and colonnade. Separate plinth below the display
    # glazing. Pedestrians can round the entire exterior footprint.
    strip(-.89,1.705,-.088,.142,apron)
    strip(1.705,1.873,-.033,.089,base)
    strip(-.94,-.374,.015,.481,base)
    strip(-.78,-.29,.46,.081,brass)
    strip(-.89,-.22,3.998,.587,cream)
    strip(-.94,1.859,4.548,.461,wall)
    strip(1.839,1.934,4.878,.161,pale)
    strip(1.68,1.86,4.525,.061,base)
    for k in range(4):
        z=5.07+4.77*k
        strip(-.896,.324,z-.068,.901,pale)
        strip(.315,.385,z+.704,.133,cream)
        strip(-.462,-.228,z+.808,.102,brass)
        for h in (2.27,2.855,3.44,4.025,4.61):
            strip(-.332,.427,z+h,.102,wall)
    # Doors and paired mullions are co-ordinated with their own tangent.
    for i,(p,(dx,dy),normal,L) in enumerate(zip(P,u,v,lengths)):
        n=round(L/1.043)
        angle=math.atan2(dy,dx)
        pitch=L/n
        for j in range(n):
            m=bay(*(p+u[i]*(j+.5)*pitch),angle)
            # Bowed return has an outward 3cm overlap only inside the jamb.
            hgap=.024 if n>1 else .041
            m.slab(0,-.528,pitch+hgap,.157,.472,3.61,glass[1])
            m.slab(0,-.409,pitch+.013,.086,2.80,.079,brass)
            m.slab(0,-.412,pitch+.01,.086,1.07,.066,casing)
            m.slab(-pitch/2,-.436,.077,.262,.37,3.83,casing)
            for k in range(4):
                z=5.07+4.77*k
                m.slab(0,-.46,pitch+.031,.183,z+.84,3.914,glass[(j*5+7*k+i)%4])
                m.slab(0,-.35,pitch+.012,.064,z+2.256,.075,casing)
                m.slab(-pitch/2,-.083,.128,1.102,z+.78,4.025,cream)
                m.slab(-pitch/2,.426,.135,.069,z+.85,3.937,pale)
        # Spaced piers, centred under the slab and clear of the sign.
        count=round(L/3.15)
        if n==1:count=int(i%3==2)
        for j in range(count):
            point=p+u[i]*((j+.5)*L/count)+1.23*normal
            if i==0 and abs(point[0]+4)<1.53:continue
            post=bay(*point,angle)
            for w,d,z,h,mat in [(.42,.437,.058,4.51,cream),(.528,.546,.049,.349,base),(.474,.496,.395,.078,brass),(.526,.572,4.34,.265,pale)]:
                post.slab(0,0,w,d,z,h,mat)
        for j in range(max(1,round(L/2.17))):
            post=bay(*(p+u[i]*(L*j/max(1,round(L/2.17)))),angle)
            post.slab(0,-.242,.056,.056,24.6,.833,casing)
    for j in (0,17,18):
        corner=bay(*P[j])
        corner.slab(0,0,.66,.66,.025,24.225,cream)
        corner.slab(0,0,.77,.77,.02,.39,base)
    pad(model,sh.Polygon(ring(.014)),24.179,apron,24.024,cream)
    strip(-.758,.374,24.108,.522,pale)
    strip(-.815,.405,24.598,.083,cream)
    strip(-.285,-.206,25.321,.103,casing)
    # Signs align to the primary frontage, with a glazed two-leaf entrance.
    org.slab(-4,23.344,8.184,.344,3.034,1.26,brass)
    for side in (-1,1):
        x=-4+side*.846
        org.slab(x,23.129,1.689,.169,.044,2.91,transom)
        org.slab(x,23.229,1.726,.056,.172,.113,brass)
        org.slab(x,23.231,1.77,.047,2.816,.132,brass)
        org.slab(-4+1.738*side,23.141,.094,.27,.037,2.99,brass)
        org.slab(-4+.144*side,23.28,.055,.078,.788,.864,brass)
    org.slab(-4,23.24,.067,.055,.051,2.87,casing)
    # Screen the small roof plant enclosure and place secondary flashings.
    org.slab(-8,-2,11.46,8.35,24.13,2.73,wall)
    org.slab(-8,-2,11.78,8.7,26.78,.21,pale)
    for j in range(3):
        x=-.88+j*3.63
        org.slab(x,-13.02,2.86,4.56,24.172,.36,base)
        org.slab(x,-13.02,2.48,3.95,24.489,1.29,cream)
        org.slab(x,-13.02,2.56,4.03,25.73,.14,pale)
        for k in range(12):
            org.slab(x,-14.476+k*.261,2.07,.135,25.866,.053,casing)
    for i in range(6):
        org.slab(-8,-6.183,8.2,.206,24.726+i*.25,.077,brass)
    # Check continuity at the four levels and the convex return.
    assert sh.Polygon(ring(-.9)).is_valid and sh.Polygon(ring(1.934)).is_valid
    assert max(lengths)<46 and min(lengths)>1.02

