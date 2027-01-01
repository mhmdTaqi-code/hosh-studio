"""Sheet 04. Restore the shaded walk, including the two market lawns.
The split paving is the mask for the garden, NOT an elevated road bridge.
"""
import math
import numpy as np
import shapely as sh
from survey import geo

def tint(model, rgb, tag=0):
    col=[tag,*rgb]
    if col not in model.palette:model.palette.append(col)
    return model.palette.index(col)

def plan(i,low,high):
    f,m=geo(i)
    sel=(f[:,:,2].min(1)>low)&(f[:,:,2].max(1)<high)
    f=f[sel]
    f=f[np.abs(np.cross(f[:,1]-f[:,0],f[:,2]-f[:,0])[:,2])>1e-5]
    return sh.union_all(sh.polygons(f[:,:,:2]),grid_size=.002)

def pad(model,p,z,mat,bottom=None,face=None):
    """A triangulated horizontal surface, including concavities and wells."""
    for part in sh.get_parts(sh.make_valid(p)):
        if part.geom_type!='Polygon' or part.area<.0002:continue
        for tri in sh.get_parts(sh.constrained_delaunay_triangles(part)):
            pts=np.c_[tri.exterior.coords[:3],np.full(3,z)]
            if not tri.exterior.is_ccw:pts=pts[::-1]
            model.added.append([mat,*pts.ravel()])
        if bottom is None:continue
        for r in [part.exterior,*part.interiors]:
            ring=np.array(r.coords)
            for (x,y),(u,v) in zip(ring[:-1],ring[1:]):
                model.added.append([face or mat,x,y,bottom,u,v,bottom,u,v,z])
                model.added.append([face or mat,u,v,z,x,y,z,x,y,bottom])

def regrade(model,Bay):
    # Points below the street were a filled 22 m deep construction solid
    # and a sunken -3.673 m placeholder. At grade the sheet has no steps.
    terrace=plan(785752,-4.1,.1)
    garden=plan(785923,-4.1,-3.4)
    for i in (785752,785923):model.changes[i]=np.empty((0,10),'<f4')
    path=sh.union_all([plan(i,-.36,.25) for i in (786437,786438,786439)],grid_size=.003)
    beds=sh.get_parts(garden.difference(path.buffer(.04,join_style=2)))
    assert len([p for p in beds if p.area>35])==2
    limestone=tint(model,[220,212,194])
    trim=tint(model,[202,193,175])
    grass=tint(model,[126,149,80])
    edge=tint(model,[166,145,114])
    pad(model,terrace.buffer(.016,join_style=2),.013,limestone,-.18)
    # A pedestrian clear zone between the arcade and the grass. All bands
    # lie on the ground, with a shallow arris that won't trip the camera.
    for bed in beds:
        if bed.area<35:continue
        p=bed.buffer(-.79,join_style=2).simplify(.012)
        inner=p.buffer(-.217,join_style=2)
        pad(model,p.difference(inner),.088,trim,.007)
        pad(model,inner,.068,grass,.004)
        strip=inner.buffer(.056,join_style=2).difference(inner.buffer(.029,join_style=2))
        pad(model,strip,.098,edge)
    # Paired herbaceous borders, under planted trees. Alignment follows
    # the two small, nonparallel frontages on the printed plan.
    bronze=tint(model,[80,70,55])
    pale=tint(model,[245,236,200])
    for a,b in [((-217.91,96.8),(-221.64,122.95)),((-207.73,97.1),(-211.33,122.32))]:
        d=np.subtract(b,a)
        for j in range(4):
            pt=np.add(a,d*(j+.19)/3.44)
            light=Bay(model,*pt,*d)
            light.slab(0,0,.21,.21,.04,.083,edge)
            light.slab(0,0,.128,.128,.095,.569,bronze)
            light.slab(0,0,.108,.108,.66,.118,pale)
            light.slab(0,0,.152,.152,.775,.032,bronze)
    # Reinsert topsoil on the other side of the market along the pool.
    # Do not bury the pool, footway, arcades or shop floor.
    plot=sh.Polygon([(-183.02,24.21),(-199.96,24.98),(-202.46,60.6),(-184.19,75.83)])
    waters=plan(785750,-.28,.32)
    fill=plot.difference(waters.buffer(.075,join_style=2))
    pad(model,fill,.066,grass,-.067)
    pad(model,plot.buffer(.132,join_style=2).difference(plot),.091,trim,.029)
    pad(model,plot.intersection(waters.buffer(.256,join_style=2).difference(waters)),.12,limestone,.026)
