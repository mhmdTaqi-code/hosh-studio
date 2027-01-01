"""Shuhada bridge approach. The tall white frontage on Al Mamoun is a
multi-storey car park above a plinth of shops (OSM way 878549945).
Surveyed panel positions, retaining the original angles and all openings.
"""
import json, math
from pathlib import Path
import numpy as np
from market import tint
from loggia import parts

def finish(model,Bay):
    if 363095 not in model.ids:return
    wall=model.edit(363095)
    p=wall[:,1:].reshape(-1,3,3)
    shopAnchors=[]
    # The toe of every stair core, end wall and jamb stopped at +200 mm
    # above the street. Extend only the *bottom* vertices to the subbase.
    z=p[:,:,2]
    z[np.abs(z-.20)<.001]=-.062
    shade=tint(model,[67,78,76])
    bronze=tint(model,[142,114,77])
    pearl=tint(model,[246,240,223])
    base=tint(model,[193,179,155])
    timber=tint(model,[97,72,56])
    metal=tint(model,[48,55,52])
    amber=tint(model,[201,173,113])
    # Stained glazing was in the *same plane* as the solid spandrels
    # between the horizontal slots, creating scattered blue triangles.
    # The upper clerestory, corner arches and storefront panes are separate.
    keep=np.ones(len(p),dtype=bool)
    gap=np.array([-492.,110.])
    def project(v):
        pivot=v.mean(0)
        a=np.linalg.eigh(np.cov(v.T))[1][:,1]
        if (gap-pivot)@np.array([-a[1],a[0]])<0:a=-a
        normal=np.array([-a[1],a[0]])
        lo,hi=min(v@a),max(v@a)
        center=(lo+hi)*.5*a+min(v@normal)*normal
        return Bay(model,*center,*a),hi-lo,center,a
    sel=np.flatnonzero(wall[:,0]==45)
    for idx in parts(p[sel]):
        take=sel[idx]
        verts=p[take].reshape(-1,3).astype(float)
        low=verts[:,2].min()
        b,w,center,a=project(verts[:,:2])
        if low>6:
            if low>22:
                # Retain the windows between the top piers, inset into the
                # wall. The export contains arch caps immediately in front.
                p[take,:,:2]+=b.axes[1,:2]*.076
                wall[take,0]=tint(model,[90,109,111],6)
            else:keep[take]=False
            continue
        if w<1.5:continue
        u=w/2
        # Recess the lit displays behind glass and tiered steel frames.
        b.slab(0,.11,w+.05,.41,-.068,.435,base)
        b.slab(0,-.08,w+.10,.136,.308,.065,bronze)
        b.slab(0,.163,w+.005,.114,.36,2.85,shade)
        for x in [-u,.166*w,u]:
            b.slab(x,-.018,.069,.126,.36,2.839,metal)
            b.slab(x,-.085,.018,.015,.36,2.839,bronze)
        b.slab(0,-.021,w,.119,2.578,.064,metal)
        b.slab(.333*w,-.043,w*.32,.091,.39,.146,metal)
        b.slab(.213*w,-.109,.035,.054,1.21,.599,amber)
        b.slab(0,-.096,w+.14,.226,3.169,.604,timber)
        b.slab(0,-.128,w+.224,.28,3.77,.073,pearl)
        shopAnchors.append([round(c,4) for c in (*center,math.atan2(a[1],a[0]),w)])
    # All awnings are cut from the same two coordinated cloth colours.
    wall[wall[:,0]==58,0]=tint(model,[208,180,133])
    wall[wall[:,0]==59,0]=tint(model,[59,91,86])
    wall[wall[:,0]==57,0]=base
    wall[wall[:,0]==56,0]=pearl
    sel=np.flatnonzero(wall[:,0]==53)
    for idx in parts(p[sel]):
        take=sel[idx]
        v=p[take].reshape(-1,3).astype(float)
        if v[:,2].min()>4.96:continue
        if len(take)==44:
            wall[take,0]=shade
            continue
        b,w,center,a=project(v[:,:2])
        b.slab(0,.017,w+.06,.119,4.873,.058,bronze)
        b.slab(0,.009,w*.92,.117,4.557,.064,amber)
        b.slab(0,.03,5.65,.158,-.068,.467,base)
        b.slab(0,.021,5.67,.21,.382,.045,pearl)
        # Slender reliefs along the shafts, set in pairs to match the
        # vertical lancets in the rooftop stair enclosures.
        for t in (-2.123,2.123):
            b.slab(t,.023,.151,.135,.423,24.908,pearl)
            b.slab(t+.091,.052,.032,.044,.437,24.865,base)
    model.changes[363095]=wall[keep]
    rails(model,Bay,shade,bronze,base,pearl)
    Path('public/nafas/mamun.js').write_text(
        '// Al Mamoun shop glazing. From the survey, via mamun.py.\nexport const bays='+json.dumps(shopAnchors,separators=(',',':'))+'\n',encoding='utf8')


def rails(model,Bay,shade,bronze,stone,pearl):
    # Ground coordinates of the inner edge of the ventilated openings.
    # Segment at each return, including the short radiused end by the square.
    q=np.array([[-515.39,177.09],[-504.89,39.84],[-501.85,33.83],
                [-474.28,35.66],[-474.77,43.41],[-467.97,43.83],
                [-474.51,133.37],[-477.82,179.56],[-478.19,184.12],
                [-487.75,185.96],[-507.18,186.34],[-513.14,182.89]])
    for a,b in zip(q,np.roll(q,-1,axis=0)):
        l=np.linalg.norm(b-a)
        run=Bay(model,*((a+b)*.5),*(b-a))
        count=round(l/1.29)
        for j in range(6):
            h=5.85+j*2.95
            # Below the outer lip. Members stay inside the deep reveal.
            for t in (.17,.785):
                run.slab(0,-.222,l-.036,.062,h+t,.056,bronze if t>.4 else stone)
            for u in range(count):
                run.slab((u+.5)*l/count-l/2,-.172,.06,.098,h-.014,1.233,pearl)
        run.slab(0,-.296,l,.315,4.354,.091,stone)
        run.slab(0,-.344,l,.264,4.278,.073,bronze)

