import {readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {restore} from '../public/tour/unpack.js'
const root='public/tour/stream/'
function unpack(file){
 const bytes=gunzipSync(readFileSync(file))
 return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
}
function signature(data,approach=false){
 const view=new DataView(data)
 const n=view.getUint32(12,true),offset=n+28
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,n)))
 const parts=[]
 for(const node of doc.nodes){
  if(node.mesh===undefined||approach&&!['parking','ramp'].includes(node.extras.role))continue
  const mesh=doc.meshes[node.mesh]
  parts.push({...node,mesh:mesh.name})
  for(const t of mesh.primitives){
   parts.push(t.material,t.extras)
   for(const i of [t.indices,...Object.values(t.attributes)]){
    const v=doc.bufferViews[doc.accessors[i].bufferView]
    parts.push(new Uint8Array(data,offset+(v.byteOffset||0),v.byteLength))
   }
  }
 }
 return parts
}
for(const file of readdirSync(root)){
 if(file.endsWith('.edges')){
  const floors=JSON.parse(new TextDecoder().decode(unpack(root+file)))
  assert(Object.keys(floors).length)
  for(const [key,spans] of Object.entries(floors)){
   assert(/^high[0-9]+$/.test(key)&&spans.length%2===0,key)
   for(let i=0;i<spans.length;i+=2)assert(spans[i]>=0&&spans[i]<=spans[i+1]&&(!i||spans[i]>spans[i-1]),key)
  }
  console.log(file,'OK',Object.keys(floors).length,'guarded levels')
  continue
 }
 const src=/^(district|campus|context|shell-lite|inside|equipment-lite|passages|grounds-lite)\.bin$/.test(file)?'hospital/mesh/':file.endsWith('.lux')?'tour/passages/':'tour/mesh/'
 const old=unpack('public/'+src+(file==='approach.bin'?'b1.bin':file))
 const decoded=restore(unpack(root+file))
 if(file==='approach.bin')assert.deepEqual(signature(decoded),signature(old,true))
 else assert(Buffer.from(old).equals(Buffer.from(decoded)),file)
 console.log(file,'OK')
}
