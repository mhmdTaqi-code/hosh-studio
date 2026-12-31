import * as T from 'three'

// Clear only surveyed door reveals, before building the visibility index.
// Keep both the original vertex attributes and the per-sector index spans.
export function reveal(g,[x,y,a,w],z,h,depth){
 const c=Math.cos(a),s=Math.sin(a),r=w/2-.014
 const X=r*Math.abs(c)+depth*Math.abs(s),Y=r*Math.abs(s)+depth*Math.abs(c)
 const {min,max}=g.boundingBox
 if(min.x>x+X||max.x<x-X||min.y>y+Y||max.y<y-Y||max.z<z||min.z>z+h)return
 const attrs=Object.entries(g.attributes),pos=g.attributes.position.array,src=g.index.array
 const extra=[],out=[],base=pos.length/3
 function point(i){
  const u=pos[i*3]-x,v=pos[i*3+1]-y,t=pos[i*3+2]-z
  const along=c*u+s*v,across=-s*u+c*v
  return {i,d:[r-along,r+along,depth-across,depth+across,t-.002,h-t]}
 }
 function mix(p,q,k){
  const t=p.d[k]/(p.d[k]-q.d[k])
  const values=attrs.map(([,attr],j)=>{
   const {array,itemSize:n}=attr
   const at=(i,l)=>i<base?array[i*n+l]:extra[i-base][j][l]
   return Array.from({length:n},(_,l)=>at(p.i,l)*(1-t)+at(q.i,l)*t)
  })
  const i=base+extra.length
  extra.push(values)
  return {i,d:p.d.map((v,j)=>v+(q.d[j]-v)*t)}
 }
 function triangle(i,j,l){
  const A=i*3,B=j*3,C=l*3
  if(Math.min(pos[A],pos[B],pos[C])>x+X||Math.max(pos[A],pos[B],pos[C])<x-X||
   Math.min(pos[A+1],pos[B+1],pos[C+1])>y+Y||Math.max(pos[A+1],pos[B+1],pos[C+1])<y-Y||
   Math.min(pos[A+2],pos[B+2],pos[C+2])>z+h||Math.max(pos[A+2],pos[B+2],pos[C+2])<z-.003){
    out.push(i,j,l);return
  }
  let poly=[point(i),point(j),point(l)]
  if(poly[0].d.some((_,k)=>poly.every(v=>v.d[k]<=0))){out.push(i,j,l);return}
  for(let k=0;k<6&&poly.length>=3;k++){
   const inside=[],outside=[]
   let p=poly[poly.length-1]
   for(const q of poly){
    if((p.d[k]<0)!==(q.d[k]<0)){
     const v=mix(p,q,k)
     outside.push(v);inside.push(v)
    }
    if(q.d[k]<0)outside.push(q)
    else inside.push(q)
    p=q
   }
   for(let j=2;j<outside.length;j++)out.push(outside[0].i,outside[j-1].i,outside[j].i)
   poly=inside
  }
 }
 const cells=g.userData.cells||[0,src.length]
 for(let n=0;n<cells.length;n+=8){
  const start=cells[n],end=start+cells[n+1]
  cells[n]=out.length
  for(let i=start;i<end;i+=3)triangle(src[i],src[i+1],src[i+2])
  cells[n+1]=out.length-cells[n]
 }
 if(!extra.length&&out.length===src.length)return
 for(const [j,[name,attr]] of attrs.entries()){
  const {array,itemSize:n,normalized}=attr
  const buf=new array.constructor(array.length+extra.length*n)
  buf.set(array)
  extra.forEach((v,i)=>buf.set(v[j],array.length+i*n))
  g.setAttribute(name,new T.BufferAttribute(buf,n,normalized))
 }
 g.setIndex(out)
}
export function clearReveals(group,id,[hospital,gallery,tower]){
 for(const o of group.children){
  const {level:n,role}=o.userData
  const cut=(list,ids,z,h,depth=.29)=>{
   for(const d of list||[])if(ids.includes(d[6]))reveal(o.geometry,d,z,h,depth)
  }
  if(id==='H/shell'){
   if(o.name==='Outpatient / Soft corner'){
    // The diagonal end of the exterior skin ran through both internal
    // cross passages at x=-43.96. Leave the Revit jambs and lintels intact.
    reveal(o.geometry,[-43.96,104.99,Math.PI/2,4.20],-.08,9.86,.185)
    cut(hospital[0],[1010722,1010723],0,2.043)
   }
   if(o.name==='Inpatient block / Torsion'){
    // The two volumes share an internal circulation spine. Keep the actual
    // Revit partitions, doorways and soffit instead of a diagonal exterior skin.
    reveal(o.geometry,[34.12,118.38,Math.PI/2,39.4],-.05,4.34,2.82)
    reveal(o.geometry,[34.12,133.58,Math.PI/2,8.96],4.24,4.6,1.82)
   }
  }
  if(id==='H/structure'&&o.name.endsWith('Structure')){
   if(n===0)cut(hospital[0],[1136061],0,2.043,.72)
   if(n===1)cut(hospital[1],[767556,1260256],5,2.043,.39)
   if(n>=2&&o.name.startsWith('02 /'))cut(hospital[2],[1252382],10,2.043)
  }
  if(id==='T/interior'&&o.name.includes('Court')&&o.name.endsWith('Retail level 1'))
   cut(gallery[1],[25,26],5.724,2.469,1.24)
  if(id==='T/walkdecks'){
   if(n===5&&o.name==='Time / Study desk 3'&&o.isInstancedMesh){
    const m=new T.Matrix4()
    for(let i=0;i<o.count;i++){
     o.getMatrixAt(i,m)
     if(byDoor(m.elements[12],m.elements[13])){
      m.elements[12]+=deskShift
      o.setMatrixAt(i,m)
     }
    }
    o.computeBoundingBox();o.computeBoundingSphere()
   }
   if(n>=5&&n<=19&&role==='plate')cut(tower['high'+n],n===5?[653774,653794]:n===6?[797068,797081]:[797081],n*5+(n===5?5.724:5.824),2.094)
   if(n===25&&role==='soffit')cut(tower.high25,[903],130.824,2.367)
  }
  // Keep the courtyard tree below the first-floor retail gallery.
  if(id==='T/spire'&&o.isInstancedMesh&&o.name.startsWith('Canopy 0 /')){
   const m=new T.Matrix4()
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,m)
    if(Math.hypot(m.elements[12]-154.304,m.elements[13]-146.878)<.01){
     const top=o.geometry.boundingBox.clone().applyMatrix4(m).max.z
     if(top>5.4)o.setMatrixAt(i,m.scale(new T.Vector3(1,1,1).multiplyScalar(4.7/(top-.623))))
    }
   }
  }
 }
}

// The movable desk in front of suite 909, its chair and its collision
// footprint must move together. The wall behind the desk stays in place.
const deskShift=2.3
const byDoor=(x,y)=>Math.hypot(x-78.39749,y-139.40835)<.9
export function relocateSeat(seats){
 return seats.map(([x,y,...rest])=>[byDoor(x,y)?x+deskShift:x,y,...rest])
}
function relocateDesk(field){
 const {grid,res,w}=field
 const index=(x,y)=>Math.round((x-field.x)*res)+w*Math.round((y-field.y)*res)
 const shift=Math.round(deskShift*res)
 for(let y=139;y<141;y+=1/res)for(let x=77.32;x<79.49;x+=1/res){
  const k=index(x,y)
  if(!grid[k])continue
  grid[k+shift]=Math.min(grid[k+shift],grid[k])
  grid[k]=Math.max(grid[k],Math.min(32,Math.floor(40*(y-138.72))))
 }
}

// Do not punch through an exterior edge or invent a room on a missing slab.
export function clearThresholds(field,key,schedule){
 if(key==='high5')relocateDesk(field)
 const ids=key==='clinic0'?[1136061]:key==='clinic1'?[767556,1260256]:key==='gallery1'?[25,26]:key==='high5'?[653774,653794,909]:key==='high6'?[797068,797081]:
  /^high(?:[78]|1\d)$/.test(key)?[797081]:[]
 if(!ids.length)return field
 const doors=key==='clinic0'?schedule[0][0]:key==='clinic1'?schedule[0][1]:key==='gallery1'?schedule[1][1]:schedule[2][key]
 for(const [x,y,a,w] of doors.filter(d=>ids.includes(d[6]))){
  const c=Math.cos(a),s=Math.sin(a),depth=key==='gallery1'?1.46:key==='clinic0'?1.02:key==='clinic1'?.58:.45
  const {grid,res,limit}=field
  const midX=Math.round((x-field.x)*res),midY=Math.round((y-field.y)*res)
  for(let j=-Math.ceil(res*1.6);j<=res*1.6;j++)for(let i=-Math.ceil(res*1.6);i<=res*1.6;i++){
   const u=field.x+(midX+i)/res-x,v=field.y+(midY+j)/res-y
   const gap=w/2-Math.abs(c*u+s*v)
   if(Math.abs(c*v-s*u)>depth||gap<(limit+1)/40)continue
   const k=midX+i+(midY+j)*field.w
   if(grid[k])grid[k]=Math.max(grid[k],Math.min(32,Math.floor(gap*40)))
  }
 }
 return field
}

// The exterior side of these doors has no walkable floor. Keep the
// leaf seated in its frame rather than opening it onto a drop.
const edge={5:912,6:912,7:911,8:911,9:901,10:911,11:911,12:908,13:908,14:908,15:908,16:907,17:906,18:906,19:906,20:905,21:905,22:905,23:905,24:906,25:905,26:904,27:904,28:905,29:905}
export function fixedDoor(name,id){
 const n=Number(name.slice(4))
 return name==='gallery2'&&id===49||name.startsWith('high')&&(id===edge[n]||n===11&&id===909||n===24&&id===905||n===25&&id===904||n===28&&id===903)
}

let guards
export async function guardFacade(field,key,lite){
 if(!/^high\d+$/.test(key))return field
 guards??=fetch(new URL('stream/spire'+(lite?'-lite':'')+'.edges?v=1',import.meta.url))
  .then(async r=>{
   if(!r.ok)throw Error('No edge data')
   const bytes=await r.arrayBuffer()
   const stream=new Blob([bytes]).stream()
   return new Response(new Uint8Array(bytes)[0]===31?stream.pipeThrough(new DecompressionStream('gzip')):stream).json()
  }).catch(()=>({}))
 const spans=(await guards)[key]||[]
 for(let i=0;i<spans.length;i+=2)field.grid.fill(1,spans[i],spans[i+1]+1)
 return field
}
