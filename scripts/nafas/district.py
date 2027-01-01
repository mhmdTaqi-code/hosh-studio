"""Rusafa surroundings for NAFAS. Run after context.py. Plan units in metres.
OSM, Geofabrik Iraq 2026-12-28 © OpenStreetMap contributors, ODbL.
Microsoft Global ML Building Footprints, CDLA Permissive 2.0.
"""
import json,math,gzip,random,struct,time
from pathlib import Path
import numpy as np
import shapely as sh
from shapely.ops import triangulate

import sys
import citylimits as city
import oldtown
from boulevard import street
root=Path(sys.argv[1])/'nafas-geodata'
out=root.parent/'studio/public/nafas'
data=json.loads((root/'context.json').read_text(encoding='utf-8'))
rand=random.Random(3137)
def tr(x,y):return (.7867246*x-.61838242*y+1.47798,.61838242*x+.7867246*y+21.89869)
def world(p):return [tr(*xy)for xy in p]
def parts(g,t='Polygon'):
 if g.is_empty:return
 if g.geom_type==t:yield g
 elif hasattr(g,'geoms'):
  for part in g.geoms:yield from parts(part,t)
def polygons(g,grid=.05):
 return [v for v in parts(sh.set_precision(g,grid))if v.area>1]
def triangles(g):
 return sh.get_coordinates(sh.constrained_delaunay_triangles(g)).reshape((-1,4,2))[:,:3]
def compact(a):
 return np.round(a*20).astype('<i2').tobytes()
buf=bytearray(b'NFD1')
def batch(b):
 buf.extend(struct.pack('<I',len(b)))
 buf.extend(b)
def tile(g,label):
 t=triangles(g)
 print(label,t.shape[0],flush=True)
 batch(compact(t))
def fixedlines(coords,label):
 print(label,len(coords),flush=True)
 batch(compact(np.array(coords)))
p=sh.union_all([sh.Polygon(q) for q in json.loads((root/'site_tri.json').read_text())])
site=sh.Polygon(p.exterior)
# The institutional complex and both bridge approaches have higher detail.
civic=sh.Polygon([(-465,-313),(-391,-320),(-396,-371),(-466,-368)])
axes=sh.union_all([sh.LineString([(-514.9,-83.26),(-527.53,-316)]).buffer(8.34),
                   sh.LineString([(463.99,-115.62),(394.32,-482)]).buffer(8.18)])
# The small original Revit land notch west of the bridge is now cut to the quay.
site=site.difference(sh.Polygon([(-580,-89.15),(-508.1,-96.3),(-508.1,-120),(-580,-120)]))
water=sh.Polygon(world(data['water'][0]))
boundary=sh.box(-1115,-860,1110,838)
reserved,shopfront=city.border(root)
quays=city.stepped_shore(root)
site=sh.union_all([site,city.lower_courts(),quays],grid_size=.025)
quay_guard=quays.buffer(.9).union(sh.box(341.9,-166,389,-118))
# Permit an overlap on flat ground only. Even a 150mm shelf at +0.0
# masks the actual joint between stairs, arcade and river-side pavement.
ground=sh.box(-1620,-1370,1600,1390).difference(water).difference(site.buffer(-.043))
# Retain the quay recesses, prevent paper-thin cracks where the banks meet the base.
ground=sh.set_precision(ground,.05)
tile(ground,'ground')
edges=[]
for line in parts(water.exterior.intersection(ground.buffer(.15)).intersection(sh.box(-1560,-1100,1540,320)).difference(site.buffer(-.02)).difference(quay_guard),'LineString'):
 edges.extend(list(zip(line.coords,list(line.coords)[1:])))
# The existing riverfront geometry steps out over the OSM waterline.
for line in parts(site.buffer(-.08).boundary.intersection(water.buffer(.05)).difference(quay_guard),'LineString'):
 edges.extend(list(zip(line.coords,list(line.coords)[1:])))
fixedlines(edges,'quay')
allowed=boundary.difference(water.buffer(.5)).difference(reserved).buffer(-.06)
# Keep the actual land coverage for ramps on the Tigris.
waterfront=sh.box(-568,-212,543.25,-76)
allowed=allowed.difference(waterfront.intersection(site).buffer(.12))
old=oldtown.clearance()
allowed=allowed.difference(oldtown.roads_exclusion())
island=sh.Point(city.RX,city.RY).buffer(32)
def overlay(p):return [city.transform(v)for v in world(p)]
# No displacements at Shawaqa. The north and east approaches extend over
# the plate, to the real junction, rather than stopping at the sheet edge.
roads=[];walks=[];cars=[];dashes=[];trees=[];footprints=[]
for wd,pts,bridge,n in data['roads']:
 if wd<2 or bridge:continue
 if wd<2.32 and not (-890<tr(*pts[0])[0]<-511 and -95<tr(*pts[0])[1]<248):continue
 if n in ('ساحة معروف الرصافي','شارع المتنبي','سوق السراي','سوق السراجين','شارع السراي'):continue
 x,y=tr(*pts[0])
 if n=='شارع الرشيد' and -511<x<400:continue
 if n=='شارع المأمون' and y<260:continue
 row=sh.LineString(overlay(pts))
 if n=='شارع حافظ القاضي' and 460<x<486:
  row=row.intersection(sh.box(435,254,560,830))
 if n=='شارع الرشيد' and x< -520:wd=8.25
 if n=='شارع الرشيد' and x>470:wd=8.24
 road=row.intersection(allowed)
 if road.length<3:continue
 for segment in parts(road,'LineString'):
  segment=segment.simplify(.35)
  g=segment.buffer(wd*.49,quad_segs=2,join_style=2)
  if wd<5.4 and -901<segment.centroid.x<541 and -180<segment.centroid.y<338:
   walks.append(g);continue
  roads.append(g)
  if wd>=5.4:
   walks.append(segment.buffer(wd*.5+1.15,quad_segs=2,join_style=2))
  if wd>=7 and segment.length>=26:
   for d in np.arange(7,segment.length-6,10.2):
    a,b=segment.interpolate(d),segment.interpolate(d+3.6)
    dashes.append([a.coords[0],b.coords[0]])
   if wd>=7.5:
    pos=rand.uniform(7,30)
    while pos<segment.length-7:
     a,b=segment.interpolate(pos-2),segment.interpolate(pos+2)
     theta=math.atan2(b.y-a.y,b.x-a.x)+rand.choice([0,math.pi])
     sx,sy=math.sin(theta),math.cos(theta)
     pt=sh.Point((a.x+b.x)/2+sx*wd*.245,(a.y+b.y)/2-sy*wd*.245)
     if pt.distance(axes)>2.9 and pt.distance(civic)>3.2 and allowed.contains(pt.buffer(2.7)) and all(pt.distance(q[0])>6.2 for q in cars):cars.append((pt,theta))
     pos+=rand.uniform(22,66)
def surface(src,extra):
 base=sh.union_all(src,grid_size=.03).intersection(allowed).simplify(.135)
 mask=sh.union_all([base,*extra],grid_size=.05)
 return sh.set_precision(mask.buffer(.05,join_style=2).buffer(-.05,join_style=2),.05)
joins=city.ties()
spine=street()
asphalt=surface(roads,[spine]+[a.buffer(w*.50,quad_segs=8) for w,a in joins])
sidewalk=surface(walks,[spine.buffer(2.44,quad_segs=3)]+[a.buffer(w*.50+1.55,quad_segs=8) for w,a in joins])
for w,a in joins[5:7]:
 for d in np.arange(9,a.length-2.5,9.6):
  dashes.append((a.interpolate(d).coords[0],a.interpolate(d+3.45).coords[0]))
for d in np.arange(0,joins[0][1].length,joins[0][1].length/20):
 a=joins[0][1]
 dashes.append((a.interpolate(d).coords[0],a.interpolate(d+2.53).coords[0]))
cars=[(p,a)for p,a in cars if p.distance(old)>1.12 and p.distance(spine)>4 and p.distance(island)>0 and p.distance(shopfront)>2.85]
tile(sidewalk,'walks')
tile(asphalt,'streets')
fixedlines(dashes,'dashes')
batch(np.array([[round(v.x*20),round(v.y*20),round(a*1000)]for v,a in cars],dtype='<i2').tobytes())
print('cars',len(cars),flush=True)
houses=bytearray()
stats=[0,0]
safe=boundary.buffer(16).difference(reserved).difference(city.street_house().buffer(.48)).difference(water.buffer(2)).difference(sh.Point(city.RX,city.RY).buffer(26.4))
safe=safe.difference(old)
spatial={}
# Avoid repeatedly buffering and subtracting Baghdad's full connected street
# network from every small lot. Use clipped exact footprints in closed tiles.
clearance=sh.union_all([asphalt.buffer(.86,quad_segs=2),spine.buffer(2.31,quad_segs=2)])
cuts=[]
for i in range(-1152,1152,96):
 for j in range(-960,864,96):
  piece=sh.clip_by_rect(clearance,i,j,i+96,j+96)
  if not piece.is_empty:cuts.extend(parts(piece if piece.is_valid else piece.buffer(0)))
roadblocks=sh.STRtree(cuts)
nearby=site.buffer(338,quad_segs=2)
for geom in (safe,nearby,allowed):sh.prepare(geom)
def cells(p):
 a,b,c,d=[math.floor(x/24)for x in p.bounds]
 return [(i,j)for i in range(a,c+1)for j in range(b,d+1)]
for h,coords in data['buildings']:
 raw=sh.Polygon(overlay(coords))
 if not raw.is_valid:raw=raw.buffer(0)
 if not safe.intersects(raw):continue
 if civic.contains(raw.centroid) and raw.area<420:continue
 p=max(parts(raw.intersection(safe).difference(civic).difference(axes)), key=lambda x:x.area,default=None)
 if p is None or p.area<26:continue
 near=nearby.intersects(p)
 if not near and p.area<48:continue
 p=p.simplify(.51 if near else 1.52)
 p=sh.set_precision(p,.05)
 if not p.is_valid or p.geom_type!='Polygon' or p.area<21 or h<2:continue
 p=sh.orient_polygons(sh.Polygon(p.exterior))
 # Resolve overlap after simplification at the exact quantization used by the GPU.
 near_lots=set(j for cell in cells(p)for j in spatial.get(cell,[]))
 fixed=roadblocks.geometries[roadblocks.query(p,'intersects')]
 for g in ([sh.union_all(fixed)] if len(fixed) else [])+[footprints[i].buffer(.054,quad_segs=1) for i in sorted(near_lots) if p.intersects(footprints[i])]:
  if not p.intersects(g) or p.touches(g):continue
  q=p.difference(g)
  p=max(parts(sh.set_precision(q,.05)),key=lambda z:z.area,default=None)
  if not p:break
 if not p or p.area<23 or p.interiors or p.area/p.length<1.0:continue
 p=sh.orient_polygons(p)
 coords=np.asarray(p.exterior.coords)[:-1]
 N=len(coords)
 if N>120 or N<3:continue
 keys={tuple(xy):i for i,xy in enumerate(coords)}
 ind=[]
 for a,b,c in triangles(p):
  ia,ib,ic=[keys[tuple(xy)]for xy in (a,b,c)]
  ind.extend([ia,ib,ic])
 if len(ind)!=3*(N-2):continue
 for cell in cells(p):spatial.setdefault(cell,[]).append(len(footprints))
 footprints.append(p)
 stats[0]+=1;stats[1]+=3*N-2
 houses.extend(struct.pack('<BH',N,round(h*10)))
 houses.extend(compact(coords));houses.extend(bytes(ind))
batch(houses)
print('buildings',*stats,flush=True)
idx=sh.STRtree(footprints+roads)
area=allowed.buffer(-1.5)
sh.prepare(area)
front=water.buffer(5).exterior
treeidx=[]
def tree(pt,rad):
 if pt.distance(old)<rad or not area.contains(pt) or pt.distance(spine)<2.1 or pt.distance(axes)<rad or pt.distance(civic)<rad or pt.distance(island)<1 or len(roadblocks.query(pt,predicate="dwithin",distance=1.03)) or pt.distance(city.street_house())<1.1:return
 if len(idx.query(pt,predicate='dwithin',distance=rad)):return
 if any(pt.distance(q)<3.2 for q in treeidx[-15:]):return
 treeidx.append(pt)
 trees.append([pt.x,pt.y,rad])
for line in parts(front.intersection(boundary),'LineString'):
 d=3
 while d<line.length:
  q=line.interpolate(d)
  tree(sh.Point(q.x+rand.uniform(-1.2,1.2),q.y+rand.uniform(-2.,2.)),rand.uniform(1.85,3.25))
  d+=rand.uniform(5.,13.)
for _ in range(4840):
 q=sh.Point(rand.uniform(-1040,1030),rand.uniform(-758,760))
 tree(q,rand.uniform(1.65,3.05))
 if len(trees)>535:break
fixedlines(trees,'trees')
payload=gzip.compress(bytes(buf),compresslevel=9,mtime=0)
print(len(buf),len(payload))
(out/'district.bin').write_bytes(payload)
