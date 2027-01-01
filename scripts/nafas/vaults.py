"""Repair the built-up archivolts around the two lower Heritage courtyards.

Take the opening from the four upper corners of each surveyed spandrel,
not the triangles of its front/rear curved edge. Their tessellations
wander independently, and a number of isolated wedges hang off them.
"""
import numpy as np
from loggia import parts


def fit(model,Bay):
    # Two disconnected joinery outlines were exported as horizontal
    # 25 cm solids, 35 cm below the soffit (one intersects a pendant).
    f=model.edit(785506)
    p=f[:,1:].reshape(-1,3,3)
    mask=np.zeros(len(p),bool)
    for ids in parts(p):
        q=p[ids].reshape(-1,3)
        m=q.min(0);M=q.max(0)
        if 340<m[0]<363 and abs(m[2])<.001 and abs(M[2]-.25)<.001 and len(ids)==20:
            mask[ids]=True
    model.changes[785506]=f[~mask]
    # The heritage display cases and work desks are now furnished in
    # the room. Keep the partitions in this same Revit furniture family.
    f=model.edit(785695)
    p=f[:,1:].reshape(-1,3,3)
    mask=np.zeros(len(p),bool)
    for ids in parts(p):
        v=p[ids].reshape(-1,3)
        if np.allclose(np.ptp(v,axis=0),[.8,.8,1],atol=.005) and v[:,2].min()<-3:
            mask[ids]=True
    model.changes[785695]=f[~mask]
    bays=[]
    for eid in (785659,785660,785661):
        base=model.edit(eid)
        p=base[:,1:].reshape(-1,3,3)
        erase=np.zeros(len(p),bool)
        for ids in parts(p):
            if not 26<=len(ids)<=152:continue
            pts=p[ids].reshape(-1,3)
            m=pts.min(0);M=pts.max(0)
            if not (-1.14<m[2]<-.94 and .565<M[2]<.745):continue
            upper=np.unique(pts[pts[:,2]>M[2]-.001,:2],axis=0).astype('d')
            if len(upper)!=4:continue
            center=upper.mean(0)
            if not (332<center[0]<389 and -38<center[1]<9):continue
            offsets=upper-upper[0]
            i=np.argsort(np.linalg.norm(offsets,axis=1))[2]
            u=offsets[i]/np.linalg.norm(offsets[i])
            b=Bay(model,*center,*u)
            r,t=np.ptp(upper@b.axes[:2,:2].T,axis=0)*.5
            if not (1.17<r<1.49 and .14<t<.21):continue
            j=-1.26 if eid==785659 else -1.13
            bays.append((b,r,t,j,float(M[2]),int(base[ids[0],0])))
            erase[ids]=True
        model.changes[eid]=base[~erase]
    if not bays:return
    # Keep columns, cornices and crossheads. Discard only the detached
    # arc trim in each footprint. Some wedges have just a single face.
    origins=np.array([b.origin for b,*_ in bays])
    frames=np.array([b.axes for b,*_ in bays])
    limits=np.array([[r+.229,t+.166] for b,r,t,*_ in bays])
    for eid in (785645,785659,785660,785661,785670,785671,785672):
        base=model.edit(eid);p=base[:,1:].reshape(-1,3,3)
        erase=np.zeros(len(p),bool)
        for ids in parts(p):
            v=p[ids].reshape(-1,3)
            m=v.min(0);M=v.max(0)
            if m[2]<-3.21 or M[2]>.523 or M[2]<-3.03 or (M-m)[:2].max()>3.211:continue
            if ((m+M)*.5)[0]<331:continue
            rel=(v-origins[:,None,:])@frames.transpose(0,2,1)
            if (np.abs(rel[:,:,:2]).max(1)<limits).all(1).any():erase[ids]=True
        model.changes[eid]=base[~erase]
    # Construct a continuous intrados and two thin stone reveals. All
    # rings use the same vertices, including where they meet the jambs.
    band=[0,222,210,189]
    if band not in model.palette:model.palette.append(band)
    trim=model.palette.index(band)
    for b,r,t,j,k,wall in bays:
        out=model.added
        phi=np.linspace(0,np.pi,29)
        rise=r if j>-1.2 else 1.35
        def section(depth,extra=0,head=False):
            v=np.stack(((r+extra)*np.cos(phi),np.full_like(phi,depth),
                        j+(rise+extra)*np.sin(phi)),axis=1)
            if head:v[:,2]=k
            return b.origin+v@b.axes
        def join(a,c,mat):
            for A,B,C,D in zip(a,a[1:],c,c[1:]):
                out.append([mat,*A,*B,*C])
                out.append([mat,*B,*D,*C])
        join(section(t),section(-t),wall)
        for sign in (-1,1):
            join(section(sign*t),section(sign*t,head=True),wall)
            a=sign*(t-.003);c=sign*(t+.044)
            join(section(c,-.008),section(c,.099),trim)
            join(section(a,.099),section(c,.099),trim)
            join(section(a,-.008),section(c,-.008),trim)
            for end in (-1,1):
                b.slab(end*(r+.0455),(a+c)/2,.107,.047,-3.153,j+3.153,trim)
    print('Heritage courtyard arcades',len(bays))

