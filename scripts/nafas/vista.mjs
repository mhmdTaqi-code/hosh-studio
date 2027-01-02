// Generate the phone's distant overview from the delivered city. Only subpixel
// contours can be simplified. Reuse the same coordinate frames, UVs and palette.
// node scripts/nafas/vista.mjs
import fs from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {MeshoptDecoder as dec,MeshoptEncoder as enc,MeshoptSimplifier as simp} from 'meshoptimizer'
await Promise.all([dec.ready,enc.ready,simp.ready])
const dir='public/nafas/data/',b=gunzipSync(fs.readFileSync(dir+'horizon.bin'))
const end=4+b.readUInt32LE(0),meta=JSON.parse(b.subarray(4,end))
const parts=[],stats={},regions=new Map()
let start=end
for(const entry of meta.batches){
 const [ox,oy,tag,step,n,count,vl,il]=entry,statsRow=(stats[tag]??=[0,0])
 const original=b.subarray(start,start+vl+il)
 start+=vl+il
 statsRow[0]+=count/3
 const protect=tag===2||count<240||tag===0&&([[-112,-16],[-112,-48],[-80,-16],[-64,-64],[-528,-48],[-571,0]].some(([x,y])=>x===ox&&y===oy))
 const keep=()=>{parts.push(original);statsRow[1]+=count/3}
 if(protect){keep();continue}
 const data=new Int16Array(n*4),ix=new Uint32Array(count),pos=new Float32Array(3*n)
 dec.decodeVertexBuffer(new Uint8Array(data.buffer),n,8,original.subarray(0,vl))
 dec.decodeIndexBuffer(new Uint8Array(ix.buffer),count,4,original.subarray(vl))
 for(let i=0;i<n;i++){
  pos[3*i]=data[4*i]/step;pos[3*i+1]=data[4*i+1]/step;pos[3*i+2]=data[4*i+2]/500
 }
 const detail=tag===4||tag===7
 const target=detail?.66:.43
 const reduced=simp.simplifyPrune(ix,pos,3,target/simp.getScale(pos,3))
 const large=reduced.length?reduced:ix
 const [simple]=simp.simplify(large,pos,3,Math.max(3,Math.floor(large.length/90)*3),target,detail?['ErrorAbsolute','Prune','Permissive']:['ErrorAbsolute','Prune','LockBorder','Permissive'])
 if(!simple.length||simple.length>count*.91){keep();continue}
 const [remap,m]=enc.reorderMesh(simple,true,true),v=new Int16Array(4*m)
 for(let i=0;i<n;i++)if(remap[i]<m)v.set(data.subarray(i*4,i*4+4),remap[i]*4)
 const verts=enc.encodeVertexBuffer(new Uint8Array(v.buffer),m,8),ind=enc.encodeIndexBuffer(new Uint8Array(simple.buffer),simple.length,4)
 const name=[ox,oy].map(c=>Math.floor((c+80)/160)).join('_')
 if(!regions.has(name))regions.set(name,{batches:[],patch:[],bounds:[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]})
 const {batches,patch,bounds}=regions.get(name)
 batches.push(entry.slice());patch.push(original)
 for(let i=0;i<n;i++)for(let j=0;j<3;j++){
  const x=pos[3*i+j]+[ox,oy,0][j]
  bounds[j]=Math.min(bounds[j],Math.floor(x))
  bounds[3+j]=Math.max(bounds[3+j],Math.ceil(x))
 }
 entry.splice(4,4,m,simple.length,verts.length,ind.length)
 statsRow[1]+=simple.length/3
 parts.push(verts,ind)
}
if(start!==b.length)throw Error('Incomplete source')
meta.regions=[]
fs.mkdirSync(dir+'vista',{recursive:true})
let bytes=0,max=0
for(const [name,{batches,patch,bounds}] of regions){
 meta.regions.push(['vista/'+name,...bounds])
 const second=Buffer.from(JSON.stringify({batches})),length=Buffer.alloc(4)
 length.writeUInt32LE(second.length)
 const detail=gzipSync(Buffer.concat([length,second,...patch]),{level:9})
 fs.writeFileSync(dir+'vista/'+name+'.bin',detail)
 bytes+=detail.length;max=Math.max(max,detail.length)
}
const json=Buffer.from(JSON.stringify(meta)),size=Buffer.alloc(4)
size.writeUInt32LE(json.length)
const out=gzipSync(Buffer.concat([size,json,...parts]),{level:9})
fs.writeFileSync(dir+'vista.bin',out)
console.log(stats,out.length,regions.size,bytes,max)
