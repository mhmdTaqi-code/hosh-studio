import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from 'three'
import {tour} from '../../public/nafas/stops.js'
import {rooms} from '../../public/nafas/rooms.js'
import {furnish} from '../../public/nafas/furnish.js'
globalThis.document={createElement:()=>({getContext:()=>({})})}
T.TextureLoader.prototype.load=function(){return new T.Texture()}
const scene=new T.Scene()
const {blocked}=furnish(scene)
let total=0
for(const level of [0,-4,4,8,12,16,20,1,'diwan1','terrace']){
 const name=typeof level==='string'?level:level===1?'hotel1':level?'level'+level:'walk',buf=gunzipSync(fs.readFileSync('public/nafas/data/'+name+'.bin'))
 const n=buf.readUInt32LE(0),{w,h,r,x0,y0}=JSON.parse(buf.subarray(4,4+n).toString())
 const grid=new Int16Array(Uint8Array.from(buf.subarray(4+n)).buffer)
 const index=(x,y)=>Math.round((x-x0)*r)+w*Math.round((y-y0)*r)
 const list=rooms.filter(k=>(k.zone||(k.level?'level'+k.level:'walk'))===name)
 if(level===0)list.push(...tour,{id:'street',x:378,y:16,angle:-2.93},{id:'annex',x:400,y:-98,angle:0})
 const visit=new Uint8Array(w*h),Q=new Int32Array(w*h)
 const start=index(list[0].x,list[0].y)
 let m=0,l=1;Q[0]=start;visit[start]=1
 while(m<l){
  const k=Q[m++]
  for(let j of [k-w,k+w,k-1,k+1])if(j>=0&&j<grid.length&&Math.abs(grid[j]-grid[k])<34&&!visit[j]){
   const x=x0+(j%w)/r,y=y0+Math.floor(j/w)/r
   if(!blocked(x,y,grid[j]/100)){visit[j]=1;Q[l++]=j}
   else visit[j]=2
  }
 }
 console.log(name,Math.round(l/(r*r))+'m2',list.length)
 for(const item of list){
  const {id,x,y,angle}=item,k=index(x,y)
  let dist=0
  for(let d=0;d<4;d+=.1){
   const dx=x+Math.sin(angle)*d,dy=y+Math.cos(angle)*d
   if(blocked(dx,dy,grid[k]/100)||Math.abs(grid[k]-grid[index(dx,dy)])>33)break
   dist=d
  }
  if(visit[k]!==1||blocked(x,y,grid[k]/100)||dist<.8)console.log(id,x,y,grid[k],visit[k],dist.toFixed(1))
  if(visit[k]===1&&!blocked(x,y,grid[k]/100))total++
 }
}
console.log('Connected targets',total,'/',rooms.length+2+tour.length)
if(total!==rooms.length+2+tour.length)process.exitCode=1
