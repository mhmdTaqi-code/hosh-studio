// Z up, metres. The river and the garden are different hydraulic surfaces.
// Moving: one scene pass. At rest: reuse colour & depth, shade only the visible water.
import * as T from 'three'
import crossSections from './shore.js?v=1'
const phase={value:0},dusk={value:0},eyeFrame={value:null},zBuffer={value:null},step={value:new T.Vector2()},vp={value:new T.Matrix4()}
let wave,bank
const grade={value:new T.Vector4(0,1,0,0)}
// Same response as the finish pass: film, gain, indoor, night.
export function waterGrade(...v){grade.value.set(...v)}
export function riverLight(state){dusk.value=state?1:0}
function texture(){
 if(wave)return wave
 const n=256,buf=new Uint8Array(n*n*4)
 let seed=510451
 for(let i=0;i<buf.length;i++){
  seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5
  buf[i]=seed&255
 }
 wave=new T.DataTexture(buf,n,n,T.RGBAFormat,T.UnsignedByteType)
 wave.wrapS=wave.wrapT=T.RepeatWrapping
 wave.magFilter=T.LinearFilter;wave.minFilter=T.LinearMipmapLinearFilter
 wave.generateMipmaps=true;wave.needsUpdate=true
 return wave
}
function banks(){
 if(bank)return bank
 // 16-bit distances packed into two channels each. Hardware linear filtering
 // remains valid across byte carries and on phones without float filtering.
 const p=new Uint8Array(crossSections.length*2)
 crossSections.forEach((v,i)=>{p[2*i]=v>>8;p[2*i+1]=v&255})
 bank=new T.DataTexture(p,p.length/4,1,T.RGBAFormat)
 bank.minFilter=bank.magFilter=T.LinearFilter
 bank.needsUpdate=true;return bank
}
const common=`
uniform highp sampler2D hydroNoise;
uniform float flowTime,waterDusk;
varying vec3 hydPoint;
varying vec3 hydLocal;
#ifdef REUSE_VIEW
 uniform highp sampler2D lastView;
 uniform highp sampler2D dryDepth;
 uniform vec2 pixelPitch;
 uniform mat4 worldView;
#endif
float sq(float n){return n*n;}
float fadeEdge(vec2 uv) {
 vec2 f=smoothstep(vec2(0.),vec2(.065),min(uv,1.-uv));
 return f.x*f.y;
}
vec3 reflectedScene(vec3 p, vec3 d,float t, vec3 sky, float influence){
 vec3 resultSky=sky;
 #ifdef REUSE_VIEW
  vec4 Q=worldView*vec4(p+d*t,1.);
  vec2 uv=Q.xy/max(.0001,Q.w)*.5+.5;
  float w=step(.02,Q.w)*fadeEdge(uv)*influence;
  if(w>.01){
    float occ=texture2D(dryDepth,uv).r;
    w*=1.-smoothstep(.999994,.9999999,occ);
    vec3 nearby=texture2D(lastView,uv).rgb;
    resultSky=mix(sky,nearby,w);
  }
 #endif
 return resultSky;
}
vec3 skyLobe(vec3 r){
 float q=smoothstep(.007,.53,r.z);
 return mix(mix(vec3(.62,.69,.713),vec3(.155,.29,.493),q),mix(vec3(.541,.278,.13),vec3(.083,.131,.239),q),waterDusk);
}
vec3 glints(vec3 r, float energy, float sharpness){
 vec3 s=normalize(mix(vec3(.71,.63,.559),vec3(.65,.76,.146),waterDusk));
 return vec3(1.,.872,.627)*pow(max(0.,dot(r,s)),sharpness)*energy;
}
`
const river=`
uniform highp sampler2D banks;
const vec2 D=vec2(.669,-.7432947);
const vec2 L=vec2(.7432947,.669);
vec2 limits(float s){
 vec4 enc=texture2D(banks,vec2((s+1344.)/2048.,.5));
 return vec2(dot(enc.xy,vec2(6528.,25.5)),dot(enc.zw,vec2(6528.,25.5)));
}
float mirage(vec3 p,vec3 r,vec4 edge,float top){
 vec2 e=edge.zw-edge.xy,q=edge.xy-p.xy;
 float den=e.x*r.y-e.y*r.x;
 if(abs(den)<.001)return 0.;
 float d=(e.x*q.y-e.y*q.x)/den, along=(r.x*q.y-r.y*q.x)/den;
 float h=p.z+d*r.z;
 if(d<=0.||along<0.||along>1.||h < -1.1||h>top)return 0.;
 float windows=smoothstep(.26,.33,fract(h*.269))*smoothstep(.21,.3,fract(along*31.));
 return (.672+.31*windows)*exp(-.00064*d);
}
float wash(vec2 pt,vec2 centre,vec2 dir,float time){
 vec2 p=pt-centre;
 float a=-dot(p,dir),b=abs(dot(p,vec2(-dir.y,dir.x)));
 float t=clamp(a,0.,74.);
 float k=b-.342*t-.19;
 float crest=.5+.5*cos(5.7*k+time*2.121+sin(.663*a+time*.61)*.86);
 return exp(-abs(k)*.46-.029*t)*crest*crest*smoothstep(.2,3.2,a);
}
vec3 shade(vec3 p,vec3 local,vec3 v){
 float time=flowTime;
 float s=dot(p.xy,D),u=dot(p.xy,L);
 vec2 curb=limits(s);
 float depth=min(u-curb.x,curb.y-u);
 float reach=smoothstep(-1310.,-721.,s)*(1.-smoothstep(395.,657.,s));
 float edge=1.-reach*(1.-smoothstep(.0,13.,max(0.,depth)));
 float shear=dot(limits(s+11.)-limits(s-11.),vec2(.022727)) * reach;
 vec2 downstream=normalize(D+L*shear);
 vec2 uv=vec2(s,u)*mat2(.98,-.197,.197,.98);
 // Long travelling facets carry capillary riffles. A large slowly advected
 // pattern masks the short ones to give streaks instead of a tiling texture.
 vec2 drift=vec2(time*.783,-.132*time);
 vec2 choppy=texture2D(hydroNoise,(uv-drift)/vec2(4197.,1384.)).xy-.5;
 vec2 roll=texture2D(hydroNoise,(uv-.86*drift)/vec2(912.,146.)+choppy*.005).xy-.5;
 vec2 crest=texture2D(hydroNoise,(uv-1.123*drift)/vec2(242.,38.)+roll.yx*.0032).zw-.5;
 vec2 tiny=texture2D(hydroNoise,(uv-1.187*drift)/vec2(45.6,9.798)+crest*.004).xz-.5;
 float footprint=max(length(dFdx(p.xy)),length(dFdy(p.xy)));
 // Retain an angular component at shallow incidence (subpixel wave normals).
 vec2 distUV=vec2(atan(v.x,v.y),v.z)*vec2(.674,1.768);
 vec2 distant=texture2D(hydroNoise,distUV+vec2(.0026,-.0062)*time+.015*roll,-.49).yx-.5;
 float farMask=smoothstep(.33,5.,footprint);
 vec2 hills=roll*.049+crest*.071+tiny*.072+choppy*.019+(.038+.048*farMask)*distant;
 hills*=.976+choppy.x*.47;
 vec2 tilt=downstream*(hills.x*.717)+vec2(-downstream.y,downstream.x)*(hills.y*.66+hills.x*.17);
 vec3 n=normalize(vec3(tilt,1.));
 vec3 r=reflect(-v,n);
 float k=dot(r.xy,L);
 vec2 pos=curb;
 float ray=(k>0.?pos.y-u:pos.x-u)/(abs(k)>.001?k:.001);
 pos=limits(s+clamp(ray,1.,720.)*dot(r.xy,D));
 ray=clamp((k>0.?pos.y-u:pos.x-u)/(abs(k)>.001?k:.001),.6,819.);
 float h=p.z+ray*r.z;
 vec3 sky=skyLobe(r);
 // Low palms & revetments stay visible off screen as well.
 float cut=5.4+choppy.y*6.+roll.x*5.;
 vec3 foliage=mix(vec3(.052,.061,.022),vec3(.124,.109,.063),.44+distant.y);
 vec3 rad=mix(foliage,sky,smoothstep(cut-2.,cut+2.,h));
 float city=max(mirage(p,r,vec4(554.,363.,629.,427.),36.),mirage(p,r,vec4(536.,382.,554.,363.),36.));
 city=max(city,mirage(p,r,vec4(493.,540.,547.,486.),27.5));
 city=max(city,mirage(p,r,vec4(817.,401.,851.,363.),69.1));
 city=max(city,mirage(p,r,vec4(851.,362.,897.,425.),68.9));
 city=max(city,mirage(p,r,vec4(968.,416.,1106.,539.),46.));
 city=max(city,mirage(p,r,vec4(908.,482.,968.,416.),44.));
 rad=mix(rad,vec3(.41,.341,.222)*(.68-city*.481),smoothstep(.12,.531,city));
 rad=reflectedScene(p,r,ray+15.,rad,.81*(1.-smoothstep(38.,81.,h))*smoothstep(.012,.082,abs(k)));
 float fresnel=.029+.845*pow(1.-clamp(dot(n,v),0.,1.),4.62);
 vec3 silt=mix(vec3(.079,.079,.035),vec3(.131,.135,.071),.451+roll.x*.32+.57*choppy.y+crest.x*.13);
 silt=mix(mix(silt,vec3(.088,.056,.024),.32)*.64,silt,edge);
 vec3 water=mix(silt,rad,.073+fresnel*.775);
 float taxi=0.;
 if(s<219.&&s>-383.&&u<680.){
  taxi=wash(p.xy,vec2(196.,364.),D,time);
  taxi+=wash(p.xy,vec2(306.,294.),D,time);
  taxi+=wash(p.xy,vec2(215.,432.),vec2(-.526,.85),time);
  taxi+=wash(p.xy,vec2(362.,216.),vec2(-.566,.824),time);
  taxi+=wash(p.xy,vec2(528.,139.),vec2(.929,.371),time);
  taxi+=wash(p.xy,vec2(189.,474.),vec2(-.184,.983),time);
 }
 water*=.982+choppy.x*.112+crest.y*.251+tiny.y*.312+distant.y*.197;
 water+=glints(r,1.12+max(crest.y,0.)*41.,491.);
 water+=vec3(.28,.255,.171)*pow(max(0.,r.z),8.)*.27;
 water+=taxi*vec3(.427,.452,.418)*(.62+tiny.y*.93+crest.y*.493);
 return mix(water,water*vec3(.962,.746,.728),waterDusk);
}
`
const stream=`
// Glass roof, window bars and shaded foliage around the water.
vec3 conservatory(vec3 p,vec3 r){
 vec3 color=skyLobe(r);
 float t=clamp((12.34-p.z)/max(.04,r.z),.02,36.);
 vec2 uv=p.xy+t*r.xy;
 vec2 grid=abs(fract((uv-vec2(-107.39,87.984))*vec2(15./27.,29./63.416)+.5)-.5);
 float light=1.-smoothstep(.012,.047,min(grid.x,grid.y));
 float inner=(1.-smoothstep(3.2,4.94,abs(uv.x+97.3)))*smoothstep(.081,.381,r.z);
 vec3 surround=mix(vec3(.047,.079,.031),vec3(.51,.421,.302),
   .23+.52*texture2D(hydroNoise,uv*.004,-.2).x);
 vec3 roof=mix(color,vec3(.071,.108,.129),light*.72);
 // Trace upward through the gallery opening before reflecting the skylight.
 vec2 deck=p.xy+((4.7-p.z)/max(.04,r.z))*r.xy;
 float west=deck.y<122.16?-98.52:(deck.y<144.4?-98.14:-99.95);
 float east=deck.y>126.2&&deck.y<137.36?-91.65:-94.12;
 float clearance=min(min(deck.x-west,east-deck.x),min(deck.y-113.8,149.05-deck.y));
 inner*=smoothstep(-.12,.12,clearance);
 return reflectedScene(p,r,min(t,6.7),mix(surround,roof,inner),.423);
}
vec3 shade(vec3 p,vec3 local,vec3 v){
 float time=flowTime;
 bool within=p.x< -90.&&p.x> -103.&&p.y>112.2&&p.y<151.;
 float z=within?mod(p.z+.002,5.)-.002:p.z;
 bool fall=within&&p.y>147.&&z>.184;
 // Pools under the mall ceilings mirror mostly plaster, with some skylight.
 bool hall=p.x>200.&&p.x<292.&&p.y>158.&&p.y<196.&&p.z<1.4&&p.z>.7;
 bool terrace=p.x>270.&&p.x<275.&&p.y>166.&&p.y<170.7;
 vec2 d=vec2(p.x+97.286,p.y-((p.y<126.9)?120.16:133.95));
 if(!within)d=p.xy-(p.x>240.?vec2(273.2,169.52):p.x>200.?vec2(219.71,180.09):p.x>100.?vec2(145.011,127.062):vec2(-34.884,92.38));
 vec2 uv=p.xy+vec2(.008*time,.164*time);
 vec2 M=texture2D(hydroNoise,uv/vec2(158.6,107.12)).xy-.5;
 vec2 N=texture2D(hydroNoise,(-uv.yx*vec2(-1.,1.)+vec2(-.301,.043)*time)/vec2(34.31,23.02)+M*.002).zw-.5;
 vec2 F=texture2D(hydroNoise,(uv+vec2(.169,-.083)*time)/vec2(8.12,6.55)+.003*N).xy-.5;
 float rad=length(d+.011*M);
 vec2 ray=d/max(rad,.001);
 float amplitude=1.-smoothstep(.344,1.373,rad);
 vec2 e=normalize(vec2(.48,.31));
 float dr=length(d+e*.341);
 float ch=sin(rad*31.-time*5.416+N.x*.893);
 float ring=ch*.059+sin(dr*44.-time*8.33)*.023;
 vec2 slope=M*.061+N*.036+F*.023+amplitude*ring*ray;
 float dam=abs(p.y-148.274)-.124+N.x*.061;
 float mist=0.;
 if(within&&p.y>147.21){
  float rim=1.-smoothstep(1.996,2.158,abs(p.x+97.286));
  slope.y+=rim*exp(-2.*abs(dam))*sin(dam*56.-time*8.31+F.x*.71)*.149;
  mist=(1.-smoothstep(-.147,.274,dam+F.x*.244+N.x*.237))*rim;
 }
 vec3 geom=normalize(cross(dFdx(p),dFdy(p)));
 bool sheet=fall&&z>.236&&p.y<149.11;
 bool jet=(within&&z>.198)||(terrace&&abs(geom.z)<.707)||(p.x>135.&&p.x<153.&&p.y<136.&&p.y>118.&&z>.754)||(p.x< -31.&&p.x> -38.&&z>.304);
 vec3 n=normalize(vec3(slope,1.));
 vec3 r=reflect(-v,n);
 vec3 sky=within?conservatory(p,r):reflectedScene(p,r,5.5,hall?mix(vec3(.52,.49,.44),skyLobe(r),.42):skyLobe(r),hall?0.:.55);
 float fr=.034+.827*pow(1.-clamp(dot(n,v),0.,1.),4.8);
 float caustic=abs(M.x*.91+N.y+F.x*.342);
 vec2 joints=abs(fract((p.xy+slope*.328)*8.2)-.5);
 vec3 stone=mix(vec3(.104,.213,.204),vec3(.127,.284,.269),clamp(.471+M.y*.741+N.x*.29,0.,1.));
 stone*=.931+.059*smoothstep(.004,.033,min(joints.x,joints.y))+.174*exp(-8.42*caustic);
 vec3 shadeBasin=mix(stone,sky,fr*.89+.095);
 shadeBasin+=.189*pow(max(0.,dot(n,normalize(vec3(.278,.294,1.)+v))),147.);
 shadeBasin+=glints(r,3.67,274.);
 shadeBasin=mix(shadeBasin,vec3(.826,.898,.846)*(.817+N.x*.24+F.x*.69),mist*.913);
 if(!sheet&&!jet)return shadeBasin;
 // Flow distance follows the inverse of the ballistic time of flight. Threads
 // accelerate continuously. Narrow ripples break up near the plunge pool.
 float h=sheet?clamp((3.372-z)/3.24,0.,1.):clamp(1.-fract(z*2.892),0.,1.);
 float u=sqrt(h+.006);
 float column=sheet?p.x:(p.x+p.y)*.762;
 float advect=u*.831-time*.877;
 float a=texture2D(hydroNoise,vec2(column*.059,advect*.0147)).r;
 float b=texture2D(hydroNoise,vec2(column*.272+a*.0031,advect*.1042)).g;
 float c=texture2D(hydroNoise,vec2(column*.638+a*.0049,advect*.1781+b*.0039)).b;
 float shortRun=texture2D(hydroNoise,vec2(column*1.034+.0022*a,advect*.403+.0034*c)).r;
 float w=a*.205+b*.279+c*.307+shortRun*.209;
 vec3 n2=normalize(geom+vec3((a-.5)*.432,(b-.5)*.158,(c-.5)*.243));
 vec3 R=reflect(-v,n2);
 vec3 wool=vec3(.914,.941,.914);
 vec3 pebble=vec3(.038,.062,.065);
 float breaking=sheet?smoothstep(.38,.981,h):.35;
 vec3 transparent=mix(pebble,skyLobe(R),sheet?.124:.378);
 transparent+=clamp(1.21*sq(1.-abs(dot(v,n2))),0.,1.)*vec3(.381,.481,.614);
 vec3 wet=mix(transparent,wool,smoothstep(.318,.857,w+.033*h+.131*breaking)*.736);
 wet+=vec3(1.91,1.92,1.83)*pow(max(0.,c),12.)*pow(max(0.,b),1.82);
 if(!sheet&&fall)wet=mix(wet,wool,.399);
 return wet*mix(vec3(1.),vec3(1.2,.99,.657),waterDusk);
}
`
const bindings='varying vec3 hydPoint;\nvarying vec3 hydLocal;\n'
const assign=`
 hydLocal=position;
 vec4 wp=vec4(transformed,1.);
 #ifdef USE_INSTANCING
   wp=instanceMatrix*wp;
 #endif
 hydPoint=(modelMatrix*wp).xyz;
`
const style=sea=>common+(sea?river:stream)
const reading=()=>({hydroNoise:{value:texture()},flowTime:phase,waterDusk:dusk,banks:{value:banks()}})
export function waterSkin(m){
 const sea=m.name==='tigris'
 if(!sea&&m.name!=='stream')return m
 const compile=m.onBeforeCompile.bind(m)
 const prefix=m.customProgramCacheKey()
 m.onBeforeCompile=(s,r)=>{
  compile(s,r)
  Object.assign(s.uniforms,reading())
  s.vertexShader=bindings+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n'+assign)
  s.fragmentShader=style(sea)+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 fluid=shade(hydPoint,hydLocal,normalize(cameraPosition-hydPoint));
   outgoingLight=mix(fluid,outgoingLight,${sea?'.028':'.073'});
   #include <opaque_fragment>`)
 }
 m.customProgramCacheKey=()=>prefix+(sea?'_Dijla7':'_Cascade7')
 m.roughness=.19;m.metalness=.076;m.transparent=false;m.depthWrite=true
 return m
}
function blend(sea){
 return new T.ShaderMaterial({
  uniforms:{...reading(),grade,lastView:eyeFrame,dryDepth:zBuffer,pixelPitch:step,worldView:vp},
  side:T.DoubleSide,depthWrite:false,depthTest:false,
  vertexShader:bindings+`
  void main(){
   vec3 transformed=position;`+assign+`
   gl_Position=projectionMatrix*(viewMatrix*vec4(hydPoint,1.));
  }`,
  fragmentShader:'#define REUSE_VIEW\nuniform vec4 grade;\n'+style(sea)+`
  vec3 tone(vec3 c,vec2 uv){
   vec2 e=uv*2.-1.;const vec3 L=vec3(.2126,.7152,.0722);
   if(grade.x>.5){
    c*=grade.y;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
    c=mix(vec3(dot(c,L)),c,1.06);
    return clamp(c*(1.015-.075*dot(e,e)),0.,1.);
   }
   c*=grade.y*mix(1.02,1.073,grade.w)*mix(vec3(1.011,1.,1.004),vec3(1.047,1.026,1.043),grade.z);
   c*=mix(.702,1.08,smoothstep(.012,.614,dot(c,L)));
   vec3 h=max(c-.617,vec3(0.));c=min(c,vec3(.617))+.388*h/(h+.385);
   c=mix(vec3(dot(c,L)),c,1.045);
   return max(c*(1.018-.069*dot(e,e)),vec3(.0021));
  }
  void main(){
   vec2 uv=pixelPitch*gl_FragCoord.xy;
   float ground=texture2D(dryDepth,uv).x;
   // Occluded area never overwrites handrails, leaves or the near bank.
   // The two grids differ by part of a pixel, which counts on a surface seen at a slant.
   if(gl_FragCoord.z>ground+0.0000012+1.25*fwidth(gl_FragCoord.z))discard;
   vec3 v=normalize(cameraPosition-hydPoint);
   vec3 fresh=tone(shade(hydPoint,hydLocal,v),uv);
   vec3 base=texture2D(lastView,uv).rgb;
   float weight=${sea?'.872':'.891'}*(1.-smoothstep(630.,950.,length(cameraPosition-hydPoint)));
   gl_FragColor=vec4(mix(base,fresh,weight),1.);
   #include <colorspace_fragment>
  }`
 })
}
// Reuse the ambient-occlusion frame. No ray tracer, second camera, pixel readback
// or per-frame traversal of the district when the observer stops.
import {resting} from './preview-heat.js?v=2'
export function flowCache(gpu,scene,cam,lite){
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 const screen=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const canvas=new T.MeshBasicMaterial({depthTest:false,depthWrite:false,toneMapped:false})
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),canvas))
 const live=new T.Scene(),proxies=new WeakMap(),skins=new Map()
 const view=new T.Frustum(),fwd=new T.Vector3(),diff=new T.Vector3(),center=new T.Vector3(),grid=new T.Vector2()
 const ready=new WeakSet()
 let turn=0
 let still=null,tick=0,previous=0,start=0,period=54,budget=0
 function stop(){
  turn++
  if(tick){cancelAnimationFrame(tick);tick=0}
  phase.value=(performance.now()*.001)%4096
 }
 function refresh(t){
  tick=0
  if(!still||document.hidden||resting()||reduced.matches||!gpu.domElement.isConnected||document.querySelector('dialog[open],#photograph:not([hidden]),video:not([hidden]):fullscreen'))return
  if(t-start>(document.hasFocus()?57000:12500))return
  if(t-previous>=period-.7){
   phase.value=(t*.001)%4096;previous=t
   gpu.setRenderTarget(null)
   gpu.render(screen,flat)
   const clear=gpu.autoClear;gpu.autoClear=false
   gpu.render(live,cam)
   gpu.autoClear=clear
   // Back off on devices with long frames, without changing the image dimensions.
   const ms=performance.now()-t
   if(ms>38)budget++
   if(budget>4){period=Math.min(139,period+17);budget=0}
  }
  tick=requestAnimationFrame(refresh)
 }
 function relay(o){
  const sea=o.material.name==='tigris'
  if(sea){
   // River may stretch well outside the frustum. Check distance and viewing
   // direction against the actual projected bank instead of the entire mesh.
   let hit=false
   for(let i=0;i<2048;i+=32){
    const s=i-1343,u=.05*(crossSections[i]+crossSections[i+1])
    center.set(.669*s+.7433*u,-.7433*s+.669*u,-3.73)
    const v=diff.subVectors(center,cam.position)
    if(v.length()<697&&(v.dot(fwd)>v.length()*.18||v.length()<153)){hit=true;break}
   }
   if(!hit)return
   if(cam.position.z<11&&cam.position.x<100&&cam.position.y<201)return
   if(cam.position.z>156)return
  }else {
   if(!/Garden • rills|[Ff]ountain|[Ff]ilm|water|Splash|[Rr]eflecting pool|Spring and|[Ll]ightwell|well returns|Jami Buratha|Manawi Pasha terrace|[Ss]teps/.test(o.name))return
   if(!o.geometry.boundingSphere)return
   center.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld)
   if(center.distanceTo(cam.position)>o.geometry.boundingSphere.radius+64.)return
  }
  if(!view.intersectsObject(o))return
  let sub=proxies.get(o)
  if(!sub){
   if(!skins.has(sea))skins.set(sea,blend(sea))
   sub=new T.Mesh(o.geometry,skins.get(sea))
   sub.matrixAutoUpdate=false
   proxies.set(o,sub)
  }
  // Indoors some street water is trimmed at the walls.
  sub.geometry=o.geometry
  sub.matrix.copy(o.matrixWorld);sub.matrixWorldNeedsUpdate=true
  live.add(sub)
 }
 function image(pass,eye,target){
  const w=target.width,h=target.height
  live.clear()
  if(!reduced.matches&&!document.hidden&&!new URLSearchParams(location.search).has('still')){
   vp.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
   cam.getWorldDirection(fwd);view.setFromProjectionMatrix(vp.value)
   scene.traverseVisible(o=>{if(o.isMesh&&o.material&&['stream','tigris'].includes(o.material.name))relay(o)})
  }
  if(!live.children.length){
   gpu.setRenderTarget(null);gpu.render(pass,eye)
   return
  }
  if(!still){
   still=new T.WebGLRenderTarget(w,h,{depthBuffer:false})
   eyeFrame.value=canvas.map=still.texture
  }else still.setSize(w,h)
  zBuffer.value=target.depthTexture
  // The moving water is drawn on the screen itself, whose grid can be coarser than the
  // still picture's. Ask the depth at the same spot, or water shows through walls and pots.
  gpu.getDrawingBufferSize(grid);step.value.set(1/grid.x,1/grid.y)
  gpu.setRenderTarget(still);gpu.render(pass,eye)
  gpu.setRenderTarget(null)
  const go=()=>{period=lite?63:48;start=performance.now();previous=0;budget=0;refresh(start)}
  const fresh=live.children.map(o=>o.material).filter(m=>!ready.has(m))
  if(!fresh.length){go();return}
  // The first water in view: show the dry picture while its shader is made ready.
  const mine=++turn
  gpu.render(screen,flat)
  gpu.compileAsync(live,cam).then(()=>{
   for(const m of fresh)ready.add(m)
   if(mine===turn)go()
  })
 }
 return {stop,image}
}
