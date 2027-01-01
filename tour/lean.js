// Same picture, less work for the graphics card.
// A shader that may discard a pixel cannot use early depth rejection, and only
// a few pieces ever meet the doorway cut. Everything else drops that test.
// Instanced and single meshes also stop sharing one material, because the
// renderer has to look its program up again each time the two alternate.
import * as T from 'three'
import {fine} from './early.js?v=105'
import {adopted} from './gi.js?v=105'
const own=new Set(['uuid','_listeners','defines','userData','onBeforeCompile','customProgramCacheKey'])
const twins=new Map()
function twin(m,instanced,whole){
 if(!instanced&&!whole)return m
 const key=m.uuid+(instanced?'i':'')+(whole?'w':'')
 if(!twins.has(key)){
  const c=m.clone()
  // Later changes to the source (late textures, evening light) reach the twin.
  for(const k of Object.keys(c))if(!own.has(k))Object.defineProperty(c,k,{get:()=>m[k],set:v=>{m[k]=v},enumerable:true,configurable:true})
  c.defines={...m.defines};if(whole)c.defines.GI_WHOLE=1
  c.userData=m.userData
  c.onBeforeCompile=(s,r)=>m.onBeforeCompile(s,r)
  c.customProgramCacheKey=()=>m.customProgramCacheKey()
  adopted.add(c);twins.set(key,c)
 }
 return twins.get(key)
}
const B=new T.Box3(),M=new T.Matrix4()
function meets(o,zone){
 const g=o.geometry
 if(!g.boundingBox)g.computeBoundingBox()
 o.updateMatrix()
 if(o.isInstancedMesh){
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,M);M.premultiply(o.matrix)
   if(B.copy(g.boundingBox).applyMatrix4(M).intersectsBox(zone))return true
  }
  return false
 }
 if(!B.copy(g.boundingBox).applyMatrix4(o.matrix).intersectsBox(zone))return false
 const cells=g.userData.cells
 if(cells){
  for(let i=0;i<cells.length;i+=8){
   B.min.fromArray(cells,i+2).multiplyScalar(.01);B.max.fromArray(cells,i+5).multiplyScalar(.01)
   if(B.applyMatrix4(o.matrix).intersectsBox(zone))return true
  }
  return false
 }
 const p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count
 if(n>240000)return true
 const v=new T.Vector3()
 for(let i=0;i<n;i+=3){
  B.makeEmpty()
  for(let k=0;k<3;k++)B.expandByPoint(v.fromBufferAttribute(p,ix?ix.getX(i+k):i+k).applyMatrix4(o.matrix))
  if(B.intersectsBox(zone))return true
 }
 return false
}
const box=(...a)=>new T.Box3(new T.Vector3(...a.slice(0,3)),new T.Vector3(...a.slice(3)))
// In each model's own frame, a little wider than the cuts in gi.js.
const zones={mall:box(-1e6,205.1,-1e6,1e6,1e6,1e6),street:box(151.8,-1e6,-1e6,318.2,195.1,15.2)}
export function lean(group,kind){
 for(const o of group.children){
  const m=o.material
  if(!o.isMesh||!m?.isMeshStandardMaterial||!adopted.has(m)&&!m.userData.street)continue
  const whole=!zones[kind]||!meets(o,zones[kind])
  o.material=twin(m,!!o.isInstancedMesh,whole)
  // Solid pieces go into the early depth picture. Fine foliage would cost more there than it saves.
  if(whole&&!m.transparent&&!m.alphaTest&&!fine.test(m.name))o.userData.solid=true
 }
}
