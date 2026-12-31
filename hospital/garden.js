import * as T from 'three'
import {reveal} from '../tour/openings.js?v=5'

// A single stepped void follows the garden axis. The west return clears the
// sliding door at y=140.19. Keep a continuous gallery to the north overlook.
// Left jamb, right jamb and both station ordinates in Revit metres.
export const bays=[
 [-98.52,-94.12,113.80,122.16],
 [-98.14,-94.12,122.16,126.20],
 [-98.14,-91.65,126.20,137.36],
 [-98.14,-94.12,137.36,144.40],
 [-99.95,-94.12,144.40,149.05]
]
export const skipGardenPart=x=>x.level===1
 ? /^01 \/ Garden .* (shaded walk|mature planting)$/.test(x.group||'')
 : /^00 \/ Garden .* lights$/.test(x.group||'')

// Remove the duplicate planted deck before instancing. Never cut the glass
// skin or its roof-level coping. The walk and section views share this cut.
export function openGarden(group){
 if(group.name!=='passages'&&group.name!=='structure')return
 for(const o of group.children){
  if(o.userData.role!=='plate'||o.userData.level!==1)continue
  for(const [l,r,s,n] of bays){
   reveal(o.geometry,[(l+r)/2,(s+n)/2,0,r-l+.028],4.65,.41,(n-s)/2+.0001)
  }
 }
 galleryEdge(group)
}

// Merge the stone fascia, champagne rail, concealed light and glass separately.
// Slab and handrail share identical corners even where the gallery steps back.
function galleryEdge(group){
 const sets=new Map(),unit=new T.BoxGeometry()
 const stone=new T.MeshStandardMaterial({color:0xe3dacb,roughness:.56})
 const bronze=new T.MeshStandardMaterial({color:0x826749,roughness:.27,metalness:.63})
 const glass=new T.MeshStandardMaterial({color:0x8ebec4,roughness:.13,metalness:.14,
  transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide})
 glass.forceSinglePass=true
 const light=new T.MeshBasicMaterial({color:0xffebc6})
 function box(material,x,y,z,w,d,h){
  if(!sets.has(material))sets.set(material,{vertices:[],indices:[]})
  const {vertices,indices}=sets.get(material),start=vertices.length/3
  for(const id of unit.index.array)indices.push(start+id)
  const a=unit.attributes.position.array
  for(let k=0;k<a.length;k+=3)vertices.push(x+a[k]*w,y+a[k+1]*d,z+a[k+2]*h)
 }
 function frame(x,y,u,v){
  const span=Math.abs(u-x)+Math.abs(v-y)
  if(span<.001)return
  const m=Math.ceil(span/1.39)
  function run(material,z,d,h,len=span,t=.5){
   box(material,x+(u-x)*t,y+(v-y)*t,z,x===u?d:len,x===u?len:d,h)
  }
  run(stone,4.842,.10,.326)
  run(bronze,5.044,.092,.085)
  run(bronze,4.71,.113,.045)
  run(light,4.681,.063,.016)
  run(bronze,6.142,.061,.044)
  for(let i=0;i<m;i++){
   run(glass,5.601,.021,1.04,span/m-.016,(i+.5)/m)
   run(bronze,5.6,.034,1.06,.019,i/m)
  }
 }
 for(let i=0;i<bays.length;i++){
  const [l,r,s,n]=bays[i]
  frame(l,s,l,n);frame(r,n,r,s)
  if(!i)frame(r,s,l,s)
  if(i+1===bays.length)frame(l,n,r,n)
  else {frame(l,n,bays[i+1][0],n);frame(bays[i+1][1],n,r,n)}
 }
 for(const [m,{vertices,indices}] of sets){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
  const o=new T.Mesh(g,m)
  m.name=m===glass?'balustrade':m===light?'cove':'gallery-edge'
  o.name='Healing garden / '+m.name
  o.userData={level:1,role:'plan',group:'Garden gallery'}
  o.castShadow=m===bronze||m===stone;o.receiveShadow=o.castShadow
  if(m===glass)o.renderOrder=5
  group.add(o)
 }
 unit.dispose()
}

// The original clearance map contains phantom planters and pools upstairs.
// Restore only surveyed open walking strips, then mark the well and rail buffer
// in the same grid used by manual motion, A*, map taps and the minimap.
export function galleryField(deck){
 const {res,w,x,y,grid}=deck
 function rect(l,r,s,n,val){
  const left=Math.round((l-x)*res),right=Math.round((r-x)*res)
  for(let j=Math.round((s-y)*res);j<=Math.round((n-y)*res);j++)
   grid.fill(val,j*w+left,j*w+right+1)
 }
 rect(-99.72,-94.76,110.71,121.95,29)
 rect(-101.24,-99.05,115.94,122.14,27)
 rect(-99.23,-92.78,119.26,129.46,30)
 rect(-100.57,-91.02,129.44,136.82,30)
 rect(-99.54,-94.32,136.80,146.78,29)
 rect(-101.22,-94.32,143.52,150.49,30)
 rect(-101.22,-93.68,147.09,150.49,28)
 for(const [l,r,s,n] of bays){
  const d=.36
  rect(l-d,r+d,s-d,n+d,1)
  rect(l,r,s,n,0)
 }
 return deck
}
