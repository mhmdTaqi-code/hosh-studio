// Whatever is seen for the first time costs the driver a long moment: vertices are
// handed over and shaders are finished only on their first draw. Do that here, in
// small slices, so a visitor never walks into it.
import * as T from 'three'
const LAYER=5,done=new WeakMap()
export const breathe=()=>globalThis.scheduler?.yield?.()??new Promise(ok=>setTimeout(ok))
const beat=()=>new Promise(ok=>{let hit=false;const go=()=>{if(!hit){hit=true;ok()}};requestAnimationFrame(()=>setTimeout(go));setTimeout(go,60)})
const weight=(o,g)=>{
 let n=g.index?.array.byteLength||0
 for(const a of Object.values(g.attributes))n+=a.array?.byteLength||a.data?.array.byteLength||0
 return n+(o.isInstancedMesh?o.instanceMatrix.array.byteLength:0)
}
export function firstDraw(gpu,scene,cam,prime){
 const eye=new T.PerspectiveCamera()
 let target
 // Every look a mesh can wear, indoors and out.
 function looks(o){
  const u=o.userData,gs=new Set([o.geometry,u.indoors,u.outdoors]),ms=new Set([o.material,u.thin,u.fullGlass,u.lobbyGlass])
  const out=[]
  for(const g of gs)if(g)for(const m of ms)if(m){
   let known=done.get(g);if(!known)done.set(g,known=new Set())
   const key=m.uuid+(o.isInstancedMesh?o.uuid:'')
   if(!known.has(key)){known.add(key);out.push([o,g,m])}
  }
  return out
 }
 return async function(gently=false,only=null){
  const list=[]
  scene.traverse(o=>{if(o.isMesh&&(!only||only.has(o))&&!Array.isArray(o.material)&&!(o.isInstancedMesh&&!o.instanceMatrix.count))list.push(...looks(o))})
  if(!list.length)return
  target??=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType})
  scene.traverse(o=>{if(o.isLight)o.layers.enable(LAYER)})
  const most=gently?7e5:6e6
  let clock=performance.now()
  for(let i=0;i<list.length;){
   const back=[]
   let bytes=0
   for(let n=0;i<list.length&&(bytes<most&&n<(gently?10:80));n++){
    const [o,g,m]=list[i]
    // The same mesh can wear only one look at a time.
    if(back.some(b=>b.o===o))break
    i++
    if(prime)prime(o,g)
    bytes+=weight(o,g)
    const chain=[];for(let p=o;p;p=p.parent)if(!p.visible){p.visible=true;chain.push(p)}
    back.push({o,g:o.geometry,m:o.material,chain,cull:o.frustumCulled,count:o.count,range:[g,g.drawRange.start,g.drawRange.count]})
    o.geometry=g;o.material=m;o.frustumCulled=false;o.layers.enable(LAYER)
    g.setDrawRange(0,3);if(o.isInstancedMesh)o.count=1
   }
   eye.copy(cam,false);eye.layers.set(LAYER)
   const sun=gpu.shadowMap.needsUpdate,was=gpu.getRenderTarget()
   gpu.shadowMap.needsUpdate=false
   try{gpu.setRenderTarget(target);gpu.render(scene,eye)}catch(e){console.warn('First draw',e)}
   gpu.setRenderTarget(was);gpu.shadowMap.needsUpdate=sun
   for(const b of back.reverse()){
    const {o}=b
    b.range[0].setDrawRange(b.range[1],b.range[2])
    o.geometry=b.g;o.material=b.m;o.frustumCulled=b.cull;o.layers.disable(LAYER)
    if(o.isInstancedMesh)o.count=b.count
    for(const p of b.chain)p.visible=false
   }
   if(gently)await beat()
   else if(performance.now()-clock>40){await breathe();clock=performance.now()}
  }
 }
}
