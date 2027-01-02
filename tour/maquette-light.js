import {early} from './early.js?v=105'
import {roam} from './roam.js?v=105'
import * as T from 'three'
import {develop} from './finish-pass.js?v=108'
import {flowCache} from './hydro.js?v=108'
import {skyProbe} from './sky-probe.js?v=1'
import {sunFrame} from './gi.js?v=105'
// View-space ambient occlusion, evaluated only when the camera is at rest.
const vertex=`
 varying vec2 vUv;
 void main(){
    vUv=uv;
    gl_Position=vec4(position.xy,0.,1.);
 }
`
const fragment=`
 uniform sampler2D picture;
 uniform sampler2D depthField;
 uniform mat4 invProjection;
 uniform vec2 pixels;
 uniform float scale;
 varying vec2 vUv;
 vec3 at(vec2 uv){
   float v=texture2D(depthField,uv).r;
   vec4 p=invProjection*vec4(uv*2.0-1.0,v*2.0-1.,1.);
   return p.xyz/p.w;
 }
 float occlusion(vec3 p){
   vec3 x=at(vUv+vec2(pixels.x,0.))-p;
   vec3 y=at(vUv+vec2(0.,pixels.y))-p;
   vec3 xx=p-at(vUv-vec2(pixels.x,0.));
   vec3 yy=p-at(vUv-vec2(0.,pixels.y));
   vec3 n=normalize(cross(abs(x.z)<abs(xx.z)?x:xx,abs(y.z)<abs(yy.z)?y:yy));
   float angle=fract(52.9821*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.28318;
   vec2 dir=vec2(cos(angle),sin(angle));
   float f=0.;
   float reach=min(9.,-.022*p.z);
   for(int i=0;i<18;i++){
     float fi=float(i)/17.;
     vec2 delta=pixels*floor(dir*(1.65+fi*fi*scale)+.5);
     vec3 d=at(vUv+delta)-p;
     float dist=max(.000012,length(d));
     float shadow=max(0.,dot(n,d)/dist-.082);
     f+=shadow*max(0.,1.0-dist/reach);
     dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
   }
   return clamp(1.-f*.129,.46,1.);
 }
 void main(){
   vec3 col=texture2D(picture,vUv).rgb;
   if(texture2D(depthField,vUv).r<.999998){
     vec3 p=at(vUv);
     col*=occlusion(p);
   }
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 }
`
import {resting} from './preview-heat.js?v=2'
export function light(gpu,scene,cam,lite,walk=false){
 const optic=walk?develop(gpu,cam,lite):null
 gpu.outputColorSpace=T.SRGBColorSpace
 gpu.shadowMap.enabled=true
 gpu.shadowMap.type=T.PCFShadowMap
 gpu.shadowMap.autoUpdate=false
 const clear=new T.Color('#f0ede5')
 scene.background=clear
 const probe=skyProbe(gpu,scene)
 if(!walk){
  const sky=new T.TextureLoader().load(new URL('./light/morning.webp',import.meta.url).href,()=>{
   probe(sky);window.dispatchEvent(new CustomEvent('baghdad-surface'))
  })
 }
 scene.environmentIntensity=.385
 const hemi=new T.HemisphereLight('#ebf4ff','#cfbda4',1.45)
 hemi.position.set(0,0,1)
 const fill=new T.DirectionalLight('#e3edff',.34)
 fill.position.set(-2,1,1.5)
 const sun=new T.DirectionalLight('#fff0dd',2.56)
 sun.castShadow=true
 sun.shadow.mapSize.setScalar(Math.min(gpu.capabilities.maxTextureSize,lite?1536:3072))
 sun.shadow.radius=2.3
 sun.shadow.bias=-.00014
 sun.shadow.normalBias=.092
 scene.add(hemi,sun,sun.target,fill)
 const floor=new T.Mesh(new T.PlaneGeometry(9000,9000),new T.ShadowMaterial({opacity:.14,transparent:true}))
 floor.receiveShadow=true;scene.add(floor)
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 target.samples=Math.min(gpu.capabilities.maxSamples,lite?(matchMedia("(pointer:coarse)").matches?0:2):4)
 target.texture.minFilter=T.LinearFilter;target.texture.magFilter=T.LinearFilter
 const pass=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const shader=new T.ShaderMaterial({uniforms:{
   picture:{value:target.texture},depthField:{value:target.depthTexture},
   invProjection:{value:cam.projectionMatrixInverse},pixels:{value:new T.Vector2()},scale:{value:20}
  },vertexShader:vertex,fragmentShader:fragment,depthWrite:false,depthTest:false})
 pass.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
 const walkless=walk?null:roam(gpu,cam,{pass,eye,shader,lite})
 let w,h,buffer
 function resize(width,height,ratio,travelRatio=ratio){
   if(optic){optic.resize();w=h=1;return}
   // Keep the depth and ambient-occlusion targets at their full dimensions.
   // Only the default framebuffer changes size between motion and rest.
   if(width&&height&&ratio){
    buffer={width,height,ratio,travelRatio,applied:0}
    w=Math.floor(width*ratio);h=Math.floor(height*ratio)
   }else{
    buffer=null
    const p=gpu.getDrawingBufferSize(new T.Vector2())
    w=p.x;h=p.y
   }
   target.setSize(w,h)
   shader.uniforms.pixels.value.set(1/w,1/h)
   shader.uniforms.scale.value=Math.min(34,Math.max(13,h*.024))
 }
 let domain=false,origin=new T.Vector3(),span=1,nominal=1
 const direction=new T.Vector3(.824,.593,1.008).normalize()
 function fit(centre,extent){
   origin.copy(centre);span=extent
   const sunCam=sun.shadow.camera,arm=894+extent*1.31
   sun.position.copy(centre).addScaledVector(direction,arm)
   sun.target.position.copy(centre)
   sun.target.updateMatrixWorld()
   sunCam.left=-extent;sunCam.right=extent;sunCam.top=extent;sunCam.bottom=-extent
   sunCam.near=1;sunCam.far=arm*2.07
   const pitch=2*extent/sun.shadow.mapSize.x
   sun.shadow.normalBias=Math.min(.61,pitch*.406)
   sun.shadow.bias=-Math.max(.000003,Math.min(.00021,.208*pitch/(arm*2)))
   sun.shadow.radius=domain?1.57:1.874
   sunCam.updateProjectionMatrix()
   sunFrame(sun)
   gpu.shadowMap.needsUpdate=true
 }
 function exposure(look,width,ground,city,inside=false,cafe=false,court=false){
   direction.set(...(court?[.193,.49,1.32]:cafe?[.153,.922,1.323]:[.824,.593,1.008])).normalize()
   floor.visible=!city
   floor.position.z=ground
   domain=city&&!inside
   nominal=Math.max(12,width*1.317)
   fit(look,nominal)
   sun.intensity=inside?2.36:3.075;hemi.intensity=inside?1.65:.982
   scene.background=clear
   gpu.shadowMap.needsUpdate=true
 }
 const surfaces=flowCache(gpu,scene,cam,lite),quick={on:false}
 function paint(still,targetPoint,cameraOnly=false,motionScale=1){
   if(resting()){surfaces.stop();return}
   surfaces.stop()
   if(still&&domain&&targetPoint){
    const room=cam.position.distanceTo(targetPoint)*Math.tan(cam.fov*Math.PI/360)*Math.max(1.04,cam.aspect)
    const cover=Math.max(71,Math.min(2700,Math.max(Math.min(nominal,245),room*1.568)))
    if(origin.distanceTo(targetPoint)>span*.183||cover>span*1.18||cover<span*.635)fit(targetPoint,cover)
   }
   if(!w||!h)return
   // After the sun has been refitted, so that all casters are there when it needs them.
   quick.cull?.()
   if(optic){optic.paint(still,scene,surfaces);return}
   if(buffer){
    const ratio=still?buffer.ratio:buffer.travelRatio*motionScale
    if(buffer.applied!==ratio){
     gpu.setDrawingBufferSize(buffer.width,buffer.height,ratio)
     buffer.applied=ratio
    }
   }
   if(!still){
    walkless.paint(scene,quick.on)
    return
   }
   gpu.setRenderTarget(target)
   if(quick.on)early(gpu,scene,cam,()=>gpu.render(scene,cam));else gpu.render(scene,cam)
   gpu.setRenderTarget(null)
   surfaces.image(pass,eye,target)
   walkless.rest(target)
 }
 return {quick,resize,exposure,paint,probe,motion:optic?.motion,joins:!!optic?.joins,shift:v=>optic?.shift(v),forget:()=>optic?.forget(),watch:f=>optic?.watch(f),sun,hemi,fill,lighting:optic?.lighting}
}
