import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {galleryField, bays, skipGardenPart, openGarden} from '../public/hospital/garden.js'
import {Field} from '../public/tour/footing.js'
import {clearThresholds} from '../public/tour/openings.js'
import * as T from 'three'
const base='public/tour/passages/'
const doors=[JSON.parse(readFileSync(base+'portals.json'))]
function field(key){
 const b=gunzipSync(readFileSync(base+key+'.nav')),n=b.readUInt32LE()
 const f=new Field(JSON.parse(b.subarray(4,n+4)),b.subarray(n+4))
 if(key==='clinic1')galleryField(f)
 return clearThresholds(f,key,doors)
}
const deck=field('clinic1'),floor=field('clinic0')
const A=[-97.24,112.95],B=[-100.71,145.52],C=[-9.659,94.886]
const D=[-96.201,115.64],E=[-96.724,144.77]
for(const [f,p,q] of [[deck,A,B],[deck,B,A],[deck,C,A],[deck,C,B],[floor,D,E],[floor,E,D]]){
 assert(f.safe(...p)&&f.safe(...q))
 const path=f.route(...p,...q)
 assert(path?.length,'No path between '+p+' and '+q)
 let prev=p
 for(const v of path){assert(f.segment(...prev,...v));prev=v}
 console.log(f.key,p,'to',q,path.length,'segments')
}
for(const [l,r,s,n] of bays){
 for(let x=l-.21;x<r+.21;x+=.05)for(let y=s-.21;y<n+.21;y+=.05)assert(!deck.safe(x,y))
}


// Use the exact packed application meshes and the same trimming routine as
// the viewer. A vertical ray must reach the glass in each bay from the path.
function readAsset(file){
 const b=gunzipSync(readFileSync('public/hospital/mesh/'+file+'.bin'))
 const n=b.readUInt32LE(12),doc=JSON.parse(b.subarray(20,n+20))
 function attr(idx){
  const a=doc.accessors[idx],buf=doc.bufferViews[a.bufferView]
  const size={SCALAR:1,VEC3:3,VEC4:4}[a.type]
  const C={5123:Uint16Array,5125:Uint32Array,5126:Float32Array,5121:Uint8Array}[a.componentType]
  return new T.BufferAttribute(new C(b.buffer,b.byteOffset+n+28+(a.byteOffset||0)+(buf.byteOffset||0),size*a.count),size,a.normalized)
 }
 const group=new T.Group()
 group.name=file
 for(const node of doc.nodes){
  if(node.mesh===undefined)continue
  const mesh=doc.meshes[node.mesh]
  if(file==='inside'){
   if(node.extras.group?.includes('Garden')&&node.extras.level===1&&!mesh.name.includes('coping'))assert(skipGardenPart(node.extras))
   if(mesh.name.endsWith('Garden • lights'))assert(skipGardenPart(node.extras))
   continue
  }
  if(!(node.extras.role==='plate'&&node.extras.level===1||mesh.name==='Podium / plinth'||mesh.name==='Conservatory / skylight'))continue
  for(const p of mesh.primitives){
   const g=new T.BufferGeometry()
   g.setIndex(attr(p.indices));g.setAttribute('position',attr(p.attributes.POSITION))
   g.setAttribute('color',attr(p.attributes.COLOR_0));g.computeBoundingBox()
   if(p.extras?.cell)g.userData.cells=p.extras.cell
   const o=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))
   o.name=mesh.name+' / '+doc.materials[p.material].name;o.userData=node.extras
   group.add(o)
  }
 }
 openGarden(group)
 group.updateMatrixWorld()
 return group.children
}
function overhead(list,x,y){
 return new T.Raycaster(new T.Vector3(x,y,1.6),new T.Vector3(0,0,1),0,15).intersectObjects(list,false)
}
readAsset('inside')
for(const [file,skin] of [['passages','shell-lite'],['structure','shell']]){
 const deckMesh=readAsset(file),roof=readAsset(skin)
 assert(deckMesh.some(o=>o.material.name==='balustrade'))
 for(const [l,r,s,n] of bays){
  const y=(s+n)/2
  assert(onDeck(deckMesh,l-.45,y)&&onDeck(deckMesh,r+.45,y))
  for(const x of [-97.286,-96.20]){
   const hits=overhead([...deckMesh,...roof],x,y)
   assert(hits[0]?.object.name.startsWith('Conservatory / skylight'),file+' '+x+' '+y+' '+hits[0]?.object.name)
   assert(hits.some(h=>h.object.name.endsWith('heliolite')&&Math.abs(h.point.z-12.34)<.02))
  }
 }
 console.log(file,skin,'open to skylight and solid side landings')
}
function onDeck(list,x,y){return overhead(list,x,y).some(h=>h.object.userData.role==='plate')}
