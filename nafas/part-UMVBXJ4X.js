import{ShaderChunk as p}from"three";var w={value:0};function x(i){w.value=i?1:0}var m="nfSunWeight(vDirectionalShadowCoord[ i ], vViewPosition)",v=p.lights_fragment_begin.replace("receiveShadow ) ? getShadow( directionalShadowMap[ i ],","receiveShadow && "+m+" > 0. ) ? getShadow( directionalShadowMap[ i ],").replace("directionalLightShadow.shadowIntensity,","directionalLightShadow.shadowIntensity * "+m+","),y=`
uniform float nfStreetView;
float nfSunWeight(vec4 coord, vec3 eye) {
 vec2 edge=abs(coord.xy/coord.w-vec2(.5));
 float overhead=1.-smoothstep(.295,.498,max(edge.x,edge.y));
 float foot=1.-smoothstep(9.*9.,15.95*15.95,dot(eye,eye));
 return mix(overhead,foot,nfStreetView);
}
`;function z(i){i.uniforms.nfStreetView=w,i.fragmentShader=y+i.fragmentShader.replace("#include <lights_fragment_begin>",v)}var k=`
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
`,g=new WeakMap;function S(i){if(g.has(i))return g.get(i);let e=i.attributes.position.array,n=i.index.array,h=[];for(let r=0;r<n.length;r+=3){let a=n[r]*3,o=n[r+1]*3,t=n[r+2]*3,u=Math.min(e[a+2],e[o+2],e[t+2]),d=Math.max(e[a+2],e[o+2],e[t+2]);if(d-u<1.22)continue;let f=e[a+2]===d?a:e[o+2]===d?o:t,l=f===a?o:a,c=f===t?o:t;e[l+2]===e[c+2]&&((e[l]!==e[f]||e[l+1]!==e[f+1])&&(e[c]!==e[f]||e[c+1]!==e[f+1])||Math.abs(e[l]-e[c])+Math.abs(e[l+1]-e[c+1])<.24||h.push(e[l],e[l+1],e[c],e[c+1],u,d))}let s=Float32Array.from(h);return g.set(i,s),s}function C(i,e,n){let h=!1;e.beginPath();for(let s of i.children){if(s.userData.cell?.tag!==0||s.userData.preview)continue;let{min:r,max:a}=s.geometry.boundingBox;if(r.x>n.x+25||a.x<n.x-25||r.y>n.y+25||a.y<n.y-25||a.z<n.z+.97||r.z>n.z+.08)continue;let o=S(s.geometry);for(let t=0;t<o.length;t+=6)o[t+4]>n.z+.08||o[t+5]<n.z+.97||(e.moveTo(o[t],o[t+1]),e.lineTo(o[t+2],o[t+3]),h=!0)}if(h){e.save(),e.lineCap="round";for(let[s,r]of[[.98,"#090000"],[.61,"#0d0000"],[.31,"#150000"],[.135,"#250000"]])e.lineWidth=s,e.strokeStyle=r,e.stroke();e.restore()}}export{x as a,z as b,k as c,C as d};
