// Pyramidal viewer for architectural plates. Native tile border = 2 px.
export function detail(container,image,update){
 const layer=document.createElement('div'),behind=document.createElement('div')
 layer.className='optical';behind.className='setting'
 layer.dir='ltr'
 container.prepend(behind);container.append(layer)
 const fingers=new Map(),current=new Map()
 let active=null,photo={zoom:1,x:0,y:0},seq=0,lastDouble=0,mouse,focus,currentRAF=0,ticket=0
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
 const get=()=>photo
 // A click on a building detail enlarges that part of the source tile pyramid.
 let focusTicket=0
 const stopAim=()=>{if(focusTicket)cancelAnimationFrame(focusTicket);focusTicket=0}
 function aim(x,y,zoom){
  if(!active||container.hidden)return
  stopAim()
  const {w,h}=frame(),W=w/photo.zoom,H=h/photo.zoom
  const start=performance.now(),src={...photo},target=clamp(zoom,1,Math.max(3.15,Math.min(9,active.width/W*1.68||4)))
  const ex=(.5-x)*W*target,ey=(.5-y)*H*target
  const fast=matchMedia('(prefers-reduced-motion: reduce)').matches
  const step=t=>{
   const u=fast?1:clamp((t-start)/391,0,1),d=u*u*(3-2*u)
   photo.zoom=src.zoom+(target-src.zoom)*d;photo.x=src.x+(ex-src.x)*d;photo.y=src.y+(ey-src.y)*d
   adjust()
   focusTicket=u===1?0:requestAnimationFrame(step)
  }
  focusTicket=requestAnimationFrame(step)
 }
 container.addEventListener('pointerdown',stopAim,{passive:true})
 container.addEventListener('wheel',stopAim,{passive:true})
 function reset(info){
  stopAim()
  if(info!==active){
   seq++;cancelAnimationFrame(ticket);fingers.clear();mouse=null
   layer.replaceChildren();current.clear();active=info
   behind.style.backgroundImage=info?'url("'+info.src+'")':''
   if(!info)return
  }
  const {width:w,height:h}=container.getBoundingClientRect()
  photo={zoom:1,x:0,y:0}
  const box=frame()
  photo.x=(.5-(info?.focus?.[0]??.5))*box.w
  photo.y=(.5-(info?.focus?.[1]??.5))*box.h-(w<h?24:21)
  adjust()
 }
 function frame(){
  const {width:w,height:h}=container.getBoundingClientRect()
  const aspect=(active?.width||image.naturalWidth||16)/(active?.height||image.naturalHeight||9)
  // Start both long hospital plates with the complete elevation in frame.
  // Portrait and tablet displays can then enlarge locally up to each tile level.
  const W=(active?.elevation?Math.min(w*1.021,h*aspect*1.028):Math.max(w,h*aspect*(w<h?.692:.76)))*photo.zoom,H=W/aspect
  const cx=w*.5+photo.x,cy=h*.5+photo.y
  return {w:W,h:H,width:w,height:h,left:cx-W*.5,top:cy-H*.5}
 }
 function adjust(){
  if(!active||container.hidden)return
  let f=frame()
  const dx=Math.max(0,(f.w-f.width)/2),dy=Math.max(0,(f.h-f.height)/2),margin=f.width<f.height?26:22
  photo.x=clamp(photo.x,-dx,dx)
  photo.y=f.h<f.height?-(Math.min(margin,(f.height-f.h)/2)):clamp(photo.y,-dy,dy)
  f=frame()
  for(let el of [image,layer]){
   el.style.width=f.w+'px';el.style.height=f.h+'px'
   el.style.left=f.left+'px';el.style.top=f.top+'px'
   el.style.right='auto';el.style.bottom='auto'
  }
  container.classList.toggle('magnified',photo.zoom>1.273)
  update(f,photo)
  cancelAnimationFrame(ticket)
  ticket=requestAnimationFrame(()=>tiles(f,seq))
 }
 function tiles(f,serial){
  if(!active?.levels||serial!==seq)return
  const {side,levels,bleed,base}=active
  const requestWidth=f.w*Math.min(2,devicePixelRatio||1)*1.126
  const level=levels.findIndex(l=>l[0]>=requestWidth)
  const use=level<0?levels.length-1:level
  const [w,h,cols,rows]=levels[use]
  if(w<=image.naturalWidth){current.clear();layer.replaceChildren();return}
  const minX=clamp(Math.floor((-f.left/f.w*w-16)/side),0,cols-1)
  const maxX=clamp(Math.floor(((f.width-f.left)/f.w*w+16)/side),0,cols-1)
  const minY=clamp(Math.floor((-f.top/f.h*h-16)/side),0,rows-1)
  const maxY=clamp(Math.floor(((f.height-f.top)/f.h*h+16)/side),0,rows-1)
  const keep=new Set(),wanted=[]
  for(let j=minY;j<=maxY;j++)for(let i=minX;i<=maxX;i++){
   const key=use+'-'+i+'-'+j
   keep.add(key)
   if(current.has(key))continue
   const l=Math.max(0,i*side-bleed),t=Math.max(0,j*side-bleed)
   const tw=Math.min(w,(i+1)*side+bleed)-l,th=Math.min(h,(j+1)*side+bleed)-t
   const distance=Math.abs(l/w*f.w+f.left-f.width/2)+Math.abs(t/h*f.h+f.top-f.height/2)
   wanted.push({distance,l,t,tw,th,key})
  }
  for(const [key,t] of current)if(!keep.has(key)){t.remove();current.delete(key)}
  wanted.sort((a,b)=>a.distance-b.distance)
  for(const {key,l,t,tw,th}of wanted){
   const el=new Image()
   el.draggable=false;el.alt='';el.decoding='async'
   el.style.cssText='left:'+100*l/w+'%;top:'+100*t/h+'%;width:'+100*tw/w+'%;height:'+100*th/h+'%'
   current.set(key,el)
   el.onload=()=>{if(serial===seq&&current.get(key)===el){layer.append(el);requestAnimationFrame(()=>el.classList.add('ready'))}}
   el.src=base+key+'.jpg'
  }
 }
 function enlarge(factor,x,y){
  stopAim()
  const f=frame(),rect=container.getBoundingClientRect()
  const cx=x==null?f.width/2:x-rect.left,cy=y==null?f.height/2:y-rect.top
  const old=photo.zoom
  photo.zoom=clamp(old/factor,1,Math.max(3.15,Math.min(9,active.width*old/f.w*1.68||4)))
  const change=photo.zoom/old
  photo.x=(photo.x+f.width/2-cx)*change+cx-f.width/2
  photo.y=(photo.y+f.height/2-cy)*change+cy-f.height/2
  adjust()
 }
 const centre=()=>{
  const [a,b]=fingers.values()
  return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}:a
 }
 container.addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  container.setPointerCapture(e.pointerId)
  mouse=centre();focus=fingers.size===1?[mouse.x,mouse.y,performance.now()]:null
 })
 container.addEventListener('pointermove',e=>{
  if(!mouse||!fingers.has(e.pointerId))return
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  const next=centre()
  photo.x+=next.x-mouse.x;photo.y+=next.y-mouse.y
  if(next.d&&mouse.d)enlarge(mouse.d/next.d,next.x,next.y)
  else adjust()
  mouse=next
 })
 function up(e){
  if(!fingers.has(e.pointerId))return
  if(focus&&fingers.size===1&&Math.hypot(e.clientX-focus[0],e.clientY-focus[1])<5&&performance.now()-focus[2]<365&&e.type==='pointerup'){
   const now=performance.now()
   if(now-lastDouble<350){
    if(photo.zoom>1.5)reset(active);else enlarge(.422,e.clientX,e.clientY)
    lastDouble=0
   }else lastDouble=now
  }
  fingers.delete(e.pointerId);mouse=centre();focus=null
 }
 for(const k of ['pointerup','pointercancel','lostpointercapture'])container.addEventListener(k,up)
 container.addEventListener('wheel',e=>{
  e.preventDefault()
  const delta=clamp(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?320:1),-200,200)
  enlarge(Math.exp(delta*(e.ctrlKey?.009:.00162)),e.clientX,e.clientY)
 },{passive:false})
 return {reset,aim,enlarge,frame,get,adjust,clear:()=>reset(null)}
}
