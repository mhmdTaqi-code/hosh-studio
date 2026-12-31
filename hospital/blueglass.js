// Common blue neutral IGU for the conservatory, its returns and the curved
// inpatient bay. The tint is constant. Only sky, angle and transmission vary.
import * as T from 'three'
const cache=new Map()
export function insulating(src,side){
 const dir=side||src.name.slice(4)
 const frame=dir==='porch'?'south':dir
 const axis={roof:[0,0,1],north:[0,1,0],south:[0,-1,0],west:[-1,0,0],east:[1,0,0],bow:[.7,-.7,0],garden:[0,0,1]}[frame]
 if(!axis)return src
 const key=src.uuid+dir
 if(cache.has(key))return cache.get(key)
 const g=src.clone()
 g.name=dir==='garden'?'atrium-solar':'igu-'+dir
 g.side=T.DoubleSide
 g.vertexColors=false;g.color.set('#26566d')
 g.opacity=.85;g.roughness=.142;g.metalness=.37;g.envMapIntensity=1.105
 g.transparent=true;g.forceSinglePass=true;g.depthWrite=false
 g.onBeforeCompile=s=>{
  s.uniforms.iguExteriorAxis={value:new T.Vector3(...axis)}
  s.vertexShader='varying vec3 panePoint;\n'+s.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   vec4 paneLocal=vec4(transformed,1.);
   #ifdef USE_INSTANCING
    paneLocal=instanceMatrix*paneLocal;
   #endif
   panePoint=(modelMatrix*paneLocal).xyz;
  `)
  s.fragmentShader='varying vec3 panePoint;uniform vec3 iguExteriorAxis;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 rayToEye=cameraPosition-panePoint;
   float viewRange=max(.012,length(rayToEye));
   vec3 eyeDirection=rayToEye/viewRange;
   vec3 outside=iguExteriorAxis;
   #ifdef GLASS_BOW
    vec3 dU=cross(dFdx(panePoint),dFdy(panePoint));
    outside=dU*inversesqrt(max(1e-17,dot(dU,dU)));
    if(dot(outside,iguExteriorAxis)<0.)outside=-outside;
   #endif
   float exterior=smoothstep(-.058,.065,dot(rayToEye,outside));
   float farPane=smoothstep(5.,82.,viewRange);
   float grazing=pow(1.-clamp(abs(dot(eyeDirection,outside)),0.,1.),4.);
   float h=smoothstep(0.,12.,panePoint.z);
   vec3 shine=reflect(-eyeDirection,outside);
   float sky=(.493+.142*shine.x+.055*shine.y+.123*h+.097*shine.z);
   float cloud=sin(shine.x*5.2+shine.z*4.9+panePoint.x*.038+panePoint.y*.037);
   float joinLine=0.;
   vec2 coord=vec2(dot(panePoint.xy,vec2(-outside.y,outside.x))/1.49,panePoint.z/2.42);
   #if defined(GLASS_ROOF) || defined(GLASS_GARDEN)
    coord=(panePoint.xy-vec2(-107.39,87.984))*vec2(15./27.,29./63.416);
   #endif
   #ifdef GLASS_GARDEN
    vec2 seam=.5-abs(fract(coord)-.5);
    vec2 fw=clamp(fwidth(coord),vec2(.0001),vec2(2.));
    vec2 rim=1.-smoothstep(max(vec2(.0),vec2(.021)-fw*.56),vec2(.026)+fw*.59,seam);
    joinLine=max(rim.x,rim.y)*(.75-smoothstep(.09,.41,max(fw.x,fw.y))*.75);
   #endif
   float variation=fract(sin(dot(floor(coord),vec2(87.219,14.327)))*1587.15);
   float light=clamp(sky+.153*cloud+.071*(variation-.5),0.,1.);
   vec3 sampleSky=mix(vec3(.018,.059,.088),vec3(.064,.148,.204),light);
   sampleSky+=.104*grazing+vec3(.012,.016,.013)*smoothstep(-.15,.18,shine.z);
   sampleSky*=.925+.121*variation;
   // Reflect the warm low skyline in the polished glass rather than bleaching it.
   float edgeFade=(1.-smoothstep(.01,.115,abs(shine.z+.049)));
   sampleSky+=edgeFade*vec3(.042,.037,.023);
   // A restrained Fresnel highlight carries the actual filtered sky
   // across the blue IGU, without increasing its interior opacity.
   float mixGlass=.295+.13*grazing;
   #ifdef GLASS_BOW
    mixGlass=.218+.12*grazing;
   #endif
   vec3 reflected=mix(sampleSky,min(vec3(.312,.381,.447),outgoingLight),mixGlass);
   reflected=mix(reflected,vec3(.009,.025,.038),joinLine);
   outgoingLight=mix(outgoingLight,reflected,exterior);
   float trans=mix(.713,.918,farPane);
   #ifdef GLASS_PORCH
    trans=mix(.376,.556,farPane);
   #endif
   #ifdef GLASS_GARDEN
    trans=mix(.812,.967,farPane);
   #endif
   diffuseColor.a=mix(.112+min(.262,.384*grazing),min(.983,trans+grazing*.095),exterior);
   #include <opaque_fragment>
  `)
 }
 g.defines={...g.defines,['GLASS_'+dir.toUpperCase()]:1}
 g.customProgramCacheKey=()=> 'AtifiyaIGU3'+dir
 cache.set(key,g)
 return g
}
