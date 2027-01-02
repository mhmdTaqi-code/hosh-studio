// Signed clearance sampled in metres at 12–19 cells/m, baked from the rendered meshes.
const clamp=(v,m,M)=>Math.max(m,Math.min(v,M))
export async function readField(id){
 const r=await fetch('./passages/'+id+'.nav?v='+(/^(gallery|clinic|high)/.test(id)?108:20))
 if(!r.ok)throw Error('Missing floor '+id)
 const b=await r.blob(),hint=new Uint8Array(await b.slice(0,2).arrayBuffer())
 const raw=hint[0]===31?await new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():await b.arrayBuffer()
 const n=new DataView(raw).getUint32(0,true),info=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,n)))
 return new Field(info,new Uint8Array(raw,n+4))
}
export class Field{
 constructor(info,grid){
  Object.assign(this,info)
  this.grid=grid
  ;[this.x,this.y]=info.origin
  this.step=1/info.res
  this.limit=Math.ceil(this.radius*40+2)
  if(grid.length!==this.w*this.h)throw Error('Corrupt field')
 }
 room(x,y){
  if(this.inset&&x>-195&&x<139&&y>58&&y<160){const fine=this.inset.room(x,y);if(fine&&!(Math.abs(y-121.876)<.57&&Math.abs(x+110.4059)<1.14||Math.abs(y-77.866)<.46&&Math.abs(x+15.931)<.66||Math.abs(y-72.569)<.46&&Math.abs(x+179.69)<.66||Math.abs(y-113.919)<.46&&Math.abs(x+186.63)<.66||Math.abs(y-88.573)<.46&&Math.abs(x+93.99)<.66||y>85.614&&y<88.698&&Math.abs(x-68.58)<.925))return fine}
  const i=Math.round((x-this.x)*this.res),j=Math.round((y-this.y)*this.res)
  return i<0||i>=this.w||j<0||j>=this.h?0:this.grid[i+this.w*j]
 }
 safe(x,y){return this.room(x,y)>=this.limit}
 nearest(x,y,dist=6,margin=0){
  const limit=this.limit+margin
  if(this.room(x,y)>=limit)return [x,y]
  let best=Infinity,out
  for(let i=1;i<this.res*dist;i++){
   for(let j=-i;j<=i;j++){
    const d=i*i+j*j
    if(d>=best)continue
    for(let k=0;k<4;k++){
     const a=x+(k<2?(k?-i:i):j)*this.step,b=y+(k>=2?(k>2?-i:i):j)*this.step
     if(this.room(a,b)>=limit){out=[a,b];best=d;break}
    }
   }
   if(best<=i*i)return out
  }
  return out
 }
 segment(x,y,a,b,shortcut=false){
  const n=Math.ceil(Math.hypot(a-x,b-y)*(this.inset?19:this.res*1.55))
  // A smoothed diagonal can graze a blocked cell between samples. Keep
  // one extra clearance unit (2.5 cm) inside shortcuts only. Preserve
  // the original waypoints and final door or lift landing clearance.
  for(let j=1;j<=n;j++){
   const needed=this.limit+(shortcut&&j<n?1:0)
   if(this.room(x+(a-x)*j/n,y+(b-y)*j/n)<needed)return false
  }
  return true
 }
 // Lazy A* on a sparse metric lattice. Candidate edges are sampled on the original clearance field.
 route(x,y,a,b,wide=false){
  const dest=this.nearest(a,b,1.61)
  if(!dest)return null
  ;[a,b]=dest
  if(this.segment(x,y,a,b))return [dest]
  const district=this.key==='atifiya'
  const d0=Math.hypot(x-a,y-b)
  const n=district?(d0>107?3:d0>49?2:1):Math.max(1,Math.floor(this.res*.243))
  const step=n*this.step
  // The long wards separate the neighbourhood from a number of indoor exits.
  // Include the nearer end of the wing on cross-campus journeys.
  const cross=district&&Math.min(y,b)<154&&Math.max(y,b)>91&&Math.abs(y-b)>33&&Math.max(x,a)>-213&&Math.min(x,a)<144
  const margin=wide?286:Math.max(cross?167:40,Math.min(180,d0*.65))
  const X=district?Math.max(this.x,Math.min(x,a)-margin):this.x,Y=district?Math.max(this.y,Math.min(y,b)-margin):this.y
  const U=district?Math.min(this.x+this.w*this.step,Math.max(x,a)+margin):this.x+this.w*this.step
  const V=district?Math.min(this.y+this.h*this.step,Math.max(y,b)+margin):this.y+this.h*this.step
  const w=Math.ceil((U-X)/step)+6
  const start=2+Math.round((x-X)/step)+w*(2+Math.round((y-Y)/step))
  const high=(Math.ceil((V-Y)/step)+6)*w
  const todo=[],done=new Uint8Array(high),from=new Int32Array(high),cost=new Float32Array(high)
  cost.fill(Infinity);cost[start]=0
  function push(e){
   let i=todo.length;todo.push(e)
   while(i>0){const j=(i-1)>>1;if(todo[j][0]<=e[0])break;todo[i]=todo[j];i=j}
   todo[i]=e
  }
  function pop(){
   const v=todo[0],end=todo.pop()
   if(todo.length){
    let i=0
    for(;;){let k=2*i+1;if(k>=todo.length)break
     if(k+1<todo.length&&todo[k+1][0]<todo[k][0])k++
     if(todo[k][0]>=end[0])break
     todo[i]=todo[k];i=k}
    todo[i]=end
   }
   return v
  }
  const px=i=>x+(i%w-start%w)*step,py=i=>y+(Math.floor(i/w)-Math.floor(start/w))*step
  push([0,start,0])
  const offsets=[1,-1,w,-w,w+1,w-1,-w+1,-w-1]
  let visits=0
  while(todo.length&&visits<high){
   const [,i,d]=pop()
   if(done[i]||d>cost[i]+.0001)continue
   done[i]=1;visits++
   const u=px(i),v=py(i)
   if(Math.hypot(u-a,v-b)<1.18&&this.segment(u,v,a,b)){
    const path=[dest]
    for(let k=i;k!==start;k=from[k])path.push([px(k),py(k)])
    const smooth=[];let cx=x,cy=y
    for(let j=path.length-1;j>=0;){
     let p=Math.max(0,j-25)
     while(p<j&&!this.segment(cx,cy,...path[p],p+1<j))p++
     smooth.push(path[p]);[cx,cy]=path[p];j=p-1
    }
    return smooth
   }
   for(let j=0;j<8;j++){
    const k=i+offsets[j],ex=px(k),ey=py(k),space=this.room(ex,ey)
    if(done[k]||space<this.limit||ex<X||ex>U||ey<Y||ey>V||k<0||k>=high)continue
    const next=d+step*(j<4?1:Math.SQRT2)*(1+Math.max(0,28-space)*.04)
    if(next>=cost[k]-.0001||!this.segment(u,v,ex,ey))continue
    cost[k]=next;from[k]=i
    push([next+1.133*Math.hypot(a-ex,b-ey),k,next])
   }
  }
  if(district&&!wide)return this.route(x,y,a,b,true)
  return null
 }
 makePaper(){
  if(this.paper)return this.paper
  const c=document.createElement('canvas'),ctx=c.getContext('2d'),stride=Math.max(1,Math.floor(Math.min(this.w,this.h)/620))
  c.width=Math.ceil(this.w/stride);c.height=Math.ceil(this.h/stride)
  const im=ctx.createImageData(c.width,c.height),colors=[[28,44,42],[51,70,65],[132,149,136],[217,214,195]]
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
   const i=4*(c.height-1-y)*c.width+4*x,v=this.grid[y*stride*this.w+x*stride]
   const [r,g,b]=colors[v===0?0:v===1?1:v<this.limit?2:3]
   im.data[i]=r;im.data[i+1]=g;im.data[i+2]=b;im.data[i+3]=255
  }
  ctx.putImageData(im,0,0)
  this.paper=c;this.stride=stride
  return c
 }
 // The round map in the corner: 26 m across indoors, wider on the open ground.
 draw(canvas,x,y,angle,path,span=26){
  const c=this.makePaper(),ctx=canvas.getContext('2d')
  const w=canvas.width,h=canvas.height
  const res=this.res/this.stride,scale=w/(span*res)
  const u=(x-this.x)*res,v=c.height-(y-this.y)*res
  ctx.fillStyle='#1d302c';ctx.fillRect(0,0,w,h)
  const dx=w*.5-u*scale,dy=h*.5-v*scale
  ctx.save();ctx.globalAlpha=.9
  // Sample just the neighbourhood around the user, without scaling the whole city.
  const left=Math.max(0,-dx/scale),top=Math.max(0,-dy/scale)
  const width=Math.min(c.width,(w-dx)/scale)-left,height=Math.min(c.height,(h-dy)/scale)-top
  if(width>0&&height>0)ctx.drawImage(c,left,top,width,height,dx+left*scale,dy+top*scale,width*scale,height*scale)
  ctx.globalAlpha=1
  if(path.length){
   ctx.strokeStyle='#bc622e';ctx.lineWidth=5;ctx.beginPath()
   ctx.moveTo(dx+u*scale,dy+v*scale)
   for(let [a,b]of path)ctx.lineTo(dx+(a-this.x)*res*scale,dy+(c.height-(b-this.y)*res)*scale)
   ctx.stroke()
  }
  ctx.translate(dx+u*scale,dy+v*scale);ctx.rotate(angle)
  ctx.fillStyle='#23635050';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,139,-2.28,-.86);ctx.fill()
  ctx.fillStyle='#9a4517';ctx.strokeStyle='#fff6df';ctx.lineWidth=4;ctx.lineJoin='round'
  ctx.beginPath();ctx.moveTo(0,-23);ctx.lineTo(-14,14);ctx.lineTo(0,9);ctx.lineTo(14,14);ctx.closePath();ctx.stroke();ctx.fill()
  ctx.restore()
  const north=(this.key==='atifiya'||this.key.startsWith('clinic'))?-.733312:.0-Math.asin(.128)
  const mx=w/2+Math.sin(north)*(h/2-41),my=h/2-Math.cos(north)*(h/2-41)
  ctx.textAlign='center';ctx.fillStyle='#23372ee6';ctx.beginPath();ctx.arc(mx,my,18,0,6.284);ctx.fill()
  ctx.beginPath();ctx.fillStyle='white';ctx.font='bold 20px sans-serif';ctx.fillText('N',mx,my+7)
  ctx.save();ctx.translate(w/2,h/2);ctx.rotate(north)
  ctx.fillStyle='#f9f4de';ctx.strokeStyle='#314431';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(0,-h/2+6);ctx.lineTo(9,-h/2+25);ctx.lineTo(0,-h/2+20);ctx.lineTo(-9,-h/2+25);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore()
 }
}
