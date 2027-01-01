"""Western hotel and souq. Work from full panes, never from a single triangle."""
import numpy as np
import shapely as sh
from loggia import parts
from market import tint

def segments(m,eid):
    # Take any registered street setback into account. For the active
    # doorway we need the whole pane before its sliding leaves were cut.
    a=m.records[m.ids[eid]] if eid==768321 else m.edit(eid)
    ids=np.flatnonzero(a[:,0]==74)
    tri=a[ids,1:].reshape(-1,3,3)
    if not len(tri):return
    for j in parts(tri):
        v=tri[j].reshape(-1,3).astype(float)
        z=v[:,2].min();H=v[:,2].max()-z
        xy=v[:,:2]
        direction=np.linalg.eigh(np.cov(xy.T))[1][:,-1]
        if direction[np.abs(direction).argmax()]<0:direction=-direction
        L=np.column_stack((direction,[-direction[1],direction[0]]))
        uv=xy@L
        pos=L@((uv.min(0)+uv.max(0))*.5)
        w,d=np.ptp(uv,axis=0)
        if w<.26 or d>.21 or H<.61:continue
        yield pos,direction,float(w),float(z),float(H),v

def finish(m,Bay):
    bronze=tint(m,[94,74,54])
    metal=tint(m,[56,65,64])
    brass=tint(m,[176,141,93],8)
    lintel=tint(m,[229,220,201])
    pane=tint(m,[92,130,139],6)
    # The small torn perforated shade around the inner hotel street was a
    # separate collection, including its frames. The high Khatam stays.
    m.changes.update({eid:np.empty((0,10),'<f4') for eid in range(769211,769230) if eid in m.ids})
    fitted=opened=0
    for eid in sorted(m.ids):
        if not (768311<=eid<=768396 or 770000<=eid<=770051):continue
        b=m.edit(eid)
        series=list(segments(m,eid))
        if not series:continue
        t=b[:,1:].reshape(-1,3,3)
        remove=np.zeros(len(t),bool)
        old=np.flatnonzero(b[:,0]==75)
        # Drop only the very thin internal bars. Retain the masonry reveal
        # and the voussoir/surround, plus frames of the timber doors.
        for inds in parts(t[old]) if len(old) else []:
            ids=old[inds]
            p=t[ids].reshape(-1,3)
            mid=(p.min(0)+p.max(0))*.5
            if mid[2]>3.384 or len(ids)>34:continue
            for xy,axis,w,z,h,v in series:
                u,vv=(mid[:2]-xy)@np.array([axis,[-axis[1],axis[0]]]).T
                if z<mid[2]<z+h and abs(vv)<.152 and abs(u)<w*.434:
                    remove[ids]=True
                    break
        # The souq is a chain of arcades; a shop is set back from them.
        # The front of the hotel has fixed glass in its original arches.
        arcade=eid>=770000
        if arcade:
            remove|=(b[:,0]==74)&(t[:,:,2].max(1)<3.56)
        b[(b[:,0]==74) & ~remove,0]=pane
        m.changes[eid]=b[~remove]

        for xy,direction,w,z,h,points in series:
            if z<3.502 and arcade:
                opened+=1
                continue
            frame=Bay(m,*xy,*direction)
            fitted+=1
            # Follow each curved head in its own local plane. Older exports
            # clip each pane differently, particularly at the corner returns.
            outline=sh.MultiPoint(np.column_stack(((points[:,:2]-xy)@direction,points[:,2]))).convex_hull
            def head(u):
                return sh.intersection(sh.LineString([(u,z-.1),(u,z+h+.1)]),outline).bounds[3]
            entry=np.linalg.norm(xy-[-442.39,162.825])<.24 and z<.6
            spring=min(head(-w*.5+.001),head(w*.5-.001))
            arched=spring<z+h-.18
            if entry:
                for u in [0,-w*.259,w*.259]:
                    top=head(u)
                    if top>2.53:frame.slab(u,0,.043,.104,2.498,top-2.49,metal)
                continue
            bar=spring-.027 if arched else z+h*.737
            if z>3.5:
                frame.slab(0,0,w+.156,.218,z-.079,.088,lintel)
            frame.slab(0,0,w+.025,.145,z,.058,bronze)
            frame.slab(0,0,w-.016,.104,bar-.026,.052,bronze)
            for s in [-1,1]:
                frame.slab(s*(w*.5-.015),0,.052,.123,z+.029,spring-z-.006,metal)
            if not arched:
                frame.slab(0,0,w,.126,z+h-.05,.058,metal)
            count=4 if w>2.07 and z<3.5 else 3 if w>1.78 else 2 if w>1.04 else 1
            for j in range(1,count):
                u=w*(j/count-.5)
                top=head(u)
                frame.slab(u,0,.044,.129,z+.023,top-z-.034,metal)
            if arched and z<3.5 and w>1.7:
                frame.slab(0,0,w-.06,.112,z+.697,.037,bronze)
                frame.slab(0,0,w-.046,.118,bar+.036,.018,brass)
    print('Measured sashes',fitted,'open arcades',opened)
