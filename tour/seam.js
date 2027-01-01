// The street model and the Revit mall were surveyed in separate frames. Their
// entrances coincide after one shift, so either side can show the true other
// side through the doors and a visitor crosses without a cut.
//   mall = street + shift     (door 90101 -> door 90102)
import * as T from 'three'
import {gi} from './gi.js?v=105'
export const shift=new T.Vector3(25.585,9.8,-.111)
// Everything north of this line in the street model belongs to the entry plaza.
export const north=194
export const moved={value:new T.Vector4(0,0,0,0)}
// Where the mall model gives way to the street: the glazed entrance hall, then
// the galleries east of it, whose own front stands a little further out.
export const front={west:153.7,east:202.8,hall:195.55,rest:197.8}
const none={value:new T.Vector3()}
const still={value:new T.DataTexture(new Uint8Array([255,92,0,0]),1,1,T.RGBAFormat)};still.value.needsUpdate=true
const far={value:-900}
const pars='uniform vec4 seamMove;\n'
const vertex=`#include <project_vertex>
 if(seamMove.w>.5){
  vec4 seamAt=vec4(transformed,1.);
  #ifdef USE_INSTANCING
   seamAt=instanceMatrix*seamAt;
   float seamKey=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).y;
  #else
   float seamKey=dot(abs(modelMatrix[3].xy),vec2(1.))>1.?modelMatrix[3].y:(modelMatrix*seamAt).y;
  #endif
  if(seamKey>${north}.){
   mvPosition=viewMatrix*vec4((modelMatrix*seamAt).xyz+seamMove.xyz,1.);
   gl_Position=projectionMatrix*mvPosition;
  }
 }
`
const variants=new Map(),depths=new Map()
// Street geometry: open-sky light instead of the interior field, and the shift.
function variant(m,moves){
 const key=m.uuid+moves
 if(!variants.has(key)){
  const c=m.clone()
  c.defines={...m.defines}
  c.onBeforeCompile=function(s,r){
   m.onBeforeCompile.call(m,s,r)
   s.uniforms.giMix=gi.giOuter
   if('roomSeam' in s.uniforms)Object.assign(s.uniforms,{roomSeam:none,roomField:still,roomZ:far})
   if(moves){
    s.uniforms.seamMove=moved
    s.vertexShader=pars+s.vertexShader.replace('#include <project_vertex>',vertex)
   }
  }
  const prefix=m.customProgramCacheKey.bind(m)
  c.customProgramCacheKey=()=>prefix()+'|street'+(moves?1:0)
  c.userData={...m.userData,street:true}
  variants.set(key,c)
 }
 return variants.get(key)
}
function depth(m){
 const key=m.alphaTest?m.map.uuid:''
 if(!depths.has(key)){
  const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  if(key){d.map=m.map;d.alphaTest=m.alphaTest}
  d.onBeforeCompile=s=>{
   s.uniforms.seamMove=moved
   s.vertexShader=pars+s.vertexShader.replace('#include <project_vertex>',vertex)
  }
  d.customProgramCacheKey=()=>'seam-depth'
  depths.set(key,d)
 }
 return depths.get(key)
}
const grown=new WeakSet()
export function street(group,moves){
 for(const o of group.children){
  const m=o.material
  if(!m?.isMeshStandardMaterial||m.userData.street||/stream|sea|river|water/i.test(m.name))continue
  o.material=variant(m,moves)
  if(!moves)continue
  o.userData.shifts=true
  if(o.castShadow)o.customDepthMaterial=depth(m)
  // Culling must allow for either position.
  const reach=shift.length()+1
  for(const s of [o.isInstancedMesh?o.boundingSphere:null,o.geometry.boundingSphere])if(s&&!grown.has(s)){grown.add(s);s.radius+=reach}
 }
 if(moves)group.userData.street=true
}
export const setStreet=on=>moved.value.set(shift.x,shift.y,shift.z,on?1:0)
export const streetMoved=()=>moved.value.w>.5
