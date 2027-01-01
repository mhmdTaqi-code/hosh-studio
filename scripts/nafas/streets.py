"""Select only blind wall panels that face a surveyed shop street.
Run after pack.mjs .. --map. No edits to the original Revit project.
"""
from pathlib import Path
from collections import Counter
import json
import sys
import math
import numpy as np

base=Path(sys.argv[1])
pal,trees=json.loads((base/'source-colours.json').read_text())
ids=json.loads((base/'source-index.json').read_text())
raw=np.memmap(base/'source.raw',mode='r',dtype='<f4').reshape(-1,10)
walk=np.memmap(base/'ground.raw',mode='r',dtype='<i2').reshape(1696,4416)
K=[i for i,v in enumerate(pal) if v[0]==3]
ix=np.where(np.isin(raw[:,0],K))[0]
q=raw[ix,1:].reshape(-1,3,3)
s=np.array(list(ids.values()))
e=np.array(list(ids),int)[s[:,1].searchsorted(ix,side='right')]
lo=q[:,:,2].min(1)
hi=q[:,:,2].max(1)
# Centre lines from paving 361051 and ordered arcades 361566-362098.
rush=json.loads(Path('public/nafas/alignment.js').read_text(encoding='utf-8-sig').split('const profile=')[1].split('\n')[0])
rashid=list(zip(np.arange(-475,426,25),rush))
nahr=[(-500,-27),(-443,-36),(-386,-36),(-349,-38),(-299,-39),(-250,-41),(-213,-43),(-143,-38),(-82,-38),(-46,-29.5),(-15,-28),(44,-22.75),(80,-23),(112,-27),(135,-31.5),(235,-39.4),(285,-43.8),(329,-45.1),(377,-47.2),(453,-58)]
arcade=[(-376,-1.4),(-309,2.8),(-278,4.45),(-245,6.46),(-195,8.53)]

def sample(x,y):
    col=round((x+552)*4)
    row=round((y+208)*4)
    return walk[row,col]/100 if 0<=row<1696 and 0<=col<4416 else -328

def mass_height(eid,z):
    # Nearby unmeasured context only. Al Rashid photographs show walk-through
    # colonnades with a continuous first floor and an occasional second.
    if z<6.75 and 812000<=eid<830000:
        return (7.82,8.34,7.16,7.44,10.6,8.18)[eid%6]
    return float(z)

def candidates():
    sides=set()
    for i in np.where((lo<.4)&(hi>2.91)&(e>400000))[0]:
        # Both triangles have the same longest plan edge.
        v=q[i,:,:2].astype(float)
        a,b=v[v[:,0].argmin()],v[v[:,0].argmax()]
        if b[0]-a[0]<1.95 or abs(a[1]-b[1])>(b[0]-a[0])*.85:continue
        key=tuple(np.rint(np.r_[a,b]*100).astype(int))
        if key in sides:continue
        sides.add(key)
        x,y=(a+b)/2
        L=np.linalg.norm(b-a)
        c,d=(b-a)/L
        opts=[]
        for kind,road in enumerate([rashid,nahr,arcade]):
            if not road[0][0]<=x<=road[-1][0]:continue
            u,z=np.array(road).T
            r=np.interp(x,u,z)
            theta=(np.interp(x+4,u,z)-np.interp(x-4,u,z))/8
            gap=abs(y-r)/np.hypot(1,theta)
            if gap>(23.6 if not kind else 19.3) or gap<(6.53 if not kind else 1.02 if kind==2 else 3.36):continue
            if abs(d-theta*c)>.58:continue
            # Choose a consistent frame with local -Y facing the street.
            cx,sx=(c,d) if y>r else (-c,-d)
            opts.append((gap,kind,cx,sx))
        if not opts:continue
        gap,kind,c,d=min(opts)
        # Preserve passage mouths. A lane must be clear between the wall
        # and the centre line; no new façades on blind internal lot lines.
        if not kind and -141<x<-24 and y<132:continue
        def val(t,m):
            return sample(x+c*t+d*m,y+d*t-c*m)
        def legal(t):
            here=val(t,.79)
            if abs(here)>.34:return False
            if abs(val(t,-.68))<.4:return False
            if abs(val(t,1.39))>.34:return False
            scans=[abs(val(t,v))<.36 for v in np.arange(1.3,min(gap,11),.5)]
            return sum(scans)>=len(scans)*.73
        # Partition long walls by clear intervals. A 20 cm margin at changes
        # in wall tangent lets shop piers and shutters stop short of alleys.
        span=L-.28
        count=max(2,math.ceil(span/.34))
        old=-1
        for j in range(count+1):
            u=(j+.5)*span/count-span*.5
            if j<count and legal(u):
                if old==-1:old=j
                continue
            if old<0:continue
            width=(j-old)*span/count
            mid=(j+old)*span/(2*count)-span*.5
            old=-1
            if width<2.11:continue
            z0=float(np.median([val(mid+t*width,.9) for t in (-.38,-.21,0,.21,.38)]))
            if abs(z0)>.34:continue
            cap=gap-(5.59 if not kind else 3.82)
            depth=0
            height=mass_height(int(e[i]),hi[i]) if not kind else float(hi[i])
            if not kind and height>5.2 and cap>1.44 and width>3.18:
                depth=min(2.41,cap)
                if not all(abs(val(mid+t,depth))<.33 for t in np.arange(-width*.48,width*.49,.4)):depth=0
            yield (kind,int(e[i]),x+c*mid,y+d*mid,math.atan2(d,c),width,z0,height,depth)

def main():
    rows=list(candidates())
    rows.sort(key=lambda row:(row[0],row[2],row[3]))
    data=[[int(k),int(i),*[round(float(v),4) for v in fields]]for k,i,*fields in rows]
    adjusted={int(i):h for k,i,x,y,a,w,z,h,d in data if k==0 and 812000<=i<830000}
    (base/'street-heights.json').write_text(json.dumps(adjusted))
    print(len(data),'walls,',int(sum(q[5]for q in data)),'metres, full colonnades',sum(q[8]>0 for q in data),Counter(q[0]for q in data))
    text='// Revit street-facing blind bays. Generated by scripts/nafas/streets.py.\nexport const fronts=[\n'
    text+=',\n'.join(json.dumps(q,separators=(',',':'))for q in data)
    Path('public/nafas/fronts.js').write_text(text+'\n]\n',encoding='utf8')

if __name__=='__main__':main()
