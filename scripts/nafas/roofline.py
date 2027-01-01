"""Give the primary lattice a perimeter beam at every abutment.
The centreline of each border follows real Revit roof footprints. No screen
or rafter can run through a penthouse, a vaulted return, or a parapet.
"""
import json
import numpy as np
from survey import L, E, geo, folder
from lattice import pieces, height

court=[(-369.01,65.06),(-359.10,50.91),(-356.62,50.91),
       (-356.62,74.25),(-369.01,74.25)]
def setbacks(field):
    import shapely as sh
    from boulevard import reshape
    # Horizontal terraces also include paving, water, lawn and furnishings.
    # Only take opaque structural decks in the canopy corridor.
    ids=[i for i,o in L.items() if i in E and o['c'][:2]=='04' and
       (768311<=i<=768388 or 769730<=i<=769834 or
        i in (785653,785766,785812,786481,832140,832146))]
    polygons=[sh.Polygon(court),sh.box(-356.8,50.86,-343.78,62.94)]
    for eid in ids:
        f,m=geo(eid)
        # Roof panels are not themselves displaced when the market is
        # set back. Match the adjusted wall positions at the north gate.
        if eid in (785766,785812):
            reshape(f.reshape(-1,3))
        p=f[:,:,2]
        mask=(np.ptp(p,1)<.05)&(p.max(1)>3.48)
        a=f[mask]
        a=a[np.abs(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0])[:,2])>.28]
        if not len(a):continue
        z=a[:,0,2].round(1)
        for h in np.unique(z):
            g=sh.union_all(sh.polygons(a[z==h,:,:2]),grid_size=.015)
            for q in sh.get_parts(g):
                if q.area<14:continue
                x,y=sh.get_coordinates(q.boundary).T
                alt=height(field,x,y)
                if alt.max()<3.1 or np.percentile(alt,32)>h+1.6:continue
                polygons.append(q)
    # The river wing has occupied roof gardens above the arched walk.
    # There must not be a second screen lying across a garden or slat roof.
    from citylimits import flat
    for eid in (786481,786616,786498):
        decks=flat(eid,3.6,15)
        for q in sh.get_parts(decks):
            if q.area>13:polygons.append(q)
    # Clip all actual adjoining masses, including the Revit context
    # solids on layer 03. Apply the same height overrides as entries.py.
    # A low roof can still be crossed by a screen well above the parapet.
    from survey import bounds
    tops=folder.parent/'street-heights.json'
    roof_heights=json.loads(tops.read_text()) if tops.exists() else {}
    removed=folder.parent/'nafas-geodata'/'removed-proxies.json'
    skip=set(json.loads(removed.read_text())) if removed.exists() else set()
    skip.update((361050,785837,785841,828925,828934,821765,812077))
    spans=[sh.box(*bounds(i)[:,:2].ravel()).buffer(.65,join_style=2) for i in pieces]
    span=sh.union_all(spans)
    sh.prepare(span)
    for eid in sorted(E.keys()&L.keys()):
        if eid in skip:continue
        if 362720<=eid<=362832:continue  # individual low arcade fittings
        layer=L[eid]['c'][:2]
        if layer not in ('03','08') and eid not in (774255,775079,775902):continue
        (x,y,z),(u,v,h)=bounds(eid)
        if not sh.intersects(span,sh.box(x,y,u,v)):continue
        if h<6.75 and str(eid) in roof_heights and 812000<=eid<830000:
            if len(np.unique(geo(eid)[0][:,:,2].round(2)))==2:
                h=roof_heights[str(eid)]
        if h<5.4:continue
        if 363089<=eid<=363092:
            # The madrasa roof and its central court are uncovered
            # throughout. Do not triangulate every brick and cupola.
            polygons.append(sh.MultiPoint(np.unique(geo(eid)[0].reshape(-1,3)[:,:2],axis=0)).convex_hull)
            continue
        for q in sh.get_parts(sh.intersection(flat(eid,1.5,110),span)):
            if q.area<8 or not sh.intersects(span,q):continue
            x,y=sh.get_coordinates(sh.segmentize(q.boundary,2)).T
            if height(field,x,y).min()>h+.71:continue
            polygons.append(q)
    combined=sh.union_all(polygons,grid_size=.015)
    # Opposing returns need room for both fascias. Close narrow cracks
    # between adjoining parapets so they cannot leave a loose slat.
    combined=combined.buffer(.61,join_style=2).buffer(-.30,join_style=2).simplify(.09)
    return sh.orient_polygons(combined)

def partition(poly):
    """Produce nonoverlapping convex cutters. Most buildings are rectangles."""
    import shapely as sh
    parts=[]
    for p in sh.get_parts(poly):
        if p.area<6:continue
        if not p.interiors and p.convex_hull.area-p.area<.1:
            parts.append(sh.orient_polygons(p.convex_hull))
        else:
            a=list(sh.get_parts(sh.constrained_delaunay_triangles(p)))
            # Merge adjoining cells while their union remains convex.
            while a:
                cell=a.pop()
                if len(a)<145:
                    for i in reversed(range(len(a))):
                        if not cell.intersects(a[i]):continue
                        b=a[i].union(cell)
                        if b.geom_type=='Polygon' and b.convex_hull.area-b.area<1e-6:
                            a.pop(i);cell=b.convex_hull
                parts.append(sh.orient_polygons(cell))
    return [np.asarray(q.exterior.coords)[:-1]for q in parts]

def split(t,m,sd):
    # Linear interpolation on the shared 3D edge retains the original bevel.
    # The lone vertex is rolled first. Return the positive and negative sets.
    pos=sd>=0
    n=pos.sum(1)
    outs=[t[n==0]];oM=[m[n==0]];ins=[t[n==3]];iM=[m[n==3]]
    for k in (1,2):
        mask=n==k
        if not mask.any():continue
        src=t[mask];d=sd[mask]
        j=((d>=0)if k==1 else(d<0)).argmax(1)
        a,b,c=[((j+l)%3)for l in range(3)]
        ii=np.arange(len(j))
        A,B,C=[src[ii,z]for z in (a,b,c)]
        u,v,w=[d[ii,z,None]for z in (a,b,c)]
        D=A+(B-A)*(u/(u-v))
        F=A+(C-A)*(u/(u-w))
        l,r,lm,rm=(ins,outs,iM,oM)if k==1 else(outs,ins,oM,iM)
        l.append(np.stack((A,D,F),axis=1));lm.append(m[mask])
        r.extend((np.stack((D,B,C),axis=1),np.stack((D,C,F),axis=1)))
        rm.extend((m[mask],m[mask]))
    return np.concatenate(ins),np.concatenate(iM),np.concatenate(outs),np.concatenate(oM)

# Long decorative rafters are already tessellated in the Revit model.
class Aprons:
    def __init__(self,field):
        import shapely as sh
        self.field=field
        self.mask=setbacks(field)
        self.parts=partition(self.mask)
        self.boundaries=[np.asarray(g.coords) for g in sh.get_parts(self.mask.boundary)]
        print('screen returns around',len(sh.get_parts(self.mask)),'roof groups')

    def clip(self,i,f,m):
        if i not in pieces:return f,m
        f0,m0=f,m
        lo=f[:,:,:2].min((0,1));hi=f[:,:,:2].max((0,1))
        # Test the large packet in tiles then process just the triangles
        # overlapping a particular roof. Trim both the crown and reveals.
        patches=[a for a in self.parts if (a.min(0)<hi).all() and (a.max(0)>lo).all()]
        if not patches:return f,m
        bins=np.floor(f[:,:,:2].mean(1)/16).astype('i4')
        k=bins[:,0]*2048+bins[:,1];order=np.argsort(k)
        fragments=[];paint=[]
        for ix in np.split(order,1+np.flatnonzero(np.diff(k[order]))):
            f=f0[ix];m=m0[ix]
            l=f[:,:,:2].min(1);h=f[:,:,:2].max(1)
            left,bottom=l.min(0);right,top=h.max(0)
            keep=np.ones(len(m),bool);extras=[];col=[]
            for polygon in patches:
                x,y=polygon.min(0);X,Y=polygon.max(0)
                if x>=right or y>=top or X<=left or Y<=bottom:continue
                if extras:
                    f=np.concatenate([f[keep],*extras]);m=np.concatenate([m[keep],*col])
                    l=f[:,:,:2].min(1);h=f[:,:,:2].max(1)
                    keep=np.ones(len(m),bool);extras=[];col=[]
                hit=(l[:,0]<=X)&(l[:,1]<=Y)&(h[:,0]>=x)&(h[:,1]>=y)&keep
                if not hit.any():continue
                candidates=np.flatnonzero(hit)
                a=f[candidates];tags=m[candidates]
                inside=np.ones(len(a),bool);outside=np.zeros(len(a),bool)
                sides=[]
                for A,B in zip(polygon,np.roll(polygon,-1,axis=0)):
                    u,v=B-A
                    if abs(u)+abs(v)<1e-8:continue
                    s=(a[:,:,1]-A[1])*u-(a[:,:,0]-A[0])*v
                    outside|=(s<0).all(1);inside&=(s>=0).all(1)
                    sides.append((A,u,v))
                keep[candidates[~outside]]=False
                crossing=(~outside)&(~inside)
                a=a[crossing];tags=tags[crossing]
                for A,u,v in sides:
                    if not len(a):break
                    a,tags,rest,rc=split(a,tags,(a[:,:,1]-A[1])*u-(a[:,:,0]-A[0])*v)
                    if len(rc):
                        extras.append(rest.astype('f4'));col.append(rc)
            fragments.extend([f[keep],*extras]);paint.extend([m[keep],*col])
        f=np.concatenate(fragments);m=np.concatenate(paint)
        norm=np.cross(f[:,1]-f[:,0],f[:,2]-f[:,0])
        ok=np.sum(norm**2,axis=1)>1e-13
        f=f[ok];m=m[ok]
        # A fully occluded gate can leave a few triangular chips along
        # the party walls, but no self-supporting pattern or perimeter.
        if not len(f) or (i==835836 and len(f)<len(f0)*.01):
            return f[:0],m[:0]
        trim=self.beams(f,lo,hi)
        if len(trim):
            f=np.concatenate((f,trim));m=np.concatenate((m,np.full(len(trim),835829,'i4')))
        print(i,len(m0),'to',len(m),'includes',len(trim)//12,'edge pieces')
        return f,m

    def beams(self,f,lo,hi):
        from scipy.spatial import cKDTree
        pts=f.reshape(-1,3)[:,:2]
        tree=cKDTree(pts[::2])
        sections=[]
        faces=np.array([[3,2,1],[1,0,3],[4,5,6],[6,7,4]]+
                       [[a,b,b+4]for a,b in ((0,1),(1,2),(2,3),(3,0))]+
                       [[b+4,a+4,a]for a,b in ((0,1),(1,2),(2,3),(3,0))])
        for ring in self.boundaries:
            if (ring.min(0)>hi).any() or (ring.max(0)<lo).any():continue
            for A,B in zip(ring,ring[1:]):
                w=np.linalg.norm(B-A)
                if w<.16:continue
                tx,ty=(B-A)/w
                N=max(2,int(np.ceil(w/.48)))
                row=np.linspace(A,B,N+1)
                near=tree.query(row,distance_upper_bound=.61)[0]<.61
                # Skip courtyards and façades which meet no screen.
                if not near.any():continue
                near=near[:-1]|near[1:]
                if len(near)>2:near[1:-1]|=near[:-2]&near[2:]
                z=height(self.field,row[:,0],row[:,1])
                for j in np.flatnonzero(near):
                    if min(z[j],z[j+1])<3.28:continue
                    q=[]
                    for u,v,x in [(j,-1,-1),(j,1,-1),(j+1,1,1),(j+1,-1,1)]:
                        q.append([row[u,0]-ty*v*.097+tx*x*.004,
                                  row[u,1]+tx*v*.097+ty*x*.004,z[u]-.20])
                    q=np.array(q)
                    sections.append(np.vstack([q,q+[0,0,.217]])[faces])
        return np.concatenate(sections).astype('f4') if sections else []

