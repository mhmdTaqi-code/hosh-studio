"""Audit overlapping architectural surfaces, in square metres."""
from pathlib import Path
from collections import Counter,defaultdict
import sys, numpy as np
import shapely as sh
root=Path(sys.argv[1])
f=np.memmap(root/'nafas.raw',mode='r',dtype='<f4').reshape(-1,10)
def audit(f,dim=2,cut=.05):
    large=[]
    for off in range(0,len(f),210000):
        p=f[off:off+210000,1:].reshape(-1,3,3)
        pos=np.flatnonzero(np.ptp(p[:,:,dim],axis=1)<.0004)
        v=p[pos];area=np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0])[:,dim]*.5
        large.append(pos[np.abs(area)>cut]+off)
    idx=np.concatenate(large)
    xyz=f[idx,1:].reshape(-1,3,3)
    geom=sh.polygons(xyz[:,:,[i for i in range(3) if i!=dim]])
    z=xyz[:,:,dim].mean(1)
    c=f[idx,0].astype('i')
    tree=sh.STRtree(geom)
    pairs=Counter(); examples=defaultdict(list)
    for off in range(0,len(idx),20000):
        a,b=tree.query(geom[off:off+20000]);a+=off
        pair=(a<b)&(np.abs(z[a]-z[b])<.0025)&(c[a]!=c[b])
        a=a[pair];b=b[pair]
        overlap=sh.area(sh.intersection(geom[a],geom[b]))
        for i in np.flatnonzero(overlap>cut*.32):
            u,v=a[i],b[i]
            key=(min(c[u],c[v]),max(c[u],c[v]),round(float(z[u]),2))
            pairs[key]+=overlap[i]
            if len(examples[key])<3:examples[key].append((int(idx[u]),int(idx[v]),xyz[u].mean(0)))
    print('axis',dim,len(idx),'surfaces',len(pairs),'groups')
    for (a,b,h),area in pairs.most_common(55):
        if area<.045:break
        i,j,at=examples[a,b,h][0]
        print('%9.3f %3d %3d h%7.2f'%(area,a,b,h),at.round(2),i,j)
if __name__=='__main__':
    for a in (sys.argv[2:] or ('2',)):audit(f,int(a))

