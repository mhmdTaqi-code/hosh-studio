"""Join survey detail to the final Blender site by Revit element, in metres.
Run read.py once for each scene with disabled auto-exec and -- landmark or
-- tigris, then supply their directory and the Revit triangle directory.
"""
from pathlib import Path
import json,sys,re,numpy as np
D,B=map(Path,sys.argv[1:3])
els,mats,_=json.load(open(B/'meta.json',encoding='utf-8-sig'))
A=np.memmap(B/'faces.bin',dtype=[('id','<i4'),('mat','<i4'),('p','<f4',(3,3))],mode='r')
I=np.r_[0,np.flatnonzero(np.diff(A['id']))+1,len(A)]
parts={int(A['id'][l]):A[l:r]for l,r in zip(I,I[1:])}
obs,colors=json.load(open(D/'landmark.json'));data=np.load(D/'landmark.npz')
trees,_=json.load(open(D/'tigris.json'))
offset=np.array([657.5,214,0],'f')
palette={};records=[];extra=[]
def paint(mid,name,rgb,idx):
 m=name.lower()
 k=0
 if 'glass revision' not in m and re.search('glaz|glass|window|t[3-9][0-9]$|#bbffff',m) and 'frame' not in m:
  k=1;rgb=[63,109,119]
 elif mid==835837 or mid==354088 and idx in (835500,835501,835502):
  k=2;rgb=[148,103,60]
 elif mid in (354025,354026,833052,785838,785842) and idx!=832962:
  k=3;rgb=([211,189,156],[190,166,131],[203,173,135],[231,210,173],[217,196,166],[180,144,105])[idx%6]
 elif mid==835829:rgb=[177,132,83]
 elif mid==354088:rgb=[115,74,42]
 elif mid==354041:rgb=[79,76,71]
 elif mid==832965:rgb=[206,187,163]
 elif mid==835885:rgb=[94,62,38]
 elif mid in (835886,835887,835888,835890,835891,835892):rgb=[[44,77,37],[79,106,47],[121,145,65],[75,95,58]][mid%4]
 elif 'water' in m and 'waterfront' not in m and 'waterproof' not in m:rgb=[66,143,153]
 elif re.search('lawn|turf|olive flock|grass',m):rgb=[115,134,69]
 elif 'lime' in m and 'pale' in m:rgb=[230,218,193]
 elif max(rgb)<8:rgb=[86,74,57]
 elif min(rgb)>239:rgb=[244,237,220]
 key=tuple([k,*rgb])
 if key not in palette:palette[key]=len(palette)
 return palette[key]
out=open(D/'nafas.raw','wb');t=0
def write(p,mat):
 global t
 b=np.empty((len(p),10),'f')
 b[:,0]=mat;b[:,1:]=p.reshape(-1,9);b.tofile(out);t+=len(b)
ref=0
extraData=np.load(D/'tigris.npz')
lookup={o['name']:i for i,o in enumerate(trees)}
def triangleKeys(p):
 a=np.rint(p.mean(1)*64).astype('int64')
 return (a[:,0]*100000+a[:,1])*10000+a[:,2]
for j,o in enumerate(obs):
 c=o['c'][:2];name=o['name']
 if c=='01' or (o['hide'] and c!='08') or name.startswith('361050 '):continue
 ix=int(name.split()[1 if c=='10' else 0])
 source=data
 if c=='08':
  # This layer is hidden and unevaluated in Landmarks; same ids as Tigris.
  source=extraData;j=lookup[name];o=trees[j]
 v=source['v'+str(j)];f=source['f'+str(j)];u=source['a'+str(j)]
 ms=o['m']or['none'];col=[];q=parts.get(ix);original={}
 if q is not None and c!='10':
  mi=q['mat'];ids=np.unique(mi)
  if len(ids)==1:original={0:ids[0]}
  else:
   keep=(mi!=835837)&((mi!=354088) if ix in (835500,835501,835502) else True)
   if keep.any():
    keys=triangleKeys(q['p'][keep]-offset);order=np.argsort(keys);vals=mi[keep][order];keys=keys[order]
    target=triangleKeys(v[f]);key=np.minimum(np.searchsorted(keys,target),len(keys)-1)
    for i in np.unique(u):
     z=vals[key[(u==i)&(keys[key]==target)]]
     if len(z):
      vals0,cnt=np.unique(z,return_counts=True);original[i]=vals0[cnt.argmax()]
      ref+=1
 for i,m in enumerate(ms):
  rgb=[int(min(255,max(0,x)**.45455*255))for x in colors.get(m,[.65,.56,.45])[:3]]
  mid=835837 if c=='10'else 0
  if m.startswith('White card'):rgb=[228,215,187]
  if m.startswith('Walnut'):rgb=[190,154,112]
  if m.startswith('Basswood'):rgb=[211,189,156]
  if i in original:
   mid=int(original[i]);m,*rgb=mats[str(mid)]
  if c=='08' or 'Editable urban mass' in name:mid=354025
  col.append(paint(mid,m,rgb,ix))
 write(v[f],np.array(col)[u])
out.close()
for obj in trees:
 if not obj['c'].startswith('16'):continue
 lo,hi=np.array(obj['b']);x,y,_=(lo+hi)/2
 extra.append([round(float(k),2)for k in [x,y,hi[2],hi[0]-lo[0]]])
print('faces',t,'survey objects',ref,'palette',len(palette),'trees',len(extra))
json.dump([list(palette),extra],open(D/'nafas-palette.json','w'))

