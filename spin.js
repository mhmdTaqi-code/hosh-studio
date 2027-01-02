// Three study models. Only the visible exterior is downloaded. A single clock draws
// one card at a time; all the depth work for the sunlight is done on its first draw.
import {beforeScene,resting,cooldown,pace} from './tour/preview-heat.js?v=2'
import {meshLane} from './tour/orbit-stream.js?v=112'
// Both fronts face the camera. Ease at each end to avoid a mechanical bounce.
function viewpoint(m){
 const wave=Math.sin(m.phase)
 if(m.river)return [.04+.57*wave,.81-.154*wave*wave]
 const angle=m.med?-.121+.507*wave:Math.PI+.054+.469*wave
 const tilt=m.med?.622-.054*wave*wave:.304+.047*wave
 return [angle,tilt]
}
const smallGPU=matchMedia('(pointer:coarse),(max-width:740px)')
const enqueue=meshLane(smallGPU.matches)
let inline=typeof Worker==='undefined'
async function decodeFront(blob){
 if(!inline){
  let worker
  try{
   worker=new Worker(new URL('./front-decode.js?v=112',import.meta.url),{type:'module'})
   return await new Promise((resolve,reject)=>{
    worker.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data)
    worker.onerror=e=>{e.preventDefault();reject(Error('Front worker unavailable'))}
    worker.onmessageerror=reject
    worker.postMessage(blob)
   })
  }catch{inline=true}
  finally{worker?.terminate()}
 }
 return (await import('./front-decode.js?v=112')).decodeFront(blob)
}
const still=matchMedia('(prefers-reduced-motion: reduce)')
// Keep the portfolio usable on data saver and browsers without 3D support.
// All cards share the module load, started only for a visible model.
const supportsModels=typeof WebGL2RenderingContext!=='undefined'&&typeof DecompressionStream!=='undefined'
let engine
function frontEngine(){
 return engine??=Promise.all([import('./tour/three.module.min.js'),import('./front-material.js?v=72')])
}
const panels=new Map()
let drawing=false,next=0,clock=0
const resize=new ResizeObserver(entries=>{for(const {target} of entries){const m=panels.get(target);if(m)m.size=true}wake()})
const watch=new IntersectionObserver(entries=>{
 for(const e of entries){
  const m=panels.get(e.target)
  if(!m)continue
  m.visible=e.isIntersecting
  startIfVisible(m)
 }
 wake()
})
function eligible(m){
 return m.visible&&!document.hidden&&panels.get(m.el)===m&&supportsModels&&!navigator.connection?.saveData&&!document.querySelector?.('#model[data-images=true]')
}
function startIfVisible(m) {
 if(m.start||!eligible(m))return
 m.start=true
 enqueue(async()=>{
  await prepare(m)
  // Let the card upload its buffers and paint before the next decode.
  if(smallGPU.matches&&m.ready&&m.visible)await new Promise(ok=>requestAnimationFrame(ok))
 },()=>eligible(m)).catch(()=>{if(panels.get(m.el)===m)unavailable(m)}).finally(()=>{
  if(!m.ready&&!m.failed){m.start=false;startIfVisible(m)}
 })
}
function unavailable(m) {
 m.failed=true
 m.ready=false
 m.canvas?.remove()
 m.renderer?.dispose()
 document.dispatchEvent(new Event('portfolio-model-error'))
}
function observe(){
 for(const [el,m] of panels)if(!el.isConnected||!el.hasAttribute("data-orbit")){
  m.canvas?.remove();m.renderer?.dispose();m.renderer?.forceContextLoss();resize.unobserve(el);watch.unobserve(el);panels.delete(el)
 }
 for(const el of document.querySelectorAll('[data-orbit]')){
  if(panels.has(el))continue
  const med=el.dataset.orbit==='hospital'
  const river=el.dataset.orbit==='nafas'
  panels.set(el,{el,med,river,phase:river?.41:med?-.82:2.21,last:0,size:true})
  watch.observe(el);resize.observe(el)
 }
 wake()
}
new MutationObserver(observe).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-orbit']})
observe()
function wake(){if(!drawing&&!document.hidden&&!cooldown()){drawing=true;requestAnimationFrame(tick)}}
for(const ev of ['visibilitychange','pageshow','preview-resume'])addEventListener(ev,()=>{for(const m of panels.values()){m.last=0;startIfVisible(m)}wake()})
const stopped=()=>document.querySelector('.project-motion')?.getAttribute('aria-pressed')==='true'
still.addEventListener('change',()=>{for(const m of panels.values())m.last=0;wake()})
document.addEventListener('portfolio-motion',()=>{for(const m of panels.values()){m.last=0;startIfVisible(m)}wake()})
function tick(now){
 if(document.hidden||cooldown()||document.querySelector('.plans-dialog,dialog[open],#model[data-images=true]')){drawing=false;return}
 const shown=Array.from(panels.values()).filter(m=>m.visible&&m.ready&&(!stopped()||m.size))
 if(!shown.length){drawing=false;return}
 if(now-clock>=pace(shown.length===1?(smallGPU.matches?59:47):(smallGPU.matches?31:24))){
  clock=now
  const m=shown[next++%shown.length]
  if(!resting())m.draw(now)
 }
 requestAnimationFrame(tick)
}
let cool
async function prepare(m){
 cool??=beforeScene({portfolio:true})
 const {med,el,river}=m
 m.source??=fetch(river?'./models/nafas-front.bin?v=113':'./models/'+el.dataset.orbit+'-front.bin?v=74',{priority:'low'}).then(result=>{
  if(!result.ok)throw Error('Unavailable model')
  return result.blob()
 })
 const [[T,{facade}],blob]=await Promise.all([frontEngine(),m.source])
 if(!eligible(m))return
 const {pos,colors,ix,normal,shade:ao,hw,hh,sphere}=await decodeFront(blob)
 await cool
 if(!eligible(m))return
 m.source=null
 const mesh=new T.BufferGeometry()
 mesh.setAttribute('position',new T.BufferAttribute(pos,3))
 mesh.setAttribute('normal',new T.BufferAttribute(normal,3))
 mesh.boundingSphere=new T.Sphere(new T.Vector3().fromArray(sphere),sphere[3])
 const packed=new T.InterleavedBuffer(colors,4)
 mesh.setAttribute('color',new T.InterleavedBufferAttribute(packed,3,0,true))
 mesh.setAttribute('finishType',new T.InterleavedBufferAttribute(packed,1,3,false))
 const occlusion=new T.DataTexture(ao,768,512,T.RedFormat)
 occlusion.magFilter=occlusion.minFilter=T.LinearFilter
 occlusion.needsUpdate=true
 mesh.setIndex(new T.BufferAttribute(ix,1))
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,1800)
 cam.up.set(0,0,1)
 const renderer=m.renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
 renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false
 renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.needsUpdate=true
 let broken=false
 renderer.debug.onShaderError=()=>{broken=true}
 const canvas=m.canvas=renderer.domElement
 canvas.setAttribute('aria-hidden','true')
 canvas.style.cssText='display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;background:radial-gradient(ellipse farthest-corner at 32% 19%,#ffffff,#e8edf4 58%,#cbd6e3);opacity:0;transition:opacity .45s'
 canvas.addEventListener('webglcontextlost',()=>{if(el.isConnected&&panels.get(el)===m)unavailable(m)})
 const sun=new T.DirectionalLight(0xffedd1,3.98)
 sun.position.set((med||river)?-351:352,(med||river)?-228:239,339)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-238,right:238,top:244,bottom:-238,near:70,far:940})
 sun.shadow.camera.updateProjectionMatrix()
 const resolution=matchMedia('(max-width:740px)').matches?1024:1536
 sun.shadow.mapSize.set(resolution,resolution);sun.shadow.bias=-.00009;sun.shadow.normalBias=.115;sun.shadow.radius=1.7
 const hemi=new T.HemisphereLight(0xd5e5ff,0xe9d8c9,1.27)
 hemi.position.set(0,0,350)
 const bounce=new T.DirectionalLight(0xd3e3ff,.46)
 bounce.position.set(med?280:-310,med?96:-133,185)
 scene.add(hemi,sun,bounce)
 const face=facade(occlusion,new T.Vector2(hw,hh),med)
 const volume=new T.Mesh(mesh,face);volume.castShadow=volume.receiveShadow=true;scene.add(volume)
 const floor=river?-2.45:med?-.734:.005,width=hw*2,length=hh*2
 const plinth=(w,h,z,d,color)=>{
   const base=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color}))
   base.position.z=z-d*.5;base.receiveShadow=base.castShadow=true;scene.add(base)
 }
 plinth(width,length,floor,3.25,0xcabca5);plinth(width-1,length-1,floor-3.25,1.14,0x513929)
 plinth(width,length,floor-4.39,2.14,0xad9273)
 // Shadow catcher on the table. The board edge is cut at the street, never through a building.
 const shade=new T.Mesh(new T.PlaneGeometry(width+100,length+100),new T.ShaderMaterial({
  transparent:true,depthWrite:false,vertexShader:'varying vec2 v; void main(){v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v; uniform vec2 dims; void main(){float d=length(max(abs(v)-dims,0.));gl_FragColor=vec4(.205,.152,.105,.28*exp(-d*.117)+.18*exp(-d*.055));}',
  uniforms:{dims:{value:new T.Vector2(width/2,length/2)}}}))
 shade.position.set(med?4:-4,med?3:-3,floor-6.56);scene.add(shade)
 const corners=[]
 for(const z of [floor-6.53,river?23:med?8:12])for(const i of [-1,1])for(const j of [-1,1])corners.push(new T.Vector3(i*width/2,j*length/2,z))
 if(!river)for(const z of med?[56]:[68,212])for(const i of [-1,1])for(const j of [-1,1])corners.push(new T.Vector3((med?78:-112)+i*(med?22:23),(med?10:-33)+j*(med?38:21),z))
 const point=new T.Vector3(),extent=new T.Box3()
 m.draw=now=>{
  if(m.size){
   const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return
   const d=Math.min(Math.max(devicePixelRatio,1.27),smallGPU.matches?1.55:1.85,1140/w,1090/h)
   renderer.setSize(Math.round(w*d),Math.round(h*d),false)
   m.aspect=w/h;m.size=false
  }
  if(!stopped()&&m.last)m.phase+=Math.min(250,now-m.last)*.000193
  m.last=now
  const [a,p]=viewpoint(m)
  cam.position.set(Math.sin(a)*660,-Math.cos(a)*660,Math.tan(p)*660)
  cam.lookAt(0,0,0);cam.updateMatrixWorld(true)
  extent.makeEmpty()
  for(const v of corners)extent.expandByPoint(point.copy(v).applyMatrix4(cam.matrixWorldInverse))
  const {min,max}=extent
  const h=.534*Math.max(max.y-min.y,(max.x-min.x)/m.aspect,river?110:med?169:248),cx=(min.x+max.x)*.5,cy=(min.y+max.y)*.5
  cam.left=cx-h*m.aspect;cam.right=cx+h*m.aspect;cam.top=cy+h;cam.bottom=cy-h;cam.updateProjectionMatrix()
  renderer.render(scene,cam)
  if(broken){unavailable(m);return}
  if(!canvas.parentNode){el.append(canvas);requestAnimationFrame(()=>canvas.style.opacity='1')}
 }
 m.ready=true;wake()
}
