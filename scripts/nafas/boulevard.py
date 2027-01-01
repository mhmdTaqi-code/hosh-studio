"""Coordinate Rashid storefronts, walkable forecourts and the carriageway.

All coordinates are in the same local metres as the studio drawings. Facade
adjustments are applied in the presentation export, never to the source RVT.
"""
import numpy as np
import shapely as sh
import citylimits as city
from market import tint,pad
from math import ceil

def street():
    # The road in this sheet has a step and two separate fans under the
    # bridge. Replace the fans at the abutments and the old turning head.
    main=city.flat(361058,-.16,.17)
    main=main.difference(sh.box(-568,205.16,-493.5,251))
    main=main.difference(sh.box(-548,-167,-500,-74.08))
    main=main.difference(sh.box(423,-173,516,-105.63))
    main=main.difference(sh.box(472,133,504,160))
    # Overlap the inclined end edge only under the deck. This removes the
    # exposed triangular piece of the underlying pavement at each skew joint.
    patch=sh.union_all([
        sh.Polygon([(-519.03,-74.06),(-511.02,-74.06),(-511,-76.6),(-519.22,-76.6)]),
        sh.Polygon([(461.73,-105.61),(469.89,-105.61),(469.09,-109.7),(460.95,-109.7)])
    ])
    return main.union(patch,grid_size=.01).simplify(.032)

def reshape(p):
    # The theatre, hotel, gardens, lower level and the heritage museum have
    # surveyed doorways. Only move vertices on the exposed Market Street edge.
    x,y=p[:,0],p[:,1]
    use=(x>=-268)&(x< -138)&(y>120)
    if not use.any():return
    X=x[use];Y=y[use]
    # Linear across the principal face. Its internal plan is untouched
    # south of the 121m station. Compress only the bays that cross the curb.
    # Preserve a continuous promenade along the whole facade. The
    # previous setback left only 1.1 m free at the Murjan corner.
    amt=np.interp(X,[-268,-253,-222,-207,-196,-190,-180,-144,-138],
                  [0,.2,1.14,1.55,3.27,4.31,4.972,6.886,0])
    weight=np.clip((Y-121.)/18.,0,1)
    y[use]=Y-amt*weight

def adjust(model,Bay):
    ra=np.array(city.profile())
    # Street-side piers and latticework need exactly the same displacement
    # as the wall; independent clipping creates floating brackets.
    for i in model.ids:
        if i==821765: # triangular proxy in the oval itself
            model.changes[i]=np.empty((0,10),'<f4')
            continue
        if 785716<=i<785833 or i in (786435,786437,786438,786439,833662,837486):
            f=model.edit(i)
            v=f[:,1:].reshape(-1,3)
            reshape(v)
            f[:,1:]=v.reshape(-1,9)
        if 362720<=i<=362832 or 768325<=i<=768336:
            f=model.edit(i)
            v=f[:,1:].reshape(-1,3)
            w=np.interp(v[:,0],[-451,-435,-417,-404,-392,-380,-370],[0,.08,1.65,1.96,2.15,2.28,0])
            v[:,1]-=w*np.clip((v[:,1]-177.26)/3.28,0,1)
            f[:,1:]=v.reshape(-1,9)
        if 812000<=i<831000:
            g=model.edit(i)
            if not len(g):continue
            v=g[:,1:].reshape(-1,3);x,y=v[:,:2].T
            if x.max()<-503 or x.min()>420 or y.max()<2:continue
            st=np.interp(x,*ra.T)
            d=st-y
            # Retain the full alley widths at the backs of these plots.
            # Only the street ends of the unmeasured masses are adjusted.
            k=(d>=.0)&(d<7.1)&(x<421)&(x>-505)
            v[k,1]-=np.maximum(0,6.14-d[k])
            g[:,1:]=v.reshape(-1,9)
    if model.added:
        f=np.array(model.added,dtype='<f4')
        v=f[:,1:].reshape(-1,3)
        reshape(v)
        f[:,1:]=v.reshape(-1,9)
        model.added=list(f)
    carriageway(model,ra)
    # Replace the two coincident civic asphalt faces by a single surface
    # compiled with the OSM extensions. Keep original road paint and kerbs.
    model.changes[361058]=np.empty((0,10),'<f4')
    # The heritage-centre link has a second, independent road finish
    # whose top is only one millimetre below the shared asphalt.
    model.changes[785710]=np.empty((0,10),'<f4')
    subbase(model,ra)
    for i in (361059,361060):
        f=model.edit(i)
        v=f[:,1:].reshape(-1,3)
        v[:,2]=np.where(v[:,2]>.039,.054,.051)
        f[:,1:]=v.reshape(-1,9)
    streetids=[361059,361060]+list(range(785924,785931))
    # Clip both old ends buried below the cast bridge decks.
    for x,y,w,h in ((-515,-103.7,16.23,59.2),(464.8,-132.6,26.21,53.95)):
        Bay(model,x,y,1,0).remove(streetids,w,h,-.38,.37)
    # Single pedestrian surface around the oval, no open-end kerb or
    # projecting stop line across the centre of the south entry.
    Bay(model,-519.04,217.96,1,0).remove(streetids,15.6,34,-.36,.38)
    # Local masonry piers and metal screen at the old CBI frontage.
    fence(model,Bay,ra)


def fence(model,Bay,ra):
    # Same datum as the souq screens on Al Rashid. Keep a pair of clear
    # entrance paths opposite the porticoes, including the smaller east bay.
    # Continuous ribbed panels, as seen from the contemporary street.
    # Paint is a cool violet-grey. Retain the public routes through the
    # two entrances and the lane instead of sealing the gates shut.
    edge=tint(model,[120,114,137])
    field=tint(model,[101,94,124])
    foot=tint(model,[76,73,88])
    joint=tint(model,[55,51,70])
    cap=tint(model,[145,142,155])
    stripe=tint(model,[181,161,123])
    p=np.array([-80.8, np.interp(-80.8,*ra.T)-6.76])
    q=np.array([-30.94, np.interp(-30.94,*ra.T)-6.76])
    L=np.linalg.norm(q-p)
    c,s=(q-p)/L
    b=Bay(model,*p,c,s)
    model.bankseals=[]
    def post(b,u):
        b.slab(u,0,.439,.501,-.086,.309,foot)
        b.slab(u,0,.302,.409,.202,2.388,edge)
        b.slab(u,0,.349,.447,2.577,.073,joint)
        b.slab(u,0,.398,.491,2.645,.063,cap)
    def run(b,x1,x2,first=True,last=True):
        W=x2-x1;count=max(1,round(W/3.16))
        for j in range(int(not first),count+int(last)):post(b,x1+j*W/count)
        for j in range(count):
            u=x1+(j+.5)*W/count
            w=W/count-.291
            b.slab(u,0,w,.281,-.08,.352,foot)
            b.slab(u,0,w,.204,.267,2.213,field)
            b.slab(u,0,w,.273,2.451,.098,edge)
            b.slab(u,0,w,.312,2.545,.037,cap)
            for h in [.292,2.297]:
                b.slab(u,0,w-.052,.261,h,.118,edge)
            for s in [-1,1]:
                b.slab(u+s*(w*.5-.083),0,.113,.268,.398,1.906,edge)
            b.slab(u,0,w-.39,.213,.48,1.74,tint(model,[114,107,137]))
            if b is main:
                # Raised medallions visible from both ends of the street.
                centre=b.origin+u*b.axes[0]+.123*b.axes[1]
                model.bankseals.append(['cbiseal',*centre[:2],float(np.arctan2(b.axes[0,1],b.axes[0,0])+np.pi),1.356,.918,.918,0])
    main=b
    for a,d in [(0,9.45),(14.64,37.4),(41.5,L)]:run(b,a,d)
    # Carry the same metal work behind the corner and around the plot.
    # Keep each shared pier once. A staff opening faces the rear lane.
    ends=[q,(-29.954,111.4),(-31.072,74.737),(-76.94,70.48),p]
    for i,(a,d) in enumerate(zip(ends,ends[1:])):
        vec=np.subtract(d,a)
        total=np.linalg.norm(vec)
        side=Bay(model,*a,*vec)
        if i==2:
            run(side,0,26.533,False)
            run(side,30.486,total)
        else:run(side,0,total,False,i!=len(ends)-2)
    for u,w in [(12.045,5.19),(39.45,4.10)]:
        b.slab(u,0,w+.271,.684,2.701,.45,joint)
        b.slab(u,0,w+.383,.741,3.149,.068,cap)
        b.slab(u,.351,w+.232,.028,2.735,.024,stripe)
        b.slab(u,.351,w+.232,.028,3.112,.024,stripe)
        centre=b.origin+u*b.axes[0]+.369*b.axes[1]
        model.bankseals.append(['cbilabel',*centre[:2],float(np.arctan2(s,c)+np.pi),2.936,2.926,.334,0])
        for j in (-1,1):
            t=u+w*.427*j
            b.slab(t,0,.152,.171,.016,2.706,joint)
            b.slab(t,.008,.179,.18,.807,.087,stripe)
            b.slab(t,.008,.179,.18,2.267,.034,stripe)
            b.slab(t,.005,.174,.194,2.432,.207,edge)
            # Sliding leaves shown in the open position, on the inside.
            b.slab(u+w*.76*j,-.337,w*.51,.105,.071,2.522,field)
            for k in range(9):
                b.slab(u+(w*.523+(w*.468)*k/8)*j,-.344,.031,.127,.116,2.425,edge)


def carriageway(model,ra):
    # Older garden and drop-off meshes crossed the kerb, leaving a crescent
    # over the asphalt and two raised grass rectangles in the taxi lane.
    # Cut by *station*: a chord between the two ends of a long intersected
    # triangle will deviate from a curving street by up to several metres.
    def clip(poly,v):
        q=[]
        for a,b,u,w in zip(poly,poly[1:]+poly[:1],v,v[1:]+v[:1]):
            if u>=0:q.append(a)
            if (u>0 and w<0) or (u<0 and w>0):q.append(a+(b-a)*(u/(u-w)))
        return q
    def fan(k,poly):
        for j in range(2,len(poly)):
            a,b,c=poly[0],poly[j-1],poly[j]
            if np.linalg.norm(np.cross(b-a,c-a))>1e-6:yield [k,*a,*b,*c]
    for item in (361018,785717,833925,786437,786438,786439):
        data=model.edit(item)
        pieces=[]
        limit=5.83 if item==833925 else 5.104
        for row in data:
            t=row[1:].reshape(3,3)
            lo,hi=t[:,0].min(),t[:,0].max()
            if t[:,1].max()<np.interp(hi,*ra.T)-limit-.1:
                pieces.append(row);continue
            ix=np.searchsorted(ra[:,0],lo,side='right')-1
            while ix<len(ra)-1:
                a,y=ra[ix];b,Y=ra[ix+1]
                p=list(t.astype(float))
                if lo<a:p=clip(p,[v[0]-a for v in p])
                if hi>b:p=clip(p,[b-v[0] for v in p])
                if len(p)>=3:
                    p=clip(p,[(y-limit)+(v[0]-a)*(Y-y)/(b-a)-v[1] for v in p])
                    pieces.extend(fan(row[0],p))
                ix+=1
                if b>=hi:break
        model.changes[item]=np.array(pieces,dtype='<f4').reshape(-1,10)
        if item==833925:
            new=model.changes[item]
            top=new[new[:,3::3].min(1)>.2,1:].reshape(-1,3,3)
            beds=sh.union_all(sh.polygons(top[:,:,:2]),grid_size=.006)
            # Finish the newly exposed grass edge with a continuous plinth.
            for p in sh.get_parts(beds.intersection(sh.box(-41,112,-15,135))):
                strip=sh.LineString(p.exterior.coords).buffer(.073,join_style=2)
                pad(model,strip,.108,tint(model,[218,209,188]),-.065,tint(model,[187,171,141]))


# Cultural centre, the last approach to Ahrar. Original reveal, landing
# and handrails left no path along the building past the street stairs.
# Translate the frontage along its party wall, retaining the actual slope
# of the window line. Relax the change within the first room depth only.
def museum_front(model,Bay):
    for k in model.ids:
        if not 785490<=k<785709 or k in (785578,785592):continue
        a=model.records[model.ids[k]]
        if not len(a):continue
        p=a[:,1:].reshape(-1,3)
        def displacement(p):
            normal=(p[:,0]-376.91)*.2715+(p[:,1]-11.18)*.9624
            return np.where((p[:,0]>338)&(p[:,0]<417),np.clip((normal+5.063)/4.59,0,1),0)
        d=displacement(p)
        if not d.any():continue
        a=model.edit(k)
        p=a[:,1:].reshape(-1,3)
        p[:,:2]-=d[:,None]*np.array([.302,2.046])
        a[:,1:]=p.reshape(-1,9)
    entry=Bay(model,376.608,9.134,.9624,-.2715)
    # Continuous stone under the ramp and across the former construction
    # recess behind the kerb. Follow the bend in the road at both ends.
    e=entry
    path=sh.Polygon([tuple((e.origin+np.array([u,v,0])@e.axes)[:2])for u,v in
        [(-36.7,-.07),(39.5,-.07),(39.5,5.36),(-36.7,5.36)]])
    path=path.difference(city.line(city.profile()).buffer(4.81,join_style=2))
    pad(model,path,.073,tint(model,[227,219,200]),-.165)
    # Fine bronze edge, recessed timber soffit and bilingual name plate.
    metal=tint(model,[70,62,54])
    tan=tint(model,[162,111,69])
    amber=tint(model,[204,156,84])
    pale=tint(model,[229,220,201])
    for u in (-1.422,1.422):
        e.slab(u,.193,.245,.29,.79,2.927,pale)
        e.slab(u,.24,.054,.279,.797,2.896,metal)
        e.slab(u,.375,.042,.035,1.216,1.912,amber)
    e.slab(0,.83,4.55,1.628,3.735,.156,metal)
    e.slab(0,.87,4.47,1.578,3.823,.086,amber)
    e.slab(0,.882,4.61,1.61,3.887,.139,pale)
    e.slab(0,1.592,4.471,.128,3.573,.419,metal)
    for u in (-2.173,2.173):e.slab(u,1.657,.09,.025,3.638,.265,amber)
    for j in range(34):
        e.slab((j-16.5)*.123,.855,.095,1.346,3.692,.049,tan)
    return e


def subbase(model,ra):
    # Bridge the narrow cracks between the original curb, site and
    # heritage-centre sheet below the visible paving. Keep the two
    # sunken courtyards, stairs and underpass open along their own walls.
    path=city.line(ra).buffer(6.21,join_style=2).intersection(sh.box(283,-11,484,58))
    path=path.union(sh.box(417,-65,474,12.5))
    path=path.union(sh.box(279,-56.22,336.34,-38.1))
    stone=tint(model,[212,199,179])
    pad(model,path.simplify(.017),-.075,stone,-.217)
    # The west rim of the lower courtyard. Stop well before the steps
    # to keep the river ramp clear in both directions.
    pad(model,sh.box(342.64,-99.97,344.41,-78.47),-.052,stone,-.32)

    # East of the museum there was a narrow daylight slot between the
    # stair retaining wall (x=414.30) and the adjoining paving. Bridge the
    # joint, keeping the below-grade stairwell and lifts clear.
    pad(model,sh.box(414.27,-31.88,415.04,-.935),-.066,stone,-.352)
