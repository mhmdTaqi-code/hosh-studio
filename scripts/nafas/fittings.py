"""Test each gallery/photo and furniture footprint against the final exported architecture."""
from pathlib import Path
import sys,math,subprocess,collections,json
import numpy as np
src=Path(sys.argv[1] if len(sys.argv)>1 else '..')
plan=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {furnish} from './public/nafas/furnish.js'
import {cores} from './public/nafas/access-data.js'
let data={art:[],cores}
furnish(null,data)
console.log(JSON.stringify(data))"""]))
f=np.memmap(src/'nafas.raw',mode='r',dtype='<f4').reshape(-1,10)
o=f[:,1:].reshape(-1,3,3)
lo=o.min(1);hi=o.max(1)
def intersects(p,d):
    # Separating-axis test, centred on each fitting in local space.
    mask=((p.min(1)<d)&(p.max(1)>-d)).all(1)
    p=p[mask]
    if not len(p):return []
    wall=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
    edge=p-np.roll(p,1,axis=1)
    axes=np.concatenate((wall[:,None,:],*(np.cross(edge,b) for b in np.eye(3))),axis=1)
    proj=np.einsum('bik,bjk->bij',p,axes)
    radius=(abs(axes)*d).sum(2)
    return np.flatnonzero(mask)[((proj.min(1)<=radius)&(proj.max(1)>=-radius)).all(1)]
def fittings():
    for i,(x,y,z,a,w,h) in enumerate(plan['art']):
        yield 'photo',i,x,y,z,math.cos(a),math.sin(a),w/2-.006,.054,h/2-.01
    for i,b in enumerate(plan['obstacles']):
        yield 'item',i,b['x'],b['y'],(b['u']+b['l'])/2,b['c'],b['s'],b['w']-.236,b['d']-.236,max(.004,(b['u']-b['l'])*.5-.026)
groups=collections.defaultdict(list)
for q in fittings():
    # Fixed benches already occur in this mesh. Keep them in the pairwise
    # and circulation tests below, without intersecting them with themselves.
    if q[0]=='item' and plan['obstacles'][q[1]].get('surveyed'):continue
    groups[math.floor(q[2]/36),math.floor(q[3]/36)].append(q)
errors=collections.Counter()
for (a,b),lst in groups.items():
    cover=np.flatnonzero((hi[:,0]>36*a-9)&(lo[:,0]<36*a+45)&(hi[:,1]>36*b-9)&(lo[:,1]<36*b+45))
    H,L=hi[cover],lo[cover]
    for typ,i,x,y,z,c,s,u,v,h in lst:
        d=math.hypot(u,v)
        ids=cover[(H[:,0]>x-d)&(L[:,0]<x+d)&(H[:,1]>y-d)&(L[:,1]<y+d)&(H[:,2]>z-h)&(L[:,2]<z+h)]
        mat=np.array([[c,-s,0],[s,c,0],[0,0,1]])
        loc=(o[ids]-[x,y,z])@mat
        hits=intersects(loc,np.array([u,v,h]))
        if len(hits):
            errors[typ]+=1
            print(typ,i,*map(lambda f:round(f,2),[x,y,z,2*u,2*v,2*h,math.atan2(s,c)]),'materials',np.unique(f[ids[hits],0]).astype(int))
print('Screened',len(plan['art']),'frames and',len(plan['obstacles']),'furniture pieces. Intersections',dict(errors))


# A thin inclined glass face can remain at foot or head height when the
# eye-level navigation test sees only an open doorway. Sweep the actual
# full clear width and height from inside to outside at every opening.
doors=json.loads((src/'doorways.json').read_text())
count=0
for x,y,c,s,z,w,h,d in doors:
    half=np.array([w*.5-.099,max(.76,d*.5+.205),h*.5-.109])
    a=np.hypot(half[0],half[1])
    ids=np.flatnonzero((hi[:,0]>x-a)&(lo[:,0]<x+a)&(hi[:,1]>y-a)&
                       (lo[:,1]<y+a)&(hi[:,2]>z+.09)&(lo[:,2]<z+h-.09))
    local=(o[ids]-[x,y,z+h*.5])@np.array([[c,-s,0],[s,c,0],[0,0,1]])
    hits=intersects(local,half)
    if len(hits):
        q=local[hits]
        print('door',x,y,z,w,h,d,len(q),'materials',np.unique(f[ids[hits],0]).astype(int),
              np.round(q.min((0,1)),2),np.round(q.max((0,1)),2))
        count+=1
print('Inspected',len(doors),'openings,',count,'obstructions')

# Include the interactive car, stairs and foyer approaches. These are
# drawn at run time, so they aren't part of the baked architecture above.
def outline(x,y,c,s,u,v):
    from shapely import Polygon
    return Polygon(np.array([x,y])+[[-c*u+s*v,-s*u-c*v],
        [c*u+s*v,s*u-c*v],[c*u-s*v,s*u+c*v],[-c*u-s*v,-s*u+c*v]])

def clearance():
    from shapely import STRtree
    items=list(fittings())
    shapes=[outline(x,y,c,s,u,v)for _,_,x,y,z,c,s,u,v,h in items]
    tree=STRtree(shapes)
    n=0
    for j,k in tree.query(shapes,predicate='intersects').T:
        if j<=k:continue
        a,i,x,y,z,*_,hd=items[j]
        b,l,u,v,t,*_,ht=items[k]
        if abs(z-t)>=hd+ht or shapes[j].intersection(shapes[k]).area<.003:continue
        print('pair',a,i,np.round([x,y,z],2),b,l,np.round([u,v,t],2)); n+=1
    for c0 in plan['cores']:
        a=c0['a'];c,s=math.cos(a),math.sin(a)
        x,y=c0['x'],c0['y']
        zones=[(0,c0['d']/2,c0['w']/2,c0['d']/2)]
        zones.extend((u,-.61,.847,.61)for u in c0['lifts'])
        for u,v,w,h in zones:
            p=outline(x+c*u-s*v,y+s*u+c*v,c,s,w,h)
            for j in tree.query(p,predicate='intersects'):
                a,i,xx,yy,z,*_,hh=items[j]
                if z+hh<c0['z'][0]+.04 or z-hh>c0['z'][-1]+3.19:continue
                if shapes[j].intersection(p).area<.002:continue
                print('core',c0['id'],a,i,np.round([xx,yy,z],2)); n+=1
    for x,y,c,s,z,w,h,d in doors:
        p=outline(x,y,c,s,w*.5-.121,max(.86,d/2+.54))
        for j in tree.query(p,predicate='intersects'):
            a,i,xx,yy,t,*_,hh=items[j]
            if t+hh<z+.017 or t-hh>z+h or shapes[j].intersection(p).area<.003:continue
            print('entry apron',x,y,z,a,i,np.round([xx,yy,t],2));n+=1
    print('Furniture clearance issues',n)
    return n

if clearance() or count or errors:sys.exit(1)

