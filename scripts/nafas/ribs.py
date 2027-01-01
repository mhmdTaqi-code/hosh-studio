"""Group the actual underside and reveals of the Revit screens for near views."""
from pathlib import Path
import sys
import numpy as np
import json

root = Path(sys.argv[1]) / 'nf-survey'
size = 32
bins={}
for path in sorted(root.glob('canopy-[0-9]*.npy')):
    if int(path.stem.split('-')[1])>=837000:continue
    a=np.load(path)
    tile=np.rint(a[:,:,:2].mean(1)/size).astype('i')
    code=tile[:,0]*1024+tile[:,1]
    ids=np.argsort(code)
    for k in np.split(ids,1+np.flatnonzero(np.diff(code[ids]))):
        x,y=tile[k[0]].tolist()
        bins.setdefault((x*size,y*size),[]).append(a[k])
blocks=[]
with (root/'ribs.raw').open('wb') as out:
    for (x,y),items in bins.items():
        t=np.concatenate(items).reshape(-1,3)
        offset=np.array([[x,y,0]])
        p=np.rint((t-offset)*500)
        assert np.abs(p).max()<32767
        p.astype('<i2').tofile(out)
        box=list(map(float, np.round(np.r_[t.min(0),t.max(0)],2).astype(float).round(2)))
        blocks.append([x,y,len(t),*box])
(root/'ribs.json').write_text(json.dumps(blocks))
print(len(blocks),'tiles,',sum(k[2]for k in blocks)//3,'triangles')
