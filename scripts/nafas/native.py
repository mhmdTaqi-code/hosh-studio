"""Restore full vertical Revit geometry, including returns, instead of top-view triangles.
The Blender layer selection keeps the approved massing and timber context.
Input: working directory with nf-survey, landmark.json/.npz and tigris.json/.npz.
"""
from survey import *
from lattice import get_field,fit
from roofline import Aprons
# Original 12 m bays keep their full plan geometry. Smooth spans between
# surveyed supports, instead of allowing every roof to pull the lattice up.
from lattice import fair_spans
roof=fair_spans(get_field())
abutment=Aprons(roof)
from pathlib import Path
import sys, math
root=Path(sys.argv[1])
palette=[[0,218,203,175],[0,177,132,83],[0,82,73,61]]
def swatch(tag,rgb):
 item=[tag,*rgb]
 if item not in palette:palette.append(item)
 return palette.index(item)
def tint(mid,layer,i):
 title,r,g,b,alpha=C.get(mid,['',211,193,161,0])
 name=title.lower();tag=0
 brick=[(211,186,148),(192,160,119),(194,163,124),(216,195,164),(221,197,157),(179,142,100)]
 # Project stucco uses one off-white silicate finish whether it came
 # from SketchUp, Revit's default wall, or the replacement reveal family.
 # Context sandstone, glazed infill, timber, deck finishes and softscape
 # keep their own materials and still read clearly from above.
 if layer=='04' and mid in (354094,786501,785801,785811,832191,785503,
    24,768932,354183,354184,786577,785753,786531,785505,785499,769064,
    768302,768303,785507,785509,785604,833481,786525,786578,786579,786581):
  return swatch(0,[238,239,236])
 if mid==835837 and i>=837000:
  return swatch(0,[137,99,66])
 if mid==835837 or (mid==354088 and i in (835500,835501,835502)):
  return swatch(2,[164,125,80])
 if mid in (786647,786649,786651,786654,786656,786665,786682):
  return swatch(4,[147,194,196] if mid==786665 else [74,142,148])
 if mid in (785546,785553,785749) and 'water' in E[i][4].lower():
  return swatch(4,[74,142,148])
 if mid in (354062,354066,354070,354074,354085,354151,354168,714233,833527,835043,350557) or re.search('fountain water|pool water|river blue',name):
  return swatch(4,[52,127,130])
 if 363089<=i<=363092 and (mid in [354139,354143,354142,354146] or 'brick' in name or 'stone' in name):
  return swatch(5, {354139:[192,142,84],354143:[218,170,111],354142:[146,97,47],354146:[172,112,71]}.get(mid,[201,151,87]))
 if mid in (354025,354026,833052,785838,785842) or layer=='08' or 'Editable urban mass' in E[i][4]:
  return swatch(3,brick[i%len(brick)])
 if mid not in (354205,354204) and 'glass revision' not in name and 'frame' not in name and 'mullion' not in name and ('glaz' in name or 'glass' in name or alpha>=22 or mid==785609 or 't18' in name or 't30' in name):
  return swatch(1,[81,123,131])
 if mid in (354205,354204):return swatch(6,[66,103,113])
 if mid in (354094,768932,768302):
  # A restrained group of neighbouring limewash tones, kept consistent
  # across each wing, including arch returns.
  tones=([229,213,185],[213,190,156],[233,221,198],[214,197,167],[219,201,174])
  x,y=bounds(i)[0,:2]
  return swatch(0,tones[(round(x/22)+round(y/22))%len(tones)])
 if mid==24:return swatch(0,[208,185,153])
 if mid in (769064,768303):return swatch(0,[240,224,192])
 if mid in (768308,833411):return swatch(0,[203,189,164])
 if mid in (768936,354206):return swatch(0,[81,66,53])
 if mid in (768939,354202):return swatch(0,[130,79,45])
 if mid in (354029,354031):return swatch(0,[54,68,70])
 if mid==354032:return swatch(0,[70,91,93])
 if mid==354028:return swatch(0,[220,206,179])
 if mid==354030:return swatch(0,[227,215,188])
 if mid==354033:return swatch(0,[127,97,63])
 if mid in [786401,786403,786405,786407]:return swatch(0,[106,87,66])
 if mid==786659:return swatch(0,[182,144,99])
 if mid==786686:return swatch(0,[226,209,177])
 if i in (786482,786483):return swatch(0,[238,239,236])
 if max(r,g,b)>140 and g>r*1.18 and g>b*1.44:return swatch(0,[112,130,74])
 if mid==835829:return swatch(0,[166,130,89])
 if mid==354088:return swatch(0,[95,67,42])
 if mid==354041:return swatch(0,[84,80,72])
 if mid==832965:return swatch(0,[201,186,158])
 if mid==785741:return swatch(0,[91,74,57])
 if mid in [785811,785801]:return swatch(0,[230,216,192])
 if re.search(r'lawn|turf|grass|olive flock',name):return swatch(0,[109,132,68])
 if max(r,g,b)<15:return swatch(0,[48,45,40])
 if min(r,g,b)>235:return swatch(0,[237,227,205])
 return swatch(tag,[r,g,b])

def from_blender(i):
 j=indices[i];ms=objects[j]['m'] or ['']
 f=D['v'+str(j)][D['f'+str(j)]]
 indexes=D['a'+str(j)]
 col=[]
 for m in ms:
  rgb=[int(min(255,max(0,x)**.45455*255)) for x in colors.get(m,[.65,.56,.45])[:3]]
  if m.startswith('White card'):rgb=[228,215,187]
  if m.startswith('Walnut'):rgb=[184,150,105]
  if m.startswith('Basswood'):rgb=[208,186,154]
  col.append(swatch(0,rgb))
 return f,np.asarray(col)[indexes]
def from_revit(i,layer):
 f,m=geo(i)
 if layer=='05':
  fit(f,m,i,roof)
  f,m=abutment.clip(i,f,m)
  # Do not reload obsolete undersides if a clipped sheet vanishes.
  if i<837000:(root/'nf-survey'/('canopy-'+str(i)+'.npy')).unlink(missing_ok=True)
 # Landscape trees are instanced separately with surveyed, grounded roots.
 mask=(m<835885)|(m>835892)
 if not mask.all():f=f[mask];m=m[mask]
 if not len(m):return f,m
 tag=np.empty(len(m),'i')
 for mid in np.unique(m):tag[m==mid]=tint(int(mid),layer,i)
 # Keep one continuous upper skin. A matching index stream of side walls and
 # lower surfaces is streamed only for visitors underneath the screens.
 if layer=='05' and i<837000:
  screen=(m==835837)|((m==354088) & (i in (835500,835501,835502)))
  if screen.any():
   s=f[screen];n=np.cross(s[:,1]-s[:,0],s[:,2]-s[:,0])
   top=n[:,2]>.64*np.linalg.norm(n,axis=1)
   np.save(root/'nf-survey'/('canopy-'+str(i)+'.npy'),s[~top])
   keep=~screen;keep[screen]=top
   f,tag=f[keep],tag[keep]
 return f,tag
objects,colors=json.loads((root/'landmark.json').read_text('utf8'));D=np.load(root/'landmark.npz')
indices={has(o):j for j,o in enumerate(objects) if has(o)>0}
ranges={};offset=0;breakdown=collections.Counter()
with (root/'source.raw').open('wb') as handle:
 for i,o in L.items():
  # Two generic context solids mask the surveyed banks on Al Rashid.
  if i in (361050,785837,785841,828925,828934):continue
  c=o['c'][:2]
  if i not in E:
   f,t=from_blender(i)
  else:
   f,t=from_revit(i,c)
  records=np.empty((len(f),10),'<f4')
  records[:,0]=t;records[:,1:]=f.reshape((-1,9))
  records.tofile(handle)
  ranges[i]=[offset,offset+len(f)]
  offset+=len(f); breakdown[c]+=len(f)
print('native',offset,breakdown)
(root/'source-index.json').write_text(json.dumps(ranges))
trees=[]
for obj in json.loads((root/'tigris.json').read_text('utf-8-sig'))[0]:
 if obj['c'][:2]!='16':continue
 lo,hi=np.array(obj['b']);x,y,_=(lo+hi)/2
 trees.append([round(float(k),3) for k in [x,y,hi[2],hi[0]-lo[0]]])
(root/'source-colours.json').write_text(json.dumps([palette,trees]))
print('palette',len(palette),'trees',len(trees))
