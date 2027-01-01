// Regression check: for each culled survey batch, send actual line
// segments to a grid of corners. Every such ray should hit an active
// opaque wall before the batch. The verifier uses no angular routines.
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {walls,visibility} from '../../public/nafas/silhouettes.js'
import {MeshoptDecoder as decoder} from '../../public/nafas/decoder.js'
import {tour} from '../../public/nafas/stops.js'
import * as T from 'three'
await decoder.ready
const sets=[],preview=new Map()
function read(name,near=false){
 const data=gunzipSync(fs.readFileSync('public/nafas/data/'+name+'.bin')),n=data.readUInt32LE(0)
 const meta=JSON.parse(data.subarray(4,n+4))
 let cursor=4+n
 for(const [ox,oy,tag,step,n,count,vl,il]of meta.batches){
  const v=new Int16Array(4*n),ix=n<65536?new Uint16Array(count):new Uint32Array(count)
  decoder.decodeVertexBuffer(new Uint8Array(v.buffer),n,8,data.subarray(cursor,cursor+vl));cursor+=vl
  decoder.decodeIndexBuffer(new Uint8Array(ix.buffer),count,ix.BYTES_PER_ELEMENT,data.subarray(cursor,cursor+il));cursor+=il
  const bb=new T.Box3(),tmp=new T.Vector3()
  for(let j=0;j<n*4;j+=4)bb.expandByPoint(tmp.set(ox+v[j]/step,oy+v[j+1]/step,v[j+2]/500))
  const occ=walls(tag,ox,oy,step,v,ix)
  const m={name,bb,tag,n:count/3,occ,near}
  const k=ox*10000+oy*10+tag
  if(!near)preview.set(k,m)
  else{m.coarse=preview.get(k);if(m.coarse)m.coarse.fine=m}
  sets.push(m)
 }
 return meta
}
const info=read('horizon')
for(const [x,y]of info.blocks)read('blocks/'+x+'_'+y,true)

import assert from 'node:assert/strict'
const eyeDir=new T.Vector3()
function sample(wall,eye,dx,dy,dz){
 const ax=wall[0]-eye.x,ay=wall[1]-eye.y
 const bx=wall[2]-eye.x,by=wall[3]-eye.y
 const u=bx-ax,v=by-ay
 const det=dx*v-dy*u
 if(Math.abs(det)<1e-10)return false
 const ray=(ax*v-ay*u)/det
 if(ray<=0||ray>=1)return false
 const face=(ax*dy-ay*dx)/det
 if(face< -1e-7||face>1+1e-7)return false
 const z=eye.z+ray*dz
 return z>wall[4]&&z<wall[5]
}
let probes=0,nHidden=0
const sight=visibility()
const camera=new T.PerspectiveCamera(70,1.4,.072,2300)
camera.up.set(0,0,1)
const frustum=new T.Frustum()
let A=0,B=0
for(const e of tour)for(const turn of [0, Math.PI/2,Math.PI,3*Math.PI/2]){
 let {x,y,angle,pitch=0}=e
 angle+=turn
 const eye=camera.position
 eye.set(x,y,1.67)
 camera.lookAt(x+Math.sin(angle)*Math.cos(pitch),y+Math.cos(angle)*Math.cos(pitch),eye.z+Math.sin(pitch))
 camera.updateMatrixWorld()
 frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 for(let m of sets){
  m.show=true
  const limit=m.tag===2?88:m.tag===4?38:m.tag===7?33:67
  if(m.near&&m.coarse&&m.bb.distanceToPoint(eye)>limit)m.show=false
  if(m.near&&m.show&&m.coarse)m.coarse.show=false
 }

 const active=[]
 sight.reset(eye)
 for(const obj of sets)if(obj.show&&obj.occ.length&&frustum.intersectsBox(obj.bb)){
  sight.insert(obj.occ)
  for(const q of obj.occ)if(q[4]<eye.z&&q[5]>eye.z&&Math.hypot(q[0]-eye.x,q[1]-eye.y)<=118)active.push(q)
 }
 sight.sort()
 for(const obj of sets){
  if(!obj.show||!frustum.intersectsBox(obj.bb))continue
  A+=obj.n
  if(!sight.hidden(obj.bb)){B+=obj.n;continue}
  nHidden++
  const {min,max}=obj.bb
  for(let i=0;i<8;i++){
   const dir=eyeDir.set((i&1?min:max).x,(i&2?min:max).y,(i&4?min:max).z).sub(eye)
   const hit=active.some(q=>sample(q,eye,dir.x,dir.y,dir.z))
   assert.ok(hit,'Uncovered corner in '+obj.name+' '+obj.tag+' from '+e.id)
   probes++
  }
 }
}
assert(nHidden>0)
console.log({views:tour.length*4,nHidden,probes,percentSkipped:((A-B)/A*100).toFixed(2)})

