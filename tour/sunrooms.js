import {lightField} from './transport.js?v=108'
import {gi} from './gi.js?v=105'
// Metric detail projections. No UV map is required on the native Revit triangles.
// The light field follows the actual built contours in metres.
import * as T from 'three'
const books=new Map(),lookups=new Map()
const blank=new T.DataTexture(new Uint8Array([255,92,0,0]),1,1,T.RGBAFormat)
blank.needsUpdate=true
const data={irr:{value:blank},window:{value:new T.Vector4(0,0,1,1)},z:{value:-900},dusk:{value:0}}
let redraw=()=>{}
const images=new Map()
export const stockOak=()=>img('oak').value
function img(k){
 if(!images.has(k)){
  const t=new T.TextureLoader().load(new URL('light/'+k+'.webp',import.meta.url).href,()=>redraw())
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=k.startsWith('crema')?8:4
  t.colorSpace=T.NoColorSpace
  images.set(k,{value:t})
 }
 return images.get(k)
}
const body=`
 varying vec3 roomWorld;
 uniform sampler2D roomTint;
 uniform sampler2D roomGrain;
 uniform sampler2D roomField;
 uniform vec4 roomWindow;
 uniform float roomZ;
 uniform float roomDusk;
 uniform vec4 roomBaked;
 uniform vec3 roomSeam;
 #ifdef ROOM_DETAIL
 uniform sampler2D millwork;
 uniform sampler2D millGrain;
 #endif
`
const matt=`
 vec3 rrP=roomWorld;
 vec3 rrA=cross(dFdx(rrP),dFdy(rrP));
 vec3 rrN=rrA*inversesqrt(max(dot(rrA,rrA),1e-22));
 vec3 rrAbs=abs(rrN);
 bool rrFlat=rrAbs.z>0.62;
 vec3 rrX=rrFlat?vec3(1.,0.,0.):vec3(-rrN.y,rrN.x,0.)/max(.01,length(rrN.xy));
 vec3 rrY=rrFlat?vec3(0.,1.,0.):vec3(0.,0.,1.);
 vec2 rrUV=vec2(dot(rrX,rrP),dot(rrY,rrP));
 #ifdef ROOM_STONE
  // Curved shells need a stable projection independent of a changing tangent.
  rrUV=rrFlat?rrP.xy:(rrAbs.x>rrAbs.y?rrP.yz:rrP.xz);
 #endif
 float rrFar=smoothstep(40.,131.,length(rrP-(cameraPosition+roomSeam)));
 float rrLift=smoothstep(0.,.83,rrAbs.z);
 float rrMicro=0.;
 vec2 rrNor=vec2(0.);
 #if defined(ROOM_TILE) || defined(ROOM_CLINIC)
  rrUV+=vec2(.443,.677);
  vec2 rrCoord=rrUV/vec2(1.32,1.09);
  vec2 rrFloor=floor(rrCoord);
  vec2 rrNoise=vec2(sin(dot(rrFloor,vec2(53.11,92.17))),cos(dot(rrFloor,vec2(73.551,91.174))));
  vec2 rrM=rrUV*vec2(.268,.268)+rrNoise*vec2(.186,.18);
  vec2 rrE=abs(fract(rrCoord+.5)-.5);
  vec2 rrAA=clamp(fwidth(rrCoord)*.65,vec2(.0007),vec2(.176));
  vec2 rrGap=vec2(1.)-smoothstep(vec2(0.),rrAA+.0021,rrE);
  float rrSeam=max(rrGap.x*.003/(.003+rrAA.x),rrGap.y*.003/(.003+rrAA.y));
  vec4 rrTex=texture2D(roomTint,rrM);
  float rrFace=rrTex.g-.7853;
  rrMicro=rrFace*1.386+rrNoise.x*.021-rrSeam*.47;
  rrNor=(texture2D(roomGrain,rrM).xy-.5)*.19;
  rrNor+=sign(fract(rrCoord+.5)-.5)*rrGap*.051*(1.-rrFar);
  #ifdef ROOM_CLINIC
   if(!rrFlat||mod(rrP.z+.094,5.)>.201){
    rrMicro=(texture2D(roomTint,rrUV*.542).g-.7853)*1.438;
    rrNor*=.14;
   }
  #endif
 #else
  vec2 rrM=rrUV*ROOM_SCALE;
  rrMicro=(texture2D(roomTint,rrM).g-ROOM_MEAN)*ROOM_WEIGHT;
  rrNor=(texture2D(roomGrain,rrM).xy-.5)*ROOM_RELIEF;
  #ifdef ROOM_DETAIL
    vec3 rrColour=diffuseColor.rgb;
    float rrBrown=smoothstep(.011,.096,rrColour.r-rrColour.b)*(1.0-smoothstep(.272,.686,rrColour.g));
    vec2 rrWood=vec2(rrUV.x*.491,rrUV.y*.323);
    float rrVeneer=texture2D(millwork,rrWood).g-.467;
    rrMicro=mix(rrMicro,rrVeneer*1.419,rrBrown);
    vec2 rrV=texture2D(millGrain,rrWood).xy-.5;
    rrNor=mix(rrNor,rrV*.341,rrBrown);
  #endif
 #endif
 diffuseColor.rgb*=1.+max(-.445,rrMicro)*mix(1.,.34,rrFar);
 vec2 rrLuv=(rrP.xy-roomWindow.xy)*roomWindow.zw;
 float rrH=rrP.z-roomZ;
 vec4 rrL=texture2D(roomField,clamp(rrLuv,vec2(.0001),vec2(.9999)));
 float rrMask=step(0.,min(min(rrLuv.x,rrLuv.y),min(1.-rrLuv.x,1.-rrLuv.y)))*smoothstep(-.38,-.047,rrH)*(1.-smoothstep(4.43,5.081,rrH));
 float rrLight=(rrL.y-.29)*rrMask;
 float rrGapH=max(0.,rrH);
 float rrHeight=smoothstep(.011,1.326,rrGapH);
 float rrAO=(1.-rrL.r)*(1.-rrHeight*.943)*rrMask;
 float rrCeil=1.-smoothstep(.012,.583,abs(rrH-ROOM_HEAD));
 float rrShadow=rrAO*1.031+.295*rrCeil*(1.-rrL.r)*rrMask;
 float rrWall=(1.-rrLift)*rrMask;
 float rrCove=smoothstep(1.146,ROOM_HEAD+.136,rrGapH)*rrWall;
 float rrLamp=rrL.z*rrMask;
 float rrWash=rrWall*min(.342,max(0.,rrLight))*(1.046*rrCove+.501*rrHeight);
 vec3 rrWarm=vec3(1.19,.954,.733);
 vec3 rrDay=vec3(.712,.878,1.17);
 vec3 rrMix=mix(rrWarm,rrDay,rrL.a*(1.-roomDusk)*.83);
 float rrGel=rrLight*.563+rrWash*.814;
 vec3 rrExpose=max(vec3(.242),(1.-rrShadow)*(1.+rrMix*rrGel));
 // Warm reflected light near wood, stone and terrazzo skirtings.
 diffuseColor.rgb*=mix(rrExpose*(1.+vec3(.107,.038,-.028)*rrWall*(1.-rrHeight)),vec3(1.),roomBaked.w);
`
const relief=`
 vec3 rrDn=(rrNor.x*rrX+rrNor.y*rrY)*(1.-rrFar);
 normal=normalize(normal+mat3(viewMatrix)*rrDn);
 roughnessFactor=clamp(roughnessFactor+.373*rrMicro-.045*rrLight,.146,1.);
`
const tone=`
 float rrPool=max(0.,rrLight)*(1.-rrAO);
 totalEmissiveRadiance+=diffuseColor.rgb*rrPool*rrMix*(.262+roomDusk*.19)*(1.-roomBaked.w);
 vec3 rrEye=normalize(cameraPosition+roomSeam-rrP);
 float rrAtFloor=(1.-smoothstep(.029,.086,abs(rrH)))*rrMask*rrLift;
 #if !defined(ROOM_TILE) && !defined(ROOM_CLINIC)
  rrAtFloor*=ROOM_OTHER;
 #endif
 #if defined(ROOM_TILE) || defined(ROOM_CLINIC) || defined(ROOM_PLAZA)
 if(rrAtFloor>.006&&rrEye.z>.123){
   // Reflect the ceiling plan in the finish. Falloff preserves the broad
   // reflected cove without drawing a dotted grid over adjacent walls.
   vec2 rrMirror=rrLuv-(rrEye.xy + rrNor*.177)*(ROOM_HEAD/max(rrEye.z,.124))*roomWindow.zw;
   float rrEdge=min(min(rrMirror.x,rrMirror.y),min(1.-rrMirror.x,1.-rrMirror.y));
   float rrPower=smoothstep(.001,.005,rrEdge)*(1.-smoothstep(7.,15.24,length(rrP-(cameraPosition+roomSeam))))*(1.-rrAO*.97);
   vec4 rrB=textureLod(roomField,rrMirror,1.047);
   vec4 rrC=textureLod(roomField,rrMirror,2.289);
   float rrSpot=mix(rrB.b,rrC.b,.58);
   float rrSkim=pow(max(0.,1.-rrEye.z),2.);
   float rrSpec=rrSpot*(.12+rrSkim*.243)*(1.-.45*roomBaked.w)+max(0.,rrC.g-.421)*.091*(1.-roomBaked.w);
   totalEmissiveRadiance+=vec3(1.,.788,.517)*rrAtFloor*rrPower*rrSpec*clamp(1.+rrMicro*1.171,.478,1.42);
   roughnessFactor=clamp(.315+rrMicro*.288,.195,.525);
 }
 #endif
 // Pools of grazing light from nearby fittings on vertical wall faces.
 totalEmissiveRadiance+=vec3(.092,.073,.054)*rrWash*rrPool*(1.-roomBaked.w);
`
const themes={
 wood:['walnut',.873,.398,1.449,.349,.368],
 tile:['crema',.268,.785,1.64,.18,.333],
 clinic:['crema',.268,.785,1.64,.18,.349],
 skin:['plaster',.206,.53,.461,.143,.532],
 public:['plaster',.61,.53,.528,.24,.638],
 saddle:['linen',2.475,.67,.67,.221,.447],
 fiber:['linen',.958,.67,1.379,.468,.804],
 facade:['concrete',.23,.447,.951,.336,.773],
 asphalt:['road',.269,.353,.81,.398,.873],
 path:['pavement',.249,.481,.861,.364,.743],
 earth:['stone',.171,.506,.865,.314,.884],
 cement:['concrete',.319,.448,1.178,.494,.732]
}
function choose(obj,group){
 const k=obj.name,m=obj.material.name
 if(m==='weave'||m==='textile')return 'fiber'
 if(m==='millwork')return 'wood'
 if(m==='saddle')return 'saddle'
 if(m==='onyx')return 'clinic'
 if(/^Time \/ /.test(k))return
 if(!['calcite','solid','surface-road','surface-concrete','surface-sand','surface-street','pearl','ramp'].includes(m))return
 if(/hiker|walker|fittings.*people|traffic|bentwood|foliage|leaf|glazing gasket|letters|gift box|army|adornments|^Signage/i.test(k))return
 if(/surface-road/.test(m)||/Asphalt|street paving|carriageway|road skin|road deck/i.test(k))return 'asphalt'
 if(m==='surface-sand'||/verges|planting bed|site fill|earthwork|topsoil|^terrain|landfill/i.test(k))return 'earth'
 if(m==='surface-concrete'||m==='surface-street'||/Vault|outer drums|Bratha|underpass|Piles|Piers|Viaduct|concrete pour/i.test(k))return 'cement'
 if(m==='calcite'&&/wooden terrace|Date weave|glazing and counters|Manawi Pasha|Terrace \/ Istikan/i.test(k))return 'wood'
 if(/Terrace \/ Date weave/i.test(k))return 'fiber'
 if(/Bustan|Manawi|Accessible walk|Quay limestone|plaza|pavement|walkways|walks and|street curbs|paths|pavers|piazza/i.test(k))return 'path'
 if(group==='H/structure'&&obj.userData.role==='plate')return 'tile'
 if(group==='H/inside'&&m==='calcite'&&/finishes|Lighting|Rugs|Arrival|Clinical|Waiting|Suite|floor|room|Recept|MRI/i.test(k))return 'clinic'
 if(/Loadbearing outline|polished floor|marble floor|^Plate +\//i.test(k))return 'tile'
 if(/fabric|curtains|cushion|linen|duvet|bed clothing|sofa|upholstery/i.test(k))return 'fiber'
 if(/inside|interior|equipment|structure|continuation|plan/.test(group))return 'public'
 if(group==='H/shell'&&!/Door/i.test(k))return m==='pearl'||/Soft corner|porous canopy|portico|ambulance screen|torsion|GFRC/i.test(k)?'skin':null
 if(/villa|mansur|hospital|masonry|residen|Urban footprints|Atifiya \/ |district|concrete|shop row|baghdad|baylon|facade|quay|karkh|blocks|roofs|perimeter|standing seam|walk-up|wards|houses|plaster|wall (face|palette)/i.test(k))return 'facade'
}
export function enrich(obj,group,lite,dirty){
 const theme=choose(obj,group)
 if(!theme){
  if(obj.material.name==='shine'){
   const src=obj.material,tag=/ceiling|Clinical|light|lighting|ceiling|coves|lamp|LED|luminous|lantern/i.test(obj.name)
   const key=src.uuid+'-lamp-'+tag
   if(!books.has(key)){
    const lum=src.clone()
    lum.emissive.setRGB(1.,.672,.379);lum.emissiveIntensity=tag?2.12:1.342
    lum.envMapIntensity=.431
    books.set(key,lum)
   }
   obj.material=books.get(key)
  }
  return
 }
 redraw=dirty
 const m=obj.material,head=group.startsWith('H/')?3.552:4.401,key=m.uuid+':'+theme+':'+lite+head
 if(books.has(key)){obj.material=books.get(key);return}
 const result=m.clone(),[base,scale,mid,gain,depth,rough]=themes[theme]
 result.name=m.name
 const previous=m.onBeforeCompile.bind(m),cache=m.customProgramCacheKey()
 const d={
   ROOM_HEAD:head,ROOM_OTHER:head===3.552?'0.0':theme==='public'?'.72':'0.0',ROOM_SCALE:scale.toFixed(4),ROOM_MEAN:mid.toFixed(4),
   ROOM_WEIGHT:gain.toFixed(4),ROOM_RELIEF:(depth*(lite?.55:1)).toFixed(4)
 }
 if(theme==='public'&&head>4)d.ROOM_PLAZA=1
 if(theme==='tile')d.ROOM_TILE=1
 if(theme==='clinic')d.ROOM_CLINIC=1
 if(theme==='skin'||theme==='facade')d.ROOM_STONE=1
 if(theme==='public'||(!lite&&theme==='path'))d.ROOM_DETAIL=1
 result.defines={...m.defines,...d}
 result.roughness=rough
 if(theme==='wood'){result.metalness=.057;result.envMapIntensity=1.218}
 if(theme==='tile'||theme==='clinic'){result.metalness=.058;result.envMapIntensity=.799}
 result.onBeforeCompile=(s,r)=>{
   previous(s,r)
   Object.assign(s.uniforms,{roomField:data.irr,roomWindow:data.window,roomZ:data.z,roomDusk:data.dusk,roomBaked:gi.giN,roomSeam:gi.giShift,
      roomTint:img(base),roomGrain:img(base+'N')})
   if(d.ROOM_DETAIL)Object.assign(s.uniforms,{millwork:img('oak'),millGrain:img('oakN')})
   s.vertexShader='varying vec3 roomWorld;uniform vec3 roomSeam;\n'+s.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec4 roomLocal=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      roomLocal=instanceMatrix*roomLocal;
    #endif
    roomWorld=(modelMatrix*roomLocal).xyz+roomSeam;
   `)
   s.fragmentShader=body+s.fragmentShader
       .replace('#include <color_fragment>','#include <color_fragment>\n'+matt)
       .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+relief+tone)
       .replace('#include <opaque_fragment>','#include <opaque_fragment>\n gl_FragColor.a=1.-rrAtFloor*.91;')
 }
 result.customProgramCacheKey=()=>cache+'|Metric|'+head+theme+(lite?'l':'f')
 books.set(key,result);obj.material=result
}
let request=0
export async function illumination(key,z,dirty){
 const floor=Math.round(z/5)
 if(key==='clinic2'&&[3,4,6,7,8].includes(floor))key+='-'+floor
 const token=++request
 data.irr.value=blank;data.z.value=-900
 if(key==='square'||!key){dirty();return}
 if(!lookups.has(key))lookups.set(key,(async()=>{
  const raw=await lightField(key)
  const [w,k]=new Uint32Array(raw,0,2),[x,y,res]=new Float32Array(raw,8,3)
  const t=new T.DataTexture(new Uint8Array(raw,24),w,k,raw.byteLength>=24+4*w*k?T.RGBAFormat:T.RGFormat)
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true
  t.needsUpdate=true
  return {t,window:new T.Vector4(x,y,res/w,res/k)}
 })())
 try{
  const entry=await lookups.get(key)
  if(request!==token)return
  data.irr.value=entry.t
  data.window.value.copy(entry.window)
  data.z.value=z
  dirty()
 }catch(e){console.warn(e)}
}
export const sundown=state=>data.dusk.value=state?1:0

