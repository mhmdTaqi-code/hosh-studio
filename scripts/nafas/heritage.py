"""Street-level completions in project coordinates. Keep the old bank on
Al Rashid and its historic neighbour, not the new central bank in Jadriya."""
import math
from math import pi,sin,cos,hypot
import numpy as np

def restore(model):
    from entries import Bay
    def color(r,g,b):
        rgba=[0,r,g,b]
        if rgba not in model.palette:model.palette.append(rgba)
        return model.palette.index(rgba)
    stone=color(213,194,162)
    pale=color(232,218,192)
    ivory=color(223,207,177)
    warm=color(185,163,131)
    dark=color(53,56,51)
    bronze=color(122,91,60)
    wood=color(144,100,62)
    shadow=color(77,89,87)
    # Rafidain: four bands of brise-soleil with a rounded corner above
    # the recessed, columned ground floor. The upper proportions are a
    # reconstruction from period street photographs, not measured data.
    def rotated(x,y,a):
        return Bay(model,x,y,cos(a),sin(a))
    from rafidain import restore as rafidain
    rafidain(model,Bay)
    # Existing Revit cube. Delineate the original joints and bronze reveals.
    a=.0939
    bank=rotated(-63.134,116.266,a)
    for i in range(18):
        bank.slab(i,.023,.019,.052,0,39.99,warm)
    for i in range(1,40):
        bank.slab(8.596,.018,17.196,.043,i-.004,.018,warm)
    bank.slab(8.59,.21,12.2,.52,3.951,1.468,bronze)
    bank.slab(8.59,.495,12.39,.088,3.951,.067,ivory)
    for u in [-4.4,21.66]:
        bank.slab(u,-4.7,7.775,6.415,3.743,.275,warm)
        bank.slab(u,-1.48,7.944,.25,3.716,.343,bronze)
        for j in (-1,1):bank.slab(u+j*3.21,-1.87,.246,.29,0,3.82,bronze)
        for j in (-1,0,1):bank.slab(u+j*1.91,-7.75,1.832,.233,.04,3.56,shadow)
    complete_arcades(model,rotated,bronze,warm,stone,pale,wood)

def complete_arcades(model,rotated,bronze,warm,stone,pale,wood):
    # The court facing Daftar Dar has a 71 cm break between the tops of
    # the capitals and the original balcony. Use the surveyed end centres.
    for x0,y0,x1,y1 in [(-152.28,-131.89,-150.35,-109.23),(-155.53,-163.61,-154.54,-153.96)]:
        L=hypot(x1-x0,y1-y0)+.63
        bay=rotated((x1+x0)/2,(y1+y0)/2,math.atan2(y1-y0,x1-x0))
        bay.slab(0,0,L,.43,3.131,.302,stone)
        bay.slab(0,0,L+.06,.52,3.4,.077,warm)
        bay.slab(0,0,L,.47,3.476,.311,pale)
        bay.slab(0,0,L+.14,.619,3.78,.105,pale)
        bay.slab(0,0,L+.18,.652,3.874,.058,bronze)
        # Slatted shade looking into the open fountain court
        if y1>-112:
            n=int(L/.393)
            bay.slab(0,-2.45,L,.16,3.761,.21,wood)
            for i in range(n):
                bay.slab(-L/2+(i+.5)*L/n,-1.36,.084,2.57,3.888,.127,wood)
            for u in [-L/2+.26,2.14,7,L/2-.22]:
                bay.slab(u,-1.33,.14,2.44,3.681,.174,bronze)
    daftar_dar(model,rotated)
    promenade(model)

def daftar_dar(model,rotated):
    """Re-glaze each existing four-corner infill in its own facade plane.
    The reveal is signed from the building centroid. Opposite faces of the
    two wings have different angles and are not a mirrored repetition.
    """
    from market import tint
    from loggia import parts
    if 786402 not in model.ids:return
    glass=[tint(model,c,6) for c in [[67,90,95],[75,97,99],[70,91,95],[63,84,89]]]
    metal=tint(model,[56,65,62])
    bronze=tint(model,[146,115,80])
    buff=tint(model,[224,211,183])
    white=tint(model,[246,239,221])
    stone=tint(model,[192,176,149])
    for eid,color in [(786400,[229,216,188]),(786412,[235,221,196]),(786420,[248,239,219])]:
        model.edit(eid)[:,0]=tint(model,color)
    center=np.array([-173.765,-122.05])
    for k in (786402,786404,786406,786408,786410):
        sheet=model.edit(k)
        for j,idx in enumerate(parts(sheet[:,1:].reshape(-1,3,3))):
            pts=sheet[idx,1:].reshape(-1,3).astype(float)
            z=pts[:,2].min()
            h=pts[:,2].max()-z
            p,q=np.unique(pts[:,:2],axis=0)
            mid=(p+q)*.5
            a=q-p
            l=np.linalg.norm(a)
            inward=(center-mid)@np.array([-a[1],a[0]])/l
            # Skip the internal partition dividing the two ground-floor halls.
            if abs(inward)<7 and k==786402:continue
            if inward<0:a=-a
            b=rotated(*mid,math.atan2(a[1],a[0]))
            sheet[idx,0]=glass[(j+k)%len(glass)]
            # Deep set panels already have stone jambs in the original
            # mesh. Give the open edges a metal return and a stepped sill.
            width=1.18 if h>2 else 1.34
            n=max(2,round(l/width))
            for u in range(n+1):
                x=l*(u/n-.5)
                big=(h>2 and u%3==0) or u in (0,n)
                b.slab(x,-.033,.077 if big else .046,.114 if big else .087,z,h,metal)
                if big:b.slab(x,-.096,.037,.019,z,h,bronze)
            b.slab(0,-.036,l,.116,z,.082,metal)
            b.slab(0,-.04,l,.135,z+h-.066,.066,metal)
            if k!=786406:
                b.slab(0,-.047,l,.094,z+h*.73,.051,metal)
                b.slab(0,-.091,l+.08,.264,z-.075,.088,buff)
            if h>2:
                b.slab(0,-.107,l+.04,.337,z+h-.028,.086,stone)
                if k==786402:
                    b.slab(0,-.06,l,.22,-.04,z+.047,stone)
                    b.slab(0,-.14,l,.134,z-.049,.066,bronze)
                    b.slab(0,-.06,l,.085,z+h*.839,.076,bronze)
                    b.slab(0,-.161,l+.087,.419,z+h+.051,.156,white)

def promenade(model):
    """Follow the four survey ribbons, including the long curving centre run.
    Inlay the contrasting header courses into the same plane, rather than
    layer new decoration over the pavement and have it shimmer from above.
    """
    import shapely as sh
    from market import pad,tint
    field=tint(model,[171,154,132])
    edge=tint(model,[112,100,82])
    key=tint(model,[234,218,189])
    for eid in (363083,835183,835488,835489):
        batch=model.edit(eid)
        active=batch[:,0]==32
        if not active.any():continue
        batch[active,0]=field
        if eid==363083:
            h=batch[:,3::3]
            h[active]=np.where(h[active]>.20,.115,.071)
        f=batch[:,1:].reshape(-1,3,3)
        remove=np.zeros(len(batch),bool)
        tops=active&(f[:,:,2].min(1)>.015)&(np.ptp(f[:,:,2],axis=1)<.0001)
        for z in np.unique(f[tops,0,2]):
            sel=tops&(f[:,0,2]==z)
            shape=sh.union_all(sh.polygons(f[sel,:,:2]),grid_size=.001)
            if shape.area<1:continue
            for t,m in ((.202,edge),(.108,key),(.056,edge)):
                inner=shape.buffer(-t,join_style=2)
                pad(model,shape.difference(inner),z,m)
                shape=inner
            pad(model,shape,z,field)
            remove|=sel
        model.changes[eid]=batch[~remove]
