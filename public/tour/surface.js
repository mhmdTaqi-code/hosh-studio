import * as T from 'three'
// The shadow atlas is smaller than the survey. A lamp edge must not appear as
// a different land finish, even when the view is panned beyond the landmark.
const field = T.ShaderChunk.shadowmap_pars_fragment.replace(
 'return mix( 1.0, shadow, shadowIntensity );',
 'vec3 border = min(shadowCoord.xyz, vec3(1.0) - shadowCoord.xyz);\n'+
 'float cover = smoothstep(.001,.135,min(border.x,border.y)) * smoothstep(.0,.075,border.z);\n'+
 'return mix( 1.0, shadow, shadowIntensity * cover );'
)
let lime
function tabashir(){
 if(lime)return lime
 lime=new T.TextureLoader().load(new URL('./light/tabashir.webp',import.meta.url).href,()=>window.dispatchEvent(new CustomEvent('baghdad-surface')))
 lime.wrapS=lime.wrapT=T.MirroredRepeatWrapping;lime.anisotropy=4
 return lime
}
let clayMap
function deltaSoil(){
 if(clayMap)return clayMap
 // Ground albedo as linear data. The painted survey sets the warm datum.
 const tex=clayMap=new T.TextureLoader().load(new URL('./light/alluvium.jpg',import.meta.url).href,()=>window.dispatchEvent(new CustomEvent('baghdad-surface')))
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 return tex
}
let buff
function facingBrick(){
 if(buff)return buff
 const t=buff=new T.TextureLoader().load(new URL('./light/baghdad-buff.webp',import.meta.url).href,()=>window.dispatchEvent(new CustomEvent('baghdad-surface')))
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.anisotropy=4
 return t
}
let map
function grit(){
 if(map)return map
 const n=256, pix=new Uint8Array(n*n)
 let v=713573
 for(let j=0;j<n*n;j++){
  v^=v<<13;v^=v>>>17;v^=v<<5
  pix[j]=v&255
 }
 map=new T.DataTexture(pix,n,n,T.RedFormat,T.UnsignedByteType)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return map
}
export function surface(m,grade=''){
 m.onBeforeCompile = src=>{
  src.fragmentShader=src.fragmentShader.replace('#include <shadowmap_pars_fragment>',field)
  if(m.name==='streetglass'){
   src.uniforms.grainAtlas={value:grit()}
   src.vertexShader='varying vec3 streetLocation;\n'+src.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstreetLocation=(modelMatrix*vec4(position,1.)).xyz;')
   src.fragmentShader='varying vec3 streetLocation;uniform sampler2D grainAtlas;\n'+src.fragmentShader.replace('#include <opaque_fragment>',`
    // The room is set back from the facade. Project both eye rays onto
    // a fabric plane behind the grille and a proxy front across the lane.
    vec3 eyeRay=normalize(cameraPosition-streetLocation);
    vec3 G=normalize((vec4(normal,0.)*viewMatrix).xyz);
    vec3 L=normalize(vec3(G.y,-G.x,.00001));
    vec3 R3=reflect(-eyeRay,G);
    float ca=clamp(abs(dot(eyeRay,G)),.001,1.);
    float nearFade=1.-smoothstep(27.,109.,distance(streetLocation,cameraPosition));
    vec2 along=vec2(dot(L,R3),R3.z);
    float alongWall=abs(L.y)>.707?streetLocation.y*sign(L.y):streetLocation.x*sign(L.x);
    vec2 plane=vec2(alongWall,streetLocation.z);
    float jitter=texture2D(grainAtlas,plane/vec2(458.,817.)).r;
    float fleck=texture2D(grainAtlas,plane/vec2(7.82,4.91)).r;
    float variation=texture2D(grainAtlas,vec2(dot(abs(G.xy),streetLocation.xy),streetLocation.z)/vec2(1411.,2000.)).r;
    vec2 fabric=plane+along*(.164+.061*variation)/max(ca,.22);
    float fold=fabric.x*46.+sin(fabric.x*17.+variation*7.)*2.6+.09*sin(fabric.y*3.);
    float crease=.618+(.254*cos(fold)+.121*sin(2.*fold))*clamp(1.-fwidth(fold)*.167,0.,1.);
    float panel=fract((fabric.x+.03*fabric.y)*.447+.786*variation);
    float ties=abs(panel-.514);
    float openPct=.031+.212*smoothstep(.3,.73,variation);
    float layer=smoothstep(openPct,openPct+.022,ties);
    float reach=mix(.3,.84,smoothstep(.182,.897,variation));
    vec3 veil=vec3(.337,.284,.223)*crease*reach;
    vec3 gap=diffuseColor.rgb*.219;
    vec3 room=mix(gap,veil,layer);
    // Soft broken reflection. The upper half is occluded by eaves and the
    // facing roofline, in contrast to unobstructed curtain-wall glass.
    vec2 across=plane+along*9.16/max(.294,ca);
    float foldout=texture2D(grainAtlas,across/vec2(1278.,4320.)).r;
    float eaves=7.22+foldout*2.81;
    float block=1.-smoothstep(eaves-.46,eaves+.36,across.y);
    vec3 sky=mix(vec3(.442,.512,.607),vec3(.136,.233,.363),smoothstep(.02,.913,R3.z));
    float ways=1.-smoothstep(.232,.346,abs(fract(across.x*.307)-.5));
    ways*=1.-smoothstep(.14,.308,abs(fract(across.y*.28)-.52));
    vec3 facing=mix(vec3(.179,.157,.127),vec3(.033,.039,.042),ways);
    facing*=.77+.31*foldout;
    vec3 glaze=mix(sky,facing,block);
    float fres=.113+.46*pow(1.-ca,3.47);
    vec3 closeTint=mix(room,glaze,fres);
    closeTint=mix(closeTint,vec3(.229,.186,.147),.029+.076*fleck*fleck);
    closeTint*=.84+.167*jitter+.082*fleck;
    outgoingLight=mix(outgoingLight,mix(diffuseColor.rgb*.668,closeTint,nearFade),.875);
    #include <opaque_fragment>`)
  }
  if(m.name==='taboug'){
   src.uniforms.pressedBrick={value:facingBrick()}
   src.uniforms.grainAtlas={value:grit()}
   src.vertexShader='varying vec3 brickLocation;\n'+src.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbrickLocation=(modelMatrix*vec4(position,1.)).xyz;')
   src.fragmentShader='uniform sampler2D pressedBrick;uniform sampler2D grainAtlas;varying vec3 brickLocation;\n'+src.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 bdx=dFdx(brickLocation),bdy=dFdy(brickLocation);
    vec3 bn=normalize((vec4(cross(dFdx(vViewPosition),dFdy(vViewPosition)),0.)*viewMatrix).xyz);
    vec2 baxis=normalize(vec2(bn.y,-bn.x)+vec2(.000001));
    if(baxis.x+baxis.y<0.)baxis=-baxis;
    // Project along the longer axis, correcting for yaw on angled urban lots.

    baxis=abs(baxis.x)>abs(baxis.y)?vec2(1.,0.):vec2(0.,1.);
    float axis=dot(baxis,brickLocation.xy);
    vec2 wallUV=vec2(axis/2.,brickLocation.z/2.093);
    vec2 dudx=vec2(dot(baxis,bdx.xy),bdx.z)*.49, dudy=vec2(dot(baxis,bdy.xy),bdy.z)*.49;
    vec3 surfaceMap=textureGrad(pressedBrick,wallUV,dudx,dudy).rgb/vec3(.783,.681,.534);
    float weather=texture2D(grainAtlas,(brickLocation.xy+brickLocation.z*vec2(.526,1.353))*.0047).r;
    diffuseColor.rgb*=mix(vec3(1.),max(vec3(.356),pow(surfaceMap,vec3(2.31))),.883*(1.-abs(bn.z)));
    diffuseColor.rgb*=(.887+.177*weather)*mix(.817,1.,smoothstep(-.7,.15,brickLocation.z));
   `)
  }
  if(grade){
   src.uniforms.grainAtlas={value:grit()}
   src.vertexShader='varying vec3 siteCoordinate;\n'+src.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nsiteCoordinate = (modelMatrix*vec4(position,1.)).xyz;')
   src.fragmentShader='varying vec3 siteCoordinate; uniform sampler2D grainAtlas;\n'+src.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 st = siteCoordinate.xy + vec2(.654,1.077)*siteCoordinate.z;
    vec2 rt = mat2(.874,.486,-.486,.874)*st;
    float fine = texture2D(grainAtlas,st/48.5).x-.5;
    float chip = texture2D(grainAtlas,rt/331.6).x-.5;
    float mid = texture2D(grainAtlas,rt/1660.0).x-.5;
    float bank = texture2D(grainAtlas,st/7581.0).x-.5;
    float dust = fine*.288 + chip*.14 + mid*.086 + bank*.064;
    diffuseColor.rgb *= 1.0 + dust * ${grade==='sand'?'1.126':grade==='concrete'?'.594':'.823'};
    `)
  }
  if(grade==='field'){
   src.uniforms.earthTone={value:deltaSoil()}
   src.fragmentShader='uniform sampler2D earthTone;\n'+src.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    // Interleave different scales, directions and offsets in survey space.
    // Dry soil runs continuously from the mosque works to the highways.
    vec3 granules=texture2D(earthTone,rt/44.62).rgb;
    vec3 rubble=texture2D(earthTone,mat2(.878,-.479,.479,.878)*rt/103.51+vec2(.146,.731)).rgb;
    vec3 loam=texture2D(earthTone,mat2(.293,.956,-.956,.293)*st/251.107+vec2(.176,.302)).rgb;
    vec3 soilDelta=mix(mix(granules,rubble,clamp(.493+chip*.93,.1,.93)),loam,clamp(.276+bank*.61,.035,.645))-vec3(.482,.369,.255);
    float strata=clamp(dot(soilDelta,vec3(.412,.451,.137))*1.923+mid*.077+bank*.122,-.42,.39);
    diffuseColor.rgb*=vec3(.982,1.,1.043)+strata+soilDelta*vec3(.22,.091,.04);
    roughnessFactor=clamp(.961+strata*.102,.755,1.);
   `)
  }
  if(grade==='street'||m.name==='taboug'){
   src.uniforms.oldLime={value:tabashir()}
   const wallPoint=m.name==='taboug'?'brickLocation':'siteCoordinate'
   src.fragmentShader='uniform sampler2D oldLime;\n'+src.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    vec3 limePlace=${wallPoint};
    vec3 ln=normalize(vec3(cross(dFdx(limePlace),dFdy(limePlace)))+vec3(0.,0.,1.e-17));
    vec2 lin=abs(ln.x)<abs(ln.y)?limePlace.xz:limePlace.yz;
    vec2 wallL=abs(ln.z)>.524?limePlace.xy:lin;
    vec2 wt=wallL*vec2(.343,.329);
    vec2 gr=texture2D(oldLime,wt).gb-vec2(.719,.653);
    float wide=texture2D(oldLime,wallL*vec2(.127,.142)+vec2(.371,.049)).g-.718;
    float streak=texture2D(grainAtlas,wallL*vec2(.0613,.00297)).r;
    float vanish=1.-smoothstep(11.,57.,distance(cameraPosition,limePlace));
    float wetBase=(1.-smoothstep(-.461,.118+streak*.291,limePlace.z))*(1.-abs(ln.z)*.938);
    float soak=.081+wetBase*.277+max(0.,.126-streak)*.419;
    float patina=(1.93*gr.x+.926*wide-.61*soak)*${m.name==='taboug'?'.452':'1.'};
    diffuseColor.rgb*=mix(vec3(1.),max(vec3(.299),vec3(.981+patina)+vec3(.038,.005,-.016)*streak),vanish);
    roughnessFactor=clamp(roughnessFactor-vanish*gr.y*.503,.17,1.);
    `)
  }
 }
 m.customProgramCacheKey=()=> 'BaghdadFadedShadow97'+grade+(m.name==='taboug'?'clay':m.name==='streetglass'?'reflect':'')
 return m
}
const faces=new Map()
export function forMesh(m,name){
 if(m.name!=='solid')return m
 const key=/Tigris alluvium/i.test(name)?'field':/asphalt|street paving|road skin|carriageway|crossfall/i.test(name)?'road':
  /verges|planting beds|chantier|earthwork|reclaimed|site fill|topsoil|sand yard/i.test(name)?'sand':
  /Mudallal . (?!local electricity|crossfall)|Atifiya . (?:forecourts|street fa|iron |brick |house |canopies)/i.test(name)?'street':
  /Mudallal|Urban footprints . near|vault|octagon|lintels|bearings|al mamoun|cast stone|piers|quay/i.test(name)?'concrete':
  /lane (divisions|paint)|pavement arrows|lines and centre|painted lanes|crosswalk/i.test(name)?'lines':''
 if(!key)return m
 if(!faces.has(key)){
  const item=m.clone()
  item.name='surface-'+key
  surface(item,key==='lines'?'':key)
  if(key==='lines'){
   item.polygonOffset=true;item.polygonOffsetFactor=-.79;item.polygonOffsetUnits=-2
  }
  if(key==='road'||key==='sand'||key==='field'){item.roughness=.912;item.metalness=.002}
  faces.set(key,item)
 }
 return faces.get(key)
}
