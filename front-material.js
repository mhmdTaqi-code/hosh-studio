import * as T from './tour/three.module.min.js'
// Facade finish IDs travel in a spare byte, independent of the model's linear RGB.
// One opaque pass keeps both cards usable on low-power phones.
export function facade(ambient,half,med) {
 const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})
 paint.shadowSide=T.DoubleSide
 paint.onBeforeCompile=shader=>{
  shader.uniforms.landingAO={value:ambient}
  shader.uniforms.boardHalf={value:half}
  shader.vertexShader='attribute float finishType; varying float finishNo; varying vec3 exterior;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    finishNo=finishType;
    exterior=position;
    #include <project_vertex>`)
  shader.fragmentShader=`
   uniform sampler2D landingAO;
   uniform vec2 boardHalf;
   varying float finishNo;
   varying vec3 exterior;
   float barGrid(vec2 st) {
    vec2 stride=max(vec2(.0001),fwidth(st));
    vec2 lines=(1.-smoothstep(vec2(.0),stride*.66,abs(fract(st+.5)-.5)))*(1.-smoothstep(vec2(.13),vec2(.7),stride));
    return max(lines.x,lines.y);
   }
   float hashCell(vec2 p){
    vec3 k=fract(p.xyx*vec3(.1431,.11369,.13787));
    k+=dot(k,k.yzx+13.71);return fract((k.x+k.y)*k.z);
   }
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 pt=exterior;
   vec3 normalW=inverseTransformDirection(normal,viewMatrix);
   vec3 ray=normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));
   float top=abs(normalW.z);
   float lightHeight=smoothstep(-.5,15.,pt.z);
   vec2 wall=top>.68?pt.xy:vec2(abs(normalW.x)>.65?pt.y:pt.x,pt.z);
   int kind=int(floor(.5+finishNo));
   if(kind==6) {
    // Azure insulated glass. A warm horizon reflected across a cool sky,
    // subtle panel-to-panel variation and moving glints along the folds.
    vec3 R=reflect(-ray,normalW);
    float edge=1.-max(0.,dot(normalW,ray));
    float elev=R.z+pt.z*.0025;
    float cloud=.52+.18*sin(6.*R.x+pt.x*.022+pt.y*.026)+.16*sin(9.7*R.y+pt.z*.072);
    float fillet=exp(-abs(elev+.177)*5.1);
    vec2 pane=wall/vec2(2.55,3.65);
    float variation=hashCell(floor(pane));
    float streak=pow(max(0.,dot(R,normalize(vec3(${med?'-0.64,-0.62':'0.64,0.62'},.36)))),26.);
    vec3 sky=mix(vec3(.013,.064,.106),vec3(.073,.223,.326),smoothstep(-.56,.84,elev+.42*cloud));
    sky+=vec3(.16,.161,.136)*fillet*(.38+.65*cloud);
    sky+=vec3(.14,.155,.169)*pow(edge,3.)+vec3(.58,.46,.285)*streak;
    float vision=.81+.29*variation;
    float mullion=barGrid(pane);
    outgoingLight=mix(outgoingLight*.56,sky*vision,.77)*(.97-.34*mullion);
    outgoingLight+=vec3(.26,.142,.064)*(1.-smoothstep(3.,13.,pt.z))*smoothstep(.60,.91,variation);
   }else if(kind==3){
    outgoingLight*=vec3(.84,1.02,.94)*(.68+.48*smoothstep(.1,10.,pt.z));
   }else if(kind==4){
    outgoingLight+=vec3(.44,.285,.086);
   }else if(kind==2||kind==7){
    vec3 R=reflect(-ray,normalW);
    float reflection=smoothstep(-.4,.62,R.z);
    float spec=pow(max(0.,dot(R,normalize(vec3(${med?'-0.82,-0.47':'0.82,0.47'},.61)))),32.);
    outgoingLight=outgoingLight*(.82+reflection*.29)+vec3(.22,.176,.101)*spec;
   }else if(kind==5){
    outgoingLight=mix(outgoingLight,vec3(.03,.32,.41),.52);
   }else if(kind==1){
    float joints=barGrid(wall/vec2(2.43,2.43));
    outgoingLight*=vec3(1.0,.993,.964)*(.835+.165*lightHeight)*(.999-.135*joints);
   }else if(kind==8){
    outgoingLight*=.955+.09*top;
   }
   if(pt.z<7.&&kind!=3&&kind!=7){
    float ao=texture2D(landingAO,.5+.5*pt.xy/boardHalf).r;
    outgoingLight*=1.-ao*(.37+.61*top)*(1.-smoothstep(.18,7.,pt.z));
   }
   outgoingLight=max(vec3(.0),outgoingLight-.009);
   outgoingLight=outgoingLight/(1.+.26*outgoingLight)*1.105;
   #include <opaque_fragment>`)
 }
 return paint
}
