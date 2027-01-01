"""Tie OSM street axes to the *drawn* streets on the studio master plan.

The collage has a growing northing error towards the Shuhada bridge. Moving
just the centre lines leaves two parallel Rashid Streets. Displace parcels,
alleys and the oval as a unit. Keep survey data in its own coordinates.
"""
from survey import geo, E,L,bounds
import shapely as sh
import numpy as np
import json
from pathlib import Path

# OSM Ma'ruf al-Rusafi island at -514.44,281.25 and the historic junction
# east of it. The road centre on the model is -500,212.2 at the image seam.
RX,RY=-522.1,229.6
def profile():
    p=Path('public/nafas/alignment.js').read_text(encoding='utf-8-sig')
    f=json.loads(p.split('const profile=')[1].split('\n')[0])
    return [(-509,214.2),(-500,212.2),*zip(range(-475,426,25),f),(436,2.65),(445,3.2),(462,6.1),(473.1,8.45)]
def line(s):
    return sh.LineString(s)
def transform(pt):
    # Smooth relaxation back to unmodified geodata outside both approaches.
    x,y=pt
    f=min(1,max(0,(y+54)/199))*min(1,max(0,(790-y)/395))
    dx=np.interp(x,[-982,-520,-350,220,475,670,1090],[0,-7.6,-5,0,-10,-4,0])
    if x>400:
        dx=dx*min(1,max(0,(y+110)/100))+min(1,max(0,(y-8)/107))*min(1,max(0,(y-10)*.18))*min(1,max(0,(870-x)/326))*(-4.3)
    else:dx=dx*f
    u=x+dx
    a=np.interp(u,[-1060,-635,-523,-499,-364,-305,-177,0,120,256,371,415,472,720,1130],
                    [0,-41,-43.4,-43.4,-41,-41,-37,-34,-29,-19,-13,-9,-2.25,0,0])
    fy=min(1,max(0,(y+90)/90))*min(1,max(0,(750-y)/355))
    return float(u),float(y+a*fy)
def flat(i,z0,z1,eps=.00001):
    f,_=geo(i)
    z=f[:,:,2]
    f=f[(z.min(1)>=z0)&(z.max(1)<=z1)]
    a=np.abs(np.cross(f[:,1]-f[:,0],f[:,2]-f[:,0])[:,2])
    return sh.union_all(sh.polygons(f[a>eps,:,:2]),grid_size=.005)
def heritage_envelope():
    # The outside edge of the ground slab also encloses the basement.
    # Tiling omits the wall cores and service rooms, but the excavation
    # is continuous, including the partition and column footprints.
    return sh.Polygon(flat(785653,.595,.805).exterior)

def lower_courts():
    # Mask *all* lowered spaces in the river wing. This land sheet used
    # to seal the court across its stairs and through the basement rooms.
    slabs=[flat(i,-3.45,-2.92)for i in (785594,785597,785504,785500,785502,785595,785587,785582,
        785607,785649,785667,785669,785674,785676)]
    slabs.append(heritage_envelope().buffer(.12,join_style=2))
    # The replacement stair footprints widen the BIM shafts. Keep the
    # terrain of the surrounding neighbourhood out of both flights.
    from passages import shaft_layout
    for core in shaft_layout():
        if core['z'][0]>=0:continue
        c,s=np.cos(core['a']),np.sin(core['a'])
        w,d=core['w']/2,core['d']
        slabs.append(sh.Polygon([(core['x']+u*c-v*s,core['y']+u*s+v*c)
                                 for u,v in [(-w,0),(w,0),(w,d),(-w,d)]]).buffer(.19,join_style=2))
    buildings=sh.union_all(slabs,grid_size=.01).buffer(.082,join_style=2).buffer(-.067,join_style=2)
    return buildings
def border(root):
    left=[(-521.5,231),(-523,194),(-529.6,149),(-529.5,100),(-525,33),(-520.5,-21),(-519.8,-78),(-515,-102)]
    right=[(464,-124),(475,-73),(476,-6),(477,11),(482,40),(482,146)]
    polygon=sh.Polygon([*reversed(left),*profile(),*reversed(right), (460,-201),(-514,-210)])
    inner=polygon.buffer(0).buffer(2)
    # Keep original facades fronting the souq, including the upper storey
    # of any bay used in streets.py. All other unmeasured edge massing is
    # replaced by complete registered plots, not cropped rectangular strips.
    frontage=set(map(int,json.loads((root.parent/'street-heights.json').read_text())))
    axis=line(profile())
    keep=[];omit=[]
    for i in sorted(E.keys()&L.keys()):
        if not 812000<=i<831000:continue
        if i==821765:
            omit.append(i);continue
        a,b=bounds(i)
        if b[1]<-10 and b[0]<464:continue
        if sh.contains_xy(polygon,*((a[:2]+b[:2])*.5)):continue
        p=flat(i,1.5,110)
        if p.is_empty:continue
        if i in frontage or (p.distance(axis)<16.2 and p.bounds[0]<464 and p.bounds[0]>-504):
            keep.append(p)
        else:omit.append(i)
    print('existing frontages',len(keep),'out-of-bound proxies',len(omit))
    (root/'removed-proxies.json').write_text(json.dumps(omit))
    return sh.union_all([inner,*keep],grid_size=.025).buffer(.12,join_style=2),sh.union_all(keep,grid_size=.05)


def traffic_circle():
    from shapely.affinity import scale
    return scale(sh.Point(RX,RY).buffer(17.85,quad_segs=32).exterior,1,22.7/17.85)
def ties():
    # Explicit centre-lines across the two boundary gaps. The Hafez feeder
    # stays open north of the old turning loop. Widths match element 361058.
    def ls(w,p):return (w,line(p))
    return [
        (11.95,traffic_circle()),
        ls(8.12,[(-520.23,201.55),(-519.78,203.3),(-519.08,207.3),(-518.85,209.7)]),
        ls(8.05,[(-511.9,216.2),(-507,214.0),(-498.7,211.9),(-493,210.63),(-489.25,209.76)]),
        ls(8.9,[(-538.8,229.3),(-546.7,228.16),(-558.9,226.7),(-575,226.55)]),
        ls(13.8,[(-522.45,251.33),(-522.7,257.2),(-522.86,268.3)]),
        ls(8.1,[(477.67,112.8),(478.1,133.7),(478.3,141.2),(479,151.2),(481.3,177.8),(484.3,214.4),(489.2,260.85)]),
        ls(8.15,[(471.8,8.24),(477.9,9.02),(481,8.96),(488.4,8.02),(500.5,6.21),(539,.72)]),
        ls(5.8,[(467.86,-88.4),(475.38,-89.85),(493.1,-90.34)])]

def stepped_shore(root):
    """The dry park surface follows terraces from the landscape model.
    Include the true section below grade, not the projected waterline.
    """
    ix=json.loads((root.parent/'source-index.json').read_text())
    data=np.memmap(root.parent/'source.raw',mode='r',dtype='<f4').reshape(-1,10)
    parts=[]
    for i,span in ix.items():
        if int(i)<843970:continue
        f=data[slice(*span),1:].reshape(-1,3,3)
        if not len(f) or f[:,:,2].min()>-2.7:continue
        a=np.abs(np.cross(f[:,1]-f[:,0],f[:,2]-f[:,0])[:,2])
        p=sh.union_all(sh.polygons(f[a>.003,:,:2]),grid_size=.01)
        if p.area>4:parts.append(p)
    # The original deck on the right flows into broad stairs over the river.
    for i in (785534,785543,785564,785566,785536,785528,785595,785599):
        f,_=geo(i)
        mask=(f[:,:,1].max(1)<-108)&(f[:,:,2].min(1)<-.12)
        f=f[mask]
        if not len(f):continue
        a=np.abs(np.cross(f[:,1]-f[:,0],f[:,2]-f[:,0])[:,2])
        parts.append(sh.union_all(sh.polygons(f[a>.001,:,:2]),grid_size=.01))
    p=sh.union_all(parts,grid_size=.025)
    return p.buffer(.48,join_style=2,mitre_limit=1.5).buffer(-.44,join_style=2,mitre_limit=1.5)

def street_house():
    # Convex frontage behind the statue, opposite the path to the bridge.
    return sh.Polygon([(-546.35,258.48),(-538.18,251.83),(-534.5,252.55),
     (-531.68,255.98),(-531.25,261.5),(-531.65,270.1),(-545.77,267.96)])

