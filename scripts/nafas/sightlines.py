"""Trace walking eye-level views and ceilings against the deliverable architecture.
A reachable position can still open facing a blank wall. Report close views
and grounded candidates in 32 directions so they can be checked visually.
"""
import sys, subprocess, json, math, gzip, struct
from pathlib import Path
import numpy as np

base=Path(sys.argv[1] if len(sys.argv)>1 else '..')
raw=np.memmap(base/'nafas.raw',mode='r',dtype='<f4').reshape(-1,10)
faces=raw[:,1:].reshape(-1,3,3)
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {tour} from './public/nafas/stops.js'
import {rooms} from './public/nafas/rooms.js'
console.log(JSON.stringify({tour,rooms}))"""]))
materials=json.loads((base/'nafas-palette.json').read_text())[0]
visible=np.asarray([c[0] not in (1,2) for c in materials])[raw[:,0].astype('i')]
parts=visible.nonzero()[0]
F=faces[parts]
lo=F.min(1)
hi=F.max(1)
cache={}
def level(p):
    token=p.get('level')
    sheet=p.get('zone') or ('level'+str(token) if token else 'walk')
    if not sheet in cache:
        blob=gzip.decompress(Path('public/nafas/data/'+sheet+'.bin').read_bytes())
        off=4+struct.unpack('<I',blob[:4])[0]
        cache[sheet]=json.loads(blob[4:off]),np.frombuffer(blob[off:],dtype='<i2')
    m,g=cache[sheet]
    i,j=(int(math.floor(.5+(p[t]-m[t+'0'])*m['r']))for t in 'xy')
    return float(g[i+j*m['w']])*.01

def see(t,v):
    a,b,c=t
    d=b-a;e=c-a
    h=np.cross(v,e)
    det=(d*h).sum(1)
    det[np.abs(det)<1e-10]=np.nan
    u=(-a*h).sum(1)/det
    q=np.cross(-a,d)
    w=(v*q).sum(1)/det
    dst=(e*q).sum(1)/det
    hit=(u>=-1.e-6)&(w>=-1.e-6)&(u+w<=1.000001)&(dst>.02)
    return round(dst[hit].min(initial=15.),3)

def look(p,near):
    P=[p['x'],p['y'],level(p)+1.62]
    cube=(hi[near]>=np.array(P)-[15,15,2.2])&(lo[near]<=np.array(P)+[15,15,15])
    arr=(F[near[cube.all(axis=1)]]-P).transpose(1,0,2)
    r=p['angle'];pitch=p.get('pitch') or 0
    def ray(a):
        return see(arr,np.array([math.sin(a),math.cos(a),math.tan(pitch)]))
    across=[ray(r+.213*t)for t in range(-2,3)]
    z=see(arr,np.array([0,0,1.]))
    issue=across[2]<2.42 or np.median(across)<3.15
    item=dict(id=p['id'],z=z,view=across,floor=round(P[2]-1.62,4))
    if issue:
        options=[(np.median([ray(a+.216*t)for t in range(-1,2)]),a)for a in np.arange(-3.14,3.14,.331)]
        item['option']=round(max(options)[1],3)
        print(p['id'],across,'suggest',item['option'])
    return item

cells={}
for p in data['rooms']+data['tour']:
    cells.setdefault((p['x']//64,p['y']//64),[]).append(p)
report=[]
for (i,j),lst in cells.items():
    near=np.flatnonzero((hi[:,0]>i*64-16)&(hi[:,1]>j*64-16)&(lo[:,0]<i*64+80)&(lo[:,1]<j*64+80))
    for p in lst:report.append(look(p,near))
print(len(report),'arrivals traced')
(base/'sightlines.json').write_text(json.dumps(report,indent=1))
