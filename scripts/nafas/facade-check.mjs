// Run from studio with node scripts/nafas/facade-check.mjs.
import assert from 'node:assert/strict'
import * as T from 'three'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {tileParts} from '../../public/nafas/tile-parts.js'
import {MeshoptDecoder} from '../../public/nafas/decoder.js'
import {facadeFit} from '../../public/nafas/facade-fit.js'
await MeshoptDecoder.ready
function tiles(name){
 const data=gunzipSync(readFileSync('public/nafas/data/'+name+'.bin')),len=data.readUInt32LE()
 const {batches,screen,palette}=JSON.parse(data.subarray(4,len+4))
 const colors=palette.flatMap(([,r,g,b])=>[r,g,b])
 return tileParts({buf:data.buffer,at:len+4+data.byteOffset,batches,screen,colors})
}
const mat=new T.MeshStandardMaterial({side:T.DoubleSide,flatShading:true,vertexColors:true})
const mesh=facadeFit(new T.Scene(),mat)
const ray=new T.Raycaster()
function hits(x,y,from,to){
 ray.set(new T.Vector3(x,y,from),new T.Vector3(0,0,-1))
 ray.far=from-to
 return ray.intersectObject(mesh).length>0
}
// Endpoints measured independently on the two inner leaves of the Revit walls.
const runs=[
 [[-129.6,-86.48],[-128.56,-95.53],[-131.35,-86.59],[-130.46,-95.51],8],
 [[-127.24,-105.73],[-126.21,-114.78],[-128.94,-105.72],[-128.03,-114.77],8],
 [[-125.02,-126.22],[-122.95,-144.42],[-126.88,-126.22],[-125,-144.85],8],
 [[-123.15,-144.64],[-121.08,-162.85],[-125,-144.85],[-123.16,-163.09],4],
 [[-151.72,-128.45],[-152.98,-140.39],[-150.2,-128.45],[-151.42,-140.39],8],
 [[-152.81,-140.41],[-154.1,-152.62],[-151.42,-140.41],[-152.65,-152.62],8],
 [[-154.24,-152.65],[-155.52,-164.86],[-152.65,-152.65],[-153.71,-163.2],8],
 [[-196,-15.93],[-196.93,-27.76],[-195.64,-15.98],[-196.88,-28.26],12]
]
const mix=(a,b,t)=>a.map((x,i)=>x*(1-t)+b[i]*t)
let checked=0
for(const [left,right,backL,backR,z] of runs){
 const steps=Math.ceil(Math.hypot(left[0]-right[0],left[1]-right[1])/.21)
 const bad=[]
 for(let i=1;i<steps;i++){
  const a=mix(left,right,i/steps),b=mix(backL,backR,i/steps)
  for(let j=0;j<=8;j++){
   const [x,y]=mix(a,b,j/8)
   if(!hits(x,y,z+.1,z-.3))bad.push([x,y])
   checked++
  }
 }
 assert.equal(bad.length,0,`Gap in the ${z} m deck near ${bad[0]}`)
}

// Ground passageways, principal window lines and the adjacent open
// courtyards must still have no infill. Check both sides of the quay.
assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
mesh.geometry.computeBoundingBox()
assert.ok(mesh.geometry.boundingBox.min.z>3)
for(const [x,y] of [[-124.3,-132.6],[-122.5,-151.5],[-129.3,-89],[-126.5,-112],[-153,-137]]){
 assert.ok(!hits(x,y,6.3,5.2),'Masonry crosses a window near '+[x,y])
}
for(const [x,y] of [[-127,-120],[-129,-99],[-143,-122],[-150,-124],[-310,40]]){
 assert.ok(!hits(x,y,20,0),'An open court was covered near '+[x,y])
}
for(const [x,y,z] of [[-307.8,30,16],[-313,36.9,16],[-325,62.69,16],[-313,13.65,12],[-344.04,58,16]]){
 assert.ok(hits(x,y,z+.1,z-.1),'Pavilion roof gap near '+[x,y])
}
// Check the original skylight geometry in the available levels of detail.
// Every panel must sit above the plaster and move as one, including sides.
for(const name of ['horizon','vista','quarter']){
 const counts=[0,0,0,0]
 for(const {pts,rgb,ix,tag} of tiles(name)){
  if(tag!==1)continue
  const moved=new Set()
  for(let j=0;j<pts.length;j+=3){
   const x=pts[j],y=pts[j+1],z=pts[j+2]
   if(rgb[j]!==81||x<=-143||x>=-124||y<=-159||y>=-111||z<7.84||z>8.19)continue
   if(Math.abs(z-7.95)<.001)continue // unrelated vertical windows
   assert.ok(Math.abs(z-8.03)<.001||Math.abs(z-8.18)<.001,'Glazing still lies inside the slab')
   moved.add(j/3)
   counts[y<-154?3:y<-140?2:y<-120?1:0]++
  }
  if(!moved.size)continue
  for(let i=0;i<ix.length;i+=3){
   const n=+moved.has(ix[i])+moved.has(ix[i+1])+moved.has(ix[i+2])
   assert.ok(n===0||n===3,'Partially lifted triangle in '+name)
  }
 }
 assert.ok(counts.every(n=>n>0),'Missing rooflight in '+name)
}
console.log('Facade fit OK', {deckRays:checked,triangles:mesh.geometry.index.count/3})
