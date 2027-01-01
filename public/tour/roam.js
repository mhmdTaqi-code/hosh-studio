// A model that is being turned is drawn smaller and joined to the frames before it,
// so it moves lightly and still looks sharp. The picture takes the same road as the
// resting one, which also spares the driver a second set of shaders: preparing
// those used to freeze the page the first time the model came to rest.
import * as T from 'three'
import {early} from './early.js?v=105'
import {settle} from './settle.js?v=105'
const plain=`uniform sampler2D picture;varying vec2 vUv;
 void main(){gl_FragColor=vec4(texture2D(picture,vUv).rgb,1.);
 #include <colorspace_fragment>
 }`
// Have the driver finish a part's shaders beside the running page, before its first draw.
let slate
export async function prepare(gpu,scene,cam,part){
 slate??=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType})
 const was=gpu.getRenderTarget()
 gpu.setRenderTarget(slate)
 let done
 try{done=gpu.compileAsync(part,cam,scene)}finally{gpu.setRenderTarget(was)}
 await Promise.race([done,new Promise(ok=>setTimeout(ok,6000))])
}
export function roam(gpu,cam,{pass,eye,shader,lite}){
 const float=gpu.extensions.has('EXT_color_buffer_float')||gpu.extensions.has('EXT_color_buffer_half_float')
 const joined=!lite&&float&&!new URLSearchParams(location.search).has('single')?settle(gpu,cam,T.HalfFloatType,1e9):null
 const quad=pass.children[0],u=shader.uniforms
 const make=fragmentShader=>new T.ShaderMaterial({uniforms:u,vertexShader:shader.vertexShader,fragmentShader,depthTest:false,depthWrite:false})
 u.kept={value:1}
 const encoded=make('uniform float kept;\n'+shader.fragmentShader.replace('#include <colorspace_fragment>','gl_FragColor.rgb=mix(1.055*pow(max(gl_FragColor.rgb,vec3(0.)),vec3(1./2.4))-.055,12.92*gl_FragColor.rgb,step(gl_FragColor.rgb,vec3(.0031308)));gl_FragColor.a=kept;'))
 const copy=make(plain),proj=new T.Vector2(),clip=new T.Vector2(),canvas=new T.Vector2()
 let now=null,last=null,graded=null,W=0,H=0,rested=null
 const buffer=(w,h)=>new T.WebGLRenderTarget(w,h,{samples:joined?0:Math.min(2,gpu.capabilities.maxSamples),depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType),minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 function size(){
  gpu.getDrawingBufferSize(canvas)
  if(canvas.x===W&&canvas.y===H)return
  W=canvas.x;H=canvas.y
  for(const t of [now,last,graded])t?.dispose()
  joined?.size(W,H)
  const k=joined?.72:1,w=Math.max(8,Math.round(W*k)),h=Math.max(8,Math.round(H*k))
  now=buffer(w,h);last=joined?buffer(w,h):null;rested=null
  graded=joined?new T.WebGLRenderTarget(w,h,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter}):null
 }
 function draw(scene,swift){
  const go=()=>gpu.render(scene,cam)
  if(swift)early(gpu,scene,cam,go);else go()
 }
 return {
  paint(scene,swift){
   size()
   if(!joined){
    gpu.setRenderTarget(now);draw(scene,swift);gpu.setRenderTarget(null)
    const was=u.picture.value;u.picture.value=now.texture;quad.material=copy
    gpu.render(pass,eye);quad.material=shader;u.picture.value=was
    return
   }
   ;[now,last]=[last,now]
   const w=now.width,h=now.height,p=cam.projectionMatrix.elements
   cam.updateMatrixWorld()
   joined.begin(w,h)
   try{gpu.setRenderTarget(now);draw(scene,swift)}finally{joined.end()}
   const keep=[u.picture.value,u.depthField.value,u.pixels.value.x,u.pixels.value.y]
   u.picture.value=now.texture;u.depthField.value=now.depthTexture;u.pixels.value.set(1/w,1/h);u.kept.value=1
   quad.material=encoded;gpu.setRenderTarget(graded);gpu.render(pass,eye);gpu.setRenderTarget(null)
   quad.material=shader;u.picture.value=keep[0];u.depthField.value=keep[1];u.pixels.value.set(keep[2],keep[3])
   proj.set(p[0],p[5]);clip.set(cam.far/(cam.far-cam.near),cam.far*cam.near/(cam.far-cam.near))
   joined.draw(graded.texture,now.depthTexture,(rested??last).depthTexture,proj,clip)
   rested=null
  },
  // The resting picture is the best start for the next turn.
  rest(target){
   if(!joined)return
   size()
   joined.seed(()=>{u.kept.value=6;quad.material=encoded;gpu.render(pass,eye);quad.material=shader;u.kept.value=1})
   rested=target
  }
 }
}
