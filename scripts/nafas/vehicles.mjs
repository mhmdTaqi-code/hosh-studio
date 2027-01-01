// Compile a small local derivative of the project's vehicle library. Store
// colours and signed millimetres. Reuse the same taxi in all streets.
import fs from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {MeshoptSimplifier as slim} from 'meshoptimizer'
await slim.ready
const data=gunzipSync(fs.readFileSync('public/tour/mesh/motorpool.bin')),n=data.readUInt32LE(12),base=n+28
const file=JSON.parse(data.subarray(20,20+n))
const view=(i,C,m)=>{
 const a=file.accessors[i],v=file.bufferViews[a.bufferView]
 return new C(data.buffer,data.byteOffset+base+v.byteOffset+(a.byteOffset||0),m*a.count)
}
const refs=[],out=[]
for(const m of file.meshes){
 if(!['saba','bus','prado','corolla','sportage'].includes(m.name))continue
 for(const lod of [0,1]){
  const v=[],tri=[]
  for(const p of m.primitives){
   const pos=view(p.attributes.POSITION,Float32Array,3),col=view(p.attributes.COLOR_0,Uint8Array,4)
   const a=file.accessors[p.indices],ids=view(p.indices,a.componentType===5123?Uint16Array:Uint32Array,1)
   const target=3*Math.floor(ids.length*(lod?.048:.35)/3)
   let [ix]=slim.simplify(Uint32Array.from(ids),pos,3,target,lod?.09:.008,['Prune','Permissive'])
   if(!ix.length)ix=ids
   const map=new Map()
   for(const id of ix){
    if(!map.has(id)){
     map.set(id,v.length/5)
     v.push(Math.round(pos[3*id]*1000),Math.round(pos[3*id+1]*1000),Math.round(pos[3*id+2]*1000),col[4*id]+col[4*id+1]*256,col[4*id+2]+p.material*256)
    }
    tri.push(map.get(id))
   }
  }
  refs.push([m.name,lod,v.length/5,tri.length])
  out.push(Buffer.from(Int16Array.from(v).buffer),Buffer.from(Uint16Array.from(tri).buffer))
 }
}
const j=Buffer.from(JSON.stringify(refs)),k=Buffer.alloc(4)
k.writeUInt32LE(j.length)
const pack=gzipSync(Buffer.concat([k,j,...out]),{level:9})
fs.writeFileSync('public/nafas/data/cars.bin',pack)
console.log(pack.length,refs)
