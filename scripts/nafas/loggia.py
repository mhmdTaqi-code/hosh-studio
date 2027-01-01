"""Daftardar river court, coordinated with the 0 / 4 / 8 / 12 m floor plates.

The reference model includes a second three-storey elevation pasted across
incompatible slabs. Remove only the runs concerned, retain interior partitions,
and terminate glazing at the measured soffits, behind the arcades.
"""
import math
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

def parts(f):
    if not len(f):return
    v,n=np.unique(np.rint(f.reshape(-1,3)*1000).astype('i4'),axis=0,return_inverse=True)
    idx=n.reshape(-1,3);a=idx.ravel();b=np.roll(idx,1,axis=1).ravel()
    graph=coo_matrix((np.ones_like(a),(a,b)),shape=(len(v),len(v)))
    count,labels=connected_components(graph,directed=False)
    for key in range(count):
        yield np.flatnonzero(labels[idx[:,0]]==key)

def restore(model,Bay):
    def mat(rgb,tag=0):
        s=[tag,*rgb]
        if s not in model.palette:model.palette.append(s)
        return model.palette.index(s)
    wall=mat([238,239,236])
    cap=mat([250,248,239])
    stone=mat([201,201,191])
    shadow=mat([103,112,109])
    frame=mat([62,72,71])
    oak=mat([141,96,61])
    base=mat([139,134,117])
    metal=mat([163,137,93])
    glass=mat([74,116,124],6)
    pale=mat([107,158,164],1)
    room=mat([109,128,129],6)
    paver=mat([207,199,181])
    def bay(a,b):
        a,b=np.asarray(a),np.asarray(b)
        return Bay(model,*((a+b)/2),*(b-a)),np.linalg.norm(b-a)
    def shift(b,x,y):
        return b.origin[:2]+x*b.axes[0,:2]+y*b.axes[1,:2]
    def panel(b,a,c,d,e,color):
        p=np.array([a,c,d,e])@b.axes+b.origin
        for j in ([0,1,2],[2,3,0]):
            h=p[j]
            if np.linalg.norm(np.cross(h[1]-h[0],h[2]-h[0]))>1e-6:
                model.added.append([color,*h.ravel()])
    def use(i,cut):
        r=model.edit(i);m=r[:,1:].reshape(-1,3,3)
        keep=np.ones(len(m),bool)
        for ix in parts(m):
            lo,hi=m[ix].min((0,1)),m[ix].max((0,1))
            if cut((lo+hi)/2,hi-lo):keep[ix]=False
        model.changes[i]=r[keep]
    # The flat green proxy went straight through the fountain at +2.83 m.
    # There is a separate water element at grade. Keep roof planting.
    use(835073,lambda p,d:p[2]<4.0)
    # Remove the severed high strip of glass, including isolated end posts.
    for i in (786566,786568,786569,786570):
        use(i,lambda p,d:-175.61<p[0]<-152.39 and -97.52<p[1]<-91.8 and 6.27<p[2]<7.76 and d[2]<1.31)
    for i in (786617,786618,786582,786607):
        use(i,lambda p,d:-197.7<p[0]<-153.16 and -108.1<p[1]<-82.61)
    def pane(b,u,v,w,z,h,fill=glass,doors=False,columns=3):
        # Frames have full thickness so the reveal reads from the far side.
        b.slab(u,v,w,.049,z,h,fill)
        for t in (-1,1):
            b.slab(u+t*w*.5,v,.088,.136,z,h,frame)
        for H in (z+.035,z+h-.035):
            b.slab(u,v,w+.02,.134,H-.034,.068,frame)
        for t in range(1,columns):
            b.slab(u+w*(t/columns-.5),v,.062,.12,z+.04,h-.08,frame)
        b.slab(u,v,w,.117,z+h*.766,.053,frame)
        if doors:
            for s in (-1,1):
                b.slab(u+s*.123,v-.077,.033,.054,z+.84,.46,metal)
        elif w>1.2:
            b.slab(u,v-.138,w+.228,.48,z-.098,.105,cap)
            b.slab(u,v-.125,w+.172,.37,z+h-.015,.089,wall)
    def round_head(b,x,w,depth,top):
        # Arc extruded through both the springing block and a projecting
        # archivolt. Never use a flat arch texture or fill the passage.
        half=w*.5
        for j in range(24):
            i0,i1=[math.pi*(j+k)/24 for k in (0,1)]
            ax,cx=math.cos(i0),math.cos(i1)
            az,cz=math.sin(i0),math.sin(i1)
            u=x+half*ax;t=x+half*cx
            A=2.286+1.10*az;B=2.286+1.10*cz
            for y in (-depth*.5,depth*.5):
                panel(b,(u,y,A),(t,y,B),(t,y,top),(u,y,top),wall)
            r=depth*.5
            panel(b,(u,-r,A),(t,-r,B),(t,r,B),(u,r,A),wall)
            U=x+(half+.14)*ax;T=x+(half+.14)*cx
            C=2.286+1.24*az;D=2.286+1.24*cz
            panel(b,(u,-r-.071,A),(t,-r-.071,B),(T,-r-.071,D),(U,-r-.071,C),cap)
            panel(b,(u,-r-.071,A),(t,-r-.071,B),(t,-r,A),(u,-r,A),cap)
            panel(b,(U,-r-.071,C),(T,-r-.071,D),(T,-r,D),(U,-r,C),stone)


    # +V runs into each building. Clear the long circulation strips *before*
    # fitting the returns. Keep corner circulation open under both vaults.
    runs=[
      ((-176.25,-105.44),(-174.225,-85.14),4,12,0,1),
      ((-174.225,-85.14),(-196.3,-84.059),4,12,1,0),
      ((-153.56,-85.48),(-155.65,-106.52),4,8,0,-1)]
    interior=[i for i in (786441,786442,786444,786445,786446,786453,786477,786479,786482,
              786483,786484,786485,786487,786488,786489,786490,786491,786495,786511,
              786512,786513,786528,786529,786530,786532,786545,786546,786557,786558,
              786559,786560,786561,786566,786567,786568,786569,786570) if i in model.ids]
    for a,c,n,h,corner,side in runs:
        b,w=bay(a,c)
        p=Bay(model,*shift(b,0,1.09),*b.axes[0,:2])
        p.remove(interior,w+.11,3.23,-.48,3.841)
        p=Bay(model,*shift(b,0,.175),*b.axes[0,:2])
        p.remove(interior,w+.075,1.36,3.84,h+.27)
    # Retain the outer envelope of the western wing. The entrance,
    # forecourt, stair and lift lobby are a single volume on both levels.
    west,_=bay(*runs[0][:2])
    east,_=bay(*runs[-1][:2])
    def hall(q,x,w):
        for z in (0.,4.):
            start=2.606 if not z else .29
            d=4.855-start
            h=Bay(model,*shift(q,x,start+d/2),*q.axes[0,:2])
            h.remove(interior,w,d+.07,z+.008,z+3.847)
            h.slab(0,0,w+.03,d+.01,z-.158,.182,paver)
            for t in (-1,1):
                h.slab(t*(w/2-.006),0,.187,d+.1,z-.003,3.855,wall)
                h.slab(t*(w/2-.086),0,.064,d+.1,z,.156,stone)
            for side in [-1,1]:
                h.slab(side*3.51,d/2,.177,.206,z,3.849,wall)
    hall(west,-1.43,7.15)
    # Remove the piece of side wall left between bridge and gallery.
    Bay(model,*shift(west,0,1.1),*west.axes[0,:2]).remove(interior,3.50,2.2,4.006,7.61)
    lobby=Bay(model,*shift(east,0,2.86),*east.axes[0,:2])
    lobby.remove(interior,10.96,5.73,4.001,7.845)
    for t in (-1,1):
        lobby.slab(t*5.45,0,.178,5.92,4,3.861,wall)
    lobby.slab(0,2.824,11.11,.187,4,3.871,wall)
    lobby.slab(0,0,10.96,5.62,3.83,.188,paver)
    for a,c,n,h,corner,side in runs:
        b,w=bay(a,c)
        # Retain actual surveyed slab edges. Finish undersides and stone lip.
        b.slab(0,1.336,w+.084,3.24,-.19,.221,paver)
        b.slab(0,1.44,w+.06,3.45,3.68,.159,wall)
        b.slab(0,0,w+.169,.54,3.73,.265,wall)
        b.slab(0,-.04,w+.2,.66,3.782,.071,cap)
        b.slab(0,-.04,w+.25,.72,3.943,.085,cap)
        pitch=(w-.69)/n
        opening=pitch-.79
        for j in range(n+1):
            pos=(j-n/2)*pitch
            b.slab(pos,0,.79,.49,-.12,2.407,wall)
            b.slab(pos,0,.922,.61,.025,.27,stone)
            b.slab(pos,0,.934,.644,.29,.07,cap)
            b.slab(pos,0,.913,.60,2.17,.117,cap)
            b.slab(pos,0,.80,.52,2.286,1.469,wall)
        for j in range(n):
            pos=(j+.5-n/2)*pitch
            round_head(b,pos,opening,.49,3.759)
            left=pos-pitch/2;right=pos+pitch/2
            if side==1 and j==n-1:right=w/2-2.48
            if corner and not j:left=2.45-w/2
            cw=right-left
            p=(left+right)/2
            main=side==1 and j==1
            if not main:b.slab(p,2.628,cw+.075,.162,-.071,.447,wall)
            b.slab(p,2.645,cw+.056,.197,3.018,.86,wall)
            for t in (-1,1):
                b.slab(p+t*(cw/2-.144),2.638,.315,.218,.248,2.941,wall)
            if main:
                portal=Bay(model,*shift(b,p,2.598),*b.axes[0,:2])
                portal.frame(2.152,.216,.027,2.41)
                portal.slab(0,0,2.22,.53,-.083,.121,paver)
                pane(b,p,2.59,cw-.59,2.432,.603,glass,True,4)
                for t in (-1,1):
                    half=(cw-.59-2.152)/2
                    pane(b,p+t*(1.076+half/2),2.594,half,.027,2.405,pale,True,1)
            else:pane(b,p,2.597,cw-.59,.35,2.703,room,False,3 if cw>3 else 2)
            b.slab(p,2.51,cw-.398,.21,3.115,.192,oak)
            b.slab(pos,.94,1.26,.072,3.65,.05,cap)
        # Window spacing recomputed against the real level breaks 4 + 8.
        m=3
        step=(w-.64)/m
        for k in range(4,h,4):
            sill=k+.76
            if side and k==4:
                for t in (-1,1):
                    sw=(w+.13-3.32)/2
                    b.slab(t*(sw*.5+1.66),0,sw,.392,k-.004,.77,wall)
            else:b.slab(0,0,w+.13,.392,k-.004,.77,wall)
            b.slab(0,0,w+.13,.397,k+3.061,.949,wall)
            b.slab(0,-.015,w+.179,.475,k+3.817,.135,cap)
            for j in range(m):
                u=(j-1)*step;ww=step*.634
                if k==4 and j==1 and side:
                    # Door opening onto the glazed crossing.
                    ww=3.32
                    b.frame(2.05,.25,k,2.427)
                    pane(b,u,.012,ww,k+2.46,.624,glass,True,4)
                    for s in (-1,1):
                        pane(b,1.357*s,.015,.584,k+.012,2.466,room,True,1)
                else:pane(b,u,.012,ww,sill,2.314,glass if j!=1 else room,False,4)
                for f in (-1,1):
                    width=(step-ww)/2
                    b.slab(u+f*(ww+width)/2,0,width+.014,.398,sill-.005,2.345,wall)
                    b.slab(u+f*(ww/2+.037),-.161,.115,.165,sill-.08,2.482,cap)
            for f in (-1,1):
                b.slab(f*(w*.5-.146),0,.42,.415,sill-.03,2.382,wall)
            b.slab(0,.348,w+.084,1.16,k+3.82,.168,wall)
        b.slab(0,0,w+.16,.337,h,.755,wall)
        b.slab(0,0,w+.23,.418,h+.75,.086,cap)
        # Abutment at the open end of the arcade.
        for j in [-1,1]:
            if (j==1 and side==1) or (j==-1 and corner):continue
            b.slab((w*.5-.127)*j,2.513,.29,.45,-.085,3.85,wall)
            b.slab((w*.5-.098)*j,.33,.187,1.04,3.813,h-3.82,wall)

    # Connect both first floor landings. The old model had two railings
    # suspended 6.35m up, with neither a slab nor openings between wings.
    cross,d=bay((-175.2375,-95.29),(-154.605,-96))
    cross.slab(0,0,d+.36,3.45,3.59,.403,wall)
    cross.slab(0,0,d+.13,3.288,3.965,.045,paver)
    count=16
    for s in (-1,1):
        cross.slab(0,1.63*s,d+.28,.233,3.49,.51,wall)
        cross.slab(0,1.68*s,d+.28,.14,3.90,.126,cap)
        cross.slab(0,1.591*s,d+.14,.091,4.02,.097,frame)
        cross.slab(0,1.591*s,d+.14,.094,5.107,.081,oak)
        cross.slab(0,1.55*s,d+.34,.143,3.47,.078,stone)
        for j in range(count):
            u=d*((j+.5)/count-.5)
            cross.slab(u,s*1.591,d/count-.023,.035,4.09,1.037,pale)
            if j:cross.slab(u-d/(2*count),s*1.591,.042,.061,4.074,1.061,frame)
        for j in range(1,6):
            cross.slab(d*(j/6-.5),s*.96,.163,.163,3.573,.018,cap)
    # The return of the north portico is 2m shorter at the ground floor.
    # Carry the outer leaf on a pier and seat the architrave into the return.
    end,d=bay((-196.27,-84.05),(-196.67,-92.22))
    end.slab(0,.056,d+.228,.33,7.61,4.49,wall)
    end.slab(0,.056,d+.292,.404,12.097,.706,wall)
    end.slab(0,.056,d+.326,.446,12.798,.082,cap)
    for s in (-1,1):
        end.slab(s*(d/2-.21),.096,.471,.46,-.108,7.8,wall)
        end.slab(s*(d/2-.21),.096,.529,.53,.023,.35,stone)
