// Project real survey sightlines onto the same triangles used by the viewer.
// No GPU or texture downloads required. Run with node scripts/nafas/horizon-check.mjs.
import assert from 'node:assert/strict'
import * as T from 'three'
import {rashidY,bridges} from '../../public/nafas/alignment.js'
import {rusafaDepth} from '../../public/nafas/horizon.js'
import {rooms} from '../../public/nafas/rooms.js'
globalThis.matchMedia=()=>({matches:true})
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
const {cityView}=await import('../../public/nafas/sky-city.js')
const xyz=(x,y,z)=>new T.Vector3(x,y,z)
let sightlines=0
async function observer(profile){
 const scene=new T.Scene()
 let ready
 const loaded=new Promise(resolve=>{ready=resolve})
 const view=cityView(scene,ready,profile)
 const model=scene.children[0],ray=new T.Raycaster()
 const eye=xyz(0,0,0)
 assert.equal(view(eye,false),false)
 assert.equal(model.children.length,0)
 view(eye,true)
 await loaded
 function place(p){
  eye.copy(p)
  assert.ok(view(eye,true))
  model.updateMatrixWorld()
  const parts=model.children
  assert.equal(parts.length,4)
  for(const [i,m] of parts.entries()){
   const g=m.geometry,a=g.attributes.position
   // Raycaster uses an optional sphere cached for a static mesh.
   g.computeBoundingSphere()
   const v=k=>new T.Vector3().fromBufferAttribute(a,k)
   const q=parts[(i+1)%4].geometry.attributes.position
   for(let n=0;n<3;n++)assert.ok(v(a.count-3+n).distanceTo(new T.Vector3().fromBufferAttribute(q,n))<.001)
   for(let j=0;j<a.count;j+=3){
    const angle=k=>Math.atan2(a.getZ(k)-eye.z,Math.hypot(a.getX(k),a.getY(k)))
    assert.ok(angle(j)<angle(j+1)&&angle(j+1)<angle(j+2),'folded panorama edge')
   }
  }
 }
 function clear(target){
  const d=target.clone().sub(eye)
  ray.far=d.length()
  ray.set(eye,d.normalize())
  assert.equal(ray.intersectObjects(model.children,false).length,0,'occlusion from '+eye.toArray()+' to '+target.toArray())
  sightlines++
 }
 return {place,clear}
}
const rusafa=await observer(rusafaDepth),tower=await observer()
const hall=rooms.find(r=>r.id==='panorama')
for(const eye of [xyz(hall.x,hall.y,22.42),xyz(401.5,.9,22.42),xyz(407,3,22.42),xyz(391,5,14.42)]){
 rusafa.place(eye)
 for(let x=20;x<=425;x++)for(const offset of [-4,0,4])rusafa.clear(xyz(x,rashidY(x)+offset,2.5))
}
for(const bridge of bridges){
 rusafa.place(xyz(bridge.x,bridge.y+8,13))
 for(let s=0;s<=bridge.run;s++)rusafa.clear(xyz(...bridge.p(0,s,2.5)))
}
for(const z of [17.33,32.33,47.33,77.43,82.43,110,155,202.43]){
 const p=xyz(85.688,140.375,z)
 tower.place(p)
 for(let i=0;i<360;i++){
  const a=i*Math.PI/180
  const d=Math.max(505,z*4)
  tower.clear(xyz(p.x+d*Math.sin(a),p.y+d*Math.cos(a),2.5))
 }
}
console.log('Unobstructed street, bridge and upper floor sightlines:',sightlines)
