"""Extend the measured quay section right up to the access stairs.

Station rows are the dry and wet edges of the frontage, from the source
geometry. Keep the taper of the bank. The five noses, heel and paving of
the last station coincide with the return of element 785564 (to 1 mm).
"""
import numpy as np

stands={
    843970:[(-355.332,-122.950,-355.773,-133.035),(-319.31,-124.116,-319.31,-134.956),(-286.441,-125.848,-286.441,-136.688)],
    843974:[(-276.459,-126.374,-276.459,-137.214),(-220.092,-129.345,-222.999,-140.031)],
    843978:[(-120.50,-134.350,-120.50,-146.180),(-98.044,-135.375,-98.044,-149.330)],
    843982:[(-88.065,-135.925,-88.065,-150.091),(-43.342,-138.139,-43.342,-151.843)],
    843986:[(-33.356,-138.687,-33.356,-152.242),(11.554,-141.107,11.554,-153.932)],
    843990:[(21.543,-141.658,21.543,-154.585),(66.257,-143.92,66.257,-155.535)],
    843994:[(76.243,-143.828,76.243,-155.507),(121.157,-144.219,121.157,-155.039)],
    # The projecting river-square apron used eight different elements.
    # Use a single continuous ruled strip through BOTH bends. No end
    # cap or new start joint at x=293.5, including the lowest towpath.
    843998:[(131.141,-143.957,131.141,-154.824),
            (162.56,-143.633,158.272,-154.545),
            (178.085,-173.850,172.550,-182.334),
            (249.601,-178.143,254.228,-187.237),
            (270.720,-145.155,276.050,-153.150),
            (293.50,-141.134,293.50,-150.070),(322.50,-128.499,322.50,-144.152),(332.5,-126.78,332.5,-142.960)],
}

def belts(row):
    a,b,c,d=row
    v=np.array([c-a,d-b])
    length=np.linalg.norm(v)
    # The detailed end of the master plan has a 0.62 m coping. Taper
    # the widths on the narrow western runs, without losing a level.
    s=min(length/16.18,1.)
    t=.62*s
    step=(length-t-3.47*s)/5
    limits=[0,t]
    for i in range(1,6):
        limits.extend((t+i*step-.6045*s,t+i*step))
    limits.append(length)
    return [np.array([a,b])+v*(x/length) for x in limits]

def extend(model,lawn,stone,path):
    def quad(a,b,c,d,color):
        model.added.append([color,*a,*b,*c])
        model.added.append([color,*a,*c,*d])
    def vertical(a,b,h,z,color):
        quad((*a,z),(*b,z),(*b,h),(*a,h),color)
    levels=[(0,path)]
    for i in range(5):
        levels.extend([(-.65-.7*i,lawn),(-.60-.7*i,stone)])
    levels.append((-4.20,path))
    old_turf=model.edit(843971)[0,0]
    for eid in (845692,845698,845702,845714,845716,845726,845731,845734):
        model.changes[eid]=np.empty((0,10),'<f4')
    for start,stations in stands.items():
        for eid in range(start,start+4):
            src=model.edit(eid)
            # The top promenade and parts of the stair slab share IDs
            # with the old grass blocks. Retain the non-grass parts.
            model.changes[eid]=src[src[:,0]!=old_turf]
        profiles=list(map(belts,stations))
        for k,(top,mat) in enumerate(levels):
            for left,right in zip(profiles,profiles[1:]):
                a,b,c,d=left[k],left[k+1],right[k+1],right[k]
                quad((*a,top),(*b,top),(*c,top),(*d,top),mat)
                z=levels[k+1][0] if k+1<len(levels) else -4.71
                vertical(b,c,top,z,stone)
                if k==0:vertical(d,a,top,-4.71,stone)
            for end in (profiles[0],profiles[-1]):
                if end is profiles[-1] and start==843998:continue
                vertical(end[k],end[k+1],top,-4.71,stone)
    # The wide amphitheatre has a different, stepped plan. Keep its
    # surveyed footprint and apply the same turf and cut-stone faces.
    for eid in (844002,844003,844004):
        f=model.edit(eid)
        p=f[:,1:].reshape(-1,3,3)
        f[:,0]=np.where(np.ptp(p[:,:,2],axis=1)<.01,lawn,stone)

    # The square's ornamental trees were baked into the architectural
    # layer, including their own stems. Transfer each entire instance to
    # the grounded sidr batches, retaining the planting-bed coordinates.
    for eid in sorted(model.ids):
        if not 845685<=eid<=845746:continue
        s=model.edit(eid)
        if not len(s):continue
        if not np.any(s[:,0]==251):
            s[s[:,0]==249,0]=lawn
            continue
        stem=s[s[:,0]==251,1:].reshape(-1,3)
        crown=s[s[:,0]!=251,1:].reshape(-1,3)
        x,y,_=.5*(stem.min(0)+stem.max(0))
        h=float(crown[:,2].max())
        width=float(np.ptp(crown[:,0]))
        model.trees.append([round(float(k),3) for k in (x,y,h,width)])
        model.changes[eid]=np.empty((0,10),'<f4')
