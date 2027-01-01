// Native, headless geometry tests. Test both approaches to each sliding door,
// switchbacks in both directions, and the landing for each lift on each floor.
import * as T from 'three'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {buildings,bays,levelName,worldXY,navFloor} from '../../public/nafas/circulation.js'
import {flights,courtLanding} from '../../public/nafas/court.js'
import {furnish} from '../../public/nafas/furnish.js'
globalThis.document={createElement:()=>({getContext:()=>({})})}
T.TextureLoader.prototype.load=function(){return new T.Texture()}
const scene=new T.Scene(),{blocked}=furnish(scene)
const layers={}
function map(key){
 if(layers[key])return layers[key]
 const b=gunzipSync(fs.readFileSync('public/nafas/data/'+key+'.bin'))
 const n=b.readUInt32LE(0),{w,h,x0,y0,r}=JSON.parse(b.subarray(4,4+n))
 const Z=new Int16Array(Uint8Array.from(b.subarray(n+4)).buffer)
 return layers[key]={floor(x,y){
  const a=Math.round(r*(x-x0)),v=Math.round(r*(y-y0))
  return a<0||a>=w||v<0||v>=h?-328:Z[v*w+a]/100
 }}
}
const open=()=>1,closed=()=>0
let n=0,err=0
function check(c,key,start,points,desc){
 n++
 let area=map(key)
 let z=start
 for(let i=1;i<points.length;i++){
  const [u,v]=points[i-1],[a,b]=points[i]
  const count=Math.ceil(Math.hypot(u-a,v-b)/.044)
  for(let j=i===1?0:1;j<=count;j++){
   const [x,y]=worldXY(c,u+(a-u)*j/count,v+(b-v)*j/count)
   const next=navFloor(x,y,z,area,open,open)
   if(Math.abs(next-z)>.34||blocked(x,y,next)){
    err++;console.log(desc,key,'at',+x.toFixed(2),+y.toFixed(2),+z.toFixed(2),'->',+next.toFixed(2),blocked(x,y,next)?'furniture':'wall')
    return
   }
   if(c.z?.length && i===points.length-1){
    const k=c.z.findIndex(h=>Math.abs(next-h)<.05)
    if(k>=0)area=map(levelName(c,k))
   }
   if(c.court){
    const dst=courtLanding(key,x,y,next)
    if(dst){area=map(dst);key=dst}
   }
   z=next
  }
 }
 return z
}
for(const c of buildings){
 const a=c.stair-c.sw/4,b=c.stair+c.sw/4,t=c.run+.66
 for(let i=0;i<c.z.length;i++){
  const z=c.z[i],key=levelName(c,i)
  if(c.sw&&i<c.z.length-1){
   const p=[[a,-.95],[a,t],[b,t],[b,-.49]]
   const up=check(c,key,z,p,c.id+' up'),down=check(c,levelName(c,i+1),c.z[i+1],p.slice().reverse(),c.id+' down')
   if(Math.abs(up-c.z[i+1])>.1||Math.abs(down-z)>.1)throw Error('height')
  }
  for(const u of c.lifts){
   check(c,key,z,[[u,-1.41],[u,1.58],[u,-1.43]],c.id+' car')
   if(navFloor(...worldXY(c,u,0),z,map(key),open,closed)>-50)throw Error('closed car')
  }
 }
}
for(const b of bays){
 const key=b.x<0&&b.z===4?'diwan1':b.z< -1?'level-4':b.z>3?'level'+Math.round(b.z-.8):'walk'
 check(b,key,b.z,[[0,-.64],[0,.64]],'door '+b.x+','+b.y)
 if(Math.abs(b.x-368.493)<.03){
  for(const dx of [-.76,0,.76]){
   const leg=[[dx,-6.2],[dx,4.25]]
   check(b,key,b.z,leg,'gate from the fountain')
   check(b,key,b.z,leg.slice().reverse(),'gate from the lower foyer')
  }
 }
 if(b.x< -175&&b.y>70&&b.y<123)check(b,key,b.z,[[0,-4.16],[0,2.41]],'approach through arch '+b.x+','+b.y)
 if(navFloor(b.x,b.y,b.z,map(key),closed,open)>-50)throw Error('closed door')
}
function pair(p,id){
 const c={x:0,y:0,ca:1,sa:0,court:true}
 check(c,'level-4',-3.18,p,id+' up')
 check(c,'walk',0,[...p].reverse(),id+' down')
}
const porch={x:368.493,y:-9.759,ca:.989225,sa:-.146404,court:true}
if(bays.filter(b=>Math.abs(b.x-porch.x)<.03).length!==1||bays.some(b=>Math.abs(b.x-porch.x)<.03&&b.z> -3))throw Error('Only the basement opens on the fountain court')
for(const u of [-3,0,3]){
 const xy=worldXY(porch,u,0)
 if(navFloor(...xy,.8,map('walk'),open,open)>-50)throw Error('Open ground sill')
}
check(porch,'level-4',-3.18,[[0,-7],[0,3.45]],'heritage courtyard lower door')
for(const [i,f] of flights.entries()){
 for(const w of [-.85,.85])pair([-1.4,f.l+1.6].map(d=>[f.x+f.dx*d-w*f.dy,f.y+f.dy*d+w*f.dx]),'quay '+i+' '+w)
}
for(const s of [-1,1])pair([[391,-79.87],[395.85,-79.87],[395.85,-79.87+4.98*s]],'annex '+s)
check({x:0,y:0,ca:1,sa:0},'level-4',-3.18,[[371,-37],[371,-70],[364.1,-77],[364.1,-96],[365,-101]],'under bridge')
const diwan=buildings.find(k=>k.id==='D'),world={x:0,y:0,ca:1,sa:0}
for(const [label,u] of [['stairs',diwan.stair-diwan.sw/4],['lift',diwan.lifts[0]]]){
 const ground=[[-174.69,-97.81],[-178.98,-97.43],worldXY(diwan,u,-1.3)]
 const deck=[worldXY(diwan,u,-1.3),[-178.87,-95.21],[-175.24,-95.29],[-154.61,-96],[-151.7,-96.2]]
 for(const rev of [false,true]){
  check(world,'walk',0,rev?ground.slice().reverse():ground,'diwan '+label)
  check(world,'diwan1',4,rev?deck.slice().reverse():deck,'bridge '+label)
 }
}
// Public gate, full-length arcades and the central basin.
const school=[[-432.48,-39.28],[-432.474,-50],[-432.391,-54],[-432.204,-59],[-432.13,-67],[-416.77,-72.83]]
check(world,'walk',0,school,'Mustansiriya entry')
check(world,'walk',.35,school.slice().reverse(),'Mustansiriya exit')
// Sheet 04. Walk across both lawn edges and the centre paving, then
// all the way along the passage which previously crossed a 4m drop.
for(const y of [102,109,116,123]){
 const left=y<108?-229:-233
 // Go through the paved gap between the benches and turn back
 // onto the centreline after crossing the new Rawan fountain.
 for(const s of y===109?[-1,1]:[0]){
  const route=[[left,y],[-205.93,y],[-202.84,110.1+s*5.64],[-197.11,110.1+s*5.64],[-191.60,110.1+s*5.64],[-188.42,110.1+s*5.64],[-186.5,y]]
  check(world,'walk',.04,s?route:[route[0],route.at(-1)],'market garden EW '+y+' '+s)
 }
}
check(world,'walk',.04,[[-214,94],[-214,127]],'market garden NS')
for(const s of [-1,1]){
 const route=[[-197,94],[-197,106.1],...Array.from({length:19},(_,j)=>[-196.88+s*3.353*Math.sin(j*Math.PI/18),110.1-3.353*Math.cos(j*Math.PI/18)]),[-197,114.91],[-197,127]]
 check(world,'walk',.04,route,'market garden NS '+s)
 check(world,'walk',.04,route.slice().reverse(),'market garden SN '+s)
}
console.log('Crossings:',n-err,'/',n)
if(err)process.exitCode=1
