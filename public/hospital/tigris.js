// Approximate reflections in a single pass. The footprint extents use the same local
// coordinates as the district mesh. No secondary camera, depth readback or extra render loop.
import * as T from 'three'
let waves
const haze={value:0}
export function riverLight(t){haze.value=t?1:0}
function wind(){
 if(waves)return waves
 const n=256, bytes=new Uint8Array(n*n*4)
 let x=316787
 for(let i=0;i<bytes.length;i++){
   x^=x<<13;x^=x>>>17;x^=x<<5
   bytes[i]=x&255
 }
 waves=new T.DataTexture(bytes,n,n,T.RGBAFormat,T.UnsignedByteType)
 waves.wrapS=waves.wrapT=T.RepeatWrapping
 waves.magFilter=T.LinearFilter;waves.minFilter=T.LinearMipmapLinearFilter
 waves.generateMipmaps=true;waves.needsUpdate=true
 return waves
}
const preamble=`
varying vec3 riverCoord;
uniform sampler2D windMap;
uniform float duskWeight;
// Sunward fronts as pairs of surveyed endpoints and apparent height.
float frontAt(vec3 p, vec3 d, vec4 edge, float tall){
 vec2 axis=edge.zw-edge.xy,offset=edge.xy-p.xy;
 float den=axis.x*d.y-axis.y*d.x;
 if(abs(den)<.0001)return 0.;
 float t=(axis.x*offset.y-axis.y*offset.x)/den;
 float s=(d.x*offset.y-d.y*offset.x)/den;
 float hit=p.z+t*d.z;
 if(t<.01||s<0.||s>1.||hit<-.71||hit>tall)return 0.;
 return (.56+.32*step(.523,fract(hit*.269))+.087*step(.24,fract(s*28.)))*exp(-.00038*t);
}
`
const current=`
 vec3 P=riverCoord;
 vec3 V=normalize(cameraPosition-P);
 vec2 uv=mat2(.79,.613,-.613,.79)*P.xy;
 float l=length(cameraPosition-P);
 vec2 longWind=texture2D(windMap,uv/vec2(639.6,115.8)).xy-.5;
 vec2 cap=texture2D(windMap,uv/vec2(142.38,39.7)+.0061*longWind).yz-.5;
 vec2 rip=texture2D(windMap,uv/vec2(48.3,12.12)+.0029*longWind).zw-.5;
 vec2 swash=texture2D(windMap,uv/vec2(1789.,577.)).xw-.5;
 vec2 shift=longWind*.0534+cap*.0523+rip*.058+swash*.013;
 // Filter out unresolved waves instead of leaving regular sine bands on the far shore.
 float farSurf=smoothstep(.13,2.9,max(length(dFdy(uv)),length(dFdx(uv))));
 vec2 angular=vec2(atan(V.x,V.y)*.84,V.z*2.07);
 vec2 scatter=texture2D(windMap,angular+.016*swash.xy,-.59).xw-.5;
 vec2 fleck=texture2D(windMap,angular*vec2(1.44,1.9)+.29,-.72).yz-.5;
 shift+=.017*swash.yx+(.028+.022*farSurf)*scatter+.021*fleck;
 shift=mix(shift,shift*.76,farSurf);
 cap+=scatter*.46;
 rip+=fleck*.38;
 vec3 up=normalize(vec3(shift.x+.331*shift.y,shift.y-.49*shift.x,1.));
 vec3 R=reflect(-V,up);
 vec3 skyline=mix(vec3(.58,.65,.687),vec3(.157,.31,.533),smoothstep(0.,.55,R.z));
 float opposite=max(frontAt(P,R,vec4(554.,363.,629.,427.),36.),frontAt(P,R,vec4(536.,382.,554.,363.),36.));
 opposite=max(opposite,frontAt(P,R,vec4(493.,540.,547.,486.),27.5));
 opposite=max(opposite,frontAt(P,R,vec4(817.,401.,851.,363.),69.1));
 opposite=max(opposite,frontAt(P,R,vec4(851.,362.,897.,425.),68.9));
 opposite=max(opposite,frontAt(P,R,vec4(968.,416.,1106.,539.),46.));
 opposite=max(opposite,frontAt(P,R,vec4(908.,482.,968.,416.),44.));
 vec3 reflection=mix(skyline,vec3(.366,.289,.177)*opposite,.683*smoothstep(.033,.482,opposite));
 float coast=1.-smoothstep(.018,.059,R.z+cap.y*.018);
 reflection=mix(reflection,vec3(.081,.097,.069),coast*.916);
 vec3 silt=mix(vec3(.069,.094,.057),vec3(.142,.16,.102),.45+longWind.y*.65+cap.x*.37);
 float fr=.147+.526*pow(1.-clamp(dot(up,V),0.,1.),5.);
 vec3 water=mix(silt,reflection,fr)*(.949+cap.x*.379+rip.x*.199+longWind.y*.237);
 float sun=pow(max(0.,dot(R,normalize(vec3(-.566,-.786,.216)))),172.);
 water+=vec3(1.,.78,.45)*sun*(.4+max(0.,rip.x)*11.);
 water*=.997+.137*swash.x+.051*longWind.x+.191*cap.x;
 water=mix(water,water*vec3(1.33,.743,.59),duskWeight);
 outgoingLight=mix(water,outgoingLight,.083);
`
export function riverMaterial(mat){
 const decorate=mat.onBeforeCompile.bind(mat)
 mat.roughness=.207;mat.metalness=.097
 mat.onBeforeCompile=(s,r)=>{
   decorate(s,r)
   s.uniforms.windMap={value:wind()};s.uniforms.duskWeight=haze
   s.vertexShader='varying vec3 riverCoord;\n'+s.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     riverCoord=(modelMatrix*vec4(transformed,1.)).xyz;`)
   s.fragmentShader=preamble+s.fragmentShader.replace('#include <opaque_fragment>',current+'\n#include <opaque_fragment>')
 }
 mat.customProgramCacheKey=()=> 'Tigris-wind-4'
 return mat
}
