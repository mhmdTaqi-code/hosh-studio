// The panorama is rendered in Cycles from one physical point, in equirectangular projection.
export async function panorama(host,src,{points:destinations=[],onGo=null,signal=null,start=0,altitude=-.107}={}){
 const image=new Image();image.src=src;await image.decode();signal?.throwIfAborted()
 const canvas=document.createElement('canvas')
 let yaw=start,pitch=altitude,fov=63,draw,kill,dirty=0,count=0
 const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'low-power'})
 if(gl){
  const T=await import('three');signal?.throwIfAborted()
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false,antialias:false})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.1,65)
  const texture=new T.Texture(image);texture.colorSpace=T.SRGBColorSpace;texture.needsUpdate=true;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
  const geo=new T.SphereGeometry(12,160,86);geo.scale(-1,1,1)
  const mat=new T.MeshBasicMaterial({map:texture})
  scene.add(new T.Mesh(geo,mat))
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1))
  let size=''
  draw=(w,h)=>{
   if(size!==w+':'+h){renderer.setSize(w,h,false);size=w+':'+h}
   camera.aspect=w/h;camera.fov=fov;camera.updateProjectionMatrix()
   camera.lookAt(-Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.sin(yaw)*Math.cos(pitch))
   renderer.render(scene,camera)
  }
  kill=()=>{texture.dispose();geo.dispose();mat.dispose();renderer.dispose();renderer.forceContextLoss()}
 }else{
  // Direction sampling for clients without WebGL2.
  const source=document.createElement('canvas')
  const w0=source.width=Math.min(4096,image.naturalWidth),h0=source.height=Math.floor(w0/2)
  const off=source.getContext('2d',{willReadFrequently:true})
  off.drawImage(image,0,0,w0,h0)
  const pixels=new Uint32Array(off.getImageData(0,0,w0,h0).data.buffer)
  const ctx=canvas.getContext('2d',{alpha:false})
  let prev
  draw=(w,h)=>{
   const q=Math.min(1,1120/w,780/h);w=Math.floor(w*q);h=Math.floor(h*q)
   if(canvas.width!==w||canvas.height!==h||!prev){canvas.width=w;canvas.height=h;prev=ctx.createImageData(w,h)}
   const cp=Math.cos(pitch),sp=Math.sin(pitch),ky=Math.tan(fov*Math.PI/360)*2/h
   const dest=new Uint32Array(prev.data.buffer)
   for(let j=0,k=0;j<h;j++){
    const v=(h*.5-j)*ky,dy=sp+cp*v,fw=cp-sp*v
    for(let i=0;i<w;i++,k++){
     const dx=(i-w*.5)*ky,lon=yaw+Math.atan2(dx,fw),lat=Math.atan2(dy,Math.sqrt(fw*fw+dx*dx))
     const u=((.5+lon/(2*Math.PI))%1+1)%1, y=clamp(Math.floor((.5-lat/Math.PI)*h0),0,h0-1)
     dest[k]=pixels[y*w0+Math.floor(u*w0)]
    }
   }
   ctx.putImageData(prev,0,0)
  }
  kill=()=>{source.width=1;source.height=1}
 }
 signal?.throwIfAborted()
 host.replaceChildren(canvas)
 const targets=destinations.map(([id,x,y,caption,short=false])=>{
  const el=document.createElement('button')
  el.className='spot orbital'+(short?' quiet':'')
  if(id==='almamoun'||id==='construction'){
   el.dataset.line=id==='almamoun'?'-1':'1'
   el.classList.add('leader')
  }
  el.hidden=true
  el.setAttribute('aria-label',caption)
  el.innerHTML='<span class="tag"></span><span class="dot"><svg aria-hidden="true"><use href="#i-plus"/></svg></span>'
  el.querySelector('.tag').textContent=caption
  el.onclick=()=>onGo?.(id)
  host.append(el)
  const a=(x-.5)*Math.PI*2,b=(.5-y)*Math.PI
  return {el,a,b,cb:Math.cos(b),sb:Math.sin(b)}
 })
 function locate(w,h){
  const focal=.5*h/Math.tan(fov*Math.PI/360),up=Math.sin(pitch),forward=Math.cos(pitch)
  const taken=[]
  for(const {el,a,cb,sb} of targets){
   const front=Math.cos(a-yaw)*cb
   const d=front*forward+sb*up
   if(d<.01){el.hidden=true;continue}
   const tip=w*.5+Math.sin(a-yaw)*cb*focal/d
   const direction=Number(el.dataset.line)||0
   const run=direction*Math.min(w*.159,Math.max(58,Math.min(92,41+focal*.04)))
   const x=tip+run,y=h*.5-(sb*forward-front*up)*focal/d
   const label=!el.classList.contains('quiet')
   el.hidden=x<31||x>w-31||y<(label?86:37)||y>h-37||taken.some(([i,j])=>Math.abs(i-x)<55&&Math.abs(j-y)<62)
   if(el.hidden)continue
   el.style.setProperty('--reach',Math.abs(run)+'px')
   el.style.left=x+'px';el.style.top=y+'px'
   el.classList.toggle('soft',x<107||x>w-107||taken.some(([i,j])=>Math.abs(i-x)<146&&Math.abs(j-y)<98))
   taken.push([x,y])
  }
 }
 const apply=()=>{dirty=0;let w=host.clientWidth,h=host.clientHeight;if(w&&h){draw(w,h);locate(w,h)}}
 const update=()=>{if(!dirty)dirty=requestAnimationFrame(apply)}
 const points=new Map()
 let last=0
 const pinch=()=>{const [a,b]=Array.from(points.values());return Math.hypot(a.x-b.x,a.y-b.y)}
 function zoom(r){fov=clamp(fov*r,27,94);update()}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});host.classList.add('dragging');if(points.size===2)last=pinch()}
 canvas.onpointermove=e=>{
  const p=points.get(e.pointerId);if(!p)return
  points.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(points.size>=2){let v=pinch();if(last>1&&v>1)zoom(last/v);last=v;return}
  const rate=fov*Math.PI/180/Math.max(1,host.clientHeight)
  yaw=(yaw-(e.clientX-p.x)*rate)%(2*Math.PI);pitch=clamp(pitch+(e.clientY-p.y)*rate,-1.517,1.517);update()
 }
 canvas.onpointerup=canvas.onpointercancel=e=>{points.delete(e.pointerId);last=0;if(!points.size)host.classList.remove('dragging')}
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.00092))}
 canvas.ondblclick=()=>{yaw=start;pitch=altitude;fov=63;update()}
 return {zoom,pan:(x,y)=>{yaw+=x*.0027*fov;pitch=clamp(pitch+y*.002*fov,-1.517,1.517);update()},resize:update,dispose:()=>{cancelAnimationFrame(dirty);kill();canvas.remove();for(const k of targets)k.el.remove();points.clear();host.classList.remove('dragging')}}
}
