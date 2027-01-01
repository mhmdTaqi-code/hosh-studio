"""Walkable upper faces of the River Square, excluding glass, frames and furniture."""
from pathlib import Path
import numpy as np
import gzip,json,struct
from scipy import ndimage as ndi
x0,y0=128,-192
r=8
w,h=168*r,146*r

def trace(f):
    grid=np.full((h,w),-32768,dtype=np.int16)
    for row in f:
        tri=row[1:].reshape(3,3).astype(float)
        m=tri.min(0);M=tri.max(0)
        if M[2]-m[2]>1.5 or m[2]<.04 or M[2]>15:continue
        x,y=np.maximum(np.ceil((m[:2]-[x0,y0])*r).astype(int),[0,0])
        X,Y=np.minimum(np.floor((M[:2]-[x0,y0])*r).astype(int),[w-1,h-1])
        if X<x or Y<y:continue
        a,b,c=tri
        dx,dy,dz=b-a
        ex,ey,ez=c-a
        det=dx*ey-ex*dy
        if abs(det)<.001:continue
        U=(np.arange(x,X+1)/r+x0-a[0])[None,:]
        V=(np.arange(y,Y+1)/r+y0-a[1])[:,None]
        i=(U*ey-V*ex)/det
        j=(V*dx-U*dy)/det
        sel=(i>=-1e-5)&(j>=-1e-5)&(i+j<1.00001)
        val=(100*(a[2]+dz*i+ez*j)).round().astype(np.int16)
        q=grid[y:Y+1,x:X+1]
        np.maximum(q,val,out=q,where=sel)
    return grid

def build(model):
    f=[]
    for i in (832140,832146,832147,832148,832151,832156,833514,833566):
        t=model.edit(i)
        if i==832140:
            t=t[t[:,3::3].min(1)>3.5]
        f.append(t)
    return trace(np.concatenate(f))



def connect(model,Bay):
    """Bridge between the east edge of the western stair and the stage forecourt."""
    from loggia import parts
    f=model.edit(833566)
    p=f[:,1:].reshape(-1,3,3)
    keep=np.ones(len(p),bool)
    for ids in parts(p):
        v=p[ids].reshape(-1,3)
        if len(ids)==12 and v[:,0].max()<195 and v[:,1].min()<-105.4:
            keep[ids]=False
    model.changes[833566]=f[keep]
    # The green mock-up also had a duplicate skin in the survey.
    turf=model.edit(832141)
    p=turf[:,1:].reshape(-1,3,3)
    model.changes[832141]=turf[~((p[:,:,0].min(1)>192)&(p[:,:,0].max(1)<196)&(p[:,:,1].min(1)<-105.3))]
    # Cut both layers of the parapet, its cap, brackets and sloping fascia.
    # Keep the glazed storefront below the soffit.
    cut=Bay(model,189.76,-113.11,1,-.046)
    cut.remove((832140,832142,832143,832144,832145,832154),2.96,3.55,9.758,14.4)
    for end,top in [(-1,10.97),(1,11.59)]:
        cut.slab(-.24,end*1.79,1.64,.05,9.757,top-9.757,223)
        cut.slab(-.98,end*1.79,.055,.055,top,1.067,model.bronze)
    k=len(model.added)
    A,B,C,D=np.array([[184.167,-110.85],[185.718,-112.54],[192.25,-112.85],[192.2,-114.82]])
    def edge(t,z):
        return np.r_[A+t*(C-A),z],np.r_[B+t*(D-B),z]
    def quad(a,b,c,d):
        model.added.extend([[223,*a,*b,*c],[223,*a,*c,*d]])
    # A solid soffit and short level landings, each with a full-width open approach.
    drop=(11.762-10.088)/9
    bounds=np.r_[0,np.linspace(.17,.83,9),1]
    for i,(s,t) in enumerate(zip(bounds,bounds[1:])):
        z=11.762-drop*i
        a,b=edge(s,z)
        d,c=edge(t,z)
        u,v=edge(s,z-.28)
        w,l=edge(t,z-.28)
        quad(a,b,c,d)
        quad(u,w,l,v)
        quad(a,d,w,u)
        quad(b,v,l,c)
        if i:
            o,n=edge(s,z+drop)
            quad(o,n,b,a)
            o,n=edge(s,z+drop-.28)
            quad(u,v,n,o)
        else:quad(a,u,v,b)
        if i==9:quad(d,c,l,w)
    for x,y,sign in [(214.526,-111.657,-1),(226.02,-112.12,1)]:
        b=Bay(model,x,y,1,-.0401)
        for t in (1,2):b.slab(sign*(2.5-t)*.66,0,.66,4.,10.076,.201*t,223)
    b=Bay(model,217.177,-106.777,1,-.035)
    b.slab(0,-1.035,1.62,.70,10.05,.803,223)
    b.slab(0,-.345,1.62,.70,10.05,.98,223)
    steps=trace(np.asarray(model.added[k:]))
    def rail(p,q,z,h):
        dx,dy=q-p
        L=np.hypot(dx,dy)
        b=Bay(model,*((p+q)/2),dy,-dx)
        for top in (1.015,.32):
            b.slab(0,0,.07,L+.04,(z+h)/2+top,.058,model.bronze,h-z)
        n=int(np.ceil(L/.85))
        for t in np.arange(n)/n:
            b.slab(0,(t-.5)*L,.046,.046,z+(h-z)*t-.13,1.15,model.bronze)
    for p,q in [(A,C),(B,D)]:
        for s,t,z,h in [(0,.17,11.762,11.762),(.17,.83,11.762,10.088),(.83,1,10.088,10.088)]:
            rail(p+(q-p)*s,p+(q-p)*t,z,h)
        Bay(model,*q,1,0).slab(0,0,.05,.05,10.076,1.08,model.bronze)
    z=np.maximum(build(model),steps).astype('int32')
    furniture=trace(model.edit(833530))
    usable=(z>=20)&(furniture<z+24)
    write(z,usable,model,steps)

def write(z,usable,model,steps):
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    from PIL import Image
    # Only publish faces reachable on foot. This excludes glass and overhangs
    # underneath the roof as well as the sides of walls.
    idx=np.arange(w*h,dtype=np.int32).reshape(h,w)
    edges=[]
    for axis in (0,1):
        sel=usable & np.roll(usable,1,axis) & (np.abs(z-np.roll(z,1,axis))<=33)
        sel[0 if axis==0 else slice(None),0 if axis==1 else slice(None)]=False
        edges.append((idx[sel],np.roll(idx,1,axis)[sel]))
    a,b=np.hstack(edges)
    graph=coo_matrix((np.ones(len(a),np.int8),(a,b)),shape=(w*h,w*h))
    _,labels=connected_components(graph,directed=False)
    lab=labels.reshape(h,w)
    seeds=[lab[round((y-y0)*r),round((x-x0)*r)] for x,y in [(144,-70.84),(284,-87.287)]]
    walk=usable & np.isin(lab,seeds)
    print('Terrace',round(walk.sum()/r**2),'m2, components',len(set(seeds)))
    out=Path('public/nafas/data')
    meta=json.dumps(dict(x0=x0,y0=y0,w=w,h=h,r=r)).encode()
    raw=struct.pack('<I',len(meta))+meta+np.where(walk,z,-32768).astype('<i2').tobytes()
    (out/'terrace.bin').write_bytes(gzip.compress(raw,mtime=0))
    im=np.full((h,w,3),[251,248,239],np.uint8)
    grass=trace(np.concatenate([model.edit(i) for i in (832147,832148,832156,833514,833566)]))
    im[walk]=[234,224,203]
    im[walk & (grass==z) & (steps<0)]=[179,198,145]
    trim=ndi.maximum_filter(walk,size=5) & ~walk
    im[trim]=[38,73,70]
    risers=(ndi.maximum_filter(z,size=3)-z>8)&walk
    im[risers]=[109,108,93]
    Image.fromarray(im[::-1]).save(out/'floor-terrace.webp',lossless=True)

