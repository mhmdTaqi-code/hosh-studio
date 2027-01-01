// The street model and the mall overlap once both are in the mall's frame.
// Indoors, leave out street planting, benches and water that would stand on
// the mall floor. The street itself keeps every piece.
import * as T from 'three'
import {shift,north,front} from './seam.js?v=105'
const loose=new Set(['site','water','gardens','traffic','vehicle'])
// The finished floor of the ground level: anything lower is under it already.
const ground=.727
function outline(group,level){
 const tris=[]
 for(const o of group.children){
  if(o.name!=='Continuous soffit / RVT 0'+level)continue
  const p=o.geometry.attributes.position,ix=o.geometry.index.array
  for(let j=0;j<ix.length;j+=3){
   const t=[0,1,2].flatMap(k=>[p.getX(ix[j+k]),p.getY(ix[j+k])])
   const turn=(t[2]-t[0])*(t[5]-t[1])-(t[4]-t[0])*(t[3]-t[1])
   if(Math.abs(turn)>.01)tris.push(turn>0?t:[t[0],t[1],t[4],t[5],t[2],t[3]])
  }
 }
 // Coarse buckets keep the test cheap for thousands of leaves.
 const cells=new Map()
 for(const t of tris){
  const x0=Math.floor(Math.min(t[0],t[2],t[4])/8),x1=Math.floor(Math.max(t[0],t[2],t[4])/8)
  for(let i=x0;i<=x1;i++){if(!cells.has(i))cells.set(i,[]);cells.get(i).push(t)}
 }
 return {
  has(x,y){
   for(const t of cells.get(Math.floor(x/8))||[]){
    const a=(t[2]-t[0])*(y-t[1])-(t[3]-t[1])*(x-t[0])
    const b=(t[4]-t[2])*(y-t[3])-(t[5]-t[3])*(x-t[2])
    const c=(t[0]-t[4])*(y-t[5])-(t[1]-t[5])*(x-t[4])
    if(a>=0&&b>=0&&c>=0)return true
   }
   return false
  },
  near(P){
   let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9
   for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}
   const found=new Set()
   for(let i=Math.floor(x0/8);i<=Math.floor(x1/8);i++)for(const t of cells.get(i)||[])
    if(Math.max(t[0],t[2],t[4])>x0&&Math.min(t[0],t[2],t[4])<x1&&Math.max(t[1],t[3],t[5])>y0&&Math.min(t[1],t[3],t[5])<y1)found.add(t)
   return found
  }
 }
}
// What is left of a polygon outside one triangle of the outline (seen from above).
// A corner is [x, y, and its share of the three corners it came from].
function outside(P,t){
 const rest=[]
 let inner=P
 for(let k=0;k<6;k+=2){
  const ax=t[k],ay=t[k+1],ex=t[(k+2)%6]-ax,ey=t[(k+3)%6]-ay,side=p=>ex*(p[1]-ay)-ey*(p[0]-ax)
  const a=[],b=[]
  let p=inner[inner.length-1],u=side(p)
  for(const q of inner){
   const v=side(q)
   if((u<0)!==(v<0)){const r=u/(u-v),m=p.map((c,i)=>c+(q[i]-c)*r);a.push(m);b.push(m)}
   if(v<0)b.push(q);else a.push(q)
   p=q;u=v
  }
  if(b.length>2)rest.push(b)
  inner=a
  if(inner.length<3)return [P]
 }
 // Two that only share an edge leave each other whole.
 let size=0
 for(const p of inner)for(const q of inner)size=Math.max(size,Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1]))
 return size<.002?[P]:rest
}
export function keepOutdoors(street,mall){
 if(street.userData.sorted)return
 street.userData.sorted=true
 const floors=[0,1,2].map(l=>outline(mall,l)),v=new T.Vector3(),M=new T.Matrix4()
 // The floor plan that holds a point, or nothing for the street's own ground.
 const plan=()=>{
  if(v.y>north){
   // The plaza in front of the doors is the street's own ground.
   if(v.x>front.west&&v.y>(v.x<front.east?front.hall:front.rest))return null
   v.add(shift)
  }
  return v.z<15.1?floors[v.z<5.1?0:v.z<10.1?1:2]:null
 }
 for(const o of street.children){
  if(!loose.has(o.userData.role))continue
  o.updateMatrix()
  if(o.isInstancedMesh){
   // The culling pass may already have compacted the matrices: read them first.
   const n=o.userData.placed?.length/16||o.instanceMatrix.count,A=o.userData.placed||o.instanceMatrix.array
   const skip=new Uint8Array(n);let some=false
   for(let i=0;i<n;i++){
    v.setFromMatrixPosition(M.fromArray(A,i*16)).applyMatrix4(o.matrix)
    if(plan()?.has(v.x,v.y))skip[i]=1,some=true
   }
   if(some)o.userData.skipIndoors=skip
   continue
  }
  const g=o.geometry,all=o.userData.faces||g.index?.array
  if(!all)continue
  const p=g.attributes.position,base=p.count,out=[],extra=[],corner=[0,1,2].map(()=>new T.Vector3())
  // Trim at the walls: a piece that crosses one keeps the part that stands outside.
  const trim=j=>{
   const ids=[all[j],all[j+1],all[j+2]]
   corner.forEach((c,k)=>c.fromBufferAttribute(p,ids[k]).applyMatrix4(o.matrix))
   v.copy(corner[0]).add(corner[1]).add(corner[2]).divideScalar(3)
   const moved=v.y>north,top=Math.max(corner[0].z,corner[1].z,corner[2].z)
   const floor=top>ground?plan():null
   if(!floor){out.push(...ids);return}
   const P=corner.map((c,k)=>[c.x+(moved?shift.x:0),c.y+(moved?shift.y:0),+(k===0),+(k===1),+(k===2)])
   let parts=[P]
   for(const t of floor.near(P))parts=parts.flatMap(q=>outside(q,t))
   if(parts.length===1&&parts[0]===P){
    // Upright pieces have no footprint to trim: ask where they stand.
    if(!floor.has(v.x,v.y))out.push(...ids)
    return
   }
   for(const q of parts){
    const at=q.map(c=>{
     const k=c[2]>.9999?0:c[3]>.9999?1:c[4]>.9999?2:-1
     if(k>=0)return ids[k]
     extra.push([ids,c]);return base+extra.length-1
    })
    for(let i=2;i<at.length;i++)out.push(at[0],at[i-1],at[i])
   }
  }
  const was=g.userData.cells,cells=was?[]:null
  let changed=false
  if(was)for(let n=0;n<was.length;n+=8){
   const start=out.length
   for(let j=was[n];j<was[n]+was[n+1];j+=3)trim(j)
   if(out.length>start)cells.push(start,out.length-start,...was.slice(n+2,n+8))
  }else for(let j=0;j<all.length;j+=3)trim(j)
  changed=extra.length>0||out.length!==all.length
  if(!changed)continue
  const kept=new T.BufferGeometry()
  for(const [k,a] of Object.entries(g.attributes)){
   if(!extra.length){kept.setAttribute(k,a);continue}
   const n=a.itemSize,buf=new a.array.constructor((base+extra.length)*n)
   buf.set(a.array.subarray(0,base*n))
   extra.forEach(([ids,c],i)=>{for(let e=0;e<n;e++)buf[(base+i)*n+e]=a.array[ids[0]*n+e]*c[2]+a.array[ids[1]*n+e]*c[3]+a.array[ids[2]*n+e]*c[4]})
   kept.setAttribute(k,new T.BufferAttribute(buf,n,a.normalized))
  }
  kept.setIndex(new T.BufferAttribute(new (base+extra.length>65535?Uint32Array:Uint16Array)(out),1))
  kept.userData={...g.userData};if(cells)kept.userData.cells=cells;else delete kept.userData.cells
  kept.boundingBox=g.boundingBox;kept.boundingSphere=g.boundingSphere
  o.userData.outdoors=g;o.userData.indoors=kept
 }
}
