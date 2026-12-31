// The close model shares its tyre centres, colour and orientation with the
// lighter city instance. Keep the original transform until the replacement loaded.
import * as T from 'three'
import {street,moved,streetMoved,shift,north} from './seam.js?v=103'
const paint=['f1f1ee','212429','878b91','626360','213650','992c27','ffb10a','8c6a43','b9ae9d'].map(k=>new T.Color('#'+k))
const B=new T.Matrix4(),C=new T.Matrix4(),aside=new T.Vector3()

// A soft occlusion lobe under the chassis plus four tire contacts. No screen
// texture, extra light or shadow pass. One translucent draw for nearby vehicles.
const sizes={
 pride:[3.935,1.605],saba:[3.935,1.605],corolla:[4.63,1.78],
 sonata:[4.9,1.86],prado:[4.925,1.98],sportage:[4.48,1.855],
 hilux:[5.33,1.8],bongo:[4.825,1.74],bus:[4.91,1.815]
}
const cushion=()=>new T.ShaderMaterial({
 transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
 uniforms:{seamMove:moved},
 vertexShader:`varying vec2 xy;uniform vec4 seamMove;void main(){
  xy=(uv-.5)*vec2(2.61,3.27);
  vec4 at=modelMatrix*instanceMatrix*vec4(position,1.);
  if(seamMove.w>.5&&(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).y>194.)at.xyz+=seamMove.xyz;
  gl_Position=projectionMatrix*viewMatrix*at;
 }`,
 fragmentShader:`varying vec2 xy;void main(){
   vec2 e=abs(xy);
   vec2 d=max(e-vec2(.674,.556),vec2(0.));
   float shadow=1.-smoothstep(0.,.91,length(d*vec2(1.47,.981)));
   float tread=length((e-vec2(.581,.825))*vec2(5.14,3.16));
   float wheels=1.-smoothstep(.398,1.18,tread);
   gl_FragColor=vec4(.023,.018,.014,min(.87,shadow*.658+wheels*.499));
 }`
})
export function motorpool(scene,load,refresh,lite,prepare){
 const byGroup=new Map(),display=new Map(),stock=new Map()
 const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1),cushion(),128)
 shadows.frustumCulled=false;shadows.visible=false;shadows.renderOrder=-6
 shadows.name='Tyres / contact';shadows.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(shadows)
 const previous=new T.Vector3(),cars=new T.Group()
 const capacity=lite?15:21
 cars.name='Baghdad / nearby vehicles'
 scene.add(cars)
 let loading=false,open=false,dirty=true,active=[],zoom=0
 function models(batch){
  for(const source of batch.children){
   const o=new T.InstancedMesh(source.geometry,source.material,capacity)
   if(source.material.name==='vehicle')o.setColorAt(0,paint[0])
   o.count=0;o.castShadow=source.castShadow;o.receiveShadow=true
   o.name='Street • '+source.name
   o.instanceMatrix.setUsage(T.DynamicDrawUsage)
   o.renderOrder=source.renderOrder
   o.frustumCulled=false;o.visible=false
   if(!stock.has(source.name))stock.set(source.name,[])
   stock.get(source.name).push(o);cars.add(o)
  }
  const signal=new T.InstancedMesh(new T.BoxGeometry(.143,.485,.115),new T.MeshStandardMaterial({color:0xffb52c,roughness:.32,emissive:0x683403}),capacity)
  signal.count=0;signal.frustumCulled=false;signal.visible=false
  stock.set('taxi',[signal]);cars.add(signal)
  street(cars,true)
 }
 function add(group){
  if(byGroup.has(group))return
  let listing=[],batches=new Map()
  for(const o of group.children){
   const m=/^Cars \/ (\w+) (\d+) (\d)/.exec(o.name)
   if(!m||m[3]==='0')continue
   const name=o.name
   if(!batches.has(name)){
    const n=o.isInstancedMesh?o.count:1,skip=new Uint8Array(n)
    const type=m[1],colour=paint[+m[2]]||paint[0],taxi=/cab|taxi/.test(name)
    const batch={skip,items:[]}
    batches.set(name,batch)
    o.updateMatrix()
    for(let j=0;j<n;j++){
     const matrix=new T.Matrix4()
     if(o.isInstancedMesh)o.getMatrixAt(j,matrix)
     else matrix.copy(o.matrix)
     const pos=new T.Vector3().setFromMatrixPosition(matrix)
     listing.push({batch,j,type,colour,taxi,matrix,pos})
    }
   }
   const row=batches.get(name)
   o.userData.hiSkip=row.skip;row.items.push(o)
  }
  if(!listing.length)return
  byGroup.set(group,listing);dirty=true
  if(!loading){
   loading=true
   load('motorpool',true).then(models).then(prepare).then(()=>{open=true;dirty=true;refresh()}).catch(()=>{})
  }
 }
 function tick(cam,force){
  const eye=cam.position
  if(!open)return
  if(!dirty&&!force&&previous.distanceToSquared(eye)<1.72&&zoom===cam.zoom)return
  dirty=false;previous.copy(eye);zoom=cam.zoom
  shadows.count=0
  const near=[],r2=(Math.min(1.78,Math.max(1,zoom))*(lite?28:38))**2
  for(const [g,a] of byGroup){
   if(!g.visible)continue
   for(const car of a){
    if(!car.batch.items[0].visible||!stock.has(car.type))continue
    let d=streetMoved()&&car.pos.y>north?aside.copy(car.pos).add(shift).distanceToSquared(eye):car.pos.distanceToSquared(eye)
    if(d<8041&&shadows.count<128){
     const [l,w]=sizes[car.type]||sizes.corolla
     B.makeScale(l*1.305,w*1.635,1).setPosition(0,0,.018)
     shadows.setMatrixAt(shadows.count++,C.multiplyMatrices(car.matrix,B))
    }
    if(car.batch.skip[car.j])d*=.768
    if(d<r2){car.d=d;near.push(car)}
   }
  }
  shadows.visible=shadows.count>0;if(shadows.visible)shadows.instanceMatrix.needsUpdate=true
  near.sort((a,b)=>a.d-b.d)
  if(near.length>capacity)near.length=capacity
  if(near.length===active.length&&near.every((e,i)=>e===active[i]))return
  for(const {batch,j} of active){
   batch.skip[j]=0
   for(const o of batch.items)if(!o.isInstancedMesh)o.layers.enable(0)
  }
  active=near
  for(const o of cars.children)o.count=0
  for(const {batch,j,type,colour,matrix,taxi}of near){
   batch.skip[j]=1
   for(const o of batch.items)if(!o.isInstancedMesh)o.layers.disable(0)
   for(const item of stock.get(type)){
    if(item.material.name==='vehicle')item.setColorAt(item.count,colour)
    item.setMatrixAt(item.count++,matrix)
   }
   if(taxi){
    const item=stock.get('taxi')[0]
    const z=stock.get(type).find(m=>m.material.name==='vehicle').geometry.boundingBox.max.z
    B.makeTranslation(.18,0,z+.052)
    item.setMatrixAt(item.count++,C.multiplyMatrices(matrix,B))
   }
  }
  for(const o of cars.children){
   o.visible=o.count>0
   if(o.visible){
    o.instanceMatrix.needsUpdate=true
    if(o.instanceColor)o.instanceColor.needsUpdate=true
   }
  }
 }
 return {add,tick,invalidate(){dirty=true}}
}
