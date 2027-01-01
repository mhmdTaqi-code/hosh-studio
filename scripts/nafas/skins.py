"""Resolve coincident faces before packing, rather than changing depth state.

An exported floor can consist of a full building slab, a plaza and the
separate edges of the quay. Retain the union, including bits beyond the
slab. Do this only for opaque planar faces. The walls, openings, ramps,
and any real changes of level remain independent.
"""
from collections import defaultdict
import numpy as np
import shapely as sh

def clean(f,palette,axis=2,cut=.006,eps=.00038):
    # Broad phase: process in chunks. Never construct a polygon or a
    # spatial index for the millions of thin canopy triangles.
    large=[]
    tags=np.asarray(palette)[:,0].astype('i')
    for off in range(0,len(f),140000):
        chunk=f[off:off+140000]
        t=chunk[:,1:].reshape(-1,3,3)
        pos=np.flatnonzero((np.ptp(t[:,:,axis],axis=1)<.00016)&
                           (tags[chunk[:,0].astype('i')]==0))
        p=t[pos]
        area=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])[:,axis]*.5
        large.append(pos[np.abs(area)>cut]+off)
    indices=np.concatenate(large)
    axes=[k for k in (0,1,2) if k!=axis]
    p=f[indices,1:].reshape(-1,3,3)
    z=p[:,:,axis].mean(1,dtype=np.float64)
    material=f[indices,0].astype('i')
    shapes=sh.polygons(p[:,:,axes])
    area=sh.area(shapes)
    winding=sh.is_ccw(sh.get_exterior_ring(shapes))
    tree=sh.STRtree(shapes)
    # Put surface finishes in front of generic subfloors. Resolve ties by
    # stable material id. The ordering must not depend on triangle area,
    # or the old diagonal seam will reappear on retessellated floors.
    priority=np.arange(len(tags))
    if axis==2:
        for k in (4,31,54,136,219):priority[k]-=1200
        priority[247]=-2000
        priority[30]=1002
    weight=priority[material]
    hide=defaultdict(list)
    for off in range(0,len(indices),15000):
        a,b=tree.query(shapes[off:off+15000])
        a+=off
        mask=(a<b)&(np.abs(z[a]-z[b])<eps)&(material[a]!=material[b])
        a,b=a[mask],b[mask]
        # A crossing counts only when there is an actual shared area.
        shared=sh.area(sh.intersection(shapes[a],shapes[b]))
        for k in np.flatnonzero(shared>.000025):
            u,v=int(a[k]),int(b[k])
            if weight[u]>weight[v]:u,v=v,u
            hide[u].append(v)
    kept=np.ones(len(f),bool)
    out=[];removed=0
    for i,js in hide.items():
        mask=sh.union_all(shapes[js])
        rest=sh.difference(shapes[i],mask)
        removed+=area[i]-rest.area
        kept[indices[i]]=False
        if rest.area<1e-7:continue
        mesh=sh.get_parts(sh.constrained_delaunay_triangles(rest))
        if not len(mesh):continue
        pts=sh.get_coordinates(mesh).reshape(-1,4,2)[:,:3,:]
        rev=sh.is_ccw(sh.get_exterior_ring(mesh))!=winding[i]
        pts[rev]=pts[rev,::-1]
        q=np.full((len(mesh),3,3),z[i],dtype='<f4')
        q[:,:,axes]=pts
        valid=np.abs(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])[:,axis])>.0000001
        out.extend([[material[i],*a] for a in q[valid].reshape(-1,9)])
    print('Coincident surfaces:',axis,len(hide),'faces,',round(removed,1),'m2')
    return np.concatenate((f[kept],np.asarray(out,dtype='<f4').reshape(-1,10)))

