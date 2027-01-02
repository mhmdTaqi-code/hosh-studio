// Portfolio relief of both banks on the same bounds as the walking map.
// The colour and depth study is generated offline. No district, map, or
// river downloads are needed by the card. Build from the studio root.
import {gunzipSync,gzipSync} from 'node:zlib'
import {readFileSync,writeFileSync} from 'node:fs'
import {MeshoptDecoder as decoder} from '../../public/nafas/decoder.js'
import {atlasBounds,bridges} from '../../public/nafas/alignment.js'
import {shore} from '../../public/nafas/quay.js'
import * as T from 'three'
await decoder.ready
const data=gunzipSync(readFileSync('public/nafas/data/horizon.bin')),len=data.readUInt32LE()
const {batches,palette,trees}=JSON.parse(data.subarray(4,len+4))
const [left,bottom,width,depth]=atlasBounds
const xc=left+width/2,yc=bottom+depth/2,hx=width/2,hy=depth/2
// As with a physical relief, slightly lift storeys and the bridge arch
// relative to the plan. Keep signed coordinates within preview units.
const hw=204,hh=Math.round(hy*hw/hx),scaleZ=.445
const positions=[],rgb=[],indices=[],points=new Map()
const linear=x=>Math.round(255*T.ColorManagement.toWorkingColorSpace(new T.Color().setRGB(x/255,0,0),T.SRGBColorSpace).r)
const tint=(r,g,b,k=0)=>[linear(r),linear(g),linear(b),k]
function vertex(v,color){
 const p=[(v[0]-xc)*hw/hx,(v[1]-yc)*hh/hy,v[2]*scaleZ].map(x=>Math.round(x*125))
 const key=p.join(',')+':'+color.join(',')
 if(!points.has(key)){
  points.set(key,positions.length/3);positions.push(...p);rgb.push(...color)
 }
 return points.get(key)
}
const cuts=[[0,1,left+width],[0,-1,-left],[1,1,bottom+depth],[1,-1,-bottom],[2,-1,5.5]]
function face(v,color,land=false){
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
 if(land)for(const [axis,s,edge] of cuts.slice(0,4)){
  const ab=v.filter(p=>Math.abs(p[axis]-s*edge)<.0001)
  if(ab.length>=2){
   const [a,b]=ab
   face([b,a,[a[0],a[1],-5.5],[b[0],b[1],-5.5]],tint(196,172,142))
  }
 }
 const ids=v.map(p=>vertex(p,color))
 for(let i=2;i<ids.length;i++){
  const a=ids[0],b=ids[i-1],c=ids[i]
  if(a!==b&&a!==c&&b!==c)indices.push(a,b,c)
 }
}
const white=tint(245,238,222),road=tint(86,88,90)
// A low-poly wash of turquoise set into the cutaway river bed. Stop
// within the banks so the water cannot bleed through the plinth edge.
function water(i,j){
 const x=left+i*width/48,y=shore(x)-9+j*34
 const glint=11*Math.sin(x*.008+y*.015)+6*Math.cos(x*.024+y*.067)+15*Math.cos(y*.023)
 return vertex([x,y,-4.49],tint(51+glint,135+glint,145+glint*.83,5))
}
for(let i=0;i<48;i++)for(let j=0;j<13;j++){
 const a=water(i,j),b=water(i+1,j),c=water(i+1,j+1),d=water(i,j+1)
 indices.push(a,b,c,a,c,d)
}
// Read the very same triangulated land, roads, quays and OSM blocks as
// district.js. OSM contributors / Geofabrik, Microsoft Global ML footprints.
const raw=readFileSync('public/nafas/district.bin')
const bytes=raw[0]===31?gunzipSync(raw):raw
if(bytes.toString('ascii',0,4)!=='NFD1')throw Error('Unexpected district')
let at=4
function each(fn){
 const end=at+4+bytes.readUInt32LE(at);at+=4
 if(!fn)at=end
 while(at<end)fn()
 if(at!==end)throw Error('District record length')
}
function num(){at+=2;return .05*bytes.readInt16LE(at-2)}
const point=()=>[num(),num()]
function surface(z,col,land){
 each(()=>face([[...point(),z],[...point(),z],[...point(),z]],col,land))
}
surface(-.10,tint(224,210,184),true)
each(()=>{
 const a=point(),b=point()
 face([[...a,-5.5],[...b,-5.5],[...b,-.05],[...a,-.05]],tint(170,131,91))
})
surface(-.045,tint(208,185,152))
surface(.008,road)
each();each()
const roofs=[[224,210,188],[220,206,181],[213,196,169],[231,224,206],[228,213,194]].map(c=>tint(...c))
const walls=[[176,152,117],[171,151,121],[164,137,103],[189,167,132],[173,146,116]].map(c=>tint(...c))
each(()=>{
 const n=bytes[at++],h=num()*2,pts=Array.from({length:n},point)
 const [x,y]=pts[0],swatch=Math.floor(Math.abs(3.7*x+8*y))%roofs.length
 const inside=pts.every(([x,y])=>x>left&&x<left+width&&y>bottom&&y<bottom+depth)
 if(!inside){at+=3*(n-2);return}
 const top=pts.map(p=>[...p,h])
 for(let i=0;i<n;i++){
  const j=(i+1)%n
  face([[...pts[i],-.15],[...pts[j],-.15],top[j],top[i]],walls[swatch])
 }
 for(let i=0;i<n-2;i++)face([top[bytes[at++]],top[bytes[at++]],top[bytes[at++]]],roofs[swatch])
})
const riverTrees=[]
each(()=>{
 const [x,y]=point(),w=num()
 if(y<shore(x)+2)return
 riverTrees.push([x,y,6,2.25*w])
})
if(at!==bytes.length)throw Error('Unexpected district tail')
// The crossings follow their actual graded centre lines. Single strips
// and piers replace the walkable decks and close-up ornamental ironwork.
for(const b of bridges){
 const {p,w,r,n,l,run,span0}=b
 for(let i=0;i<n*3;i++){
  const s=i*run/(n*3),t=(i+1)*run/(n*3)
  for(const [u,v,z,col] of [[-r,r,.1,road],[-w,-r,.36,white],[r,w,.36,white]]){
   face([p(u,s,z),p(v,s,z),p(v,t,z),p(u,t,z)],col)
  }
  for(const u of [-w,w])face([p(u,s,.36),p(u,t,.36),p(u,t,-1.7),p(u,s,-1.7)],tint(134,115,89))
 }
 for(let i=1;i<n;i++){
  const s=span0+l*i
  for(const j of [-1,1]){
   face([p(-w,s+j*1.8,-1),p(w,s+j*1.8,-1),p(w,s+j*1.8,-10),p(-w,s+j*1.8,-10)],white)
   face([p(j*w,s-1.8,-1),p(j*w,s+1.8,-1),p(j*w,s+1.8,-10),p(j*w,s-1.8,-10)],white)
  }
 }
}

// Build a union of visible architectural faces from several oblique
// projections. Interiors, buried slabs and hidden partitions never reach
// the card. Keep exposed roofs and parapets between the sampled angles.
const triangles=[],colors=[],broad=[]
const swatches=palette.map(([k,r,g,b])=>tint(r,g,b,k===1||k===6?6:k===4?5:0))
let cursor=len+4
for(const [ox,oy,tag,step,n,count,vl,il] of batches){
 const start=cursor;cursor+=vl+il
 if(tag===2||tag===8||tag===7)continue
 const v=new Int16Array(n*4),ix=n<65536?new Uint16Array(count):new Uint32Array(count)
 decoder.decodeVertexBuffer(new Uint8Array(v.buffer),n,8,data.subarray(start,start+vl))
 decoder.decodeIndexBuffer(new Uint8Array(ix.buffer),count,ix.BYTES_PER_ELEMENT,data.subarray(start+vl,cursor))
 const pos=i=>[ox+v[i*4]/step,oy+v[i*4+1]/step,v[i*4+2]/500]
 for(let k=0;k<count;k+=3){
  const a=pos(ix[k]),b=pos(ix[k+1]),c=pos(ix[k+2])
  if(Math.max(a[2],b[2],c[2])< -5.3)continue
  const A=b[0]-a[0],B=b[1]-a[1],C=b[2]-a[2],D=c[0]-a[0],E=c[1]-a[1],F=c[2]-a[2]
  const area=.5*Math.hypot(B*F-C*E,C*D-A*F,A*E-B*D)
  if(area<(tag===1||tag===6?.75:1.07))continue
  triangles.push(...a,...b,...c)
  colors.push(swatches[v[ix[k]*4+3]])
  broad.push(area>26)
 }
}
const visible=new Uint8Array(colors.length),W=2048,H=1344
function visibility(angle,tilt){
 const owner=new Int32Array(W*H).fill(-1),z=new Float32Array(W*H).fill(-1e6)
 const s=Math.sin(angle),c=Math.cos(angle),q=Math.sin(tilt),r=Math.cos(tilt)
 const project=i=>{
  const x=triangles[i]-xc,y=triangles[i+1]-yc,h=triangles[i+2]*scaleZ*hx/hw,t=s*x-c*y
  return [(c*x+s*y)+W*.5,t*q-r*h+H*.5,t*r+q*h]
 }
 for(let i=0;i<triangles.length;i+=9){
  const [x,y,h]=project(i),[u,v,k]=project(i+3),[p,m,j]=project(i+6)
  const a=u-x,b=v-y,d=p-x,e=m-y,det=a*e-b*d
  if(Math.abs(det)<.0001)continue
  const left=Math.max(0,Math.ceil(Math.min(x,u,p))),right=Math.min(W-1,Math.floor(Math.max(x,u,p)))
  const top=Math.max(0,Math.ceil(Math.min(y,v,m))),bot=Math.min(H-1,Math.floor(Math.max(y,v,m)))
  for(let sy=top;sy<=bot;sy++)for(let sx=left;sx<=right;sx++){
   const f=((sx-x)*e-(sy-y)*d)/det,g=((sy-y)*a-(sx-x)*b)/det
   if(f<0||g<0||f+g>1)continue
   const depth=h+f*(k-h)+g*(j-h),id=sy*W+sx
   if(depth>z[id]){z[id]=depth;owner[id]=i/9}
  }
 }
 for(const i of owner)if(i>=0)visible[i]=1
}
for(const angle of [-.68,-.35,0,.34,.68])visibility(angle,.72-.25*Math.abs(angle))
for(let i=0;i<colors.length;i++)if(visible[i]||broad[i]){
 const j=i*9
 face([triangles.slice(j,j+3),triangles.slice(j+3,j+6),triangles.slice(j+6,j+9)],colors[i])
}
// Distinct planted crowns read at card size without individual leaves.
for(const [x,y,z,d,b=-.1] of [...trees,...riverTrees]){
 if(Math.abs(x-xc)>hx-3||Math.abs(y-yc)>hy-3)continue
 const h=Math.max(1,z-b),w=Math.min(3.5,Math.max(1.6,d*.43)),H=z-h*.29
 const leaf=x%3>1?tint(103,128,57):tint(75,107,62)
 const pt=j=>[x+Math.cos(1.257*j+x)*w,y+Math.sin(1.257*j+x)*w,H]
 for(let i=0;i<5;i++){
  face([pt(i),pt(i+1),[x,y,z]],leaf)
  face([pt(i+1),pt(i),[x,y,b+.14]],leaf)
 }
}
const n=positions.length/3
const out=Buffer.alloc(12+10*n+indices.length*4+768*512)
out.writeUInt32LE(n);out.writeUInt32LE(indices.length,4);out.writeUInt16LE(hw,8);out.writeUInt16LE(hh,10)
for(let j=0;j<positions.length;j++)out.writeInt16LE(positions[j],12+2*(j%3*n+Math.floor(j/3)))
out.set(rgb,12+6*n);out.set(new Uint8Array(new Uint32Array(indices).buffer),12+10*n)
const packed=gzipSync(out,{level:9})
writeFileSync('public/models/nafas-front.bin',packed)
console.log(indices.length/3,'triangles,',packed.length,'bytes')
