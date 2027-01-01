"""Wet footprints and the stone edging in NAFAS.
The survey had three coincident solids in each of the courtyard beds.
Water surfaces are picked up by springs.js, with no blue lids or skirt.
"""
from loggia import parts
import numpy as np
import shapely as sh
from market import pad,tint
from pathlib import Path
import json
def surface(f,high):
 t=f[:,1:].reshape(-1,3,3)
 rings=t[t[:,:,2].min(1)>high,:,:2]
 return sh.union_all(sh.polygons(rings),grid_size=.005)
def pts(h):
 return list(sh.get_parts(h))
def prepare(samples):
 w=surface(samples(785750),.21)
 grass=sh.union_all([surface(samples(i),.22)for i in (833662,786435)])
 return w,grass

def madrasa(f,pools):
    m=f.m
    old=m.edit(363090)
    remove=np.zeros(len(old),bool)
    tri=old[:,1:].reshape(-1,3,3)
    borders=[]
    vessels=[]
    for ind in parts(tri):
        a=tri[ind]
        lo,hi=a.min((0,1)),a.max((0,1));x,y,z=(lo+hi)*.5
        mid=int(old[ind[0],0])
        if not(-462<x<-401 and -86<y<-61):continue
        # The grouped terracotta pegs float 8 m above the garden. Keep
        # copper lamps under the eaves and the masonry around the iwans.
        if mid==39 and lo[2]>7.68 and hi[2]<9.69 and max(hi-lo)<.59:
            remove[ind]=True
        if .346<lo[2]<.36 and .61<hi[2]<.861 and len(ind)==12:
            ring=surface(old[ind],.57)
            if ring.area<2.:continue
            remove[ind]=True
            if mid==34:borders.append(ring)
            elif mid in (30,43):vessels.append((ring,mid))
        if mid==34 and .62<lo[2]<.74 and 1.51<hi[2]<1.71:remove[ind]=True
    assert len(borders)==len(vessels)==9
    for p,key in vessels:
        v=next(r for r in borders if r.contains(p.centroid))
        # Open the interior of each solid pedestal and bed. Keep all
        # nine survey centres, the width of the kerbs and their orientation.
        wet=key==43
        lip=.748 if wet else .662
        stone=v.difference(p)
        pad(m,stone,lip-.082,34,.325,33)
        pad(m,stone.buffer(.019,join_style=2),lip,f['light'],lip-.091,34)
        f.solid.append(list(v.exterior.coords)[:-1])
        if wet:
            pts=np.array(p.minimum_rotated_rectangle.exterior.coords)
            sides=np.diff(pts,axis=0);d=np.linalg.norm(sides,axis=1)
            vec=sides[d.argmax()]
            a=float(np.arctan2(vec[1],vec[0])%np.pi)
            pad(m,p,.385,f['jade'])
            pools.append([*p.centroid.coords[0],max(d)+.019,min(d)+.019,a,.653,True])
        else:
            pad(m,p,.594,f['turf'])
            b=f.bay(p.centroid.coords[0])
            for j in (-1,1):
                f.post(b,j*(v.bounds[2]-v.bounds[0])*.267,0,.304,.567,.143,'leaf',14,.213)
    m.changes[363090]=old[~remove]
    # The exterior timber panel and the narrow interior panel used to
    # close both ends of the same passage. One working leaf pair in a
    # brick reveal now serves both faces without losing either arch.
    b=f.bay((-432.408,-53.065),.031)
    b.remove([363089,363090],2.574,3.62,-.114,3.736)
    for s in (-1,1):
        b.slab(s*1.236,0,.224,3.662,.116,3.625,33)
        for v in (-1.831,1.831):
            b.slab(s*1.191,v,.202,.156,.121,3.556,36)
    b.slab(0,0,2.585,3.69,3.526,.234,33)
    b.frame(2.279,.547,.286,3.248)
    # Stone sill plus shallow steps to the two grades.
    for v,w,d,z in [(3.994,3.192,1.196,.082),(2.871,3.119,1.051,.181),
                    (0,2.422,4.689,.278),(-3.709,3.217,2.724,.299),(-6.347,3.215,2.596,.323)]:
        f.paving(sh.Polygon(f.rect(b,0,v,w,d)),z,'light',-.094)
    b.slab(0,0,2.271,.562,.267,.024,f['oak'])


# A single wet rectangle per usable cell. The blue crescent under paving
# is deliberately dry. Leave an uninterrupted joint against the tree beds.
styles=[
 (-192.61,42.951,4.02,22.384,.036,0),
 (-159.015,68.683,5.43,5.52,-.063,1),
 (-148.606,44.301,5.53,5.49,-.063,0),
 (-145.066,87.726,2.45,5.416,-.028,1),
 (-144.049,111.758,3.24,5.417,-.028,1),
 (-141.581,62.046,4.998,4.973,-.028,1),
 (-52.764,6.76,7.119,5.187,-.028,0),
 (-47.007,.652,7.156,4.934,-.028,1),
 (-50.252,57.905,9.489,4.562,-.037,0),
 (-47.025,64.084,4.464,5.126,.007,0),
 (-41.165,63.356,4.631,5.078,-.046,1),
 (-38.995,57.682,9.267,4.558,-.022,0)]
def build(f):
    m=f.m
    pools=[]
    madrasa(f,pools)
    import rawan
    rawan.garden(f,pools)
    survey,grass=prepare(m.edit)
    # Four decorative Revit sprays were split across nine packets.
    # They include duplicate solid water and the columns through two walks.
    for eid in (785750,785734,785760,785761,785762,*range(785814,785820)):
        m.changes[eid]=np.empty((0,10),'<f4')
    # The three adjacent paving courses finish at +55, +60 and +85 mm.
    # Keep turf just clear of the paving, with no exposed green plinth.
    for eid in (833662,786435,833925):
        z=m.edit(eid)[:,3::3]
        z[z>.092]=.094
    paving=sh.union_all([surface(m.edit(i),.02) for i in (786437,786438,786439)])
    # The imported blue solids include rectangles already paved in grey.
    # Keep those in the original path and fill only the actual voids.
    deck=survey.difference(grass.buffer(.019)).difference(paving.buffer(-.007))
    for part in pts(deck):
        if part.area>.01:pad(m,part,.069,f['tile'],-.098,f['ash'])
    for x,y,w,d,a,jet in styles:
        b=f.bay((x,y),a)
        outer=sh.Polygon(f.rect(b,0,0,w,d))
        assert outer.intersection(grass).area<.003 and outer.difference(survey).area<.03
        inner=outer.buffer(-.229,join_style=2)
        ring=outer.difference(inner)
        pad(m,ring,.242,f['cream'],.054,f['ash'])
        pad(m,ring.buffer(.029,join_style=2),.306,f['pale'],.231,f['light'])
        pad(m,inner,.128,f['jade'])
        pools.append([x,y,w-.453,d-.453,a,.216,jet])
        f.solid.append(list(outer.exterior.coords)[:-1])
    records=[[round(float(k),4) for k in r]for r in pools]
    Path('public/nafas/garden-pools.js').write_text(
        '// Centre, wet dimensions, angle, level, jets. See basins.py\nexport const ponds='+
        json.dumps(records,separators=(',',':'))+'\n')

