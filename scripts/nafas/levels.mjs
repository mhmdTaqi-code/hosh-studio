// Survey the floor and head-height obstacles separately for each storey of the cultural centre.
import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
import sharp from 'sharp'
const dir=process.argv[2]+'/',dest='public/nafas/data/',file=fs.readFileSync(dir+'nafas.raw')
const src=new Float32Array(file.buffer,file.byteOffset,file.length/4),r=6
for(const kind of ['heritage','hotel','diwan']){
const hotel=kind==='hotel',diwan=kind==='diwan'
const bounds=diwan?[-201,-118,486,440]:hotel?[-461,148,180,151]:[325,-50,600,460]
const part=[]
for(let i=0;i<src.length;i+=10){
 const x=src[i+1],y=src[i+2]
 if(diwan?x< -242||x> -98||y< -160||y> -24:hotel?x< -480||x> -414||y<130||y>200:x<302||x>450||y<-165||y>69)continue
 part.push(i)
}
const near=v=>Math.round(v*r)
for(const level of diwan?[0,1]:hotel?[1]:[-4,0,4,8,12,16,20]){
 // The river courtyard passes below two street-level bridges and runs
 // to the foot of the terraces. Keep this survey separate from the deck.
 const [x0,y0,w,h]=level===-4?[325,-147,600,1044]:bounds,N=w*h
 const prefix=diwan?'diwan':hotel?'hotel':'level',base=diwan?4*level:hotel?3.65:level+.8,wall=new Uint8Array(N),floor=new Int16Array(N).fill(-32768)
 function line(x,y,u,v){
  const n=Math.max(1,Math.ceil(1.8*Math.max(Math.abs(x-u),Math.abs(y-v))))
  for(let i=0;i<=n;i++){
   const a=Math.round(x+(u-x)*i/n),b=Math.round(y+(v-y)*i/n)
   if(a>=0&&b>=0&&a<w&&b<h)wall[b*w+a]=1
  }
 }
 for(const i of part){
  const a=src[i+3]-base,b=src[i+6]-base,c=src[i+9]-base,lo=Math.min(a,b,c),hi=Math.max(a,b,c)
  if(lo>1.95||hi<-.32)continue
  const u=(src[i+1]-x0)*r,v=(src[i+2]-y0)*r,dx=(src[i+4]-src[i+1])*r,dy=(src[i+5]-src[i+2])*r,ex=(src[i+7]-src[i+1])*r,ey=(src[i+8]-src[i+2])*r
  if(hi>.29&&hi-lo>.005){
   for(const z of [.33,.81,1.24,1.66,1.92]){
    if(hi<=z||lo>=z)continue
    const hits=[]
    for(let j=i+1;j<i+9;j+=3){
     const k=j===i+7?i+1:j+3,f=src[j+2]-base,g=src[k+2]-base
     if((f>z)===(g>z))continue
     const t=(z-f)/(g-f)
     hits.push((src[j]+(src[k]-src[j])*t-x0)*r,(src[j+1]+(src[k+1]-src[j+1])*t-y0)*r)
    }
    if(hits.length===4)line(...hits)
   }
  }
  const det=dx*ey-ex*dy
  if(Math.abs(det)<.001)continue
  for(let y=Math.max(0,Math.ceil(v+Math.min(0,dy,ey)));y<=Math.min(h-1,v+Math.max(0,dy,ey));y++)
   for(let x=Math.max(0,Math.ceil(u+Math.min(0,dx,ex)));x<=Math.min(w-1,u+Math.max(0,dx,ex));x++){
    const f=((x-u)*ey-(y-v)*ex)/det,g=((y-v)*dx-(x-u)*dy)/det
    if(f<-.00001||g<-.00001||f+g>1.00001)continue
    const z=a+f*(b-a)+g*(c-a),k=y*w+x
    if(z>.32&&z<1.93)wall[k]=1
    if(z>=-.18&&z<=.25&&hi-lo<.35)floor[k]=Math.max(floor[k],Math.round(100*(base+z)))
   }
 }
 const out=new Int16Array(N).fill(-32768),img=new Uint8Array(N*3)
 for(let i=0;i<N;i++){
  if(floor[i]>-3000&&[0,1,-1,w,-w,1+w,1-w,-1+w,-1-w].every(j=>wall[i+j]===0&&floor[i+j]>-3000))out[i]=floor[i]
  img.set(out[i]>-3000?[241,226,198]:wall[i]?[18,49,53]:floor[i]>-3000?[165,142,107]:[122,148,136],3*i)
 }
 const j=Buffer.from(JSON.stringify({x0,y0,w,h,r})),n=Buffer.alloc(4);n.writeUInt32LE(j.length)
 if(!diwan||level)fs.writeFileSync(dest+prefix+level+'.bin',gzipSync(Buffer.concat([n,j,Buffer.from(out.buffer)])))
 await sharp(img,{raw:{width:w,height:h,channels:3}}).flip().webp({quality:92}).toFile(dest+prefix+level+'.webp')
 console.log(prefix+level,out.reduce((n,z)=>n+(z>-3000),0)/36)
}
}
