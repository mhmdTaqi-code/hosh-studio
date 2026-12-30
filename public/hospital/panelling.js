// Warm GFRC panels share their construction datum with the five-metre plates.
// Axis-weighted seams preserve the curve at the bay and fade below a screen pixel.
const fixed=new WeakMap()
export function cladding(m,name){
 if(m.name!=='pearl'||!/Shaded bays|Torsion|Soft corner|GFRC|Joined arris/.test(name))return m
 if(fixed.has(m))return fixed.get(m)
 const g=m.clone()
 const withBase=m.onBeforeCompile.bind(m)
 const id=m.customProgramCacheKey()
 g.name=m.name;g.roughness=.597;g.envMapIntensity=.557
 g.onBeforeCompile=(s,r)=>{
  withBase(s,r)
  s.vertexShader='varying vec3 castLocation;\n'+s.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     vec4 castLocal = vec4(transformed,1.);
     #ifdef USE_INSTANCING
     castLocal=instanceMatrix*castLocal;
     #endif
     castLocation=(modelMatrix*castLocal).xyz;
  `)
  s.fragmentShader=`
     varying vec3 castLocation;
     float castSeed(vec2 p){
       vec3 b=fract(p.xyx*vec3(.1093,.1377,.1031));
       b+=dot(b,b.zyx+33.37);return fract((b.x+b.y)*b.z);
     }
     float facePanels(vec2 p, vec2 pixel){
       vec2 coords=abs(fract(p+.5)-.5);
       vec2 scale=clamp(pixel*.617,vec2(.00061),vec2(.27));
       vec2 edge=vec2(1.)-smoothstep(vec2(.0006),vec2(.0045)+scale,coords);
       vec2 line=edge*.00835/(.00835+scale)*(1.-smoothstep(vec2(.067),vec2(.241),scale));
       float local=castSeed(floor(p));
       return .045*(local-.5)-.455*max(line.x,line.y);
     }
   `+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     {
      vec3 delta=cross(dFdx(castLocation),dFdy(castLocation));
      vec3 nrm=abs(delta)*inversesqrt(max(dot(delta,delta),1e-19));
      vec3 weight=pow(nrm,vec3(5.));
      weight/=max(.0001,weight.x+weight.y+weight.z);
      vec3 grid=(castLocation+vec3(.181,.46,.007))/vec3(2.25,2.25,1.66667);
      vec3 pitch=fwidth(grid);
      float panels=dot(weight,vec3(facePanels(grid.yz,pitch.yz),facePanels(grid.xz,pitch.xz),facePanels(grid.xy,pitch.xy)));
      float detail=1.-smoothstep(.067,.232,length(pitch));
      float patina=mix(.921,1.,smoothstep(.018,1.41,castLocation.z));
      diffuseColor.rgb*=vec3(1.001,.977,.941)*patina*(1.+panels*detail);
     }
   `)
 }
 g.customProgramCacheKey=()=>id+'|GFRC1'
 fixed.set(m,g)
 return g
}
