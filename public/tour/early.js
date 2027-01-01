// Lay down depth alone before the real picture. Light, shadow and texture are then
// worked out once per pixel, for the surface that is actually seen there.
import * as T from 'three'
export const EARLY=6
const deep=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})
// Alternating single and instanced meshes would make the renderer look its program up each time.
const order=(a,b)=>(a.object.isInstancedMesh?1:0)-(b.object.isInstancedMesh?1:0)||a.z-b.z
// With no lamp in the depth pass, the renderer would take the lighting as changed and
// look every material up again in the real one, sixty times a second.
let turn=0
const lamps=scene=>{if(turn++%90===0)scene.traverse(o=>{if(o.isLight)o.layers.enable(EARLY)})}
export function early(gpu,scene,cam,draw){
 // The shadow map is refreshed by the first draw and must see everything.
 if(gpu.shadowMap.needsUpdate||early.off)return draw()
 lamps(scene)
 const sky=scene.background,mask=cam.layers.mask,clear=gpu.autoClear,auto=scene.matrixWorldAutoUpdate
 scene.background=null;scene.overrideMaterial=deep;cam.layers.set(EARLY)
 gpu.setOpaqueSort(order)
 try{gpu.render(scene,cam)}
 finally{scene.background=sky;scene.overrideMaterial=null;cam.layers.mask=mask;gpu.setOpaqueSort(null)}
 gpu.autoClear=false;scene.matrixWorldAutoUpdate=false
 try{draw()}finally{gpu.autoClear=clear;scene.matrixWorldAutoUpdate=auto}
}
// A phone's graphics chip sorts out by itself what is covered, and its processor
// feels every extra call: there these steps cost more than they give back.
export const pocket=matchMedia('(pointer:coarse)').matches
early.off=pocket
export const fine=/leaf|bark|textile|weave|vehicle|saddle/
// For the model pages: mark what may go into the depth picture.
export function settled(group){
 for(const o of group.children){
  const m=o.material
  if(o.isMesh&&!m.transparent&&!m.alphaTest&&!fine.test(m.name)){o.userData.solid=true;o.layers.enable(EARLY)}
 }
 return group
}
