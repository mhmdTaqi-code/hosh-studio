// Check the two Al Nahr frames against their bearings, with no renderer.
// Run node scripts/nafas/canopy-check.mjs [directory containing nafas.raw].
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import * as T from 'three'
import {canopyFootings,canopySupports} from '../../public/nafas/canopy-fix.js'

const scene=new T.Scene(),members=[],feet=[]
canopySupports(scene)
canopyFootings((x,y,z,w,d,h)=>feet.push({x,y,w,d}))
scene.traverse(mesh=>{
 if(!mesh.isInstancedMesh)return
 const m=new T.Matrix4()
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,m)
  const pos=new T.Vector3(),q=new T.Quaternion(),size=new T.Vector3()
  m.decompose(pos,q,size)
  const {x,y,z}=pos
  const axes=[new T.Vector3(1,0,0),new T.Vector3(0,1,0)].map(v=>v.applyQuaternion(q))
  const radius=v=>(size.x*Math.abs(v.dot(axes[0]))+size.y*Math.abs(v.dot(axes[1])))/2
  members.push({pos,axes,radius,x,y,b:z-size.z/2,t:z+size.z/2,size})
 }
})
// Separating axes at real, skewed beam orientations. A loose trim strip
// inside a bounding box of a nearby beam is still an isolated component.
function touches(a,b){
 if(b.b>a.t+.0001||a.b>b.t+.0001)return false
 const delta=a.pos.clone().sub(b.pos)
 return [...a.axes,...b.axes].every(v=>Math.abs(v.dot(delta))<=a.radius(v)+b.radius(v)+.0001)
}
const free=new Set(members),groups=[]
while(free.size){
 const group=[free.values().next().value]
 free.delete(group[0])
 for(const part of group)for(const other of free)if(touches(part,other)){
  free.delete(other);group.push(other)
 }
 groups.push(group)
}
assert.equal(groups.length,2,'a disconnected member or an extra roof')
const bases=members.filter(o=>o.b<5&&o.size.z>.1&&o.size.z<.4&&o.size.x>.37)
assert.equal(bases.length,17)
assert.equal(feet.length,5)
const data=gunzipSync(readFileSync('public/nafas/data/walk.bin'))
const n=data.readUInt32LE(0),{x0,y0,r,w}=JSON.parse(data.subarray(4,4+n))
for(const foot of feet){
 const seat=bases.find(o=>Math.hypot(o.x-foot.x,o.y-foot.y)<.001)
 assert.ok(seat&&seat.size.x<=foot.w+.001&&seat.size.y<=foot.d+.001)
 const k=Math.round((foot.x-x0)*r)+w*Math.round((foot.y-y0)*r)
 const floor=data.readInt16LE(4+n+k*2)/100
 assert.ok(floor>=seat.b&&floor<seat.t,'plinth missed the plaza')
}
// Use the triangle directly below each bearing centre, never the nearest
// walkable cell (the arcade coping and balcony wall are not walkable).
const raw=readFileSync(join(process.argv[2]||'..','nafas.raw'))
const p=new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4)
const bearings=bases.map(o=>({x:o.x,y:o.y,z:o.b+.025}))
const soffits=groups.map(group=>group.filter(o=>o.t>7.85&&o.t<8).map(o=>({x:o.x,y:o.y,z:7.85})))
const probes=bearings.concat(...soffits)
for(let i=0;i<p.length;i+=10){
 const z=p[i+3]
 if(z<-.04||z>7.86||Math.abs(z-p[i+6])>.003||Math.abs(z-p[i+9])>.003)continue
 const ax=p[i+1],bx=p[i+4],cx=p[i+7],ay=p[i+2],by=p[i+5],cy=p[i+8]
 if(Math.min(ax,bx,cx)>-135||Math.max(ax,bx,cx)<-191||Math.min(ay,by,cy)>1||Math.max(ay,by,cy)<-69)continue
 const d=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
 if(Math.abs(d)<1e-9)continue
 for(const o of probes){
  if(o.hit||Math.abs(o.z-z)>.004)continue
  const u=((o.x-ax)*(cy-ay)-(o.y-ay)*(cx-ax))/d
  const v=((bx-ax)*(o.y-ay)-(by-ay)*(o.x-ax))/d
  if(u>=-1e-5&&v>=-1e-5&&u+v<=1.00001)o.hit=true
 }
}
for(const o of bearings)assert.ok(o.hit,'missing bearing at '+[o.x,o.y])
for(const list of soffits)assert.ok(list.filter(o=>o.hit).length>=6,'missing soffit contact')
console.log('Al Nahr supports', {members:members.length,assemblies:groups.length,bearings:bearings.length,footings:feet.length})
