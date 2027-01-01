// Bake just the cultural centre precinct into the small rotating portfolio model.
import {gunzipSync,gzipSync} from 'node:zlib'
import {readFileSync,writeFileSync} from 'node:fs'
import {MeshoptDecoder as decoder} from '../../public/nafas/decoder.js'
import * as T from 'three'
await decoder.ready
const data=gunzipSync(readFileSync('public/nafas/data/horizon.bin')),len=data.readUInt32LE()
const {batches,palette,trees}=JSON.parse(data.subarray(4,len+4))
const xc=373,yc=-55,hw=92,hh=78
const positions=[],rgb=[],indices=[],points=new Map()
const linear=x=>Math.round(255*T.ColorManagement.toWorkingColorSpace(new T.Color().setRGB(x/255,0,0),T.SRGBColorSpace).r)
function vertex(v,color){
 const p=v.map(x=>Math.round(x*125)),key=p.join(',')+':'+color.join(',')
 if(!points.has(key)){
  points.set(key,positions.length/3);positions.push(...p);rgb.push(...color)
 }
 return points.get(key)
}
const cuts=[[0,1,hw],[0,-1,hw],[1,1,hh],[1,-1,hh],[2,-1,5.5]]
function face(v,color){
 for(const [axis,s,edge] of cuts){
  if(!v.length)return
  if(!v.some(p=>s*p[axis]>edge))continue
  const q=[]
  let a=v.at(-1)
  for(const b of v){
   const ia=s*a[axis]<=edge,ib=s*b[axis]<=edge
   if(ia!==ib){
    const t=(s*edge-a[axis])/(b[axis]-a[axis])
    q.push(a.map((u,i)=>u+(b[i]-u)*t))
   }
   if(ib)q.push(b)
   a=b
  }
  v=q
 }
 if(v.length<3)return
 const ids=v.map(p=>vertex(p,color))
 for(let i=2;i<ids.length;i++)indices.push(ids[0],ids[i-1],ids[i])
}
let cursor=len+4
for(const [ox,oy,tag,step,n,count,vl,il] of batches){
 const at=cursor;cursor+=vl+il
 if(tag===2||tag===8)continue
 const v=new Int16Array(n*4),ix=n<65536?new Uint16Array(count):new Uint32Array(count)
 decoder.decodeVertexBuffer(new Uint8Array(v.buffer),n,8,data.subarray(at,at+vl))
 decoder.decodeIndexBuffer(new Uint8Array(ix.buffer),count,ix.BYTES_PER_ELEMENT,data.subarray(at+vl,cursor))
 const pos=i=>[ox-xc+v[i*4]/step,oy-yc+v[i*4+1]/step,v[i*4+2]/500]
 for(let k=0;k<count;k+=3){
  const a=pos(ix[k]),b=pos(ix[k+1]),c=pos(ix[k+2])
  if(Math.abs(a[0])>hw+8||Math.abs(a[1])>hh+8){
   if(cuts.some(([d,s,w])=>s*a[d]>w&&s*b[d]>w&&s*c[d]>w))continue
  }
  if(new T.Vector3(...b).sub(new T.Vector3(...a)).cross(new T.Vector3(...c).sub(new T.Vector3(...a))).lengthSq()<.004)continue
  const color=palette[v[4*ix[k]+3]].slice(1,4).map(linear)
  face([a,b,c],[...color,tag===1||tag===6?6:0])
 }
}
for(const [px,py,z,d,base=-.1] of trees){
 const x=px-xc,y=py-yc
 if(Math.abs(x)>hw-2||Math.abs(y)>hh-2)continue
 const h=Math.max(1,z-base),w=Math.min(2.4,d*.36)
 function mesh(g,col){
  const p=g.attributes.position
  for(let i=0;i<p.count;i+=3)face([0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,i+j).toArray()),[...col.map(linear),0])
 }
 mesh(new T.CylinderGeometry(.13,.2,h*.72,5).rotateX(Math.PI/2).translate(x,y,base+h*.36).toNonIndexed(),[104,70,41])
 mesh(new T.IcosahedronGeometry(1,1).scale(w,w,h*.35).rotateZ(px).translate(x,y,z-h*.32),[110,139,62])
}
const n=positions.length/3
const out=Buffer.alloc(12+10*n+indices.length*4+768*512)
out.writeUInt32LE(n);out.writeUInt32LE(indices.length,4);out.writeUInt16LE(hw,8);out.writeUInt16LE(hh,10)
for(let j=0;j<positions.length;j++)out.writeInt16LE(positions[j],12+2*(j%3*n+Math.floor(j/3)))
out.set(rgb,12+6*n);out.set(new Uint8Array(new Uint32Array(indices).buffer),12+10*n)
const packed=gzipSync(out,{level:9})
writeFileSync('public/models/nafas-front.bin',packed)
console.log(indices.length/3,'triangles,',packed.length,'bytes')

