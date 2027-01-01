import * as T from 'three'
const cube=new T.BoxGeometry(1,1,1)
const Z=new T.Vector3(0,0,1),pos=new T.Vector3(),scale=pos.clone(),rot=new T.Quaternion(),mat=new T.Matrix4()
export const limit=(x,a,b)=>Math.max(a,Math.min(b,x))
export const smooth=x=>x*x*(3-2*x)
export const moveTo=(a,b,d)=>a+limit(b-a,-d,d)
export const tau=Math.PI*2
export function finish(color,roughness=.58,metalness=.06,extra={}){
 return new T.MeshStandardMaterial({color,roughness,metalness,...extra})
}
// Moving parts leave a zero in the frame's alpha, so the joining pass does not
// look for them where they stood a moment ago. No other effect on the picture.
export function drifting(materials,on){
 for(const m of materials)if(!m.transparent){m.blending=T.NoBlending;m.opacity=on?0:1}
}
export function panelTexture(w,h,draw){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d')
 draw(ctx,w,h)
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
import {stockOak} from './sunrooms.js?v=105'
// Share the oak scan already used by the wall finishes. The sides of a
// BoxGeometry run the other way from its front: recreate vertical UVs in
// metres so narrow stiles never stretch the grain across a full panel.
export function veneer(color,grain=.64,silver=false){
 if(!silver){
  const m=finish(color,.437,.043,{map:stockOak(),envMapIntensity:.624})
  m.color.multiplyScalar(1.61)
  m.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`
     #include <uv_vertex>
     #if defined(USE_MAP) && defined(USE_INSTANCING)
       vec3 timberDim=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
       vec3 localM=position*timberDim;
       vec2 grainUV=abs(normal.x)>.5?localM.yz:(abs(normal.y)>.5?localM.xz:localM.xy);
       if(abs(normal.y)>.5 && timberDim.x>1.68*timberDim.z)grainUV=grainUV.yx;
       vMapUv=grainUV/vec2(1.68,2.173)+fract(instanceMatrix[3].xy*vec2(.389,.817));
     #endif
   `)
  }
  return m
 }
 const tex=panelTexture(192,512,(g,w,h)=>{
  let r=2913
  const seed=()=>((r=(Math.imul(1664525,r)+1013904223)>>>0)/4294967296-.5)
  const arr=g.createImageData(w,h)
  for(let y=0;y<h;y++){
   const grainY=seed()*8
   for(let x=0;x<w;x++){
    const k=4*(x+w*y),value=Math.round(224+grain*(grainY+seed()*12))
    arr.data.set([value,value,value,255],k)
   }
  }
  g.putImageData(arr,0,0)
 })
 return finish(color,.326,.63,{map:tex,envMapIntensity:1.24})
}
export function batches(root,dict,maximum=512){
 const items=new Map()
 function clear(){for(const item of items.values())item.count=0}
 function put(key,x,y,z,w,d,h,t=0){
  let item=items.get(key)
  if(!item){
   const m=dict[key]
   if(!m)throw Error(key)
   item=new T.InstancedMesh(cube,m,maximum)
   item.name=key;item.count=0;item.receiveShadow=true;item.castShadow=false
   item.instanceMatrix.setUsage(T.DynamicDrawUsage);item.frustumCulled=false
   item.renderOrder=m.transparent?4:0;items.set(key,item)
   root.add(item)
  }
  if(item.count>=item.instanceMatrix.count){
   const before=item.instanceMatrix
   const v=new Float32Array(before.array.length*2);v.set(before.array)
   item.instanceMatrix=new T.InstancedBufferAttribute(v,16).setUsage(T.DynamicDrawUsage)
  }
  if(t?.isQuaternion)rot.copy(t)
  else rot.setFromAxisAngle(Z,t)
  pos.set(x,y,z);scale.set(w,d,h)
  item.setMatrixAt(item.count++,mat.compose(pos,rot,scale))
 }
 function commit(){
  for(const item of items.values()){
   item.visible=item.count>0
   if(!item.visible)continue
   item.instanceMatrix.clearUpdateRanges?.()
   item.instanceMatrix.addUpdateRange?.(0,item.count*16)
   item.instanceMatrix.needsUpdate=true
  }
 }
 function axis(x,y,z,t){
  const c=Math.cos(t),s=Math.sin(t)
  return (key,a,b,h,w,d,r,turn=0)=>put(key,x+c*a-s*b,y+s*a+c*b,z+h,w,d,r,t+turn)
 }
 return {clear,put,axis,commit}
}
export function enamel(root,x,y,z,t,w,h,text,sub='',options={}){
 const txt=panelTexture(options.pixels||512,Math.max(60,Math.round((options.pixels||512)*h/w)),(g,W,H)=>{
  g.fillStyle=options.bg||'#1c2929';g.fillRect(0,0,W,H)
  g.textAlign='center';g.textBaseline='middle'
  function line(label,ht,py,tint){
   g.direction=/[\u0600-\u06ff]/.test(label)?'rtl':'ltr'
   g.font='600 '+Math.round(H*ht)+'px "Segoe UI", Tahoma, Arial, sans-serif'
   g.fillStyle=tint;g.fillText(label,W*.5,H*py,W*.916)
  }
  line(text,sub?.391:options.size||.591,sub?.328:.482,options.color||'#fff4d6')
  if(sub)line(sub,.216,.755,options.accent||'#dec291')
 })
 const mat=new T.MeshBasicMaterial({map:txt,toneMapped:false})
 const p=new T.Mesh(new T.PlaneGeometry(w,h),mat)
 p.rotation.order='ZXY';p.rotation.z=t;p.rotation.x=Math.PI*.5
 p.position.set(x,y,z);p.name=text
 root.add(p)
 return p
}
export function recycle(g){
 g.traverse(o=>{
  if(o.isInstancedMesh)o.dispose()
  else if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}
 })
 g.removeFromParent()
}
