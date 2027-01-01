// Keep the native target for stills. Cache at most one smaller motion buffer.
// Light falloff, edge contacts and floor reflections reuse the camera samples.
// No second scene camera, planar mirror pass, network frames or ray tracing.
import * as T from 'three'
import {waterGrade} from './hydro.js?v=105'
import {early} from './early.js?v=105'
import {settle} from './settle.js?v=105'
const vs=`
 varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const fs=`
 uniform sampler2D room;
 uniform highp sampler2D zTex;
 uniform vec3 up;
 uniform vec2 invSize;
 uniform vec2 proj;
 uniform vec2 clipZ;
 uniform float height;
 uniform float polished;
 uniform float indoor;
 uniform float fine;
 uniform float gain;
 uniform float night;
 uniform float glimmer;
 uniform float film;
 varying vec2 st;
 float luma(vec3 a){return dot(a,vec3(.2126,.7152,.0722));}
 float depth(vec2 t){return clipZ.y/(clipZ.x-texture2D(zTex,t).x);}
 vec3 at(vec2 t){return vec3((t*2.-1.)/proj,-1.)*depth(t);}
 vec3 filterAt(vec2 uv,float ring){
  return textureLod(room,uv,ring).rgb;
 }
 float border(vec2 s){
  vec2 b=min(s,1.-s);
  return smoothstep(.0,.051,min(b.x,b.y));
 }
 // Self contact / short range diffuse darkening in view space. Pixel radius
 // varies with physical distance and field of view. Discontinuities favour the
 // least inclined neighbour, keeping silhouettes free from black outlines.
 float contact(vec3 p,vec3 n,float seed){
  float d=-p.z;
  float reach=clamp(.102+d*.091,.102,1.48);
  float spread=clamp(.432*proj.y*reach/d/invSize.y,6.,72.);
  float a=seed*6.2831853;
  vec2 dir=vec2(cos(a),sin(a));
  float f=0.;
  int counts=fine>.5?20:12;
  #ifdef SMALL_GPU
   counts=fine>.5?14:7;
  #endif
  for(int i=0;i<22;i++){
   if(i>=counts)break;
   float k=(float(i)+.423)/float(counts);
   vec2 s=st+invSize*dir*(1.55+spread*k*k);
   vec3 v=at(s)-p;
   float r=max(.00001,length(v));
   float bias=.081+.00219/max(.014,r);
   float att=1.-smoothstep(.134,1.,r/reach);
   f+=max(0.,dot(n,v)/r-bias)*att;
   dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
  }
  float c=exp(-2.884*f/float(counts));
  return mix(1.,max(.325,c),1.-smoothstep(34.,99.,d));
 }
 // Perspective-correct intersection with the closest surface above a
 // horizontal finish. A miss fades back into the material's IBL.
 vec4 bounce(vec3 p,vec3 n,float noise){
  vec3 d=reflect(normalize(p),n);
  float eye=-p.z,prev=.015;
  vec2 hit=st;
  int counts=fine>.5?27:15;
  #ifdef SMALL_GPU
   counts=fine>.5?19:8;
  #endif
  float ok=0.;
  float march=.052,spread=.071;
  for(int j=0;j<27;j++){
   if(j>=counts)break;
   float f=(float(j)+1.)/float(counts);
   float k=.032+f*(.61+f*(2.74+12.*f));
   vec3 v=p+k*d;
   if(v.z>-.07)break;
   vec2 s=.5-.5*v.xy*proj/v.z;
   if(min(s.x,s.y)<.0||max(s.x,s.y)>1.)break;
   float test=depth(s)+v.z;
   if(test<0.&&test>-.19-(k-prev)*1.938-eye*.016){
    float a=prev,b=k;
    for(int jj=0;jj<4;jj++){
     float r=.5*(a+b);
     vec3 q=p+d*r;
     vec2 pt=.5-.5*q.xy*proj/q.z;
     if(depth(pt)+q.z<.0){b=r;s=pt;}else a=r;
    }
    vec3 nn=at(s);
    float err=abs(-nn.z+p.z+d.z*b);
    float above=dot(nn-p,up);
    ok=(1.-smoothstep(.018,.151+.029*b,err))*smoothstep(.012,.144,above);
    if(ok>.016){hit=s;march=b;break;}
   }
   prev=k;
  }
  if(ok<.01)return vec4(0.);
  float clarity=(1.-smoothstep(8.,15.5,march))*border(hit);
  spread=clamp(.513*march/max(1.,eye*.41),0.,1.);
  float mip=1.5+spread*3.1+fine*.29;
  vec2 fuzz=invSize*exp2(mip)*vec2(.23,.54);
  vec3 glass=filterAt(hit,mip)*.48+.26*(filterAt(hit+fuzz,mip)+filterAt(hit-fuzz,mip));
  return vec4(glass,clarity*ok);
 }
 // Warm light blooms locally with independent high-light rolloff. Low light
 // colours retain their hue instead of taking a grey lift.
 vec3 optic(vec2 uv,vec3 raw){
  vec3 iris=filterAt(uv,2.24);
  vec3 ring=filterAt(uv,3.972);
  vec3 broad=filterAt(uv,5.62);
  vec3 small=max(iris-vec3(.78,.738,.687),vec3(0.));
  vec3 wide=max(ring-vec3(.601,.588,.55),vec3(0.));
  vec3 aura=(small*.098+wide*.081+max(vec3(0.),broad-.614)*.102)*glimmer;
  vec3 edge=(raw-iris)*(.133+fine*.038);
  return raw+min(aura,vec3(.34))+clamp(edge,vec3(-.022),vec3(.036));
 }
 vec3 finish(vec3 c){
  c=max(c,vec3(0.));
  if(film>.5){
   // Filmic response for the baked interiors: open shadows, soft highlights.
   vec3 a=c*gain;
   a=(a*(2.51*a+.03))/(a*(2.43*a+.59)+.14);
   float g=luma(a);a=mix(vec3(g),a,1.06);
   vec2 e=st*2.-1.;
   return clamp(a*(1.015-.075*dot(e,e)),0.,1.);
  }
  // Soft shoulder over diffuse white, with a limited toe in deep shadows.
  c*=gain*mix(1.02,1.073,night);
  c*=mix(vec3(1.011,1.,1.004),vec3(1.047,1.026,1.043),indoor);
  float lum=luma(c);
  c*=mix(.702,1.08,smoothstep(.012,.614,lum));
  vec3 h=max(c-.617,vec3(0.));
  c=min(c,vec3(.617))+.388*h/(h+.385);
  float y=luma(c);
  c=mix(vec3(y),c,1.045);
  vec2 q=st*2.-1.;
  c*=1.018-.069*dot(q,q);
  return max(c,vec3(.0021));
 }
 // The soft field is computed once from the same depth buffer and filtered
 // on a 5-tap bilateral cross. The denoiser ignores the opposite side of a sill.
 uniform sampler2D visibilityAO;
 uniform vec2 aoDelta;
 float weightAO(vec2 uv,float Z){
  float diff=abs(Z-depth(uv));
  return 1./(1.+diff*diff*2804./max(.56,Z*Z));
 }
 float revealAO(float Z){
  vec2 shift=aoDelta*1.116;
  vec2 A=st+vec2(shift.x,.413*shift.y);
  vec2 B=st+vec2(-shift.x,-.413*shift.y);
  vec2 C=st+vec2(-.413*shift.x,shift.y);
  vec2 D=st+vec2(.413*shift.x,-shift.y);
  vec4 w=vec4(weightAO(A,Z),weightAO(B,Z),weightAO(C,Z),weightAO(D,Z));
  vec4 o=vec4(texture2D(visibilityAO,A).r,texture2D(visibilityAO,B).r,texture2D(visibilityAO,C).r,texture2D(visibilityAO,D).r);
  return (texture2D(visibilityAO,st).r*1.409+dot(w,o))/(1.409+dot(w,vec4(1.)));
 }
 void main(){
  vec3 p=at(st);
  vec4 rawSurface=textureLod(room,st,0.);
  vec3 color=rawSurface.rgb;
  // Reject isolated zero samples on bright continuous surfaces. A dark edge
  // or a rail has at least one dark neighbour, so leave those pixels alone.
  if(dot(color,color)<.00001){
   vec2 u=vec2(invSize.x,0.),v=vec2(0.,invSize.y);
   vec3 a=filterAt(st-u,0.),b=filterAt(st+u,0.);
   vec3 c=filterAt(st-v,0.),d=filterAt(st+v,0.);
   vec3 low=min(min(a,b),min(c,d)),high=max(max(a,b),max(c,d));
   if(luma(low)>.018&&luma(high-low)<.055+.38*luma(low))color=(a+b+c+d)*.25;
  }
  float noise=fract(52.982*fract(dot(floor(st/invSize),vec2(.06711056,.00583715))));
  vec3 col=optic(st,color);
  if(p.z> -99. && p.z<-.055){
   float shading=revealAO(-p.z);
   float coverage=(1.-smoothstep(.048,.144,abs(dot(p,up)+height)))*polished;
   float polishMask=1.-smoothstep(.34,.928,rawSurface.a);
   // Don't reconstruct four neighbouring positions on walls, sky or landscape.
   if(coverage*polishMask>.015 && height>.19 && p.z> -28.){
    vec2 du=vec2(invSize.x,0.);
    vec2 dv=vec2(0.,invSize.y);
    vec3 dx=at(st+du)-p,dy=at(st+dv)-p;
    vec3 sx=p-at(st-du),sy=p-at(st-dv);
    vec3 nn=cross(abs(dx.z)<abs(sx.z)?dx:sx,abs(dy.z)<abs(sy.z)?dy:sy);
    vec3 n=nn*inversesqrt(max(dot(nn,nn),1e-18));
    // end floor normal
    float floorWeight=coverage*polishMask*smoothstep(.923,.989,dot(n,up))*(1.-smoothstep(15.,28.,-p.z));
    if(floorWeight>.015){
     vec4 seen=bounce(p,up,noise);
     float f=pow(clamp(1.+dot(normalize(p),up),.0,1.),3.);
     float amount=(.109+.262*f)*seen.a*floorWeight;
     amount*=1.+.16*smoothstep(.44,.92,luma(seen.rgb));
     col=mix(col,seen.rgb,amount);
    }
   }
   col*=mix(vec3(.993,.997,1.),vec3(1.),shading)*shading;
  }
  gl_FragColor=vec4(finish(col),1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(noise-.5)*.0036;
 }
`
export function develop(gpu,cam,lite){
 const fineTouch=matchMedia('(pointer:coarse)').matches
 const gl=gpu.getContext()
 const hdr=gpu.extensions.has('EXT_color_buffer_float')&&gpu.extensions.has('OES_texture_float_linear')&&!fineTouch
 const fmt=hdr?gl.RGBA16F:gl.RGBA8
 const max=gl.getInternalformatParameter(gl.RENDERBUFFER,fmt,gl.SAMPLES)
 const samples=Math.min(gpu.capabilities.maxSamples,max?.[0]||0,fineTouch?0:lite?2:4)
 // One finished frame at rest can afford smooth edges on a phone too.
 const restSamples=fineTouch?Math.min(4,gpu.capabilities.maxSamples,max?.[0]||0):samples
 const pass=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const u={
  room:{value:null},zTex:{value:null},up:{value:new T.Vector3()},invSize:{value:new T.Vector2()},proj:{value:new T.Vector2()},
  clipZ:{value:new T.Vector2()},height:{value:1.61},indoor:{value:1},polished:{value:1},fine:{value:1},
  age:{value:0},night:{value:0},film:{value:0},gain:{value:1},glimmer:{value:hdr?1.134:.69}
 }
 const material=new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs,defines:fineTouch?{SMALL_GPU:1}:{},depthTest:false,depthWrite:false})
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);quad.frustumCulled=false
 pass.add(quad)
 // The same finish, stored in display values so frames can be joined afterwards.
 const encoded=new T.ShaderMaterial({uniforms:u,vertexShader:vs,defines:material.defines,depthTest:false,depthWrite:false,
  fragmentShader:'uniform float age;\n'+fs.replace('#include <colorspace_fragment>','gl_FragColor.rgb=mix(1.055*pow(max(gl_FragColor.rgb,vec3(0.)),vec3(1./2.4))-.055,12.92*gl_FragColor.rgb,step(gl_FragColor.rgb,vec3(.0031308)));gl_FragColor.a=age>0.?age:texture2D(room,st).a;')
   .replace('gl_FragColor.rgb+=(noise-.5)*.0036;','')})
 const wide=gpu.extensions.has('EXT_color_buffer_float')||gpu.extensions.has('EXT_color_buffer_half_float')
 const joined=wide&&!new URLSearchParams(location.search).has('single')?settle(gpu,cam,T.HalfFloatType):null
 let graded=null,shade=null,afterStill=false
 const visibility=new T.WebGLRenderTarget(1,1,{format:T.RedFormat,depthBuffer:false})
 const screenAO=new T.Scene()
 const raw=fs.slice(0,fs.indexOf('// Perspective-correct'))
 const stamp=fs.slice(fs.indexOf('vec2 du=vec2('),fs.indexOf('// end floor normal'))
 const shadow=raw+`
 void main(){
  vec3 p=at(st);
  float ao=1.;
  if(p.z> -94.&&p.z<-.049){
   ${stamp}
   vec3 a=fract(vec3(gl_FragCoord.xyx)*vec3(.1031,.103,.0973));
   a+=dot(a,a.yxz+33.334);
   float noise=fract((a.x+a.y)*a.z);
   ao=contact(p,n,noise);
  }
  gl_FragColor=vec4(ao,0.,0.,1.);
 }
 `
 const kernel=new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:shadow,defines:material.defines,depthWrite:false,depthTest:false})
 u.visibilityAO={value:visibility.texture}
 u.aoDelta={value:new T.Vector2()}
 const caster=new T.Mesh(quad.geometry,kernel);caster.frustumCulled=false
 screenAO.add(caster)
 
 let datum=0,w=0,h=0
 function buffer(width,height,aa){
  const r=new T.WebGLRenderTarget(width,height,{
   samples:aa,depthTexture:new T.DepthTexture(width,height,T.UnsignedIntType),
   type:hdr?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,
   minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter
  })
  r.texture.generateMipmaps=true
  r.texture.minFilter=T.LinearMipmapLinearFilter
  return r
 }
 let watcher=null,moving,still,travel,earlier,best=1,ratio=1,aa=samples
 function motion([scale,edges]){ratio=scale;aa=Math.min(samples,edges)}
 function resize(){
  const p=gpu.getDrawingBufferSize(new T.Vector2())
  if(p.x===w&&p.y===h)return
  w=Math.max(p.x,1);h=Math.max(p.y,1)
  best=Math.max(1.,Math.min(fineTouch?1.075:1.32,Math.sqrt((fineTouch?1.04e6:lite?1.59e6:2.86e6)/(w*h))))
  moving?.dispose()
  graded?.dispose();shade?.dispose();graded=shade=null
  travel?.dispose();travel=null;earlier?.dispose();earlier=null
  if(still&&still!==moving)still.dispose()
  moving=joined?null:buffer(w,h,samples);still=null
  joined?.size(w,h)
  const fraction=fineTouch?.52:lite?.651:.722
  visibility.setSize(Math.ceil(w*fraction),Math.ceil(h*fraction))
  u.aoDelta.value.set(1/visibility.width,1/visibility.height)
 }
 function lighting(ground,inside,polish,night,exposure=0){
  datum=ground
  u.indoor.value=inside?1:0
  u.polished.value=polish
  u.gain.value=inside?1.062:1.047
  u.night.value=night?1:0
  u.film.value=exposure?1:0
  if(exposure)u.gain.value=exposure
  waterGrade(u.film.value,u.gain.value,u.indoor.value,u.night.value)
 }
 function frame(target,fine){
  const base=cam.projectionMatrix.elements,view=cam.matrixWorld.elements
  u.height.value=cam.position.z-datum
  u.proj.value.set(base[0],base[5])
  u.clipZ.value.set(cam.far/(cam.far-cam.near),cam.far*cam.near/(cam.far-cam.near))
  u.up.value.set(view[2],view[6],view[10])
  u.fine.value=fine
  u.invSize.value.set(1/target.width,1/target.height)
 }
 // One light frame, joined to those before it on the full grid.
 function walkFrame(scene){
  const tw=Math.max(8,Math.round(w*ratio)),th=Math.max(8,Math.round(h*ratio))
  if(!travel||travel.width!==tw||travel.height!==th){
   travel?.dispose();earlier?.dispose();graded?.dispose();shade?.dispose()
   travel=buffer(tw,th,0);earlier=null
   graded=new T.WebGLRenderTarget(tw,th,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
   const f=fineTouch?.55:.7
   shade=new T.WebGLRenderTarget(Math.ceil(tw*f),Math.ceil(th*f),{format:T.RedFormat,depthBuffer:false})
  }
  // Keep the last depth too: it tells which surfaces have only now come into view.
  const last=earlier??buffer(tw,th,0)
  earlier=travel;travel=last
  frame(travel,0)
  joined.begin(tw,th)
  gpu.setRenderTarget(travel);early(gpu,scene,cam,()=>gpu.render(scene,cam))
  joined.end()
  watcher?.(travel.depthTexture,tw,th)
  u.room.value=travel.texture;u.zTex.value=travel.depthTexture
  const full=u.visibilityAO.value,step=u.aoDelta.value.clone()
  u.aoDelta.value.set(1/shade.width,1/shade.height)
  gpu.setRenderTarget(shade);gpu.render(screenAO,eye)
  u.visibilityAO.value=shade.texture
  quad.material=encoded;gpu.setRenderTarget(graded);gpu.render(pass,eye);quad.material=material
  gpu.setRenderTarget(null)
  u.visibilityAO.value=full;u.aoDelta.value.copy(step)
  const resumed=afterStill?still:null;afterStill=false
  joined.draw(graded.texture,travel.depthTexture,(resumed??earlier).depthTexture,u.proj.value,u.clipZ.value)
 }
 function paint(stop,scene,surfaces){
  if(!w)return
  cam.updateMatrixWorld()
  if(joined&&!stop)return walkFrame(scene)
  let target=moving
  // Never resize the canvas or dispose the native depth/colour targets on
  // pointer release. Reuse the same sampling grid across short pauses.
  if(!stop&&(ratio<1||aa!==samples)){
   const tw=Math.round(w*ratio),th=Math.round(h*ratio)
   if(!travel||travel.width!==tw||travel.height!==th||travel.samples!==aa){
    travel?.dispose()
    travel=buffer(tw,th,aa)
   }
   target=travel
  }
  if(stop&&(joined||best>1.093||restSamples!==samples))target=still??=buffer(Math.round(w*best),Math.round(h*best),restSamples)
  frame(target,stop?1:0)
  gpu.setRenderTarget(target)
  early(gpu,scene,cam,()=>gpu.render(scene,cam))
  gpu.setRenderTarget(null)
  u.room.value=target.texture;u.zTex.value=target.depthTexture
  gpu.setRenderTarget(visibility);gpu.render(screenAO,eye);gpu.setRenderTarget(null)
  if(stop){
   surfaces.image(pass,eye,target)
   joined?.seed(()=>{u.age.value=8;quad.material=encoded;gpu.render(pass,eye);quad.material=material;u.age.value=0})
   afterStill=!!joined
  }else{watcher?.(target.depthTexture,target.width,target.height);gpu.render(pass,eye)}
 }
 // Have the driver build these side by side while the models are still arriving.
 function build(list,target){
  const box=new T.Scene();for(const m of list)if(m)box.add(new T.Mesh(quad.geometry,m))
  gpu.setRenderTarget(target);gpu.compile(box,eye);gpu.setRenderTarget(null)
 }
 build([material,joined?.showing],null)
 build([kernel,joined&&encoded,joined?.joining],visibility)
 return {paint,resize,lighting,motion,shift:v=>joined?.shift(v),forget:()=>joined?.forget(),joins:!!joined,watch:f=>{watcher=f}}
}

