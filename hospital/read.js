import {breathe} from '../tour/firstdraw.js?v=104'
import {hospitalReturns} from '../tour/returns.js?v=103'
import {skipGardenPart,openGarden} from './garden.js?v=102'
import {readStream} from '../tour/transport.js?v=1'
import * as T from 'three'
import {waterSkin} from '../tour/hydro.js?v=105'
import {plant} from '../tour/canopy.js?v=3'
import {surface,forMesh} from '../tour/surface.js?v=6'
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
 if(n==='weave'){mat.flatShading=false;mat.roughness=.826;mat.metalness=.013;mat.envMapIntensity=.41}
 if(n==='pearl'){mat.flatShading=false;mat.roughness=.5;mat.envMapIntensity=.61}
 if(n==='heliolite'){mat.envMapIntensity=1.07;mat.roughness=.145;mat.metalness=.27}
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
 surface(mat)
 waterSkin(mat)
 styles.set(n,mat)
 return mat
}
import {cladding} from './panelling.js?v=1'
import {insulating} from './blueglass.js?v=98'
async function decode(buffer,id){
 const view=new DataView(buffer)
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(8,true)!==view.byteLength)throw new Error('Invalid model '+id)
 const length=view.getUint32(12,true), start=length+28
 const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,length)))
 const materials=gltf.materials.map(finish)
 for(let i=0;i<materials.length;i++){
  const pbr=gltf.materials[i].pbrMetallicRoughness
  if(!pbr.baseColorTexture||materials[i].map)continue
  const im=gltf.images[gltf.textures[pbr.baseColorTexture.index].source],v=gltf.bufferViews[im.bufferView]
  const url=URL.createObjectURL(new Blob([new Uint8Array(buffer,start+(v.byteOffset||0),v.byteLength)],{type:im.mimeType}))
  const ready=()=>{URL.revokeObjectURL(url);window.dispatchEvent(new CustomEvent('baghdad-surface'))}
  const tex=new T.TextureLoader().load(url,ready,undefined,ready)
  tex.flipY=false;tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace
  materials[i].map=tex
 }
 const attr=i=>{
  const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView],n=size[a.type]
  if(!n||!C[a.componentType])throw new Error(`Invalid vertex data ${id} / ${i} / ${a.type}`)
  const array=new C[a.componentType](buffer,start+(v.byteOffset||0)+(a.byteOffset||0),n*a.count)
  return new T.BufferAttribute(array,n,a.normalized||false)
 }
 const bins=new Map()
 for(const n of gltf.nodes){
  if(n.mesh===undefined)continue
  const x=n.extras
  if(id==='inside'&&skipGardenPart(x))continue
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
   const m=cladding(forMesh(materials[part.material],mesh.name),mesh.name)
   if(!m.flatShading){g.deleteAttribute('normal');g.computeVertexNormals()}
   const o=instances.length===1?new T.Mesh(g,m):new T.InstancedMesh(g,m,instances.length)
   if(o.isInstancedMesh){
    instances.forEach((d,i)=>o.setMatrixAt(i,matrix(d)))
    o.instanceMatrix.needsUpdate=true
    o.computeBoundingBox()
    o.computeBoundingSphere()
   }else o.applyMatrix4(matrix(n))
   o.name=mesh.name
   if(m.name.startsWith('igu-'))o.material=insulating(m)
   if((id==='shell'||id==='campus')&&m.name==='heliolite'){
    const key=o.name==='Conservatory / skylight'?'garden':
     o.name.includes('East ribbon')?'roof':o.name.includes('Shaded bays')?'north':
     o.name.includes('Blue curtain')?'west':o.name.includes('Curved bay')?'bow':'south'
    o.material=insulating(m,key)
   }
   o.userData={...n.extras,bottom:o.position.z}
   o.receiveShadow=true
   o.renderOrder=o.material.name==='atrium-solar'?4:m.name==='skylight'?3:m.transparent?2:0
   o.castShadow=!m.transparent&&m.name!=='shine'&&!/verges|asphalt|lines and centre|paving|painted lanes|pavement arrows|lane divisions|topsoil|road skin|sand yard/i.test(mesh.name)
   o.material.shadowSide=T.DoubleSide
   group.add(o)
   ;(group.userData.roles[n.extras.role]??=[]).push(o)
  }
 }
 return group
}
export async function load(id,light){
 const key=id+(light&&['shell','equipment','grounds'].includes(id)?'-lite':'')
 const version=id==='campus'||id==='context'?86:id==='structure'?66:65
 const url=new URL('./mesh/'+key+'.bin?v='+version,import.meta.url)
 const raw=await readStream(id,key, url,light)
 const g=await decode(raw,id)
 openGarden(g)
 hospitalReturns(g)
 if(id==='grounds'||id==='district'||id==='inside'||id==='shell')await plant(g,light)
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
