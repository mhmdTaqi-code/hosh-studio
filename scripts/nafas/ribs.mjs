import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
import {MeshoptEncoder as enc} from 'meshoptimizer'
const root=process.argv[2]+'/nf-survey/',dir='public/nafas/data/joins/'
fs.mkdirSync(dir,{recursive:true})
const data=fs.readFileSync(root+'ribs.raw'),source=new Int16Array(data.buffer,data.byteOffset,data.length/2)
const blocks=JSON.parse(fs.readFileSync(root+'ribs.json')),meta=[]
let at=0,all=0
await enc.ready
for(const [ox,oy,num,...bounds] of blocks){
 const map=new Map(),pts=[],order=[]
 for(let j=0;j<num;j+=3){
  const t=[]
  for(let i=0;i<3;i++){
   const x=source[at++],y=source[at++],z=source[at++]
   const key=((65536+x)*65536+y)*65536+z
   if(!map.has(key)){map.set(key,pts.length/4);pts.push(x,y,z,0)}
   t.push(map.get(key))
  }
  if(t[0]!==t[1]&&t[1]!==t[2]&&t[2]!==t[0])order.push(...t)
 }
 if(!order.length)continue
 const ix=Uint32Array.from(order),[remap,n]=enc.reorderMesh(ix,true,true),v=new Int16Array(4*n)
 for(let i=0;i<remap.length;i++)if(remap[i]<n)for(let j=0;j<4;j++)v[4*remap[i]+j]=pts[4*i+j]
 const verts=enc.encodeVertexBuffer(new Uint8Array(v.buffer),n,8),index=enc.encodeIndexBuffer(new Uint8Array(ix.buffer),ix.length,4)
 const j=Buffer.from(JSON.stringify({batches:[[ox,oy,2,500,n,ix.length,verts.length,index.length]],palette:[[2,151,113,76]]})),h=Buffer.alloc(4)
 h.writeUInt32LE(j.length)
 const bytes=gzipSync(Buffer.concat([h,j,verts,index]),{level:8})
 fs.writeFileSync(dir+ox+'_'+oy+'.bin',bytes)
 meta.push([ox,oy,...bounds])
 all+=bytes.length
}
fs.writeFileSync('public/nafas/ribs-data.js','// Generated from the Revit underside survey.\nexport default '+JSON.stringify(meta)+'\n')
console.log(meta.length,'panels',all,'bytes')
