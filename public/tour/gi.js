// Path-traced indirect light, baked in Cycles from the same model.
// A 3D field holds light arriving from above, below and the sides, and a finer
// plan holds the floors. Direct sun stays live so its shadows remain crisp.
import * as T from 'three'
const blank3=new T.Data3DTexture(new Uint8Array(4),1,1,1);blank3.needsUpdate=true
const blank=new T.DataTexture(new Uint8Array(4),1,1);blank.needsUpdate=true
export const gi={
 giA:{value:blank3},giB:{value:blank3},giC:{value:blank3},giF:{value:blank},
 giBox:{value:new T.Vector4(0,0,1,1)},giH:{value:new T.Vector4(0,5,0,1)},giN:{value:new T.Vector4(1,1,1,0)},
 giSun:{value:new T.Matrix4()},giSunDir:{value:new T.Vector3(0,0,1)},giPad:{value:.05},
 giShift:{value:new T.Vector3()},giClip:{value:new T.Vector4(-1e6,1e6,1e6,1e6)},giOuter:{value:0},giHull:{value:0}
}
const pars=`
uniform highp sampler3D giA;uniform highp sampler3D giB;uniform highp sampler3D giC;uniform sampler2D giF;
uniform vec4 giBox;uniform vec4 giH;uniform vec4 giN;uniform mat4 giSun;uniform vec3 giSunDir;uniform float giPad;uniform vec3 giShift;uniform float giMix;uniform vec4 giClip;uniform float giHull;
vec3 giP;vec3 giQ;vec3 giFace;
float giLevel(float z){return clamp(floor((z-giH.x+.45)/giH.y),0.,giN.y-1.);}
// Deep halls hold many small lamps that the bake left out. Lift only what is
// nearly black, so lit rooms keep their contrast.
vec3 giLift(vec3 v){float l=dot(v,vec3(.3,.6,.1));return v+vec3(.2,.185,.16)*exp(-l*7.);}
vec3 giRead(vec3 p,vec3 n){
 float L=giLevel(p.z);
 float h=clamp((p.z-giH.x-L*giH.y-giH.z)*giH.w,0.,1.);
 vec3 q=vec3((p.xy-giBox.xy)*giBox.zw,(L*giN.x+.5+h*(giN.x-1.))/(giN.x*giN.y));
 vec4 a=texture(giA,q),b=texture(giB,q),c=texture(giC,q);
 vec3 w=n*n,v=n.z>0.?a.rgb:b.rgb;
 float turn=max(.12,1.+dot(n.xy,vec2(a.a,b.a)*2.-1.)/max(.05,length(n.xy)));
 return giLift(giN.z*(v*v*w.z+c.rgb*c.rgb*turn*(w.x+w.y)));
}
float giInside(){
 vec2 e=(giQ.xy-giBox.xy)*giBox.zw;e=min(e,1.-e)/giBox.zw;
 return giMix*giN.w*smoothstep(0.,2.,min(e.x,e.y))*step(giH.x-1.2,giQ.z)*(1.-smoothstep(34.,40.,giQ.z-giH.x));
}
vec3 giDiffuse(vec3 n){
 vec3 v=giRead(giQ+giFace*.36,n);
 float L=giLevel(giQ.z+.1),d=abs(giQ.z-giH.x-L*giH.y);
 float k=smoothstep(.8,.96,n.z)*(1.-smoothstep(.03,.09,d));
 if(k>0.){
  vec2 q=(giQ.xy-giBox.xy)*giBox.zw;q.y=(L+clamp(q.y,.001,.999))/giN.y;
  vec3 f=texture2D(giF,q).rgb;v=mix(v,giLift(giN.z*f*f),k);
 }
 return v;
}
// The packed models carry no true vertex normals. Offset the shadow lookup
// along the real face instead, which removes striping on walls and columns.
vec4 giShade(vec4 fallback){return giSun*vec4(giP+giFace*giPad*(1.+2.*(1.-abs(dot(giFace,giSunDir)))),1.);}
`
// Weigh sixteen neighbouring texels by distance. The stock filter counts them
// all alike, which leaves square steps along a sunlit edge on a nearby wall.
T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace(
 /(#if defined\( SHADOWMAP_TYPE_PCF \)\s+vec2 texelSize = vec2\( 1\.0 \) \/ shadowMapSize;)[\s\S]*?\* \( 1\.0 \/ 17\.0 \);/,
 `$1
 vec2 soft=shadowCoord.xy*shadowMapSize-.5,cell=floor(soft);soft-=cell;
 vec4 across=vec4(1.-soft.x,1.,1.,soft.x),along=vec4(1.-soft.y,1.,1.,soft.y);
 shadow=0.;
 for(int j=0;j<4;j++){
  float y=(cell.y+float(j)-.5)*texelSize.y;
  vec4 row=vec4(
   texture2DCompare(shadowMap,vec2((cell.x-.5)*texelSize.x,y),shadowCoord.z),
   texture2DCompare(shadowMap,vec2((cell.x+.5)*texelSize.x,y),shadowCoord.z),
   texture2DCompare(shadowMap,vec2((cell.x+1.5)*texelSize.x,y),shadowCoord.z),
   texture2DCompare(shadowMap,vec2((cell.x+2.5)*texelSize.x,y),shadowCoord.z));
  shadow+=along[j]*dot(row,across);
 }
 shadow/=9.;`)
// A face turned away from the sun is dark whatever the shadow map says.
const begin=T.ShaderChunk.lights_fragment_begin.replace('vDirectionalShadowCoord[ i ]','giShade(vDirectionalShadowCoord[ i ])')
 .replace(/\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap/,'( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0. ) ? getShadow( directionalShadowMap')
const setup=`
 giP=cameraPosition-vViewPosition*mat3(viewMatrix);
#ifndef GI_WHOLE
 // Beyond the front door the street model is the real one, from either side.
 if(giMix>.99&&giP.x>giClip.x&&giP.y>(giP.x<giClip.y?giClip.z:giClip.w))discard;
 // The street model's own rough rooms never show inside the surveyed mall.
 if(giHull>.5&&giMix<.01&&giP.z<15.&&giP.x<318.&&(giP.x>152.?giP.y<194.9:giP.x>100.&&giP.y>162.&&giP.y<191.))discard;
#endif
 giQ=giP+giShift;
 giFace=cross(dFdx(vViewPosition),dFdy(vViewPosition));
 giFace=giFace*inversesqrt(max(dot(giFace,giFace),1e-20))*mat3(viewMatrix);
 if(dot(giFace,cameraPosition-giP)<0.)giFace=-giFace;
 float giK=giInside();
`
const maps=T.ShaderChunk.lights_fragment_maps+`
#if defined(RE_IndirectDiffuse)
 if(giK>0.){
  vec3 giNorm=normal*mat3(viewMatrix);
  irradiance=mix(irradiance,PI*giDiffuse(giNorm),giK);
  iblIrradiance*=1.-giK;
  #if defined(RE_IndirectSpecular)
   vec3 giR=reflect(normalize(giP-cameraPosition),giNorm);
   vec3 giSpec=giRead(giQ+giFace*.36+giR*1.4,giR);
   // Keep a trace of the sky for glass and metal, scaled by what reaches here.
   float giSky=clamp(dot(giSpec,vec3(.33))*1.1,0.,1.);
   radiance=mix(radiance,mix(giSpec,radiance*giSky,.35),giK);
  #endif
 }
#endif
`
// A sliver seen edge-on has no measurable slope. Dividing by its zero area gave
// an invalid normal, which some graphics chips paint as a black dot.
const facing=T.ShaderChunk.normal_fragment_begin.replace('vec3 normal = normalize( cross( fdx, fdy ) );',
 'vec3 normal = cross( fdx, fdy );float normalArea = dot( normal, normal );normal = normalArea > 1e-30 ? normal * inversesqrt( normalArea ) : normalize( vViewPosition );')
export const adopted=new WeakSet()
const done=adopted,one={value:1}
export function adopt(root){
 root.traverse(o=>{
  if(!o.isMesh)return
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!m?.isMeshStandardMaterial||done.has(m))continue
   done.add(m)
   const before=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m)()
   m.onBeforeCompile=function(s,r){
    before.call(m,s,r)
    // A finish derived from an adopted one already carries the field.
    if(s.fragmentShader.includes('vec3 giRead('))return
    Object.assign(s.uniforms,gi,{giMix:one})
    s.fragmentShader=s.fragmentShader.replace('void main() {',pars+'void main() {')
     .replace('#include <lights_fragment_begin>',setup+begin)
     .replace('#include <lights_fragment_maps>',maps)
     .replace('#include <normal_fragment_begin>',facing)
   }
   m.customProgramCacheKey=()=>key+'|gi11'
   m.needsUpdate=true
  }
 })
}
const books=new Map()
async function read(name){
 const url=k=>new URL('./light/gi/'+name+k,import.meta.url).href
 const [res,plan]=await Promise.all([fetch(url('.bin?v=1')),new T.TextureLoader().loadAsync(url('.webp?v=1'))])
 if(!res.ok)throw Error('No light field '+name)
 const blob=await res.blob()
 const gzip=new Uint8Array(await blob.slice(0,2).arrayBuffer())[0]===31
 const raw=gzip?await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():await blob.arrayBuffer()
 const n=new DataView(raw).getUint32(0,true),info=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,n)))
 const [w,h,d]=info.size,count=w*h*d,src=new Uint8Array(raw,4+n)
 const field=k=>{
  const out=new Uint8Array(count*4)
  for(let c=0;c<4;c++){
   let p=(k*4+c)*count
   for(let row=0,i=c;row<h*d;row++)for(let x=0,v=0;x<w;x++,i+=4)out[i]=v=(v+src[p++])&255
  }
  const t=new T.Data3DTexture(out,w,h,d)
  t.format=T.RGBAFormat;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true
  return t
 }
 plan.flipY=false;plan.colorSpace=T.NoColorSpace;plan.generateMipmaps=false;plan.minFilter=T.LinearFilter;plan.needsUpdate=true
 const rest=()=>new Promise(done=>setTimeout(done,4)),A=field(0);await rest()
 const B=field(1);await rest()
 return {info,A,B,C:field(2),F:plan}
}
export const giKey=(field,night)=>{const k=/^(gallery|clinic)/.exec(field);return k?k[1]+(night?'-dusk':'-day'):null}
export function fetchLight(key){
 if(!key)return null
 if(!books.has(key))books.set(key,read(key).catch(e=>{books.delete(key);console.warn('Baked light unavailable',e);return null}))
 return books.get(key)
}
let current=null
export function useLight(book){
 current=book||null
 if(!book){gi.giN.value.w=0;return null}
 const {info,A,B,C,F}=book
 gi.giA.value=A;gi.giB.value=B;gi.giC.value=C;gi.giF.value=F
 gi.giBox.value.set(...info.box);gi.giH.value.set(...info.h);gi.giN.value.set(info.layers,info.levels,info.scale,1)
 return info
}
export const lightInfo=()=>current?.info||null
// Streets keep the open-sky light. Repeated ward floors reuse the typical floor.
export function lightOn(on,rise=0){
 if(!current)return
 gi.giN.value.w=on?1:0;gi.giH.value.x=current.info.h[0]+rise
}
export function sunFrame(sun){
 gi.giSun.value=sun.shadow.matrix
 gi.giSunDir.value.copy(sun.position).sub(sun.target.position).normalize()
 gi.giPad.value=Math.max(.012,1.5*(sun.shadow.camera.right-sun.shadow.camera.left)/sun.shadow.mapSize.x)
}
