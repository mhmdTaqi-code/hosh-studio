// What stands behind a wall need not be drawn. The depth of each finished picture
// is boiled down to a small grid holding the farthest point of every patch, read
// back without waiting. A box lying beyond that everywhere it would appear is
// hidden, and stays so while the visitor is still about where the picture was
// taken, whichever way they turn. Anything unproven is drawn.
import * as T from 'three'
const W=160,H=88
const vs='void main(){gl_Position=vec4(position.xy,0.,1.);}'
const fs=`
 uniform highp sampler2D zTex;uniform vec2 per;
 void main(){
  vec2 c=floor(gl_FragCoord.xy);
  ivec2 a=ivec2(floor(c*per)),b=ivec2(ceil((c+1.)*per)),s=textureSize(zTex,0)-1;
  highp float z=0.;
  for(int j=0;j<20;j++){int y=a.y+j;if(y>=b.y)break;
   for(int i=0;i<20;i++){int x=a.x+i;if(x>=b.x)break;z=max(z,texelFetch(zTex,min(ivec2(x,y),s),0).x);}}
  highp float v=min(z,.99999994)*16777215.;
  highp float r=floor(v/65536.),g=floor((v-r*65536.)/256.);
  gl_FragColor=vec4(r,g,floor(v-r*65536.-g*256.),255.)/255.;
 }`
export function unseen(gpu,cam,fresh,{reach=.55,keep=5}={}){
 const pass=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const u={zTex:{value:null},per:{value:new T.Vector2()}}
 pass.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs,depthTest:false,depthWrite:false,toneMapped:false})))
 pass.children[0].frustumCulled=false
 const target=new T.WebGLRenderTarget(W,H,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false})
 const bytes=new Uint8Array(W*H*4),dims=[[W,H]]
 for(let w=W,h=H;w>3||h>3;)dims.push([w=Math.ceil(w/2),h=Math.ceil(h/2)])
 let busy=false,views=[],live=[],stash=[],at=-1e9,spare=[],epoch=0,broken=0,taken=0,stirred=false
 const V=new T.Vector3()
 const store=()=>spare.pop()??{far:dims.map(([w,h])=>new Float32Array(w*h)),near:dims.map(([w,h])=>new Float32Array(w*h)),m:new Float64Array(12),eye:new T.Vector3(),dir:new T.Vector3(),fx:1,fy:1,epoch:0,slack:0,left:true,right:true,top:true,bottom:true}
 // Called with the depth of a picture that has just been drawn.
 function look(depth,w,h){
  if(busy||broken>3||!depth)return
  // Fetching a picture holds the page for a moment, so take one only when it tells something new.
  const t=performance.now(),v=views[0]
  if(v&&!stirred&&(t-taken<170||v.eye.distanceTo(cam.position)<.24&&v.dir.dot(cam.getWorldDirection(V))>.9976))return
  taken=t;stirred=false
  busy=true
  const s=store(),e=cam.matrixWorldInverse.elements,p=cam.projectionMatrix.elements
  for(let i=0;i<3;i++)for(let j=0;j<4;j++)s.m[i*4+j]=e[j*4+i]
  s.eye.copy(cam.position);cam.getWorldDirection(s.dir);s.fx=p[0];s.fy=p[5];s.epoch=epoch
  const n=cam.near,f=cam.far
  u.zTex.value=depth;u.per.value.set(w/W,h/H)
  const was=gpu.getRenderTarget()
  gpu.setRenderTarget(target);gpu.render(pass,eye);gpu.setRenderTarget(was)
  gpu.readRenderTargetPixelsAsync(target,0,0,W,H,bytes).then(()=>{
   busy=false;broken=0
   if(s.epoch!==epoch){spare.push(s);return}
   const far=s.far[0],near=s.near[0],k=f*n,d=f-n
   for(let i=0,j=0;i<far.length;i++,j+=4)far[i]=near[i]=k/(f-(bytes[j]*65536+bytes[j+1]*256+bytes[j+2])/16777215*d)
   for(let l=1;l<dims.length;l++){
    const [w,h]=dims[l],[w0,h0]=dims[l-1],F=s.far[l-1],N=s.near[l-1],A=s.far[l],B=s.near[l]
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const a=x*2+y*2*w0,b=x*2+1<w0?a+1:a,c=y*2+1<h0?w0:0
     A[x+y*w]=Math.max(F[a],F[b],F[a+c],F[b+c]);B[x+y*w]=Math.min(N[a],N[b],N[a+c],N[b+c])
    }
   }
   // One picture per direction is enough: a newer one replaces its neighbour.
   for(let i=views.length;i--;){
    const v=views[i]
    if(v.dir.dot(s.dir)>.985||v.eye.distanceTo(s.eye)>reach)spare.push(...views.splice(i,1))
   }
   views.unshift(s)
   while(views.length>keep)spare.push(views.pop())
   fresh()
  },()=>{busy=false;broken++;spare.push(s)})
 }
 // Choose the pictures that still speak for this pose. Call before a round of tests.
 function aim(){
  live=views.filter(s=>{
   const slack=s.eye.distanceTo(cam.position)
   if(slack>reach)return false
   // The answers are used until the visitor has moved a little further.
   s.slack=slack+.15
   // An edge the visitor has turned past says nothing about what lies beyond it.
   cam.getWorldDirection(V)
   const m=s.m,x=m[0]*V.x+m[1]*V.y+m[2]*V.z,y=m[4]*V.x+m[5]*V.y+m[6]*V.z,z=-(m[8]*V.x+m[9]*V.y+m[10]*V.z)
   const e=z>0?.012:-9
   s.right=x<e;s.left=x>-e;s.top=y<e;s.bottom=y>-e
   return true
  })
  return live.length
 }
 // Box centre and half size, in world metres.
 function hidden(X,Y,Z,rx,ry,rz){
  for(let i=0;i<live.length;i++){
   const s=live[i],m=s.m
   const z=-(m[8]*X+m[9]*Y+m[10]*Z+m[11]),ez=Math.abs(m[8])*rx+Math.abs(m[9])*ry+Math.abs(m[10])*rz
   const zn=z-ez-s.slack
   if(zn<.5)continue
   const zf=z+ez
   const x=m[0]*X+m[1]*Y+m[2]*Z+m[3],ex=Math.abs(m[0])*rx+Math.abs(m[1])*ry+Math.abs(m[2])*rz+.04
   const y=m[4]*X+m[5]*Y+m[6]*Z+m[7],ey=Math.abs(m[4])*rx+Math.abs(m[5])*ry+Math.abs(m[6])*rz+.04
   let a=x-ex,b=x+ex,c=y-ey,d=y+ey
   a=(a*s.fx/(a>0?zf:zn)*.5+.5)*W;b=(b*s.fx/(b>0?zn:zf)*.5+.5)*W
   c=(c*s.fy/(c>0?zf:zn)*.5+.5)*H;d=(d*s.fy/(d>0?zn:zf)*.5+.5)*H
   if(a<0&&!s.left||b>W&&!s.right||c<0&&!s.bottom||d>H&&!s.top)continue
   if(b<0||a>W||d<0||c>H)continue
   a=Math.max(0,a-.6);b=Math.min(W-.01,b+.6);c=Math.max(0,c-.6);d=Math.min(H-.01,d+.6)
   let l=level(a,b,c,d)
   if(s.slack>.02){
    // Having stepped aside, near edges have moved across the picture: look wider by as much.
    const r=s.slack*s.fx*W*.5/Math.max(.03,least(s.near[l],l,a,b,c,d))
    // Right beside a door leaf or a pillar one step changes everything.
    if(r>40)continue
    a=Math.max(0,a-r);b=Math.min(W-.01,b+r);c=Math.max(0,c-r);d=Math.min(H-.01,d+r);l=level(a,b,c,d)
   }
   if(most(s.far[l],l,a,b,c,d)<zn*.985-.06)return true
  }
  return false
 }
 function level(a,b,c,d){let l=0,n=Math.max(b-a,d-c);while(n>3&&l<dims.length-1){n/=2;l++}return l}
 function most(g,l,a,b,c,d){
  const w=dims[l][0],k=1/(1<<l),x1=b*k|0,y1=d*k|0;let z=0
  for(let y=c*k|0;y<=y1;y++)for(let x=a*k|0;x<=x1;x++){const v=g[x+y*w];if(v>z)z=v}
  return z
 }
 function least(g,l,a,b,c,d){
  const w=dims[l][0],k=1/(1<<l),x1=b*k|0,y1=d*k|0;let z=1e9
  for(let y=c*k|0;y<=y1;y++)for(let x=a*k|0;x<=x1;x++){const v=g[x+y*w];if(v<z)z=v}
  return z
 }
 return {
  look,aim,hidden,
  // Walls or doors changed: what was hidden may not be.
  forget(){epoch++;if(views.length){stash=views;at=performance.now()}views=[];live=[]},
  // Something moves in the picture, so the last one is already out of date.
  only(){stirred=true;if(views.length>1)spare.push(...views.splice(1))},
  // The visitor stepped into the other model's coordinates; the view is the same.
  shift(v){if(!views.length&&performance.now()-at<400)views=stash;stash=[]
   for(const s of views){s.eye.add(v);const m=s.m;for(let i=0;i<12;i+=4)m[i+3]-=m[i]*v.x+m[i+1]*v.y+m[i+2]*v.z}},
  dump:()=>JSON.stringify(views.map(s=>[s.eye.toArray().map(v=>+v.toFixed(2)),s.dir.toArray().map(v=>+v.toFixed(3)),+Math.min(...s.near[0]).toFixed(2),+Math.max(...s.far[0]).toFixed(1)]))
 }
}
