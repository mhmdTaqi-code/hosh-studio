// The street model and the mall overlap once both are in the mall's frame.
// Indoors, leave out street planting, benches and water that would stand on
// the mall floor. The street itself keeps every piece.
import * as T from 'three'
import {shift,north,front} from './seam.js?v=105'
const loose=new Set(['site','water','gardens','traffic','vehicle'])
function outline(group,level){
 const tris=[]
 for(const o of group.children){
  if(o.name!=='Continuous soffit / RVT 0'+level)continue
  const p=o.geometry.attributes.position,ix=o.geometry.index.array
  for(let j=0;j<ix.length;j+=3){
   const t=[0,1,2].flatMap(k=>[p.getX(ix[j+k]),p.getY(ix[j+k])])
   if(Math.abs((t[2]-t[0])*(t[5]-t[1])-(t[4]-t[0])*(t[3]-t[1]))>.01)tris.push(t)
  }
 }
 // Coarse buckets keep the test cheap for thousands of leaves.
 const cells=new Map()
 for(const t of tris){
  const x0=Math.floor(Math.min(t[0],t[2],t[4])/8),x1=Math.floor(Math.max(t[0],t[2],t[4])/8)
  for(let i=x0;i<=x1;i++){if(!cells.has(i))cells.set(i,[]);cells.get(i).push(t)}
 }
 return (x,y)=>{
  for(const t of cells.get(Math.floor(x/8))||[]){
   const a=(t[2]-t[0])*(y-t[1])-(t[3]-t[1])*(x-t[0])
   const b=(t[4]-t[2])*(y-t[3])-(t[5]-t[3])*(x-t[2])
   const c=(t[0]-t[4])*(y-t[5])-(t[1]-t[5])*(x-t[4])
   if(a>=0&&b>=0&&c>=0||a<=0&&b<=0&&c<=0)return true
  }
  return false
 }
}
export function keepOutdoors(street,mall){
 if(street.userData.sorted)return
 street.userData.sorted=true
 const floors=[0,1,2].map(l=>outline(mall,l)),v=new T.Vector3(),M=new T.Matrix4()
 const within=()=>{
  if(v.y>north){
   // The plaza in front of the doors is the street's own ground.
   if(v.x>front.west&&v.y>(v.x<front.east?front.hall:front.rest))return false
   v.add(shift)
  }
  return v.z<15.1&&floors[v.z<5.1?0:v.z<10.1?1:2](v.x,v.y)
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
    if(within())skip[i]=1,some=true
   }
   if(some)o.userData.skipIndoors=skip
   continue
  }
  const g=o.geometry,p=g.attributes.position,all=o.userData.faces||g.index?.array
  if(!all)continue
  const ix=all.slice();let some=false
  for(let j=0;j<ix.length;j+=3){
   v.set(0,0,0);for(let k=0;k<3;k++){v.x+=p.getX(ix[j+k])/3;v.y+=p.getY(ix[j+k])/3;v.z+=p.getZ(ix[j+k])/3}
   v.applyMatrix4(o.matrix)
   // Paving below the finished floor is hidden already.
   if(v.z>.73&&within())ix[j+1]=ix[j+2]=ix[j],some=true
  }
  if(!some)continue
  const kept=new T.BufferGeometry()
  for(const [k,a] of Object.entries(g.attributes))kept.setAttribute(k,a)
  kept.setIndex(new T.BufferAttribute(ix,1));kept.userData={...g.userData}
  kept.boundingBox=g.boundingBox;kept.boundingSphere=g.boundingSphere
  o.userData.outdoors=g;o.userData.indoors=kept
 }
}
