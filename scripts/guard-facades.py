"""Resolve narrow walking clearances using both variants of the folded tower skin.
Retain the baked floor plan and store only changed runs of grid cells."""
from pathlib import Path
import numpy as np, gzip, struct, json
base=Path('public/tour')
def skin(key):
    b=gzip.decompress((base/'mesh'/(key+'.bin')).read_bytes())
    size=struct.unpack_from('<I',b,12)[0]
    doc=json.loads(b[20:20+size])
    def read(i):
        a=doc['accessors'][i]
        view=doc['bufferViews'][a['bufferView']]
        return np.frombuffer(b,{5126:'f',5123:'H',5125:'I'}[a['componentType']],a['count']*(3 if a['type']=='VEC3' else 1),size+28+view.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3)
    tris=[]
    for node in doc['nodes']:
        if 'mesh' not in node or node.get('extras',{}).get('role')!='shell': continue
        assert not any(k in node for k in ('translation','rotation','scale'))
        for p in doc['meshes'][node['mesh']]['primitives']:
            tris.append(read(p['attributes']['POSITION'])[read(p['indices'])])
    return np.concatenate(tris)

def scan(t):
    # Walk and look around with 20 cm clearance for the camera, including head bob.
    out={}
    low,high=t[:,:,2].min(1),t[:,:,2].max(1)
    for i in range(5,40):
        key='high'+str(i)
        raw=gzip.decompress((base/'passages'/(key+'.nav')).read_bytes())
        size=struct.unpack_from('<I',raw)[0]
        d=json.loads(raw[4:4+size])
        g=np.frombuffer(raw,dtype=np.uint8,offset=4+size).reshape(d['h'],d['w'])
        mask=np.zeros_like(g)
        for height in (1.34,1.6,1.84):
            z=d['z']+height
            tr=t[(low<z)&(high>z)]
            if not len(tr):continue
            c=tr[:,:,2]>z
            ij=np.nonzero(c!=np.roll(c,-1,axis=1))
            a=tr[ij];b=np.roll(tr,-1,axis=1)[ij]
            v=a+(b-a)*((z-a[:,2])/(b[:,2]-a[:,2]))[:,None]
            edges=(v[:,:2].reshape(-1,2,2)-d['origin'])*d['res']
            start=edges[:,0];delta=edges[:,1]-start
            steps=np.maximum(1,np.ceil(np.linalg.norm(delta,axis=1)*2).astype(int))
            ids=np.repeat(np.arange(len(start)),steps)
            frac=(np.arange(len(ids))-np.repeat(np.cumsum(steps)-steps,steps))/steps[ids]
            x,y=np.rint(start[ids]+delta[ids]*frac[:,None]).astype(int).T
            valid=(x>=5)&(y>=5)&(x<d['w']-5)&(y<d['h']-5)
            x=x[valid];y=y[valid]
            for dx in range(-3,4):
                for dy in range(-3,4):
                    if dx*dx+dy*dy<=10:mask[y+dy,x+dx]=1
        points=np.flatnonzero(mask&(g>=np.ceil(d['radius']*40+2)))
        if not points.size: continue
        run=np.flatnonzero(np.diff(points)>1)
        out[key]=np.stack([points[np.r_[0,run+1]],points[np.r_[run,-1]]],1).reshape(-1).tolist()
    return out
if __name__=='__main__':
    for k in ('spire-lite','spire'):
        out=scan(skin(k))
        print(k,len(out),sum(len(v)//2 for v in out.values()))
        (base/'stream'/(k+'.edges')).write_bytes(gzip.compress(json.dumps(out,separators=(',',':')).encode(),mtime=0))
