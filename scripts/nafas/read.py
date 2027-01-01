import bpy,collections,numpy as np,os,json,sys
d=bpy.data
data={};objs=[];mats={};key=sys.argv[-1]
for o in d.objects:
 if o.type!='MESH':continue
 mesh=o.data
 if not len(mesh.polygons):continue
 i=str(len(objs))
 v=np.empty(len(mesh.vertices)*3,'f');mesh.vertices.foreach_get('co',v);M=np.array(o.matrix_world);v=(v.reshape(-1,3)@M[:3,:3].T+M[:3,3]).astype('f')
 f=np.empty(len(mesh.loop_triangles)*3,np.int32);mesh.loop_triangles.foreach_get('vertices',f)
 a=np.empty(len(mesh.loop_triangles),np.int32);mesh.loop_triangles.foreach_get('material_index',a)
 names=[]
 for m in mesh.materials:
  if m:
   mats[m.name]=list(m.diffuse_color)
   names.append(m.name)
  else:names.append('none')
 C=o.users_collection[0] if o.users_collection else None
 objs.append(dict(name=o.name,m=names,b=np.round([v.min(0),v.max(0)],3).tolist(),c=C.name if C else '',hide=bool(o.hide_render or C and C.hide_render),t=len(a),mods=[m.type for m in o.modifiers]))
 data['v'+i]=v;data['f'+i]=f.reshape(-1,3);data['a'+i]=a.astype('u2')
p=os.path.dirname(__file__)+'/'+key
json.dump([objs,mats],open(p+'.json','w'))
np.savez(p+'.npz',**data)
print(key,len(objs),sum(o['t'] for o in objs))
