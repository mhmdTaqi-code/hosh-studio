"""River court, sheet 01. Recover the dropped stepped quay and its lower grade.
The upper promenade and the two courts have different walk surfaces.
"""
import numpy as np
import math
from survey import geo
def quay_bed(model,stone):
    """Grade the east palm bed from the upper path to the lower quay."""
    from loggia import parts
    # The survey contains three different outlines: a 20 mm turf cap, a
    # rectangular backing that stops short, and a disconnected kerb skin.
    # Replace only these parts, leaving the stairs and paving in the same IDs.
    for eid in (785520,785566,785528):
        f=model.edit(eid)
        v=f[:,1:].reshape(-1,3,3)
        keep=np.ones(len(f),bool)
        for ids in parts(v):
            lo,hi=v[ids].min((0,1)),v[ids].max((0,1))
            if lo[0]>396.94 and lo[1]>-124.28 and hi[1]<-119.76 and .20<hi[2]<.29:
                keep[ids]=False
        if eid==785520:
            turf=int(f[~keep][0,0])
        model.changes[eid]=f[keep]

    # Preserve the bends of both paths. The turf is just 10–18 mm proud
    # of the two finishes; the exposed ends return into the paving.
    north=[(396.955,-119.931),(430.5,-121.656),(434.5,-121.780),(436.5,-121.789)]
    south=[(396.954,-122.412),(426.5,-123.933),(432.5,-124.215),(436.5,-124.269)]
    def strip(rows,finish):
        def quad(a,b,c,d,m):
            model.added.extend([[m,*a,*b,*c],[m,*a,*c,*d]])
        def foot(p):return (*p[:2],-.024)
        def side(a,b):quad(a,foot(a),foot(b),b,stone)
        for (a,b),(d,c) in zip(rows,rows[1:]):
            quad(a,d,c,b,finish)
            quad(foot(a),foot(b),foot(c),foot(d),stone)
            # One common seam where kerb and lawn touch, no buried double faces.
            if finish==turf or a[0]<401.10:side(a,d)
            if finish==turf:
                quad(c,(*c[:2],.23),(*b[:2],.23),b,stone)
            else:side(c,b)
        side(*rows[0][::-1])
        side(*rows[-1])
    X=[396.955,401.10,426.5,430.5,432.5,434.5,436.5]
    inner=np.interp(X,*zip(*north))
    outer=np.interp(X,*zip(*south))
    strip([((x,y,.23),(x,y+.16,.23)) for x,y in zip(X,inner)],stone)
    strip([((x,l,.048),(x,u,.24)) for x,l,u in zip(X[1:],outer[1:],inner[1:])],turf)

def restore(model,Bay):
    def tint(rgb,kind=0):
        p=[kind,*rgb]
        if p not in model.palette:model.palette.append(p)
        return model.palette.index(p)
    trim=tint([240,237,226]);plinth=tint([190,179,158])
    pale=tint([222,212,194]);sand=tint([213,200,178]);edge=tint([179,159,129])
    lawn=tint([119,145,76]);iron=tint([79,76,67]);brass=tint([154,120,74])
    # Recover the full stepped section, not the four tall placeholder
    # platforms. It includes the east stair between the two waterside paths.
    bounds=(332.50,448.24)
    block=Bay(model,sum(bounds)*.5,-132,1,0)
    block.remove((843998,843999,844000,844001),bounds[1]-bounds[0],40,-6,.44)
    from riversteps import extend
    extend(model,lawn,edge,sand)
    col={785523:lawn,785527:edge,785533:pale,785535:sand}
    f,m=geo(785564)
    rows=np.c_[np.array([col[j] for j in m]),f.reshape(-1,9)]
    # Keep a work span so the slot for the western stair also cuts
    # the recovered terraces. They meet the promenade at 0.03m.
    key=843998
    model.changes[key]=np.concatenate((model.edit(key),rows.astype('<f4')))
    f,m=geo(785524)
    model.added.extend([[lawn,*row]for row in f.reshape(-1,9)])
    # Finish the old black 5m wide strip as linear jointed stone.
    if 835488 in model.ids:
        f,m=geo(835488)
        body=model.edit(835488)
        tag=model.palette
        g=body[:,1:].reshape(-1,3,3)
        mask=(g[:,:,2].max(1)<.11)&(np.ptp(g[:,:,0],axis=1)>20)
        body[mask,0]=tint([165,159,143])
    quay_bed(model,edge)
    Bay(model,398.17,-121.49,1,0).remove((785520,785566,785599),5.84,3.66,-1,.4)
    doorstep=Bay(model,399.0,-121.5,1,0)
    doorstep.slab(0,0,4.20,3.68,-.625,.661,pale)
    for side in (-1,1):
        doorstep.slab(0,1.79*side,4.20,.114,.034,.044,edge)
    # West: 20 risers between the two original elevations. Two granite
    # returns set into the old terracing. The handrail follows every step.
    lo=343.58
    width=3.30;run=7.52
    x=lo-run/2; y=-121.41
    cut=Bay(model,x,y,1,0)
    cut.remove((key,785931,835488,785594),run+.015,width+.18,-3.36,.34)
    for j in range(20):
        step=run/20
        u=run/2-(j+.5)*step
        z=-3.18+.16*(j+1)
        cut.slab(u,0,step+.002,width+.18,-3.42,3.42+z,pale)
        cut.slab(u+step*.5-.037,0,.06,width+.09,z-.008,.011,edge)
        for sign in (-1,1):
            cut.slab(u,(width/2+.045)*sign,step,.125,-3.40,3.54+z,plinth)
    # Clear, level aprons on the two sides. No abrupt change in slope.
    cut.slab(-run/2-.88,.004,1.76,3.49,-.14,.184,pale)
    def rail(x,y,length,a,b):
        for side in (-1,1):
            hh=Bay(model,x,y+side*1.563,0,1)
            hh.slab(0,0,.059,length+.049,(a+b)/2+1.009,.067,brass,rise=a-b)
            for j in range(9):
                u=length*(.5-j/8)
                z=a+(b-a)*j/8
                hh.slab(0,u,.042,.046,z-.118,1.148,iron)
                hh.slab(0,u,.09,.09,z+.071,.065,brass)
    rail(x,y,run,.028,-3.164)
    rail(392.263,-121.5,9.37,-3.163,.03)
    # Resolve the notch along the street end of the crossing, while
    # keeping access to the park and clear headroom under the walkway.
    apron=Bay(model,341.12,-116.1,1,0)
    apron.slab(-.37,.05,5.78,4.59,-.187,.203,pale)
    apron.slab(-.57,-2.95,6.29,1.30,-.196,.218,sand)
    apron.slab(-.67,-3.50,6.39,.19,-3.37,3.459,plinth)
    # Do not leave the thin dark green generic proxy in the paving.
    for eid in (785554,785612):
        model.changes[eid]=np.empty((0,10),'<f4')


    # The surveyed kerb followed the old bend of the road. Over the
    # sunken court it ended up in thin air, parallel to the edge.
    Bay(model,370.51,-43.09,1,0).remove((785924,785926),34.28,5.996,-.125,.177)
    # Place the pads directly under the shifted colonnade axes.
    from loggia import parts
    model.changes[785550]=np.empty((0,10),'<f4')
    f=model.edit(835502)
    p=f[:,1:].reshape(-1,3,3)
    for ids in parts(p):
        q=p[ids]
        a,h=q.min((0,1)),q.max((0,1))
        x,y,_=(a+h)/2
        if h[2]-a[2]>5 and h[0]-a[0]<.25 and h[1]-a[1]<.25 and 327<x<414 and -55<y<-40:
            b=Bay(model,x,y,1,-.038 if x<371 else -.107)
            b.slab(0,0,.326,.326,.0,.194,plinth)
            b.slab(0,0,.303,.303,.192,.046,edge)
    # Fit the coping, rail and beam to a single surveyed edge. Do not
    # extend glazing past the ends of the supporting deck.
    for eid in (785571,785559):
        f=model.edit(eid)
        p=f[:,1:].reshape(-1,3,3)
        u=(p.max(1)+p.min(1))/2
        main=(u[:,0]>354.2)&(u[:,0]<387.63)&(u[:,1]>-46.33)&(u[:,1]<-43.33)
        model.changes[eid]=f[~main]
    b=Bay(model,370.49,-44.686,1,-.08557)
    b.slab(0,-.242,34.286,.541,-.545,.345,plinth)
    b.slab(0,.023,34.271,.398,-.354,.374,pale)
    b.slab(0,.033,34.277,.405,-.301,.052,edge)
    lo,hi=-16.092,17.117
    v=.114
    glass=tint([139,172,172],1)
    def panel(a,c):
        x,y=[a,c]@b.axes[:2,:2]+b.origin[:2]
        aa,dd=(*x,.105),(*y,.105)
        cc,bb=(*y,1.032),(*x,1.032)
        model.added.extend([[glass,*aa,*dd,*cc],[glass,*cc,*bb,*aa]])
    b.slab((lo+hi)/2,v,hi-lo+.043,.062,1.038,.057,model.bronze)
    b.slab((lo+hi)/2,v,hi-lo+.041,.074,.028,.077,iron)
    b.slab((lo+hi)/2,v,hi-lo+.04,.038,1.094,.011,brass)
    step=(hi-lo)/22
    for i,x in enumerate(np.linspace(lo,hi,23)):
        b.slab(x,v,.044,.044,.017,1.044,iron)
        if i:panel((x-step+.022,v),(x-.022,v))

    for end,t in [(lo,-.143),(hi,.159)]:
        b.slab(end,(v+t)/2,.071,abs(v-t)+.061,1.037,.058,model.bronze)
        b.slab(end,(v+t)/2,.08,abs(v-t)+.061,.029,.073,iron)
        b.slab(end,t,.044,.044,.017,1.044,iron)
        if abs(v-t)>.063:panel((end,t),(end,v))
    # Piers in line with five uprights. The centre of the underpass
    # remains open, with a clear width of six metres between capitals.
    for x in (-13.48,-7.705,-1.94,4.677,11.129):
        b.slab(x,-.331,.346,.432,-3.234,2.692,pale)
        b.slab(x,-.331,.433,.505,-3.229,.303,plinth)
        b.slab(x,-.331,.541,.49,-.766,.143,plinth)
        b.slab(x,-.331,.752,.54,-.623,.103,pale)

