import * as T from 'three'
import {reveal} from './openings.js?v=5'

// Survey coordinates in metres. Batch adjoining members by finish, so a bank
// of mullions costs a single draw and needs no additional textures.
function detail(group,name,role,level=null){
 const batches=new Map()
 function quad(mat,a,b,c,d){
  if(!batches.has(mat))batches.set(mat,{pos:[],idx:[]})
  const {pos,idx}=batches.get(mat),i=pos.length/3
  pos.push(...a,...b,...c,...d)
  idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 function panel(m,x,y,u,v,z,h,end=h){
  quad(m,[x,y,z],[u,v,z],[u,v,end],[x,y,h])
 }
 function box(m,x,y,u,v,z,h){
  panel(m,x,y,u,y,z,h);panel(m,u,y,u,v,z,h)
  panel(m,u,v,x,v,z,h);panel(m,x,v,x,y,z,h)
  quad(m,[x,y,z],[x,v,z],[u,v,z],[u,y,z])
  quad(m,[x,y,h],[u,y,h],[u,v,h],[x,v,h])
 }
 function build(){
  for(const [mat,{pos,idx}] of batches){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere()
   const o=new T.Mesh(geo,mat)
   o.name=name+' / '+mat.name
   o.userData={role,level,group:name,bottom:0}
   o.castShadow=o.receiveShadow=!mat.transparent
   o.renderOrder=mat.transparent?2:0
   group.add(o)
   ;(group.userData.roles[role]??=[]).push(o)
  }
 }
 return {quad,box,panel,build}
}
function finish(name,color,roughness,metalness=0){
 return new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide})
}

export function hospitalReturns(g){
 if(g.name==='passages'||g.name==='structure'){
  for(const o of g.children)if(o.userData.level<=1&&/• (Glass|Mullions)$/.test(o.name))
   reveal(o.geometry,[-26.433,74.916,Math.PI/2,5.79],-.1,10.16,.105)
 }
 if(g.name==='inside'){
  // L1 lobby is inset relative to the clinical ceiling cutout. Close the
  // perimeter only, keeping the escalator void and café lightwell untouched.
  const {box,build}=detail(g,'First floor lobby','plan',1)
  const plaster=finish('soffit-return',0xece5d9,.76)
  box(plaster,-26.52,89.39,-24.17,102.71,8.638,8.78)
  box(plaster,-24.17,89.39,-5.315,90.48,8.638,8.78)
  box(plaster,-5.315,89.39,-4.79,102.71,8.638,8.78)
  build()
 }
 if(g.name!=='shell'&&g.name!=='campus')return
 const glass=g.children.find(o=>o.material.name==='igu-east')?.material
 if(!glass)return
 const {box,panel,build}=detail(g,'Cafe corner','skin')
 const frame=finish('anodised',0x263b41,.31,.57)
 const X=-26.431,s=71.576,n=77.76
 panel(glass,X,s,X,n,-.557,10.047)
 for(const j of [s,73.344,75.116,76.888,n])box(frame,X-.08,j-.044,X+.077,j+.044,-.56,10.056)
 for(const z of [0,2.735,4.938,7.652,9.958])box(frame,X-.069,s,X+.058,n,z-.045,z+.045)
 box(frame,X-.073,s,X+.069,n,-.56,-.01)
 build()
}

// Match the folded shop roof to the surveyed retail soffit. Retain the cell
// spans used for mobile culling, including when a redundant edge is dropped.
function roofJoints(o){
 const g=o.geometry,p=g.attributes.position,ix=g.index.array,e=o.matrix.elements
 if(e[2]||e[6]||e[10]<=0)return
 if(o.name.includes('Corner flashings')){
  for(let j=0;j<ix.length;j+=3){
   const a=ix[j],b=ix[j+1],c=ix[j+2]
   const y=Math.min(p.getY(a),p.getY(b),p.getY(c))+e[13]
   if(y<113.9||y>114.35||Math.max(p.getY(a),p.getY(b),p.getY(c))+e[13]<163)continue
   const x=Math.min(p.getX(a),p.getX(b),p.getX(c))+e[12]
   if(Math.abs(x-171.3)<.22||Math.abs(x-202.26)<.22)ix[j+1]=ix[j+2]=a
  }
 }
 const low=(15.13-e[14])/e[10]
 for(let j=0;j<p.count;j++)if(p.getZ(j)<low)p.setZ(j,low)
 const cells=g.userData.cells
 if(cells)for(let j=7;j<cells.length;j+=8)cells[j]=Math.max(cells[j],Math.ceil(low*100))
 g.computeBoundingBox();g.computeBoundingSphere()
}

// Enclose the second-floor west room, and the wall beside the lower washrooms.
function closures(g){
 const lining=finish('ceiling-lining',0xe9e2d4,.76)
 const roof=detail(g,'West room roof','interior',2)
 const A=[72.89,178.53],B=[92.2,167.38],C=[108.98,196.76],D=[89.81,207.84],z=15.095,h=15.712
 roof.quad(lining,[...A,z],[...D,z],[...C,z],[...B,z])
 roof.quad(lining,[...A,h],[...B,h],[...C,h],[...D,h])
 for(const [p,q] of [[A,B],[B,C],[C,D],[D,A]])roof.panel(lining,...p,...q,z,h)
 roof.build()
 for(const [level,z,h] of [[0,.7,5.13],[1,5.7,10.13]]){
  const wall=detail(g,'Washroom corner '+level,'interior',level)
  const p=[153.0,134.68],q=[153.93,136.29],u=[153.235,134.545],v=[154.2,136.215]
  for(const [a,b] of [[p,q],[q,v],[v,u],[u,p]])wall.panel(lining,...a,...b,z,h)
  wall.build()
 }
}
function indoors(source){
 const g=source.clone();g.userData={...source.userData}
 if(g.userData.cells)g.userData.cells=g.userData.cells.slice()
 const ix=g.index.array.slice(),p=g.attributes.position
 // A face spanning the seam would stretch when only its north end moves.
 for(let j=0;j<ix.length;j+=3){
  const n=(p.getY(ix[j])>194)+(p.getY(ix[j+1])>194)+(p.getY(ix[j+2])>194)
  if(n%3)ix[j+1]=ix[j+2]=ix[j]
 }
 g.setIndex(new T.BufferAttribute(ix,1))
 // reveal() takes a centre, bearing and width, then the depth on either side.
 reveal(g,[258.2,160.55,0,142.83],0,20,33.45)
 reveal(g,[232.6,195.6,0,142.03],0,20,1.6)
 return g
}

export function towerReturns(g){
 if(g.name==='continuation'){
  for(const o of g.children){
   if(!o.name.startsWith('Connected / Court')||o.isInstancedMesh)continue
   // Mitre the end against the diagonal curtain. Retain the gasket at the turn.
   reveal(o.geometry,[190.5,163.415,0,4.39],.54,15.2,.68)
   if(o.material.name!=='calcite')continue
   // Align the deep white blades with the outside of the bronze profiles.
   const p=o.geometry.attributes.position
   for(let j=0;j<p.count;j++){
    if(p.getX(j)>170&&p.getX(j)<192.45&&Math.abs(p.getY(j)-163.037)<.004)p.setY(j,163.465)
   }
  }
  const {box,build}=detail(g,'Fountain corner','interior')
  const bronze=finish('curtain-post',0x3b3933,.34,.54)
  box(bronze,188.19,163.34,188.38,163.8,.72,15.17)
  build()
   closures(g)
 }
 // The surveyed arcade and the mall skin overlap. Indoors, trim what crosses it.
 if(g.name==='spire')for(const o of g.children){
  if(!/Colonnade|Arcade piers|Bronze shoes/i.test(o.name)||o.isInstancedMesh)continue
  o.userData.indoors=indoors(o.geometry)
  o.userData.outdoors=o.geometry
 }
 if(g.name!=='interior')return
 for(const o of g.children)if(!o.isInstancedMesh&&/Corner flashings|SKP 109|Continuous rooflight|Rooflight\s+\/\s+Insulated caps/.test(o.name))roofJoints(o)
 const {quad,panel,build}=detail(g,'South arcade','interior')
 const stone=finish('arcade-stone',0xe2d8bc,.73), soffit=finish('arcade-lining',0xe9e2d4,.73)
 const A=[197.789,113.958],B=[316.788,112.827],C=[317.61,127.28],D=[223.68,127.28],E=[199.945,151.67]
 const z=14.796
 // Concave footprint. Separate the wedge from the long gallery at D.
 quad(soffit,[...A,z],[...D,z],[...C,z],[...B,z])
 quad(soffit,[...A,z],[...E,z],[...D,z],[...A,z])
 panel(stone,...A,...B,z,15.14,21.361)
 panel(stone,...B,...C,z,21.361,21.361)
 panel(stone,...E,...A,z,15.14)
 panel(stone,...C,...D,z,15.19)
 panel(stone,...D,...E,z,15.19)
 build()
}
