"""River wing of the cultural centre. All bays in site metres."""
from loggia import parts
import numpy as np

def screens(f):
    m=f.m
    # The scanned outer screens are broken fans at the heads of 50 windows.
    # These panels cover glass at the exact same location. Keep the subfloor
    # threshold. Renew the caps on the surveyed mullions from the intact glass.
    shade=m.edit(785606)
    m.changes[785606]=shade[shade[:,3::3].max(1)<-3.19]
    # The lower rails and 104 white stubs belonged to those same screens,
    # but were bundled with the cornice rather than the curtain wall.
    old=m.edit(785595)
    bars=old[:,1:].reshape(-1,3,3)
    cut=[]
    for ids in parts(bars):
        if len(ids)!=12:continue
        a=bars[ids];lo,hi=a[:,:,2].min(),a[:,:,2].max()
        if abs(lo-.79)<.002 and abs(hi-2.16)<.002 or abs(lo-.695)<.002 and abs(hi-.79)<.002:
            cut.extend(ids)
    assert len(cut)==130*12
    m.changes[785595]=np.delete(old,cut,axis=0)
    glass=m.edit(785489)[:,1:].reshape(-1,3,3)
    applied=set()
    for ids in parts(glass):
        a=glass[ids]
        p=a.reshape(-1,3)
        z=p[:,2].min();h=p[:,2].max()-z
        X,Y=p[:,:2].mean(0)
        if Y> -51.7 or X<377.56 or h<1.51:continue
        # The closed window boxes have four real corners, even on the
        # rotated southern wing. Use the longest side, never a world axis.
        q=p[p[:,2]<z+.015,:2].astype(float)
        q=np.unique(q.round(4),axis=0)
        if len(q)!=4:continue
        ctr=q.mean(0)
        direction=np.linalg.eigh(np.cov(q.T))[1][:,-1]
        u=np.ptp((q-ctr)@direction)
        if u<.236 or u>2.17:continue
        b=f.Bay(m,*ctr,*direction)
        total=2.977 if z>-.48 else 2.975
        base=z-.05
        for s in (-1,1):
            x=s*(u*.5+.024)
            pt=f.xy(b,x,0)
            key=tuple(round(c,1)for c in [*pt,base])
            if key in applied:continue
            applied.add(key)
            f.box(b,x,0,.062,.156,base,total,'metal')
        for i,v in enumerate([base+.023,z+h+.026,base+total-.024]):
            f.box(b,0,0,u+.018,.16,v-.028,.056,'metal')
        f.box(b,0,0,u+.027,.203,base+.016,.046,'edge')
    print('Annex curtain wall jambs',len(applied))

def lining(f):
    # Revit's oversized door families carry a six-metre-wide red lining
    # flush with the plaster and a header above the floor finish. Preserve
    # each clear doorway but return its lining to the adjacent white wall.
    m=f.m
    lining=m.edit(785493)
    tri=lining[:,1:].reshape(-1,3,3)
    for ids in parts(tri):
        p=tri[ids]
        dz=np.ptp(p[:,:,2])
        if dz>3.18:
            ceiling=p[:,:,2].min()+3.993
            tri[ids,:,2]=np.minimum(ceiling,p[:,:,2])
            lining[ids,0]=54
    # Fit a narrow timber surround at the real door, with a stone head.
    leaves=m.edit(785491)
    t=leaves[:,1:].reshape(-1,3,3)
    for ids in parts(t):
        p=t[ids].reshape(-1,3).astype(float)
        xy=p[:,:2]
        z=p[:,2].min();H=np.ptp(p[:,2])
        if H<2.04 or np.ptp(xy,axis=0).max()<1.83:continue
        if xy[:,1].mean() < -38:continue
        # Minimum rectangle axes avoid the fitting triangles at the handle.
        import shapely as sh
        r=np.asarray(sh.MultiPoint(xy).minimum_rotated_rectangle.exterior.coords)
        d=np.diff(r,axis=0);sizes=np.linalg.norm(d,axis=1)
        b=f.Bay(m,*r[:4].mean(0),*d[sizes.argmax()])
        W=sizes.max()
        for s in [-1,1]:
            f.box(b,s*(W*.5+.037),0,.079,.401,z,H+.04,'wood')
        f.box(b,0,0,W+.16,.405,z+H,.109,'wood')
        f.box(b,0,0,W+.261,.44,z+H+.108,.068,'cream')

def entrance(f):
    # Preserve the open river arcade. Pick up the long soffit at four
    # points, leaving three fully open bays and the central walking axis.
    b=f.bay((377.21,-59.472),np.pi/2)
    f.box(b,0,-.061,14.25,.443,2.672,.327,'chalk')
    f.box(b,0,-.062,14.31,.472,2.641,.061,'cream')
    for x in [-6.863,-2.262,2.262,6.855]:
        f.box(b,x,-.077,.332,.354,-.057,2.772,'chalk')
        f.box(b,x,-.077,.416,.436,-.04,.243,'edge')
        f.box(b,x,-.077,.395,.408,.199,.068,'light')
        f.box(b,x,-.077,.48,.445,2.48,.192,'chalk')
        f.box(b,x,-.077,.382,.421,2.405,.08,'brass')
    # Connect both seating rooms at the door-free middle of the aisle.
    a=f.Bay(f.m,401.792,-98.553,0,1)
    a.remove([785506],2.16,.478,-.026,2.394)
    for x in [-1.082,1.082]:
        f.box(a,x,0,.089,.266,0,2.431,'oak')
    f.box(a,0,0,2.253,.272,2.35,.108,'oak')
    # Short transverse beams over the open foyer. Their ends meet the glass
    # spandrels. Keep the central opening of the stair unobstructed.
    for x in (382.04,386.72):
        d=f.bay((x,-59.695),np.pi/2)
        f.box(d,0,0,13.893,.236,2.785,.186,'chalk')

def build(f):
    screens(f)
    lining(f)
    entrance(f)

