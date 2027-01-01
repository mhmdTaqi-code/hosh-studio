"""True reveal profiles at the Heritage Centre, levels G through 05.

A number of the BIM glass families are multi-faced boxes whose upper edges
were reduced to a single triangle. They also render multiple dark tints
looking outside. Rebuild one sheet per opening and a continuous rebate.
"""
import numpy as np
from market import tint
from loggia import parts

def prepare_openings(model,Bay,source):
    """Reference both jambs of each *wall cut*, not the skewed glass."""
    wall=model.edit(785504)
    vertices=np.unique(wall[:,1:].reshape(-1,3),axis=0).astype('d')
    frames=[]
    corner=[]
    for old,z in source:
        local=(vertices-old.origin)@old.axes.T
        v=vertices[(abs(local[:,0])<1.01)&(abs(local[:,1])<.36)&
                   (abs(local[:,2]-z-2.55)<.074)]
        if len(v)!=4:
            raise ValueError(f'Missing Heritage window corners at {old.origin}')
        w=v[:,:2]
        order=np.argsort(w@old.axes[0,:2])
        span=w[order[2:]].mean(0)-w[order[:2]].mean(0)
        frame=Bay(model,*w.mean(0),*span)
        frames.append((frame,np.linalg.norm(span)/2,z,v[0,2]))
        if z<2 and 358.6<frame.origin[0]<359.2 and -6<frame.origin[1]<-3:
            corner.append(len(frames)-1)

    # Remove the original segmented vault, sill, loose cornice and wedges.
    # Keep the long continuous storey band. Some fragments are single faces.
    origins=np.array([b.origin for b,*_ in frames])
    axes=np.array([b.axes for b,*_ in frames])
    if not frames:return iter(())
    heights=np.array([z for b,r,z,k in frames])
    for eid in (785639,785645,785647,785655,785659,785660,785661,785662,785670,785671,785672):
        rows=model.edit(eid)
        p=rows[:,1:].reshape(-1,3,3)
        erase=np.zeros(len(rows),bool)
        for ids in parts(p):
            pts=p[ids].reshape(-1,3)
            m=pts.min(0);M=pts.max(0)
            candidate=(m[2]>heights-.28)&(M[2]<heights+2.86)
            if not candidate.any() or np.ptp(pts[:,:2],axis=0).max()>4.92:continue
            q=(pts-origins[candidate,None,:])@axes[candidate].transpose(0,2,1)
            inset=np.abs(q[:,:,:2]).max(1)
            # Highest storey has the last 40 cm of a second, clipped light.
            limit=1.72 if m[2]>17 else 1.465
            if (inset<[limit,.57]).all(1).any():
                erase[ids]=True
            # The deep three-piece moulding spanning each pair was detached
            # from the wall. Remove this head only, not the plate above it.
            elif M[2]-m[2]<.15:
                width=np.ptp(q[:,:,0],axis=1)
                if ((inset[:,0]<3.85)&(inset[:,1]<.67)&(width>2.71)&(width<4.85)&
                    (m[2]-heights[candidate]>2.48)).any():
                    erase[ids]=True
        model.changes[eid]=rows[~erase]

    if len(corner)==2:
        # Ground gallery at the return wall. One pier bisects the left
        # window, and the other opening projects beyond the corridor wall.
        # Re-space the two lights inside the measured 2.90 m clear run.
        left,right=sorted(corner,key=lambda i:frames[i][0].origin[1])
        first,r,z,k=frames[left]
        second,r2,_,_=frames[right]
        gap=(second.origin-first.origin)@first.axes[0]
        x1,x2=r,gap-r2
        u=first.axes[0,:2]
        def shift(x):
            return Bay(model,*(first.origin[:2]+u*x),*u)
        shift((x1+x2)/2).remove([785504],x2-x1+.08,.348,z-.039,k-.001)
        mat=int(wall[0,0])
        for a,c in ((-r,-.23),(.81,1.22),(2.26,gap+r2)):
            first.slab((a+c)/2,0,c-a,.30,z-.04,k-z+.04,mat)
        frames[left]=(shift(.29),.52,z,k)
        frames[right]=(shift(1.74),.52,z,k)
        # The band ends on this corner instead of crossing the corridor.
        for eid in (785639,785660,785671):
            data=model.edit(eid)
            xyz=data[:,1:].reshape(-1,3,3)
            for ids in parts(xyz):
                q=(xyz[ids]-first.origin)@first.axes.T
                if (4.45<q[:,:,2].min()<4.69 and q[:,:,2].max()<4.72 and
                    q[:,:,0].min()<-30 and 5<q[:,:,0].max()<6):
                    q[:,:,0]=np.minimum(q[:,:,0],gap+r2)
                    xyz[ids]=q@first.axes+first.origin
    return iter(frames)


def arch(b,r,z,head,metal,sheet,palette):
    """A continuous reveal and casing on both sides of one sheet of glass."""
    wall,chalk,ivory,trim,brass,glaze=palette
    rise=min(r,.765 if r<.77 else .81)
    spring=head-.132-rise
    phi=np.linspace(0,np.pi,33)
    def curve(depth,dr=0,cap=False):
        p=np.stack(((r+dr)*np.cos(phi),np.full_like(phi,depth),
                    spring+(rise+dr)*np.sin(phi)),axis=1)
        if cap:p[:,2]=head
        return p@b.axes+b.origin
    def join(a,c,mat):
        for A,B,C,D in zip(a,a[1:],c,c[1:]):
            metal.extend([[mat,*A,*B,*C],[mat,*B,*D,*C]])
    # Soffit and arched fill share all vertices with the header and jambs.
    join(curve(-.15),curve(.15),chalk)
    for sign in (-1,1):
        face=sign*.15
        join(curve(face),curve(face,cap=True),wall)
        back,front=sign*.146,sign*.187
        join(curve(front,-.009),curve(front,.083),ivory)
        for dr in (-.009,.083):join(curve(back,dr),curve(front,dr),chalk)
        for side in (-1,1):
            b.slab(side*(r+.037),(front+back)/2,.092,.041,z+.012,spring-z-.012,ivory)
        join(curve(sign*.049),curve(sign*.049,-.061),trim)
        b.slab(sign*(r-.029),0,.064,.098,z,spring-z,trim)
        b.slab(0,sign*.054,2*r-.12,.011,spring-.020,.012,brass)
    join(curve(-.049,-.061),curve(.049,-.061),trim)
    b.slab(0,0,2*r+.20,.412,z-.091,.103,ivory)
    b.slab(0,0,2*r,.095,z+.012,.046,trim)
    b.slab(0,0,.042,.077,z+.058,spring+rise-z-.11,trim)
    b.slab(0,0,2*r-.118,.09,spring-.034,.057,trim)
    b.slab(0,0,2*r-.118,.062,z+1.118,.038,trim)
    crown=curve(0,-.026)
    center=b.origin+[0,0,spring]
    for a,c in zip(crown,crown[1:]):sheet.append([glaze,*center,*a,*c])
    return spring


def fit(model,Bay):
    base=model.edit(785610)
    old=model.edit(785611)
    panes=base[:,1:].reshape(-1,3,3)
    bars=old[:,1:].reshape(-1,3,3)
    remains=np.ones(len(old),bool)
    keep=np.ones(len(base),bool)
    curved=0
    wall=int(model.edit(785504)[0,0])
    chalk=tint(model,[227,220,204])
    ivory=tint(model,[237,231,218])
    trim=tint(model,[58,61,58])
    brass=tint(model,[165,132,87])
    glaze=tint(model,[123,162,174],1)
    # Work after the street alignment, and before the full-height door
    # and stair pockets. Retain the assembly id to take the same cuts.
    metal=[]
    sheet=[]
    windows=[]
    for ids in parts(panes):
        pts=np.unique(panes[ids].reshape(-1,3),axis=0).astype('d')
        z=pts[:,2].min()
        top=pts[:,2].max()
        xy=pts[:,:2].mean(0)
        direction=np.linalg.svd(pts[:,:2]-xy,full_matrices=False)[2][0]
        if direction[0]<0:direction=-direction
        proj=(pts[:,:2]-xy)@direction
        center=xy+(proj.max()+proj.min())*.5*direction
        w=np.ptp(proj)
        if w<.24 or top-z<.75:continue
        arc=len(np.unique(pts[:,2].round(2)))>=4 and w>1.26 and 2.15<top-z<2.60
        b=Bay(model,*center,*direction)
        windows.append((ids,b,z,w,top,arc))
    frames=prepare_openings(model,Bay,[(b,z) for _,b,z,_,_,arc in windows if arc])
    near=bars.mean(1)
    for ids,b,z,w,top,arc in windows:
        saved=model.added
        model.added=metal
        keep[ids]=False
        # Determine the spring from jamb height, not the clipped apex.
        if arc:
            curved+=1
            centers=(near-b.origin)@b.axes.T
            inBay=(np.abs(centers[:,0])<w/2+.05)&(np.abs(centers[:,1])<.14)&(near[:,2]>=z-.058)&(near[:,2]<=top+.15)
            remains[inBay]=False
            b,r,z,head=next(frames)
            hi=arch(b,r,z,head,metal,sheet,(wall,chalk,ivory,trim,brass,glaze))
            half=r-.026
            bottom=z+.031
        else:
            hi=top+.033
            half=w/2+.032
            bottom=z-.031
            for s in (-1,1):
                b.slab(s*(w*.5-.01),0,.077,.104,z-.035,top-z+.07,trim)
                b.slab(0,0,w+.084,.104,(z if s<0 else top)-.039,.078,trim)
        a,c,d,e=[b.origin+np.array([u,0,v])@b.axes for u,v in
                 [(-half,bottom),(half,bottom),(half,hi),(-half,hi)]]
        sheet.extend([[glaze,*a,*c,*d],[glaze,*a,*d,*e]])
        model.added=saved
    model.changes[785610]=np.vstack([base[keep],np.asarray(sheet,dtype='<f4')])
    model.changes[785611]=np.vstack([old[remains],np.asarray(metal,dtype='<f4')])
    print('Heritage Centre | glazed arches',curved)

