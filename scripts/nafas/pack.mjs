// node scripts/nafas/pack.mjs <working directory>. Single-core offline compiler.
import fs from 'node:fs'
import {woodScreens} from './roof-preview.mjs'
import {riverwalk} from './riverwalk.mjs'
import {rashidY} from '../../public/nafas/alignment.js'
import {gzipSync} from 'node:zlib'
import {MeshoptEncoder as enc,MeshoptSimplifier as simp} from 'meshoptimizer'
import sharp from 'sharp'
await enc.ready;await simp.ready
const root=process.argv[2]+'/',dst='public/nafas/data/'
const get=f=>fs.readFileSync(root+f),[palette,trees]=JSON.parse(get('nafas-palette.json'))
const buf=get('nafas.raw'),P=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4)
const w=4416,h=1696,x0=-552,y0=-208,r=4,N=w*h,low=-32768
const zmap=new Int16Array(N).fill(low),wall=new Uint8Array(N),high=new Int16Array(N).fill(-600),shadow=new Uint8Array(N),stage=new Uint8Array(N)
const X=x=>Math.round((x-x0)*r),Y=y=>Math.round((y-y0)*r)
function raster(i,project){
 const s=project?.69:0,t=project?.47:0
 const z=P[i+2],dz=P[i+5]-z,ez=P[i+8]-z
 const x=(P[i]-x0+s*z)*r,y=(P[i+1]-y0+t*z)*r
 const a=(P[i+3]-P[i]+s*dz)*r,b=(P[i+4]-P[i+1]+t*dz)*r,c=(P[i+6]-P[i]+s*ez)*r,d=(P[i+7]-P[i+1]+t*ez)*r,det=a*d-b*c
 if(Math.abs(det)<.001)return
 const l=Math.max(0,Math.ceil(x+Math.min(0,a,c))),u=Math.min(w-1,Math.floor(x+Math.max(0,a,c))),bot=Math.max(0,Math.ceil(y+Math.min(0,b,d))),top=Math.min(h-1,Math.floor(y+Math.max(0,b,d)))
 const flat=Math.hypot(a*ez-c*dz,b*ez-d*dz)*r<Math.abs(det)*.6
 for(let v=bot;v<=top;v++)for(let j=l;j<=u;j++){
  const f=((j-x)*d-(v-y)*c)/det,g=((v-y)*a-(j-x)*b)/det
  if(f<-.0001||g<-.0001||f+g>1.0001)continue
  const k=v*w+j,H=Math.round(100*(z+dz*f+ez*g))
  if(project){if(H>48)shadow[k]=255;continue}
  if(H>high[k])high[k]=H
  if(H<130&&H>=-389&&flat&&H>zmap[k])zmap[k]=H
  if(H>=130&&H<=196)wall[k]=1
 }
}
// Ignore buried lintels under the raised slab in the Rashid wing.
const buried=(x,y,z)=>z<.83&&x>=X(333)&&x<=X(415)&&y>=Y(-38)&&y<=Y(22)
function barrier(i,j){
 const x=P[i],y=P[i+1],z=P[i+2],dx=P[j]-x,dy=P[j+1]-y,dz=P[j+2]-z
 if((z<.35&&P[j+2]<.35)||(z>1.98&&P[j+2]>1.98))return
 const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))*r*1.7)+1
 for(let a=0;a<=n;a++){
  const f=a/n,H=z+dz*f
  if(H<.35||H>1.98)continue
  const l=X(x+dx*f),m=Y(y+dy*f)
  if(!buried(l,m,H)&&l>=0&&l<w&&m>=0&&m<h)wall[m*w+l]=1
 }
}
const cells=new Map()
for(let i=0;i<P.length;i+=10){
 const a=i+1,b=i+4,c=i+7,kind=palette[P[i]][0]
 const material=P[i]
 // Micro-geometry has a separate switch distance. Only balcony filigree,
 // planters, carved trim and fountain bowls use it. Keep walls independent.
 const ornament=kind===0&&(material===22||material===204||material===214||material===197)
 const tag=ornament?7:kind===2&&Math.min(P[a+2],P[b+2],P[c+2])<5.72?0:kind
 const x=P[a],y=P[a+1],z=P[a+2]
 const hi=Math.max(z,P[b+2],P[c+2]),lo=Math.min(z,P[b+2],P[c+2])
 if(hi< -6)continue
 if(tag!==2)raster(a,false)
 if(hi>.48)raster(a,true)
 if(lo<1.98&&hi>.35&&hi-lo>.1){
  barrier(a,b);barrier(b,c);barrier(c,a)
  // Continuous wall slices across large vertical triangle pairs.
  for(const level of [.48,1.45]){
   if(lo>level||hi<level)continue
   let U=null,V
   for(let j=a;j<=c;j+=3){
    const k=j===c?a:j+3
    if((P[j+2]<level)===(P[k+2]<level))continue
    const q=(level-P[j+2])/(P[k+2]-P[j+2]),px=X(P[j]+q*(P[k]-P[j])),py=Y(P[j+1]+q*(P[k+1]-P[j+1]))
    if(U!==null){const n=Math.max(1,Math.abs(px-U),Math.abs(py-V))
     for(let t=0;t<=n;t++){const u=U+Math.round((px-U)*t/n),v=V+Math.round((py-V)*t/n);if(!buried(u,v,level)&&u>=0&&u<w&&v>=0&&v<h)wall[v*w+u]=1}
    }else{U=px;V=py}
   }
  }
 }
 if(process.argv.includes('--map'))continue
 // Replace only the survey's red placeholder on the CBI mast. The
 // two-sided Iraqi cloth is drawn at the same hoist by oldtown.js.
 if(material===236&&x> -35&&x< -32&&y>79&&y<79.4&&lo>47.5&&hi<49)continue
 // A single street slab can run hundreds of metres through a small
 // zone. Keep these long faces resident and separate so they cannot pin
 // unrelated window frames and decorative fixtures into every frame.
 const broad=tag===0&&(
  Math.max(x,P[b],P[c])-Math.min(x,P[b],P[c])>14||
  Math.max(y,P[b+1],P[c+1])-Math.min(y,P[b+1],P[c+1])>14)
 const width=broad?192:tag===0||tag===2||tag===4||tag===5||tag===7||tag===8?64:128
 const ox=Math.round((x+P[b]+P[c])/(3*width))*width+(broad?5:0),oy=Math.round((y+P[b+1]+P[c+1])/(3*width))*width
 const k=ox*10000+oy*10+tag
 if(!cells.has(k))cells.set(k,{ox,oy,tag,src:[]})
 cells.get(k).src.push(i)
}
function dump(name,chunks,header){
 const j=Buffer.from(JSON.stringify(header)),n=Buffer.alloc(4);n.writeUInt32LE(j.length)
 const pack=gzipSync(Buffer.concat([n,j,...chunks]),{level:5})
 fs.writeFileSync(dst+name+'.bin',pack);if(!name.startsWith('blocks'))console.log(name,pack.length)
}
for(let k=w+1;k<N-w-1;k++){
 const h=zmap[k]
 if(h===low||wall[k])continue
 if([1,-1,w,-w,w+1,w-1,-w+1,-w-1].every(d=>!wall[k+d]&&Math.abs(h-zmap[k+d])<35))stage[k]=1
}
const queued=new Int32Array(N)
let best=0,base=0
for(let k=0;k<N;k++)if(stage[k]===1){
 let m=0,n=1;queued[0]=k;stage[k]=2
 while(m<n){
  const l=queued[m++]
  for(const d of [1,-1,w,-w])if(stage[l+d]===1){stage[l+d]=2;queued[n++]=l+d}
 }
 if(n>best){base=k;best=n}
}
queued[0]=base;stage[base]=3
for(let m=0,n=1;m<n;m++)for(const d of [1,-1,w,-w]){const l=queued[m]+d;if(stage[l]===2){stage[l]=3;queued[n++]=l}}
console.log('connected m2',best/(r*r))
// Solve tree root elevations on the site, never from the underside of the canopy.
const fixed=[]
for(let [x,y,top,width] of trees){
 // Trees belong in the two flanking beds, away from the returned flights.
 if(Math.abs(x-366.193)<.008&&Math.abs(y+15.634)<.008){x=358.214;y=-19.44;width=4.61;top=3.74}
 if(Math.abs(x-374.294)<.008&&Math.abs(y+13.497)<.008){x=377.721;y=-18.3;width=4.18;top=3.43}
 // Keep the bridge sidewalk and both approaches outside the planting line.
 // Three crowns had their axes on the lower edge of a grass riser.
 // Move each root onto the full depth of its own terrace.
 if(y< -140&&[ -18.331,419.986,307.594 ].some(u=>Math.abs(x-u)<.012))y+=.483
 if(x>454&&x<469&&y< -32){
   if(y< -93)continue
   x-=2.36
 }
 if(x< -500&&y>205&&y<213)x+=3.82
 if(x> -429&&x< -269&&y>172&&y<205&&Math.abs(y-rashidY(x))<10){
  // Pollarded street trees between the gallery plinths and the kerb.
  // Keep their heads below the balcony slab and out of the shop signs.
  const g=(rashidY(x+2)-rashidY(x-2))*.25
  y=rashidY(x)+5.41*Math.hypot(1,g)
  top=3.06+.094*Math.sin(x*.57);width=1.584+.148*Math.cos(x*.85)
 }
 // The old stem at the centre of a basin belongs on its adjacent lawn.
 if(Math.abs(x+159.488)<.01&&Math.abs(y-69.25)<.01){x=-159.46;y=62.61}
 // Place the southern street tree back in its bed, outside the
 // decorative fence and beneath the silhouette of the gallery.
 if(Math.abs(x-192.758)<.01&&Math.abs(y-63.741)<.01){
    x=196.603;y=57.877;top=5.683;width=3.81
 }else if(Math.abs(x-197.098)<.01&&Math.abs(y-57.194)<.01){
    x=191.134;y=44.183;top=5.741;width=4.101
 }
 if(x> -201&&x< -140&&y>126&&y<152)y-=3.82
 if(x> -490&&x<458&&Math.abs(y-rashidY(x))<6.61&&y<rashidY(x)){
   // Short crowns outside the gallery. Reserve the continuous space
   // between the trunks and the carriageway in both walking directions.
   const g=(rashidY(x+2)-rashidY(x-2))*.25
   y=rashidY(x)-5.771*Math.hypot(1,g)
   top=3.01+.134*Math.sin(x*.54);width=1.551+.118*Math.cos(x*.71)
 }
 if(x>331&&x<409&&y< -110&&y> -145)continue
 // Tree heights in the old pit were absolute tops. Move each root with
 // the restored street-level garden and keep the grown crown size.
 if(x> -242&&x< -222&&y>106&&y<126){
  fixed.push([x,y,+(top+3.749).toFixed(3),width,-.088,0])
  continue
 }
 // Match roots to the actual five stepped lawns. A trunk cannot
 // start at the coping or in the stone walk at water level.
 if(y< -121&&x> -356&&x<448){
  const xi=X(x),yi=Y(y),z=zmap[yi*w+xi]
  if(z< -50){
   let best=Infinity,where=null
   for(let j=-14;j<=14;j++){
    const k=(yi+j)*w+xi,h=zmap[k]
    if(![-65,-135,-205,-275,-345].includes(h))continue
    if([w,-w,w+1,w-1,-w+1,-w-1].some(a=>zmap[k+a]!==h))continue
    const score=Math.abs(j)+[w*2,-w*2].filter(a=>zmap[k+a]!==h).length*3
    if(score<best){where=j;best=score}
   }
   if(where!=null)y=y0+(yi+where)/r
  }
 }
 const l=X(x),m=Y(y)
 if(l<0||l>=w||m<0||m>=h)continue
 const samples=[]
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  const a=zmap[(m+i)*w+l+j];if(a>low&&a<105)samples.push(a)
 }
 if(samples.length<6)continue
 samples.sort((a,b)=>a-b)
 let z=(zmap[m*w+l]===low?samples[Math.floor(samples.length*.5)]:zmap[m*w+l])*.01
 if(z>top-1.98)continue
 const t=Math.round(Math.min(z,samples[Math.floor(samples.length*.26)]*.01)*100)*.01-.14
 fixed.push([x,y,top,width,+t.toFixed(2)])
}
// Sheet 01 plantation schedule. In the underpass, use the planted ground
// directly instead of sampling the bridge deck above it.
for(const [x,y,z,d,h,tree=1] of [
 [-190.65,119.18,.068,5.42,7.25,0],[-202.68,119.73,.068,5.33,6.58,0],
 [-190.88,111.67,.068,5.29,6.37,0],[-203.13,111.29,.068,4.91,6.95,0],
 [-190.69,103.61,.068,4.83,5.69,0],[-201.94,103.7,.068,5.24,6.4,0],
 [-197.86,96.03,.068,5.58,6.62,0],[-202.46,92.78,.068,4.65,5.87,0],
 [-225.79,105.22,.068,4.23,5.69,0],[-221.12,96.52,.068,4.26,6.03,0],
 [368.5,-32.15,-3.13,4.15,6.47],[380.8,-22.1,-3.13,4.7,6.77],[378.1,-33.44,-3.13,4.3,5.86],
 [359.2,-79.85,-3.13,4.87,6.75],[362.16,-81.49,-3.13,3.21,3.92,0],
 [373.05,-81.48,-3.13,4.86,6.52],[371.25,-83.97,-3.13,3.55,4.8,0],
 [357.45,-92.46,-3.13,4.36,6.92],[360.25,-91.26,-3.13,3.24,4.26,0],
 [382.31,-94.69,-3.13,4.45,6.9],[382.76,-97.48,-3.13,3.2,3.84,0],
 [350.18,-121.75,-3.18,5.43,7.35],[364.7,-121.16,-3.13,4.9,6.39],[368.5,-119.14,-3.13,3.88,4.12,0],
 [382.11,-118.21,-3.18,5.5,7.25],[403.95,-121.68,.24,4.9,7.38],[414.14,-122.41,.24,4.6,6.86],
 [424.33,-122.86,.24,5.5,7.42],[434.31,-123.32,.24,4.93,6.36],
 [326.94,-126.13,-.03,4.82,7.47],[317.57,-127.24,-.03,4.27,7.06],
 [339.86,-130.76,-2.72,3.74,4.29,0],[392.5,-129,-2.05,3.68,4.73,0]
]){
 // Seat these palms in the newly graded bed, retaining their crown heights.
 const foot=x>401&&x<437&&y< -121&&y> -125?zmap[Y(y)*w+X(x)]*.01:z
 fixed.push([x,y,+(z+h).toFixed(2),d,+(foot-.155).toFixed(3),tree])
}
const historic=JSON.parse(get('oldtown-walk.json'))
fixed.push(...historic[3])
trees.splice(0,trees.length,...fixed)
fs.writeFileSync(root+'roots.json',JSON.stringify(trees))
const grid=new Int16Array(N),paper=new Uint8Array(N*3)
for(let k=0;k<N;k++){
 const z=zmap[k],H=high[k],ok=stage[k]===3
 grid[k]=ok?z:low
 let col=H<=-400?[49,99,106]:ok?[240,223,189]:stage[k]===2?[166,137,110]:H>200?[56,68,67]:[121,125,105]
 paper.set(col,k*3)
}
await riverwalk(grid,paper,dump,dst,historic,P,trees)
fs.writeFileSync(root+'ground.raw',Buffer.from(grid.buffer))
if(process.argv.includes('--audit'))fs.writeFileSync(root+'elevations.raw',Buffer.from(zmap.buffer))

await sharp(paper,{raw:{width:w,height:h,channels:3}}).flip().resize(1104).png().toFile(root+'survey.png')
await sharp(shadow,{raw:{width:w,height:h,channels:1}}).blur(.77).resize(3312).webp({quality:90}).toFile(dst+'shade.webp')
if(process.argv.includes('--map'))process.exit(0)
// Keep the district shell and permanent large faces in one request. The
// original survey for each dense area is streamed in 64 m bundles. Within
// a bundle split expensive batches again for tighter frustum tests.
const tiles=new Map(),rows=[],coarse=[],manifest=[]
const cellId=(x,y,t)=>x*10000+y*10+t
function addCell(cell){
 const {ox,oy,tag,src}=cell
 if((tag===0&&ox%16!==0)||src.length<=(tag===7?13000:23000)||![0,2,4,5,7].includes(tag)){rows.push(cell);return}
 const sub=new Map()
 for(const i of src){
  const x=ox+((P[i+1]+P[i+4]+P[i+7])/3>=ox?16:-16)
  const y=oy+((P[i+2]+P[i+5]+P[i+8])/3>=oy?16:-16)
  const id=cellId(x,y,tag)
  if(!sub.has(id))sub.set(id,{ox:x,oy:y,tag,src:[],tileX:ox,tileY:oy})
  sub.get(id).src.push(i)
 }
 rows.push(...sub.values())
}
for(const cell of cells.values())addCell(cell)
function encode(ox,oy,tag,step,pos,ix,out){
 if(!ix.length)return
 const [remap,n]=enc.reorderMesh(ix,true,true),v=new Int16Array(4*n)
 for(let i=0;i<remap.length;i++)if(remap[i]<n)for(let j=0;j<4;j++)v[4*remap[i]+j]=pos[4*i+j]
 const verts=enc.encodeVertexBuffer(new Uint8Array(v.buffer),n,8),index=enc.encodeIndexBuffer(new Uint8Array(ix.buffer),ix.length,4)
 out.push({batch:[ox,oy,tag,step,n,ix.length,verts.length,index.length],verts,index})
}
function output(name,list,extra){
 if(!list.length)return
 dump(name,list.flatMap(x=>[x.verts,x.index]),{batches:list.map(x=>x.batch),...extra})
}
fs.mkdirSync(dst+'blocks',{recursive:true})
const cover=woodScreens(P,rows)
dump('lattice',[cover.bytes],{width:cover.meta.width,height:cover.meta.height})
for(const {ox,oy,tag,src,tileX=ox,tileY=oy} of rows){
  const ids=new Map(),pos=[],order=[]
  let step=tag===2?500:200
  for(const i of src)for(let j=i+1;j<=i+7;j+=3)if(Math.abs(P[j]-ox)*step>32760||Math.abs(P[j+1]-oy)*step>32760)step=Math.min(step,Math.floor(32760/Math.max(Math.abs(P[j]-ox),Math.abs(P[j+1]-oy))))
  function vertex(j,m){
   const x=Math.round((P[j]-ox)*step),y=Math.round((P[j+1]-oy)*step),z=Math.round(P[j+2]*500)
   const key=((x+32768)*65536+y+32768)*65536+z
   const set=ids.get(m)||new Map()
   if(!ids.has(m))ids.set(m,set)
   if(!set.has(key)){set.set(key,pos.length/4);pos.push(x,y,z,m)}
   return set.get(key)
  }
  for(const i of src){
   const a=vertex(i+1,P[i]),b=vertex(i+4,P[i]),c=vertex(i+7,P[i])
   if(a!==b&&b!==c&&c!==a)order.push(a,b,c)
  }
  if(!order.length)continue
  let ix=Uint32Array.from(order)
  const near=tag===8||tag===2||(tag===7&&ix.length>3650)||(tag===4&&ix.length>4500)||(tag===0&&ox%16===0&&ix.length>11400)
  if(!near){encode(ox,oy,tag,step,pos,ix,coarse);continue}
  const key=cellId(tileX,tileY,0)
  if(!tiles.has(key))tiles.set(key,{x:tileX,y:tileY,list:[],bounds:[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]})
  const {list,bounds}=tiles.get(key)
  // Encoding optimises index order in place. Retain the survey ids below.
  encode(ox,oy,tag,step,pos,ix.slice(),list)
  const vertices=new Float32Array(pos.length/4*3)
  for(let j=0;j<vertices.length/3;j++){
   const x=pos[4*j]/step,y=pos[4*j+1]/step,z=pos[4*j+2]/500
   vertices[j*3]=x;vertices[j*3+1]=y;vertices[j*3+2]=z
   bounds[0]=Math.min(bounds[0],x+ox);bounds[1]=Math.min(bounds[1],y+oy);bounds[2]=Math.min(bounds[2],z)
   bounds[3]=Math.max(bounds[3],x+ox);bounds[4]=Math.max(bounds[4],y+oy);bounds[5]=Math.max(bounds[5],z)
  }
   // Slender transoms and beading. The complete pane and reveal remain
   // in the base mesh. Dropping the coating never opens a viewing hole.
   if(tag===8)continue
   if(tag===2){
    ix=cover.sheet(ox,oy,step,pos)
   }else if(tag===7){
    // Lock the perimeter, preserve the silhouette and avoid fully removing
    // individual pieces. The high resolution group returns before approach.
    const dense=ix
    ix=simp.simplify(dense,vertices,3,Math.floor(dense.length*.12/3)*3,.087,['ErrorAbsolute','LockBorder','Permissive'])[0]
    if(!ix.length)ix=dense
   }else{
    // Keep silhouettes, tile edges and all architectural openings fixed.
    // Reduce disconnected ornaments only at city-view distance.
    const target=Math.floor(ix.length*.085/3)*3
    ix=simp.simplify(ix,vertices,3,target,.23,['ErrorAbsolute','Prune','LockBorder'])[0]
   }
   encode(ox,oy,tag,step,pos,ix,coarse)
}
let detailCount=0
for(const {x,y,bounds,list} of tiles.values()){
 output('blocks/'+x+'_'+y,list,{})
 detailCount+=list.reduce((sum,k)=>sum+k.batch[5]/3,0)
 manifest.push([x,y,...bounds.map(n=>+n.toFixed(2))])
}
if(coarse.length){
 console.log('coarse',coarse.length,coarse.reduce((sum,k)=>sum+k.batch[5]/3,0),'triangles','in',tiles.size,'blocks of',detailCount,'triangles')
 output('horizon',coarse,{palette,trees,blocks:manifest,screen:cover.meta})
}
