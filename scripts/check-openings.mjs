import {galleryField} from '../public/hospital/garden.js'
import {jambReturns} from '../public/tour/door-returns.js'
import {readFileSync as read} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from 'three'
import {clearReveals,clearThresholds,fixedDoor} from '../public/tour/openings.js'
import {Field} from '../public/tour/footing.js'
import assert from 'node:assert/strict'
const readj=f=>JSON.parse(read(f))
const files=['portals','hall-doors','wing-doors'].map(id=>readj('public/tour/passages/'+id+'.json'))
const jambs=jambReturns(files[2])
// Run from the repository root. Regression cases from the door clearance survey.
const hits=[['clinic0',1136061,'00 / Emergency & clinics • Structure'],
 ["clinic0", 1010722, "Outpatient / Soft corner"],
 ["clinic0", 1010723, "Outpatient / Soft corner"],
 ["clinic1", 767556, "01 / Surgery & wards • Structure"],
 ["clinic1", 1216225, "Inpatient block / Torsion"],
 ["clinic1", 1260256, "01 / Surgery & wards • Structure"],
 ["clinic2", 1252382, "02 / Inpatient rooms • Structure"],
 ["gallery1", 11, "Canopy 0 / D"],
 ["gallery1", 12, "Canopy 0 / D"],
 // The former 25/26 sliding panels on L1 are fixed frontage. Check both
 // actual shop openings on every gallery instead, in each adjoining wall.
 ...files[1].flatMap((doors,level)=>doors.filter(d=>d[4]==='shop').flatMap(d=>
   ['Core, lift halls and Revit partitions / ','Curated shop windows / Tower '].map(name=>
     ['gallery'+level,d[6],name+level]))),
 ["gallery1", 13, "Canopy 0 / D"],
 ["gallery1", 16, "Canopy 0 / D"],
 ["high5", 653794, "Plate   /   04   •   +30.00 m"],
 ["high5", 653774, "Plate   /   04   •   +30.00 m"],
 ["high6", 797081, "Plate   /   05   •   +35.10 m"],
 ["high6", 797068, "Plate   /   05   •   +35.10 m"],
 ["high7", 797081, "Plate   /   06   •   +40.10 m"],
 ["high8", 797081, "Plate   /   07   •   +45.10 m"],
 ["high10", 797081, "Plate   /   09   •   +55.10 m"],
 ["high11", 797081, "Plate   /   10   •   +60.10 m"],
 ["high12", 797081, "Plate   /   11   •   +65.10 m"],
 ["high13", 797081, "Plate   /   12   •   +70.10 m"],
 ["high14", 797081, "Plate   /   13   •   +75.10 m"],
 ["high15", 797081, "Plate   /   14   •   +80.10 m"],
 ["high16", 797081, "Plate   /   15   •   +85.10 m"],
 ["high17", 797081, "Plate   /   16   •   +90.10 m"],
 ["high18", 797081, "Plate   /   17   •   +95.10 m"],
 ["high19", 797081, "Plate   /   18   •   +100.10 m"],
 ["high25", 903, "Soffit   /   24   •   +130.10 m"]]
const list=k=>k.startsWith('clinic')?files[0][k.slice(-1)]:k.startsWith('gallery')?files[1][k.slice(-1)]:files[2][k]
const edgeMap=JSON.parse(gunzipSync(read('public/tour/stream/'+(process.argv.includes('--full')?'spire':'spire-lite')+'.edges')))
const fields=new Map()
function field(k){
 if(!fields.has(k)){
  const b=gunzipSync(read('public/tour/passages/'+k+'.nav')),n=b.readUInt32LE()
  const f=new Field(JSON.parse(b.subarray(4,n+4)),b.subarray(n+4))
  if(k==='clinic1')galleryField(f)
  const cuts=edgeMap[k]||[]
  for(let i=0;i<cuts.length;i+=2)f.grid.fill(1,cuts[i],cuts[i+1]+1)
  fields.set(k,jambs.protect(clearThresholds(f,k,files),k))
 }
 return fields.get(k)
}
let observed=0
const fittings=[]
for(const [id,file] of Object.entries({'H/shell':'hospital/mesh/shell','H/structure':'hospital/mesh/passages','T/interior':'tour/mesh/interior','T/continuation':'tour/mesh/continuation','T/walkdecks':'tour/mesh/walkdecks','T/spire':'tour/mesh/spire'})){
 for(const suffix of ['','-lite']){
  let b
  try{b=gunzipSync(read('public/'+file+suffix+'.bin'))}catch{continue}
  const n=b.readUInt32LE(12),a=JSON.parse(b.subarray(20,n+20)),group=new T.Group()
  function attr(i){
   const r=a.accessors[i],s=a.bufferViews[r.bufferView],size={SCALAR:1,VEC3:3,VEC4:4}[r.type],C={5123:Uint16Array,5125:Uint32Array,5126:Float32Array,5121:Uint8Array}[r.componentType]
   return new T.BufferAttribute(new C(b.buffer,b.byteOffset+n+28+(r.byteOffset||0)+(s.byteOffset||0),size*r.count),size,r.normalized)
  }
  for(const [idx,m]of a.meshes.entries()){
   const fitting=id==='T/interior'&&/Retail level|Open retail islands|bentwood-cafe-chair/.test(m.name)
   if(!fitting&&!hits.some(h=>h[2]===m.name||m.name==='Canopy 0 / Q'&&id==='T/spire'))continue
   const nodes=a.nodes.filter(o=>o.mesh===idx),instanced=id==='T/spire'
   for(const t of m.primitives){
    const g=new T.BufferGeometry(),mat=new T.MeshBasicMaterial({side:T.DoubleSide})
    g.setIndex(attr(t.indices));g.setAttribute('position',attr(t.attributes.POSITION));g.setAttribute('color',attr(t.attributes.COLOR_0));g.computeBoundingBox()
    if(t.extras?.cell)g.userData.cells=t.extras.cell
    if(fitting){
     // A simplification pass once cut through the door handles and kiosk posts.
     // Include the draw ranges so a missing sector fails even with intact vertices.
     const data=[m.name,t.material,g.index.array,g.attributes.position.array,g.attributes.color.array,g.userData.cells]
     if(suffix)assert.deepEqual(data,fittings.shift(),m.name+' differs on mobile')
     else fittings.push(data)
    }
    const o=instanced?new T.InstancedMesh(g,mat,nodes.length):new T.Mesh(g,mat)
    if(instanced)nodes.forEach((node,i)=>o.setMatrixAt(i,new T.Matrix4().compose(new T.Vector3(...node.translation),new T.Quaternion(...node.rotation),new T.Vector3(...node.scale))))
    o.name=m.name;o.userData=nodes[0].extras;group.add(o)
   }
  }
  const start=Date.now()
  clearReveals(group,id,files)
  if(id==='H/shell'){
   // Stand on both sides of the cafe link and check the complete height
   // of each passage, including the old sloping cladding edge.
   const skin=group.children.filter(o=>o.name==='Outpatient / Soft corner')
   assert(skin.length)
   for(const [lv,y0,y1] of [[0,103.17,106.52],[1,103.88,106.82]]){
    for(let y=y0;y<y1;y+=.09)for(const z of [.08,.8,1.6,1.98]){
     const ray=new T.Raycaster(new T.Vector3(-44.4,y,lv*5+z),new T.Vector3(1,0,0),0,1)
     assert(!ray.intersectObjects(skin).length,'Cladding inside clinic '+lv+' at y='+y)
    }
   }
   assert(field('clinic1').segment(-44.55,104.8,-43.35,104.8))
  }
  console.log(file+suffix,group.children.length,'parts',Date.now()-start,'ms')
  for(const o of group.children){
   const g=o.geometry,cell=g.userData.cells
   if(cell)assert.equal(cell.at(-8)+cell.at(-7),g.index.count)
   for(const i of g.index.array)assert(i<g.attributes.position.count)
  }
  for(const [key,num,name] of hits){
   const objs=group.children.filter(o=>o.name===name||name==='Canopy 0 / D'&&o.name==='Canopy 0 / Q')
   if(!objs.length||name.startsWith('Canopy')&&id!=='T/spire')continue
   const [x,y,t,w]=list(key).find(d=>d[6]===+num),c=Math.cos(t),s=Math.sin(t),f=field(key)
   const bad=[]
   for(const z of [.61,1.36,1.86])for(const u of [-w*.24,.021,w*.24]){
    const depth=num===1136061?.72:.185
    const ray=new T.Raycaster(new T.Vector3(x+c*u+s*depth,y+s*u-c*depth,f.z+z),new T.Vector3(-s,c,0),0,depth*2)
    if(ray.intersectObjects(objs).length)bad.push([z,u])
    observed++
   }
   assert.equal(bad.length,0,'Obstructed '+key+' '+num+' '+name)
   assert(f.segment(x+s*.43,y-c*.43,x-s*.43,y+c*.43),'No route '+key+' '+num)
  }
 }
}
assert.equal(observed,423)
assert.equal(fittings.length,0)
assert(field('gallery0').segment(206.974,205.57,206.974,199.281),'Tower entrance to lobby')
const lifts=[129.663,174.164]
assert(field('gallery0').route(206.974,205.57,...lifts),'Tower lobby to lifts')
for(const [level,doors] of files[1].entries()){
 const f=field('gallery'+level)
 for(const [x,y,,,kind] of doors)if(kind==='shop'){
  assert(f.route(...lifts,x,y-1.2),'Lifts to shop on level '+level)
  assert(f.segment(x,y-1.2,x,y+1.2),'Shop threshold on level '+level)
 }
}
assert(field('high5').segment(78.48,138.21,78.48,140.72))
const campus=field('atifiya')
campus.inset=field('clinic0')
for(const [x,y,a,w,kind] of files[0][0]){
 if(kind!=='entry')continue
 const dx=.43*Math.sin(a),dy=.43*Math.cos(a)
 assert(campus.segment(x-dx,y+dy,x+dx,y-dy),'Campus entrance '+x+', '+y)
}
console.log('Clearance checks passed',observed)

const entries=[...files[0].map((v,i)=>['clinic'+i,v]),...files[1].map((v,i)=>['gallery'+i,v]),...Object.entries(files[2])]
let total=0,fixed=0
for(const [key,doors]of entries){
 if(!doors.length)continue
 const f=key==='clinic0'?campus:field(key)
 for(const [x,y,a,w,kind,hand,num]of doors){
  total++
  const c=Math.cos(a),s=Math.sin(a)
  let ok=false
  for(let u=-w/2+.2;u<w/2-.19;u+=.025){
   if(f.segment(x+u*c-.43*s,y+u*s+.43*c,x+u*c+.43*s,y+u*s-.43*c)){
    ok=true;break
   }
  }
  if(fixedDoor(key,num))fixed++
  else if(!ok){console.error('Blocked crossing',key,num);process.exitCode=1}
 }
}
console.log('Scheduled doors',total,'fixed panels',fixed,'clear passages',total-fixed)
