// Re-check the actual compressed visitor data, not just the source CAD.
// Run after pack.mjs <workspace> --audit, then check.mjs and routes.mjs.
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {bridges,rashidY} from '../../public/nafas/alignment.js'
import {headroom} from './clearance.mjs'
import canopies from '../../public/nafas/ribs-data.js'
const root=(process.argv[2]||'..')+'/'
function binary(p){
 const a=fs.readFileSync(p)
 return [a.buffer,a.byteOffset,a.byteLength]
}
const raw=binary(root+'nafas.raw'),p=new Float32Array(raw[0],raw[1],raw[2]/4)
const b=gunzipSync(fs.readFileSync('public/nafas/data/walk.bin')),n=b.readUInt32LE()
const meta=JSON.parse(b.subarray(4,4+n)),{w,h,x0,y0,r}=meta
const grid=new Int16Array(Uint8Array.from(b.subarray(4+n)).buffer)
const at=(x,y)=>grid[Math.round((y-y0)*r)*w+Math.round((x-x0)*r)]??-32768
const {samples}=headroom(p,meta,grid)
const stats={faces:p.length/10,checked:0,clearanceHits:samples.length,paths:0,segments:0,metres:0,probes:0}
const bad=[]
for(let i=0;i<grid.length;i++)if(grid[i]>-500)stats.checked++
function run(point,lo,hi){
 const N=Math.ceil((hi-lo)/.085)
 stats.segments++;stats.metres+=hi-lo
 let last=NaN
 for(let i=0;i<=N;i++){
  const t=lo+(hi-lo)*i/N,[x,y]=point(t),v=at(x,y)
  if(v< -500||Math.abs(v-last)>33)bad.push(['passage',stats.paths,x,y,v])
  last=v;stats.probes++
 }
}
function path(arr){
 stats.paths++
 for(let i=1;i<arr.length;i++){
  const [x,y]=arr[i-1],[u,v]=arr[i],l=Math.hypot(u-x,v-y)
  run(t=>[x+(u-x)*t/l,y+(v-y)*t/l],0,l)
 }
}
// The river-square vestibule has three successive glass skins.
path([[221.02,-138.7],[221.04,-126.51],[221,-120.98],[221,-111.1],[218.4,-108.5],[218.4,-72.5]])
// Registered Old Town walks. Go between the bookstalls and around
// the real corners, rather than cutting through a column or a bench.
path([[-641.25,225],[-642.32,220.28],[-644.1,211.1],[-647.9,194.2],[-650.8,177.8],[-653.,161.9],[-653.7,126.8],[-652.4,56.8],[-652.82,46.8],[-658.8,-34.5],[-665,-54.9],[-669.8,-70.8]])
path([[-658.8,-34.5],[-609.5,-42.6],[-587.07,-43.7],[-562.2,-43.7],[-530.4,-43.5],[-518.5,-43.5]])
path([[-587.07,-43.7],[-587.07,-48.2],[-530.2,-48.2]])
path([[-665,-54.9],[-668.84,-54.19],[-681.67,-51.07],[-685.82,-50.49],[-704.85,-54.99],[-741,-59],[-770,-66.4]])
path([[-526.6,201.6],[-530,174.2],[-531.9,148.1],[-532.2,127.1],[-531.4,97.5],[-529.1,64.3],[-526.4,30.4],[-524.25,4.1],[-523.,-36.9],[-522.45,-45.11],[-521.03,-57.3],[-520.85,-74.06]])
path([[-542,228.95],[-558.4,227.1],[-614.2,224.4],[-641.1,226],[-701.4,236.75]])
path([[-669.8,-70.8],[-666.44,-71.25],[-666.51,-77.47],[-667.5,-83],[-667.5,-96.25],[-620,-96.25]])
path([[-622,-96.25],[-668.33,-96.25],[-666.64,-77.87],[-666.41,-71]])
path([[-520, -80.77],[-522.45,-45.11],[-525,-42.84],[-530.4,-43.5]])
path([[-561.27,-43.7],[-561.27,-55.7]])
for(const s of [-4.64,-4.87,4.64,4.87]){
 stats.paths++
 run(x=>[x,rashidY(x)+s],-489,461)
}
for(const b of bridges)for(const side of [-1,1]){
 stats.paths++
 run(t=>{
  const bend=b.id==='shuhada'&&side>0
  const off=bend?Math.min(1.17,.50+Math.max(0,t-10)*.057):1.15
  const [x,y]=b.p(side*(b.r+off),t)
  return [bend?Math.min(-509.98,x):x,y]
 },-b.apron-6,b.run+b.fall+5)
}
stats.metres=+stats.metres.toFixed(2)
const terrain=binary(root+'elevations.raw')
const soil=new Int16Array(terrain[0],terrain[1],terrain[2]/2)
const trees=JSON.parse(fs.readFileSync(root+'roots.json'))
const historic=JSON.parse(fs.readFileSync(root+'oldtown-walk.json'))[3]
stats.roots=trees.length
stats.surveyRoots=trees.length-historic.length
stats.gardenRoots=historic.length
for(let i=0;i<trees.length;i++){
 const [x,y,top,d,base]=trees[i]
 const level=soil[Math.round((y+208)*4)*4416+Math.round((x+552)*4)]
 if(i<stats.surveyRoots&&(level==null||base>level/100+.012))bad.push(['tree base',i,x,y,base,level])
 if(!Number.isFinite(top+base+d)||top<base+1.5||d<.3)bad.push(['tree scale',i,x,y])
 if(i>=stats.surveyRoots&&at(x,y)>-500)bad.push(['tree collision',i,x,y])
}
const lattice=gunzipSync(fs.readFileSync('public/nafas/data/lattice.bin'))
const li=lattice.readUInt32LE(),{width,height}=JSON.parse(lattice.subarray(4,4+li))
if(width*height!==lattice.length-4-li)bad.push(['lattice size'])
stats.undersidePatches=canopies.length
stats.lowestPatch=Infinity
for(const [x,y,x1,y1,z1,x2,y2,z2] of canopies){
 stats.lowestPatch=Math.min(stats.lowestPatch,z1)
 if(x1>x2||y1>y2||z1<5.51||z1>z2||!Number.isFinite(z1+z2))bad.push(['rib extents',x,y,z1,z2])
}
stats.problems=bad.length
fs.writeFileSync(root+'nafas-audit.json',JSON.stringify({stats,bad,samples},null,2))
console.log(JSON.stringify(stats))
if(bad.length||samples.length){console.log(bad.slice(0,8),samples.slice(0,8));process.exitCode=1}
