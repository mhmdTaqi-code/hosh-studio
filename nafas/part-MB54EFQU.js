import{ShaderChunk as w,Vector3 as y}from"three";var v={value:0};function L(t){v.value=t?1:0}var p="nfSunWeight(vDirectionalShadowCoord[ i ], vViewPosition)",b=w.lights_fragment_begin.replace("receiveShadow ) ? getShadow( directionalShadowMap[ i ],","receiveShadow && "+p+" > 0. ) ? getShadow( directionalShadowMap[ i ],").replace("directionalLightShadow.shadowIntensity,","directionalLightShadow.shadowIntensity * "+p+","),x=`
uniform float nfStreetView;
float nfSunWeight(vec4 coord, vec3 eye) {
 vec2 edge=abs(coord.xy/coord.w-vec2(.5));
 float overhead=1.-smoothstep(.295,.498,max(edge.x,edge.y));
 float foot=1.-smoothstep(9.*9.,15.95*15.95,dot(eye,eye));
 return mix(overhead,foot,nfStreetView);
}
`;function k(t){t.uniforms.nfStreetView=v,t.fragmentShader=x+t.fragmentShader.replace("#include <lights_fragment_begin>",b)}var S=`
 // Soft cove light around suspended fittings, with a restrained warm
 // return at the base of limestone walls. The lamp field follows the floor.
 float cove=smoothstep(2.27,3.51,roomCoord.z);
 float wash=edgeFall*lamp.g*(.06+.14*cove);
 outgoingLight+=diffuseColor.rgb*vec3(1.,.771,.519)*wash;
 outgoingLight*=1.-cove*edgeFall*lamp.r*.34;
 if(n.z>.97 && roomCoord.z>-.105 && roomCoord.z<.11 && cameraPosition.z>survey.z && swatch.b>.15){
  vec3 eye=cameraPosition-survey;
  vec2 trace=eye.xy*(3.46/max(eye.z,.24));
  vec2 hit=(roomCoord.xy-trace)/48.+.5;
  float margin=max(abs(hit.x-.5),abs(hit.y-.5));
  float strength=(1.-smoothstep(.396,.496,margin))*(1.-smoothstep(28.,95.,dot(trace,trace)));
  if(strength>.001){
   float cosine=eye.z*inversesqrt(max(dot(eye,eye),.001));
   float skim=1.-cosine;
   vec3 bounce=textureLod(nfLight,hit,1.18+skim*1.98).rgb;
   float reflection=(bounce.b*(.135+.575*skim*skim)+bounce.g*.019)*(1.-lamp.r*.95);
   outgoingLight+=vec3(1.,.774,.528)*strength*reflection*edgeFall;
  }
 }
`,h=new WeakMap;function C(t){if(h.has(t))return h.get(t);let o=t.attributes.position.array,n=t.index.array,l=[];for(let e=0;e<n.length;e+=3){let s=n[e]*3,r=n[e+1]*3,i=n[e+2]*3,u=Math.min(o[s+2],o[r+2],o[i+2]),g=Math.max(o[s+2],o[r+2],o[i+2]);if(g-u<1.22)continue;let d=o[s+2]===g?s:o[r+2]===g?r:i,f=d===s?r:s,c=d===i?r:i;o[f+2]===o[c+2]&&((o[f]!==o[d]||o[f+1]!==o[d+1])&&(o[c]!==o[d]||o[c+1]!==o[d+1])||Math.abs(o[f]-o[c])+Math.abs(o[f+1]-o[c+1])<.24||l.push(o[f],o[f+1],o[c],o[c+1],u,g))}let a=Float32Array.from(l);return h.set(t,a),a}function M(t,o,n){let l=!1;o.beginPath();for(let a of t.children){if(a.userData.cell?.tag!==0||a.userData.preview)continue;let{min:e,max:s}=a.geometry.boundingBox;if(e.x>n.x+25||s.x<n.x-25||e.y>n.y+25||s.y<n.y-25||s.z<n.z+.97||e.z>n.z+.08)continue;let r=C(a.geometry);for(let i=0;i<r.length;i+=6)r[i+4]>n.z+.08||r[i+5]<n.z+.97||(o.moveTo(r[i],r[i+1]),o.lineTo(r[i+2],r[i+3]),l=!0)}if(l){o.save(),o.lineCap="round";for(let[a,e]of[[.98,"#090000"],[.61,"#0d0000"],[.31,"#150000"],[.135,"#250000"]])o.lineWidth=a,o.strokeStyle=e,o.stroke();o.restore()}}var m=new WeakMap;function F(t,o,n){m.has(t)||m.set(t,{area:{value:new y(0,0,-333)},map:{value:null}});let l=m.get(t),a=o.onBeforeCompile.bind(o);return o.onBeforeCompile=e=>{a(e),e.uniforms.nfArea=l.area,e.uniforms.nfLight=l.map,n&&n(e),e.fragmentShader=`uniform vec3 nfArea; uniform sampler2D nfLight;
`+e.fragmentShader.replace("#include <opaque_fragment>",["vec3 roomCoord=survey-nfArea;","if(roomCoord.z>-.14&&roomCoord.z<3.94&&max(abs(roomCoord.x),abs(roomCoord.y))<23.9){","vec2 lamp=texture2D(nfLight,roomCoord.xy/48.+.5).rg;","float edgeFall=1.-smoothstep(18.,23.9,max(abs(roomCoord.x),abs(roomCoord.y)));","outgoingLight+=edgeFall*lamp.g*(diffuseColor.rgb*vec3(.43,.327,.212)+vec3(.012,.008,.006));","outgoingLight*=1.-edgeFall*lamp.r*.77*(1.-smoothstep(.02,.58,roomCoord.z));",n?"":S,"}","#include <opaque_fragment>"].join(`
`))},l}export{L as a,k as b,M as c,F as d};
