"""Al Rashid. Replace survey massing at the street line only.
A road station, two parallel offsets and a single set of addresses shared
by the masonry, collision sheet and the close-up shop fit-out. Retain the
unmodified rear lot lines, courtyards and pedestrian passage mouths.
"""
from math import atan2
import json
from pathlib import Path
import numpy as np
import shapely as sh
import citylimits as city
from market import pad,tint

ARCADE=2.558
FACE=9.178
CLEAR=FACE-ARCADE
def pieces(shape,kind):
    for item in sh.get_parts(shape):
        if item.geom_type==kind:yield item
        elif item.geom_type.startswith(('Multi','Geometry')):yield from pieces(item,kind)

def blueprint(model):
    road=city.line(city.profile())
    data={}
    # Keep the hotels, museum, market courts, Rafidain, the CBI and the
    # curved courtyard on their design footprints. These are study masses.
    omit=set(json.loads((model.root/'nafas-geodata/removed-proxies.json').read_text()))
    for k in sorted(model.ids.keys()-omit):
        if not 812000<=k<831000 or k==827527:continue
        raw=model.records[model.ids[k]]
        if not len(raw):continue
        v=raw[:,1:].reshape(-1,3)
        x,y,z=v.min(0);u,b,h=v.max(0)
        if x< -503 or u>455 or y>223 or b< -1:continue
        if len(np.unique(np.round(v[:,2],2)))!=2:continue
        if model.palette[int(raw[0,0])][0]!=3:continue
        shape=city.flat(k,1.2,110)
        if shape.is_empty or shape.distance(road)>12.1:continue
        H=max(float(h),[7.82,8.34,7.69,8.07,10.6,8.18][k%6])
        if H>11.8 and H<13.:H=12.08
        data[k]=(shape,int(raw[0,0]),H)
    return road,data

def schedule(road,data):
    # A perpendicular ray at 100 mm intervals identifies the first actual
    # plot. Only a continuous plot is allowed to receive a gallery.
    profile=np.asarray(road.coords)
    length=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(profile,axis=0),axis=1))]
    dist=np.arange(.10,length[-1]-.1,.1)
    def pts(t):return np.stack([np.interp(t,length,col) for col in profile.T],axis=-1)
    def tangent(t):
        d=pts(t+3)-pts(t-3)
        return d/np.linalg.norm(d,axis=-1,keepdims=True)
    active=set()
    wall={}
    addresses=[]
    a=pts(dist);d=tangent(dist);normal=np.c_[-d[:,1],d[:,0]]
    # Include only plots with a credible building depth. Very thin
    # fragments are handled as secondary pieces of the adjoining plot.
    for s in (-1,1):
        stem=normal*s
        sample=a+stem*FACE
        use=np.zeros(len(a),int)
        depth=np.full(len(a),-1.)
        steps=np.arange(4.05,16.51,.216)
        for k,(shape,mat,h) in data.items():
            if shape.area<7.6:continue
            x,y,u,v=shape.bounds
            if not s*(shape.centroid.y-np.interp(shape.centroid.x,*profile.T))>0:continue
            keep=(sample[:,0]>x-3.245)&(sample[:,0]<u+3.245)
            v0=a[keep,None,:]+stem[keep,None,:]*steps[None,:,None]
            mask=sh.contains_xy(shape,v0[:,:,0],v0[:,:,1])
            onset=steps[mask.argmax(1)]
            back=steps[len(steps)-1-mask[:,::-1].argmax(1)]
            ok=(onset<11.866)&(back>FACE+.774)&(back-onset>1.35)&mask.any(1)
            win=np.flatnonzero(keep)[ok&((depth[keep]<0)|(onset<depth[keep]))]
            use[win]=k
            depth[win]=onset[ok&((depth[keep]<0)|(onset<depth[keep]))]
        cut=np.flatnonzero(np.diff(use))+1
        for lo,hi in zip(np.r_[0,cut],np.r_[cut,len(a)]):
            k=use[lo]
            if not k or hi-lo<26:continue
            # Don't replace alley returns or fan a store into its neighbour.
            if (s>0 and -268<sample[lo,0]<-150):continue
            if (s>0 and k in (819148,820431)):continue
            shape,mat,H=data[k]
            count=max(1,round((hi-lo)*.1/15.5))
            # The ends of both wings use the same stations where they meet.
            for u0,u1 in zip(np.linspace(lo,hi-1,count+1)[:-1],np.linspace(lo,hi-1,count+1)[1:]):
                j,l=round(u0),round(u1)
                p,q=(sample[j],sample[l]) if s==1 else (sample[l],sample[j])
                L=np.linalg.norm(q-p)
                axis=(q-p)/L
                facing=np.array([-axis[1],axis[0]])
                P=p+.046*axis;Q=q-.046*axis
                if L<2.44:continue
                u=(p+q)/2
                # Overlap beyond the display line tapers into the original
                # walls. The edge on the bazaar is the common offset.
                rr=1.05+np.maximum(0,depth[j:l].max()-FACE)
                seam=sh.Polygon([P,Q,Q+rr*facing,P+rr*facing])
                wall.setdefault(int(k),[]).append(seam)
                active.add(int(k))
                addresses.append([0,int(k),*u,atan2(axis[1],axis[0]),L-.106,.019,H,ARCADE])
    return active,wall,addresses


def shell(model,Bay,a):
    # Permanent masonry stays in the distant mesh, at the same stations
    # and with the same supports as the near-range timber shop fronts.
    _,k,x,y,angle,L,z,H,r=a
    b=Bay(model,x,y,np.cos(angle),np.sin(angle))
    floors=max(1,min(4,int((H-z)/3.81+.5)))
    beam=max(2.69,min(4.15,(H-z)/floors+.22)) if floors>1 else min(H-z-.09,4.04)
    n=max(1,int(L/4.28+.5))
    cream=tint(model,[[209,188,157],[215,192,162],[190,161,118],[214,196,168]][k%4])
    house=tint(model,[[207,185,150],[211,194,159],[188,161,120],[214,200,175]][k%4],3)
    trim=tint(model,[213,197,169])
    shade=tint(model,[98,85,71])
    if L/n<=2.25:return
    # Recess the coarse boxes on all sides inside the detailed surfaces.
    b.slab(0,-r/2+.034,L-.028,r-.078,z+beam+.015,H-z-beam-.031,house)
    b.slab(0,-r/2+.012,L-.012,r-.068,z+beam-.15,.18,cream)
    b.slab(0,-r+.072,L-.022,.08,H-.148,.107,trim)
    b.slab(0,-.021,L-.028,.063,z+.031,beam-.207,shade)
    for j in range(n+1):
        u=L/n*(j-n*.5)+(.26 if j==0 else -.26 if j==n else 0)
        b.slab(u,-r+.19,.184,.184,-.047,beam-.071,cream)
        b.slab(u,-r+.19,.358,.358,z+beam-.44,.33,cream)
        b.slab(u,-r+.19,.38,.38,-.021,.35,trim)

def restore(model,Bay):
    road,data=blueprint(model)
    active,wall,addresses=schedule(road,data)
    full=road.buffer(FACE,join_style=2)
    clear=road.buffer(CLEAR,join_style=2)
    replaced=set()
    # Restrict an extension to its own plot. Leave a small seam down to
    # each adjoining return so coincident party walls cannot shimmer.
    solids={k:shape.difference(full if k in active else clear) for k,(shape,_,_) in data.items()}
    for k,(shape,mat,H) in data.items():
        if k not in active and shape.distance(road)>=CLEAR:continue
        model.changes[k]=np.empty((0,10),'<f4')
        replaced.add(k)
        if k in (814164,826047,825498,826771,819148,820431):continue
        back=solids[k]
        if k in active:
            s=sh.union_all(wall[k])
            for n,p in solids.items():
                if n!=k and p.intersects(s):s=s.difference(p)
            back=back.union(s,grid_size=.003)
        for part in pieces(sh.make_valid(back),'Polygon'):
            if part.area<2.16 or part.buffer(-.295).is_empty:continue
            roof=tint(model,[[211,195,169],[212,194,164],[201,180,150],[218,202,175],[203,182,149]][k%5])
            pad(model,sh.orient_polygons(part.simplify(.003)),H,roof,-.048,mat)
            if part.area>88 and k%4!=0:
                core=part.buffer(-2.13)
                if not core.is_empty:
                    x,y=core.representative_point().coords[0]
                    b=Bay(model,x,y,1,-.192)
                    b.slab(0,0,3.28,2.63,H-.021,1.412,tint(model,[193,170,133]))
                    b.slab(0,0,3.44,2.77,H+1.389,.118,tint(model,[216,199,169]))
    for a in addresses:shell(model,Bay,a)
    rows=[[round(float(v),5) if j>1 else v for j,v in enumerate(a)]for a in addresses]
    Path('public/nafas/registered.js').write_text(
        '// Generated by scripts/nafas/rashid.py. Street stations in site metres.\n'
        'export const registered=[\n'+',\n'.join(json.dumps(row,separators=(',',':')) for row in rows)+'\n]\n'
        'export const exchanged=new Set('+json.dumps(sorted(replaced))+')\n',encoding='utf8')
    print(f'Al Rashid: {len(active)} registered houses, {sum(a[5]for a in addresses):.1f} m of pedestrian galleries')

