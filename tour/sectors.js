// Batches stay intact. Only compact their GPU index / transform streams, retaining
// a conservative guard band around the camera. Vertices and materials stay full size.
import * as T from 'three'
import {streetMoved} from './seam.js?v=105'
import {EARLY,pocket} from './early.js?v=105'
import {unseen} from './unseen.js?v=105'
const masks=new Map(),N=1024,angle=N/(Math.PI*2)
async function grid(name){
 const r=await fetch('./passages/'+name+'.cut?v=8')
 if(!r.ok)return null
 const b=await r.blob(),hint=new Uint8Array(await b.slice(0,2).arrayBuffer())
 const buf=hint[0]===31?await new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():await b.arrayBuffer()
 const [x,y,w,h,res,z]=new Float32Array(buf,0,6)
 return {x,y,w,h,res,z,bits:new Uint8Array(buf,24)}
}
const dx=new Float32Array(N),dy=dx.slice()
for(let i=0;i<N;i++){
 dx[i]=Math.cos(i/angle)*.64;dy[i]=Math.sin(i/angle)*.64
}
const clamp=(a,lo,hi)=>Math.max(lo,Math.min(hi,a))
function horizon(map,eye,z,rays){
 if(!map||eye.z-z<.72||eye.z-z>2.33)return false
 const {x,y,w,h,res,bits}=map
 const x0=(eye.x-x)*res+.5,y0=(eye.y-y)*res+.5
 if(x0<0||y0<0||x0>=w||y0>=h)return false
 const limit=res*48/.64
 let blocked=0
 for(let i=0;i<N;i++){
  const u=dx[i],v=dy[i]
  let X=x0+u*4,Y=y0+v*4
  rays[i]=1e4
  for(let j=5;j<limit;j++){
   X+=u;Y+=v
   if(X<0||Y<0||X>=w||Y>=h)break
   const k=(X|0)+w*(Y|0)
   if(bits[k>>>3]&(1<<(k&7))){
    rays[i]=j*.64/res+.182;blocked++;break
   }
  }
 }
 return blocked>N*.052
}
// Legacy districts have no spatial index. Build conservative boxes from
// contiguous triangle spans, retaining the exact faces and their order.
function spans(g,indices){
 const vertices=g.attributes.position
 const out=[]
 for(let start=0;start<indices.length;start+=384){
  let x=Infinity,y=x,z=x,X=-x,Y=-x,Z=-x
  const end=Math.min(start+384,indices.length)
  for(let j=start;j<end;j++){
   const i=indices[j],a=vertices.getX(i),b=vertices.getY(i),c=vertices.getZ(i)
   x=Math.min(x,a);X=Math.max(X,a)
   y=Math.min(y,b);Y=Math.max(Y,b)
   z=Math.min(z,c);Z=Math.max(Z,c)
  }
  out.push(start,end-start,x*100,y*100,z*100,X*100,Y*100,Z*100)
 }
 return out
}
// Some pieces lose triangles after loading (a doorway cut through a wall, rooms that give
// way to others). Their table of boxes then points at the wrong triangles: measure anew.
function listed(g,src){
 const c=g.userData.cells
 if(!c||!src)return null
 let end=0
 for(let i=0;i<c.length;i+=8){if(c[i]!==end)return spans(g,src);end+=c[i+1]}
 return end===src.length?c:spans(g,src)
}
// A mesh can be measured again after its list has been compacted for some view (the
// street pieces are, once they get an indoor version). Always start from the full
// list, or whatever was out of sight at that moment would be gone for good.
const entire=new WeakMap()
function prepare(o){
 const g=o.geometry,inst=o.isInstancedMesh
 const full=inst?null:entire.get(g)||g.index?.array
 const layout=(inst?null:listed(g,full))||(full?.length>4608&&!o.material.transparent?spans(g,full):null)
 if(inst&&(o.instanceColor||Object.values(g.attributes).some(a=>a.isInstancedBufferAttribute)))return
 const count=inst?o.count:(layout?layout.length/8:0)
 if(count<2||!g.boundingBox||!g.index)return
 const M=new T.Matrix4(),B=new T.Box3(),s=new Float32Array(count*6)
 // Group offsets are applied when testing, so record boxes in model space.
 o.updateMatrix()
 if(inst&&!o.boundingSphere)o.computeBoundingSphere()
 for(let i=0;i<count;i++){
  if(inst){
   o.getMatrixAt(i,M);M.premultiply(o.matrix)
   B.copy(g.boundingBox).applyMatrix4(M)
  }else{
   B.min.fromArray(layout,i*8+2).multiplyScalar(.01)
   B.max.fromArray(layout,i*8+5).multiplyScalar(.01)
   B.applyMatrix4(o.matrix)
  }
  const a=B.min,b=B.max,k=i*6
  s[k]=(a.x+b.x)/2;s[k+1]=(a.y+b.y)/2;s[k+2]=(a.z+b.z)/2
  s[k+3]=(b.x-a.x)/2+.018;s[k+4]=(b.y-a.y)/2+.018;s[k+5]=(b.z-a.z)/2+.018
 }
 const src=inst?o.instanceMatrix.array.slice():full
 if(!inst)entire.set(g,src)
 // The buffers below are compacted for each view, so keep the full set at hand.
 if(inst)o.userData.placed=src
 else if(!o.userData.indoors)o.userData.faces=src
 if(!inst){g.setIndex(new T.BufferAttribute(src.slice(),1));g.setDrawRange(0,Infinity)}
 const attr=(inst?o.instanceMatrix:g.index).setUsage(T.DynamicDrawUsage)
 const flags=new Uint8Array(count).fill(1)
 const tris=g.index.count/3*(inst?count:1)
 let visible=tris,kept=count,dst=inst?src.length:full.length
 // Neighbouring boxes are asked about together: eight of them, eight of those, up to the whole piece.
 const order=nearby(s,count),want=new Uint8Array(count),tiers=[]
 for(let span=8;;span*=8){
  const n=Math.ceil(count/span),sums=new Float32Array(n*6)
  for(let b=0;b<n;b++)for(let j=0;j<3;j++){
   let lo=1e9,hi=-1e9
   for(let q=b*span,to=Math.min(count,q+span);q<to;q++){const k=order[q]*6+j;lo=Math.min(lo,s[k]-s[k+3]);hi=Math.max(hi,s[k]+s[k+3])}
   sums[b*6+j]=(lo+hi)/2;sums[b*6+j+3]=(hi-lo)/2+.001
  }
  tiers.push({span,n,sums,dark:new Uint8Array(n)})
  if(n===1)break
 }
 const top=tiers.length-1
 const weight=i=>inst?16:layout[i*8+1]
 const put=(start,end)=>{attr.array.set(src.subarray(start,end),dst);dst+=end-start}
 // What was hidden is asked about every time. What is shown may wait for a full round.
 function crop(test,full=true){
  if(!test(tiers[top].sums,0)){
   if(kept){flags.fill(0);for(const t of tiers)t.dark.fill(1);kept=0;dst=0;if(inst)o.count=0;else g.setDrawRange(0,0)}
   return visible=0
  }
  const skip=o.userData.hiSkip
  let shows=0,hides=0
  want.set(flags)
  const ask=(l,b)=>{
   const t=tiers[l],was=t.dark[b]
   if((was||full)&&l<top&&!test(t.sums,b*6)){
    if(!was)for(let q=b*t.span,to=Math.min(count,q+t.span);q<to;q++){const i=order[q];if(flags[i]){want[i]=0;hides+=weight(i)}}
    return
   }
   if(l){for(let k=b*8,to=Math.min(tiers[l-1].n,k+8);k<to;k++)ask(l-1,k);return}
   for(let q=b*8,to=Math.min(count,q+8);q<to;q++){
    const i=order[q]
    if(flags[i]&&!full)continue
    const on=skip?.[i]?0:+test(s,i*6)
    if(on===flags[i])continue
    want[i]=on
    if(on)shows++;else hides+=weight(i)
   }
  }
  ask(top,0)
  // Sending the list again costs more than drawing a few pieces nobody sees.
  const sweep=hides*12>dst||hides>15000
  if(!shows&&!sweep)return visible
  const sent=dst
  if(shows&&!sweep&&!o.material.transparent){
   // Only the newcomers travel to the graphics card.
   for(let i=0;i<count;i++)if(want[i]>flags[i]){
    flags[i]=1;kept++
    if(inst)put(i*16,i*16+16);else put(layout[i*8],layout[i*8]+layout[i*8+1])
   }
   attr.addUpdateRange(sent,dst-sent)
  }else{
   kept=0;dst=0
   for(let i=0;i<count;){
    if(!(flags[i]=want[i])){i++;continue}
    const first=i
    while(++i<count&&(flags[i]=want[i])){}
    kept+=i-first
    if(inst)put(first*16,i*16);else put(layout[first*8],layout[(i-1)*8]+layout[(i-1)*8+1])
   }
   attr.clearUpdateRanges();attr.addUpdateRange(0,dst)
  }
  const low=tiers[0].dark
  low.fill(1)
  for(let q=0;q<count;q++)if(flags[order[q]])low[q>>3]=0
  for(let l=1;l<=top;l++){const d=tiers[l].dark.fill(1),e=tiers[l-1].dark;for(let k=0;k<e.length;k++)if(!e[k])d[k>>3]=0}
  if(inst)o.count=kept
  else g.setDrawRange(0,dst)
  if(dst>0)attr.needsUpdate=true
  return visible=inst?kept*g.index.count/3:dst/3
 }
 return {tris,crop}
}
// The boxes in an order that keeps neighbours together.
function nearby(s,n){
 const order=Uint32Array.from({length:n},(_,i)=>i)
 if(n<12)return order
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9]
 for(let i=0;i<n;i++)for(let j=0;j<3;j++){const v=s[i*6+j];lo[j]=Math.min(lo[j],v);hi[j]=Math.max(hi[j],v)}
 const size=Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2],.01),key=new Float64Array(n)
 for(let i=0;i<n;i++){
  const p=[0,1,2].map(j=>Math.min(255,(s[i*6+j]-lo[j])/size*256|0))
  let v=0
  for(let bit=7;bit>=0;bit--)v=v*8+(p[0]>>bit&1)*4+(p[1]>>bit&1)*2+(p[2]>>bit&1)
  key[i]=v
 }
 return order.sort((a,b)=>key[a]-key[b])
}
// Glass can take the place of a solid finish indoors, so ask the material each time.
// Street pieces that slide to meet the mall do so in their own shaders.
// Small things hide too little behind them to be worth drawing twice.
const extent=new T.Vector3(),wide=new WeakMap()
function broad(o){
 const g=o.geometry
 let w=wide.get(g)
 if(w===undefined){if(!g.boundingBox)g.computeBoundingBox();wide.set(g,w=g.boundingBox.getSize(extent).length())}
 return w>(o.isInstancedMesh?1.4:5)
}
function show(o,on){
 if(on)o.layers.enable(0);else o.layers.disable(0)
 if(on&&o.userData.solid&&broad(o)&&!o.material.transparent&&!(o.userData.shifts&&streetMoved()))o.layers.enable(EARLY);else o.layers.disable(EARLY)
}
export function sectors(cam,gpu,groups,refresh,stats=false,depot=null,model=false){
 const whole=new WeakMap(),box=new T.Box3()
 const records=new WeakMap(),position=new T.Vector3(),rot=new T.Quaternion()
 const frustum=new T.Frustum(),clip=new T.Matrix4(),rays=new Float32Array(N)
 const field=frustum.planes,edges=new Float64Array(42),eye=cam.position,FAR=cam.far
 let changed=true,shadow=false,mask=null,level=0,name='',look=0,ppm=1
 let h=false,traced=null,tracedAt=0
 const spot=new T.Vector3()
 const sight=model||pocket||new URLSearchParams(location.search).has("nohide")?null:unseen(gpu,cam,()=>{news=true})
 let news=false,seeing=0,round=0,asked=0
 const invalidate=()=>{changed=true;sight?.forget()}
 let label=null
 if(stats){
  label=document.createElement('output')
  label.style.cssText='position:fixed;left:12px;top:23%;font:11px monospace;background:#15241ddc;color:#fff;padding:8px;white-space:pre;z-index:9;pointer-events:none;direction:ltr'
  document.body.appendChild(label)
 }
 function zone(key,z){
  name=key;level=z;changed=true;mask=null;sight?.forget()
  if(!/^(clinic|gallery)[012]$/.test(key))return
  if(!masks.has(key))masks.set(key,grid(key).catch(()=>null))
  masks.get(key).then(m=>{if(name===key&&m){mask=m;changed=true;refresh()}})
 }
 let caster=false,offset=null,city=false
 // From the plaza the building hides the town behind it: its west and east
 // wings are solid to 13.5 m, and between them only the garden shows through.
 const front={y:197,top:13.5,west:66,east:318,hall:[151,205],garden:60}
 function behind(X,Y,Z,rx,ry,rz){
  const far=Y+ry
  if(far>188)return false
  const y=name==='square'&&eye.y>198.5?front.y:190,run=eye.y-y,k=run/(eye.y-far),k2=run/(eye.y-Y+ry)
  const a=X-rx-eye.x,b=X+rx-eye.x
  const lo=eye.x+Math.min(a*k,a*k2),hi=eye.x+Math.max(b*k,b*k2)
  if(lo<front.west||hi>front.east)return false
  // The line to its top passes the front below the parapet.
  if(eye.z+Math.max(0,Z+rz-eye.z)*k>front.top)return false
  if(y===front.y&&(hi<front.hall[0]||lo>front.hall[1]))return true
  // Through the hall the town shows only in the tall garden window at its far end.
  if(far>front.garden)return false
  const m=name==='square',wy=m?153:163,w0=m?132:158,w1=m?179:204,q=(eye.y-wy)/(eye.y-far),q2=(eye.y-wy)/(eye.y-Y+ry)
  return eye.x+Math.max(b*q,b*q2)<w0||eye.x+Math.min(a*q,a*q2)>w1
 }
 function test(s,k){
  if(update.open||model&&caster)return true
  let X=s[k],Y=s[k+1],Z=s[k+2],rx=s[k+3],ry=s[k+4],rz=s[k+5]
  if(offset){
   const {x,y,z,from}=offset
   if(Y-ry>from){X+=x;Y+=y;Z+=z}
   else if(Y+ry>from){X+=x/2;Y+=y/2;rx+=Math.abs(x)/2;ry+=Math.abs(y)/2;rz+=Math.abs(z)}
  }
  const a=X-eye.x,b=Y-eye.y,c=Z-eye.z
  const d2=a*a+b*b+c*c
  if(d2<48)return true
  if(caster){
   // Potential shadow contributors on all sides must stay for the sun pass.
   const r=look+Math.max(0,c+rz)*1.08
   if(Math.abs(a)<r+rx&&Math.abs(b)<r+ry&&c+rz>-look)return true
  }
  if(city&&behind(X,Y,Z,rx,ry,rz))return false
  const dist=Math.sqrt(d2)
  if(dist>(model?cam.far:FAR)+2+rx+ry+rz)return false
  const band=1.515+.107*(dist+rx+ry+rz)
  for(let j=0;j<42;j+=7)if(edges[j]*X+edges[j+1]*Y+edges[j+2]*Z+edges[j+3]+edges[j+4]*rx+edges[j+5]*ry+edges[j+6]*rz<-band)return false
  // Reject details narrower than half a pixel even at their nearest corner.
  const radius=Math.sqrt(rx*rx+ry*ry+rz*rz)
  if(dist>67&&2*radius*ppm<(dist-radius)*.49)return false
  if(seeing&&sight.hidden(X,Y,Z,rx,ry,rz))return false
  if(!h)return true
  const d=Math.sqrt(a*a+b*b),r=Math.sqrt(rx*rx+ry*ry)+.6,near=d-r
  if(near<5)return true
  const maxDist=Math.min(near-.41,
    near*(eye.z-level-.51)/Math.max(.01,-c+rz),
    near*(level+2.783-eye.z)/Math.max(.01,c+rz))
  if(maxDist<1.2)return true
  const center=Math.atan2(b,a)*angle,side=Math.asin(clamp(r/d,0,1))*angle+1.6
  const end=Math.ceil(center+side)
  for(let j=Math.floor(center-side);j<=end;j+=1){
   const distance=rays[j&(N-1)]
   if(distance>=maxDist||distance<1.04)return true
  }
  return false
 }
 function covered([X,Y,Z,rx,ry,rz]){
  if(offset){
   const {x,y,z,from}=offset
   if(Y-ry>from){X+=x;Y+=y;Z+=z}
   else if(Y+ry>from){X+=x/2;Y+=y/2;rx+=Math.abs(x)/2;ry+=Math.abs(y)/2;rz+=Math.abs(z)}
  }
  return sight.hidden(X,Y,Z,rx,ry,rz)
 }
 function update(){
  const sun=gpu.shadowMap.needsUpdate
  const now=performance.now()
  if(!sun&&!shadow&&!changed&&!(news&&now-asked>110)&&Math.abs(rot.dot(cam.quaternion))>(seeing?.99998:.99898)&&position.distanceToSquared(eye)<(seeing?.0196:h?.185:1.627)&&cam.zoom===zoom)return
  depot?.tick(cam,changed)
  const pressing=changed||shadow
  changed=news=false;shadow=sun;zoom=cam.zoom;rot.copy(cam.quaternion);position.copy(eye)
  asked=now
  const start=now,all=sun||pressing||!sight||update.open||update.bare
  round++
  const proj=cam.projectionMatrix
  ppm=gpu.domElement.height*proj.elements[5]*.553
  frustum.setFromProjectionMatrix(clip.multiplyMatrices(proj,cam.matrixWorldInverse))
  // The sides of the view as plain numbers, the one behind the visitor first.
  for(let i=0;i<6;i++){
   const {normal:n,constant}=field[i?i-1:5],j=i*7
   edges[j]=n.x;edges[j+1]=n.y;edges[j+2]=n.z;edges[j+3]=constant
   edges[j+4]=Math.abs(n.x);edges[j+5]=Math.abs(n.y);edges[j+6]=Math.abs(n.z)
  }
  // What the walls hide around a spot does not depend on where one looks from it.
  if(!mask||mask!==traced||level!==tracedAt||spot.distanceToSquared(eye)>.14){
   h=horizon(mask,eye,level,rays);traced=mask;tracedAt=level;spot.copy(eye)
  }
  look=name==='square'?110:name.startsWith('gallery')?72:48
  seeing=update.bare?0:sight?.aim()||0
  let total=0,visible=0,leaves=0
  for(const g of groups.values()){
   if(!g.visible)continue
   offset=g.userData.offset||null
   city=!!g.userData.town&&eye.y>192&&(name==='square'||name==='gallery0')
   for(const o of g.children){
    if(!o.visible||!o.isMesh)continue
    const key=o.userData.indoors?o.geometry:o
    if(!records.has(key))records.set(key,prepare(o))
    const p=records.get(key)
    if(p){
     caster=sun&&o.castShadow
     const n=p.crop(test,all||(leaves+round)%5===0)
     // Nothing left of it: spare the driver an empty call.
     show(o,n>0)
     total+=p.tris;visible+=n
     leaves++
     continue
    }
    const b=o.isInstancedMesh?o.boundingBox:o.geometry.boundingBox
    if(!model&&b&&o.matrixAutoUpdate===false){
     // Too small to be split up, yet still hidden behind the building as a whole.
     if(!whole.has(b)){
      const w=box.copy(b).applyMatrix4(o.matrix),u=w.min,v=w.max
      whole.set(b,[(u.x+v.x)/2,(u.y+v.y)/2,(u.z+v.z)/2,(v.x-u.x)/2+.018,(v.y-u.y)/2+.018,(v.z-u.z)/2+.018])
     }
     const w=whole.get(b)
     if(city&&behind(...w)||seeing&&!(sun&&o.castShadow)&&covered(w))show(o,false);else show(o,true)
    }
    if(label){
     const n=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)
     total+=n
     if(!o.frustumCulled||frustum.intersectsObject(o))visible+=n
    }
   }
  }
  if(label)label.textContent=(visible/1e6).toFixed(2)+' / '+(total/1e6).toFixed(2)+' M  '+leaves+' groups\n'+(performance.now()-start).toFixed(1)+'ms'+(h?' inside':'')+(sun?' + shadow':'')+'  '+gpu.info.render.calls+' calls'
 }
 let zoom=0
 // Measure a mesh ahead of its first appearance.
 function prime(o,g=o.geometry){
  const key=o.userData.indoors?g:o
  if(records.has(key)||o.userData.indoors&&g!==o.geometry)return
  let p=o;while(p&&![...groups.values()].includes(p))p=p.parent
  if(p&&o.parent===p)records.set(key,prepare(o))
 }
 return {again(){changed=true},views:()=>sight?.dump?.(),zone,invalidate,update,prime,look:sight?.look,shift:v=>sight?.shift(v),stir:()=>sight?.only()}
}
