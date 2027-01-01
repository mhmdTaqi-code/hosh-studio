// Composite the existing measured site and its approaches at matching
// resolution. Keep the original interior survey separate for registration.
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import sharp from 'sharp'
import {protectWalk} from './clearance.mjs'
import {streetLimits} from '../../public/nafas/frontage.js'
import {pools,turf,poolRadius,lawnWidth} from '../../public/nafas/waterline.js'
import {atlasBounds,bridges,traffic} from '../../public/nafas/alignment.js'
const [x0,y0,dx,dy]=atlasBounds,r=4,w=r*dx,h=r*dy,no=-32768
export async function riverwalk(grid,paper,dump,dst,historic,raw,trees){
 const Z=new Int16Array(w*h).fill(no),rgb=new Uint8Array(w*h*3)
 const index=(x,y)=>Math.round((x-x0)*r)+w*Math.round((y-y0)*r)
 for(let i=0;i<w*h;i++)rgb.set([49,99,106],i*3)
 function tile(x,y,z,col){
  const i=index(x,y)
  if(x>=x0&&x<x0+dx&&y>=y0&&y<y0+dy){
   Z[i]=z
   if(col)rgb.set(col,i*3)
  }
 }
 function polygon(points,z,col){
  const low=Math.ceil(Math.max(y0,Math.min(...points.map(p=>p[1])))*r)
  const high=Math.floor(Math.min(y0+dy,Math.max(...points.map(p=>p[1])))*r)
  if(high<low)return
  for(let i=low;i<=high;i++){
   const y=i/r,hit=[]
   let prev=points.at(-1)
   for(const p of points){
    if((prev[1]<=y&&p[1]>y)||(prev[1]>y&&p[1]<=y))hit.push(prev[0]+(p[0]-prev[0])*(y-prev[1])/(p[1]-prev[1]))
    prev=p
   }
   hit.sort((a,b)=>a-b)
   for(let n=0;n+1<hit.length;n+=2){
    for(let j=Math.max(x0*r,Math.ceil(hit[n]*r));j<=Math.min((x0+dx)*r,Math.floor(hit[n+1]*r));j++)tile(j/r,y,z,col)
   }
  }
 }
 const data=gunzipSync(fs.readFileSync('public/nafas/district.bin'))
 let offset=4
 const chunk=()=>{const p=offset;offset+=4+data.readUint32LE(offset);return data.subarray(p+4,offset)}
 const point=(a,i)=>[a.readInt16LE(i)*.05,a.readInt16LE(i+2)*.05]
 function terrain(z,c){
  const a=chunk()
  for(let j=0;j<a.length;j+=12){
   const tri=[point(a,j),point(a,j+4),point(a,j+8)]
   const height=tri[0][1]<-180?z:z===-4?4:z===-6?2:-6
   polygon(tri,height,c)
  }
 }
 terrain(-8,[230,215,181]);chunk()
 terrain(-6,[242,226,195]);terrain(-4,[174,169,152]);chunk()
 const cars=chunk(),blocks=chunk(),stems=chunk()
 for(let i=0;i<blocks.length;){
  const n=blocks[i],verts=[]
  i+=3
  for(let j=0;j<n;j++,i+=4)verts.push(point(blocks,i))
  i+=3*(n-2)
  polygon(verts,no,[155,130,105])
 }
 for(let i=0;i<cars.length;i+=6){
  const [x,y]=point(cars,i),a=cars.readInt16LE(i+4)*.001
  polygon([[-2.1,-.93],[2.1,-.93],[2.1,.93],[-2.1,.93]].map(([u,v])=>[x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a)]),no)
 }
 for(let i=0;i<stems.length;i+=6){
  const [x,y]=point(stems,i)
  polygon([[x-.25,y-.25],[x+.25,y-.25],[x+.25,y+.25],[x-.25,y+.25]],no)
 }
 // The pension directorate sits behind its garden on the Karkh shore.
 polygon([[-18.92,-12.3],[19.2,-12.3],[19.2,.15],[16.53,0],[16.53,18.26],[-16.53,18.26],[-16.53,0],[-18.92,0]].map(([u,v])=>[-431-.0941*u+.99556*v,-334-.99556*u-.0941*v]),no,[135,111,87])
 for(const [a,b] of [[-17,-6],[-1,8.1],[14.5,20]])polygon([[a,-14.9],[b,-14.9],[b,-12],[a,-12]].map(([u,v])=>[-431-.0941*u+.99556*v,-334-.99556*u-.0941*v]),no,[115,135,87])

 for(let y=-370;y<-327;y+=.25)for(let x=-594;x<-548;x+=.25)if(Math.hypot((x+571)*1.05,y+349)<16.2)tile(x,y,no,[142,159,113])
 // The historic souq extends beyond the detailed project sheet.
 // Project the same public paving, column feet, bookstalls and garden paths
 // as the mesh. The arcade remains accessible beneath its upper storeys.
 for(const [z,p] of historic[0])polygon(p,z,[237,220,187])
 for(const p of historic[1])polygon(p,18,[157,173,114])
 for(const p of historic[2])polygon(p,no,[168,134,94])
 for(const [x,y] of historic[3])polygon([[x-.235,y-.235],[x+.235,y-.235],[x+.235,y+.235],[x-.235,y+.235]],no)
 // Erode contextual edges only. The main plan is already clearance-tested.
 // Only a solid street obstruction needs clearance at a joint. An empty
 // pixel where the district mesh yields to a detailed floor is not a wall.
 const tmp=Z.slice(),obstacles=new Uint8Array(w*h)
 for(let i=0;i<tmp.length;i++)if(tmp[i]===no&&rgb[3*i]!==49)obstacles[i]=1
 for(let i=w+1;i<Z.length-w-1;i++)if(tmp[i]!==no&&(obstacles[i-1]===1||obstacles[i+1]===1||obstacles[i-w]===1||obstacles[i+w]===1)){Z[i]=no;obstacles[i]=2}
 for(let i=0;i<1696;i++){
  const b=index(-552,i/4-208)
  for(let j=0;j<4416;j++){
   const t=i*4416+j,at=b+j
   if(grid[t]===no&&paper[3*t]===49)continue
   // The source raster excludes the outer sample of every row and column
   // to test its 8 neighbours. At the sheet seam that one-cell ring is
   // padding, not a 25 cm wall across the square and the cross streets.
   if(grid[t]===no&&(i===0||j===0||i===1695||j===4415)&&Z[at]!==no){
    const adj=t+(i===0?4416:i===1695?-4416:j===0?1:-1)
    if(grid[adj]!==no&&Math.abs(grid[adj]-Z[at])<=32)continue
   }
   // The imported survey has a blank rectangular support under the city.
   // A support surface must never open a route through a context building.
   if(grid[t]!==no&&obstacles[at])continue
   if(grid[t]!==no&&(Z[at]===2||Z[at]===4)&&grid[t]<9)continue
   Z[at]=grid[t];rgb.set(paper.subarray(t*3,t*3+3),at*3)
  }
 }

 // Oval pedestrian refuge, pedestal, flagpoles and actual lamp positions.
 for(let y=212;y<=247;y+=.25)for(let x=-535;x<=-509;x+=.25){
  const u=x+522.1,v=y-229.6
  const r=Math.hypot(u/11.86,v/16.71)
  if(r<1)tile(x,y,18,[235,222,194])
  if(Math.hypot(u,v-7.95)<3.96)tile(x,y,no,[123,99,70])
 }
 for(const [u,v] of [[-5,6.8],[5,6.8],[-7.4,3.6],[7.4,3.6],[-6.9,-8],[6.9,-8]])polygon([[-.44,-.44],[.44,-.44],[.44,.44],[-.44,.44]].map(([s,t])=>[s+u-522.1,t+v+229.6]),no)
 streetLimits(points=>polygon(points,no,[128,104,83]))
 // Preserve the surveyed grade beneath low planting, but route around
 // pool copings, including a small shoulder allowance and cell radius.
 for(const [x,y] of turf){
  const d=lawnWidth/2
  for(let i=-d;i<=d;i+=.25)for(let j=-d;j<=d;j+=.25)rgb.set([146,166,110],3*index(x+i,y+j))
 }
 for(const [x,y] of pools)polygon(Array.from({length:96},(_,k)=>{
  const a=k*Math.PI/48
  return [x+(poolRadius+.39)*Math.cos(a),y+(poolRadius+.39)*Math.sin(a)]
 }),no,[73,139,149])

 for(const b of bridges){
  const vehicles=traffic.filter(k=>k.bridge===b.id)
  const xmin=Math.floor(Math.min(b.x,b.bx))-32,xmax=Math.ceil(Math.max(b.x,b.bx))+17
  for(let y=Math.floor(b.by)-b.fall-2;y<b.y+b.apron+4;y+=.25)for(let x=xmin;x<xmax;x+=.25){
   const [u,s]=b.local(x,y)
   if(s< -b.apron||s>b.run+b.fall||Math.abs(u)>b.w+.7)continue
   const a=Math.abs(u),i=index(x,y),main=s>=0&&s<=b.run
   const side=b.edge(s,u)
   if(a>side&&(!main||Z[i]!==no||side<b.w))continue
   const edge=main&&a>side-.41
   const kerb=a>b.r
   const z=Math.round(100*(b.height(s)+(kerb?.153*(.015+.985*b.ramp(s)):0)))
   const vehicle=!kerb&&vehicles.some(v=>Math.abs(s-v.s)<2.89&&Math.abs(u-v.u)<1.26)
   const pole=kerb&&a>side-.92&&!(b.id==='shuhada'&&u>0&&s<14)&&b.lamps.some(k=>Math.abs(k-s)<.46)
   Z[i]=(edge||vehicle||pole)?no:z
   rgb.set(edge?[68,100,87]:kerb?[239,214,170]:[169,168,156],i*3)
  }
 }
 for(const v of traffic)if(!v.bridge){
  polygon([[-2.57,-1.17],[2.57,-1.17],[2.57,1.17],[-2.57,1.17]].map(([u,t])=>[v.x+u*Math.cos(v.angle)-t*Math.sin(v.angle),v.y+u*Math.sin(v.angle)+t*Math.cos(v.angle)]),no)
 }
 protectWalk(raw,{w,h,r,x0,y0},Z,rgb,trees)
 // The water mask and bank edges must agree at the scale of a footstep.
 for(const b of bridges){
  for(const f of [-1,1]){
   let z=0
   for(let d=-b.apron-6;d<=b.run+b.fall+5;d+=.085){
    const east=b.id==='shuhada'&&f===1
    const shift=east?Math.min(1.17,.50+Math.max(0,d-10)*.057):1.15
    const [X,y]=b.p(f*(b.r+shift),d),x=east?Math.min(-509.98,X):X,zz=Z[index(x,y)]
    if(zz===no||Math.abs(zz-z)>34)throw Error('Interrupted bridge: '+b.id+' at '+x+','+y)
    z=zz
   }
  }
 }
 // The site survey ends on a horizontal sheet edge. No part of the
 // Tigris runs across the dry ground north of the river. Paint any
 // unassigned land cells as the lanes, keeping water and POIs intact.
 for(let y=Math.max(0,Math.floor((-60-y0)*r));y<h;y++)for(let i=y*w;i<(y+1)*w;i++){
  const k=i*3
  if(rgb[k]===49&&rgb[k+1]===99&&rgb[k+2]===106)rgb.set([242,226,195],k)
 }
 dump('walk',[Buffer.from(Z.buffer)],{w,h,x0,y0,r})
 await sharp(rgb,{raw:{width:w,height:h,channels:3}}).flip().resize(2700).webp({quality:90}).toFile(dst+'plan.webp')
}
