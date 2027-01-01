"""Native Revit triangulation reader. All points use the same metre origin as the sheets."""
from pathlib import Path
import numpy as np, json,sys,collections,math,re
root=Path(sys.argv[1] if len(sys.argv)>1 and '.py' in sys.argv[0] else '..')
folder=root/'nf-survey'
def items(file):
 for l in (folder/file).read_text('utf-8-sig').splitlines():
  yield l.split('\t')
E={int(i[0]):i for i in items('model.tsv') if int(i[16])>0}
C={int(i[0]):[i[1],*map(int,i[2:6])] for i in items('colour.tsv')}
doc=np.memmap(folder/'rev.bin','u1','r')
origin=np.array([657.5,214.,0.],np.float32)
def bounds(i):
 return np.array([[float(x) for x in r.split()] for r in E[i][13:15]])-origin
def meshes(i):
 start,size=map(int,E[i][15:17])
 pos=start
 while pos<start+size:
  obj,cat,mat,part,v,n=map(int,np.frombuffer(doc,'<i4',6,pos));pos+=24
  assert obj==i
  xyz=np.frombuffer(doc,'<f4',3*v,pos).reshape((-1,3))-origin;pos+=12*v
  idx=np.frombuffer(doc,'<i4',3*n,pos).reshape((-1,3));pos+=12*n
  yield mat,part,xyz,idx
 assert pos==start+size
def geo(i):
 f=[];m=[]
 for mat,part,v,ids in meshes(i):
  f.append(v[ids]);m.append(np.full(len(ids),mat,'i4'))
 return np.concatenate(f),np.concatenate(m)
def has(o):
 return int(o['name'].split()[0]) if o['name'].split()[0].isdigit() else -1
L={has(o):o for o in json.loads((root/'landmark.json').read_text('utf-8-sig'))[0] if has(o)>0 and (not o['hide'] or o['c'].startswith('08'))}
if __name__=='__main__':
 print(len(E),len(L),'Revit-only categories',collections.Counter(v[2] for i,v in E.items() if i not in L))
 print('Missing',[(k,v['name'][:28]) for k,v in L.items() if k not in E][:12])
 faces={}
 for i in E:
  for mat,p,v,ix in meshes(i):
   faces[i]=faces.get(i,0)+len(ix)
 print('Revit triangles by source',collections.Counter({k:sum(faces[i] for i in E if (L[i]['c'][:2] if i in L else E[i][2])==k) for k in set([l['c'][:2] for l in L.values()]+[v[2] for v in E.values()])}))
 print('Most triangles',[(i,n,E[i][4][:31]) for i,n in collections.Counter(faces).most_common(21)])
 print('Revit only',[(i,n,E[i][4][:42]) for i,n in collections.Counter(faces).most_common() if i not in L][:14])
