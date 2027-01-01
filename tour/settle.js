// Sharp pictures at walking speed. Each moving frame is drawn a little smaller
// and nudged by part of a pixel; this pass puts the frames together on the full
// screen grid. The buildings stand still, so depth and the camera say exactly
// where every point was a moment ago.
import * as T from 'three'
const vs='varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}'
const join=`
 uniform sampler2D now;uniform highp sampler2D zTex,zOld;uniform sampler2D past;
 uniform vec2 low,full,nudge,nudged,proj,clipZ,middle;uniform mat4 toPast;uniform float fresh,most;
 varying vec2 st;
 float depth(vec2 t){return clipZ.y/(clipZ.x-texture2D(zTex,t).x);}
 // Five taps of a bicubic filter: repeated resampling must not soften the image.
 vec4 before(vec2 uv){
  vec2 p=uv*full,c=floor(p-.5)+.5,f=p-c;
  vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f);
  vec2 m=w1+w2,a=(c-1.)/full,b=(c+w2/m)/full,d=(c+2.)/full;
  vec4 s=texture2D(past,b)*m.x*m.y;float k=m.x*m.y;
  s+=texture2D(past,vec2(b.x,a.y))*m.x*w0.y;k+=m.x*w0.y;
  s+=texture2D(past,vec2(a.x,b.y))*w0.x*m.y;k+=w0.x*m.y;
  s+=texture2D(past,vec2(d.x,b.y))*w3.x*m.y;k+=w3.x*m.y;
  s+=texture2D(past,vec2(b.x,d.y))*m.x*w3.y;k+=m.x*w3.y;
  return max(s/k,0.);
 }
 void main(){
  // Alpha marks how a surface takes part: 0 moves by itself, .09 is polished floor.
  vec2 at=st*low+nudge,cell=floor(at),away=cell+.5-at;
  ivec2 edge=ivec2(low)-1;
  vec3 sum=vec3(0.),m1=vec3(0.),m2=vec3(0.),lo=vec3(9.),hi=vec3(-9.);float total=0.,firm=1.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   vec2 o=vec2(float(i),float(j)),d=away+o;
   vec4 t=texelFetch(now,clamp(ivec2(cell+o),ivec2(0),edge),0);vec3 c=t.rgb;
   float w=exp(-2.6*dot(d,d));
   sum+=c*w;total+=w;m1+=c;m2+=c*c;lo=min(lo,c);hi=max(hi,c);firm=min(firm,t.a);
  }
  vec3 current=sum/total;
  vec2 u=(cell+.5)/low,e=1./low;
  // Two answers for where this point was: its own surface, or the nearest edge
  // beside it. The one whose colour agrees with today's picture is right.
  float z0=depth(u);
  float z1=min(min(depth(u+vec2(e.x,e.y)),depth(u-vec2(e.x,e.y))),min(depth(u+vec2(e.x,-e.y)),depth(u+vec2(-e.x,e.y))));
  vec4 ray=vec4((st*2.-1.+middle)/proj,-1.,0.);
  vec4 q=toPast*vec4(ray.xyz*z0,1.);
  vec2 back=q.xy/q.w*.5+.5;
  if(z1<z0*.985){
   vec4 r=toPast*vec4(ray.xyz*z1,1.);vec2 other=r.xy/r.w*.5+.5;
   vec3 a=texture2D(past,back).rgb-current,b=texture2D(past,other).rgb-current;
   if(dot(b,b)<dot(a,a)){back=other;q=r;}
  }
  bool seen=fresh<.5&&q.w>0.&&back.x>0.&&back.y>0.&&back.x<1.&&back.y<1.;
  vec2 gap=away*full/low;
  float trust=max(.03,exp(-1.7*dot(gap,gap)));
  if(!seen){gl_FragColor=vec4(current,trust);return;}
  vec4 old=before(back);
  // Something nearer stood here a moment ago: that colour is not this surface.
  float stood=0.;
  for(int k=0;k<4;k++){
   vec2 t=back+(nudged+vec2(k==0?.6:k==1?-.6:0.,k==2?.6:k==3?-.6:0.))/low;
   stood=max(stood,clipZ.y/(clipZ.x-texture2D(zOld,t).x));
  }
  float bare=step(stood,q.w*.96-.04);
  m1/=9.;vec3 sd=sqrt(max(m2/9.-m1*m1,0.));
  // Keep what the neighbourhood can explain; reject trails from moving things.
  vec3 low3=max(lo-.012,m1-sd*1.7-.012),high3=min(hi+.012,m1+sd*1.7+.012);
  vec3 held=clamp(old.rgb,low3,high3);
  float lost=clamp(length(held-old.rgb)*5.,0.,1.);
  float n=min(old.a,firm<.045?.35:most)*(1.-.75*lost)*(1.-.94*bare);
  trust=mix(trust,max(trust,.4),max(bare,step(firm,.045)));
  gl_FragColor=vec4(mix(held,current,trust/(n+trust)),n+trust);
 }`
const show=`
 uniform sampler2D past;uniform vec2 full;uniform float crisp;varying vec2 st;
 void main(){
  vec2 e=1./full;
  vec3 c=texture2D(past,st).rgb,a=texture2D(past,st+vec2(e.x,0.)).rgb,b=texture2D(past,st-vec2(e.x,0.)).rgb;
  vec3 d=texture2D(past,st+vec2(0.,e.y)).rgb,f=texture2D(past,st-vec2(0.,e.y)).rgb;
  vec3 lo=min(c,min(min(a,b),min(d,f))),hi=max(c,max(max(a,b),max(d,f)));
  // Sharpen most where contrast is low, never past the local range.
  vec3 room=sqrt(clamp(min(lo,1.-hi)/max(hi,.004),0.,1.));
  float k=-crisp*dot(room,vec3(.25,.55,.2));
  vec3 o=(c+(a+b+d+f)*k)/(1.+4.*k);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  gl_FragColor=vec4(clamp(o,max(lo-.03,0.),min(hi+.03,1.))+grain*.0036,1.);
 }`
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r}
const nudges=Array.from({length:24},(_,i)=>[halton(i+1,2)-.5,halton(i+1,3)-.5])
export function settle(gpu,cam,type,stride=2){
 const pass=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const u={now:{value:null},zTex:{value:null},zOld:{value:null},nudged:{value:new T.Vector2()},past:{value:null},low:{value:new T.Vector2()},full:{value:new T.Vector2()},nudge:{value:new T.Vector2()},
  middle:{value:new T.Vector2()},proj:{value:new T.Vector2()},clipZ:{value:new T.Vector2()},toPast:{value:new T.Matrix4()},fresh:{value:1},most:{value:9},crisp:{value:.13}}
 const make=fragmentShader=>new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader,depthTest:false,depthWrite:false,toneMapped:false})
 const joining=make(join),showing=make(show),quad=new T.Mesh(new T.PlaneGeometry(2,2),joining)
 quad.frustumCulled=false;pass.add(quad)
 let a=null,b=null,step=0,known=false
 const was=new T.Matrix4(),now=new T.Matrix4(),place=new T.Vector3(),kept=[0,0]
 function size(w,h){
  a?.dispose();b?.dispose()
  const make=()=>new T.WebGLRenderTarget(w,h,{type,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  a=make();b=make();u.full.value.set(w,h);known=false
 }
 function remember(){was.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);place.copy(cam.position)}
 return {
  size,joining,showing,
  // Offset the lens for one frame. Undo it before anything else reads the camera.
  begin(w,h){
   const [x,y]=nudges[step=(step+1)%nudges.length],p=cam.projectionMatrix.elements
   kept[0]=p[8];kept[1]=p[9]
   p[8]-=2*x/w;p[9]-=2*y/h
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
   u.nudged.value.copy(u.nudge.value);u.nudge.value.set(x,y);u.low.value.set(w,h)
  },
  end(){
   const p=cam.projectionMatrix.elements;p[8]=kept[0];p[9]=kept[1]
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  },
  draw(picture,depth,before,proj,clipZ){
   // A held camera may gather more frames than a walking one.
   const calm=known&&now.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).equals(was)
   u.now.value=picture;u.zTex.value=depth;u.zOld.value=before;u.past.value=a.texture
   u.middle.value.set(cam.projectionMatrix.elements[8],cam.projectionMatrix.elements[9]);u.proj.value.copy(proj);u.clipZ.value.copy(clipZ);u.most.value=calm?18:5
   u.fresh.value=known&&place.distanceTo(cam.position)<stride?0:1
   u.toPast.value.multiplyMatrices(was,cam.matrixWorld)
   quad.material=joining;gpu.setRenderTarget(b);gpu.render(pass,eye);gpu.setRenderTarget(null)
   ;[a,b]=[b,a]
   u.past.value=a.texture;quad.material=showing;gpu.render(pass,eye)
   remember();known=true
  },
  // A finished still is the best possible start for the next step.
  seed(paint){u.nudge.value.set(0,0);gpu.setRenderTarget(a);paint();gpu.setRenderTarget(null);remember();known=true},
  // The visitor crossed into the other model's coordinates; the view did not change.
  shift(v){was.multiply(new T.Matrix4().makeTranslation(-v.x,-v.y,-v.z));place.add(v)},
  forget(){known=false}
 }
}
