// Draw architectural sections from the delivered geometry. These are visual
// plans, not eroded collision masks. Exact XY extents are shared by both maps.
import sharp from 'sharp'
import fs from 'node:fs'
import {buildings,bays,levelName,worldXY} from '../../public/nafas/circulation.js'
import {finish,paper,landscape} from './plan-style.mjs'
import {ponds} from '../../public/nafas/garden-pools.js'
import {plans} from '../../public/nafas/floorplans.js'
import {gardenRoot} from '../../public/nafas/ground-fix.js'
import {furnish} from '../../public/nafas/furnish.js'
const dir='public/nafas/data/'
const buf=fs.readFileSync((process.argv[2]||'..')+'/nafas.raw')
const [palette]=JSON.parse(fs.readFileSync((process.argv[2]||'..')+'/nafas-palette.json'))
const roots=JSON.parse(fs.readFileSync((process.argv[2]||'..')+'/roots.json')).map(gardenRoot)
const P=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4)
const outlines={art:[]}
furnish(null,outlines)
const tri=Array.from(plans,()=>[]),only=new Set(process.argv.slice(3))
for(let j=0;j<P.length;j+=10){
 const l=Math.min(P[j+1],P[j+4],P[j+7]),r=Math.max(P[j+1],P[j+4],P[j+7])
 const b=Math.min(P[j+2],P[j+5],P[j+8]),t=Math.max(P[j+2],P[j+5],P[j+8])
 const lo=Math.min(P[j+3],P[j+6],P[j+9]),hi=Math.max(P[j+3],P[j+6],P[j+9])
 if(lo>22.3||hi< -3.5)continue
 for(let n=0;n<plans.length;n++){
  const {z,bounds}=plans[n],x=bounds[0],y=bounds[1]
  if(plans[n].id==='level0'&&hi< -2.83&&lo> -3.4&&b< -6&&t> -44&&l<389&&r>351)tri[n].push(j+1)
  if(l>=x+bounds[2]||r<=x||b>=y+bounds[3]||t<=y||hi<z-.35||lo>z+1.46)continue
  tri[n].push(j+1)
 }
}
const fmt=x=>Math.round(x*100)/100
for(let n=0;n<plans.length;n++){
 const {id,z,bounds:[x,y,w,h]}=plans[n]
 if(only.size&&!only.has(id))continue
 if(id==='terrace')continue // traced from the roof and its actual stair treads by terrace.py
 const res=Math.min(43,Math.floor(2160/Math.max(w,h))),W=w*res,H=h*res
 const xy=(a,b)=>fmt(a-x)+' '+fmt(y+h-b)
 const inBox=(u,v,k=3)=>u>=x-k&&v>=y-k&&u<=x+w+k&&v<=y+h+k
 const ink='#153c40',ivory='#fcf9ef',teal='#40817b',bronze='#a87d48',beige='#e6dcc7'
 const S=[`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${w} ${h}">${paper}`]
 const poly=(points,color,stroke='none',sw=.06)=>S.push(`<polygon points="${points.map(p=>xy(...p)).join(' ')}" fill="${color}" stroke="${stroke}" stroke-width="${sw}"/>`)
 const line=(a,b,col,width=.067)=>S.push(`<path d="M${xy(...a)}L${xy(...b)}" stroke="${col}" stroke-width="${width}"/>`)
 const box=(f,u,v,a,b,col,edge,sw)=>poly([f(u-a/2,v-b/2),f(u+a/2,v-b/2),f(u+a/2,v+b/2),f(u-a/2,v+b/2)],col,edge,sw)
 const transform=({x,y,c,s})=>(u,v)=>[x+c*u-s*v,y+s*u+c*v]
 const layer=()=>({stone:[],passage:[],cool:[],wood:[],lawn:[]})
 const floor=layer(),lower=layer(),wall=[],low=[],glass=[]
 for(const i of tri[n]){
  const za=P[i+2]-z,zb=P[i+5]-z,zc=P[i+8]-z
  const mn=Math.min(za,zb,zc),mx=Math.max(za,zb,zc)
  if((mx<.28&&mn>-.35||id==='level0'&&mx< -3.5)&&mx-mn<.5){
   const a=P[i],b=P[i+1],c=P[i+3],d=P[i+4],e=P[i+6],f=P[i+7]
   const k=(c-a)*(f-b)-(d-b)*(e-a)
   const fill=finish(P[i-1],palette[P[i-1]])
   if(fill&&Math.abs(k)>.001&&(P[i-1]!==140||z<0))(mx< -3.5?lower:floor)[fill].push('M'+xy(a,b)+'L'+(k>0?xy(c,d)+' '+xy(e,f):xy(e,f)+' '+xy(c,d))+'Z')
   continue
  }
  if(mx<.39||mn>1.243)continue
  const section=mx>1.243?1.243:.433
  if(mn>=section||mx<=section)continue
  const points=[]
  for(let j=i;j<=i+6;j+=3){
   const k=j===i+6?i:j+3
   const a=P[j+2]-z,b=P[k+2]-z
   if((a<=section)===(b<=section))continue
   const r=(section-a)/(b-a)
   points.push([P[j]+(P[k]-P[j])*r,P[j+1]+(P[k+1]-P[j+1])*r])
  }
  if(points.length===2){
   const [a,b]=points
   if(Math.hypot(a[0]-b[0],a[1]-b[1])<.006)continue
   const arr=section<1?low:([1,6].includes(palette[P[i-1]][0])||[74,75,45,276].includes(P[i-1]))?glass:wall
   arr.push('M'+xy(...a)+'L'+xy(...b))
  }
 }
 const path=(a,stroke,sw,fill='none')=>{
  for(let j=0;j<a.length;j+=2500)S.push(`<path d="${a.slice(j,j+2500).join('')}" fill="${fill}" stroke="${stroke}" stroke-linejoin="round" stroke-linecap="round" stroke-width="${sw}"/>`)
 }
 function lay(data){
  for(const [key,a] of Object.entries(data))path(a,'url(#'+key+')',.026,'url(#'+key+')')
 }
 if(id==='level0'){
  S.push('<clipPath id="sunken"><polygon points="'+[[358.84,-6.52],[378.91,-9.48],[377.59,-18.41],[387.58,-19.88],[387.62,-42.6],[353.45,-42.6]].map(p=>xy(...p)).join(' ')+'"/></clipPath><g clip-path="url(#sunken)">')
  lay(lower)
  S.push('</g>')
 }
 lay(floor)
 path(low,'#b8aa90',.089)
 landscape({S,x,y,z,h,inBox,poly,line,box,transform},roots,ponds)
 for(const b of outlines.obstacles){
  if(!inBox(b.x,b.y)||b.l>z+1.7||b.u<z+.15)continue
  const u=b.w*2-.44,v=b.d*2-.44
  box(transform(b),0,0,u,v,Math.max(u,v)>1?'#e7d4b6':'#e1e8dc',Math.max(u,v)>1?'#9c815f':'#84968e',.054)
 }
 for(const part of outlines.parts.sort((a,b)=>(a.z+a.h/2)-(b.z+b.h/2))){
  const {x:X,y:Y,w:a,d:b,color}=part
  if(!inBox(X,Y,3)||part.z+part.h/2<z+.18||part.z-part.h/2>z+1.64)continue
  const fill=[0x406664,0x36645c,0x243337].includes(color)?'#8fafa6':
   [0x714530,0x382a22,0x72472e,0x574436].includes(color)?'#987653':
   [0x84623f,0xba8554,0xb37b4a].includes(color)?'#dbbc91':part.round?'#87a56e':'#e1cfb1'
  const local=transform({x:X,y:Y,c:Math.cos(part.a),s:Math.sin(part.a)})
  if(part.round)S.push('<circle cx="'+fmt(X-x)+'" cy="'+fmt(y+h-Y)+'" r="'+fmt(a*.5)+'" stroke="#767e60" fill="'+fill+'" stroke-width=".045"/>')
  else box(local,0,0,a,b,fill,'#816f54',.035)
 }
 // Heavy walls, thin glass and the building core remain legible at phone scale.
 path(wall,'#fffaf1',.24);path(wall,ink,.155);path(glass,teal,.107)

 for(const {x:X,y:Y,w,ca:c,sa:s,z:base} of bays){
  if(!inBox(X,Y)||Math.abs(base-z)>.42)continue
  const local=transform({x:X,y:Y,c,s})
  box(local,0,0,w-.03,.29,'#f5e7be')
  line(local(-w/2,0),local(w/2,0),bronze,.077)
  for(const k of [-1,1]){
   line(local(k*w/2,-.21),local(k*w/2,.21),bronze,.094)
   line(local(k*.07,.124),local(k*w*.451,.124),teal,.056)
   poly([local(k*w*.475,.124),local(k*w*.32,.018),local(k*w*.32,.23)],bronze)
  }
 }
 for(const c of buildings){
  if(!inBox(c.x,c.y,6))continue
  const index=c.z.findIndex(level=>Math.abs(level-z)<.41)
  if(index<0)continue
  const f=(u,v)=>worldXY(c,u,v)
  box(f,0,c.d/2,c.w,c.d,beige,ink,.18)
  if(c.sw)box(f,c.stair,c.d/2,c.sw,c.d-.07,ivory,ink,.092)
  if(c.sw)for(let a of [-1,1]){
   const u=c.stair+a*c.sw*.25
   for(let i=1;i<=11;i++)line(f(u-.24*c.sw,c.run*i/11),f(u+.24*c.sw,c.run*i/11),'#90856e',.073)
   line(f(u,.07),f(u,c.run),ink,.056)
   const y=a===1?c.run-.1:.1
   poly([f(u,y),f(u-.216,y-a*.392),f(u+.216,y-a*.392)],ink)
  }
  for(const x of c.lifts){
   box(f,x,1.16,2.11,2.23,'#d3e5de',ink,.105)
   for(const a of [-1,1])line(f(x-a,.16),f(x+a,2.2),teal,.077)
   line(f(x-.75,0),f(x+.75,0),bronze,.142)
  }
 }
 S.push('</svg>')
 await sharp(Buffer.from(S.join(''))).webp({lossless:true,effort:3}).toFile(dir+'floor-'+id+'.webp')
 console.log(id,tri[n].length,W,H)
}
