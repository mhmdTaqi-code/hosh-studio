import {breathe} from './firstdraw.js?v=104'
import {towerReturns} from './returns.js?v=103'
import {readStream} from './transport.js?v=108'
import * as T from 'three'
import {waterSkin} from './hydro.js?v=108'
import {plant} from './canopy.js?v=3'
import {surface,forMesh} from './surface.js?v=6'
// Our GLBs use a Y-up export root with metric Z-up children. Rendering the children
// directly keeps survey coordinates and every camera in the same frame as Blender.
const C={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}
const size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}
const styles=new Map()
function finish(record){
 const n=record.name
 if(styles.has(n))return styles.get(n)
 const m=record.pbrMetallicRoughness
 const mat=new T.MeshStandardMaterial({name:n,vertexColors:true,flatShading:true,roughness:m.roughnessFactor,metalness:m.metallicFactor,side:T.DoubleSide})
 if(record.emissiveFactor)mat.emissive.fromArray(record.emissiveFactor)
 if(record.alphaMode==='BLEND'){
  mat.transparent=true;mat.opacity=m.baseColorFactor[3]
  mat.depthWrite=false;mat.forceSinglePass=true
  mat.envMapIntensity=.877;mat.roughness=.108
 }
 if(n==='textile'||n==='saddle'){mat.flatShading=false;mat.roughness=n==='textile'?.757:.386;mat.metalness=.014;mat.envMapIntensity=.614}
 if(n==='millwork'){mat.roughness=.393;mat.metalness=.029}
 if(n==='calcite'){mat.roughness=.337;mat.metalness=.103}
 if(n==='vehicle'){mat.flatShading=false;mat.envMapIntensity=1.12}
 if(n==='windshield'){mat.flatShading=false;mat.envMapIntensity=1.049}
 if(n==='solar'){
  mat.metalness=.47;mat.roughness=.215;mat.envMapIntensity=1.22
 }
 if(n==='envelope'||n==='skylight'){
  mat.vertexColors=false
  mat.color.set('#326b89')
  mat.metalness=.37;mat.roughness=.158;mat.envMapIntensity=1.17
 }
 if(n==='alloy')mat.envMapIntensity=1.13
 surface(mat);waterSkin(mat)
 styles.set(n,mat)
 return mat
}
async function decode(buffer,id){
 const view=new DataView(buffer)
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(8,true)!==view.byteLength)throw new Error('Invalid model '+id)
 const length=view.getUint32(12,true), start=length+28
 const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,length)))
 const materials=gltf.materials.map(finish)
 const attr=i=>{
  const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView],n=size[a.type]
  if(!n||!C[a.componentType])throw new Error(`Invalid vertex data ${id} / ${i} / ${a.type}`)
  const array=new C[a.componentType](buffer,start+(v.byteOffset||0)+(a.byteOffset||0),n*a.count)
  return new T.BufferAttribute(array,n,a.normalized||false)
 }
 const bins=new Map()
 for(const n of gltf.nodes){
  // Scale figures were never lifelike enough for a walk at eye level.
  if(n.mesh===undefined||/(?:hiker|walker)\s*\/|\/\s*(?:Father|Graduate|Shopper)\s*$/.test(gltf.meshes[n.mesh].name))continue
  const x=n.extras
  const key=n.mesh+'-'+x.role+'-'+x.level
  if(!bins.has(key))bins.set(key,[])
  bins.get(key).push(n)
 }
 const group=new T.Group()
 group.name=id
 group.userData.roles={}
 const pos=new T.Vector3(),quat=new T.Quaternion(),sc=new T.Vector3(),mat=new T.Matrix4()
 const matrix=n=>{
  pos.fromArray(n.translation||[0,0,0]);quat.fromArray(n.rotation||[0,0,0,1]);sc.fromArray(n.scale||[1,1,1])
  return mat.compose(pos,quat,sc)
 }
 let clock=performance.now()
 for(const instances of bins.values()){
  // Unpack in short turns so a visitor already walking is not held up.
  if(performance.now()-clock>7){await breathe();clock=performance.now()}
  const n=instances[0], mesh=gltf.meshes[n.mesh]
  for (const part of mesh.primitives){
   const g=new T.BufferGeometry()
   const ids=part.attributes
   if(part.extras?.cell)g.userData.cells=part.extras.cell
   g.setIndex(attr(part.indices));g.setAttribute('position',attr(ids.POSITION));g.setAttribute('color',attr(ids.COLOR_0))
   if(ids.TEXCOORD_0!=null)g.setAttribute('uv',attr(ids.TEXCOORD_0))
   const a=gltf.accessors[ids.POSITION]
   // Give the shadow pass a valid vertex basis. The beauty pass uses flat face normals.
   const normals=new Int8Array(a.count*3)
   for(let i=2;i<normals.length;i+=3)normals[i]=127
   g.setAttribute('normal',new T.BufferAttribute(normals,3,true))
   g.boundingBox=new T.Box3(new T.Vector3().fromArray(a.min),new T.Vector3().fromArray(a.max))
   g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
   const m=forMesh(materials[part.material],mesh.name)
   if(!m.flatShading){g.deleteAttribute('normal');g.computeVertexNormals()}
   const o=instances.length===1?new T.Mesh(g,m):new T.InstancedMesh(g,m,instances.length)
   if(o.isInstancedMesh){
    instances.forEach((d,i)=>o.setMatrixAt(i,matrix(d)))
    o.instanceMatrix.needsUpdate=true
    o.computeBoundingBox()
    o.computeBoundingSphere()
   }else o.applyMatrix4(matrix(n))
   o.name=mesh.name
   o.userData={...n.extras,bottom:o.position.z}
   o.receiveShadow=true
   o.renderOrder=m.name==='skylight'?3:m.transparent?2:0
   o.castShadow=!m.transparent&&m.name!=='shine'&&!/verges|asphalt|lines and centre|paving|painted lanes|pavement arrows|lane divisions|topsoil|road skin|sand yard/i.test(mesh.name)
   o.material.shadowSide=T.DoubleSide
   group.add(o)
   ;(group.userData.roles[n.extras.role]??=[]).push(o)
  }
 }
 // The basin below the stepped cascade had a painted floor but no water surface.
 const basin=id==='interior'&&group.children.find(o=>o.material.name==='solid'&&/Water garden and the stone edge/.test(o.name))
 const wet=basin&&materials.find(m=>m.name==='stream')
 if(wet){
  const g=basin.geometry,ix=g.index,p=g.attributes.position,v=new T.Vector3(),out=[]
  basin.updateMatrix()
  for(let i=0;i<ix.count;i+=3){
   const t=[0,1,2].map(k=>v.fromBufferAttribute(p,ix.getX(i+k)).applyMatrix4(basin.matrix).toArray())
   if(t.every(q=>q[2]>.744&&q[2]<.756))for(const q of t)out.push(q[0],q[1],.858)
  }
  if(out.length){
   const w=new T.BufferGeometry()
   w.setAttribute('position',new T.Float32BufferAttribute(out,3))
   w.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(out.length).fill(.35),3))
   w.computeVertexNormals();w.computeBoundingBox();w.computeBoundingSphere()
   const o=new T.Mesh(w,wet)
   o.name='Court   /   Reflecting pool   /   basin';o.userData={...basin.userData};o.receiveShadow=true
   group.add(o);group.userData.roles[basin.userData.role].push(o)
  }
 }
 return group
}
export async function load(id,light,plaza=false){
 const key=id+(light&&['spire','district','rahman','interior','crossings'].includes(id)?'-lite':'')
 const version=['interior','continuation','walkdecks'].includes(id)?108:['skyline','mansour','avenue'].includes(id)?87:36
 const url=new URL('./mesh/'+key+'.bin?v='+version,import.meta.url)
 const raw=await readStream(id,plaza&&id==='b1'?'approach':key,url,light)
 const g=await decode(raw,id)
 towerReturns(g)
 if(id==='spire'||id==='district')await plant(g,light)
 return g
}
export function bounds(objects){
 const b=new T.Box3(),temp=new T.Box3()
 for(const o of objects)if(o.visible){
  o.updateMatrixWorld()
  temp.copy(o.isInstancedMesh?o.boundingBox:o.geometry.boundingBox).applyMatrix4(o.matrixWorld)
  b.union(temp)
 }
 return b
}
