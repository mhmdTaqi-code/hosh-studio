"""Assembly details for the western arcade, the pavilion and the tower court.
Add trim to surveyed pane extents instead of projecting a generic window grid.
"""
import numpy as np

def finish(model,Bay):
    def tone(rgb,tag=0):
        row=[tag,*rgb]
        if row not in model.palette:model.palette.append(row)
        return model.palette.index(row)
    cap=tone([236,217,182])
    wall=tone([221,199,166])
    walnut=tone([129,77,45])
    grain=tone([153,97,53])
    dark=tone([73,58,43])
    brass=tone([174,131,72])
    pane=tone([80,124,135],1)
    def panel(a,b,c,d,mat):
        for tri in ((a,b,c),(c,d,a)):
            model.added.append([mat,*np.ravel(tri)])
    def edge(p,q,depth,z,h,mat,offset=0,overhang=0):
        v=q-p
        a=Bay(model,*((p+q)*.5),*v)
        a.slab(0,offset,np.linalg.norm(v)+overhang,depth,z,h,mat)
    def rim(p,z,h,depth,mat):
        for a,b in zip(p,np.roll(p,-1,0)):edge(a,b,depth,z,h,mat,overhang=depth*.61)
    # The chamfered return has a market passage at grade. A glazed laylight
    # completes the double height volume without blocking access on either side.
    outer=np.array([[-359.09,51.01],[-356.73,51.01],[-356.73,62.72],[-367.20,62.72]])
    inner=np.array([[-358.78,51.78],[-357.56,51.78],[-357.56,61.84],[-365.71,61.84]])
    for j,k in [(0,1),(1,2),(2,3),(3,0)]:
        a,b,c,d=outer[j],outer[k],inner[k],inner[j]
        for z in [7.745,7.957]:
            panel(*[np.r_[q,z]for q in [a,b,c,d]],cap)
        panel(*[np.r_[q,z]for q,z in [(a,7.745),(b,7.745),(b,7.957),(a,7.957)]],wall)
        panel(*[np.r_[q,z]for q,z in [(c,7.745),(d,7.745),(d,7.957),(c,7.957)]],walnut)
    panel(*[np.r_[q,7.989]for q in inner],pane)
    rim(outer,7.96,.10,.245,cap)
    rim(inner,7.93,.13,.127,dark)
    rim(inner,7.72,.08,.149,brass)
    for t in np.arange(1,10)/10:
        a=inner[0]*(1-t)+inner[-1]*t;b=inner[1]*(1-t)+inner[2]*t
        edge(a,b,.065,7.905,.117,dark)
    for x in np.arange(-358.58,-365.7,-1.04):
        v=(x-inner[0,0])/(inner[-1,0]-inner[0,0])
        a=inner[0]*(1-v)+inner[-1]*v
        edge(a,np.array([x,61.84]),.047,7.927,.082,dark)
    # A properly lined head and stone reveals frame the 8.1m walk-through.
    a=Bay(model,-363.038,56.58,.57358,-.81915)
    a.slab(0,-.093,8.96,.283,2.46,.28,walnut)
    a.slab(0,-.22,9.02,.06,2.685,.065,brass)
    a.slab(0,-.12,9.53,.39,2.755,.155,cap)
    for side in (-1,1):
        a.slab(4.158*side,-.10,.20,.285,.015,2.48,walnut)
        a.slab(4.313*side,-.131,.19,.32,.015,2.46,cap)
        a.slab(4.24*side,-.142,.38,.39,.015,.247,brass)
        for u in (.286,.425,.568):
            a.slab(side*(4.24+u),-.065,.061,.179,.025,2.71,grain)
    # Neighbouring masonry reveal rounds the sharp corner of the west wing.
    b=Bay(model,-367.99,63.69,.57358,-.81915)
    for z in (0.11,3.52,7.54,11.55):
        b.slab(0,-.062,2.73,.151,z,.103,cap)
    for z in (1.39,5.05,9.11):
        for t in range(5):
            b.slab((t-2)*.193,-.044,.132,.105,z,1.32,dark)
            b.slab((t-2)*.193,-.132,.047,.123,z-.077,1.49,walnut)
        b.slab(0,-.157,1.36,.257,z-.133,.11,cap)
        b.slab(0,-.157,1.36,.257,z+1.353,.107,cap)
    import arches
    arches.finish(model,Bay)

    # Two blind Revit partitions face the lane beyond the return. Cut real
    # reveals down to the sill and fit a paired casement within each opening.
    for i,y in enumerate((75.78,78.66,81.82,84.77)):
        eid=769810 if i<2 else 769813
        a=Bay(model,-368.89,y,0,-1)
        for z,h,w in ((.56,2.34,2.15),(4.83,1.87,1.66)):
            a.remove((eid,),w,.69,z,z+h)
            a.slab(0,.023,w,.037,z,h,pane)
            # Secondary opaque backdrop prevents the open Revit internals
            # from reading through this residential wing.
            a.slab(0,.46,w+.34,.08,z-.23,h+.48,tone([42,55,55]))
            for s in (-1,1):
                a.slab(s*w/2,0,.09,.31,z,h,cap)
                a.slab(s*(w/2-.071),-.075,.07,.113,z,h,walnut)
            a.slab(0,-.056,.077,.091,z,h,walnut)
            a.slab(0,-.056,w,.12,z+h-.45,.055,walnut)
            a.slab(0,-.051,w+.23,.36,z-.04,.11,cap)
            a.slab(0,-.051,w+.23,.36,z+h-.04,.12,cap)
            a.slab(0,-.038,w+.32,.405,z+h+.076,.056,wall)
            if i in (0,3) and z>4:
                for j in range(-4,5):
                    a.slab(j*.182,-.195,.058,.136,z+.06,h-.08,grain)
    base=Bay(model,-368.89,80.35,0,-1)
    for z,deep,h,col in [(.015,.26,.29,wall),(3.54,.41,.12,cap),(3.71,.352,.066,dark),
                         (7.62,.43,.14,cap),(7.83,.391,.063,walnut),(8.018,.49,.12,cap)]:
        base.slab(0,0,12.28,deep,z,h,col)
    for y in (74.45,77.22,80.29,83.34,86.23):
        a=Bay(model,-369.022,y,0,-1)
        a.slab(0,0,.238,.177,.024,3.52,wall)
        a.slab(0,0,.37,.239,.024,.44,cap)
        a.slab(0,0,.38,.26,3.25,.25,cap)
        a.slab(0,0,.45,.32,3.46,.1,dark)
    for x in (-364.53,-359.27):
        a=Bay(model,x,62.64,1,0)
        for side in (-1,1):
            a.slab(side*.928,0,.098,.194,8.90,1.79,cap)
        a.slab(0,0,2.01,.228,8.82,.118,cap)
        a.slab(0,0,2.01,.217,10.61,.134,cap)
    # Coping continues around the setback and lines up with the old parapet.
    a=Bay(model,-361.89,62.62,1,0)
    a.slab(0,0,10.50,.259,12.53,.11,cap)
    a.slab(0,0,10.36,.26,11.87,.125,cap)

